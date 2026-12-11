// Local test harness: runs the real Code.gs in Node with in-memory stand-ins for
// SpreadsheetApp, DriveApp, PropertiesService, CacheService, Utilities, etc.
//   node sheets-backend/mock-server.mjs            → http://localhost:3012/exec
// Point site.config.json "updatesApi" at that address (and "updatesImg" at http://localhost:3012/d/) to try the admin.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = +process.env.MOCK_PORT || 3012;
const STORE = path.join(DIR, '.mock-data');
fs.mkdirSync(path.join(STORE, 'files'), { recursive: true });
const DB = path.join(STORE, 'db.json');
const state = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8')) : { sheets: {}, props: {} };
const persist = () => fs.writeFileSync(DB, JSON.stringify(state, null, 1));

const signed = buf => [...buf].map(b => (b > 127 ? b - 256 : b));
const toBuf = v => Buffer.isBuffer(v) ? v : Array.isArray(v) ? Buffer.from(v.map(b => b & 255)) : Buffer.from(String(v), 'utf8');

function makeSheet(name) {
  const rows = state.sheets[name] || (state.sheets[name] = []);
  const range = (r, c, nr = 1, nc = 1) => {
    const api = {
      setFontWeight: () => api, setBackground: () => api, setFontColor: () => api, setNumberFormat: () => api,
      setValues: v => { for (let i = 0; i < nr; i++) { rows[r - 1 + i] = rows[r - 1 + i] || []; for (let j = 0; j < nc; j++) rows[r - 1 + i][c - 1 + j] = v[i][j]; } persist(); return api; },
      getValues: () => rows.slice(r - 1, r - 1 + nr).map(x => x.slice(c - 1, c - 1 + nc))
    };
    return api;
  };
  return {
    getLastRow: () => rows.length,
    appendRow: v => { rows.push([...v]); persist(); },
    setFrozenRows: () => {},
    getRange: range,
    getDataRange: () => ({ getValues: () => rows.map(r => [...r]) }),
    deleteRow: i => { rows.splice(i - 1, 1); persist(); }
  };
}
const cache = new Map();
const sandbox = {
  SpreadsheetApp: { getActive: () => ({ getSheetByName: n => state.sheets[n] ? makeSheet(n) : null, insertSheet: n => { state.sheets[n] = []; return makeSheet(n); } }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => state.props[k] ?? null, setProperty: (k, v) => { state.props[k] = String(v); persist(); } }) },
  CacheService: { getScriptCache: () => ({ get: k => { const e = cache.get(k); return e && e.t > Date.now() ? e.v : null; }, put: (k, v, s) => cache.set(k, { v, t: Date.now() + s * 1000 }), remove: k => cache.delete(k) }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Logger: { log: (...a) => console.log('[gs]', ...a) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
  Utilities: {
    DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    getUuid: () => crypto.randomUUID(),
    computeDigest: (alg, s) => signed(crypto.createHash(alg).update(toBuf(s)).digest()),
    computeHmacSha256Signature: (v, k) => signed(crypto.createHmac('sha256', toBuf(k)).update(toBuf(v)).digest()),
    base64EncodeWebSafe: d => toBuf(d).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
    base64DecodeWebSafe: s => signed(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64')),
    base64Decode: s => signed(Buffer.from(String(s), 'base64')),
    newBlob: (d, type, name) => ({ bytes: toBuf(d), type, name, getDataAsString() { return this.bytes.toString('utf8'); } }),
    formatDate: d => d.toISOString().slice(0, 10),
    sleep: () => {}
  },
  DriveApp: {
    Access: { ANYONE_WITH_LINK: 'link' }, Permission: { VIEW: 'view' },
    createFolder: () => ({ getId: () => 'mock-folder' }),
    getFolderById: () => ({
      createFile: blob => {
        const id = crypto.randomBytes(16).toString('hex');
        fs.writeFileSync(path.join(STORE, 'files', id), blob.bytes);
        fs.writeFileSync(path.join(STORE, 'files', id + '.type'), blob.type);
        return { getId: () => id, setSharing() {}, setDescription() {} };
      }
    })
  }
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(DIR, 'Code.gs'), 'utf8'), sandbox, { filename: 'Code.gs' });
if (!state.sheets.Posts) sandbox.setup();
if (process.env.MOCK_USER && process.env.MOCK_PASS) sandbox.setAdmin(process.env.MOCK_USER, process.env.MOCK_PASS);

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  const m = u.pathname.match(/^\/d\/([\w-]+)/); // stands in for lh3.googleusercontent.com/d/<id>
  if (m) {
    const f = path.join(STORE, 'files', m[1]);
    if (!fs.existsSync(f)) { res.writeHead(404, cors); return res.end(); }
    res.writeHead(200, { ...cors, 'Content-Type': fs.readFileSync(f + '.type', 'utf8') });
    return res.end(fs.readFileSync(f));
  }
  if (u.pathname !== '/exec') { res.writeHead(404, cors); return res.end(); }
  const send = out => { res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); res.end(out.s); };
  if (req.method === 'GET') return send(sandbox.doGet({ parameter: Object.fromEntries(u.searchParams) }));
  let body = '';
  req.on('data', c => { body += c; });
  req.on('end', () => send(sandbox.doPost({ postData: { contents: body } })));
}).listen(PORT, () => console.log(`Mock Apps Script on http://localhost:${PORT}/exec`));
