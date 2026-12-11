// Progressive enhancement only: every page works without this file.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IO = 'IntersectionObserver' in window;

  // Scroll reveal
  const els = document.querySelectorAll('.reveal');
  if (IO && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
  } else els.forEach(el => el.classList.add('in'));

  // Videos load and play only while visible
  const vids = document.querySelectorAll('video[data-src]');
  const play = v => { if (!v.src) v.src = v.dataset.src; const p = v.play(); if (p) p.then(() => v.classList.add('on')).catch(() => {}); };
  if (IO && !reduce) {
    const vo = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? play(e.target) : e.target.pause()), { threshold: .35 });
    vids.forEach(v => vo.observe(v));
  }
  const hv = document.querySelector('.hero-bg');
  if (hv && reduce) hv.pause();

  // Header: shadow + mobile menu
  const h = document.querySelector('.hdr');
  if (h) {
    const s = () => h.classList.toggle('scrolled', scrollY > 10); s(); addEventListener('scroll', s, { passive: true });
    const mb = h.querySelector('.menu-btn');
    if (mb) mb.addEventListener('click', () => { const o = h.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
    h.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => h.classList.remove('open')));
  }

  // Range explorer tabs
  document.querySelectorAll('[data-xp]').forEach(xp => {
    const tabs = xp.querySelectorAll('[data-xp-tab]'), panels = xp.querySelectorAll('[data-xp-panel]');
    tabs.forEach(t => t.addEventListener('click', () => {
      tabs.forEach(x => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t); });
      panels.forEach(p => p.classList.toggle('on', p.dataset.xpPanel === t.dataset.xpTab));
      p_scroll(xp);
    }));
  });
  function p_scroll(xp) { if (innerWidth < 1020) { const p = xp.querySelector('.xp-panel.on'); if (p && p.getBoundingClientRect().top < 60) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }

  // Assembly stepper: auto-advances while visible, click to jump, hover to pause
  document.querySelectorAll('[data-asm]').forEach(asm => {
    const steps = [...asm.querySelectorAll('.asm-steps li')], imgs = [...asm.querySelectorAll('.asm-img')];
    let i = 0, timer = null, visible = false;
    const T = 4500;
    const show = n => {
      i = (n + steps.length) % steps.length;
      steps.forEach((s, k) => { s.classList.remove('on'); void s.offsetWidth; s.classList.toggle('on', k === i); });
      imgs.forEach((m, k) => m.classList.toggle('on', k === i));
    };
    const run = () => { clearInterval(timer); if (!reduce && visible && !asm.classList.contains('paused')) timer = setInterval(() => show(i + 1), T); };
    steps.forEach((s, k) => s.querySelector('button').addEventListener('click', () => { show(k); run(); }));
    asm.addEventListener('mouseenter', () => { asm.classList.add('paused'); clearInterval(timer); });
    asm.addEventListener('mouseleave', () => { asm.classList.remove('paused'); run(); });
    if (IO) new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? (show(i), run()) : clearInterval(timer); }, { threshold: .3 }).observe(asm);
  });

  // Product stage: gentle 3D tilt following the pointer
  if (!reduce && matchMedia('(pointer:fine)').matches) document.querySelectorAll('[data-tilt]').forEach(st => {
    const im = st.querySelector('.stage-img'); if (!im) return;
    st.addEventListener('mousemove', e => {
      const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      im.style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 14}deg) scale(1.04)`;
    });
    st.addEventListener('mouseleave', () => { im.style.transform = ''; });
  });

  // Catalogue search
  const ps = document.getElementById('psearch');
  if (ps) ps.addEventListener('input', () => {
    const q = ps.value.trim().toLowerCase(); let any = false;
    document.querySelectorAll('.cat-sec').forEach(sec => {
      let n = 0;
      sec.querySelectorAll('.pcard').forEach(c => { const hit = !q || c.dataset.name.includes(q); c.hidden = !hit; if (hit) n++; });
      sec.hidden = !n; if (n) any = true;
    });
    document.getElementById('pnone').hidden = any;
  });

  // Quick quote → WhatsApp
  const f = document.getElementById('qform');
  if (f) f.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(f);
    const txt = `Hello Fixotech, I would like a quote.\nName: ${d.get('n')}\nPhone: ${d.get('p')}\nProduct: ${d.get('r')}\nDetails: ${d.get('m') || '-'}\n(Sent from ${location.hostname})`;
    if (window.gtag) gtag('event', 'generate_lead', { method: 'whatsapp', product: d.get('r') });
    window.open(`https://wa.me/${window.FX_WA}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
  });
})();

