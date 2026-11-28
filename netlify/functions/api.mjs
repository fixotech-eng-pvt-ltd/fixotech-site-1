// Netlify adapter: runs the same admin API handlers (api/*.js) used on Vercel.
// Netlify Functions v2: receives a web Request, returns a Response. Served at /api/*.
import login from '../../api/login.js';
import logout from '../../api/logout.js';
import session from '../../api/session.js';
import posts from '../../api/posts.js';

const ROUTES = { login, logout, session, posts };

export default async (request) => {
  const url = new URL(request.url);
  const name = url.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '');
  const handler = ROUTES[name];
  if (!handler) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { 'Content-Type': 'application/json' } });

  const body = ['GET', 'HEAD'].includes(request.method) ? '' : await request.text();
  const hdrs = Object.fromEntries(request.headers);
  if (!hdrs['x-forwarded-proto']) hdrs['x-forwarded-proto'] = url.protocol.replace(':', '');
  const req = { method: request.method, url: url.pathname + url.search, headers: hdrs, body };
  let status = 200, out = '';
  const headers = new Headers();
  const res = {
    get statusCode() { return status }, set statusCode(v) { status = v },
    setHeader(k, v) { k.toLowerCase() === 'set-cookie' ? headers.append(k, v) : headers.set(k, v); },
    end(d) { out = d ?? ''; }
  };
  try { await handler(req, res); }
  catch (e) { status = 500; headers.set('Content-Type', 'application/json'); out = JSON.stringify({ error: e.message }); }
  return new Response(out, { status, headers });
};

export const config = { path: '/api/*' };
