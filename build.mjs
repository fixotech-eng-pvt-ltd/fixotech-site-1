// Static site generator: node build.mjs  →  dist/
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDUSTRIES, CLIENTS, FINISHES, STANDARDS, FAQS, FAQ_GROUPS, WHY, SEARCH_TAGS, AREAS, PROCESS, SUPPLY_STEPS, SUPPLY_PILLARS, LOCATIONS } from './lib/content.mjs';
import { CATEGORIES, ITEMS, itemsOf, catOf } from './lib/catalog.mjs';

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
  const telHref = p => 'tel:' + p.replace(/[^+\d]/g, '');
  const WA = `https://wa.me/${C.whatsapp}`;
  const waText = t => `${WA}?text=${encodeURIComponent(t)}`;
  const today = new Date().toISOString().slice(0, 10);
  const catUrl = c => `/products/${c.slug}/`;
  const itemUrl = i => `/products/${i.cat}/${i.slug}/`;
  const img = n => `/img/c/${n}.webp`;
  const sitemap = []; // [url, images[]]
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

  /* ---------- layout ---------- */
  const gtag = cfg.googleAnalyticsId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(cfg.googleAnalyticsId)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(cfg.googleAnalyticsId)}');</script>` : '';
  const gtmHead = cfg.googleTagManagerId ? `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${esc(cfg.googleTagManagerId)}');</script>` : '';
  const gtmBody = cfg.googleTagManagerId ? `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${esc(cfg.googleTagManagerId)}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>` : '';
  const NAV = [['Products', '/products/'], ['Projects', '/projects/'], ['Your project', '/your-project-our-supply/'], ['Updates', '/updates/'], ['FAQ', '/faq/'], ['Contact', '/contact/']];

  function page({ urlPath, title, desc, body, ld = [], ogType = 'website', image = '/img/og-cover.jpg', keywords = [], noindex = false, images = [] }) {
    const canon = abs(urlPath);
    if (!noindex) sitemap.push([urlPath, images]);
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/style.css?v=${V_CSS}">
<script>document.documentElement.classList.add("js")</script>
<script type="application/ld+json">${JSON.stringify(graph)}</script>
${gtmHead}${gtag}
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
<footer class="ftr"><div class="wrap">
  <div class="ftr-grid">
    <div><img src="/img/logo.png" alt="Fixotech" width="241" height="51" loading="lazy" class="ftr-logo"><p>${esc(C.legalName)}<br>${esc(C.address.street)},<br>${esc(C.address.locality)}, ${esc(C.address.region)} ${esc(C.address.postalCode)}, India</p>
      <p>${C.phones.map(p => `<a href="${telHref(p)}">${esc(p)}</a>`).join(' · ')}<br><a href="mailto:${C.email}">${C.email}</a></p></div>
    <div><h2 class="ftr-h">Products</h2><ul>${CATEGORIES.map(c => `<li><a href="${catUrl(c)}">${esc(c.name)}</a></li>`).join('')}</ul></div>
    <div><h2 class="ftr-h">Company</h2><ul><li><a href="/projects/">Projects</a></li><li><a href="/your-project-our-supply/">Your project, our supply</a></li><li><a href="/updates/">Updates</a></li><li><a href="/faq/">FAQ</a></li><li><a href="/contact/">Contact</a></li><li><a href="${C.mainSite}" rel="noopener">fixotechcabletrays.in</a></li><li><a href="${C.otherSite}" rel="noopener">fixotech.in</a></li></ul></div>
    <div><h2 class="ftr-h">We supply</h2><ul>${LOCATIONS.map(l => `<li>Cable trays in ${esc(l)}</li>`).join('')}</ul></div>
  </div>
  <p class="disclosure"><strong>About this website.</strong> This site is an information and updates page operated on behalf of ${esc(C.legalName)}, Bengaluru. All products, trademarks and enquiries belong to Fixotech. For the full catalogue, quotes and orders, visit the official website <a href="${C.mainSite}" rel="noopener">fixotechcabletrays.in</a>.</p>
  <p class="copy">© ${new Date().getFullYear()} ${esc(C.legalName)} · <a href="/sitemap.xml">Sitemap</a> · <a href="/updates/">Updates</a> · <a href="/admin/" rel="nofollow">ADN</a></p>
</div></footer>
<div class="mbar"><a href="${telHref(C.phones[0])}">Call</a><a href="${WA}" rel="noopener">WhatsApp</a><a href="/#quote">Get quote</a></div>
<script>window.FX_WA="${C.whatsapp}"</script><script src="/assets/site.js?v=${V_JS}" defer></script>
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

  const contactBlock = `<section class="contact" id="contact"><div class="wrap">
  <div class="sec-h"><div><p class="eyebrow">Contact</p><h2>Talk to the Fixotech sales team</h2></div><p>Send your BOQ, drawing or site details. Our engineers reply with sizes, finishes and a factory-direct quote.</p></div>
  <div class="ct-actions">
    <a class="ct-act" href="${telHref(C.phones[0])}"><span class="ct-ic">${ICON.phone}</span><span><small>Call sales</small><strong>${esc(C.phones[0])}</strong></span></a>
    <a class="ct-act wa" href="${waText('Hello Fixotech, I would like a quote.')}" rel="noopener"><span class="ct-ic">${ICON.wa}</span><span><small>WhatsApp</small><strong>${esc(C.phones[2])}</strong></span></a>
    <a class="ct-act" href="mailto:${C.email}"><span class="ct-ic">${ICON.mail}</span><span><small>Email</small><strong>${C.email}</strong></span></a>
  </div>
  <div class="ct-grid">
    <div class="ct-card"><h3>${ICON.pin} Head office & factory</h3><address>${esc(C.legalName)}<br>${esc(C.address.street)},<br>${esc(C.address.locality)}, ${esc(C.address.region)} ${esc(C.address.postalCode)}</address>
      <p class="ct-ph">${C.phones.map(p => `<a href="${telHref(p)}">${esc(p)}</a>`).join('')}</p>
      <p class="ct-hours">${ICON.clock} Monday to Saturday, 9:00 am – 5:30 pm</p>
      <a class="btn btn-line btn-sm" href="https://www.google.com/maps?q=${C.geo.lat},${C.geo.lng}" rel="noopener">Directions in Google Maps</a></div>
    <div class="ct-card"><h3>${ICON.pin} ${esc(C.branch.name)}</h3><address>${esc(C.branch.street)},<br>${esc(C.branch.locality)}, ${esc(C.branch.region)} ${esc(C.branch.postalCode)}</address>
      <p class="ct-ph">${(C.branch.phones || []).map(p => `<a href="${telHref(p)}">${esc(p)}</a>`).join('')}</p>
      <p class="ct-hours">${ICON.mail} <a href="mailto:${C.email}">${C.email}</a></p></div>
    <div class="ct-map"><iframe title="Fixotech factory location, Abbigere, Bengaluru" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${C.geo.lat},${C.geo.lng}&z=15&output=embed"></iframe></div>
  </div>
</div></section>`;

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
  const home = page({
    urlPath: '/', title: 'Best Cable Tray Manufacturer in Bangalore | Fixotech',
    desc: 'Fixotech: ISO 9001:2015 cable tray manufacturer in Bangalore for 20+ years. Ladder, perforated and raceway trays, strut supports, pipe clamps. Cost-effective, factory-direct.',
    keywords: ['best cable tray manufacturers in Bangalore', 'cost effective cable tray manufacturing Bangalore', 'quality cable trays Bangalore', 'cable tray manufacturer in Bangalore', 'cable tray manufacturer in Bengaluru', 'ladder cable tray', 'perforated cable tray', 'raceway cable tray', 'strut channel', 'pipe clamps', 'solar mounting structure'],
    images: [...PROJ_PHOTOS.map(f => [`/img/p/${f}.webp`, PROJ_ALT]), ...FACTORY.map(([f, c]) => [`/img/f/${f}.webp`, c + ' at the Fixotech manufacturing unit'])],
    ld: [bizLd, { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: cfg.siteName, publisher: { '@id': ORG_ID }, inLanguage: cfg.lang },
      { '@type': 'ItemList', name: 'Fixotech product ranges', itemListElement: CATEGORIES.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(catUrl(c)), name: c.name })) }, faqLd(FAQ_GROUPS[0][1].concat(FAQ_GROUPS[1][1]))],
    body: `
<section class="hero">
  <video class="hero-bg" autoplay muted loop playsinline preload="auto" poster="/media/hero.jpg" aria-hidden="true"><source src="/media/hero.mp4" type="video/mp4"></video>
  <div class="hero-shade" aria-hidden="true"></div>
  <div class="wrap hero-in">
    <p class="hero-kicker">Fixotech Engineering Systems · Bengaluru · 20+ years</p>
    <h1>Cable trays and support systems, manufactured in Bangalore.</h1>
    <p class="lead">Ladder, perforated and raceway cable trays, every bend and accessory, strut and square tube supports, pipe clamps and solar structures. Made in our own factory and supplied factory-direct across India.</p>
    <p class="hero-cta"><a class="btn btn-big" href="#quote">Request a quote</a><a class="btn btn-ghost btn-big" href="/products/">View all products</a></p>
    <p class="hero-note">ISO 9001:2015 certified &nbsp;·&nbsp; ITC tested &nbsp;·&nbsp; IEC 61537 &amp; NEMA practice &nbsp;·&nbsp; MS, GI, HDG, ZAM, SS &amp; aluminium</p>
  </div>
</section>

<nav class="catbar" aria-label="Product ranges"><div class="wrap"><ul>${CATEGORIES.map(c => `<li><a href="${catUrl(c)}">${esc(c.name)}</a></li>`).join('')}</ul></div></nav>

<section class="stats"><div class="wrap stats-in">
  <div><strong>20+ years</strong><span>Manufacturing cable management systems</span></div>
  <div><strong>${ITEMS.length}+ products</strong><span>Across ${CATEGORIES.length} ranges, one manufacturer</span></div>
  <div><strong>ISO 9001:2015</strong><span>Certified, with ITC-tested products</span></div>
  <div><strong>7 cities</strong><span>${LOCATIONS.join(', ')}</span></div>
</div></section>

<section class="logos" aria-label="Customers"><div class="wrap"><p class="logos-h">Trusted on projects for</p></div>
  <div class="marquee"><ul>${[...CLIENTS, ...CLIENTS].map((c, i) => `<li${i >= CLIENTS.length ? ' aria-hidden="true"' : ''}>${esc(c)}</li>`).join('')}</ul></div>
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

<section class="sec" id="projects"><div class="wrap">
  <div class="sec-h reveal"><div><p class="eyebrow">Projects</p><h2>Our work on site</h2></div><p><a href="/projects/">See all project photos →</a></p></div>
  <ul class="chips">${INDUSTRIES.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
  ${projGrid(PROJ_PHOTOS.slice(0, 8))}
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
  <div class="reveal">${factoryStrip(FACTORY.slice(0, 4), 'f2')}<div class="mat-grid">
    ${FINISHES.map(([a, b]) => `<div><strong>${esc(a)}</strong><span>${esc(b)}</span></div>`).join('')}
  </div><ul class="std-row">${STANDARDS.map(([a]) => `<li>${esc(a)}</li>`).join('')}</ul></div>
</div></section>

${quoteBlock}

<section class="sec" id="updates"><div class="wrap">
  <div class="sec-h"><div><p class="eyebrow">News</p><h2>Latest updates</h2></div><p><a href="/updates/">All updates →</a></p></div>
  ${pubPosts.length ? `<div class="posts">${pubPosts.slice(0, 3).map(postCard).join('')}</div>` : '<p>Updates coming soon.</p>'}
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

  /* ---------- projects ---------- */
  out('projects/index.html', page({
    urlPath: '/projects/', title: 'Project Photos | Fixotech Cable Trays & Supports Bangalore',
    desc: 'Photos of Fixotech cable trays, bends, risers and strut support systems installed in factories, plants and buildings, and of our manufacturing unit in Bengaluru.',
    keywords: ['cable tray installation photos', 'cable tray projects Bangalore', 'Fixotech projects', 'cable tray manufacturing unit Bangalore'],
    images: [...PROJ_PHOTOS.map(f => [`/img/p/${f}.webp`, PROJ_ALT]), ...FACTORY.map(([f, c]) => [`/img/f/${f}.webp`, c])],
    ld: [crumbs([['Home', '/'], ['Projects', '/projects/']]), { '@type': 'ImageGallery', name: 'Fixotech project photos', url: abs('/projects/'), author: { '@id': ORG_ID }, image: PROJ_PHOTOS.map(f => ({ '@type': 'ImageObject', contentUrl: abs(`/img/p/${f}.webp`), creator: { '@id': ORG_ID }, copyrightHolder: { '@id': ORG_ID } })) }],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>Projects</span></nav>
<section class="sec sec-top"><div class="wrap">
  <p class="eyebrow">Projects</p><h1>Our work on site</h1>
  ${projGrid(PROJ_PHOTOS, 'full')}
</div></section>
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
  out('faq/index.html', page({
    urlPath: '/faq/', title: 'Cable Tray FAQ: Sizes, Finishes, Prices & Delivery | Fixotech',
    desc: 'Answers about Fixotech cable trays and supports: types, sizes, materials, GI vs HDG vs ZAM, standards, load capacity, quotes, pricing and delivery across India.',
    keywords: ['cable tray FAQ', 'cable tray sizes', 'GI vs HDG cable tray', 'cable tray price Bangalore', 'cable tray standards IEC 61537'],
    ld: [crumbs([['Home', '/'], ['FAQ', '/faq/']]), faqLd(FAQS)],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>FAQ</span></nav>
<section class="sec sec-top"><div class="wrap narrow"><p class="eyebrow">FAQ</p><h1>Frequently asked questions</h1><p class="lead">Everything buyers, consultants and contractors usually ask us. Can't find your answer? <a href="${WA}" rel="noopener">Ask us on WhatsApp</a>.</p>
  <div class="faq-nav">${FAQ_GROUPS.map(([g], n) => `<a href="#faq-${n}">${esc(g)}</a>`).join('')}</div>
  ${FAQ_GROUPS.map(([g, list], n) => `<h2 id="faq-${n}" class="faq-g">${esc(g)}</h2>${faqHtml(list)}`).join('')}
</div></section>
${contactBlock}`
  }));

  /* ---------- contact ---------- */
  out('contact/index.html', page({
    urlPath: '/contact/', title: 'Contact Fixotech | Cable Tray Manufacturer, Abbigere, Bengaluru',
    desc: `Contact Fixotech Engineering Systems: call ${C.phones[0]}, WhatsApp ${C.phones[2]}, email ${C.email}. Factory at Abbigere, Bengaluru; office in Kochi.`,
    ld: [bizLd, crumbs([['Home', '/'], ['Contact', '/contact/']])],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>Contact</span></nav>
${contactBlock}
${quoteBlock}`
  }));

  /* ---------- updates ---------- */
  out('updates/index.html', page({
    urlPath: '/updates/', title: 'Latest Updates & News | Fixotech Cable Trays Bengaluru', desc: 'News, project updates, product launches and guides from Fixotech Engineering Systems, a cable tray and support system manufacturer in Bengaluru.',
    ld: [crumbs([['Home', '/'], ['Updates', '/updates/']]), { '@type': 'Blog', name: `${cfg.siteName} updates`, url: abs('/updates/'), publisher: { '@id': ORG_ID }, blogPost: pubPosts.slice(0, 20).map(p => ({ '@type': 'BlogPosting', headline: p.title, url: abs(`/updates/${p.slug}/`), datePublished: p.date })) }],
    body: `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <span>Updates</span></nav>
<section class="sec sec-top"><div class="wrap"><h1>Latest updates from Fixotech</h1><p class="lead">Projects, products, guides and news from our Bengaluru factory.</p>
${pubPosts.length ? `<div class="posts">${pubPosts.map(postCard).join('')}</div>` : '<p>No updates yet.</p>'}</div></section>${contactBlock}`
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

  /* ---------- 404 ---------- */
  out('404.html', page({ urlPath: '/404', title: 'Page not found | Fixotech', desc: 'This page could not be found.', noindex: true, body: `<section class="sec sec-top"><div class="wrap narrow"><h1>Page not found</h1><p>Try the <a href="/">home page</a>, <a href="/products/">products</a>, <a href="/updates/">updates</a> or the official website <a href="${C.mainSite}">fixotechcabletrays.in</a>.</p></div></section>` }));

  /* ---------- sitemap, robots, rss, manifest ---------- */
  const lastmod = u => { const m = u.match(/^\/updates\/([^/]+)\/$/); const p = m && pubPosts.find(x => x.slug === m[1]); return p ? p.updated : today; };
  const xmlEsc = s => esc(s).replace(/'/g, '&apos;');
  out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${sitemap.map(([u, ims]) => `<url><loc>${abs(u)}</loc><lastmod>${lastmod(u)}</lastmod><changefreq>${u === '/' || u.startsWith('/updates') ? 'weekly' : 'monthly'}</changefreq><priority>${u === '/' ? '1.0' : u.split('/').length <= 3 ? '0.9' : '0.7'}</priority>${ims.slice(0, 20).map(([s, t]) => `<image:image><image:loc>${abs(s)}</image:loc><image:title>${xmlEsc(t)}</image:title></image:image>`).join('')}</url>`).join('\n')}
</urlset>`);
  out('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${abs('/sitemap.xml')}\n`);
  out('rss.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xmlEsc(cfg.siteName)} updates</title><link>${abs('/')}</link><description>News and updates from Fixotech Engineering Systems, Bengaluru</description><language>en-in</language><atom:link href="${abs('/rss.xml')}" rel="self" type="application/rss+xml"/>
${pubPosts.slice(0, 30).map(p => `<item><title>${xmlEsc(p.title)}</title><link>${abs(`/updates/${p.slug}/`)}</link><guid>${abs(`/updates/${p.slug}/`)}</guid><pubDate>${new Date(p.date + 'T09:00:00+05:30').toUTCString()}</pubDate><description>${xmlEsc(p.summary || plain(p.body).slice(0, 300))}</description></item>`).join('\n')}
</channel></rss>`);
  out('admin/products.json', JSON.stringify(CATEGORIES.map(c => [c.slug, c.name])));
  out('admin/posts.json', JSON.stringify(posts.filter(p => !p.draft)));
  out('site.webmanifest', JSON.stringify({ name: cfg.siteName, short_name: 'Fixotech', start_url: '/', display: 'browser', background_color: '#ffffff', theme_color: '#1F3B73', icons: [{ src: '/img/icon-512.png', sizes: '512x512', type: 'image/png' }] }));

  if (/your-domain/.test(SITE)) console.warn('⚠  site.config.json siteUrl is still a placeholder. Set your real domain before going live.');
  console.log(`Built ${sitemap.length} pages (${pubPosts.length} updates, ${ITEMS.length} products) for ${SITE}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
