// Scroll animation for the sections made in the admin page, and the project filter on the home page.
(function () {
  const root = document.querySelector('.B'); if (!root) return;
  const live = root.classList.contains('is-live'), $$ = (s, r) => [...(r || root).querySelectorAll(s)];
  const quiet = document.documentElement.hasAttribute('data-quiet');
  const clamp = v => Math.min(1, Math.max(0, v)), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

  // ---- show only one kind of project
  $$('.filter').forEach(f => f.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', f).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    $$('.index li', f.parentNode).forEach(li => { li.hidden = !!b.dataset.tag && !li.dataset.tags.split(' ').includes(b.dataset.tag); });
    dispatchEvent(new Event('scroll'));
  }));

  // ---- carousel and coverflow: a real scroller, so a thumb swipe always works
  const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M19 12H5M12 5l-7 7 7 7' : 'M5 12h14M12 5l7 7-7 7'}"/></svg>`;
  $$('[data-fx=carousel],[data-fx=coverflow]').forEach(sec => $$('.cards', sec).forEach(box => {
    const t = box.querySelector('.track'), cards = [...t.children], flow = sec.dataset.fx === 'coverflow'; if (cards.length < 2) return;
    const nav = document.createElement('div'); nav.className = 'car-nav';
    nav.innerHTML = `<button type="button" aria-label="Previous">${arrow(-1)}</button><button type="button" aria-label="Next">${arrow(1)}</button>`; box.append(nav);
    const [p, n] = nav.children, step = () => cards[1].offsetLeft - cards[0].offsetLeft;
    const at = () => Math.round(t.scrollLeft / step()), max = () => t.scrollWidth - t.clientWidth;
    const go = i => t.scrollTo({ left: i * step(), behavior: live ? 'smooth' : 'auto' });
    p.onclick = () => go(at() - 1); n.onclick = () => go(at() + 1);
    let q = false; const upd = () => { q = false; p.disabled = t.scrollLeft < 4; n.disabled = t.scrollLeft > max() - 4;
      if (flow && live) { const mid = t.scrollLeft + t.clientWidth / 2; cards.forEach(c => { const d = Math.max(-2, Math.min(2, (c.offsetLeft + c.offsetWidth / 2 - mid) / c.offsetWidth)); c.style.transform = `translateX(${(-d * 16).toFixed(1)}%) rotateY(${(-d * 32).toFixed(1)}deg) scale(${(1 - Math.min(1, Math.abs(d)) * .16).toFixed(3)})`; c.style.zIndex = 10 - Math.round(Math.abs(d) * 4); }); } };
    t.addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true }); addEventListener('resize', upd);
    t.tabIndex = 0; t.setAttribute('role', 'group'); t.setAttribute('aria-label', 'Swipe through');
    t.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(at() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(at() - 1); } });
    if (flow) t.scrollLeft = step() * Math.min(1, cards.length - 1);
    upd();
    if (sec.hasAttribute('data-auto') && live) { // moves by itself until someone takes over
      let seen = false, stop = false; new IntersectionObserver(e => { seen = e[0].isIntersecting; }, { threshold: .4 }).observe(t);
      ['pointerdown', 'wheel', 'focusin', 'mouseenter'].forEach(x => box.addEventListener(x, () => { stop = true; }, { passive: true }));
      setInterval(() => { if (seen && !stop && !document.hidden) go(t.scrollLeft > max() - 4 ? 0 : at() + 1); }, 3600);
    }
  }));
  if (!live) return;

  // ---- appear
  const own = { stack: 1, sideways: 1, marquee: 1, kite: 1, carousel: 1, coverflow: 1 };
  // checked by position: a browser does not report parts that are still clipped to nothing
  const wait = new Set(); let due = false;
  const look = () => { due = false; const h = innerHeight * .92; wait.forEach(x => { if (x.getBoundingClientRect().top < h) { wait.delete(x); requestAnimationFrame(() => x.classList.add('in')); } }); };
  const soon = () => { if (!due && wait.size) { due = true; requestAnimationFrame(look); } };
  addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon); addEventListener('load', soon);
  $$('[data-enter]').forEach(sec => {
    const fx = sec.dataset.fx, out = [];
    if (sec.classList.contains('cs')) $$('.cb', sec).forEach(b => {
      if (b.matches('.cards') && !own[fx]) return out.push(...$$('.card', b));
      if (b.matches('.rows')) return out.push(...b.children);
      if (b.matches('.h') && sec.dataset.enter === 'lines' && fx !== 'marquee') return out.push(...b.children);
      if (own[fx] && (b.matches('.cards,.pic-b') || fx === 'marquee')) b.classList.add('soft'); out.push(b);
    }); else out.push(...$$('.head,.lit,dl>div,.pic,.g,.clip,.swatches li,.faces,.idea>p,.split,.index li,.shot,.film,.filter', sec), ...(sec.matches('.idea') ? sec.children : []));
    out.forEach((x, i) => { x.classList.add('ent'); const sib = [...x.parentNode.children].filter(y => out.includes(y)); x.style.setProperty('--k', sib.indexOf(x)); if (quiet && x.getBoundingClientRect().top < innerHeight) x.classList.add('in'); wait.add(x); });
  });
  soon();

  // ---- follow the scroll
  const jobs = [], sh = () => parseFloat(getComputedStyle(root).getPropertyValue('--sh')) || innerHeight;
  // progress of a box through the screen: 0 when its top enters, 1 when its bottom leaves
  const through = r => clamp((innerHeight - r.top) / (innerHeight + r.height));
  const wrap = (el, c) => { const w = document.createElement('div'); w.className = c; el.replaceWith(w); w.append(el); return w; };
  const words = el => { const out = []; const walk = n => [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()) return f.append(w); const s = document.createElement('span'); s.className = 'w-fill'; s.style.display = 'inline'; s.textContent = w; f.append(s); out.push(s); }); c.replaceWith(f); } else walk(c); }); walk(el); return out; };

  $$('.cs[data-fx]').forEach(sec => {
    const fx = sec.dataset.fx, pics = $$('.pic-b .media,.cs-back .media', sec), add = (el, fn) => jobs.push({ el, fn });
    if (fx === 'parallax') $$('.media', sec).filter(m => !m.classList.contains('is-kite')).forEach(m => { const c = m.firstElementChild; if (c) add(m, r => { c.style.transform = `translate3d(0,${((through(r) - .5) * 16).toFixed(2)}%,0) scale(1.18)`; }); });
    if (fx === 'zoom') pics.forEach(m => add(m.parentNode, r => { const p = ease(clamp((innerHeight - r.top) / (innerHeight * .95))); m.style.transform = `scale(${(.55 + .45 * p).toFixed(4)})`; }));
    if (fx === 'tilt') pics.forEach(m => add(m.parentNode, r => { const p = clamp((innerHeight - r.top) / (innerHeight * .9)); m.style.transform = `rotateX(${((1 - p) * 38).toFixed(2)}deg) scale(${(.84 + .16 * p).toFixed(4)})`; }));
    if (fx === 'fill') { const w = $$('.h,.sub,.txt,.quote blockquote', sec).flatMap(words); add(sec.querySelector('.cs-in'), r => { const p = clamp((innerHeight * .86 - r.top) / (Math.min(r.height, innerHeight) * .5 + innerHeight * .34)); w.forEach((s, i) => { const o = clamp(p * (w.length + 5) / 5 - i / 5).toFixed(2); if (s._o !== o) s.style.setProperty('--o', s._o = o); }); }); }
    if (fx === 'kite' && pics[0]) {
      const m = pics[0], pin = document.createElement('div'), st = document.createElement('div'); pin.className = 'kpin'; st.className = 'kstage'; m.replaceWith(pin); pin.append(st); st.append(m);
      add(pin, r => { const W = st.clientWidth, H = st.clientHeight, p = clamp((H * .35 - r.top) / (r.height - H * .9)), a = Math.min(W, H) * .16, k = a + ((W + H) / 2 + 2 - a) * ease(p), x = W / 2, y = H / 2;
        m.style.clipPath = p >= 1 ? 'none' : `polygon(${x}px ${y - k}px,${x + k}px ${y}px,${x}px ${y + k}px,${x - k}px ${y}px)`; });
    }
    if (fx === 'stack') $$('.track', sec).forEach(t => { const c = [...t.children]; c.forEach((x, i) => x.style.setProperty('--i', i)); add(t, () => { const top = c.map(x => x.getBoundingClientRect().top); c.forEach((x, i) => { if (i === c.length - 1) return; const h = x.offsetHeight, over = clamp(1 - (top[i + 1] - top[i]) / h); x.style.transform = over > .02 ? `scale(${(1 - over * .06).toFixed(4)})` : ''; }); }); });
    if (fx === 'sideways') $$('.cards', sec).forEach(b => { const t = b.querySelector('.track'), st = wrap(t, 'sidestage'), pin = wrap(st, 'sidepin'); let far = 0;
      const size = () => { far = Math.max(0, t.scrollWidth - st.clientWidth); const h = far + sh() + 'px'; if (pin.style.height !== h) pin.style.height = h; }; size(); addEventListener('resize', size); new ResizeObserver(size).observe(t);
      add(pin, r => { t.style.transform = `translate3d(${(-Math.min(far, Math.max(0, -r.top))).toFixed(1)}px,0,0)`; });
      t.addEventListener('focusin', e => { const c = e.target.closest('.card'); if (c) scrollTo({ top: pin.getBoundingClientRect().top + scrollY + Math.min(far, c.offsetLeft - 20) }); }); });
    if (fx === 'marquee') {
      const rows = $$('.cards .track', sec);
      if (!rows.length) $$('.h', sec).slice(0, 1).forEach(h => { const txt = h.textContent.trim(); h.setAttribute('aria-label', txt); h.classList.add('mq'); h.innerHTML = '<div aria-hidden="true"></div>'; const b = document.createElement('b'); b.textContent = txt; h.firstChild.append(b); rows.push(h.firstChild); });
      rows.forEach((t, n) => {
        const own = [...t.children], gap = parseFloat(getComputedStyle(t).columnGap) || 0, w = t.scrollWidth + gap; if (!w) return;
        const copies = Math.min(12, Math.ceil(innerWidth / w) + 1); for (let i = 0; i < copies; i++) own.forEach(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.classList.remove('ent'); $$('a', k).forEach(a => { a.tabIndex = -1; }); t.append(k); });
        let x = 0, seen = false, on = false, last = 0, y0 = scrollY, push = 0, hold = false;
        const tick = now => { if (!seen) { on = false; return; } const dt = Math.min(50, now - (last || now)); last = now; push += (Math.min(6, Math.abs(scrollY - y0) / 12) - push) * .12; y0 = scrollY; if (!hold) x = (x + dt * .06 * (1 + push)) % w; t.style.transform = `translate3d(${-x.toFixed(1)}px,0,0)`; requestAnimationFrame(tick); };
        new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && !on) { on = true; last = 0; requestAnimationFrame(tick); } }).observe(t.parentNode);
        t.addEventListener('mouseenter', () => { hold = true; }); t.addEventListener('mouseleave', () => { hold = false; });
      });
    }
  });
  if (jobs.length) {
    const near = new Set(); let q = false;
    const run = () => { q = false; jobs.forEach(j => { if (near.has(j.el)) j.fn(j.el.getBoundingClientRect()); }); };
    const ask = () => { if (!q) { q = true; requestAnimationFrame(run); } };
    const o = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? near.add(e.target) : near.delete(e.target)); ask(); }, { rootMargin: '30% 0px' });
    jobs.forEach(j => { j.fn(j.el.getBoundingClientRect()); o.observe(j.el); });
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  }
})();
