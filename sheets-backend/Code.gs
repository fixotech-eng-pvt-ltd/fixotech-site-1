/**
 * Fixotech updates backend: Google Sheet + Google Drive, served by Apps Script.
 *
 * The Sheet is the database (one row per update). Photos go into a Drive folder.
 * The website's PHP pages read published posts from this web app and render them
 * as normal HTML pages, so Google indexes every update on your own domain.
 *
 * One-time setup (see SETUP.md):
 *   1. Run  setup()                       creates the "Posts" sheet, the photo folder and a signing secret
 *   2. Run  setAdmin('admin', 'your-password')  in the editor, then delete the password from the code
 *   3. Deploy > New deployment > Web app: Execute as "Me", Who has access "Anyone"
 *   4. Paste the /exec URL into the website's  api/config.php  and  admin/config.json
 *
 * Cost: free (Google Workspace / Gmail quotas are far above what a company blog needs).
 */

var SHEET = 'Posts';
var COLS = ['slug', 'title', 'date', 'updated', 'summary', 'body', 'images', 'tags', 'product', 'location', 'links', 'status', 'author'];
var TOKEN_HOURS = 12;
var MAX_FAILS = 5;            // wrong passwords before a 15-minute lock
var MAX_IMAGE_BYTES = 6e6;    // per photo, after the admin page compresses it

/* ---------------- setup helpers (run from the editor) ---------------- */

function setup() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.appendRow(COLS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COLS.length).setFontWeight('bold').setBackground('#1F3B73').setFontColor('#ffffff');
  }
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  if (!p.getProperty('FOLDER_ID')) {
    var f = DriveApp.createFolder('Fixotech website photos');
    p.setProperty('FOLDER_ID', f.getId());
  }
  Logger.log('Setup done. Now run setAdmin("username", "password").');
}

/** Run once from the editor with your chosen login, then remove the password from the editor. */
function setAdmin(user, password) {
  if (!user || !password || String(password).length < 10) throw new Error('Use a username and a password of at least 10 characters.');
  var p = PropertiesService.getScriptProperties();
  var salt = Utilities.getUuid();
  p.setProperty('ADMIN_USER', String(user).trim().toLowerCase());
  p.setProperty('ADMIN_SALT', salt);
  p.setProperty('ADMIN_HASH', sha256_(salt + '|' + password));
  p.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid()); // signs everyone out
  Logger.log('Admin login saved for ' + user + '.');
}

/* ---------------- public read API (GET) ---------------- */

function doGet(e) {
  var a = (e && e.parameter && e.parameter.action) || 'posts';
  if (a === 'posts') return json_({ ok: true, posts: readPosts_(false), at: new Date().toISOString() });
  if (a === 'post') {
    var slug = cleanSlug_(e.parameter.slug || '');
    var p = readPosts_(false).filter(function (x) { return x.slug === slug; })[0];
    return json_(p ? { ok: true, post: p } : { ok: false, error: 'Not found' });
  }
  if (a === 'ping') return json_({ ok: true });
  return json_({ ok: false, error: 'Unknown action' });
}

/* ---------------- admin API (POST, text/plain JSON) ---------------- */

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Bad request' }); }
  try {
    if (req.action === 'login') return json_(login_(req.user, req.pass));
    var user = verify_(req.token);
    if (!user) return json_({ ok: false, error: 'Please log in again.', auth: false });
    if (req.action === 'list') return json_({ ok: true, posts: readPosts_(true) });
    if (req.action === 'save') return json_(withLock_(function () { return save_(req.post || {}, req.originalSlug || '', user); }));
    if (req.action === 'delete') return json_(withLock_(function () { return remove_(req.slug); }));
    if (req.action === 'session') return json_({ ok: true, user: user });
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

/* ---------------- auth ---------------- */

function login_(user, pass) {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('ADMIN_HASH')) return { ok: false, error: 'Admin login is not set up yet. Run setAdmin() in the Apps Script editor.' };
  var cache = CacheService.getScriptCache();
  var key = 'fails';
  var fails = Number(cache.get(key) || 0);
  if (fails >= MAX_FAILS) return { ok: false, error: 'Too many attempts. Try again in 15 minutes.' };
  var good = String(user || '').trim().toLowerCase() === p.getProperty('ADMIN_USER') &&
    safeEq_(sha256_(p.getProperty('ADMIN_SALT') + '|' + String(pass || '')), p.getProperty('ADMIN_HASH'));
  if (!good) {
    cache.put(key, String(fails + 1), 900);
    Utilities.sleep(700);
    return { ok: false, error: 'Wrong username or password.' };
  }
  cache.remove(key);
  var exp = Date.now() + TOKEN_HOURS * 3600e3;
  var body = Utilities.base64EncodeWebSafe(JSON.stringify({ u: p.getProperty('ADMIN_USER'), exp: exp }));
  return { ok: true, token: body + '.' + sign_(body), exp: exp };
}

function verify_(token) {
  if (!token || String(token).indexOf('.') < 0) return null;
  var parts = String(token).split('.');
  if (!safeEq_(sign_(parts[0]), parts[1])) return null;
  try {
    var d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString());
    return d.exp > Date.now() ? d.u : null;
  } catch (e) { return null; }
}

