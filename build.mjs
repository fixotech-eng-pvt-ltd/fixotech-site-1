// Static site generator: node build.mjs  →  dist/
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDUSTRIES, CLIENTS, FINISHES, STANDARDS, FAQS, FAQ_GROUPS, WHY, SEARCH_TAGS, AREAS, PROCESS, SUPPLY_STEPS, SUPPLY_PILLARS, LOCATIONS } from './lib/content.mjs';
import { CATEGORIES, ITEMS, itemsOf, catOf } from './lib/catalog.mjs';
import { APPS, CITIES, TECH_FAQ, COIL_TO_SITE, HERO_STEPS, ABOUT } from './lib/apps.mjs';
import { diagram } from './lib/diagrams.mjs';
import { BANNERS, STORY, FOOT } from './lib/heritage.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');

export function build() {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
  // Site address: SITE_URL env > real domain in site.config.json > the host's own address (Netlify URL / Vercel production URL)
  const placeholder = !cfg.siteUrl || /your-(second-)?domain/.test(cfg.siteUrl);
  const hostUrl = process.env.URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '');
  const SITE = (process.env.SITE_URL || (placeholder && hostUrl ? hostUrl : cfg.siteUrl)).replace(/\/$/, '');
  const C = cfg.company;
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const abs = p => SITE + p;
  if (process.env.UPDATES_API) cfg.updatesApi = process.env.UPDATES_API; // local testing against sheets-backend/mock-server.mjs
  if (process.env.UPDATES_IMG) cfg.updatesImg = process.env.UPDATES_IMG;
  const telHref = p => 'tel:' + p.replace(/[^+\d]/g, '');
  const WA = `https://wa.me/${C.whatsapp}`;
  const waText = t => `${WA}?text=${encodeURIComponent(t)}`;
  const today = new Date().toISOString().slice(0, 10);
  const catUrl = c => `/products/${c.slug}/`;
  const itemUrl = i => `/products/${i.cat}/${i.slug}/`;
  const img = n => `/img/c/${n}.webp`;
  const sitemap = []; // [url, images[]]
  const STATIC_HOST = process.env.TARGET === 'netlify'; // no PHP: updates load from the Google Sheet in the browser
  const ver = f => { try { return crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, 'public', f))).digest('hex').slice(0, 8); } catch { return '1'; } };
  const V_CSS = ver('assets/style.css'), V_JS = ver('assets/site.js');

  /* ---------- posts ---------- */
  const postDir = path.join(ROOT, 'content', 'posts');
  const posts = fs.existsSync(postDir) ? fs.readdirSync(postDir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(postDir, f), 'utf8'))) : [];
  posts.forEach(p => { p.date = p.date || today; p.updated = p.updated || p.date; });
  posts.sort((a, b) => (b.date + b.slug).localeCompare(a.date + a.slug));
  const pubPosts = posts.filter(p => !p.draft);

  /* ---------- automatic internal links: product terms → product pages ---------- */
  const LINK_TERMS = [];
  CATEGORIES.forEach(c => { LINK_TERMS.push([c.name, catUrl(c)]); c.keywords.forEach(k => LINK_TERMS.push([k, catUrl(c)])); });
  ITEMS.forEach(i => LINK_TERMS.push([i.name.replace(/\s*\(.*\)$/, ''), itemUrl(i)]));
  [['ladder trays', '/products/ladder-cable-tray/'], ['ladder tray', '/products/ladder-cable-tray/'], ['perforated trays', '/products/perforated-cable-tray/'], ['perforated tray', '/products/perforated-cable-tray/'],
   ['raceways', '/products/raceway-cable-tray/'], ['junction boxes', '/products/raceway-cable-tray/raceway-junction-box/'], ['strut channel', '/products/strut-channel-support-systems/uni-strut-channel/'],
   ['square tube', '/products/square-tube-heavy-duty/square-tube/'], ['pipe clamps', '/products/pipe-hvac-supports/'], ['threaded rods', '/products/cable-tray-hangers-clamps/threaded-rod/'],
   ['spring nuts', '/products/cable-tray-accessories/spring-nuts-channel-nuts/'], ['spring nut', '/products/cable-tray-accessories/spring-nuts-channel-nuts/'], ['cantilever arms', '/products/strut-channel-support-systems/cantilever-arm/'],
   ['beam clamps', '/products/cable-tray-hangers-clamps/beam-clamp-hanger/'], ['solar structures', '/products/solar-mounting-structures/'], ['bends', '/products/cable-tray-accessories/'],
   ['cable tray manufacturer in Bangalore', '/'], ['cable tray manufacturers in Bangalore', '/'],
   ['cable trays', '/products/'], ['cable tray', '/products/'], ['ladder', '/products/ladder-cable-tray/'], ['perforated', '/products/perforated-cable-tray/'], ['raceway', '/products/raceway-cable-tray/'],
   ['trapeze', '/products/cable-tray-accessories/trapeze-cable-tray-support/'], ['strut', '/products/strut-channel-support-systems/'], ['threaded rod', '/products/cable-tray-hangers-clamps/threaded-rod/'],
   ['beam clamp', '/products/cable-tray-hangers-clamps/beam-clamp-hanger/'], ['pipe clamp', '/products/pipe-hvac-supports/'], ['pipe supports', '/products/pipe-hvac-supports/'], ['support systems', '/products/strut-channel-support-systems/'],
   ['junction box', '/products/raceway-cable-tray/raceway-junction-box/'], ['solar', '/products/solar-mounting-structures/'], ['hot-dip galvanised', '/faq/'], ['quote', '/#quote'], ['projects', '/projects/']].forEach(t => LINK_TERMS.push(t));
  const TERMS = [...new Map(LINK_TERMS.map(([t, u]) => [t.toLowerCase(), [t, u]])).values()].sort((a, b) => b[0].length - a[0].length);
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function autolink(html, self = '', max = 14) {
    const used = new Set(); let count = 0;
    let depth = 0; // inside <a> or heading
    return html.split(/(<[^>]+>)/g).map(part => {
      if (part.startsWith('<')) {
        if (/^<(a|h[1-6]|summary|button|figcaption)\b/i.test(part)) depth++;
        else if (/^<\/(a|h[1-6]|summary|button|figcaption)>/i.test(part)) depth = Math.max(0, depth - 1);
        return part;
      }
      if (depth || !part.trim() || count >= max) return part;
      let out = part;
      for (const [term, url] of TERMS) {
        if (count >= max) break;
        if (url === self || used.has(url) || used.has(term.toLowerCase())) continue;
        const re = new RegExp(`(^|[^\\w>])(${reEsc(term)})(?![\\w<])`, 'i');
        const m = out.match(re); if (!m) continue;
        // don't link inside an anchor we already inserted
        const idx = m.index + m[1].length, before = out.slice(0, idx);
        if ((before.match(/<a /g) || []).length > (before.match(/<\/a>/g) || []).length) continue;
        out = before + `<a href="${url}">${m[2]}</a>` + out.slice(idx + m[2].length);
        used.add(url); used.add(term.toLowerCase()); count++;
      }
      return out;
    }).join('');
  }

  /* ---------- tiny markdown ---------- */
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|\/[^)\s]*)\)/g, (m, t, u) => `<a href="${u}"${u.startsWith('http') && !u.startsWith(SITE) ? ' rel="noopener" target="_blank"' : ''}>${t}</a>`);
  const md = src => {
    const out = []; let para = [], list = [];
    const flush = () => {
      if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`);
      if (list.length) out.push('<ul>' + list.map(l => `<li>${inline(l)}</li>`).join('') + '</ul>');
      para = []; list = [];
    };
    for (const raw of String(src || '').replace(/\r/g, '').split('\n')) {
      const l = raw.trim();
      if (!l) { flush(); continue; }
      let m;
      if ((m = l.match(/^(#{2,3})\s+(.*)$/))) { flush(); out.push(m[1].length === 2 ? `<h2>${inline(m[2])}</h2>` : `<h3>${inline(m[2])}</h3>`); continue; }
      if ((m = l.match(/^[-*•]\s+(.*)$/))) { if (para.length) flush(); list.push(m[1]); continue; }
      if (list.length) flush();
      para.push(l);
    }
    flush();
    return out.join('\n');
  };
  const plain = s => String(s || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*#>]/g, '').replace(/\s+/g, ' ').trim();
  const fmtDate = d => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

  /* ---------- icons ---------- */
  const ICON = {
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3 .78.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.25-.12-1.47-.72-1.7-.8-.23-.09-.4-.13-.56.12-.17.25-.65.8-.8.97-.14.17-.3.19-.54.06a6.7 6.7 0 0 1-3.34-2.92c-.25-.43.25-.4.72-1.34.08-.16.04-.3-.02-.43l-.76-1.83c-.2-.48-.4-.41-.56-.42h-.47a.9.9 0 0 0-.65.3 2.7 2.7 0 0 0-.85 2.02 4.7 4.7 0 0 0 1 2.5 10.8 10.8 0 0 0 4.13 3.65c1.54.66 2.14.72 2.9.6.47-.07 1.47-.6 1.67-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.29z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7.2L4 7.3V17h16V7.3z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 1 7 7c0 5.25-7 13-7 13S5 14.25 5 9a7 7 0 0 1 7-7zm0 4.5A2.5 2.5 0 1 0 12 11.5 2.5 2.5 0 0 0 12 6.5z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm1 5h-2v6l5 3 1-1.7-4-2.3z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5l7 7-7 7-1.4-1.4 4.6-4.6H4v-2h12.2l-4.6-4.6z"/></svg>'
  };

  /* ---------- structured data ---------- */
  const ORG_ID = SITE + '/#organization';
  const orgLd = {
    '@type': 'Organization', '@id': ORG_ID, name: C.legalName, alternateName: [C.brand, 'Fixotech Cable Trays', 'Fixotech Engineering Systems'],
    url: SITE + '/', logo: abs('/img/logo.png'), image: abs('/img/og-cover.jpg'), email: C.email, telephone: C.phones[0],
    sameAs: [C.mainSite, C.otherSite], description: 'ISO 9001:2015 certified manufacturer of ladder, perforated and raceway cable trays, cable tray accessories, strut and square tube support systems, pipe clamps and solar mounting structures in Bengaluru, India.'
  };
  const bizLd = {
    '@type': 'LocalBusiness', '@id': SITE + '/#localbusiness', name: C.legalName, parentOrganization: { '@id': ORG_ID }, image: abs('/img/og-cover.jpg'), url: SITE + '/',
    telephone: C.phones[0], email: C.email, priceRange: '₹₹',
    address: { '@type': 'PostalAddress', streetAddress: C.address.street, addressLocality: C.address.locality, addressRegion: C.address.region, postalCode: C.address.postalCode, addressCountry: C.address.country },
    geo: { '@type': 'GeoCoordinates', latitude: C.geo.lat, longitude: C.geo.lng }, hasMap: `https://www.google.com/maps?q=${C.geo.lat},${C.geo.lng}`,
    openingHours: C.hours, areaServed: [...LOCATIONS, 'Karnataka', 'Kerala', 'Tamil Nadu', 'Andhra Pradesh', 'Telangana', 'Maharashtra', 'India']
  };
  const crumbs = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: abs(u) })) });
  const faqLd = list => ({ '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) });


  /* ---------- site 2 helpers ---------- */
  const MAIN = C.mainSite;
  const ARR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const item = slug => ITEMS.find(i => i.slug === slug);
  const URLS = Object.fromEntries(ITEMS.map(i => [i.slug, itemUrl(i)]));
  const appUrl = a => `/applications/${a.slug}/`, cityUrl = c => `/locations/${c.slug}/`;
  const H_IMG = n => `/img/h/${n}.webp`;


  /* ---------- heritage slider: the original fixotech.in banners ---------- */
  const heriSlider = (h1 = false) => `<section class="heri${h1 ? ' heri-page' : ''}" aria-label="Fixotech heritage banners" data-heri>
  <div class="heri-slides">${BANNERS.map(([f, a, b], n) => `<figure class="heri-item${n ? '' : ' on'}"><img src="${H_IMG(f)}" alt="${esc(a + ' ' + b)}: Fixotech installation" width="1500" height="650" ${n ? 'loading="lazy"' : 'fetchpriority="low"'}>
    <figcaption class="heri-txt">${n === 0 && h1 ? '<h1>' : '<p>'}<span class="t1">${esc(a)}</span><br><span class="t2">${esc(b)}</span>${n === 0 && h1 ? '</h1>' : '</p>'}</figcaption></figure>`).join('')}</div>
  <ol class="heri-dots">${BANNERS.map((_, n) => `<li><button type="button" class="${n ? '' : 'on'}" aria-label="Show banner ${n + 1}"></button></li>`).join('')}</ol>
</section>`;

  /* ---------- layout ---------- */
  const gtag = cfg.googleAnalyticsId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(cfg.googleAnalyticsId)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(cfg.googleAnalyticsId)}');</script>` : '';
  const gtmHead = cfg.googleTagManagerId ? `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${esc(cfg.googleTagManagerId)}');</script>` : '';
  const gtmBody = cfg.googleTagManagerId ? `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${esc(cfg.googleTagManagerId)}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>` : '';
  const NAV = [['Products', '/products/'], ['Structural supports', '/structural-supports/'], ['Solutions', '/solutions/'], ['Projects', '/projects/'], ['Heritage', '/heritage/'], ['Updates', '/updates/'], ['Contact', '/contact/']];

  function page({ urlPath, title, desc, body, ld = [], ogType = 'website', image = '/img/og-cover.jpg', keywords = [], noindex = false, images = [], head = '', noSitemap = false }) {
    const canon = abs(urlPath);
    if (!noindex && !noSitemap) sitemap.push([urlPath, images]);
    const graph = { '@context': 'https://schema.org', '@graph': [orgLd, ...ld] };
    return `<!doctype html>
<html lang="${cfg.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${keywords.length ? `<meta name="keywords" content="${esc(keywords.join(', '))}">` : ''}
<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}">
<link rel="canonical" href="${canon}">
<link rel="alternate" hreflang="en-IN" href="${canon}">
<link rel="alternate" hreflang="x-default" href="${canon}">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.siteName)} updates" href="${abs('/rss.xml')}">
<meta name="author" content="${esc(C.legalName)}">
<meta name="geo.region" content="${C.address.regionCode}">
<meta name="geo.placename" content="${C.address.locality}">
<meta name="geo.position" content="${C.geo.lat};${C.geo.lng}">
<meta name="ICBM" content="${C.geo.lat}, ${C.geo.lng}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(cfg.siteName)}">
<meta property="og:locale" content="${cfg.locale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${abs(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${abs(image)}">
<meta name="theme-color" content="#1F3B73">
${cfg.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">` : ''}
${cfg.bingSiteVerification ? `<meta name="msvalidate.01" content="${esc(cfg.bingSiteVerification)}">` : ''}
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Lato:wght@700&family=Open+Sans:wght@700&family=Questrial&family=Work+Sans:wght@400&display=swap">
<link rel="stylesheet" href="/assets/style.css?v=${V_CSS}">
<script>document.documentElement.classList.add("js")</script>
<script type="application/ld+json">${JSON.stringify(graph)}</script>
${head}${gtmHead}${gtag}
</head>
<body>
${gtmBody}
<a class="skip" href="#main">Skip to content</a>
<header class="hdr"><div class="wrap hdr-in">
  <a class="brand" href="/" aria-label="${esc(cfg.siteName)} home"><img src="/img/logo.png" alt="Fixotech Engineering Systems logo" width="482" height="102"></a>
  <nav aria-label="Main"><ul>${NAV.map(([n, u]) => `<li><a href="${u}"${urlPath.startsWith(u) && u !== '/' ? ' aria-current="page"' : ''}>${n}</a></li>`).join('')}</ul></nav>
  <a class="btn btn-sm" href="/#quote">Get a quote</a>
  <a class="adn" href="/admin/" rel="nofollow" title="Admin login">ADN</a>
  <button class="menu-btn" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>
</div></header>
<main id="main">
${body}
</main>
<footer class="hft" id="contact">
  <div class="wrap">
    <img class="hft-badge" src="/img/h/footer-logo.png" alt="" width="113" height="114" loading="lazy">
    <p class="hft-head">Get in Touch With Us</p>
    <p class="hft-desc"><span>Fixotech</span><br>Engineering Systems Pvt. Ltd.</p>
    <p class="hft-lead">Send your drawings and get the right support, factory-direct. Our engineers reply with a coordinated kit of channels, fittings, rods, clamps and trays, priced straight from our Bengaluru factory.</p>
    <div class="hft-acts">
      <a class="hft-a" href="${telHref(C.phones[0])}"><span class="hft-i">${ICO.ph}</span><small>Call sales</small><strong>${esc(C.phones[0])}</strong><em>Mon–Sat, 9:00–5:30</em></a>
      <a class="hft-a wa" href="${waText('Hello Fixotech, I need support systems for a project.')}" rel="noopener"><span class="hft-i">${ICO.wa}</span><small>WhatsApp</small><strong>${esc(C.phones[2])}</strong><em>Send BOQ or photos</em></a>
      <a class="hft-a" href="mailto:${C.email}"><span class="hft-i">${ICO.ml}</span><small>Email</small><strong>${C.email}</strong><em>Drawings and tenders</em></a>
    </div>
    <div class="hft-grid">
      <form class="hft-form" data-waform data-subject="Website enquiry">
        <p class="hft-fhead"><span>Quick</span> enquiry</p>
        <label><span class="sr">Name</span><input name="n" placeholder="Name" required autocomplete="name"></label>
        <label><span class="sr">Phone</span><input name="p" placeholder="Phone" required type="tel" inputmode="tel" autocomplete="tel"></label>
        <label class="full"><span class="sr">What do you need?</span><select name="r" aria-label="What do you need?"><option value="" selected disabled>What do you need?</option>${CATEGORIES.map(c => `<option>${esc(c.name)}</option>`).join('')}${APPS.map(a => `<option>${esc(a.name)}</option>`).join('')}<option>Complete project kit</option></select></label>
        <label class="full"><span class="sr">Details</span><textarea name="m" rows="3" placeholder="Sizes, quantities, finish, site location"></textarea></label>
        <button type="submit" class="full">Send on WhatsApp</button>
      </form>
      <div class="hft-off">
        <div><h2>Head office &amp; factory</h2><address>${esc(C.address.street)},<br>${esc(C.address.locality)}, ${esc(C.address.region)} ${esc(C.address.postalCode)}</address>
          <p>Landline <a href="${FOOT.phone[1]}">${FOOT.phone[0]}</a><br>${C.phones.map(p => `<a href="${telHref(p)}">${esc(p)}</a>`).join(' · ')}</p>
          <a class="hft-dir" href="https://www.google.com/maps?q=${C.geo.lat},${C.geo.lng}" rel="noopener">Get directions ${ARR}</a></div>
        <div><h2>${esc(C.branch.name)}</h2><address>${esc(C.branch.street)},<br>${esc(C.branch.locality)} ${esc(C.branch.postalCode)}</address>
          ${(C.branch.phones || []).length ? `<p>${C.branch.phones.map(p => `<a href="${telHref(p)}">${esc(p)}</a>`).join(' · ')}</p>` : ''}</div>
      </div>
    </div>
    <nav class="hft-links" aria-label="Footer">
      <div><h2>Products</h2><ul>${CATEGORIES.map(c => `<li><a href="${catUrl(c)}">${esc(c.name)}</a></li>`).join('')}</ul></div>
      <div><h2>Company</h2><ul><li><a href="/about/">About Fixotech</a></li><li><a href="/heritage/">Our heritage</a></li><li><a href="/manufacturing/">Manufacturing</a></li><li><a href="/structural-supports/">Structural supports</a></li><li><a href="/solutions/">Solutions</a></li><li><a href="/projects/">Projects</a></li><li><a href="/quote/">Get a quote</a></li><li><a href="/your-project-our-supply/">Your project, our supply</a></li><li><a href="/updates/">Updates</a></li><li><a href="/faq/">FAQ</a></li><li><a href="/contact/">Contact</a></li></ul></div>
      <div><h2>We supply</h2><ul>${CITIES.map(c => `<li><a href="/locations/${c.slug}/">Cable trays in ${esc(c.name)}</a></li>`).join('')}<li><a href="/locations/">All locations</a></li></ul></div>
      <div><h2>Fixotech online</h2><ul><li><a href="${C.mainSite}" rel="noopener">fixotechcabletrays.in</a></li><li><a href="${C.otherSite}" rel="noopener">fixotech.in</a></li><li><a href="mailto:${C.email}">${C.email}</a></li>${C.phones.map(p => `<li><a href="${telHref(p)}">${esc(p)}</a></li>`).join('')}</ul></div>
    </nav>
    <p class="hft-note"><strong>About this website.</strong> An information and updates site operated on behalf of ${esc(C.legalName)}, Bengaluru. For the full catalogue, quotes and orders, visit the official website <a href="${C.mainSite}" rel="noopener">fixotechcabletrays.in</a>.</p>
  </div>
  <div class="hft-particles" aria-hidden="true"><canvas></canvas></div>
</footer>
<div class="hft-copy">© Copyright ${new Date().getFullYear()} ${esc(C.legalName)} All rights reserved. <a href="/sitemap.xml">Sitemap</a> | <a href="/admin/" rel="nofollow">Login</a></div>
<div class="mbar"><a href="${telHref(C.phones[0])}">Call</a><a href="${WA}" rel="noopener">WhatsApp</a><a href="/#quote">Get quote</a></div>
<script>window.FX_WA="${C.whatsapp}"</script><script src="/assets/site.js?v=${V_JS}" defer></script>${STATIC_HOST ? `<script src="/assets/updates-live.js?v=${ver('assets/updates-live.js')}" defer></script>` : ''}
</body>
</html>`;
  }

  /* ---------- pieces ---------- */
  const vid = (name, label, cls = 'lvid') => `<video class="${cls}" muted loop playsinline preload="none" poster="/media/${name}.jpg" data-src="/media/${name}.mp4" aria-label="${esc(label)}"></video>`;
  const catCard = c => `<article class="card"><a href="${catUrl(c)}" class="card-img"><img src="${img(c.img)}" alt="${esc(c.name)} by Fixotech, Bengaluru" loading="lazy" width="600" height="420">${c.video ? vid(c.video, c.name + ' product video', 'card-vid') : ''}</a>
    <div class="card-b"><h3><a href="${catUrl(c)}">${esc(c.name)}</a></h3><p>${esc(c.short)}</p><div class="card-l"><a href="${catUrl(c)}">${itemsOf(c.slug).length} products ${ICON.arrow}</a><a href="${c.official}" rel="noopener">Official site</a></div></div></article>`;
  const itemCard = i => `<a class="pcard" href="${itemUrl(i)}" data-name="${esc((i.name + ' ' + i.short + ' ' + catOf(i.cat).name).toLowerCase())}"><span class="pcard-img"><img src="${img(i.img)}" alt="${esc(i.name)} manufactured by Fixotech" loading="lazy"></span><span class="pcard-b"><strong>${esc(i.name)}</strong><small>${esc(i.short)}</small></span></a>`;
  const postCard = p => `<article class="post-card">${p.images?.[0] ? `<a href="/updates/${p.slug}/" class="pc-img"><img src="${esc(p.images[0].src)}" alt="${esc(p.images[0].alt || p.title)}" loading="lazy" width="640" height="400"></a>` : ''}
    <div class="pc-b"><time datetime="${p.date}">${fmtDate(p.date)}</time><h3><a href="/updates/${p.slug}/">${esc(p.title)}</a></h3><p>${esc(p.summary || plain(p.body).slice(0, 160))}</p></div></article>`;
  const faqHtml = list => `<div class="faq">${list.map(([q, a]) => `<details><summary>${esc(q)}</summary><div class="faq-a">${autolink(md(a))}</div></details>`).join('')}</div>`;
  const howSteps = (steps, label) => `<ol class="how" aria-label="${esc(label)}">${steps.map(([t, d], n) => `<li class="reveal" style="--d:${n * 120}ms"><span class="how-n">${n + 1}</span><strong>${esc(t)}</strong><span>${esc(d)}</span></li>`).join('')}</ol>`;

  const partCard = slug => { const i = item(slug); if (!i) return ''; return `<div class="part" tabindex="0"><div class="part-in">
    <div class="part-f"><span class="part-img"><img src="${img(i.img)}" alt="${esc(i.name)} by Fixotech" loading="lazy"></span><span class="part-b"><strong>${esc(i.name)}</strong><small>${esc(i.short)}</small><em>Hover to see how it works</em></span></div>
    <div class="part-k"><strong>${esc(i.name)}</strong><ul>${i.features.slice(0, 3).map(f => `<li>${esc(f)}</li>`).join('')}</ul>${i.specs[0] ? `<p class="part-spec"><b>${esc(i.specs[0][0])}:</b> ${esc(i.specs[0][1])}</p>` : ''}<a href="${itemUrl(i)}">How it works ${ARR}</a></div>
  </div></div>`; };
  const ICO = {
    ph: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>',
    wa: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm4.5 12.1c-.25-.12-1.47-.72-1.7-.8-.23-.09-.4-.13-.56.12-.17.25-.65.8-.8.97-.14.17-.3.19-.54.06a6.7 6.7 0 0 1-3.34-2.92c-.25-.43.25-.4.72-1.34.08-.16.04-.3-.02-.43l-.76-1.83c-.2-.48-.4-.41-.56-.42h-.47a.9.9 0 0 0-.65.3 2.7 2.7 0 0 0-.85 2.02 4.7 4.7 0 0 0 1 2.5 10.8 10.8 0 0 0 4.13 3.65c1.54.66 2.14.72 2.9.6.47-.07 1.47-.6 1.67-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.29z"/></svg>',
    ml: '<svg viewBox="0 0 24 24"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7.2L4 7.3V17h16V7.3z"/></svg>'
  };
  const contact = '', contactBlock = '';

  const quoteBlock = `<section class="quote" id="quote"><div class="wrap quote-in">
  <div class="reveal"><p class="eyebrow eyebrow-l">Quick quote</p><h2>Get a cable tray price in Bangalore today</h2><p>Tell us what you need. Your message opens in WhatsApp, ready to send to our sales team. No sign-up.</p>
    <ul class="hero-checks"><li>Factory-direct pricing</li><li>Reply within working hours</li><li>BOQ and drawings welcome</li></ul></div>
  <form class="qform reveal" id="qform">
    <label>Your name<input name="n" required autocomplete="name"></label>
    <label>Phone<input name="p" type="tel" required autocomplete="tel"></label>
    <label>Product<select name="r">${CATEGORIES.map(c => `<optgroup label="${esc(c.name)}">${itemsOf(c.slug).map(i => `<option>${esc(i.name)}</option>`).join('')}</optgroup>`).join('')}<option>Other / full BOQ</option></select></label>
    <label>Size, quantity and site<textarea name="m" rows="3" placeholder="e.g. 300 x 50 perforated, 200 m, HDG, Whitefield"></textarea></label>
    <button class="btn btn-big" type="submit">Send on WhatsApp</button>
    <p class="qalt">Or email <a href="mailto:${C.email}">${C.email}</a> · call <a href="${telHref(C.phones[0])}">${esc(C.phones[0])}</a></p>
  </form>
</div></section>`;

  /* ---------- write helpers ---------- */
  const out = (p, html) => { const f = path.join(DIST, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'public'), DIST, { recursive: true });
  const up = path.join(ROOT, 'content', 'uploads'); if (fs.existsSync(up)) fs.cpSync(up, path.join(DIST, 'uploads'), { recursive: true });

  /* ---------- home ---------- */
  const PROJ_PHOTOS = ['ceiling-tray-network', 'switch-room-trays', 'tray-ceiling-bends', 'vertical-bends', 'ladder-bend-run', 'perforated-tray-run', 'factory-ceiling-trays', 'tray-hanger-detail', 'tray-riser-run', 'factory-ceiling-wide', 'tray-wall-bends', 'ladder-tray-closeup'];
  const PROJ_ALT = 'Fixotech cable tray and support system installation';
  const projGrid = (list, cls = '') => `<div class="pgal ${cls}">${list.map((f, n) => `<figure class="reveal"><img src="/img/p/${f}.webp" alt="${PROJ_ALT} ${n + 1}" loading="lazy"></figure>`).join('')}</div>`;
  const FACTORY = [['shearing-line', 'Sheet shearing'], ['cnc-press-brake', 'CNC press brake bending'], ['workshop-floor', 'Fabrication workshop'], ['roll-forming-line', 'Roll-forming line'], ['sheet-shearing', 'Hydraulic shear']];
  const factoryStrip = (list = FACTORY, cls = '') => `<div class="fstrip ${cls}">${list.map(([f, cap]) => `<figure class="reveal"><img src="/img/f/${f}.webp" alt="${esc(cap)} at the Fixotech manufacturing unit, Bengaluru" loading="lazy"><figcaption>${esc(cap)}</figcaption></figure>`).join('')}</div>`;
  const USE_PHOTOS = [['warehouse-cable-trays', 'Warehouse cable tray network', 'Ladder trays over a fulfilment-centre floor'],
    ['perforated-tray-lighting', 'Perforated tray carrying light fittings', 'Trays doubling as lighting supports'],
    ['tray-feature-lighting', 'Feature lighting on cable trays', 'Lamps hung straight from the tray'],
    ['multi-tier-ladder-trays', 'Multi-tier ladder trays', 'Stacked tiers for power and data']];
  const useGrid = list => `<div class="ugrid">${list.map(([f, t, d]) => `<figure class="reveal"><img src="/img/i/${f}.webp" alt="${esc(t)}: Fixotech cable tray installation" loading="lazy"><figcaption><strong>${esc(t)}</strong><span>${esc(d)}</span></figcaption></figure>`).join('')}</div>`;
  const SOLAR = [['solar-panels-rooftop', 'Rooftop solar array on Fixotech structures'], ['solar-elevated-structure', 'Elevated solar mounting structure'], ['solar-tilt-rails', 'Tilted rails and legs ready for panels'],
    ['solar-assembly-hands', 'Bolted solar structure assembly on site'], ['solar-array-rooftop', 'Solar rows on an industrial roof'], ['solar-legs-parapet', 'Solar legs fixed along the parapet'],
    ['solar-rail-splice', 'Rail splice and clamp detail'], ['solar-under-panel', 'Under-panel view of the mounting structure'], ['solar-tilt-leg', 'Front and rear tilt legs'],
    ['solar-rails-closeup', 'Mounting rail close-up'], ['solar-frame-array', 'Solar frame array before panel fixing']];
  const RATIO = { 'solar-panels-rooftop': 1.5, 'solar-array-rooftop': 1.5, 'solar-elevated-structure': .56, 'solar-assembly-hands': .56, 'solar-rail-splice': .56, 'solar-rails-closeup': .56 };
  const solarGrid = (list = SOLAR, cls = '') => `<div class="sgal ${cls}">${list.map(([f, a]) => `<figure class="reveal" style="--r:${RATIO[f] || 1.78}"><img src="/img/s/${f}.webp" alt="${esc(a)}, Fixotech solar mounting structure" loading="lazy"><figcaption>${esc(a)}</figcaption></figure>`).join('')}</div>`;
  const home = page({
    urlPath: '/', title: 'Best Cable Tray Manufacturer in Bangalore | Fixotech', image: '/media/hero3d.jpg',
    head: `<link rel="modulepreload" href="/vendor/three.module.js"><script type="importmap">{"imports":{"three":"/vendor/three.module.js"}}</script><script type="module" src="/assets/hero3d.js?v=${ver('assets/hero3d.js')}"></script>`,
    desc: 'Fixotech: ISO 9001:2015 cable tray manufacturer in Bangalore for 20+ years. Ladder, perforated and raceway trays, strut supports, pipe clamps. Cost-effective, factory-direct.',
    keywords: ['best cable tray manufacturers in Bangalore', 'cost effective cable tray manufacturing Bangalore', 'quality cable trays Bangalore', 'cable tray manufacturer in Bangalore', 'cable tray manufacturer in Bengaluru', 'ladder cable tray', 'perforated cable tray', 'raceway cable tray', 'strut channel', 'pipe clamps', 'solar mounting structure'],
    images: [...PROJ_PHOTOS.map(f => [`/img/p/${f}.webp`, PROJ_ALT]), ...FACTORY.map(([f, c]) => [`/img/f/${f}.webp`, c + ' at the Fixotech manufacturing unit']), ...USE_PHOTOS.map(([f, t]) => [`/img/i/${f}.webp`, t]), ...SOLAR.slice(0, 6).map(([f, a]) => [`/img/s/${f}.webp`, a])],
    ld: [bizLd, { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: cfg.siteName, publisher: { '@id': ORG_ID }, inLanguage: cfg.lang },
      { '@type': 'ItemList', name: 'Fixotech product ranges', itemListElement: CATEGORIES.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(catUrl(c)), name: c.name })) }, faqLd(FAQ_GROUPS[0][1].concat(FAQ_GROUPS[1][1]))],
    body: `
<section class="h3d" aria-label="Fixotech installation, assembled as you scroll">
  <div class="h3d-pin">
    <img class="h3d-poster" src="/media/hero3d.jpg" alt="Fixotech cable tray, strut channel and pipe support installation" width="1600" height="900" fetchpriority="high">
    <canvas id="hero3d" aria-hidden="true"></canvas>
    <div class="h3d-shade" aria-hidden="true"></div>
    <div class="wrap h3d-ui">
      <div class="h3d-intro h3d-step on" data-a="-1" data-b=".05">
        <p class="eyebrow">Fixotech Engineering Systems · Bengaluru</p>
        <h1>Everything that holds your services up.</h1>
        <p class="lead">Strut channel, cable tray, pipe, HVAC, sprinkler, riser and solar support systems, made in Bengaluru and bolted together on site without welding.</p>
        <p class="hero-cta"><a class="btn" href="/quote/">Get a quote</a><a class="btn btn-line" href="/solutions/">Explore solutions</a></p>
        <p class="h3d-hint"><span></span>Scroll to build the installation</p>
      </div>
      ${HERO_STEPS.slice(1).map(([a, b, n, t, d, slug]) => `<div class="h3d-step h3d-cap${n ? '' : ' h3d-end'}" data-a="${a}" data-b="${b}">${n ? `<span class="h3d-n">${n}</span>` : ''}<h2>${esc(t)}</h2><p>${esc(d)}</p>${slug && item(slug) ? `<a href="${item(slug).official}" rel="noopener">${esc(item(slug).name)} ${ARR}</a>` : `<p class="hero-cta"><a class="btn" href="/quote/">Get a quote</a><a class="btn btn-line" href="${MAIN}all-products/1" rel="noopener">Full catalogue ${ARR}</a></p>`}</div>`).join('')}
    </div>
    <div class="h3d-rail" aria-hidden="true"><i></i></div>
    <p class="h3d-wm">© Fixotech Engineering Systems</p>
  </div>
</section>
<nav class="ribbon" aria-label="Product ranges"><div class="ribbon-track">${[0, 1].map(k => `<ul${k ? ' aria-hidden="true"' : ''}>${CATEGORIES.map(c => `<li><a href="${catUrl(c)}"${k ? ' tabindex="-1"' : ''}><span class="rb-img"><img src="${img(c.img)}" alt="" loading="lazy" width="60" height="44"></span><span class="rb-t"><strong>${esc(c.name)}</strong><small>${itemsOf(c.slug).length} products</small></span></a></li>`).join('')}</ul>`).join('')}</div></nav>

<section class="stats"><div class="wrap stats-in">
  <div><strong>20+ years</strong><span>Manufacturing cable management systems</span></div>
  <div><strong>${ITEMS.length}+ products</strong><span>Across ${CATEGORIES.length} ranges, one manufacturer</span></div>
  <div><strong>ISO 9001:2015</strong><span>Certified, with ITC-tested products</span></div>
  <div><strong>7 cities</strong><span>${LOCATIONS.join(', ')}</span></div>
</div></section>

<section class="logos" aria-label="Customers"><div class="wrap"><p class="logos-h">Trusted on projects for</p></div>
  ${[CLIENTS.slice(0, 11), CLIENTS.slice(11)].map((row, r) => `<div class="lmq${r ? ' rev' : ''}"><div class="lmq-track">${[0, 1].map(k => `<ul${k ? ' aria-hidden="true"' : ''}>${row.map(([n, f]) => `<li><img src="/img/clients/${f}.webp" alt="${k ? '' : esc(n) + ' logo'}" title="${esc(n)}" loading="lazy"></li>`).join('')}</ul>`).join('')}</div></div>`).join('')}
  <p class="sr">Fixotech customers include ${esc(CLIENTS.map(c => c[0]).join(', '))}.</p>
</section>

<section class="sec" id="why"><div class="wrap">
  <div class="sec-h center reveal"><p class="eyebrow">Why Fixotech</p><h2>Quality you can see. Prices that make sense.</h2><p>Why contractors, consultants and EPC companies rate Fixotech among the best cable tray manufacturers in Bangalore.</p></div>
  <div class="why">${WHY.map(([h, k, t]) => `<article class="why-c reveal"><p class="why-k">${esc(k)}</p><h3>${esc(h)}</h3><p>${autolink(esc(t), '', 2)}</p></article>`).join('')}</div>
</div></section>

<section class="sec sec-alt" id="products"><div class="wrap">
  <div class="sec-h reveal"><div><p class="eyebrow">Products</p><h2>Explore the complete Fixotech range</h2></div><p>${ITEMS.length}+ products across ${CATEGORIES.length} ranges. Pick a range to see every product in it.</p></div>
  <div class="xp" data-xp>
    <div class="xp-tabs" role="tablist">${CATEGORIES.map((c, n) => `<button role="tab" type="button" class="${n ? '' : 'on'}" data-xp-tab="${n}"><img src="${img(c.img)}" alt="" loading="lazy"><span>${esc(c.name)}</span><small>${itemsOf(c.slug).length}</small></button>`).join('')}</div>
    <div class="xp-panels">${CATEGORIES.map((c, n) => `<div class="xp-panel${n ? '' : ' on'}" role="tabpanel" data-xp-panel="${n}">
      <div class="xp-head"><div class="xp-img"><img src="${img(c.img)}" alt="${esc(c.name)} by Fixotech" loading="lazy"></div><div><h3><a href="${catUrl(c)}">${esc(c.name)}</a></h3><p>${esc(c.short)}</p><p><a class="btn btn-sm" href="${catUrl(c)}">See the range</a> <a class="btn btn-line btn-sm" href="${waText('Hello Fixotech, I need a quote for ' + c.name + '.')}" rel="noopener">Quote on WhatsApp</a></p></div></div>
      <div class="xp-items">${itemsOf(c.slug).map(itemCard).join('')}</div></div>`).join('')}</div>
  </div>
  <p class="center mt"><a class="btn btn-line" href="/products/">Browse the full catalogue</a></p>
</div></section>

<section class="sec" id="solutions"><div class="wrap">
  <div class="sh"><p class="eyebrow">Support selector</p><h2>What are you supporting?</h2><p>Pick a service. The drawing shows how a Fixotech support is built, and every label links to the product.</p></div>
  <div class="sel" data-sel>
    <div class="sel-tabs" role="tablist">${APPS.map((a, n) => `<button type="button" role="tab" class="${n ? '' : 'on'}" data-sel-tab="${n}"><span class="sel-n">0${n + 1}</span>${esc(a.name)}</button>`).join('')}</div>
    <div class="sel-panels">${APPS.map((a, n) => `<div class="sel-p${n ? '' : ' on'}" data-sel-panel="${n}">
      <div class="sel-dg">${diagram(a.diagram, URLS, a.name + ' diagram')}</div>
      <div class="sel-info"><h3>${esc(a.name)}</h3><p>${esc(a.short)}</p>
        <ul class="chips">${a.parts.slice(0, 6).map(s => item(s) ? `<li><a href="${item(s).official}" rel="noopener">${esc(item(s).name)}</a></li>` : '').join('')}</ul>
        <p><a class="btn btn-dark btn-sm" href="${appUrl(a)}">Explore ${esc(a.name.toLowerCase())} ${ARR}</a></p></div></div>`).join('')}</div>
  </div>
</div></section>

<section class="promo3d"><div class="wrap promo3d-in">
  <div><p class="eyebrow eyebrow-l">Structural supports</p><h2>Explore the strut system in 3D</h2><p>See how 41 × 41 strut channel, brackets, base plates and clamps come together, finish by finish, application by application.</p></div>
  <a class="btn" href="/structural-supports/">Open structural supports ${ARR}</a>
</div></section>

<section class="heri-band" aria-label="Our heritage"><div class="wrap heri-band-h"><div><p class="eyebrow">Since our first website</p><h2>The installations Fixotech is known for</h2></div><p>Cable management, perforated and ladder trays, ceiling raceways and marine trays: the systems on our original fixotech.in banners, still made in our Bengaluru factory. <a href="/heritage/">Our heritage ${ARR}</a></p></div>
${heriSlider()}
</section>

<section class="sec" id="projects"><div class="wrap">
  <div class="sec-h reveal"><div><p class="eyebrow">Projects</p><h2>Our work on site</h2></div><p><a href="/projects/">See all project photos →</a></p></div>
  <ul class="chips">${INDUSTRIES.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
  ${projGrid(PROJ_PHOTOS.slice(0, 8))}
</div></section>

<section class="sec sec-dark2" id="solar"><div class="wrap">
  <div class="sh sh-row"><div><p class="eyebrow eyebrow-l">Solar structures on site</p><h2>Rooftop solar, bolted together</h2></div><a href="/applications/solar-mounting-structures/">Solar mounting structures ${ARR}</a></div>
  ${solarGrid(SOLAR.slice(0, 6), 'dark')}
</div></section>

<section class="sec sec-dark" id="your-project"><div class="wrap">
  <div class="sec-h reveal"><div><p class="eyebrow eyebrow-l">Your project, our supply</p><h2>We supply your project the way you would run it yourself</h2></div><p>Cost-effective, never compromising on quality, and on time. <a href="/your-project-our-supply/">How we work →</a></p></div>
  <div class="pillars">${SUPPLY_PILLARS.map(([t, d]) => `<div class="pillar reveal"><strong>${esc(t)}</strong><span>${esc(d)}</span></div>`).join('')}</div>
  ${factoryStrip(FACTORY.slice(1, 5), 'dark')}
  <ol class="timeline">${SUPPLY_STEPS.map(([t, d], n) => `<li class="reveal" style="--d:${n * 90}ms"><span class="tl-n">${n + 1}</span><strong>${esc(t)}</strong><span>${esc(d)}</span></li>`).join('')}</ol>
</div></section>

<section class="sec sec-alt" id="faq"><div class="wrap narrow"><div class="sec-h"><div><p class="eyebrow">FAQ</p><h2>Frequently asked questions</h2></div><p><a href="/faq/">All ${FAQS.length} questions →</a></p></div>${faqHtml(FAQ_GROUPS[0][1].concat(FAQ_GROUPS[1][1]).slice(0, 8))}</div></section>

<section class="sec" id="about"><div class="wrap two">
  <div class="reveal"><p class="eyebrow">Our factory</p><h2>Cost-effective manufacturing in Bangalore, start to finish</h2>
    ${autolink(`<p>Fixotech is an ISO 9001:2015 certified company manufacturing cable management systems and accessories, including ladder trays, perforated trays and raceways, from MS sheet, GI sheet, aluminium and stainless steel. Punching, perforating and CNC press-brake bending all happen in-house at our Abbigere factory, keeping quality in our hands and costs down for you.</p>`, '/', 4)}
    <ol class="process">${PROCESS.map(([a, b]) => `<li><strong>${esc(a)}</strong><span>${esc(b)}</span></li>`).join('')}</ol></div>
  <div class="reveal">${useGrid(USE_PHOTOS)}<div class="mat-grid">
    ${FINISHES.map(([a, b]) => `<div><strong>${esc(a)}</strong><span>${esc(b)}</span></div>`).join('')}
  </div><ul class="std-row">${STANDARDS.map(([a]) => `<li>${esc(a)}</li>`).join('')}</ul></div>
</div></section>

<section class="sec sec-dark2" id="locations"><div class="wrap">
  <div class="sh"><p class="eyebrow eyebrow-l">Where we deliver</p><h2>From Bengaluru to your site</h2><p>Regular supply across South India and beyond, with a branch office in Kochi. <a href="/locations/">All locations</a></p></div>
  <div class="cities">${CITIES.map((c, n) => `<a class="city" href="${cityUrl(c)}" style="--d:${n * 80}ms"><span class="pin"></span><strong>${esc(c.name)}</strong><small>${esc(c.state)}</small></a>`).join('')}</div>
</div></section>

${quoteBlock}

<section class="sec" id="updates"><div class="wrap">
  <div class="sec-h"><div><p class="eyebrow">News</p><h2>Latest updates</h2></div><p><a href="/updates/">All updates →</a></p></div>
  <div class="posts" data-live-posts="3">${pubPosts.slice(0, 3).map(postCard).join('') || '<p>Updates coming soon.</p>'}</div>
</div></section>

<section class="sec" id="searches"><div class="wrap two">
  <div><h2>Popular searches</h2><p class="muted">People find Fixotech when they search for:</p><ul class="tags tag-links">${SEARCH_TAGS.map(([t, u]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ul></div>
  <div><h2>Areas we serve</h2><p class="muted">From our Abbigere factory we supply cable trays and supports across Bengaluru and South India, and dispatch pan-India.</p><ul class="tags">${[...LOCATIONS.slice(1), ...AREAS].map(a => `<li>Cable trays in ${esc(a)}</li>`).join('')}</ul></div>
</div></section>
${contactBlock}`
  });
  out('index.html', home);

  /* ---------- catalogue index ---------- */
  out('products/index.html', page({
    urlPath: '/products/', title: 'Cable Tray & Support System Products | Fixotech Bangalore',
    desc: `All ${ITEMS.length}+ Fixotech products: ladder, perforated and raceway cable trays, fittings, strut channel, square tube, pipe clamps, threaded rods and solar structures. Made in Bengaluru.`,
    keywords: ['cable tray products', 'cable tray catalogue', 'cable tray accessories', 'strut channel products', 'pipe clamps', 'Fixotech products'],
    images: ITEMS.map(i => [img(i.img), i.name]),
    ld: [crumbs([['Home', '/'], ['Products', '/products/']]), { '@type': 'ItemList', name: 'Fixotech products', itemListElement: ITEMS.map((i, n) => ({ '@type': 'ListItem', position: n + 1, url: abs(itemUrl(i)), name: i.name })) }],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>Products</span></nav>
<section class="sec sec-top"><div class="wrap">
  <p class="eyebrow">Catalogue</p><h1>Fixotech products</h1>
  <p class="lead">${ITEMS.length}+ products across ${CATEGORIES.length} ranges, all manufactured by Fixotech in Bengaluru. Search or jump to a range.</p>
  <div class="cat-tools"><input type="search" id="psearch" placeholder="Search products, e.g. beam clamp, 41x41, sprinkler" aria-label="Search products"><div class="cat-jump">${CATEGORIES.map(c => `<a href="#${c.slug}">${esc(c.name)}</a>`).join('')}</div></div>
  ${CATEGORIES.map(c => `<section class="cat-sec" id="${c.slug}"><div class="cat-sec-h"><h2><a href="${catUrl(c)}">${esc(c.name)}</a></h2><a href="${catUrl(c)}">Range details ${ICON.arrow}</a></div><div class="pgrid">${itemsOf(c.slug).map(itemCard).join('')}</div></section>`).join('')}
  <section class="cat-sec"><div class="cat-sec-h"><h2>Where these products are made</h2></div>${factoryStrip(FACTORY.slice(0, 4), 'f4')}</section>
  <p class="muted" id="pnone" hidden>No products match. Try another word, or <a href="/#quote">ask us</a>: we make custom items too.</p>
</div></section>
${quoteBlock}`
  }));

  /* ---------- category pages ---------- */
  CATEGORIES.forEach(c => {
    const list = itemsOf(c.slug);
    out(`products/${c.slug}/index.html`, page({
      urlPath: catUrl(c), title: `${c.name} Manufacturer in Bangalore | Fixotech`, desc: `${c.short} Made by Fixotech Engineering Systems, an ISO 9001:2015 manufacturer in Bengaluru. Sizes, finishes and quotes.`.slice(0, 160),
      keywords: c.keywords, image: img(c.img), images: [[img(c.img), c.name], ...list.map(i => [img(i.img), i.name])],
      ld: [bizLd, crumbs([['Home', '/'], ['Products', '/products/'], [c.name, catUrl(c)]]),
        { '@type': 'CollectionPage', name: c.name, url: abs(catUrl(c)), about: c.intro, hasPart: list.map(i => ({ '@type': 'Product', name: i.name, url: abs(itemUrl(i)), image: abs(img(i.img)), brand: { '@type': 'Brand', name: 'Fixotech' } })) }, faqLd(c.faq)],
      body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/products/">Products</a> › <span>${esc(c.name)}</span></nav>
<section class="sec sec-top prod"><div class="wrap two vcenter">
  <div><p class="eyebrow">Fixotech · Bengaluru</p><h1>${esc(c.name)}</h1>${autolink(`<p class="lead">${esc(c.intro)}</p>`, catUrl(c), 6)}
    <p class="hero-cta"><a class="btn btn-big" href="${waText('Hello Fixotech, I need a quote for ' + c.name + '.')}" rel="noopener">Get a quote on WhatsApp</a><a class="btn btn-line btn-big" href="${c.official}" rel="noopener">View on official site</a></p></div>
  <div class="stage" data-tilt>${c.video ? `<div class="prod-vid">${vid(c.video, c.name + ' by Fixotech, product video')}</div>` : `<img class="stage-img" src="${img(c.img)}" alt="${esc(c.name)} manufactured by Fixotech in Bengaluru">`}</div>
</div></section>
<section class="sec sec-alt"><div class="wrap"><div class="sec-h"><div><p class="eyebrow">How it works</p><h2>From selection to installation</h2></div></div>${howSteps(c.how, c.name + ' installation steps')}</div></section>
<section class="sec"><div class="wrap"><div class="sec-h"><div><p class="eyebrow">${list.length} products</p><h2>The ${esc(c.name)} range</h2></div></div><div class="pgrid">${list.map(itemCard).join('')}</div></div></section>
<section class="sec sec-alt"><div class="wrap narrow"><h2>${esc(c.name)}: questions</h2>${faqHtml(c.faq)}</div></section>
<section class="sec"><div class="wrap"><h2>Other Fixotech ranges</h2><div class="grid">${CATEGORIES.filter(x => x !== c).slice(0, 4).map(catCard).join('')}</div></div></section>
${contactBlock}`
    }));
  });

  /* ---------- product pages ---------- */
  ITEMS.forEach(i => {
    const c = catOf(i.cat), sib = itemsOf(i.cat).filter(x => x !== i);
    const desc = `${i.short} ${i.name} by Fixotech, ISO 9001:2015 manufacturer in Bengaluru. Specifications, finishes and quotes.`.slice(0, 160);
    out(`products/${i.cat}/${i.slug}/index.html`, page({
      urlPath: itemUrl(i), title: `${i.name} | ${c.name} Manufacturer Bangalore | Fixotech`.replace(/^(.{0,68}).*$/, '$1'), desc,
      keywords: [i.name, `${i.name} manufacturer`, `${i.name} Bangalore`, ...c.keywords.slice(0, 3)], image: img(i.img), images: [[img(i.img), i.name]], ogType: 'product',
      ld: [crumbs([['Home', '/'], ['Products', '/products/'], [c.name, catUrl(c)], [i.name, itemUrl(i)]]),
        { '@type': 'Product', name: i.name, description: i.desc, image: abs(img(i.img)), brand: { '@type': 'Brand', name: 'Fixotech' }, manufacturer: { '@id': ORG_ID }, category: c.name, url: abs(itemUrl(i)), sameAs: i.official,
          additionalProperty: i.specs.map(([k, v]) => ({ '@type': 'PropertyValue', name: k, value: v })) }],
      body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/products/">Products</a> › <a href="${catUrl(c)}">${esc(c.name)}</a> › <span>${esc(i.name)}</span></nav>
<section class="sec sec-top prod"><div class="wrap two">
  <div class="stage-col">
    <div class="stage" data-tilt><div class="stage-glow" aria-hidden="true"></div><img class="stage-img" src="${img(i.img)}" alt="${esc(i.name)} manufactured by Fixotech in Bengaluru"></div>
    ${i.video ? `<div class="prod-vid">${vid(i.video, i.name + ' product video')}</div>` : ''}
  </div>
  <div><p class="eyebrow"><a href="${catUrl(c)}">${esc(c.name)}</a></p><h1>${esc(i.name)}</h1>${autolink(`<p class="lead">${esc(i.desc)}</p>`, itemUrl(i), 5)}
    <h2 class="h3">Key features</h2><ul class="ticks">${i.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
    <p class="hero-cta"><a class="btn btn-big" href="${waText('Hello Fixotech, I need a quote for ' + i.name + '.')}" rel="noopener">Get a quote on WhatsApp</a><a class="btn btn-line btn-big" href="${i.official}" rel="noopener">View on official site</a></p></div>
</div></section>
<section class="sec sec-alt"><div class="wrap two">
  <div><h2>Specifications</h2><table class="spec"><tbody>${i.specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table><p class="muted small">Custom sizes and finishes on request. Load values depend on size, span and support; ask our engineers.</p></div>
  <div><h2>Where it is used</h2><ul class="chips">${i.uses.map(u => `<li>${esc(u)}</li>`).join('')}</ul>
    <h2 class="mt">How it fits the system</h2>${howSteps(c.how.slice(0, 4), i.name + ' in the system')}</div>
</div></section>
${sib.length ? `<section class="sec"><div class="wrap"><div class="sec-h"><h2>More in ${esc(c.name)}</h2><a href="${catUrl(c)}">All ${itemsOf(c.slug).length} →</a></div><div class="pgrid">${sib.slice(0, 8).map(itemCard).join('')}</div></div></section>` : ''}
${quoteBlock}`
    }));
  });

  /* ---------- application pages ---------- */
  const APP_PHOTOS = { 'solar-mounting-structures': solarGrid(SOLAR), 'cable-tray-support-systems': useGrid(USE_PHOTOS) + projGrid(PROJ_PHOTOS.slice(0, 4)) };
  const APP_IMGS = { 'solar-mounting-structures': SOLAR.map(([f, a]) => [`/img/s/${f}.webp`, a]), 'cable-tray-support-systems': USE_PHOTOS.map(([f, t]) => [`/img/i/${f}.webp`, t]) };
  APPS.forEach(a => {
    const parts = a.parts.map(item).filter(Boolean);
    out(`applications/${a.slug}/index.html`, page({
      urlPath: appUrl(a), title: a.title, desc: `${a.short} Manufactured by Fixotech in Bengaluru and supplied across South India.`.slice(0, 160),
      keywords: [a.name, `${a.name} manufacturer`, `${a.name} Bangalore`, 'Fixotech'], image: APP_IMGS[a.slug]?.[0]?.[0] || img(parts[0]?.img || 'strut-channel'), images: [...(APP_IMGS[a.slug] || []), ...parts.map(i => [img(i.img), i.name])],
      ld: [crumbs([['Home', '/'], ['Solutions', '/solutions/'], [a.name, appUrl(a)]]), { '@type': 'Service', name: a.name, provider: { '@id': ORG_ID }, areaServed: CITIES.map(c => c.name), description: a.intro, url: abs(appUrl(a)) },
        { '@type': 'ItemList', name: `${a.name} components`, itemListElement: parts.map((i, n) => ({ '@type': 'ListItem', position: n + 1, item: { '@type': 'Product', name: i.name, image: abs(img(i.img)), url: i.official, brand: { '@type': 'Brand', name: 'Fixotech' } } })) }, faqLd(a.faq)],
      body: `<nav class="bc wrap"><a href="/">Home</a> / <a href="/solutions/">Solutions</a> / <span>${esc(a.name)}</span></nav>
<section class="sec sec-top"><div class="wrap app-hero">
  <div><p class="eyebrow">Fixotech solution</p><h1>${esc(a.name)}</h1>${autolink(`<p class="lead">${esc(a.intro)}</p>`, 5)}
    <p class="hero-cta"><a class="btn" href="${waText('Hello Fixotech, I need ' + a.name.toLowerCase() + ' for a project.')}" rel="noopener">Get a quote on WhatsApp</a><a class="btn btn-line" href="${MAIN}all-products/1" rel="noopener">Official catalogue ${ARR}</a></p></div>
  <div class="app-dg reveal-dg">${diagram(a.diagram, URLS, a.name + ' diagram')}<p class="small">Tap a label to see the product on fixotechcabletrays.in</p></div>
</div></section>
<section class="sec sec-steel"><div class="wrap"><div class="sh sh-l"><p class="eyebrow">Components</p><h2>What goes into it</h2></div><div class="parts">${a.parts.map(partCard).join('')}</div></div></section>
${APP_PHOTOS[a.slug] ? `<section class="sec"><div class="wrap"><div class="sh sh-l"><p class="eyebrow">On site</p><h2>${esc(a.name)}, installed</h2></div>${APP_PHOTOS[a.slug]}</div></section>` : ''}
<section class="sec"><div class="wrap two">
  <div><p class="eyebrow">Engineer’s notes</p><h2>Getting it right</h2><ol class="tips">${a.tips.map(t => `<li>${autolink(esc(t), 2)}</li>`).join('')}</ol></div>
  <div><p class="eyebrow">Questions</p><h2>${esc(a.name)}: FAQ</h2>${faqHtml(a.faq)}</div>
</div></section>
<section class="sec sec-steel"><div class="wrap"><div class="sh sh-l"><p class="eyebrow">Other solutions</p><h2>More Fixotech support systems</h2></div><div class="apps">${APPS.filter(x => x !== a).map(x => `<a class="app" href="${appUrl(x)}"><strong>${esc(x.name)}</strong><span>${esc(x.short)}</span><em>${ARR}</em></a>`).join('')}</div></div></section>
${contact}`
    }));
  });

  /* ---------- location pages ---------- */
  CITIES.forEach(c => {
    out(`locations/${c.slug}/index.html`, page({
      urlPath: cityUrl(c), title: `Strut, Cable Tray & Pipe Support Systems in ${c.name} | Fixotech`,
      desc: `Fixotech supplies strut channel, cable trays, cable tray supports, pipe clamps and MEP support systems to ${c.name}, ${c.state}. Manufactured in Bengaluru, factory-direct.`,
      keywords: [`cable tray manufacturer ${c.name}`, `strut channel ${c.name}`, `pipe support systems ${c.name}`, `cable tray suppliers ${c.name}`, `MEP supports ${c.name}`],
      ld: [crumbs([['Home', '/'], ['Locations', '/locations/'], [c.name, cityUrl(c)]]), { ...bizLd, '@id': abs(cityUrl(c)) + '#service', '@type': 'Service', name: `Support systems supply in ${c.name}`, provider: { '@id': ORG_ID }, areaServed: { '@type': 'City', name: c.name } }],
      body: `<nav class="bc wrap"><a href="/">Home</a> / <a href="/locations/">Locations</a> / <span>${esc(c.name)}</span></nav>
<section class="sec sec-top"><div class="wrap two">
  <div><p class="eyebrow">${esc(c.state)}</p><h1>Cable tray & support systems in ${esc(c.name)}</h1>
    <p class="lead">Fixotech manufactures strut channel, cable trays, pipe clamps and complete MEP support systems in Bengaluru and supplies projects in ${esc(c.name)}. ${esc(c.note)}</p>
    <p class="hero-cta"><a class="btn" href="${waText(`Hello Fixotech, I need support systems for a project in ${c.name}.`)}" rel="noopener">Quote for ${esc(c.name)}</a><a class="btn btn-line" href="${MAIN}" rel="noopener">fixotechcabletrays.in ${ARR}</a></p></div>
  <div class="city-card"><h2>Areas we supply</h2><ul class="chips">${c.hubs.map(h => `<li>${esc(h)}</li>`).join('')}</ul><h2>Typical projects</h2><ul class="chips">${c.sectors.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>
</div></section>
<section class="sec sec-steel"><div class="wrap"><div class="sh sh-l"><p class="eyebrow">Solutions for ${esc(c.name)}</p><h2>What we supply</h2></div><div class="apps">${APPS.map(x => `<a class="app" href="${appUrl(x)}"><strong>${esc(x.name)}</strong><span>${esc(x.short)}</span><em>${ARR}</em></a>`).join('')}</div></div></section>
<section class="sec"><div class="wrap"><div class="sh sh-l"><p class="eyebrow">Popular products</p><h2>Most ordered in ${esc(c.name)}</h2></div><div class="parts">${['ladder-tray', 'perforated-tray', 'uni-strut-channel', 'threaded-rod', 'split-clamp', 'beam-clamp-hanger', 'cantilever-arm', 'base-plate-uni-strut'].map(partCard).join('')}</div></div></section>
${contact}`
    }));
  });



  const SHOPFLOOR = [['factory-floor-overview', 'Factory floor, Abbigere'], ['roll-forming-line', 'Roll-forming line'], ['coil-unloading', 'Steel coils arriving'], ['cnc-press-brake', 'CNC press brake']];
  /* ---------- structural supports (animated strut story) ---------- */
  const STRUCT = fs.readFileSync(path.join(ROOT, 'lib', 'structural.html'), 'utf8');
  out('structural-supports/index.html', page({ urlPath: '/structural-supports/', title: 'Structural Support Systems | 41×41 Strut Channel, Brackets & Clamps | Fixotech',
    desc: 'Explore Fixotech structural supports in 3D: 41×41 strut channel, square tube, base plates, brackets, beam clamps and pipe clamps for HVAC, solar, fire-fighting and MEP.',
    keywords: ['structural support systems', 'strut channel support system', '41x41 strut channel', 'MEP structural supports', 'solar structure supports', 'HVAC supports Bangalore'],
    ld: [crumbs([['Home', '/'], ['Structural supports', '/structural-supports/']]), { '@type': 'WebPage', name: 'Fixotech structural support systems', about: 'Strut channel and modular support systems', publisher: { '@id': ORG_ID } }],
    head: `<link rel="modulepreload" href="/vendor/three.module.js"><script type="importmap">{"imports":{"three":"/vendor/three.module.js"}}</script>
<style>#fx .fx-nav{display:none!important}#fx .fx-stage{top:72px!important;height:calc(100vh - 72px)!important;height:calc(100svh - 72px)!important}.struct-page .mainband{margin-top:0}</style>`,
    images: SOLAR.map(([f, a]) => [`/img/s/${f}.webp`, a]),
    body: `<div class="struct-page">${STRUCT}</div>
<section class="sec sec-dark2"><div class="wrap"><div class="sh sh-row"><div><p class="eyebrow eyebrow-l">Built on site</p><h2>Structural supports, installed</h2></div><a href="/projects/">All project photos ${ARR}</a></div>${solarGrid(SOLAR.slice(0, 8), 'dark')}</div></section>
<section class="sec"><div class="wrap"><div class="sh sh-l"><p class="eyebrow">Made here</p><h2>From our own factory floor</h2></div>${factoryStrip(SHOPFLOOR)}</div></section>` }));

  const crumb = (name, url) => `<nav class="bc wrap"><a href="/">Home</a> / <span>${esc(name)}</span></nav>`;
  const hero2 = (k, h, lead, btns = '') => `<section class="ph"><div class="wrap"><p class="eyebrow">${k}</p><h1>${h}</h1><p class="lead">${lead}</p>${btns}</div></section>`;
  const appCard = x => `<a class="app" href="${appUrl(x)}"><strong>${esc(x.name)}</strong><span>${esc(x.short)}</span><em>${ARR}</em></a>`;

  out('solutions/index.html', page({ urlPath: '/solutions/', title: 'Support System Solutions | Cable Tray, Pipe, HVAC, Sprinkler & Solar | Fixotech',
    desc: 'Fixotech support solutions for cable trays, pipes, HVAC ducts, fire sprinklers, risers and solar structures. See how each is built, with every component linked.',
    ld: [crumbs([['Home', '/'], ['Solutions', '/solutions/']]), { '@type': 'ItemList', itemListElement: APPS.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(appUrl(a)), name: a.name })) }],
    body: `${crumb('Solutions')}${hero2('Solutions', 'What are you supporting?', 'Six ways Fixotech holds building services in place. Each drawing shows how the support is built; tap a label to see that product.')}
<section class="sec sec-top"><div class="wrap sol-list">${APPS.map((a, n) => `<article class="sol${n % 2 ? ' rev' : ''}"><div class="sol-dg">${diagram(a.diagram, URLS, a.name + ' diagram')}</div><div><span class="sel-n">0${n + 1}</span><h2><a href="${appUrl(a)}">${esc(a.name)}</a></h2><p>${esc(a.short)}</p><ul class="chips">${a.parts.slice(0, 5).map(s => item(s) ? `<li><a href="${item(s).official}" rel="noopener">${esc(item(s).name)}</a></li>` : '').join('')}</ul><a class="btn btn-dark btn-sm" href="${appUrl(a)}">How it is built ${ARR}</a></div></article>`).join('')}</div></section>${contact}` }));

  out('manufacturing/index.html', page({ urlPath: '/manufacturing/', title: 'Our Manufacturing Unit in Bengaluru | Cable Tray & Strut Channel | Fixotech',
    desc: 'Inside the Fixotech factory in Abbigere, Bengaluru: shearing, roll-forming, CNC punching and press-brake bending of cable trays, strut channel and support systems.',
    images: COIL_TO_SITE.map(([t, , f]) => [`/img/f/${f}.webp`, t + ' at Fixotech, Bengaluru']),
    ld: [crumbs([['Home', '/'], ['Manufacturing', '/manufacturing/']])],
    body: `${crumb('Manufacturing')}${hero2('Manufacturing', 'Made in our own factory in Bengaluru', 'From steel coil to finished support, every step happens under one roof in Abbigere. That is how we keep quality high and prices fair.')}
<section class="sec sec-top"><div class="wrap mfg">${COIL_TO_SITE.map(([t, d, f], n) => `<article class="mfg-r${n % 2 ? ' rev' : ''}"><figure><img src="/img/f/${f}.webp" alt="${esc(t)} at the Fixotech manufacturing unit, Bengaluru" loading="lazy"></figure><div><span class="st-n">${String(n + 1).padStart(2, '0')}</span><h2>${esc(t)}</h2><p class="lead">${esc(d)}</p></div></article>`).join('')}</div></section>
<section class="sec sec-dark2"><div class="wrap"><div class="sh"><p class="eyebrow eyebrow-l">Shop floor</p><h2>Inside the Abbigere factory</h2></div>${factoryStrip(SHOPFLOOR, 'tall')}</div></section>
<section class="sec sec-steel"><div class="wrap"><div class="sh"><p class="eyebrow">Quality</p><h2>Standards we build to</h2></div><div class="why2-g q4">${[['ISO 9001:2015', 'Certified quality management system'], ['ITC tested', 'Products tested at the Institute of Testing & Certification (India)'], ['IS-grade steel', 'IS 1079, IS 2026, IS 277, IS 6911 and IS 513'], ['IEC 61537 & NEMA', 'Cable tray design and testing practice']].map(([a, b]) => `<div class="w2"><b>${a}</b><span>${b}</span></div>`).join('')}</div></div></section>${contact}` }));

  out('about/index.html', page({ urlPath: '/about/', title: 'About Fixotech Engineering Systems | 20+ Years, Bengaluru',
    desc: 'Fixotech Engineering Systems Pvt. Ltd.: ISO 9001:2015 certified manufacturer of cable management and support systems in Bengaluru for more than two decades.',
    ld: [bizLd, crumbs([['Home', '/'], ['About', '/about/']])],
    body: `${crumb('About')}${hero2('About Fixotech', 'Two decades of holding things up', 'Fixotech Engineering Systems Pvt. Ltd. manufactures cable management systems and allied support systems (ladder, perforated and raceway trays, strut channel, square tube, clamps and fittings) in MS, GI, aluminium and stainless steel.')}
<section class="sec sec-top"><div class="wrap"><div class="facts">${ABOUT.facts.map(([a, b]) => `<div><strong>${a}</strong><span>${b}</span></div>`).join('')}</div></div></section>
<section class="sec sec-steel"><div class="wrap two"><div><p class="eyebrow">Our mission</p><h2>Quality, precision products, delivered on time</h2><p class="lead">Our mission is to deliver quality, precision-engineered products to industry through continuous improvement and advanced technology. Our factory is equipped with sophisticated machinery, upgraded regularly to meet changing customer needs.</p><p><a class="btn btn-dark" href="/manufacturing/">Inside our factory</a> <a class="btn btn-line" href="/heritage/">Our heritage</a></p></div>
  <figure class="ab-img"><img src="/img/f/workshop-floor.webp" alt="Fixotech manufacturing unit in Abbigere, Bengaluru" loading="lazy"></figure></div></section>
<section class="sec"><div class="wrap"><div class="sh"><p class="eyebrow">Why partner with us</p><h2>The Fixotech advantage</h2></div><div class="why2-g v6">${ABOUT.values.map(([a, b]) => `<div class="w2"><b>${a}</b><span>${b}</span></div>`).join('')}</div></div></section>${contact}` }));

  out('locations/index.html', page({ urlPath: '/locations/', title: 'Where Fixotech Delivers | Cable Tray & Support Systems Across India',
    desc: 'Fixotech supplies strut channel, cable trays and support systems from Bengaluru to Chennai, Hyderabad, Kochi, Coimbatore, Pune, Vijayawada and across India.',
    ld: [crumbs([['Home', '/'], ['Locations', '/locations/']])],
    body: `${crumb('Locations')}${hero2('Locations', 'From Bengaluru to your site', 'Manufactured in Abbigere, Bengaluru, with a Kerala office in Kochi and regular dispatch across South India.')}
<section class="sec sec-top"><div class="wrap loc-list">${CITIES.map(c => `<a class="loc" href="${cityUrl(c)}"><span class="pin"></span><div><strong>${esc(c.name)}</strong><small>${esc(c.state)}</small><p>${esc(c.note)}</p></div><em>${ARR}</em></a>`).join('')}</div></section>${contact}` }));

  out('quote/index.html', page({ urlPath: '/quote/', title: 'Get a Quote | Strut Channel, Cable Tray & Support Systems | Fixotech',
    desc: 'Request a factory-direct quote from Fixotech for strut channel, cable trays and MEP support systems. Send your BOQ or drawings on WhatsApp or email.',
    ld: [crumbs([['Home', '/'], ['Get a quote', '/quote/']])],
    body: `${crumb('Get a quote')}${hero2('Get a quote', 'Tell us what you need', 'Factory-direct prices from our Bengaluru factory. Most enquiries get a reply within working hours.')}
<section class="sec sec-top"><div class="wrap two">
  <div><h2>What to send</h2><ol class="tips"><li>BOQ, layout drawing or cable/pipe schedule</li><li>Tray type and size, or the service you are supporting</li><li>Finish: GI, HDG, ZAM or powder coated</li><li>Site location and required delivery date</li></ol><p class="muted">Photos of the site or an existing installation help too.</p></div>
  <form class="ct2-form light" data-waform><h3>Your requirement</h3>
    <div class="ct2-row"><label>Name<input name="n" required autocomplete="name"></label><label>Phone<input name="p" type="tel" required autocomplete="tel"></label></div>
    <label>Product or solution<select name="r">${APPS.map(a => `<option>${esc(a.name)}</option>`).join('')}${ITEMS.slice(0, 30).map(i => `<option>${esc(i.name)}</option>`).join('')}<option>Complete project kit</option></select></label>
    <label>Quantities, sizes, site<textarea name="m" rows="5" placeholder="e.g. 41x41 strut 300 m, M10 rod 500 m, HDG, Chennai"></textarea></label>
    <button class="btn" type="submit">Send on WhatsApp</button><p class="small">Or email <a href="mailto:${C.email}">${C.email}</a> with your drawings.</p></form>
</div></section>${contact}` }));


  /* ---------- heritage ---------- */
  out('heritage/index.html', page({ urlPath: '/heritage/', title: 'Our Heritage | Two Decades of Fixotech Cable Trays, Bengaluru',
    desc: 'Two decades of Fixotech Engineering Systems: the cable management system banners from our original website, our founding story and the values we still build by in Abbigere, Bengaluru.',
    keywords: ['Fixotech history', 'Fixotech Engineering Systems', 'cable tray manufacturer Bengaluru since two decades', 'ISO 9001 cable tray manufacturer'],
    images: BANNERS.map(([f, a, b]) => [H_IMG(f), `${a} ${b}`]),
    ld: [crumbs([['Home', '/'], ['Heritage', '/heritage/']]), { '@type': 'AboutPage', name: 'Fixotech heritage', about: { '@id': ORG_ID } }],
    body: `${heriSlider(true)}
<section class="sec"><div class="wrap two vcenter">
  <div><p class="eyebrow">Where we come from</p><h2>Two decades of quality and precision</h2>${STORY.map(p => autolink(`<p>${esc(p)}</p>`, '/heritage/', 3)).join('')}
    <p><a class="btn" href="/products/">Today’s product range</a><a class="btn btn-line" href="/manufacturing/">Inside our factory</a></p></div>
  <figure class="heri-mark"><img src="/img/h/brochure-bg.webp" alt="Fixotech logo over a cable tray installation" loading="lazy" width="1500" height="401"><figcaption>ISO 9001:2015 certified · Abbigere, Bengaluru</figcaption></figure>
</div></section>
<section class="heri-tex"><div class="wrap">
  <p class="eyebrow eyebrow-l">What has not changed</p><h2>The same promise, since day one</h2>
  <div class="heri-vals">${[['Quality checked from the sheet up', 'Every sheet is checked by our QA team at procurement, and every finished tray before dispatch.'], ['Precision engineered', 'Modern machinery, updated as customer needs change, for consistent dimensions batch after batch.'], ['Delivered on schedule', 'Two decades of meeting delivery dates is why clients keep coming back.']].map(([t, d]) => `<div><strong>${t}</strong><p>${d}</p></div>`).join('')}</div>
</div></section>
<section class="sec"><div class="wrap"><div class="sh"><p class="eyebrow">The installations we were known for</p><h2>From our original website</h2></div>
  <div class="heri-gal">${BANNERS.map(([f, a, b]) => `<figure><img src="${H_IMG(f)}" alt="${esc(a + ' ' + b)}" loading="lazy" width="1500" height="650"><figcaption>${esc(a)} <b>${esc(b)}</b></figcaption></figure>`).join('')}</div></div></section>
${contactBlock}` }));

  /* ---------- projects ---------- */
  out('projects/index.html', page({
    urlPath: '/projects/', title: 'Project Photos | Fixotech Cable Trays & Supports Bangalore',
    desc: 'Photos of Fixotech cable trays, bends, risers and strut support systems installed in factories, plants and buildings, and of our manufacturing unit in Bengaluru.',
    keywords: ['cable tray installation photos', 'cable tray projects Bangalore', 'Fixotech projects', 'cable tray manufacturing unit Bangalore'],
    images: [...PROJ_PHOTOS.map(f => [`/img/p/${f}.webp`, PROJ_ALT]), ...USE_PHOTOS.map(([f, t]) => [`/img/i/${f}.webp`, t]), ...SOLAR.map(([f, a]) => [`/img/s/${f}.webp`, a]), ...FACTORY.map(([f, c]) => [`/img/f/${f}.webp`, c])],
    ld: [crumbs([['Home', '/'], ['Projects', '/projects/']]), { '@type': 'ImageGallery', name: 'Fixotech project photos', url: abs('/projects/'), author: { '@id': ORG_ID }, image: PROJ_PHOTOS.map(f => ({ '@type': 'ImageObject', contentUrl: abs(`/img/p/${f}.webp`), creator: { '@id': ORG_ID }, copyrightHolder: { '@id': ORG_ID } })) }],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>Projects</span></nav>
<section class="sec sec-top"><div class="wrap">
  <p class="eyebrow">Projects</p><h1>Our work on site</h1>
  ${projGrid(PROJ_PHOTOS, 'full')}
</div></section>
<section class="sec"><div class="wrap"><div class="sec-h"><div><p class="eyebrow">Where trays do more</p><h2>Warehouses, lighting and multi-tier runs</h2></div></div>${useGrid(USE_PHOTOS)}</div></section>
<section class="sec sec-dark2"><div class="wrap"><div class="sh sh-row"><div><p class="eyebrow eyebrow-l">Solar</p><h2>Solar mounting structures on site</h2></div><a href="/applications/solar-mounting-structures/">How they are built ${ARR}</a></div>${solarGrid(SOLAR, 'dark')}</div></section>
<section class="sec sec-alt"><div class="wrap"><div class="sec-h"><div><p class="eyebrow">Manufacturing unit</p><h2>Made in our own factory in Bengaluru</h2></div><p><a href="/your-project-our-supply/">How we supply your project →</a></p></div>
  ${factoryStrip(FACTORY)}</div></section>
${contactBlock}`
  }));

  /* ---------- your project, our supply ---------- */
  const orderFaq = FAQ_GROUPS.find(g => g[0].startsWith('Ordering'))[1];
  out('your-project-our-supply/index.html', page({
    urlPath: '/your-project-our-supply/', title: 'Your Project, Our Supply | Cost-Effective Cable Trays | Fixotech',
    desc: 'How Fixotech supplies your project: engineering support, factory-direct pricing, uncompromised quality, in-house manufacturing and on-time delivery of cable trays and supports.',
    keywords: ['cost effective cable tray supplier', 'cable tray supplier for projects', 'quality cable trays Bangalore', 'cable tray BOQ quote'],
    ld: [crumbs([['Home', '/'], ['Your project, our supply', '/your-project-our-supply/']]), faqLd(orderFaq)],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>Your project, our supply</span></nav>
<section class="sec sec-top"><div class="wrap two vcenter">
  <div><p class="eyebrow">Your project, our supply</p><h1>We supply your project as if it were our own.</h1>
    <p class="lead">Every project has a budget, a deadline and a standard to meet. Fixotech helps with all three: cost-effective, factory-direct prices, quality we never compromise on, and deliveries that keep your site moving.</p>
    <p class="hero-cta"><a class="btn btn-big" href="${waText('Hello Fixotech, I would like to share a BOQ for a project.')}" rel="noopener">Share your BOQ on WhatsApp</a><a class="btn btn-line btn-big" href="mailto:${C.email}?subject=${encodeURIComponent('Project BOQ for quote')}">Email your BOQ</a></p></div>
  <figure class="hero-photo-f"><img src="/img/f/cnc-press-brake.webp" alt="CNC press brake bending at the Fixotech manufacturing unit, Bengaluru"></figure>
</div></section>
<section class="sec sec-dark"><div class="wrap"><div class="sec-h"><div><p class="eyebrow eyebrow-l">What you get</p><h2>Six promises on every order</h2></div></div>
  <div class="pillars">${SUPPLY_PILLARS.map(([t, d]) => `<div class="pillar reveal"><strong>${esc(t)}</strong><span>${esc(d)}</span></div>`).join('')}</div></div></section>
<section class="sec"><div class="wrap"><div class="sec-h"><div><p class="eyebrow">How we work</p><h2>From your BOQ to your site</h2></div></div>
  ${factoryStrip(FACTORY)}
  <ol class="timeline light">${SUPPLY_STEPS.map(([t, d], n) => `<li class="reveal" style="--d:${n * 90}ms"><span class="tl-n">${n + 1}</span><strong>${esc(t)}</strong><span>${esc(d)}</span></li>`).join('')}</ol></div></section>
<section class="sec sec-alt"><div class="wrap two">
  <div><h2>How we keep it cost-effective</h2><ul class="ticks"><li>We manufacture in-house, so there is no trading margin</li><li>We size trays and supports to your real loads, with no over-specification</li><li>We pick the right finish for each zone: GI indoors, HDG or ZAM outdoors</li><li>Bolted strut supports cut site labour and welding</li><li>One supplier for trays, fittings and supports means fewer purchase orders</li></ul></div>
  <div><h2>How we protect quality</h2><ul class="ticks"><li>ISO 9001:2015 certified quality management</li><li>Products tested at the Institute of Testing & Certification (India)</li><li>Steel to IS 1079, IS 2026, IS 277, IS 6911 and IS 513</li><li>IEC 61537 and NEMA practice for tray design</li><li>Gauge, coating and dimension checks before dispatch</li></ul></div>
</div></section>
<section class="sec"><div class="wrap narrow"><h2>Ordering questions</h2>${faqHtml(orderFaq)}</div></section>
${quoteBlock}`
  }));

  /* ---------- FAQ ---------- */
  const TECH_X = TECH_FAQ.filter(([q]) => !/official|Who makes/i.test(q));
  const FAQ_ALL = [...FAQ_GROUPS, ['Strut & support systems', TECH_X], ...APPS.map(a => [a.name, a.faq])];
  out('faq/index.html', page({
    urlPath: '/faq/', title: 'Cable Tray FAQ: Sizes, Finishes, Prices & Delivery | Fixotech',
    desc: 'Answers about Fixotech cable trays and supports: types, sizes, materials, GI vs HDG vs ZAM, standards, load capacity, quotes, pricing and delivery across India.',
    keywords: ['cable tray FAQ', 'cable tray sizes', 'GI vs HDG cable tray', 'cable tray price Bangalore', 'cable tray standards IEC 61537'],
    ld: [crumbs([['Home', '/'], ['FAQ', '/faq/']]), faqLd(FAQS.concat(TECH_X))],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>FAQ</span></nav>
<section class="sec sec-top"><div class="wrap narrow"><p class="eyebrow">FAQ</p><h1>Frequently asked questions</h1><p class="lead">Everything buyers, consultants and contractors usually ask us. Can't find your answer? <a href="${WA}" rel="noopener">Ask us on WhatsApp</a>.</p>
  <div class="faq-nav">${FAQ_ALL.map(([g], n) => `<a href="#faq-${n}">${esc(g)}</a>`).join('')}</div>
  ${FAQ_ALL.map(([g, list], n) => `<h2 id="faq-${n}" class="faq-g">${esc(g)}</h2>${faqHtml(list)}`).join('')}
</div></section>
${contactBlock}`
  }));

  /* ---------- contact ---------- */
  out('contact/index.html', page({
    urlPath: '/contact/', title: 'Contact Fixotech | Cable Tray Manufacturer, Abbigere, Bengaluru',
    desc: `Contact Fixotech Engineering Systems: call ${C.phones[0]}, WhatsApp ${C.phones[2]}, email ${C.email}. Factory at Abbigere, Bengaluru; office in Kochi.`,
    ld: [bizLd, crumbs([['Home', '/'], ['Contact', '/contact/']])],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>Contact</span></nav>
<section class="sec sec-top"><div class="wrap two vcenter">
  <div><p class="eyebrow">Contact</p><h1>Talk to Fixotech</h1>
    <p class="lead">Call, WhatsApp or email our sales team, or visit the factory in Abbigere, Bengaluru. Send your drawings or BOQ and we reply with a coordinated, factory-direct quote.</p>
    <ul class="ticks"><li>Landline <a href="${FOOT.phone[1]}">${FOOT.phone[0]}</a></li><li>${C.phones.map(p => `<a href="${telHref(p)}">${esc(p)}</a>`).join(' · ')}</li><li><a href="mailto:${C.email}">${C.email}</a></li><li>${esc(C.branch.name)}: ${esc(C.branch.locality)}</li></ul>
    <p class="hero-cta"><a class="btn" href="${waText('Hello Fixotech, I need support systems for a project.')}" rel="noopener">WhatsApp us</a><a class="btn btn-line" href="https://www.google.com/maps?q=${C.geo.lat},${C.geo.lng}" rel="noopener">Get directions ${ARR}</a></p></div>
  <div class="mapf"><iframe title="Fixotech factory location, Abbigere, Bengaluru" src="https://www.google.com/maps?q=${C.geo.lat},${C.geo.lng}&z=15&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
</div></section>
${quoteBlock}`
  }));

  /* ---------- updates ---------- */
  out('updates/index.html', page({
    urlPath: '/updates/', title: 'Latest Updates & News | Fixotech Cable Trays Bengaluru', desc: 'News, project updates, product launches and guides from Fixotech Engineering Systems, a cable tray and support system manufacturer in Bengaluru.',
    ld: [crumbs([['Home', '/'], ['Updates', '/updates/']]), { '@type': 'Blog', name: `${cfg.siteName} updates`, url: abs('/updates/'), publisher: { '@id': ORG_ID }, blogPost: pubPosts.slice(0, 20).map(p => ({ '@type': 'BlogPosting', headline: p.title, url: abs(`/updates/${p.slug}/`), datePublished: p.date })) }],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>Updates</span></nav>
<section class="sec sec-top"><div class="wrap"><h1>Latest updates from Fixotech</h1><p class="lead">Projects, products, guides and news from our Bengaluru factory.</p>
<div class="posts" data-live-list>${pubPosts.map(postCard).join('') || '<p>No updates yet.</p>'}</div></div></section>${contactBlock}`
  }));
  pubPosts.forEach((p, idx) => {
    const prod = p.product ? (catOf(p.product) ? { name: catOf(p.product).name, url: catUrl(catOf(p.product)), official: catOf(p.product).official } : null) : null;
    const prev = pubPosts[idx + 1], next = pubPosts[idx - 1];
    const gallery = (p.images || []).slice(1);
    out(`updates/${p.slug}/index.html`, page({
      urlPath: `/updates/${p.slug}/`, title: `${p.title} | Fixotech`, desc: (p.summary || plain(p.body)).slice(0, 158), ogType: 'article', image: p.images?.[0]?.src || '/img/og-cover.jpg',
      keywords: p.tags || [], images: (p.images || []).map(m => [m.src, m.alt || p.title]),
      ld: [crumbs([['Home', '/'], ['Updates', '/updates/'], [p.title, `/updates/${p.slug}/`]]),
        { '@type': 'BlogPosting', headline: p.title, description: p.summary || plain(p.body).slice(0, 200), datePublished: p.date, dateModified: p.updated, image: (p.images || []).map(m => abs(m.src)), author: { '@id': ORG_ID }, publisher: { '@id': ORG_ID }, mainEntityOfPage: abs(`/updates/${p.slug}/`), keywords: (p.tags || []).join(', '), ...(p.location ? { contentLocation: { '@type': 'Place', name: p.location } } : {}) }],
      body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/updates/">Updates</a> › <span>${esc(p.title)}</span></nav>
<article class="sec sec-top post"><div class="wrap narrow">
  <header><time datetime="${p.date}">${fmtDate(p.date)}</time>${p.location ? ` · <span>${esc(p.location)}</span>` : ''}<h1>${esc(p.title)}</h1>${p.summary ? `<p class="lead">${esc(p.summary)}</p>` : ''}</header>
  ${p.images?.[0] ? `<figure class="post-hero"><img src="${esc(p.images[0].src)}" alt="${esc(p.images[0].alt || p.title)}"></figure>` : ''}
  <div class="prose">${autolink(md(p.body), '', 10)}</div>
  ${gallery.length ? `<div class="post-gallery">${gallery.map(m => `<figure><img src="${esc(m.src)}" alt="${esc(m.alt || p.title)}" loading="lazy">${m.alt ? `<figcaption>${esc(m.alt)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
  ${(p.links || []).length ? `<h2>Links</h2><ul class="links">${p.links.map(l => `<li><a href="${esc(l.url)}"${/^https?:/.test(l.url) ? ' rel="noopener" target="_blank"' : ''}>${esc(l.label || l.url)}</a></li>`).join('')}</ul>` : ''}
  ${prod ? `<div class="cta-inline"><strong>Related range:</strong> <a href="${prod.url}">${esc(prod.name)}</a> · <a href="${prod.official}" rel="noopener">view on the official Fixotech website</a></div>` : ''}
  ${(p.tags || []).length ? `<p class="tags">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>` : ''}
  <nav class="post-nav">${prev ? `<a href="/updates/${prev.slug}/">← ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="/updates/${next.slug}/">${esc(next.title)} →</a>` : ''}</nav>
</div></article>${contactBlock}`
    }));
  });

  /* ---------- Google Sheet updates: PHP templates + data for Apache/cPanel hosting ---------- */
  const phpize = (html, map) => Object.entries(map).reduce((h, [k, v]) => h.split(k).join(v), html);
  const UPD_LIST = {
    title: 'Latest Updates & News | Fixotech Cable Trays Bengaluru', desc: 'News, project updates, product launches and guides from Fixotech Engineering Systems, a cable tray and support system manufacturer in Bengaluru.'
  };
  out('updates/index.php', `<?php require __DIR__ . '/../api/lib.php'; ?>` + phpize(page({
    urlPath: '/updates/', ...UPD_LIST, noSitemap: true, ld: ['%%LD%%'],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>Updates</span></nav>
<section class="sec sec-top"><div class="wrap"><h1>Latest updates from Fixotech</h1><p class="lead">Projects, products, guides and news from our Bengaluru factory.</p>
%%BODY%%</div></section>`
  }), { '"%%LD%%"': '<?= fx_list_ld() ?>', '%%BODY%%': '<?= fx_list_html() ?>' }));
  out('updates/post.php', `<?php require __DIR__ . '/../api/lib.php';
list($p, $i) = fx_find(isset($_GET['slug']) ? $_GET['slug'] : '');
if (!$p) { http_response_code(404); readfile(__DIR__ . '/../404.html'); exit; }
$v = fx_post_view($p, $i); ?>` + phpize(page({
    urlPath: '/updates/%%SLUG%%/', title: '%%TITLE%%', desc: '%%DESC%%', ogType: 'article', image: '%%IMAGE%%', keywords: ['%%KEYWORDS%%'], noSitemap: true, ld: ['%%LD%%'], body: '%%BODY%%'
  }), { [SITE + '%%IMAGE%%']: '<?= fx_esc($v[\'image\']) ?>', '"%%LD%%"': '<?= $v[\'ld\'] ?>', '%%BODY%%': '<?= $v[\'body\'] ?>', '%%TITLE%%': '<?= fx_esc($v[\'title\']) ?>',
    '%%DESC%%': '<?= fx_esc($v[\'desc\']) ?>', '%%SLUG%%': '<?= fx_esc($v[\'slug\']) ?>', '%%KEYWORDS%%': '<?= fx_esc($v[\'keywords\']) ?>' }));
  const phpStr = v => `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  out('api/config.php', `<?php\n// Generated from site.config.json ("updatesApi" and "siteUrl") by build.mjs\nreturn ['script' => ${phpStr(cfg.updatesApi || '')}, 'site' => ${phpStr(SITE)}, 'ttl' => 300];\n`);
  out('admin/config.json', JSON.stringify({ api: cfg.updatesApi || '', img: cfg.updatesImg || 'https://lh3.googleusercontent.com/d/' }));
  out('data/static-posts.json', JSON.stringify(pubPosts));
  out('data/terms.json', JSON.stringify(TERMS));
  out('data/cats.json', JSON.stringify(Object.fromEntries(CATEGORIES.map(c => [c.slug, [c.name, catUrl(c), c.official]]))));

  /* ---------- 404 ---------- */
  out('404.html', page({ urlPath: '/404', title: 'Page not found | Fixotech', desc: 'This page could not be found.', noindex: true, body: `<section class="sec sec-top"><div class="wrap narrow"><h1>Page not found</h1><p>Try the <a href="/">home page</a>, <a href="/products/">products</a>, <a href="/updates/">updates</a> or the official website <a href="${C.mainSite}">fixotechcabletrays.in</a>.</p></div></section>` }));

  /* ---------- sitemap, robots, rss, manifest ---------- */
  const lastmod = u => { const m = u.match(/^\/updates\/([^/]+)\/$/); const p = m && pubPosts.find(x => x.slug === m[1]); return p ? p.updated : today; };
  const xmlEsc = s => esc(s).replace(/'/g, '&apos;');
  out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${sitemap.map(([u, ims]) => `<url><loc>${abs(u)}</loc><lastmod>${lastmod(u)}</lastmod><changefreq>${u === '/' || u.startsWith('/updates') ? 'weekly' : 'monthly'}</changefreq><priority>${u === '/' ? '1.0' : u.split('/').length <= 3 ? '0.9' : '0.7'}</priority>${ims.slice(0, 20).map(([s, t]) => `<image:image><image:loc>${abs(s)}</image:loc><image:title>${xmlEsc(t)}</image:title></image:image>`).join('')}</url>`).join('\n')}
</urlset>`);
  out('data/sitemap-static.json', JSON.stringify(sitemap.map(([u, ims]) => [u, lastmod(u), u === '/' || u.startsWith('/updates') ? 'weekly' : 'monthly', u === '/' ? '1.0' : u.split('/').length <= 3 ? '0.9' : '0.7', ims.slice(0, 20)])));
  out('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${abs('/sitemap.xml')}\n`);
  out('rss.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xmlEsc(cfg.siteName)} updates</title><link>${abs('/')}</link><description>News and updates from Fixotech Engineering Systems, Bengaluru</description><language>en-in</language><atom:link href="${abs('/rss.xml')}" rel="self" type="application/rss+xml"/>
${pubPosts.slice(0, 30).map(p => `<item><title>${xmlEsc(p.title)}</title><link>${abs(`/updates/${p.slug}/`)}</link><guid>${abs(`/updates/${p.slug}/`)}</guid><pubDate>${new Date(p.date + 'T09:00:00+05:30').toUTCString()}</pubDate><description>${xmlEsc(p.summary || plain(p.body).slice(0, 300))}</description></item>`).join('\n')}
</channel></rss>`);
  out('admin/products.json', JSON.stringify(CATEGORIES.map(c => [c.slug, c.name])));
  out('admin/posts.json', JSON.stringify(posts.filter(p => !p.draft)));
  out('site.webmanifest', JSON.stringify({ name: cfg.siteName, short_name: 'Fixotech', start_url: '/', display: 'browser', background_color: '#ffffff', theme_color: '#1F3B73', icons: [{ src: '/img/icon-512.png', sizes: '512x512', type: 'image/png' }] }));

  if (STATIC_HOST) {
    out('updates/view/index.html', page({ urlPath: '/updates/view/', title: 'Update | Fixotech', desc: 'News and updates from Fixotech Engineering Systems, Bengaluru.', noindex: true, ogType: 'article',
      body: `<div data-live-post><nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/updates/">Updates</a></nav><section class="sec sec-top"><div class="wrap narrow"><p class="lead">Loading update…</p></div></section></div>` }));
    ['updates/index.php', 'updates/post.php', 'api/lib.php', 'api/posts.php', 'api/img.php', 'api/refresh.php', 'api/config.php', 'sitemap.php', 'rss.php', '.htaccess'].forEach(f => fs.rmSync(path.join(DIST, f), { force: true }));
    try { fs.rmdirSync(path.join(DIST, 'api')); } catch {}
    out('_redirects', `# posts that were not built as files are shown from the Google Sheet\n/updates/:slug/  /updates/view/index.html  200\n/updates/:slug   /updates/view/index.html  200\n`);
    if (process.env.REVIEW_NOINDEX !== '0') out('_headers', `# Review copy: keep it out of Google until the site moves to its real domain.\n# Delete this file to allow indexing.\n/*\n  X-Robots-Tag: noindex\n`);
  }
  if (/your-domain/.test(SITE)) console.warn('⚠  site.config.json siteUrl is still a placeholder. Set your real domain before going live.');
  console.log(`Built ${sitemap.length} pages (${pubPosts.length} updates, ${ITEMS.length} products) for ${SITE}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
