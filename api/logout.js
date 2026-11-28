import { clearCookie } from '../lib/auth.mjs';
import { send } from '../lib/http.mjs';
export default function handler(req, res) { send(res, 200, { ok: true }, { 'Set-Cookie': clearCookie() }); }