function sign_(s) {
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret)).replace(/=+$/, '');
}
function sha256_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function safeEq_(a, b) {
  a = String(a || ''); b = String(b || '');
  if (a.length !== b.length) return false;
  var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/* ---------------- data ---------------- */

function sheet_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  if (!sh) throw new Error('Run setup() first.');
  return sh;
}

function readPosts_(includeDrafts) {
  var sh = sheet_();
  var rows = sh.getDataRange().getValues();
  var head = rows.shift() || [];
  var out = rows.map(function (r) {
    var o = {}; head.forEach(function (h, i) { o[h] = r[i]; });
    return toPost_(o);
  }).filter(function (p) { return p.slug && p.title && (includeDrafts || !p.draft); });
  out.sort(function (a, b) { return (b.date + b.slug).localeCompare(a.date + a.slug); });
  return out;
}

function toPost_(o) {
  var d = function (v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Kolkata', 'yyyy-MM-dd') : String(v || '').slice(0, 10); };
  var arr = function (v) { try { var x = JSON.parse(v || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } };
  return {
    slug: String(o.slug || ''), title: String(o.title || ''), date: d(o.date), updated: d(o.updated) || d(o.date),
    summary: String(o.summary || ''), body: String(o.body || ''), images: arr(o.images),
    tags: String(o.tags || '').split(',').map(function (t) { return t.trim(); }).filter(String),
    product: String(o.product || '') || null, location: String(o.location || ''), links: arr(o.links),
    draft: String(o.status || '').toLowerCase() === 'draft'
  };
}

function save_(p, originalSlug, user) {
  var title = String(p.title || '').trim();
  if (title.length < 5) throw new Error('Please add a title.');
  var body = String(p.body || '').trim();
  if (body.length < 20) throw new Error('Please write a little more text (Google ignores near-empty pages).');
  var slug = cleanSlug_(p.slug || title);
  if (!slug) throw new Error('The web address is empty.');
  var sh = sheet_();
  var rows = sh.getDataRange().getValues();
  var head = rows[0];
  var ci = function (name) { return head.indexOf(name); };
  var rowOf = function (s) { for (var i = 1; i < rows.length; i++) if (String(rows[i][ci('slug')]) === s) return i + 1; return 0; };
  var existing = originalSlug ? rowOf(cleanSlug_(originalSlug)) : 0; // a new post never overwrites another
  var clash = rowOf(slug);
  if (clash && clash !== existing) throw new Error('Another update already uses /updates/' + slug + '/. Change the web address.');

  var folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER_ID'));
  var images = (p.images || []).slice(0, 10).map(function (im, n) {
    if (im.data) {
      var m = String(im.data).match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
      if (!m) throw new Error('Photo ' + (n + 1) + ' is not a JPG, PNG or WebP image.');
      var bytes = Utilities.base64Decode(m[3]);
      if (bytes.length > MAX_IMAGE_BYTES) throw new Error('Photo ' + (n + 1) + ' is too large.');
      var ext = m[2] === 'jpeg' ? 'jpg' : m[2];
      var file = folder.createFile(Utilities.newBlob(bytes, m[1], slug + '-' + (n + 1) + '-' + Date.now() + '.' + ext));
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      file.setDescription(String(im.alt || title));
      return { id: file.getId(), alt: String(im.alt || '').slice(0, 200), w: Number(im.w) || null, h: Number(im.h) || null };
    }
    if (im.id) return { id: String(im.id).replace(/[^\w-]/g, ''), alt: String(im.alt || '').slice(0, 200), w: Number(im.w) || null, h: Number(im.h) || null };
    if (im.src && /^(https:\/\/|\/)/.test(im.src)) return { src: String(im.src), alt: String(im.alt || '').slice(0, 200) };
    return null;
  }).filter(Boolean);

  var today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  var rec = {
    slug: slug, title: title.slice(0, 160), date: /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : today, updated: today,
    summary: String(p.summary || '').trim().slice(0, 300), body: body.slice(0, 40000), images: JSON.stringify(images),
    tags: (p.tags || []).map(function (t) { return String(t).trim(); }).filter(String).slice(0, 15).join(', '),
    product: String(p.product || ''), location: String(p.location || '').slice(0, 120),
    links: JSON.stringify((p.links || []).filter(function (l) { return l && /^(https?:\/\/|\/|mailto:)/.test(l.url || ''); }).slice(0, 10)
      .map(function (l) { return { label: String(l.label || '').slice(0, 120), url: String(l.url).slice(0, 500) }; })),
    status: p.draft ? 'draft' : 'published', author: user
  };
  var values = [head.map(function (h) { return rec.hasOwnProperty(h) ? rec[h] : ''; })];
  // keep dates as plain text so Sheets does not reformat them
  if (existing) sh.getRange(existing, 1, 1, head.length).setNumberFormat('@').setValues(values);
  else { sh.appendRow(values[0]); sh.getRange(sh.getLastRow(), 1, 1, head.length).setNumberFormat('@').setValues(values); }
  return { ok: true, post: toPost_(rec) };
}

function remove_(slug) {
  slug = cleanSlug_(slug);
  var sh = sheet_();
  var rows = sh.getDataRange().getValues();
  var c = rows[0].indexOf('slug');
  for (var i = rows.length - 1; i >= 1; i--) if (String(rows[i][c]) === slug) { sh.deleteRow(i + 1); return { ok: true }; }
  return { ok: false, error: 'Not found' };
}

function cleanSlug_(s) {
  return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
