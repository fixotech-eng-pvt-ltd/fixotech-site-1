// Post storage.
//  • github  (live site): posts + photos are committed to the GitHub repo in ONE commit; Netlify/Vercel rebuilds automatically.
//  • local   (your computer, `node scripts/dev.mjs`): writes into ./content and rebuilds immediately.
//  • setup   (live site without GitHub settings): read-only; the admin explains what to add.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Repository this site publishes to (not secret). GITHUB_REPO in the host settings overrides it.
const DEFAULT_REPO = ''; // set to 'owner/repo' once site 3 has its GitHub repository
const GH = () => ({ token: (process.env.GITHUB_TOKEN || '').trim(), repo: (process.env.GITHUB_REPO || DEFAULT_REPO).trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, ''), branch: (process.env.GITHUB_BRANCH || 'main').trim() });
const SERVERLESS = !!(process.env.NETLIFY || process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT);
export const mode = () => (GH().token && GH().repo ? 'github' : SERVERLESS ? 'setup' : 'local');
const missing = () => [!GH().token && 'GITHUB_TOKEN', !GH().repo && 'GITHUB_REPO'].filter(Boolean);
export const SETUP_MSG_FN = () => `Publishing is not connected yet. Missing on this deploy: ${missing().join(', ') || 'none'}. In Netlify (Site configuration → Environment variables) or Vercel (Settings → Environment Variables) add them (GITHUB_REPO looks like yourname/fixotech-site-1), then trigger a new deploy.`;

export const slugify = s => String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 80) || 'update';

