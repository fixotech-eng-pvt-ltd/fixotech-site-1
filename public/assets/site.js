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
