/* Updates from the Google Sheet, rendered in the browser.
   Used on hosts without PHP (the Netlify review copy). On Web Bazaar the PHP pages do this server-side.
   Reads the Apps Script address from /admin/config.json. */
(() => {
  const listEl = document.querySelector('[data-live-list]'), homeEl = document.querySelector('[data-live-posts]'), postEl = document.querySelector('[data-live-post]');
  if (!listEl && !homeEl && !postEl) return;
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const j = u => fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const fmt = d => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? `${+m[3]} ${MONTHS[m[2] - 1]} ${m[1]}` : esc(d); };
  const plain = s => String(s || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*#>]/g, '').replace(/\s+/g, ' ').trim();
  let IMG = 'https://lh3.googleusercontent.com/d/';
  const src = im => (im.id ? `${IMG}${String(im.id).replace(/[^\w-]/g, '')}=w1600` : im.src || '');
  const summary = (p, n = 160) => p.summary || plain(p.body).slice(0, n);

  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|\/[^)\s]*)\)/g, (m, t, u) => `<a href="${u}"${/^https?:/.test(u) && !u.startsWith(location.origin) ? ' rel="noopener" target="_blank"' : ''}>${t}</a>`);
  const md = text => {
    const out = []; let para = [], list = [];
    const flush = () => { if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`); if (list.length) out.push('<ul>' + list.map(l => `<li>${inline(l)}</li>`).join('') + '</ul>'); para = []; list = []; };
    for (const raw of String(text || '').replace(/\r/g, '').split('\n')) {
      const l = raw.trim(); let m;
      if (!l) { flush(); continue; }
      if ((m = l.match(/^(#{2,3})\s+(.*)$/))) { flush(); out.push(m[1].length === 2 ? `<h2>${inline(m[2])}</h2>` : `<h3>${inline(m[2])}</h3>`); continue; }
      if ((m = l.match(/^[-*•]\s+(.*)$/))) { if (para.length) flush(); list.push(m[1]); continue; }
      if (list.length) flush();
      para.push(l);
    }
    flush(); return out.join('\n');
  };
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const autolink = (html, terms, max = 10) => {
    const used = new Set(); let count = 0, depth = 0;
    return html.split(/(<[^>]+>)/g).map(part => {
      if (part.startsWith('<')) { if (/^<(a|h[1-6]|summary|button|figcaption)\b/i.test(part)) depth++; else if (/^<\/(a|h[1-6]|summary|button|figcaption)>/i.test(part)) depth = Math.max(0, depth - 1); return part; }
      if (depth || !part.trim() || count >= max) return part;
      let out = part;
      for (const [term, url] of terms) {
        if (count >= max) break;
        if (used.has(url) || used.has(term.toLowerCase())) continue;
        const m = out.match(new RegExp(`(^|[^\\w>])(${reEsc(term)})(?![\\w<])`, 'i')); if (!m) continue;
        const idx = m.index + m[1].length, before = out.slice(0, idx);
        if ((before.match(/<a /g) || []).length > (before.match(/<\/a>/g) || []).length) continue;
        out = before + `<a href="${url}">${m[2]}</a>` + out.slice(idx + m[2].length); used.add(url); used.add(term.toLowerCase()); count++;
      }
      return out;
    }).join('');
  };
  const card = p => `<article class="post-card">${p.images?.[0] ? `<a href="/updates/${esc(p.slug)}/" class="pc-img"><img src="${esc(src(p.images[0]))}" alt="${esc(p.images[0].alt || p.title)}" loading="lazy" width="640" height="400"></a>` : ''}
    <div class="pc-b"><time datetime="${esc(p.date)}">${fmt(p.date)}</time><h3><a href="/updates/${esc(p.slug)}/">${esc(p.title)}</a></h3><p>${esc(summary(p))}</p></div></article>`;

  (async () => {
    const cfg = await j('/admin/config.json') || {};
    if (cfg.img) IMG = cfg.img;
    const [stat, live] = await Promise.all([j('/data/static-posts.json'), cfg.api ? j(cfg.api + (cfg.api.includes('?') ? '&' : '?') + 'action=posts') : null]);
    const by = new Map();
    (stat || []).filter(p => !p.draft).forEach(p => by.set(p.slug, p));
    (live && live.ok ? live.posts : []).filter(p => !p.draft && p.slug).forEach(p => by.set(p.slug, p));
    const all = [...by.values()].sort((a, b) => (b.date + b.slug).localeCompare(a.date + a.slug));
    if (!live || !live.ok) { if (!postEl) return; } // keep the built-in cards when the Sheet is not connected
    if (listEl && all.length) listEl.innerHTML = all.map(card).join('');
    if (homeEl && all.length) homeEl.innerHTML = all.slice(0, +homeEl.dataset.livePosts || 3).map(card).join('');
    if (!postEl) return;

    const fromPath = (location.pathname.match(/^\/updates\/([a-z0-9-]+)\/?$/) || [])[1];
    const slug = new URLSearchParams(location.search).get('slug') || (fromPath !== 'view' ? fromPath : '') || '';
    const i = all.findIndex(p => p.slug === slug), p = all[i];
    if (!p) { postEl.innerHTML = `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/updates/">Updates</a></nav><section class="sec sec-top"><div class="wrap narrow"><h1>Update not found</h1><p>This update may have been removed. See <a href="/updates/">all updates</a>.</p></div></section>`; document.title = 'Update not found | Fixotech'; return; }
    const [terms, cats] = await Promise.all([j('/data/terms.json'), j('/data/cats.json')]);
    const prev = all[i + 1], next = all[i - 1], imgs = p.images || [], prod = p.product && cats ? cats[p.product] : null;
    document.title = `${p.title} | Fixotech`;
    const meta = document.querySelector('meta[name="description"]'); if (meta) meta.content = summary(p, 158);
    postEl.innerHTML = `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/updates/">Updates</a> › <span>${esc(p.title)}</span></nav>
<article class="sec sec-top post"><div class="wrap narrow">
  <header><time datetime="${esc(p.date)}">${fmt(p.date)}</time>${p.location ? ` · <span>${esc(p.location)}</span>` : ''}<h1>${esc(p.title)}</h1>${p.summary ? `<p class="lead">${esc(p.summary)}</p>` : ''}</header>
  ${imgs[0] ? `<figure class="post-hero"><img src="${esc(src(imgs[0]))}" alt="${esc(imgs[0].alt || p.title)}"${imgs[0].w ? ` width="${+imgs[0].w}" height="${+imgs[0].h}"` : ''}></figure>` : ''}
  <div class="prose">${autolink(md(p.body), terms || [])}</div>
  ${imgs.length > 1 ? `<div class="post-gallery">${imgs.slice(1).map(m => `<figure><img src="${esc(src(m))}" alt="${esc(m.alt || p.title)}" loading="lazy">${m.alt ? `<figcaption>${esc(m.alt)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
  ${(p.links || []).length ? `<h2>Links</h2><ul class="links">${p.links.map(l => `<li><a href="${esc(l.url)}"${/^https?:/.test(l.url) ? ' rel="noopener" target="_blank"' : ''}>${esc(l.label || l.url)}</a></li>`).join('')}</ul>` : ''}
  ${prod ? `<div class="cta-inline"><strong>Related range:</strong> <a href="${esc(prod[1])}">${esc(prod[0])}</a> · <a href="${esc(prod[2])}" rel="noopener">view on the official Fixotech website</a></div>` : ''}
  ${(p.tags || []).length ? `<p class="tags">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>` : ''}
  <nav class="post-nav">${prev ? `<a href="/updates/${esc(prev.slug)}/">← ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="/updates/${esc(next.slug)}/">${esc(next.title)} →</a>` : ''}</nav>
</div></article>`;
  })();
})();
