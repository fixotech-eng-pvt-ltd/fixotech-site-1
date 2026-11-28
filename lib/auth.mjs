// Cookie session signed with HMAC. Credentials come from env (ADMIN_USER / ADMIN_PASS).
import crypto from 'node:crypto';

const SECRET = () => process.env.SESSION_SECRET || 'dev-only-secret-change-me';
const USER = () => process.env.ADMIN_USER || 'admin';
const PASS = () => process.env.ADMIN_PASS || '1234';
const COOKIE = 'fx_admin';
const MAX_AGE = 8 * 3600;

const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const sign = v => crypto.createHmac('sha256', SECRET()).update(v).digest('base64url');

export function checkCredentials(u, p) { const a = eq(u, USER()), b = eq(p, PASS()); return a && b; }
export function sessionCookie(secure) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE, v = `${USER()}.${exp}`;
  return `${COOKIE}=${v}.${sign(v)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${MAX_AGE}${secure ? '; Secure' : ''}`;
}
export function clearCookie() { return `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`; }
export function isAuthed(req) {
  const m = (req.headers.cookie || '').match(new RegExp(`${COOKIE}=([^;]+)`)); if (!m) return false;
  const [u, exp, sig] = m[1].split('.'); if (!u || !exp || !sig) return false;
  return eq(sig, sign(`${u}.${exp}`)) && Number(exp) > Date.now() / 1000;
}
export const isSecure = req => (req.headers['x-forwarded-proto'] || '').includes('https');