/* ---------- GitHub API ---------- */
async function api(method, url, body) {
  const { token, repo } = GH();
  const r = await fetch(`https://api.github.com/repos/${repo}/${url}`, { method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'fixotech-admin' }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 404 && method === 'GET') return null;
  if (!r.ok) {
    const t = await r.text();
    if (r.status === 401) throw new Error('GitHub rejected the token (401). Check GITHUB_TOKEN in the site settings.');
    if (r.status === 403 || r.status === 404) throw new Error(`GitHub refused access to "${repo}" (${r.status}). Check GITHUB_REPO and that the token has Contents: Read and write on that repository.`);
    throw new Error(`GitHub ${method} ${url}: ${r.status} ${t.slice(0, 200)}`);
  }
  return r.status === 204 ? null : r.json();
}
// One commit containing many file changes: [{ path, content(Buffer) | null to delete }]
async function commit(changes, message) {
  const { branch } = GH();
  const ref = await api('GET', `git/ref/heads/${branch}`);
  if (!ref) throw new Error(`Branch "${branch}" not found in the GitHub repository. Check GITHUB_BRANCH.`);
  const base = await api('GET', `git/commits/${ref.object.sha}`);
  const tree = [];
  for (const c of changes) {
    if (c.content == null) { tree.push({ path: c.path, mode: '100644', type: 'blob', sha: null }); continue; }
    const blob = await api('POST', 'git/blobs', { content: Buffer.from(c.content).toString('base64'), encoding: 'base64' });
    tree.push({ path: c.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const t = await api('POST', 'git/trees', { base_tree: base.tree.sha, tree });
  const cm = await api('POST', 'git/commits', { message, tree: t.sha, parents: [ref.object.sha] });
  await api('PATCH', `git/refs/heads/${branch}`, { sha: cm.sha });
}
const ghRead = async rel => { const { branch } = GH(); const f = await api('GET', `contents/${rel}?ref=${branch}`); return f ? Buffer.from(f.content, 'base64').toString('utf8') : null; };

/* ---------- read ---------- */
export async function listPosts() {
  const m = mode();
  if (m === 'setup') return null; // admin falls back to the published list
  if (m === 'local') {
    const d = path.join(ROOT, 'content', 'posts'); if (!fs.existsSync(d)) return [];
    return fs.readdirSync(d).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'))).sort((a, b) => b.date.localeCompare(a.date));
  }
  const { branch } = GH();
  const items = (await api('GET', `contents/content/posts?ref=${branch}`)) || [];
  const posts = await Promise.all(items.filter(i => i.name.endsWith('.json')).map(async i => JSON.parse(await ghRead(i.path))));
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

/* ---------- write ---------- */
async function apply(changes, message) {
  const m = mode();
  if (m === 'setup') throw new Error(SETUP_MSG_FN());
  if (m === 'local') {
    for (const c of changes) { const f = path.join(ROOT, c.path); if (c.content == null) { if (fs.existsSync(f)) fs.unlinkSync(f); } else { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c.content); } }
    const { build } = await import(pathToFileURL(path.join(ROOT, 'build.mjs')).href + '?t=' + Date.now()); build();
    return;
  }
  await commit(changes, message);
  const hook = process.env.DEPLOY_HOOK || process.env.VERCEL_DEPLOY_HOOK; // optional: only needed if the host is not linked to the repo
  if (hook) await fetch(hook, { method: 'POST' }).catch(() => {});
}

// images: [{ src (existing path) | data (base64 dataURL), alt }]
export async function savePost(input) {
  const today = new Date().toISOString().slice(0, 10);
  const slug = input.slug ? slugify(input.slug) : slugify(input.title);
  const changes = [], images = [];
  let n = 0;
  for (const im of input.images || []) {
    if (im.data) {
      const m = String(im.data).match(/^data:image\/(jpeg|png|webp);base64,(.+)$/); if (!m) continue;
      const ext = m[1] === 'jpeg' ? 'jpg' : m[1], name = `${slug}-${Date.now().toString(36)}-${n++}.${ext}`;
      changes.push({ path: `content/uploads/${name}`, content: Buffer.from(m[2], 'base64') });
      images.push({ src: `/uploads/${name}`, alt: im.alt || '' });
    } else if (im.src) images.push({ src: im.src, alt: im.alt || '' });
  }
  const post = {
    title: String(input.title || '').trim(), slug, date: input.date || today, updated: today, summary: String(input.summary || '').trim(), body: String(input.body || ''),
    images, links: (input.links || []).filter(l => l && l.url).map(l => ({ label: String(l.label || ''), url: String(l.url) })),
    tags: (input.tags || []).map(t => String(t).trim()).filter(Boolean), product: input.product || null, location: String(input.location || '').trim(), draft: !!input.draft
  };
  if (!post.title) throw new Error('Title is required');
  if (input.originalSlug && slugify(input.originalSlug) !== slug) changes.push({ path: `content/posts/${slugify(input.originalSlug)}.json`, content: null });
  changes.push({ path: `content/posts/${slug}.json`, content: Buffer.from(JSON.stringify(post, null, 2)) });
  await apply(changes, `${input.originalSlug ? 'Update' : 'Add'} update: ${post.title}`);
  return post;
}

export async function deletePost(slug) {
  const rel = `content/posts/${slugify(slug)}.json`;
  if (mode() === 'setup') throw new Error(SETUP_MSG_FN());
  let post = null;
  try { post = JSON.parse(mode() === 'local' ? fs.readFileSync(path.join(ROOT, rel), 'utf8') : await ghRead(rel)); } catch {}
  const changes = [{ path: rel, content: null }];
  // remove the post's own uploaded photos (never shared seed images)
  for (const im of post?.images || []) if (/^\/uploads\//.test(im.src) && im.src.includes(slugify(slug))) changes.push({ path: `content${im.src}`, content: null });
  if (mode() === 'github') { // only delete files that exist, or the commit fails
    const keep = [];
    for (const c of changes) if (c.path === rel || await ghRead(c.path).catch(() => null) != null) keep.push(c);
    changes.splice(0, changes.length, ...keep);
  }
  await apply(changes, `Delete update ${slug}`);
}
