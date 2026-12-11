// Cookie session signed with HMAC. Credentials come from env (ADMIN_USER / ADMIN_PASS).
import crypto from 'node:crypto';

const env = k => (process.env[k] || '').trim().replace(/^["']|["']$/g, '');  // tolerate pasted spaces/quotes
const SECRET = () => env('SESSION_SECRET') || 'dev-only-secret-change-me';
const USER = () => (env('ADMIN_USER') || 'admin').toLowerCase();
const PASS = () => env('ADMIN_PASS') || '1234';
// Admin password saved as a salted scrypt hash (the password itself is not stored).
// Login accepts this password, or ADMIN_PASS from the host settings if that is set.
const PASS_HASH = ''; // optional: salted scrypt hash of an admin password
const hashOk = p => { try { const [, salt, hex] = PASS_HASH.split('$'); return crypto.timingSafeEqual(crypto.scryptSync(String(p), salt, 32, { N: 16384, r: 8, p: 1 }), Buffer.from(hex, 'hex')); } catch { return false; } };
const COOKIE = 'fx_admin';
const MAX_AGE = 8 * 3600;

const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const sign = v => crypto.createHmac('sha256', SECRET()).update(v).digest('base64url');

export function checkCredentials(u, p) { const pw = String(p).trim(); const a = eq(String(u).trim().toLowerCase(), USER()), b = eq(pw, PASS()), c = hashOk(pw); return a && (b || c); }
// which settings are present on this deploy (true/false only, never the values)
export const configState = () => ({ ...Object.fromEntries(['ADMIN_USER', 'ADMIN_PASS', 'SESSION_SECRET', 'GITHUB_TOKEN', 'GITHUB_REPO', 'GITHUB_BRANCH'].map(k => [k, !!env(k)])), ADMIN_PASS_matches_saved_password: env('ADMIN_PASS') ? hashOk(env('ADMIN_PASS')) : null });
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
