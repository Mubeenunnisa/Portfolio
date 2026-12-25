/* =========================================================
   Mubeenunnisa J — Portfolio interactions
   ========================================================= */
(() => {
  'use strict';
  window.__mjBooted = true;

  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;
  const $ = (s, c = doc) => c.querySelector(s);
  const $$ = (s, c = doc) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const desktop = matchMedia('(min-width: 900px)');

  let vw = innerWidth;
  let vh = innerHeight;
  let menuOpen = false;
  let lenis = null;
  let mx = -9999; // pointer position, shared by cursor + hero field
  let my = -9999;

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ---------------------------------------------------------
     Text splitting
     --------------------------------------------------------- */
  const mk = (cls, text) => {
    const s = doc.createElement('span');
    if (cls) s.className = cls;
    if (text !== undefined) s.textContent = text;
    return s;
  };

  function splitText(el, mode) {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === Node.TEXT_NODE) {
          const frag = doc.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(' ')); return; }
            if (mode === 'chars') {
              const w = mk('sw');
              Array.from(part).forEach((ch) => {
                const m = mk('sm');
                const c = mk('sc', ch);
                c.style.setProperty('--i', i++);
                m.appendChild(c);
                w.appendChild(m);
              });
              frag.appendChild(w);
            } else {
              const m = mk('sm');
              const c = mk('sc', part);
              c.style.setProperty('--i', i++);
              m.appendChild(c);
              frag.appendChild(m);
            }
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === Node.ELEMENT_NODE && n.tagName !== 'BR') {
          walk(n);
        }
      });
    };
    walk(el);
  }

  $$('[data-split]').forEach((el) => {
    const mode = el.dataset.split || 'words';
    if (mode === 'chars') el.setAttribute('aria-label', el.textContent.trim());
    splitText(el, mode);
    if (mode === 'chars') $$('.sw', el).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  });

  // Roll-over labels: duplicate text so it can slide up on hover
  $$('.roll').forEach((el) => {
    const t = el.textContent.trim();
    el.textContent = '';
    const a = mk('', t);
    const b = mk('', t);
    b.setAttribute('aria-hidden', 'true');
    el.append(a, b);
  });

  // Duplicate belt items for a seamless loop
  $$('.belt__track').forEach((track) => {
    Array.from(track.children).forEach((li) => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      track.appendChild(c);
    });
  });

  // Blinking cell grid on the DRAIN OUT highlight card in the photo reel
  $$('.reel__grid').forEach((g) => {
    for (let i = 0; i < 24; i++) {
      const c = doc.createElement('i');
      c.style.setProperty('--d', (((i * 7) % 11) * 0.33).toFixed(2));
      if (i % 9 === 4) c.className = 'p';
      g.appendChild(c);
    }
  });

  /* ---------------------------------------------------------
     Smooth scrolling (Lenis, loaded from CDN; native fallback)
     --------------------------------------------------------- */
  function initLenis() {
    if (lenis || reduce || typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 1 });
    if (root.classList.contains('is-loading') || menuOpen) lenis.stop();
  }
  if (!reduce) {
    const s = doc.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.3.4/dist/lenis.min.js';
    s.async = true;
    s.onload = initLenis;
    s.onerror = () => root.classList.add('native-smooth');
    doc.head.appendChild(s);
  }

  function scrollToTarget(target) {
    const y = target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY;
    if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }

  doc.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    e.preventDefault();
    if (href === '#') return; // placeholder links (LinkedIn / LeetCode until URLs are added)
    const target = href === '#top' ? 0 : $(href);
    if (target === null) return;
    if (menuOpen) setMenu(false);
    scrollToTarget(target);
    if (href === '#main') { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
  });

  /* ---------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------- */
  $$('[data-count]').forEach((el) => { el.textContent = '0'; });

  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const end = parseFloat(el.dataset.count);
    const plain = el.hasAttribute('data-plain');
    const fmt = (v) => (plain ? String(Math.round(v)) : Math.round(v).toLocaleString('en-US'));
    if (reduce) { el.textContent = fmt(end); return; }
    const start = performance.now();
    const dur = 2000;
    const step = (now) => {
      const t = clamp((now - start) / dur);
      const e = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      el.textContent = fmt(end * e);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const io = new IntersectionObserver((entries) => {
    let k = 0;
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      if (!el.hasAttribute('data-split')) {
        el.style.setProperty('--delay', `${k++ * 90}ms`);
        setTimeout(() => el.style.removeProperty('--delay'), 2200);
      }
      el.classList.add('in');
      $$('[data-count]', el).forEach(countUp);
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  $$('[data-reveal], [data-split]').forEach((el) => {
    if (!el.closest('.hero')) io.observe(el);
  });

  /* ---------------------------------------------------------
     Hero dot-terrain (canvas)
     --------------------------------------------------------- */
  const field = (() => {
    const c = $('.hero__field');
    if (!c || !c.getContext) return { start() {}, resize() {}, draw() {} };
    const ctx = c.getContext('2d');
    const FG = '255,255,255'; // white dots on the blue band
    const AC = '255,77,141'; // pink near the pointer
    let w = 0, h = 0, t = 0, running = false, visible = true;
    let fx = -9999, fy = -9999;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(0);
    }

    function render(dt) {
      t += dt * 0.012;
      const ty = my + window.scrollY; // pointer in page space (hero sits at the top)
      fx = fx < -9000 ? mx : lerp(fx, mx, 0.08);
      fy = fy < -9000 ? ty : lerp(fy, ty, 0.08);
      ctx.clearRect(0, 0, w, h);

      const small = w < 700;
      const rows = small ? 22 : 30;
      const gap = small ? 22 : 30;
      const horizon = h * 0.3;
      const depth = h - horizon;
      const R = small ? 120 : 170;
      const hot = [];

      for (let r = 0; r < rows; r++) {
        const z = r / (rows - 1);
        const s = 0.22 + z * z * 1.05;
        const baseY = horizon + Math.pow(z, 1.65) * depth * 1.02;
        const step = gap * s;
        const n = Math.ceil(w / 2 / step) + 1;
        const size = 0.7 + s * 1.5;
        ctx.fillStyle = `rgba(${FG},${(0.06 + z * 0.42).toFixed(3)})`;
        for (let k = -n; k <= n; k++) {
          const wx = k * gap;
          const x = w / 2 + k * step;
          const wave = Math.sin(wx * 0.011 + t * 1.1 + r * 0.42) * 0.6 + Math.sin(wx * 0.004 - t * 0.7 + r * 0.21) * 0.9;
          let y = baseY - wave * 17 * s;
          const dx = x - fx;
          const dy = y - fy;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            const f = 1 - Math.sqrt(d2) / R;
            y -= f * f * 40 * s;
            if (f > 0.3) { hot.push(x, y, size * (1 + f * 1.2), f); continue; }
          }
          ctx.fillRect(x - size / 2, y - size / 2, size, size);
        }
      }
      for (let i = 0; i < hot.length; i += 4) {
        const s = hot[i + 2];
        ctx.fillStyle = `rgba(${AC},${(0.3 + hot[i + 3] * 0.7).toFixed(3)})`;
        ctx.fillRect(hot[i] - s / 2, hot[i + 1] - s / 2, s, s);
      }
    }

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(c);

    return {
      resize,
      start() { running = !reduce; },
      draw(dt) { if (running && visible && !doc.hidden) render(dt); },
    };
  })();

  /* ---------------------------------------------------------
     Entrance (no loading screen): wait a moment for the fonts,
     fade the page in, then run the hero intro
     --------------------------------------------------------- */
  function fontsReady() {
    if (!doc.fonts || !doc.fonts.load) return Promise.resolve();
    return Promise.all([
      doc.fonts.load('600 1em "Clash Display"'),
      doc.fonts.load('500 1em "Clash Display"'),
      doc.fonts.load('400 1em Satoshi'),
    ]).catch(() => {});
  }

  let entered = false;
  function enterPage() {
    if (entered) return;
    entered = true;
    window.__mjEntered = true;
    layout();
    root.classList.remove('is-loading');
    root.classList.add('is-loaded', 'is-entering');
    if (lenis) lenis.start();
    heroIntro();
    setTimeout(() => root.classList.remove('is-entering'), 1200);
  }

  function heroIntro() {
    body.classList.add('is-ready');
    // Letters rise while the two halves of the name glide together (see frame())
    $$('.hero__half').forEach((h) => h.classList.add('in'));
    nameGapTarget = 0;
    const name = $('.hero__name');
    if (name) setTimeout(() => name.classList.add('is-settled'), 2600); // enables the pink letter hover
    const r = $('.reel');
    if (r) {
      r.classList.add('in');
      setTimeout(() => r.classList.add('is-live'), 2600);
    }
    $$('.hero__fade').forEach((el, k) => {
      el.style.setProperty('--delay', `${700 + k * 110}ms`);
      el.classList.add('in');
    });
    field.start();
  }

  /* ---------------------------------------------------------
     Scroll-driven scene
     --------------------------------------------------------- */
  const nav = $('.nav');
  const progressBar = $('.progress i');
  const toned = $$('[data-tone]');
  const navLinks = $$('.nav__links a');
  const navTargets = navLinks.map((a) => $(a.getAttribute('href')));
  const heroEl = $('.hero');
  const heroName = $('.hero__name');
  const heroHalves = $$('.hero__half');
  const heroFoot = $$('.hero__foot');
  const reel = $('.reel');
  const reelTrack = $('.reel__track');
  const parallax = $$('[data-parallax]').map((el) => ({ el, speed: parseFloat(el.dataset.parallax) || 0.08 }));
  const work = $('.work');
  const track = $('.work__track');
  const workBar = $('.work__progress i');
  const workProgress = $('.work__progress');
  let workFade = '';
  const workIndex = $('.js-work-index');
  const cards = $$('.pcard');
  const xpList = $('.xp__list');
  const xpFill = $('.xp__rail i');
  const xpItems = $$('.xp__item');

  let pinned = false;
  let workDist = 0;
  let lastY = window.scrollY;
  let vel = 0;
  let theme = body.dataset.theme;
  let lastIdx = '';
  let lastT = performance.now();

  // Hero: split line, nav colour, name halves
  let heroSplit = 0;
  let navH = 0;
  let navBlue = null;
  let nameGap = 1; // 1 = halves apart (before the intro), 0 = joined
  let nameGapTarget = 1;

  // Photo reel
  let reelSetW = 0;
  let reelX = 0;
  let reelV = 0;
  let reelDrag = false;
  let reelLastX = 0;
  let reelDragV = 0;

  // Size the name to the full content width (one line, or two stacked lines on phones)
  function fitName() {
    if (!heroName) return;
    const p = heroName.parentElement;
    const cs = getComputedStyle(p);
    const avail = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    heroName.style.fontSize = '100px';
    const stacked = getComputedStyle(heroName).flexDirection === 'column';
    const w = stacked ? Math.max(...heroHalves.map((h) => h.offsetWidth)) : heroName.offsetWidth;
    if (w) heroName.style.fontSize = `${((100 * avail) / w * 0.995).toFixed(2)}px`;
  }

  // Clone the reel's items until two full sets cover the screen, then cache positions
  function layoutReel() {
    if (!reelTrack) return;
    $$('[data-clone]', reelTrack).forEach((n) => n.remove());
    const originals = Array.from(reelTrack.children);
    const gap = parseFloat(getComputedStyle(reelTrack).columnGap) || 0;
    reelSetW = reelTrack.scrollWidth + gap;
    if (reelSetW <= gap) { reelSetW = 0; return; }
    const copies = Math.ceil(vw / reelSetW) + 1;
    for (let c = 0; c < copies; c++) {
      originals.forEach((n) => {
        const cl = n.cloneNode(true);
        cl.setAttribute('data-clone', '');
        cl.setAttribute('aria-hidden', 'true');
        reelTrack.appendChild(cl);
      });
    }
    // Exact width of one set (fractional pixels), so the loop wraps without a visible jump
    const firstClone = reelTrack.children[originals.length];
    if (firstClone) reelSetW = firstClone.getBoundingClientRect().left - originals[0].getBoundingClientRect().left;
    if (!reelX) reelX = Math.min(vw * 0.03, 48) - reelSetW; // first photo starts at the page margin
  }

  // The blue band ends halfway down the reel
  function layoutHero() {
    navH = nav.offsetHeight;
    if (!heroEl || !reel) return;
    heroSplit = Math.round(reel.offsetTop + reel.offsetHeight * 0.52);
    heroEl.style.setProperty('--split', `${heroSplit}px`);
  }

  function layout() {
    vw = innerWidth;
    vh = innerHeight;
    fitName();
    layoutReel();
    layoutHero();

    pinned = desktop.matches && !reduce;
    work.classList.toggle('is-pinned', pinned);
    if (pinned) {
      track.style.transform = '';
      // Same picture height on every project card: each card's text area gets the height of the tallest one
      track.style.removeProperty('--pcard-body');
      track.style.setProperty('--pcard-body', `${Math.max(...cards.map((c) => $('.pcard__body', c).offsetHeight))}px`);
      workDist = Math.max(0, track.scrollWidth - vw);
      work.style.height = `${workDist + vh}px`;
    } else {
      work.style.height = '';
      track.style.transform = '';
      workDist = 0;
    }
    field.resize();
  }

  // Custom cursor: a pink pointer with a "Mubee" name tag that swings a little as it moves
  const cursor = fine && !reduce ? $('.cursor') : null;
  const cursorTag = cursor && $('.cursor__tag', cursor);
  let tilt = 0;     // current swing of the name tag, in degrees
  let tiltV = 0;    // its speed
  let tiltGoal = 0; // where the mouse movement is pushing it
  let tiltShown = 0;
  let cursorAim = null; // set below: updates the tag for whatever is under the pointer
  let hitY = -1;        // scroll position at the last hover check
  let hitUntil = 0;     // keep re-checking until shortly after the page stops moving
  let lastHit = null;

  function frame(now) {
    const dt = Math.min(64, now - lastT) / 16.667;
    lastT = now;

    if (cursorAim && mx > -9000) {
      // Cards slide under a still mouse while the page scrolls (and the project track moves sideways),
      // and browsers only report that once the mouse moves. Re-check while things move, so the tag updates at once.
      const sy = window.scrollY;
      if (sy !== hitY) { hitY = sy; hitUntil = now + 700; }
      if (now < hitUntil) {
        const el = doc.elementFromPoint(mx, my);
        if (el && el !== lastHit) { lastHit = el; cursorAim(el); }
      }
    }
    if (lenis) lenis.raf(now);

    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;
    vel = lerp(vel, dy, 0.18);

    /* ---- reads ---- */
    const max = root.scrollHeight - vh;
    let tone = theme;
    for (const s of toned) {
      const r = s.getBoundingClientRect();
      if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) { tone = s.dataset.tone; break; }
    }
    let active = -1;
    navTargets.forEach((t, k) => {
      if (!t) return;
      const r = t.getBoundingClientRect();
      if (r.top <= vh * 0.45 && r.bottom > vh * 0.45) active = k;
    });
    const parRects = parallax.map((p) => p.el.parentElement.getBoundingClientRect());
    const workTop = pinned ? work.getBoundingClientRect().top : 0;
    const xpRect = xpList ? xpList.getBoundingClientRect() : null;
    const xpTops = xpItems.map((it) => it.getBoundingClientRect().top);
    const footRect = heroFoot.length && y < vh * 1.3 ? heroFoot[0].getBoundingClientRect() : null;

    /* ---- writes ---- */
    progressBar.style.transform = `scaleX(${clamp(y / Math.max(1, max)).toFixed(4)})`;

    if (!menuOpen) {
      if (dy > 2 && y > vh * 0.6) nav.classList.add('is-hidden');
      else if (dy < -2 || y < vh * 0.6) nav.classList.remove('is-hidden');
    }
    nav.classList.toggle('is-solid', y > 30);
    navLinks.forEach((a, k) => a.classList.toggle('is-active', k === active));
    if (tone !== theme) { theme = tone; body.dataset.theme = tone; }
    const onBlue = heroSplit > 0 && y < heroSplit - navH * 0.5;
    if (onBlue !== navBlue) { navBlue = onBlue; body.classList.toggle('nav-blue', onBlue); }

    if (y < vh * 1.3) {
      // Name halves: glide together when the page opens, split apart as you scroll
      nameGap = lerp(nameGap, nameGapTarget, 1 - Math.pow(1 - 0.05, dt));
      if (heroHalves.length === 2) {
        const sx = reduce ? 0 : y * 0.42 + nameGap * vw * 0.12;
        const sy = reduce ? '0' : (y * 0.16).toFixed(1);
        heroHalves[0].style.transform = `translate3d(${(-sx).toFixed(1)}px, ${sy}px, 0)`;
        heroHalves[1].style.transform = `translate3d(${sx.toFixed(1)}px, ${sy}px, 0)`;
      }
      // The name + degree row only fades as it slides up under the nav
      const o = footRect ? clamp((footRect.bottom - navH) / (footRect.height + vh * 0.15)) : 1;
      heroFoot.forEach((el) => {
        el.style.opacity = o.toFixed(3);
        el.style.transform = `translate3d(0, ${(-y * 0.02).toFixed(1)}px, 0)`;
      });
    }

    parallax.forEach((p, k) => {
      const r = parRects[k];
      if (r.bottom < -200 || r.top > vh + 200) return;
      const off = (r.top + r.height / 2 - vh / 2) * p.speed;
      p.el.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
    });

    if (pinned && workDist) {
      const p = clamp(-workTop / workDist);
      track.style.transform = `translate3d(${(-p * workDist).toFixed(1)}px, 0, 0)`;
      workBar.style.transform = `scaleX(${p.toFixed(4)})`;
      // When the gallery is done and scrolls away, fade its progress line so it doesn't double up with the next section's divider
      const fade = (1 - clamp((-workTop - workDist) / 60)).toFixed(2);
      if (fade !== workFade) { workFade = fade; workProgress.style.opacity = fade; }
      const idx = String(clamp(Math.floor(p * cards.length) + 1, 1, cards.length)).padStart(2, '0');
      if (idx !== lastIdx) { lastIdx = idx; workIndex.textContent = idx; }
    }

    if (xpRect) {
      xpFill.style.transform = `scaleY(${clamp((vh * 0.62 - xpRect.top) / xpRect.height).toFixed(4)})`;
      xpItems.forEach((it, k) => it.classList.toggle('is-on', xpTops[k] < vh * 0.62));
    }

    // Photo reel: steady drift left (it never pauses on hover), faster while scrolling, inertia after a drag
    if (reelTrack && reelSetW) {
      if (!reelDrag) {
        if (!reduce) reelX -= (0.7 + Math.min(Math.abs(vel) * 0.45, 20)) * dt;
        reelX += reelV * dt;
        reelV *= Math.pow(0.92, dt);
      }
      reelX = ((reelX % reelSetW) - reelSetW) % reelSetW;
      reelTrack.style.transform = `translate3d(${reelX.toFixed(2)}px, 0, 0)`;
    }

    if (cursorTag) {
      // A soft spring: the tag leans with the movement, then wobbles back when the mouse stops
      tiltGoal *= Math.pow(0.82, dt);
      tiltV += (tiltGoal - tilt) * 0.12 * dt;
      tiltV *= Math.pow(0.72, dt);
      tilt += tiltV * dt;
      if (Math.abs(tilt - tiltShown) > 0.04) {
        tiltShown = tilt;
        cursorTag.style.rotate = `${tilt.toFixed(2)}deg`;
      }
    }

    field.draw(dt);
    requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------
     Pointer: cursor, magnetic elements, card tilt
     --------------------------------------------------------- */
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const first = mx < -9000;
    const dx = first ? 0 : e.clientX - mx;
    const dy = first ? 0 : e.clientY - my;
    mx = e.clientX;
    my = e.clientY;
    if (cursor) {
      // The pointer never lags: its tip sits exactly on the mouse position
      cursor.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      tiltGoal = clamp(tiltGoal * 0.5 + (dx - dy * 0.45) * 0.7, -13, 13);
      if (!cursor.classList.contains('is-visible')) {
        cursor.classList.add('is-visible');
        root.classList.add('has-cursor'); // hide the system arrow only once ours is on screen
      }
    }
  }, { passive: true });

  if (cursor) {
    const text = $('.cursor__text', cursor);
    const NAME = text.textContent;
    const say = (words) => {
      if (text.textContent === words) return;
      text.textContent = words;
      text.classList.remove('is-swap');
      void text.offsetWidth; // restart the little roll-in
      text.classList.add('is-swap');
    };
    root.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));
    addEventListener('mousedown', () => cursor.classList.add('is-down'));
    addEventListener('mouseup', () => cursor.classList.remove('is-down'));
    cursorAim = (t) => {
      const field = t.closest('input, textarea, select, [contenteditable="true"]');
      const view = !field && t.closest('[data-cursor]');
      const hide = !field && !view && t.closest('[data-cursor-hide]');
      const link = !field && !view && !hide && t.closest('a, button, [role="button"], label');
      say(view ? view.dataset.cursor : NAME);
      cursor.classList.toggle('is-text', !!field);
      cursor.classList.toggle('is-view', !!view);
      cursor.classList.toggle('is-hide', !!hide);
      cursor.classList.toggle('is-link', !!link);
    };
    doc.addEventListener('mouseover', (e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t) return;
      lastHit = t;
      cursorAim(t);
    });
  } else {
    const c = $('.cursor');
    if (c) c.remove();
  }

  // Drag the photo reel (mouse or a sideways swipe; vertical swipes still scroll the page)
  if (reel) {
    reel.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      reelDrag = true;
      reelLastX = e.clientX;
      reelDragV = 0;
      reelV = 0;
      reel.classList.add('is-drag');
      try { reel.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
    });
    reel.addEventListener('pointermove', (e) => {
      if (!reelDrag) return;
      const dx = e.clientX - reelLastX;
      reelLastX = e.clientX;
      reelX += dx;
      reelDragV = lerp(reelDragV, dx, 0.35);
    });
    const endDrag = () => {
      if (!reelDrag) return;
      reelDrag = false;
      reelV = clamp(reelDragV, -40, 40);
      reel.classList.remove('is-drag');
    };
    reel.addEventListener('pointerup', endDrag);
    reel.addEventListener('pointercancel', endDrag);
    reel.addEventListener('lostpointercapture', endDrag);
  }

  if (fine && !reduce) {
    $$('[data-magnetic]').forEach((el) => {
      const strength = parseFloat(el.dataset.magnetic) || 0.3;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate3d(${(x * strength).toFixed(1)}px, ${(y * strength).toFixed(1)}px, 0)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });

    $$('a.pcard__link').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(1400px) rotateY(${(x * 5).toFixed(2)}deg) rotateX(${(-y * 5).toFixed(2)}deg)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------------------------------------------------------
     Small widgets
     --------------------------------------------------------- */
  // Rotating role
  const rot = $('.rotator');
  if (rot && !reduce) {
    const items = Array.from(rot.children);
    let k = 0;
    setInterval(() => {
      const cur = items[k];
      k = (k + 1) % items.length;
      const nx = items[k];
      cur.classList.remove('is-active');
      cur.classList.add('is-out');
      nx.style.transition = 'none';
      nx.classList.remove('is-out');
      void nx.offsetWidth;
      nx.style.transition = '';
      nx.classList.add('is-active');
    }, 2600);
  }

  // Chennai clock + year
  const clockEls = $$('.js-clock');
  const clockFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
  const tickClock = () => { const s = clockFmt.format(new Date()); clockEls.forEach((el) => { el.textContent = s; }); };
  tickClock();
  setInterval(tickClock, 10000);
  $$('.js-year').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // Degree progress (Aug 2024 → May 2028)
  const degree = $('[data-degree]');
  if (degree) {
    const start = new Date(2024, 7, 1);
    const end = new Date(2028, 4, 31);
    const now = new Date();
    const p = clamp((now - start) / (end - start));
    degree.style.setProperty('--pct', `${(p * 100).toFixed(1)}%`);
    $('.degree__bar i', degree).style.width = `${(p * 100).toFixed(1)}%`;
    $('.js-degree-pct', degree).textContent = `${Math.round(p * 100)}%`;
    const yr = clamp(Math.floor((now - start) / (365.25 * 864e5)) + 1, 1, 4);
    $('.js-degree-year', degree).textContent = p >= 1 ? 'Completed' : `Year ${yr} of 4`;
  }

  // Copy email
  $$('[data-copy]').forEach((btn) => {
    const label = $('.copy__label', btn);
    const original = label.textContent;
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
        const ta = doc.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0';
        body.appendChild(ta);
        ta.select();
        try { ok = doc.execCommand('copy'); } catch (err) { ok = false; }
        ta.remove();
      }
      label.textContent = ok ? 'Copied!' : 'Press Ctrl+C';
      btn.classList.toggle('is-copied', ok);
      setTimeout(() => { label.textContent = original; btn.classList.remove('is-copied'); }, 1800);
    });
  });

  // Mobile menu
  const menu = $('.menu');
  const burger = $('.nav__burger');
  function setMenu(open) {
    menuOpen = open;
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', String(!open));
    menu.inert = !open;
    nav.classList.remove('is-hidden');
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }
  menu.inert = true;
  burger.addEventListener('click', () => setMenu(!menuOpen));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) setMenu(false); });

  // Flood-grid cells for the DRAIN OUT visual
  const cells = $('.viz-flood .v-cells');
  if (cells) {
    const NS = 'http://www.w3.org/2000/svg';
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 21; c++) {
        const rect = doc.createElementNS(NS, 'rect');
        rect.setAttribute('x', 31 + c * 24);
        rect.setAttribute('y', 130 + r * 24);
        rect.setAttribute('width', 18);
        rect.setAttribute('height', 18);
        rect.setAttribute('rx', 3);
        const d = Math.hypot(c - 14, (r - 3) * 1.4);
        rect.style.setProperty('--d', (d * 0.09).toFixed(2));
        if (rnd() < 0.09) rect.classList.add('hot');
        cells.appendChild(rect);
      }
    }
  }

  // Only animate project visuals while they are on screen
  const vizIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-playing', e.isIntersecting));
  }, { threshold: 0.05 });
  cards.forEach((c) => vizIO.observe(c));

  /* ---------------------------------------------------------
     Boot
     --------------------------------------------------------- */
  let resizeT;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(layout, 150); });
  if (desktop.addEventListener) desktop.addEventListener('change', layout);
  if (doc.fonts) doc.fonts.ready.then(layout);
  addEventListener('load', layout);

  // About badge: tap / Enter flips it (hover flips it on desktop)
  if (!matchMedia('(hover: hover)').matches) document.querySelectorAll('.badge').forEach((b) => b.addEventListener('click', () => b.classList.toggle('is-flipped')));

  /* ---------- Skills: magnifying docks ---------- */
  const dockEls = $$('[data-dock]');
  if (dockEls.length) {
    const fine = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)');
    const AMP = 0.8;   // magnification under the cursor (1.8x)
    const WAVE = 0.42; // gentle idle wave
    const docks = dockEls.map((dock, di) => {
      const track = $('.dock__track', dock);
      const parts = $$('.dk, .dock__sep', track);
      const groups = $$('.dock__group', track).map((el) => ({ el, label: $('.dock__label', el), idx: [] }));
      parts.forEach((p, k) => {
        const g = groups.find((gr) => gr.el.contains(p));
        if (g) g.idx.push(k);
      });
      return {
        dock, track, parts, groups,
        shelf: $('.dock__shelf', track), tip: $('.dock__tip', track),
        tipName: $('.dock__tip b', track), tipInfo: $('.dock__tip small', track),
        s: parts.map(() => 1), sh: parts.map(() => 0), c: [], w: [],
        b: 40, width: 0, top: 0, left: 0, dockW: 0, tipW: 0,
        px: null, wave: null, hover: -1, dir: di % 2 ? -1 : 1,
      };
    });

    let dockRaf = 0;
    const kick = () => { if (!dockRaf) dockRaf = requestAnimationFrame(step); };
    const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const measure = () => {
      docks.forEach((d) => {
        d.c = d.parts.map((p) => p.offsetLeft + p.offsetWidth / 2);
        d.w = d.parts.map((p) => (p.classList.contains('dk') ? p.offsetWidth : 0));
        const first = d.parts.find((p) => p.classList.contains('dk'));
        d.b = first ? first.offsetWidth : 40;
        d.top = first ? first.offsetTop : 0;
        d.width = d.track.offsetWidth;
        d.left = d.track.offsetLeft;
        d.dockW = d.dock.clientWidth;
      });
      kick();
    };

    function step(now) {
      dockRaf = 0;
      let busy = false;
      const live = fine.matches && !reduce;
      docks.forEach((d) => {
        if (!d.c.length) return;
        // Where is the magnifier: the cursor, or the idle wave sweeping across?
        let x = null;
        let amp = AMP;
        if (live && d.px != null) x = d.px;
        else if (live && d.wave) {
          const t = (now - d.wave.t0) / d.wave.dur;
          if (t >= 1) d.wave = null;
          else {
            busy = true;
            if (t > 0) {
              const span = d.width + d.b * 8;
              const e = easeIO(t);
              x = d.wave.dir > 0 ? -d.b * 4 + span * e : d.width + d.b * 4 - span * e;
              amp = WAVE;
            }
          }
        }
        const sig = d.b * 1.35;
        const ext = [];
        let total = 0;
        for (let k = 0; k < d.parts.length; k++) {
          let target = 1;
          if (x != null && d.w[k]) {
            const dx = x - d.c[k];
            target = 1 + amp * Math.exp(-(dx * dx) / (2 * sig * sig));
          }
          const cur = d.s[k] + (target - d.s[k]) * (live ? 0.22 : 1);
          d.s[k] = Math.abs(target - cur) < 0.0008 ? target : cur;
          if (d.s[k] !== target) busy = true;
          ext[k] = d.w[k] * (d.s[k] - 1);
          total += ext[k];
        }
        // Grown icons push their neighbours apart, like a real dock
        let acc = 0;
        for (let k = 0; k < d.parts.length; k++) {
          const shift = acc + ext[k] / 2 - total / 2;
          acc += ext[k];
          d.sh[k] = shift;
          const p = d.parts[k];
          if (Math.abs(shift) < 0.02 && d.s[k] === 1) { if (p.style.transform) p.style.transform = ''; }
          else p.style.transform = `translate3d(${shift.toFixed(2)}px,0,0) scale(${d.s[k].toFixed(4)})`;
        }
        d.shelf.style.setProperty('--grow', total.toFixed(2) + 'px');
        d.groups.forEach((g) => {
          if (!g.label || !g.idx.length) return;
          const avg = g.idx.reduce((n, k) => n + d.sh[k], 0) / g.idx.length;
          g.label.style.transform = Math.abs(avg) < 0.02 ? '' : `translate3d(${avg.toFixed(2)}px,0,0)`;
        });
        if (d.hover >= 0) {
          // Keep the tooltip inside the band; its arrow still points at the icon
          const k = d.hover;
          const ix = d.c[k] + d.sh[k];
          const half = d.tipW / 2;
          const min = -d.left + half + 4;
          const max = Math.max(min, d.dockW - d.left - half - 4);
          const tx = Math.min(Math.max(ix, min), max);
          const ax = Math.max(-half + 14, Math.min(half - 14, ix - tx));
          d.tip.style.setProperty('--ax', ax.toFixed(1) + 'px');
          d.tip.style.transform = `translate3d(${tx.toFixed(1)}px, ${(d.top - d.b * (d.s[k] - 1) - 12).toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      });
      if (busy) kick();
    }

    const showTip = (d, k) => {
      const btn = d.parts[k];
      d.hover = k;
      d.tipName.textContent = btn.dataset.name;
      d.tipInfo.textContent = btn.dataset.info;
      d.tip.classList.toggle('is-pink', btn.closest('.dock__group').dataset.g === 'soft');
      d.tip.classList.add('is-on');
      d.tipW = d.tip.offsetWidth;
      d.groups.forEach((g) => g.el.classList.toggle('is-hot', g.el.contains(btn)));
      kick();
    };
    const hideTip = (d) => {
      d.hover = -1;
      d.tip.classList.remove('is-on');
      d.groups.forEach((g) => g.el.classList.remove('is-hot'));
    };

    docks.forEach((d) => {
      d.track.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || !fine.matches) return;
        d.px = e.clientX - d.track.getBoundingClientRect().left;
        d.wave = null;
        kick();
      });
      d.track.addEventListener('pointerleave', () => { d.px = null; hideTip(d); kick(); });
      d.parts.forEach((p, k) => {
        if (!p.classList.contains('dk')) return;
        const tile = p.firstElementChild;
        p.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && fine.matches) showTip(d, k); });
        p.addEventListener('focus', () => {
          if (!fine.matches) return;
          if (!d.track.matches(':hover')) d.px = d.c[k];
          d.wave = null;
          showTip(d, k);
        });
        p.addEventListener('blur', () => { if (!d.track.matches(':hover')) { d.px = null; hideTip(d); kick(); } });
        p.addEventListener('click', () => {
          if (reduce) return;
          tile.classList.remove('is-bounce');
          void tile.offsetWidth;
          tile.classList.add('is-bounce');
        });
        tile.addEventListener('animationend', () => tile.classList.remove('is-bounce'));
      });
    });

    // Idle wave: every few seconds a ripple runs along both docks (in opposite directions)
    const skillsSec = $('#skills');
    let skillsInView = false;
    let firstWave = true;
    const runWave = () => {
      if (reduce || !fine.matches || !skillsInView || doc.hidden) return;
      if (docks.some((d) => d.px != null || d.wave)) return;
      const t0 = performance.now();
      docks.forEach((d, i) => { d.wave = { t0: t0 + i * 320, dur: 1900, dir: d.dir }; });
      kick();
    };
    if (skillsSec && 'IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => {
        skillsInView = en.isIntersecting;
        if (skillsInView) { setTimeout(runWave, firstWave ? 2000 : 700); firstWave = false; }
      }, { threshold: 0.4 }).observe(skillsSec);
      setInterval(runWave, 7000);
    }

    let dockT;
    addEventListener('resize', () => { clearTimeout(dockT); dockT = setTimeout(measure, 160); });
    addEventListener('load', measure);
    if (doc.fonts) doc.fonts.ready.then(measure);
    const onFine = () => { docks.forEach((d) => { d.px = null; d.wave = null; hideTip(d); }); measure(); };
    if (fine.addEventListener) fine.addEventListener('change', onFine);
    measure();
  }

  /* ---------- Recognition: hanging medals (damped pendulums) ---------- */
  const medalList = $('[data-medals]');
  if (medalList) {
    const meds = $$('.medal-item', medalList).map((li) => ({
      li, btn: $('.medal', li), coin: $('.medal__coin', li), a: 0, v: 0, cx: 0, w: 1,
    }));
    const K = 38;    // stiffness: about one swing per second
    const DAMP = 2.1; // damping: a few swings, then rest
    const MAX = 13;  // degrees
    let mRaf = 0;
    let mLast = 0;
    let zoneBottom = 0;

    const tickMedals = (now) => {
      mRaf = 0;
      const dt = Math.min(0.033, Math.max(0.001, (now - mLast) / 1000));
      mLast = now;
      let moving = false;
      meds.forEach((m) => {
        m.v += (-K * m.a - DAMP * m.v) * dt;
        m.a += m.v * dt;
        if (m.a > MAX) { m.a = MAX; m.v *= -0.35; } else if (m.a < -MAX) { m.a = -MAX; m.v *= -0.35; }
        if (Math.abs(m.a) < 0.02 && Math.abs(m.v) < 0.06) { m.a = 0; m.v = 0; } else moving = true;
        m.btn.style.transform = m.a ? `rotate(${m.a.toFixed(3)}deg)` : '';
      });
      if (moving) mRaf = requestAnimationFrame(tickMedals);
    };
    const swing = () => {
      if (reduce || mRaf) return;
      mLast = performance.now();
      mRaf = requestAnimationFrame(tickMedals);
    };
    const measureMedals = () => {
      const r0 = medalList.getBoundingClientRect();
      meds.forEach((m) => {
        const r = m.li.getBoundingClientRect();
        m.cx = r.left - r0.left + r.width / 2;
        m.w = r.width;
      });
      const first = meds[0];
      zoneBottom = first ? first.btn.offsetTop + first.btn.offsetHeight + 8 : 0;
    };

    // Brushing the cursor through the medals pushes them like wind chimes
    let bx = null;
    let bt = 0;
    medalList.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduce) return;
      const r0 = medalList.getBoundingClientRect();
      const x = e.clientX - r0.left;
      const y = e.clientY - r0.top;
      const now = performance.now();
      if (bx != null && now - bt < 90 && y < zoneBottom) {
        const vx = (x - bx) / Math.max(6, now - bt); // px per ms
        meds.forEach((m) => {
          const d = Math.abs(x - m.cx);
          const reach = m.w * 0.45;
          if (d < reach) m.v -= Math.max(-2.2, Math.min(2.2, vx)) * 34 * (1 - d / reach);
        });
        swing();
      }
      bx = x;
      bt = now;
    });
    medalList.addEventListener('pointerleave', () => { bx = null; });

    // Click / tap: flip the coin (with a spin) and give it a little push
    meds.forEach((m, i) => {
      m.btn.addEventListener('click', () => {
        m.coin.classList.toggle('is-flipped');
        m.btn.setAttribute('aria-pressed', m.coin.classList.contains('is-flipped') ? 'true' : 'false');
        m.v += i % 2 ? 22 : -22;
        swing();
      });
      m.btn.setAttribute('aria-pressed', 'false');
    });

    // Swiping the strip on phones makes the medals sway behind the motion
    let lastScroll = medalList.scrollLeft;
    medalList.addEventListener('scroll', () => {
      const d = medalList.scrollLeft - lastScroll;
      lastScroll = medalList.scrollLeft;
      if (reduce || !d) return;
      const push = Math.max(-28, Math.min(28, d * 1.1));
      meds.forEach((m) => { m.v -= push; });
      swing();
    }, { passive: true });

    // Entrance + an occasional breeze while the section is on screen
    let medalsIn = false;
    const breeze = () => {
      if (reduce || !medalsIn || doc.hidden || medalList.matches(':hover')) return;
      meds.forEach((m, i) => setTimeout(() => { m.v -= 12; swing(); }, i * 120));
    };
    if ('IntersectionObserver' in window) {
      let first = true;
      new IntersectionObserver(([en]) => {
        medalsIn = en.isIntersecting;
        if (!medalsIn) return;
        if (first) {
          first = false;
          medalList.classList.add('in');
          measureMedals();
          if (!reduce) meds.forEach((m, i) => setTimeout(() => { m.v += i % 2 ? 30 : -30; swing(); }, 650 + i * 90));
        }
      }, { threshold: 0.25 }).observe(medalList);
      setInterval(breeze, 8000);
    } else {
      medalList.classList.add('in');
    }

    let medT;
    addEventListener('resize', () => { clearTimeout(medT); medT = setTimeout(measureMedals, 160); });
    addEventListener('load', measureMedals);
    if (doc.fonts) doc.fonts.ready.then(measureMedals);
    measureMedals();
  }
  /* ---------- Certifications: wallet of credential cards ---------- */
  const wallet = $('[data-wallet]');
  if (wallet) {
    const wcards = $$('.wcard', wallet);
    const CYCLE = 1200;
    let wActive = 0;
    let wLastUser = -Infinity;
    let walletIn = false;
    let wIntent = 0;
    let wTimer = 0;
    const openCard = (k, byUser) => {
      wActive = k;
      wcards.forEach((c, i) => {
        c.style.setProperty('--after', i > k ? '1' : '0');
        c.classList.toggle('is-active', i === k);
        c.setAttribute('aria-expanded', i === k ? 'true' : 'false');
        if (i !== k) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); }
      });
      if (byUser) { wLastUser = performance.now(); wallet.classList.remove('is-auto'); }
    };
    const scheduleW = () => { clearTimeout(wTimer); wTimer = setTimeout(autoW, CYCLE); };
    function autoW() {
      const idle = performance.now() - wLastUser > 8000 && !wallet.matches(':hover') && !wallet.querySelector(':focus-visible');
      if (!reduce && walletIn && !doc.hidden && idle) {
        openCard((wActive + 1) % wcards.length, false);
        wallet.classList.add('is-auto');
      } else {
        wallet.classList.remove('is-auto');
      }
      scheduleW();
    }

    wcards.forEach((c, i) => {
      // A click on the card that is already open shows its full certificate
      let wasOpen = false;
      const note = () => { wasOpen = wActive === i; };
      c.addEventListener('pointerdown', note);
      c.addEventListener('keydown', note);
      c.addEventListener('click', () => {
        const img = c.querySelector('.wcard__cert img');
        if (wasOpen && img) window.open(img.src, '_blank', 'noopener');
        else openCard(i, true);
        wasOpen = false;
      });
      c.addEventListener('focus', () => { if (wActive !== i) openCard(i, true); });
      c.addEventListener('mouseenter', () => {
        clearTimeout(wIntent);
        wIntent = setTimeout(() => { if (wActive !== i && c.matches(':hover')) openCard(i, true); }, 120);
      });
      // The open card tilts gently towards the cursor
      c.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || reduce || wActive !== i) return;
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        c.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg');
        c.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
      });
      c.addEventListener('pointerleave', () => { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); });
    });
    wallet.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { wLastUser = performance.now(); wallet.classList.remove('is-auto'); } });
    wallet.addEventListener('pointerleave', (e) => { clearTimeout(wIntent); if (e.pointerType === 'mouse') wLastUser = performance.now(); });

    openCard(0, false);
    if ('IntersectionObserver' in window) {
      let firstW = true;
      new IntersectionObserver(([en]) => {
        walletIn = en.isIntersecting;
        if (walletIn && firstW) {
          firstW = false;
          wallet.classList.add('in');
          if (!reduce) {
            setTimeout(() => {
              if (performance.now() - wLastUser > 8000 && !wallet.matches(':hover')) wallet.classList.add('is-auto');
              scheduleW();
            }, 1300);
          }
        }
      }, { threshold: 0.3 }).observe(wallet);
    } else {
      wallet.classList.add('in');
    }
  }

  /* ---------- Contact: a live chat that asks for name, mail ID and message ---------- */
  const chat = $('[data-chat]');
  if (chat) {
    const log = $('.chat__log', chat);
    const form = $('.chat__form', chat);
    const input = $('.chat__input', chat);
    const sendBtn = $('.chat__send', chat);
    const chip = $('.chat__chip', chat);
    const label = $('label[for="chat-input"]', chat);
    const stepDots = $$('.chat__steps li', chat);
    const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
    const first = (n) => n.split(/\s+/)[0];
    const STEPS = [
      { key: 'name', chip: '01 · Name', label: 'Your name', ph: 'Type your name…', auto: 'name', mode: 'text',
        ok: (v) => v.length >= 2, retry: 'Could you tell me your name?' },
      { key: 'email', chip: '02 · Mail ID', label: 'Your mail ID', ph: 'you@example.com', auto: 'email', mode: 'email',
        ok: emailOk, retry: "Hmm, that doesn't look like an email address. Could you check it?" },
      { key: 'message', chip: '03 · Message', label: 'Your message', ph: 'Write your message…  (Shift + Enter for a new line)', auto: 'off', mode: 'text',
        ok: (v) => v.length >= 10, retry: 'Could you write a little more? At least a sentence is perfect.' },
    ];
    let step = 0;
    let data = {};
    let busy = false;
    let started = false;

    const scrollDown = () => { log.scrollTop = log.scrollHeight; };
    const bubble = (text, who, extra) => {
      const m = doc.createElement('div');
      m.className = 'msg msg--' + who + (extra ? ' ' + extra : '');
      if (text != null) m.textContent = text;
      log.appendChild(m);
      scrollDown();
      return m;
    };
    const say = async (text, extra) => {
      chat.classList.add('is-typing');
      const t = bubble(null, 'her', 'msg--typing');
      t.innerHTML = '<i></i><i></i><i></i>';
      t.setAttribute('aria-hidden', 'true');
      await wait(Math.min(1400, 550 + (text ? text.length * 12 : 300)));
      t.remove();
      chat.classList.remove('is-typing');
      return bubble(text, 'her', extra);
    };
    const lock = (on) => { busy = on; input.disabled = on; sendBtn.disabled = on; chat.classList.toggle('is-waiting', !on && step <= 2); };
    const setStep = (k) => {
      step = k;
      stepDots.forEach((d, i) => d.classList.toggle('is-done', i < k));
      const s = STEPS[k];
      if (!s) { chip.textContent = 'Review'; input.placeholder = 'All set. Check your message above.'; return; }
      chip.textContent = s.chip;
      chip.classList.remove('is-swap'); void chip.offsetWidth; chip.classList.add('is-swap');
      label.textContent = s.label;
      input.placeholder = s.ph;
      input.setAttribute('autocomplete', s.auto);
      input.setAttribute('inputmode', s.mode);
    };
    const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 144) + 'px'; };
    input.addEventListener('input', () => { grow(); chat.classList.toggle('has-text', input.value.trim() !== ''); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
    });

    const start = async () => {
      log.textContent = '';
      data = {};
      lock(true);
      setStep(0);
      await say("Hi there! I'm Mubeenunnisa.");
      await say("Thanks for stopping by. What's your name?");
      lock(false);
    };

    const tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.2 4.2 8.8-9.4"/></svg>';
    const mailtoHref = () => 'mailto:' + chat.dataset.to +
      '?subject=' + encodeURIComponent('Hello from ' + data.name + ' (via your portfolio)') +
      '&body=' + encodeURIComponent(data.message + '\n\n— ' + data.name + ' (' + data.email + ')');
    const finish = () => {
      stepDots.forEach((d) => d.classList.add('is-done'));
      const again = bubble(null, 'her', 'msg--card');
      again.innerHTML = '<div class="msg__actions"><button class="msg__btn" type="button">Start a new message</button></div>';
      $('button', again).addEventListener('click', start);
      chip.textContent = 'Sent';
      input.placeholder = 'Message sent. Thank you!';
      scrollDown();
    };

    const sendIt = async (btns) => {
      btns.forEach((b) => { b.disabled = true; });
      const key = chat.dataset.key;

      if (!key) {
        // No email service connected yet: open the visitor's email app with everything filled in
        window.location.href = mailtoHref();
        const d = await say('Your email app has opened with everything filled in. Just press Send there, ' + first(data.name) + ", and I'll reply soon!", 'msg--done');
        d.insertAdjacentHTML('afterbegin', tick);
        finish();
        return;
      }

      // Send it straight to my inbox (Web3Forms). Reply-To is the visitor, so I can answer with one click.
      let sent = false;
      try {
        const ctrl = 'AbortController' in window ? new AbortController() : null;
        const timer = ctrl && setTimeout(() => ctrl.abort(), 15000);
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: key,
            subject: 'New message from your portfolio: ' + data.name,
            from_name: data.name + ' (via your portfolio)',
            replyto: data.email,
            name: data.name,
            email: data.email,
            message: data.message,
          }),
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (timer) clearTimeout(timer);
        const out = await res.json().catch(() => ({}));
        sent = res.ok && out.success !== false;
      } catch (err) {
        sent = false;
      }

      if (sent) {
        const d = await say('Sent! Thank you, ' + first(data.name) + ". I'll reply to " + data.email + ' soon.', 'msg--done');
        d.insertAdjacentHTML('afterbegin', tick);
        finish();
        return;
      }

      // It didn't go through: offer their own email app instead (a real link, so it always opens), or try again
      await say("Hmm, that didn't go through. You can send it from your email app instead, everything's filled in.", 'msg--err');
      const card = bubble(null, 'her', 'msg--card');
      card.innerHTML = '<div class="msg__actions"></div>';
      const mail = doc.createElement('a');
      mail.className = 'msg__btn';
      mail.href = mailtoHref();
      mail.textContent = 'Open my email app';
      $('.msg__actions', card).appendChild(mail);
      btns.forEach((b) => { b.disabled = false; });
      scrollDown();
    };

    const review = async () => {
      setStep(3);
      await say('Thank you, ' + first(data.name) + "! Here's your message:");
      const card = bubble(null, 'her', 'msg--card');
      const dl = doc.createElement('dl');
      [['Name', data.name], ['Mail ID', data.email], ['Message', data.message]].forEach(([k, v]) => {
        const dt = doc.createElement('dt'); dt.textContent = k;
        const dd = doc.createElement('dd'); dd.textContent = v;
        dl.append(dt, dd);
      });
      card.appendChild(dl);
      const acts = doc.createElement('div');
      acts.className = 'msg__actions';
      acts.innerHTML = '<button class="msg__btn msg__btn--go" type="button">Send it <span aria-hidden="true">↗</span></button><button class="msg__btn" type="button">Start over</button>';
      card.appendChild(acts);
      const [go, redo] = $$('button', acts);
      go.addEventListener('click', () => sendIt([go, redo]));
      redo.addEventListener('click', start);
      scrollDown();
      go.focus({ preventScroll: true });
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy || step > 2) return;
      const v = input.value.trim();
      if (!v) { input.focus(); return; }
      const s = STEPS[step];
      bubble(v, 'you');
      input.value = '';
      chat.classList.remove('has-text');
      grow();
      lock(true);
      if (!s.ok(v)) {
        await say(s.retry, 'msg--err');
        lock(false); input.focus();
        return;
      }
      data[s.key] = v;
      if (step === 0) {
        setStep(1);
        await say('Nice to meet you, ' + first(v) + "! What's your mail ID, so I can write back?");
      } else if (step === 1) {
        setStep(2);
        await say('Perfect. What would you like to tell me?');
      } else {
        await review();
        return;
      }
      lock(false);
      input.focus();
    });

    lock(true);
    if ('IntersectionObserver' in window) {
      const tio = new IntersectionObserver(([en]) => {
        if (en.isIntersecting && !started) { started = true; chat.classList.add('in'); tio.disconnect(); setTimeout(start, reduce ? 0 : 500); }
      }, { threshold: 0.3 });
      tio.observe(chat);
    } else {
      chat.classList.add('in'); start();
    }
  }

  /* ---------------------------------------------------------
     Certifications: the open card grows so the wallet ends
     exactly level with the Education card on the left
     --------------------------------------------------------- */
  (() => {
    const side = $('.certs-sec .xp__side');
    const wallet = $('.certs-sec .wallet');
    const edu = side && $('.edu__card', side);
    if (!side || !wallet || !edu || !('ResizeObserver' in window)) return;
    const wide = matchMedia('(min-width: 900px)');
    const fit = () => {
      edu.style.minHeight = '';
      if (!wide.matches) { wallet.style.removeProperty('--card-h'); return; }
      const strip = parseFloat(getComputedStyle(wallet).getPropertyValue('--strip')) || 58;
      const natural = side.offsetHeight;
      const cardH = Math.round(clamp(natural - strip * 5, 184, 360));
      if (wallet.style.getPropertyValue('--card-h') !== cardH + 'px') wallet.style.setProperty('--card-h', cardH + 'px');
      // On narrower laptops the wallet can't get any shorter: the Education card grows to meet it instead
      const extra = Math.round(strip * 5 + cardH - natural);
      if (extra > 0) edu.style.minHeight = (edu.offsetHeight + extra) + 'px';
    };
    // Resize in the next frame, outside the observer callback, so the browser never reports a resize loop
    let raf = 0;
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
    new ResizeObserver(schedule).observe(side);
    if (wide.addEventListener) wide.addEventListener('change', schedule);
    fit();
  })();

  layout();
  requestAnimationFrame(frame);
  // Show the page as soon as the fonts are in (0.9 s at most), so the name never jumps between fonts
  Promise.race([fontsReady(), new Promise((r) => setTimeout(r, 900))]).then(enterPage);
})();
