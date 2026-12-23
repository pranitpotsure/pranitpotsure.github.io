'use strict';
/* ==========================================================
   Scroll-driven portfolio — GSAP + ScrollTrigger + Lenis
   ========================================================== */
(function () {
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';

  $('#year').textContent = new Date().getFullYear();

  /* ---------- loader (CI/CD pipeline boot) ---------- */
  const loader = $('#loader'), bar = $('#loaderBar'), ldPct = $('#ldPct'), ldLog = $('#ldLog');
  const ldStages = $$('#ldStages li');
  const ldCmds = ['$ terraform apply -auto-approve', '$ docker build -t portfolio .', '$ jenkins build portfolio-pipeline', '$ kubectl rollout status deploy/portfolio'];
  const ldStart = Date.now(), LD_MIN = 2000;
  let pct = 0;
  function setLoad(v) {
    pct = v; bar.style.width = v + '%'; ldPct.textContent = Math.round(v) + '%';
    const cur = Math.min(3, Math.floor(v / 25));
    ldStages.forEach((li, i) => { li.classList.toggle('ok', v >= (i + 1) * 25); li.classList.toggle('run', i === cur && v < (i + 1) * 25); });
    ldLog.textContent = v >= 100 ? '\u2713 deployed \u00b7 portfolio is live' : ldCmds[cur];
  }
  setLoad(0);
  const tick = setInterval(() => setLoad(Math.min(pct + 2 + Math.random() * 5, 92)), 110);
  function hideLoader() {
    if (loader.classList.contains('finishing')) return;
    loader.classList.add('finishing');
    setTimeout(() => {
      clearInterval(tick); setLoad(100);
      setTimeout(() => { loader.classList.add('done'); intro(); }, 550);
    }, Math.max(0, LD_MIN - (Date.now() - ldStart)));
  }
  if (document.readyState === 'complete') hideLoader(); else addEventListener('load', hideLoader);
  setTimeout(() => { if (!loader.classList.contains('done')) hideLoader(); }, 4000);

  if (!hasGSAP) { loader.classList.add('done'); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- smooth scroll (Lenis) ---------- */
  let lenis = null;
  if (typeof Lenis !== 'undefined' && !reduce) {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollTo = (target, opts = {}) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, ...opts });
    else {
      const y = typeof target === 'number' ? target : (typeof target === 'string' ? $(target) : target).getBoundingClientRect().top + scrollY;
      scrollTo.native(y);
    }
  };
  scrollTo.native = y => window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  const lock = on => { if (lenis) on ? lenis.stop() : lenis.start(); document.body.style.overflow = on ? 'hidden' : ''; };

  /* ---------- nav ---------- */
  const nav = $('#nav');
  let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: self => {
      const y = self.scroll();
      nav.classList.toggle('scrolled', y > 40);
      nav.classList.toggle('hide', y > 500 && y > lastY + 4 && !nav.classList.contains('open'));
      if (y < lastY - 4) nav.classList.remove('hide');
      lastY = y;
    }
  });
  gsap.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });

  
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) { e.preventDefault(); scrollTo(0); return; }
    const el = $(id); if (!el) return;
    e.preventDefault(); nav.classList.remove('open');
    scrollTo(el, { offset: -70 });
  }));
  $('#toTop').addEventListener('click', () => scrollTo(0));
  $$('[data-spy]').forEach(a => {
    const sec = $(a.getAttribute('href'));
    ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: s => a.classList.toggle('active', s.isActive) });
  });

  /* ---------- theme ---------- */
  
  function toggleTheme() {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  }

  /* ---------- hero intro + scroll-out ---------- */
  function intro() {
    if (reduce) return;
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from('.line-in', { yPercent: 120, duration: 1.2, stagger: .12 })
      .from('.hero-sub', { y: 24, opacity: 0, duration: .9 }, '-=.8')
      .from('.hero-cta .btn', { y: 24, opacity: 0, duration: .8, stagger: .1 }, '-=.7')
      .from('.nav', { y: -80, opacity: 0, duration: .9, clearProps: 'transform,opacity' }, '-=1');
  }
  gsap.to('#heroInner', {
    scale: .86, opacity: 0, y: -80, ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom 20%', scrub: true }
  });
  gsap.to('.hero-glow.g1', { yPercent: 60, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-glow.g2', { yPercent: -50, xPercent: -20, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.scroll-hint', { opacity: 0, scrollTrigger: { trigger: '#hero', start: 'top top', end: '+=200', scrub: true } });

  /* typed words */
  (function typed() {
    const el = $('#typed'), words = ['reliably', 'with Terraform', 'through CI/CD', 'on AWS', 'at scale'];
    let w = 0, c = 0, del = false;
    (function step() {
      const word = words[w];
      el.textContent = word.slice(0, c);
      if (!del && c === word.length) { del = true; return setTimeout(step, 1700); }
      if (del && c === 0) { del = false; w = (w + 1) % words.length; }
      c += del ? -1 : 1;
      setTimeout(step, del ? 40 : 85);
    })();
  })();

  /* ---------- about: word-by-word scroll highlight ---------- */
  (function bigText() {
    const el = $('#bigText'), words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', words.join(' '));
    el.innerHTML = words.map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
    gsap.to('#bigText .w', {
      opacity: 1, ease: 'none', stagger: .1,
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true }
    });
  })();

  /* ---------- generic reveals ---------- */
  ScrollTrigger.batch('.reveal', {
    start: 'top 88%', once: true,
    onEnter: els => gsap.fromTo(els, { y: 60, opacity: 0, scale: .96 }, { y: 0, opacity: 1, scale: 1, duration: 1, ease: 'power3.out', stagger: .12, clearProps: 'transform' })
  });
  gsap.utils.toArray('.h2, .eyebrow, .contact-card .h1, .contact-card .lead').forEach(el => {
    gsap.from(el, { y: 40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  /* ---------- tech stack: tiles pop in, cards follow the cursor ---------- */
  $$('.b-box').forEach(box => {
    const tiles = $$('.tile', box);
    gsap.set(tiles, { opacity: 0, y: 50, scale: .6, rotate: -12 });
    ScrollTrigger.create({
      trigger: box, start: 'top 82%', once: true,
      onEnter: () => gsap.to(tiles, { opacity: 1, y: 0, scale: 1, rotate: 0, duration: 1.1, ease: 'back.out(1.8)', stagger: .14, delay: .25 })
    });
    box.addEventListener('pointermove', e => {
      const r = box.getBoundingClientRect();
      box.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      box.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
  gsap.from('.tech-stats li', { y: 30, opacity: 0, stagger: .12, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.tech-head', start: 'top 85%', once: true } });

  /* spotlight on cards */
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.card');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });

  /* ---------- services: pinned steps (big active title + changing visual) ---------- */
  (function services() {
    const items = $$('.sv-item'), dots = $$('.sv-rail i'), panels = $$('.sv-panel');
    let cur = -1;
    function set(i) {
      if (i === cur) return; cur = i;
      [items, dots, panels].forEach(list => list.forEach((el, k) => el.classList.toggle('on', k === i)));
    }
    set(0);
    const st = ScrollTrigger.create({
      trigger: '#services', start: 'top top', end: '+=300%', pin: '#svPin', pinSpacing: true,
      onUpdate: s => set(Math.min(items.length - 1, Math.floor(s.progress * items.length)))
    });
    const jump = i => scrollTo(st.start + (i + .5) / items.length * (st.end - st.start));
    items.forEach((it, i) => {
      it.addEventListener('click', () => jump(i));
      it.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jump(i); } });
      dots[i].addEventListener('click', () => jump(i));
    });
  })();

  /* ---------- projects: expanding cards + interactive demos ---------- */
  const cards = $$('.p-card');
  (function projects() {
    const panel = $('#pjPanel'); if (!panel) return;
    gsap.fromTo(panel, { scale: .93, borderRadius: 44 }, {
      scale: 1, borderRadius: 28, ease: 'none', transformOrigin: '50% 0',
      scrollTrigger: { trigger: panel, start: 'top 98%', end: 'top 35%', scrub: true }
    });
    gsap.from('.pj-head > *', { opacity: 0, y: 40, duration: .9, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.pj-head', start: 'top 85%', once: true } });
    gsap.from('.ac-item', { opacity: 0, y: 60, duration: .9, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '#ac', start: 'top 88%', once: true } });

    const items = $$('.ac-item');
    const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
    const timers = {};
    function activate(it) {
      if (it.classList.contains('on')) return;
      items.forEach(x => { const on = x === it; x.classList.toggle('on', on); x.setAttribute('aria-expanded', on); });
      const init = it._init; if (init) init();
    }
    items.forEach(it => {
      it.addEventListener('click', e => {
        if (!it.classList.contains('on')) { activate(it); return; }
        if (e.target.closest('[data-open]')) openProject(it);
      });
      it.addEventListener('keydown', e => {
        if (e.target !== it) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); it.classList.contains('on') ? openProject(it) : activate(it); }
        const i = items.indexOf(it);
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); activate(items[(i + 1) % items.length]); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); const n = items[(i - 1 + items.length) % items.length]; n.focus(); activate(n); }
      });
      if (fine) {
        it.addEventListener('mouseenter', () => { timers.t = setTimeout(() => activate(it), 140); });
        it.addEventListener('mouseleave', () => clearTimeout(timers.t));
      }
    });

    /* 01 — kubernetes pods */
    (function k8s() {
      const root = $('[data-demo="k8s"]'); if (!root) return;
      const names = ['frontend', 'cartservice', 'checkout', 'currency', 'email', 'payment', 'productcatalog', 'recommendation', 'shipping', 'adservice', 'shopping-asst', 'redis-cart', 'loadgenerator'];
      const pods = $('[data-k="pods"]', root), rep = $('[data-k="rep"]', root), cpu = $('[data-k="cpu"]', root), btn = $('[data-k="spike"]', root);
      const mk = n => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pod'; b.textContent = n; b.title = 'Click to restart'; b.onclick = () => { b.classList.add('rs'); setTimeout(() => b.classList.remove('rs'), 1400); }; return b; };
      names.forEach(n => pods.appendChild(mk(n)));
      let busy = false;
      btn.onclick = () => {
        if (busy) return; busy = true; btn.disabled = true; btn.textContent = 'Scaling…';
        cpu.style.width = '92%'; cpu.style.background = '#ffb830';
        const extra = [];
        [3, 4, 5].forEach((n, i) => setTimeout(() => {
          rep.textContent = n; const p = mk('frontend-' + (i + 3)); p.classList.add('new'); pods.appendChild(p); extra.push(p);
          cpu.style.width = (92 - (i + 1) * 20) + '%';
        }, 900 + i * 900));
        setTimeout(() => { cpu.style.background = ''; cpu.style.width = '34%'; }, 3800);
        setTimeout(() => { extra.forEach(p => p.remove()); rep.textContent = 2; cpu.style.width = '28%'; btn.disabled = false; btn.textContent = 'Simulate traffic spike'; busy = false; }, 6500);
      };
    })();

    /* 02 — pipeline */
    (function pipe() {
      const root = $('[data-demo="pipe"]'); if (!root) return;
      const st = $$('.stages li', root), log = $('[data-k="log"]', root), btn = $('[data-k="run"]', root), no = $('[data-k="runno"]', root);
      const lines = ['Cloning github.com/pranitpotsure/containerized-java-pipeline', 'mvn clean package … BUILD SUCCESS', 'Tests run: 24, Failures: 0', 'docker build && docker push pranit/java-app:latest', 'ssh ec2 → docker run -p 8080:8080 … app is live ✓'];
      let n = 42, busy = false;
      st.forEach(s => s.classList.add('ok')); log.textContent = lines.join('\n');
      btn.onclick = () => {
        if (busy) return; busy = true; btn.disabled = true; n++; no.textContent = 'Build #' + n; log.textContent = '';
        st.forEach(s => s.classList.remove('ok', 'run'));
        st.forEach((s, i) => {
          setTimeout(() => { s.classList.add('run'); log.textContent += (i ? '\n' : '') + lines[i]; }, i * 1000);
          setTimeout(() => { s.classList.remove('run'); s.classList.add('ok'); if (i === 4) { busy = false; btn.disabled = false; } }, i * 1000 + 850);
        });
      };
    })();

    /* 03 — terminal */
    (function term() {
      const root = $('[data-demo="term"]'); if (!root) return;
      const out = $('[data-k="out"]', root), tabs = $$('.tabs button', root);
      const data = {
        tf: ['<span class="c">$ terraform apply -auto-approve</span>', 'aws_vpc.main: Creating…', 'aws_lb.alb: Creating…', 'aws_autoscaling_group.web: Creating…', 'aws_db_instance.rds: Creating…', '<span class="g">Apply complete! 14 added, 0 changed.</span>', 'Outputs:', '  alb_dns = "student-alb-123.elb.amazonaws.com"'],
        an: ['<span class="c">$ ansible-playbook -i inventory site.yml</span>', 'PLAY [webservers]', 'TASK [install nginx] <span class="y">changed</span>', 'TASK [deploy react build] <span class="y">changed</span>', 'TASK [deploy spring boot jar] <span class="y">changed</span>', 'TASK [start services] <span class="y">changed</span>', '<span class="g">PLAY RECAP  ok=9  changed=4  failed=0</span>']
      };
      let tm = [];
      function play(k) {
        tm.forEach(clearTimeout); tm = []; out.innerHTML = '';
        data[k].forEach((l, i) => tm.push(setTimeout(() => { out.innerHTML += (i ? '\n' : '') + l; }, i * 320)));
      }
      tabs.forEach(b => b.onclick = () => { tabs.forEach(x => x.classList.toggle('on', x === b)); play(b.dataset.t); });
      root.closest('.ac-item')._init = () => play($('.tabs .on', root).dataset.t);
      play('tf');
    })();

    /* 04 — architecture */
    (function arch() {
      const root = $('[data-demo="arch"]'); if (!root) return;
      const nodes = $$('.node', root), cap = $('[data-k="cap"]', root), btn = $('[data-k="up"]', root);
      const idle = 'Click a node, or upload a photo.'; let busy = false;
      nodes.forEach(n => n.onclick = () => { if (busy) return; nodes.forEach(x => x.classList.toggle('hot', x === n)); cap.textContent = n.dataset.d; });
      btn.onclick = () => {
        if (busy) return; busy = true; btn.disabled = true;
        const seq = [0, 1, 2, 3, 4, 5];
        seq.forEach((i, k) => setTimeout(() => { nodes.forEach(x => x.classList.toggle('hot', +x.dataset.n === i)); cap.textContent = nodes[i].dataset.d; }, k * 750));
        setTimeout(() => { nodes.forEach(x => x.classList.remove('hot')); cap.textContent = 'Photo saved ✓ Image served from the CDN.'; busy = false; btn.disabled = false; }, seq.length * 750 + 400);
        setTimeout(() => { if (!busy) cap.textContent = idle; }, seq.length * 750 + 3200);
      };
    })();
  })();

  /* ---------- project modal ---------- */
  const modal = $('#modal');
  function openProject(card) {
    $('#mImg').src = card.dataset.img || ''; $('#mImg').alt = card.dataset.title;
    $('#mTitle').textContent = card.dataset.title;
    $('#mDesc').textContent = card.dataset.desc;
    $('#mTags').innerHTML = card.dataset.tags.split(',').map(t => `<span>${t.trim()}</span>`).join('');
    $('#mWip').hidden = !card.dataset.wip;
    const g = $('#mGit'); g.href = card.dataset.github; g.style.display = card.dataset.github ? '' : 'none';
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); lock(true);
  }
  function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); lock(false); }
  $$('[data-close]', modal).forEach(b => b.addEventListener('click', closeModal));

  /* ---------- career timeline: line + dot follow scroll, rows light up ---------- */
  (function timeline() {
    const cl = $('#cl'); if (!cl) return;
    ScrollTrigger.create({
      trigger: cl, start: 'top 60%', end: 'bottom 60%', scrub: true,
      onUpdate: s => cl.style.setProperty('--p', s.progress)
    });
    $$('.cl-row', cl).forEach(r => ScrollTrigger.create({
      trigger: r, start: 'top 68%',
      onEnter: () => r.classList.add('on'), onLeaveBack: () => r.classList.remove('on')
    }));
  })();

  /* ---------- blog: infinite curved-wall carousel ---------- */
  (function blog() {
    const track = $('#bcTrack'); if (!track) return;
    const base = $$('.bc-card', track), real = base.length;
    const dotsEl = $('#bcDots'), prev = $('#bcPrev'), next = $('#bcNext'), box = $('#bc');
    for (let r = 1; real * r < 8; r++) base.forEach(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.tabIndex = -1; track.appendChild(k); });
    const cards = $$('.bc-card', track), N = cards.length;
    for (let i = 0; i < real; i++) { const d = document.createElement('i'); d.addEventListener('click', () => goTo(Math.round(S.p) + wrap(i - S.p, real))); dotsEl.appendChild(d); }
    const dots = $$('i', dotsEl);
    const S = { p: 0 };
    function wrap(v, m) { v = ((v % m) + m) % m; return v > m / 2 ? v - m : v; }
    function layout() {
      const w = cards[0].offsetWidth, step = w * 1.06, mob = innerWidth < 700;
      cards.forEach((c, i) => {
        const d = wrap(i - S.p, N), a = Math.abs(d);
        gsap.set(c, {
          x: d * step, yPercent: -50, z: a * a * (mob ? 14 : 22),
          rotateY: d * (mob ? -9 : -7), rotateZ: d * .8,
          opacity: Math.max(0, Math.min(1, 3.3 - a)), zIndex: Math.round(20 - a * 3)
        });
        c.style.pointerEvents = a > 3 ? 'none' : '';
      });
      const idx = ((Math.round(S.p) % real) + real) % real;
      dots.forEach((d, i) => d.classList.toggle('on', i === idx));
    }
    let tw;
    function goTo(t) { tw && tw.kill(); tw = gsap.to(S, { p: t, duration: .95, ease: 'power3.inOut', onUpdate: layout }); }
    prev.addEventListener('click', () => goTo(Math.round(S.p) - 1));
    next.addEventListener('click', () => goTo(Math.round(S.p) + 1));
    box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') goTo(Math.round(S.p) - 1); if (e.key === 'ArrowRight') goTo(Math.round(S.p) + 1); });
    let drag = null, moved = false;
    box.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, p: S.p, t: performance.now() }; moved = false; });
    addEventListener('pointermove', e => {
      if (!drag) return; const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) { moved = true; tw && tw.kill(); }
      if (moved) { S.p = drag.p - dx / (cards[0].offsetWidth * 1.06); layout(); }
    });
    addEventListener('pointerup', e => {
      if (!drag) return; const dx = e.clientX - drag.x, v = dx / Math.max(1, performance.now() - drag.t); drag = null;
      if (moved) goTo(Math.round(S.p - v * 2.2));
      setTimeout(() => moved = false, 50);
    });
    box.addEventListener('click', e => { if (moved) e.preventDefault(); }, true);
    addEventListener('resize', layout);
    layout();
    gsap.from(box, { opacity: 0, y: 50, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: box, start: 'top 85%', once: true } });
  })();

  /* ---------- quick launcher (Ctrl / Cmd + K) ---------- */
  (function palette() {
    const box = $('#palette'), input = $('#pInput'), list = $('#pList');
    const go = id => () => { const el = $(id); scrollTo(el, { offset: -70 }); };
    const items = [
      { n: 'About', k: 'Section', a: go('#about') }, { n: 'Services', k: 'Section', a: go('#services') },
      { n: 'Projects', k: 'Section', a: go('#projects') },
      { n: 'Learning & Certifications', k: 'Section', a: go('#learning') }, { n: 'Career', k: 'Section', a: go('#career') },
      { n: 'Blog', k: 'Section', a: go('#blog') }, { n: 'Contact', k: 'Section', a: go('#contact') },
      ...cards.map(c => ({ n: c.dataset.title, k: 'Project', a: () => openProject(c) })),
      { n: 'Download Resume', k: 'Action', a: () => { const a = document.createElement('a'); a.href = './assets/resume/Pranit_Potsure_DevOps_Resume.pdf'; a.download = ''; a.click(); } },
      { n: 'Toggle theme', k: 'Action', a: toggleTheme },
      { n: 'GitHub', k: 'Link', a: () => open('https://github.com/pranitpotsure', '_blank') },
      { n: 'LinkedIn', k: 'Link', a: () => open('https://www.linkedin.com/in/pranit-potsure', '_blank') },
      { n: 'Email me', k: 'Link', a: () => location.href = 'mailto:pranitpotsure55@gmail.com' }
    ];
    let vis = items, sel = 0;
    const render = () => {
      list.innerHTML = vis.map((it, i) => `<li data-i="${i}" class="${i === sel ? 'sel' : ''}"><span>${it.n}</span><small>${it.k}</small></li>`).join('') || '<li>No results</li>';
    };
    const run = () => { const it = vis[sel]; if (!it) return; close(); setTimeout(it.a, 250); };
    function openP() { box.classList.add('open'); box.setAttribute('aria-hidden', 'false'); lock(true); input.value = ''; vis = items; sel = 0; render(); requestAnimationFrame(() => input.focus({ preventScroll: true })); setTimeout(() => input.focus({ preventScroll: true }), 120); }
    function close() { box.classList.remove('open'); box.setAttribute('aria-hidden', 'true'); if (!modal.classList.contains('open')) lock(false); }
    
    $$('[data-close]', box).forEach(b => b.addEventListener('click', close));
    input.addEventListener('input', () => { const q = input.value.toLowerCase(); vis = items.filter(i => i.n.toLowerCase().includes(q) || i.k.toLowerCase().includes(q)); sel = 0; render(); });
    list.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) { sel = +li.dataset.i; run(); } });
    addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.classList.contains('open') ? close() : openP(); return; }
      if (e.key === 'Escape') { if (box.classList.contains('open')) close(); else if (modal.classList.contains('open')) closeModal(); }
      if (!box.classList.contains('open')) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(vis.length - 1, sel + 1); render(); $('.sel', list)?.scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); render(); $('.sel', list)?.scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'Enter') { e.preventDefault(); run(); }
    });
  })();

  addEventListener('load', () => ScrollTrigger.refresh());
})();