// ===== Site 3: components from site 2 + heritage =====
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IO = 'IntersectionObserver' in window;
  if (reduce) document.documentElement.classList.add('reduce');

  // Reveal cards and sections from site 2
  const rv = document.querySelectorAll('.w2, .app, .st, .tips li, .chips, .sh, .heri-vals div, .heri-gal figure');
  rv.forEach((el, i) => { el.classList.add('rv'); if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', (i % 4) * 70 + 'ms'); });
  if (IO && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  // Engineering diagrams draw when visible
  const draw = svg => { svg.classList.remove('drawn'); void svg.getBoundingClientRect(); svg.classList.add('drawn'); };
  if (IO && !reduce) {
    const dio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { draw(e.target); dio.unobserve(e.target); } }), { threshold: .35 });
    document.querySelectorAll('.dg').forEach(s => { if (s.closest('.sel-p') && !s.closest('.sel-p.on')) return; dio.observe(s); });
  } else document.querySelectorAll('.dg').forEach(s => s.classList.add('drawn'));

  // Support selector tabs
  document.querySelectorAll('[data-sel]').forEach(sel => {
    const tabs = sel.querySelectorAll('[data-sel-tab]'), panels = sel.querySelectorAll('[data-sel-panel]');
    tabs.forEach(t => t.addEventListener('click', () => {
      tabs.forEach(x => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t); });
      panels.forEach(p => { const on = p.dataset.selPanel === t.dataset.selTab; p.classList.toggle('on', on); if (on) { const s = p.querySelector('.dg'); s && (reduce ? s.classList.add('drawn') : draw(s)); } });
    }));
  });

  // Counters
  if (IO && !reduce) {
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), { threshold: .6 });
    document.querySelectorAll('[data-count]').forEach(c => cio.observe(c));
  }

  // Coil-to-site story: highlight step + swap the sticky photo (scroll or hover)
  const steps = document.querySelectorAll('.st'), imgs = document.querySelectorAll('.story-media img');
  const pick = n => { steps.forEach((s, k) => s.classList.toggle('on', k === n)); imgs.forEach((m, k) => m.classList.toggle('on', k === n)); };
  if (steps.length && IO) {
    const sio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) pick(+e.target.dataset.st); }), { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(s => sio.observe(s));
  }
  steps.forEach((s, n) => s.addEventListener('mouseenter', () => pick(n)));

  // Enquiry forms (contact block + heritage footer) → WhatsApp
  document.querySelectorAll('[data-waform]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); const d = new FormData(f);
    const L = [['Name', 'n'], ['Phone', 'p'], ['Email', 'e'], ['Need', 'r'], ['Details', 'm']].filter(([, k]) => d.get(k)).map(([l, k]) => `${l}: ${d.get(k)}`);
    const txt = `Hello Fixotech, ${f.dataset.subject ? 'I have a question.' : 'I would like a quote.'}\n${L.join('\n')}\n(Sent from ${location.hostname})`;
    if (window.gtag) gtag('event', 'generate_lead', { method: 'whatsapp' });
    window.open('https://wa.me/' + window.FX_WA + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
  }));

  // Product rail arrows
  const track = document.querySelector('[data-rail-track]');
  document.querySelectorAll('[data-rail]').forEach(b => b.addEventListener('click', () => track && track.scrollBy({ left: +b.dataset.rail * (track.clientWidth * .8), behavior: 'smooth' })));

  // Heritage slider: the original fixotech.in banners (5 s per slide, pauses on hover / when off-screen)
  document.querySelectorAll('[data-heri]').forEach(h => {
    const items = [...h.querySelectorAll('.heri-item')], dots = [...h.querySelectorAll('.heri-dots button')];
    let i = 0, t = null, vis = true;
    const show = n => { i = (n + items.length) % items.length; items.forEach((x, k) => x.classList.toggle('on', k === i)); dots.forEach((x, k) => x.classList.toggle('on', k === i)); };
    const run = () => { clearInterval(t); if (!reduce && vis) t = setInterval(() => show(i + 1), 5000); };
    dots.forEach((d, k) => d.addEventListener('click', () => { show(k); run(); }));
    h.addEventListener('mouseenter', () => clearInterval(t)); h.addEventListener('mouseleave', run);
    let x0 = null;
    h.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    h.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { show(i + (dx < 0 ? 1 : -1)); run(); } x0 = null; });
    if (IO) new IntersectionObserver(es => { vis = es[0].isIntersecting; vis ? run() : clearInterval(t); }).observe(h); else run();
  });

  // Footer particle network, as on the original fixotech.in: polygons + links that scatter from the pointer, click adds more
  const pc = document.querySelector('.hft-particles canvas');
  if (pc && !reduce) {
    const box = pc.parentElement, ctx = pc.getContext('2d'), DPR = Math.min(devicePixelRatio || 1, 2);
    let W = 0, H = 0, P = [], mouse = null, running = false, raf = 0;
    const mk = (x, y) => ({ x: x ?? Math.random() * W, y: y ?? Math.random() * H, vx: (Math.random() - .5) * 1.6, vy: (Math.random() - .5) * 1.6, r: 2 + Math.random() * 4, s: 3 + (Math.random() * 4 | 0), a: Math.random() * 6.28 });
    const size = () => { W = box.clientWidth; H = box.clientHeight; pc.width = W * DPR; pc.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); const n = Math.round(Math.min(150, Math.max(40, W * H / 13000))); while (P.length < n) P.push(mk()); P.length = Math.max(n, Math.min(P.length, n + 40)); };
    const poly = (p) => { ctx.beginPath(); for (let k = 0; k < p.s; k++) { const t = p.a + k * 6.283 / p.s; ctx[k ? 'lineTo' : 'moveTo'](p.x + Math.cos(t) * p.r, p.y + Math.sin(t) * p.r); } ctx.closePath(); ctx.fill(); };
    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      for (const p of P) {
        if (mouse) { const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy) || 1; if (d < 120) { const f = (120 - d) / 120 * 3.2; p.x += dx / d * f; p.y += dy / d * f; } }
        p.x += p.vx; p.y += p.vy; p.a += .01;
        if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
        p.x = Math.max(0, Math.min(W, p.x)); p.y = Math.max(0, Math.min(H, p.y));
      }
      const D = 150;
      for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
        const d = Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y);
        if (d < D) { ctx.strokeStyle = `rgba(243,243,243,${(1 - d / D) * .4})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(P[a].x, P[a].y); ctx.lineTo(P[b].x, P[b].y); ctx.stroke(); }
      }
      if (mouse) for (const p of P) { const d = Math.hypot(p.x - mouse.x, p.y - mouse.y); if (d < 190) { ctx.strokeStyle = `rgba(212,22,17,${(1 - d / 190) * .55})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); } }
      ctx.fillStyle = 'rgba(146,146,147,.55)'; P.forEach(poly);
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!running) { running = true; raf = requestAnimationFrame(frame); } }, stop = () => { running = false; cancelAnimationFrame(raf); };
    size(); addEventListener('resize', size);
    const ft = box.closest('.hft');
    ft.addEventListener('pointermove', e => { const r = pc.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    ft.addEventListener('pointerleave', () => { mouse = null; });
    ft.addEventListener('click', e => { if (e.target.closest('a,button,input,select,textarea,label')) return; const r = pc.getBoundingClientRect(); for (let k = 0; k < 4; k++) P.push(mk(e.clientX - r.left, e.clientY - r.top)); if (P.length > 190) P.splice(0, P.length - 190); });
    if (IO) new IntersectionObserver(es => es[0].isIntersecting ? start() : stop()).observe(box); else start();
  }
})();

/* latest updates: refresh the home page cards from the Google Sheet (via /api/posts.php on PHP hosting) */
(() => {
  const box = document.querySelector('[data-live-posts]');
  if (!box || !/^https?:$/.test(location.protocol) || document.querySelector('script[src*="updates-live.js"]')) return;
  fetch('/api/posts.php?n=' + (+box.dataset.livePosts || 3)).then(r => r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : null)
    .then(j => { if (j && j.html) box.innerHTML = j.html; }).catch(() => {});
})();

/* hidden admin shortcut: type a-d-n anywhere (not inside a form field) */
(() => {
  let k = '';
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
    k = (k + (e.key || '').toLowerCase()).slice(-3);
    if (k === 'adn') location.href = '/admin/';
  });
})();
