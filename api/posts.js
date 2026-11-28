import { isAuthed } from '../lib/auth.mjs';
import { listPosts, savePost, deletePost, mode, SETUP_MSG_FN } from '../lib/store.mjs';
import { readJson, send, query } from '../lib/http.mjs';
export const config = { api: { bodyParser: { sizeLimit: '4mb' } } };
export default async function handler(req, res) {
  if (!isAuthed(req)) return send(res, 401, { error: 'Please log in' });
  try {
    if (req.method === 'GET') { const posts = await listPosts(); return send(res, 200, { posts, mode: mode(), ...(posts == null ? { message: SETUP_MSG_FN() } : {}) }); }
    if (req.method === 'POST') { const post = await savePost(await readJson(req)); return send(res, 200, { ok: true, post, mode: mode() }); }
    if (req.method === 'DELETE') { await deletePost(query(req).slug); return send(res, 200, { ok: true }); }
    send(res, 405, { error: 'Method not allowed' });
  } catch (e) { send(res, 500, { error: e.message }); }
}
