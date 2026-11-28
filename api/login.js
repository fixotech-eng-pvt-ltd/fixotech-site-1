import { checkCredentials, sessionCookie, isSecure } from '../lib/auth.mjs';
import { readJson, send } from '../lib/http.mjs';
export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const { username = '', password = '' } = await readJson(req);
  await new Promise(r => setTimeout(r, 400)); // slow down guessing
  if (!checkCredentials(username, password)) return send(res, 401, { error: 'Wrong username or password' });
  send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(isSecure(req)) });
}
