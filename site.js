// K3ni: the red diamond opens the site, follows the scroll and carries you between pages.
(function () {
  const html = document.documentElement, root = document.querySelector('.B');
  const store = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} } };
  const opts = { reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, intro: html.classList.contains('pre') };
  // screen height is fixed per width, so the address bar sliding away on phones moves nothing
  let shW = 0; const setH = () => { if (innerWidth !== shW) { shW = innerWidth; root.style.setProperty('--sh', innerHeight + 'px'); } };
  setH(); addEventListener('resize', setH); addEventListener('orientationchange', () => { shW = 0; });
  const $ = (s, r) => (r || root).querySelector(s), $$ = (s, r) => [...(r || root).querySelectorAll(s)];
  const live = !opts.reduce;
  const off = [], raf = new Set(), timers = new Set();
  let dead = false;
  const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };
  const frame = fn => { const id = requestAnimationFrame(t => { raf.delete(id); if (!dead) fn(t); }); raf.add(id); };
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a || 0, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const seg = (v, a, b) => clamp((v - a) / (b - a));
  // cubic-bezier easing
  const bez = (x1, y1, x2, y2) => x => {
    if (x <= 0 || x >= 1) return clamp(x);
    let a = 0, b = 1, t = x;
    for (let i = 0; i < 18; i++) { const v = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t; if (v < x) a = t; else b = t; t = (a + b) / 2; }
    return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
  };
  const eOut = bez(.22, .8, .18, 1), eBig = bez(.72, 0, .14, 1), eIO = bez(.6, 0, .2, 1);
  const pts = (x, y, r, turn) => [0, 1, 2, 3].map(i => { const a = (turn || 0) + i * Math.PI / 2; return [x + Math.sin(a) * r, y - Math.cos(a) * r]; });
  const css = p => p.map(q => q[0].toFixed(1) + 'px ' + q[1].toFixed(1) + 'px').join(',');
  const dia = (x, y, r, turn) => 'polygon(' + css(pts(x, y, r, turn)) + ')';
  const hole = (x, y, r, w, h) => { const p = pts(x, y, r); return 'polygon(evenodd,0px 0px,' + w + 'px 0px,' + w + 'px ' + h + 'px,0px ' + h + 'px,0px 0px,' + css(p.concat([p[0]])) + ',0px 0px)'; };
  // run fn(ms) until it has covered total ms
  const run = (total, fn, done) => { let t0; const step = t => { if (t0 === undefined) t0 = t; const d = Math.min(total, t - t0); fn(d); if (d < total) frame(step); else if (done) done(); }; frame(step); };

  if (live) root.classList.add('is-live');

  // ---- buttons that scroll
  $$('[data-to]').forEach(b => on(b, 'click', () => {
    const s = $('[data-sec="' + b.dataset.to + '"]');
    if (s) window.scrollTo({ top: s.getBoundingClientRect().top + scrollY - (b.dataset.to === 'films' ? 0 : 20), behavior: live ? 'smooth' : 'auto' });
  }));

  // ---- films: play only what is on screen
  const full = new Set();
  $$('.play').forEach(b => on(b, 'click', () => {
    const v = $('video', b.closest('.clip')); if (!v) return;
    full.forEach(o => o.pause());
    full.add(v); const st = b.closest('.stage'); if (st) st.classList.add('is-playing'); v.pause(); v.src = b.dataset.full; v.loop = false; v.muted = false; v.controls = true;
    b.style.visibility = 'hidden'; const p = v.play(); if (p) p.catch(() => {}); v.focus();
  }));

  if (live) {
    const vio = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target; if (full.has(v)) { if (!e.isIntersecting) v.pause(); return; }
      if (e.isIntersecting) { v.muted = true; const p = v.play(); if (p) p.catch(() => {}); } else v.pause();
    }), { rootMargin: '10% 0px' });
    $$('video').forEach(v => vio.observe(v)); off.push(() => { vio.disconnect(); $$('video').forEach(v => v.pause()); });
  }

  // ---- the film in the kite: the space beside it takes the colour of the film's own edges
  const side = $('.win-side'), sideFilm = $('.solo-film video');
  if (side && sideFilm) {
    const g = side.getContext('2d'); let queued = false;
    const paint = () => {
      queued = false; const w = sideFilm.videoWidth, h = sideFilm.videoHeight; if (!w) return;
      // a wide screen shows space left and right, a tall phone shows it above and below
      const tall = innerWidth / innerHeight < w / h, cw = tall ? 1 : 2; if (side.width !== cw) { side.width = cw; side.height = tall ? 2 : 1; }
      try { if (tall) { g.drawImage(sideFilm, 0, 2, w, 4, 0, 0, 1, 1); g.drawImage(sideFilm, 0, h - 6, w, 4, 0, 1, 1, 1); } else { g.drawImage(sideFilm, 2, 0, 4, h, 0, 0, 1, 1); g.drawImage(sideFilm, w - 6, 0, 4, h, 1, 0, 1, 1); } } catch (e) {}
    };
    const next = () => { if (dead || queued) return; queued = true; if (sideFilm.requestVideoFrameCallback) sideFilm.requestVideoFrameCallback(() => { paint(); if (!sideFilm.paused) next(); }); else frame(() => { paint(); if (!sideFilm.paused) next(); }); };
    ['play', 'playing', 'seeked', 'loadeddata'].forEach(e => on(sideFilm, e, next));
  }

  // ---- nav: leaves on the way down, returns on the way up
  const nav = $('.nav'); let lastY = scrollY;
  const navTick = () => {
    const y = scrollY; nav.classList.toggle('is-solid', y > 90);
    if (Math.abs(y - lastY) > 6 || y < 90) { nav.classList.toggle('is-away', y > lastY && y > 160); lastY = y; }
  };
  on(nav, 'focusin', () => nav.classList.remove('is-away'));

  // ---- index rows
  const list = $$('.index .row'), next = $('.next'); let hover = null;
  const setOn = r => list.forEach(x => x.classList.toggle('is-on', x === r));
  const pickRow = () => {
    if (hover || !list.length) return;
    let best = null, bd = 1e9;
    list.forEach(r => { const b = r.getBoundingClientRect(), c = Math.abs(b.top + b.height / 2 - innerHeight * .5); if (c < bd) { bd = c; best = r; } });
    setOn(bd < innerHeight * .42 ? best : null);
  };
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (fine) {
    const pos = { x: 0, y: 0, tx: 0, ty: 0, busy: false };
    const follow = () => {
      pos.x += (pos.tx - pos.x) * .14; pos.y += (pos.ty - pos.y) * .14;
      list.forEach(r => { r.style.setProperty('--dx', pos.x.toFixed(1) + 'px'); r.style.setProperty('--dy', pos.y.toFixed(1) + 'px'); });
      if (Math.abs(pos.tx - pos.x) + Math.abs(pos.ty - pos.y) > .4) frame(follow); else pos.busy = false;
    };
    list.concat(next || []).forEach(r => {
      on(r, 'pointerenter', e => {
        const b = r.getBoundingClientRect();
        if (r !== hover && !r.classList.contains('is-on')) { const red = $('.row-red', r); red.style.transition = 'none'; r.style.setProperty('--x', (e.clientX - b.left).toFixed(0) + 'px'); void red.offsetWidth; red.style.transition = ''; }
        if (r === next) return r.classList.add('is-on'); hover = r; setOn(r);
      });
      on(r, 'pointerleave', () => { if (r === next) return r.classList.remove('is-on'); hover = null; pos.tx = pos.ty = 0; if (live && !pos.busy) { pos.busy = true; frame(follow); } pickRow(); });
      if (live && r !== next) on(r, 'pointermove', e => {
        const b = r.getBoundingClientRect();
        pos.tx = clamp((e.clientX - b.left) / b.width - .55, -.1, .1) * b.width * .55; pos.ty = ((e.clientY - b.top) / b.height - .5) * 40;
        if (!pos.busy) { pos.busy = true; frame(follow); }
      });
    });
  }
  list.forEach(r => on(r, 'focus', () => { if (r.matches(':focus-visible')) { hover = r; setOn(r); } }));
  list.forEach(r => on(r, 'blur', () => { hover = null; pickRow(); }));

  if (!live) {
    // calm version: rows still answer to scroll and pointer, nothing else moves
    let q = false; on(window, 'scroll', () => { if (!q) { q = true; frame(() => { q = false; navTick(); pickRow(); }); } }, { passive: true });
    pickRow();
  }

  // ---- reveals
  let io;
  const reveal = () => {
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    $$('.open,.l').forEach(x => io.observe(x)); off.push(() => io.disconnect());
  };

  // ---- everything that follows the scroll
  let kick = () => {};
  if (live) {
    const page = $('main'), pin = $('.pin'), stage = $('.stage'), win = $('.win'), winRed = $('.win-red'), contact = $('.contact'), field = $('.field'), lit = $('.lit');
    let lits = [];
    if (lit) {
      const text = lit.textContent; lit.textContent = '';
      text.split(' ').forEach((w, i) => { if (i) lit.append(' '); const s = document.createElement('span'); s.textContent = w; lit.append(s); lits.push(s); });
      off.push(() => { lit.textContent = text; });
    }
    const stops = $$('[data-stop]'); let rover = null, S = [];
    if (stops.length === 3) { rover = document.createElement('div'); rover.className = 'rover'; rover.setAttribute('aria-hidden', 'true'); page.append(rover); root.classList.add('has-rover'); page.style.position = 'relative'; }
    // layout is measured on load and resize, never while scrolling
    let M = {};
    const measure = () => {
      const y = scrollY, W = page.clientWidth, H = parseFloat(getComputedStyle(root).getPropertyValue('--sh')) || innerHeight;
      const top = page.getBoundingClientRect().top + y, box = el => { let x = 0, t = 0, e = el; while (e && e !== page) { x += e.offsetLeft; t += e.offsetTop; e = e.offsetParent; } return { x, y: t + top, w: el.offsetWidth, h: el.offsetHeight }; };
      S = stops.map(box); M = { W, H, top, pin: pin && box(pin), contact: contact && box(contact), lit: lit && box(lit) };
    };
    let cur = scrollY, busy = false, lastOn = -1;
    const draw = y => {
      const { W, H } = M;
      if (rover) {
        const mid = i => ({ x: S[i].x + S[i].w / 2, y: S[i].y + S[i].h / 2, s: S[i].w / 100 });
        const y1 = Math.max(S[1].y - H * .5, 1), y2 = S[2].y - H * .55, from2 = Math.max(y1 + 1, S[1].y - H * .12);
        const a = eIO(seg(y, H * .06, y1)), b = eIO(seg(y, from2, Math.max(from2 + 1, y2 + H * .12)));
        const A = mid(0), B = mid(1), C = mid(2);
        const x = mix(mix(A.x, B.x, a), C.x, b), yy = mix(mix(A.y, B.y, a), C.y, b), s = mix(mix(A.s, B.s, a), C.s, b);
        rover.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (yy - M.top).toFixed(1) + 'px) rotate(' + ((a + b) * 180).toFixed(1) + 'deg) scale(' + s.toFixed(4) + ')';
      }
      if (lit) {
        const p = seg(y + H, M.lit.y + H * .16, M.lit.y + M.lit.h + H * .42), n = lits.length;
        lits.forEach((s, i) => { const o = clamp(p * (n + 5) / 5 - i / 5); if (s._o !== o) { s._o = o; s.style.setProperty('--o', o.toFixed(2)); } });
      }
      if (pin) {
        const p = seg(y, M.pin.y - H * .35, M.pin.y + M.pin.h - H * 1.25), q = bez(.55, .04, .5, 1)(p);
        const r0 = Math.min(W, H) * .045, r1 = (W + H) / 2 + 2;
        win.style.clipPath = p >= 1 ? 'none' : dia(W / 2, H / 2, mix(r0, r1, q), 0);
        winRed.style.opacity = (1 - seg(p, .16, .42)).toFixed(3);
        stage.classList.toggle('is-open', p > .9);
      }
      if (contact) {
        // it grows as tall as the red section showing, then spills over the whole field
        const vis = clamp(y + H - M.contact.y, 0, M.contact.h), v = vis / Math.min(M.contact.h, H), w = seg(v, .66, .97), cy = mix(vis / 2, H * .5, w);
        field.style.clipPath = w >= 1 ? 'none' : dia(W / 2, cy, mix(Math.max(0, vis / 2 - H * .03), W / 2 + M.contact.h, bez(.6, 0, .6, 1)(w)), 0);
      }
    };
    const loop = () => {
      const y = scrollY; cur += (y - cur) * .2; if (Math.abs(y - cur) < .5 || Math.abs(y - cur) > innerHeight * 1.5) cur = y;
      draw(cur); navTick(); pickRow();
      if (cur !== y) frame(loop); else busy = false;
    };
    kick = () => { if (!busy) { busy = true; frame(loop); } };
    const again = () => { measure(); cur = scrollY; kick(); };
    on(window, 'scroll', kick, { passive: true }); on(window, 'resize', () => frame(again));
    const ro = new ResizeObserver(() => frame(again)); ro.observe(page); off.push(() => ro.disconnect());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dead) again(); });
    measure(); draw(cur); again();
  }

  // ---- moving between pages: the red fills the screen, then opens again
  const inside = a => a.origin === location.origin && a.pathname !== location.pathname && !a.target && /\.html$|\/$/.test(a.pathname);
  if (live) {
    let going = false;
    $$('a[href]').filter(inside).forEach(a => {
      on(a, 'pointerenter', () => { if (a._ready) return; a._ready = true; const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.append(l); });
      on(a, 'click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        e.preventDefault(); if (going) return; going = true;
        const W = root.clientWidth, H = innerHeight, x = e.clientX || W / 2, y = e.clientY || H / 2, c = document.createElement('div');
        c.className = 'cover-red'; c.style.clipPath = dia(x, y, 0); root.append(c);
        const far = Math.max(x, W - x) + Math.max(y, H - y);
        run(520, t => { c.style.clipPath = dia(x, y, far * eBig(t / 520), 0); }, () => { store.set('k3-red', Date.now()); location.href = a.href; });
      });
    });
    // coming back with the browser's back button: take the cover off again
    on(window, 'pageshow', e => { if (e.persisted) { going = false; $$('.cover-red').forEach(c => c.remove()); } });
  }
  const cameRed = live && html.classList.contains('from-red'); store.set('k3-red', null);

  // ---- opening
  const intro = $('.intro');
  if (opts.intro && intro) {
    const page = $('main'), k = $('.intro-k'), red = $('.ig-red'), ground = $('.ig'), label = $('.intro-label'), eyes = $$('.eye'), navMark = $('.mark'), navDia = $('.mark .k-dia');
    let W, H, size, K0, c0, r0, going = false;
    const place = () => {
      if (going) return;
      W = root.clientWidth; H = innerHeight; size = Math.min(W * .62, H * .5, 460); K0 = { x: (W - size) / 2, y: (H - size) / 2 - H * .02 };
      k.style.width = k.style.height = size + 'px'; k.style.transform = 'translate(' + K0.x + 'px,' + K0.y + 'px)';
      c0 = { x: K0.x + size * .7734, y: K0.y + size * .5 }; r0 = size * .215;
      red.style.clipPath = dia(c0.x, c0.y, r0); label.style.top = Math.min(H - 110, K0.y + size + H * .075) + 'px';
      eyes.forEach(e => { e.style.width = e.style.height = r0 * .19 + 'px'; });
    };
    intro.classList.add('is-up'); html.classList.remove('pre'); place(); on(window, 'resize', place);
    page.inert = nav.inert = true; intro.focus({ preventScroll: true });
    const lock = e => e.preventDefault(); on(intro, 'wheel', lock, { passive: false }); on(intro, 'touchmove', lock, { passive: false });
    const finish = () => { store.set('k3-open', 1); intro.classList.remove('is-up'); $('.logo').focus({ preventScroll: true }); $('.logo').blur(); page.inert = nav.inert = false; navMark.style.opacity = ''; };
    
    on(intro, 'click', () => {
      if (going) return; going = true;
      if (!live) { finish(); return; }
      navMark.style.opacity = 0;
      const nr = navMark.getBoundingClientRect(), c1 = { x: Math.min(c0.x + size * .3, W - r0 - 14), y: c0.y }, far = W / 2 + H / 2 + 4;
      const rov = $('.rover'); if (rov) rov.style.opacity = 0; let shown = false;
      run(2200, t => {
        const out = eIO(seg(t, 0, 560)), grow = eBig(seg(t, 860, 1480)), open = eBig(seg(t, 1380, 2200)), fly = eBig(seg(t, 900, 1700));
        // 1: rolls out of the mouth, one half turn. 2: grows from there until it is the screen
        const hop = Math.sin(Math.PI * seg(t, 60, 520)) * size * .035;
        const x = mix(mix(c0.x, c1.x, out), W / 2, grow), y = mix(c0.y, c1.y, out) - hop;
        const cy = mix(y, H / 2, grow), r = mix(r0, far, grow);
        red.style.clipPath = grow >= 1 ? 'none' : dia(x, cy, r, Math.PI * out + Math.PI / 2 * grow);
        label.style.opacity = 1 - seg(t, 0, 200);
        const lid = 1 - .92 * Math.sin(Math.PI * seg(t, 640, 790)), eo = seg(t, 430, 520) * (1 - seg(t, 900, 980));
        eyes.forEach((e, i) => { const s = r / r0; e.style.opacity = eo; e.style.transform = 'translate(' + (x + (i ? .27 : -.27) * r - r0 * .095) + 'px,' + (cy - r0 * .095 - r * .04) + 'px) scale(' + s + ',' + s * lid + ')'; });
        // 3: the K slides to the corner. 4: paper opens inside the red
        const s = mix(1, nr.width / size, fly);
        k.style.transform = 'translate(' + mix(K0.x, nr.left, fly) + 'px,' + mix(K0.y, nr.top, fly) + 'px) scale(' + s + ')';
        ground.style.clipPath = open > 0 ? hole(W / 2, H / 2, far * open, W, H) : '';
        if (t > 1400 && !shown) { shown = true; reveal(); }
      }, () => {
        finish();
        if (navDia.animate) navDia.animate([{ transform: 'translateX(-60px) scale(0)' }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.9,.2,1)' });
        if (rov) { rov.style.opacity = ''; const s = rov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 }); off.push(() => s.cancel()); }
      });
    });
  } else if (live) {
    if (cameRed) {
      const c = document.createElement('div'); c.className = 'cover-red'; root.append(c); html.classList.remove('from-red');
      const W = root.clientWidth, H = innerHeight, far = W / 2 + H / 2 + 4;
      run(900, t => { c.style.clipPath = hole(W / 2, H / 2, far * eBig(seg(t, 80, 900)), W, H); }, () => c.remove());
      const id = setTimeout(() => { timers.delete(id); if (!dead) reveal(); }, 260); timers.add(id);
    } else reveal();
  }

  html.classList.remove('pre', 'from-red'); window.K3ready = true;
  // arriving at index.html#work
  const want = location.hash.length > 1 && $('[data-sec="' + location.hash.slice(1).replace(/[^a-z]/g, '') + '"]');
  if (want) { const go = () => scrollTo(0, want.getBoundingClientRect().top + scrollY - 20); go(); addEventListener('load', go, { once: true }); }
})();
