/* ==========================================================================
   sections.js (owner: sections) — classic deferred script, runs after core.js.
   Client marquee · services · how we'll work · about · FAQ · contact · footer.

   - Everything that moves lives inside Site.mm under the `motion` condition,
     so reduced motion keeps the static CSS layout (Site.lenis is null there).
   - Setup waits one tick after Site.ready so hero.js / work.js (above us on
     the page) create their ScrollTriggers first. Ours also use
     refreshPriority -1, so they are refreshed after theirs.
   - ScrollTrigger budget: scrubs and the marquee only (desktop 9, phone 5).
     One-off reveals use a single IntersectionObserver (see makeReveal), and
     loops pause off screen. No WebGL here (the design rules keep it to the
     hero and the work preview).
   - Not motion: footer wordmark fitting, FAQ (native exclusive <details>
     with a GSAP height animation added only when motion is allowed).
     "Back to top" is a plain #top link handled by core.js.
   ========================================================================== */
(function () {
  'use strict';

  if (!window.Site) return;

  var PRIO = -1;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  /* frame-rate independent lerp factor (f = per-frame factor at 60fps) */
  function damp(f, dt) { return 1 - Math.pow(1 - f, dt * 60); }

  var fitWordmark = function () {};

  Site.ready(function (S) {
    setTimeout(function () { init(S); }, 0);
  });

  function init(S) {
    setupWordmark();
    setupFaq(S);
    setupContactForm();

    var gsap = window.gsap;
    if (!gsap || !S.mm || !window.ScrollTrigger || !window.SplitText) return;

    S.mm.add({
      motion: S.MQ.motion,
      reduce: S.MQ.reduce,
      desktop: S.MQ.desktop,
      mobile: S.MQ.mobile,
      fine: S.MQ.finePointer,
      tall: '(min-height: 640px)'
    }, function (ctx) {
      var c = ctx.conditions;
      if (!c.motion) return; // static path: CSS already shows everything

      var R = makeReveal(gsap, ctx);
      var cleanups = [R.kill];
      [marquee, services, processSteps, about, faqReveal, contact, footer].forEach(function (fn) {
        try {
          var undo = fn(S, c, gsap, R);
          if (typeof undo === 'function') cleanups.push(undo);
        } catch (err) { console.error('[sections]', fn.name, err); }
      });
      // our triggers are created after hero/work's (script order): sort into page order, then measure
      window.ScrollTrigger.sort();
      window.ScrollTrigger.refresh();

      return function () {
        cleanups.forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } });
      };
    });
  }

  /* ------------------------------------------------------------------------
     One IntersectionObserver for every one-off reveal (no ScrollTriggers).
     Elements that come into view together are staggered as a batch.
     ------------------------------------------------------------------------ */
  function makeReveal(gsap, ctx) {
    var fns = new Map();
    var splits = [];
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var fn = fns.get(e.target);
        io.unobserve(e.target);
        fns.delete(e.target);
        if (fn) ctx.add(function () { fn(n++ * 0.09); });
      });
    }, { rootMargin: '0px 0px -12% 0px' });

    // Keyboard users: if focus lands inside a block that hasn't revealed yet, reveal it now.
    // (Reveals use opacity, never visibility, so hidden blocks stay focusable.)
    function onFocusIn(e) {
      fns.forEach(function (fn, el) {
        if (!el.contains(e.target)) return;
        io.unobserve(el);
        fns.delete(el);
        ctx.add(function () { fn(0); });
      });
    }
    document.addEventListener('focusin', onFocusIn);

    var R = {
      on: function (el, fn) {
        if (!el) return;
        fns.set(el, fn);
        io.observe(el);
      },
      /* rise + fade in once */
      fade: function (els, y) {
        els.forEach(function (el) {
          if (!el) return;
          // opacity, not autoAlpha: autoAlpha sets visibility:hidden, which removes the
          // block's buttons and links from the Tab order until it scrolls into view
          gsap.set(el, { opacity: 0, y: y == null ? 28 : y });
          R.on(el, function (delay) {
            gsap.to(el, { opacity: 1, y: 0, duration: 0.95, ease: 'site.out', delay: delay });
          });
        });
      },
      /* heading lines rise out of a mask once (re-splits on resize) */
      lines: function (el) {
        if (!el) return;
        var anim = null;
        var split = window.SplitText.create(el, {
          type: 'lines', mask: 'lines', autoSplit: true,
          onSplit: function (self) {
            anim = gsap.from(self.lines, { yPercent: 108, duration: 1.1, stagger: 0.08, ease: 'site.out', paused: true });
            return anim;
          }
        });
        splits.push(split);
        R.on(el, function (delay) { if (anim) anim.delay(delay).play(); });
      },
      kill: function () {
        document.removeEventListener('focusin', onFocusIn);
        io.disconnect();
        fns.clear();
        splits.forEach(function (s) { s.revert(); });
      }
    };
    return R;
  }

  /* ========================================================================
     1. Client marquee — speed and direction follow Lenis velocity (eased),
        pauses on hover / focus, and has a visible pause button (WCAG 2.2.2)
     ======================================================================== */
  function marquee(S, c, gsap, R) {
    var sec = $('.clients');
    if (!sec) return;
    var viewport = $('.clients__viewport', sec);
    var track = $('.clients__track', sec);
    var list = $('.clients__list', sec);
    var toggle = $('.clients__toggle', sec);
    var toggleText = $('.clients__toggle-text', sec);

    // one copy for a seamless loop; hidden from assistive tech, still clickable
    var clone = list.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.classList.add('is-clone');
    $$('button', clone).forEach(function (b) { b.setAttribute('tabindex', '-1'); });
    track.appendChild(clone);
    sec.classList.add('is-marquee');

    var setW = 0;
    function measure() { setW = clone.offsetLeft - list.offsetLeft; }
    measure();
    var ro = 'ResizeObserver' in window ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(list);

    var setX = gsap.quickSetter(track, 'x', 'px');
    var setSkew = gsap.quickSetter(track, 'skewX', 'deg');
    var BASE = c.mobile ? 42 : 72; // px per second at rest
    var st = { x: 0, speed: BASE, dir: 1, skew: 0, hover: false, focus: false, user: false, visible: false };

    // runs only while on screen; its velocity covers touch scrolling, where Lenis reports none
    var vt = window.ScrollTrigger.create({
      trigger: sec, start: 'top bottom', end: 'bottom top', refreshPriority: PRIO,
      onToggle: function (self) { st.visible = self.isActive; }
    });

    function tick(time, deltaMs) {
      if (!st.visible) return;
      var v = S.lenis ? S.lenis.velocity : 0;
      if (!v) v = vt.getVelocity() / 60; // px per second -> px per frame
      var dt = Math.min(deltaMs || 16, 64) / 1000;
      if (Math.abs(v) > 0.35) st.dir = v > 0 ? 1 : -1;
      var paused = st.hover || st.focus || st.user;
      var boost = Math.min(Math.abs(v), 70) * 0.13;
      var target = paused ? 0 : st.dir * BASE * (1 + boost);
      st.speed += (target - st.speed) * damp(paused ? 0.09 : 0.05, dt);
      st.x -= st.speed * dt;
      if (setW > 0) {
        while (st.x <= -setW) st.x += setW;
        while (st.x > 0) st.x -= setW;
      }
      var skewTarget = paused ? 0 : clamp(-v * 0.16, -6, 6);
      st.skew += (skewTarget - st.skew) * damp(0.08, dt);
      setX(st.x);
      setSkew(st.skew);
    }
    gsap.ticker.add(tick);

    function setUser(paused) {
      st.user = paused;
      toggle.classList.toggle('is-paused', paused);
      toggle.setAttribute('aria-label', paused ? 'Play the moving client names' : 'Pause the moving client names');
      toggleText.textContent = paused ? 'Play' : 'Pause';
    }
    function onToggle() { setUser(!st.user); }
    toggle.hidden = false;
    toggle.addEventListener('click', onToggle);

    function onEnter(e) { if (e.pointerType === 'mouse') st.hover = true; }
    function onLeave() { st.hover = false; }
    function onFocusIn(e) {
      var b = e.target.closest && e.target.closest('.clients__name');
      if (!b || b.closest('.is-clone')) return;
      st.focus = true;
      // keep the focused name in view
      var r = b.getBoundingClientRect();
      var vw = viewport.clientWidth;
      if (r.left < 24 || r.right > vw - 24) {
        var nx = clamp(st.x + (vw / 2 - (r.left + r.width / 2)), -setW + 1, 0);
        gsap.to(st, { x: nx, duration: 0.6, ease: 'site.out', overwrite: true });
      }
    }
    function onFocusOut(e) {
      var next = e.relatedTarget;
      if (!next || !next.closest || !next.closest('.clients__viewport')) st.focus = false;
    }
    viewport.addEventListener('pointerenter', onEnter);
    viewport.addEventListener('pointerleave', onLeave);
    sec.addEventListener('focusin', onFocusIn);
    sec.addEventListener('focusout', onFocusOut);

    R.fade([$('.clients__head', sec)], 18);

    return function () {
      gsap.ticker.remove(tick);
      if (ro) ro.disconnect();
      toggle.removeEventListener('click', onToggle);
      toggle.hidden = true;
      viewport.removeEventListener('pointerenter', onEnter);
      viewport.removeEventListener('pointerleave', onLeave);
      sec.removeEventListener('focusin', onFocusIn);
      sec.removeEventListener('focusout', onFocusOut);
      gsap.killTweensOf(st);
      clone.remove();
      sec.classList.remove('is-marquee');
      gsap.set(track, { clearProps: 'transform' });
    };
  }

  /* ========================================================================
     2. Services — desktop: sticky stacking cards (the card underneath scales
        to 0.94 and darkens as the next one arrives). Phones: plain cards.
     ======================================================================== */
  function services(S, c, gsap, R) {
    var sec = $('.services');
    if (!sec) return;
    var list = $('.services__list', sec);
    var cards = $$('.service', sec);
    if (!list || !cards.length) return;
    // Any of these may be missing (a card removed or renamed): everything below checks
    // before it touches a card or a part of one, so one card can't break the section (K3).
    var shop = $('.service--shopify', sec);
    var wp = $('.service--wp', sec);
    var woo = $('.service--woo', sec);
    var care = $('.service--care', sec);
    var offs = [];

    // add a tween only if its target exists (a changed visual skips its step, nothing throws)
    function ft(tl, target, from, to, pos) {
      if (!target || (Array.isArray(target) && !target.length)) return;
      tl.fromTo(target, from, to, pos);
    }

    R.lines($('#services-title'));
    R.fade([$('.services__lead', sec)], 20);

    // loops (chip float, care pulse) only run while their card is on screen, and stop
    // within ~5s (WCAG 2.2.2: no auto-motion longer than 5s without a pause control)
    var chips = shop ? $$('.chip-float', shop) : [];
    var floatTl = chips.length ? gsap.to(chips, { y: -8, duration: 2, ease: 'sine.inOut', repeat: 1, yoyo: true, stagger: 0.5, paused: true }) : null;
    var loopCards = [shop, care].filter(Boolean);
    if (loopCards.length) {
      var vis = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          e.target.classList.toggle('is-visible', e.isIntersecting);
          if (e.target === shop && floatTl) { if (e.isIntersecting) floatTl.play(); else floatTl.pause(); }
        });
      });
      loopCards.forEach(function (cd) { vis.observe(cd); });
      offs.push(function () {
        vis.disconnect();
        loopCards.forEach(function (cd) { cd.classList.remove('is-visible'); });
      });
    }

    // the Shopify screenshots settle in the first time they are seen (opacity only;
    // the visual is aria-hidden and holds no links, the case buttons sit outside it)
    var shopVis = shop ? $('.service__visual', shop) : null;
    if (shopVis) {
      var shopIn = gsap.timeline({ paused: true, defaults: { ease: 'site.out' } });
      var shotA = $('.shot--shop-a', shop);
      var phone = $('.shot--phone', shop);
      if (shotA) shopIn.from(shotA, { yPercent: 10, rotation: -2, opacity: 0, duration: 1.1 }, 0);
      if (phone) shopIn.from(phone, { yPercent: 22, opacity: 0, duration: 1 }, 0.25);
      if (chips.length) shopIn.from(chips, { xPercent: 30, opacity: 0, duration: 0.7, stagger: 0.12 }, 0.6);
      // a paused timeline doesn't render its from() start values until it plays:
      // render them now so the shots don't flash visible, then jump to 0 when revealed
      shopIn.progress(1).progress(0);
      R.on(shopVis, function () { shopIn.play(); });
    }

    var stack = c.desktop && c.tall;
    if (stack) {
      sec.classList.add('is-stack');
      // every card's content has to fit the fixed card height, otherwise use the plain list
      if (cards.some(function (cd) { return cd.scrollHeight > cd.clientHeight + 2; })) {
        sec.classList.remove('is-stack');
        stack = false;
      }
    }

    if (!stack) {
      cards.forEach(function (cd) { R.fade([$('.service__text', cd), $('.service__media', cd)], 40); });
      return function () { offs.forEach(function (fn) { fn(); }); };
    }

    // geometry: natural (un-stuck) top of each card inside the list, and its sticky top
    var tops = [], sticks = [];
    function geom() {
      var gap = parseFloat(getComputedStyle(list).rowGap) || 0;
      var acc = 0;
      tops = []; sticks = [];
      cards.forEach(function (cd) {
        tops.push(acc);
        acc += cd.offsetHeight + gap;
        sticks.push(parseFloat(getComputedStyle(cd).top) || 0);
      });
    }
    geom();

    // per-card entrance, played by the same scrub that pushes the previous card back
    function arrival(card, tl) {
      if (card === wp) {
        ft(tl, $('.shot--wp-a', wp), { yPercent: 18 }, { yPercent: 0 }, 0);
        ft(tl, $('.shot--wp-b', wp), { yPercent: 60 }, { yPercent: 0 }, 0);
        ft(tl, $('.shot--wp-c', wp), { yPercent: 95 }, { yPercent: 0 }, 0);
        ft(tl, $('.chip-float--wp', wp), { xPercent: -40, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1 }, 0.3);
      } else if (card === woo) {
        ft(tl, $('.shot--woo-a img', woo), { objectPosition: '50% 0%' }, { objectPosition: '50% 70%' }, 0);
        ft(tl, $('.shot--woo-b', woo), { yPercent: 45, xPercent: 8 }, { yPercent: 0, xPercent: 0 }, 0);
        ft(tl, $('.shot--woo-b img', woo), { objectPosition: '50% 20%' }, { objectPosition: '50% 64%' }, 0.2);
      } else if (card === care) {
        var ticks = $$('.tick path', care);
        var rows = $$('.carelog__list li', care);
        ticks.forEach(function (p) {
          var len = p.getTotalLength ? p.getTotalLength() : 20;
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
        });
        rows.forEach(function (li, i) {
          tl.fromTo(li, { autoAlpha: 0.25, x: 16 }, { autoAlpha: 1, x: 0, duration: 0.3 }, 0.25 + i * 0.13);
          if (ticks[i]) tl.to(ticks[i], { strokeDashoffset: 0, duration: 0.25 }, 0.33 + i * 0.13);
        });
      }
    }

    cards.forEach(function (card, i) {
      if (i === 0) return;
      var prev = cards[i - 1];
      var tl = gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: list,
          start: function () { return 'top+=' + Math.round(tops[i]) + ' bottom'; },
          end: function () { return 'top+=' + Math.round(tops[i]) + ' ' + Math.round(sticks[i]) + 'px'; },
          scrub: true,
          invalidateOnRefresh: true,
          refreshPriority: PRIO,
          onRefreshInit: geom
        }
      });
      tl.to(prev, { scale: 0.94, '--shade': 0.45 }, 0);
      arrival(card, tl);
    });

    // keyboard: a focused element inside a card that is covered gets its card scrolled into place
    function onFocusIn(e) {
      var cd = e.target.closest && e.target.closest('.service');
      if (!cd) return;
      var i = cards.indexOf(cd);
      // after the browser's own scroll-into-view has run
      setTimeout(function () {
        var listTop = list.getBoundingClientRect().top + window.scrollY;
        var y = listTop + tops[i] - sticks[i];
        if (Math.abs(window.scrollY - y) > 4) {
          if (S.lenis) S.lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
        }
      }, 0);
    }
    sec.addEventListener('focusin', onFocusIn);

    return function () {
      offs.forEach(function (fn) { fn(); });
      sec.removeEventListener('focusin', onFocusIn);
      sec.classList.remove('is-stack');
    };
  }

  /* ========================================================================
     3. How we'll work — one scrubbed line draws down through the steps; each
        step lights up as the line reaches its dot; the big number rolls.
        One ScrollTrigger for the whole section.
     ======================================================================== */
  function processSteps(S, c, gsap, R) {
    var sec = $('.process');
    if (!sec) return;
    var steps = $$('.step', sec);
    var nums = steps.map(function (s) { return $('.step__num', s); });
    var digits = $('.process__digits', sec);
    sec.classList.add('is-live');

    R.lines($('#process-title'));
    R.fade([$('.process__intro', sec)], 20);
    steps.forEach(function (s) { R.fade($$('.step__title, .step__desc', s), 26); });

    var shown = 0;
    function setDigit(i) {
      if (i === shown) return;
      shown = i;
      gsap.to(digits, { yPercent: -25 * i, duration: 0.85, ease: 'site.inOut', overwrite: true });
    }
    function update() {
      var probe = window.innerHeight * 0.58;
      var centres = nums.map(function (n) { var r = n.getBoundingClientRect(); return r.top + r.height / 2; });
      var cur = -1;
      steps.forEach(function (s, i) {
        var reached = centres[i] <= probe;
        s.classList.toggle('is-reached', reached);
        if (reached) cur = i;
        if (i < steps.length - 1) {
          var f = clamp((probe - centres[i]) / (centres[i + 1] - centres[i]), 0, 1);
          s.style.setProperty('--fill', f.toFixed(4));
        }
      });
      steps.forEach(function (s, i) { s.classList.toggle('is-current', i === cur); });
      setDigit(Math.max(cur, 0));
    }
    window.ScrollTrigger.create({
      trigger: sec, start: 'top bottom', end: 'bottom top', refreshPriority: PRIO,
      onUpdate: update, onRefresh: update
    });
    update();

    return function () {
      sec.classList.remove('is-live');
      steps.forEach(function (s) { s.classList.remove('is-reached', 'is-current'); s.style.removeProperty('--fill'); });
      gsap.set(digits, { clearProps: 'transform' });
    };
  }

  /* ========================================================================
     4. About — the statement's words brighten as you scroll, photo frame
        opens once, parallax inside the frame
     ======================================================================== */
  function about(S, c, gsap, R) {
    var sec = $('.about');
    if (!sec) return;
    R.lines($('#about-title'));

    var statement = $('.about__statement', sec);
    // aria 'none': the words stay real text in their spans. 'auto' would put aria-label on a <p>,
    // which screen readers may not announce, and hide the words.
    var split = window.SplitText.create(statement, { type: 'words', wordsClass: 'about__word', aria: 'none' });
    gsap.fromTo(split.words, { opacity: 0.15 }, {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: {
        trigger: statement,
        start: c.mobile ? 'top 88%' : 'top 82%',
        end: c.mobile ? 'bottom 62%' : 'bottom 50%',
        scrub: true, refreshPriority: PRIO
      }
    });

    var slot = $('.photo-slot', sec);
    gsap.set(slot, { clipPath: 'inset(14% 12% 14% 12% round 22px)' });
    R.on(slot, function () {
      gsap.to(slot, { clipPath: 'inset(0% 0% 0% 0% round 22px)', duration: 1.5, ease: 'site.out' });
    });
    gsap.fromTo($('.photo-slot__media', sec), { yPercent: -7, scale: 1.08 }, {
      yPercent: 7, scale: 1, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true, refreshPriority: PRIO }
    });

    R.fade($$('.about__bit', sec), 22);
    R.fade([$('.about__tools', sec)], 16);

    return function () { split.revert(); };
  }

  function faqReveal(S, c, gsap, R) {
    R.lines($('#faq-title'));
    R.fade([$('.faq__intro')], 20);
    R.fade($$('.faq__item'), 24);
  }

  /* ========================================================================
     6. Contact — the night panel opens up to full bleed, the headline rises,
        one magnetic CTA on fine pointers
     ======================================================================== */
  function contact(S, c, gsap, R) {
    var sec = $('.contact');
    if (!sec) return;
    var panel = $('.contact__panel', sec);
    var r = parseFloat(getComputedStyle(panel).borderBottomLeftRadius) || 48;
    gsap.fromTo(panel,
      { clipPath: 'inset(8% 4% 0% 4% round ' + r + 'px ' + r + 'px ' + r + 'px ' + r + 'px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 0px 0px ' + r + 'px ' + r + 'px)', ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 12%', scrub: true, refreshPriority: PRIO } });

    R.lines($('.contact__title', sec));
    R.fade([$('.contact__lead', sec), $('.contact__ctas', sec), $('.contact__details', sec)], 36);

    var off = null;
    var m = $('.contact__magnet', sec);
    if (c.fine && c.desktop && m) {
      var btn = $('.contact__cta', m);
      var inner = $('.contact__cta-in', m);
      var q = { duration: 0.9, ease: 'elastic.out(1, 0.45)' };
      var bx = gsap.quickTo(btn, 'x', q), by = gsap.quickTo(btn, 'y', q);
      var ix = gsap.quickTo(inner, 'x', q), iy = gsap.quickTo(inner, 'y', q);
      var move = function (e) {
        var b = m.getBoundingClientRect();
        var dx = e.clientX - (b.left + b.width / 2);
        var dy = e.clientY - (b.top + b.height / 2);
        bx(dx * 0.32); by(dy * 0.32); ix(dx * 0.14); iy(dy * 0.14);
      };
      var enter = function () { gsap.to(btn, { scale: 1.06, duration: 0.5, ease: 'site.out' }); };
      var leave = function () { bx(0); by(0); ix(0); iy(0); gsap.to(btn, { scale: 1, duration: 0.6, ease: 'site.out' }); };
      m.addEventListener('pointermove', move);
      m.addEventListener('pointerenter', enter);
      m.addEventListener('pointerleave', leave);
      off = function () {
        m.removeEventListener('pointermove', move);
        m.removeEventListener('pointerenter', enter);
        m.removeEventListener('pointerleave', leave);
        gsap.set([btn, inner], { clearProps: 'transform' });
      };
    }
    return function () { if (off) off(); };
  }

  /* ========================================================================
     7. Footer — desktop: fixed under the page (inside a clip-path box), so the
        contact block lifts away to reveal it, and the name rises letter by
        letter. Phones: normal flow, the name fades in once.
     ======================================================================== */
  function footer(S, c, gsap, R) {
    var foot = $('.site-footer');
    if (!foot) return;
    var inner = $('.site-footer__inner', foot);
    var fit = $('.site-footer__fit', foot);

    if (!c.desktop) {
      R.fade([fit], 30);
      return;
    }

    var ro = null;
    function measure() { foot.style.setProperty('--foot-h', inner.offsetHeight + 'px'); }
    // keyboard: the fixed footer counts as "in view" even while clipped, so reveal it fully on focus
    function onFocusIn() {
      if (foot.getBoundingClientRect().bottom > window.innerHeight + 1) {
        var y = document.documentElement.scrollHeight - window.innerHeight;
        if (S.lenis) S.lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
      }
    }
    // only when the whole footer fits on screen, so nothing ends up out of reach
    if (inner.offsetHeight < window.innerHeight - 40) {
      foot.classList.add('is-fixed');
      measure();
      if ('ResizeObserver' in window) { ro = new ResizeObserver(measure); ro.observe(inner); }
      foot.addEventListener('focusin', onFocusIn);
    }

    var split = window.SplitText.create(fit, { type: 'chars', tag: 'span', charsClass: 'site-footer__char' });
    fitWordmark();
    gsap.fromTo(split.chars, { yPercent: 104 }, {
      yPercent: 0, ease: 'none', stagger: 0.02,
      scrollTrigger: { trigger: foot, start: 'top bottom', end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true, refreshPriority: PRIO }
    });

    return function () {
      if (ro) ro.disconnect();
      foot.removeEventListener('focusin', onFocusIn);
      split.revert();
      fitWordmark();
      foot.classList.remove('is-fixed');
      foot.style.removeProperty('--foot-h');
    };
  }

  /* ========================================================================
     Not motion: wordmark fit, back to top, FAQ
     ======================================================================== */
  function setupWordmark() {
    var el = $('.site-footer__fit');
    if (!el) return;
    var box = el.parentElement;
    fitWordmark = function () {
      var cs = getComputedStyle(box);
      var avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (avail <= 0) return;
      el.style.fontSize = '100px';
      var w = el.getBoundingClientRect().width;
      if (w > 0) el.style.fontSize = (100 * avail / w).toFixed(2) + 'px';
    };
    fitWordmark();
    if ('ResizeObserver' in window) {
      var lastW = box.clientWidth;
      new ResizeObserver(function () {
        var w = box.clientWidth;
        if (Math.abs(w - lastW) > 0.5) { lastW = w; fitWordmark(); }
      }).observe(box);
    }
  }

  /* "Back to top" is a plain href="#top": core.js scrolls it with Site.scrollTo and moves focus. */

  /* FAQ: native exclusive <details name="faq">. With motion allowed, the
     open/close is animated here and exclusivity is handled by closing the
     other open item with the same animation (the native `name` is lifted
     while animating, otherwise the browser would snap the other one shut). */
  function setupFaq(S) {
    var items = $$('.faq__item');
    if (!items.length) return;
    var group = items[0].getAttribute('name') || 'faq';
    var mq = window.matchMedia(S.MQ.motion);
    var refreshTimer = 0;
    function refresh() {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(function () { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }, 80);
    }
    function close(d, gsap) {
      var body = $('.faq__a', d), inner = $('.faq__a-inner', d);
      d.classList.add('is-closing');
      gsap.to(inner, { autoAlpha: 0, y: -6, duration: 0.25, overwrite: true });
      gsap.to(body, {
        height: 0, duration: 0.5, ease: 'site.inOut', overwrite: true,
        onComplete: function () {
          d.open = false;
          d.classList.remove('is-closing');
          gsap.set([body, inner], { clearProps: 'all' });
          refresh();
        }
      });
    }
    function open(d, gsap) {
      var body = $('.faq__a', d), inner = $('.faq__a-inner', d);
      var from = d.open ? body.offsetHeight : 0;
      d.classList.remove('is-closing');
      d.open = true;
      gsap.fromTo(body, { height: from }, {
        height: 'auto', duration: 0.6, ease: 'site.out', overwrite: true,
        onComplete: function () { gsap.set(body, { clearProps: 'height' }); refresh(); }
      });
      gsap.fromTo(inner, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, delay: 0.06, overwrite: true });
    }
    items.forEach(function (d) {
      $('summary', d).addEventListener('click', function (e) {
        var gsap = window.gsap;
        if (!gsap || !mq.matches) {
          // native toggle (exclusive through the shared name)
          items.forEach(function (x) { x.setAttribute('name', group); });
          refresh();
          return;
        }
        e.preventDefault();
        items.forEach(function (x) { x.removeAttribute('name'); });
        if (d.open && !d.classList.contains('is-closing')) {
          close(d, gsap);
        } else {
          items.forEach(function (x) { if (x !== d && x.open && !x.classList.contains('is-closing')) close(x, gsap); });
          open(d, gsap);
        }
      });
    });
  }

  /* Contact form works on both motion paths. */
  function setupContactForm() {
    var form = $('.contact-form');
    if (!form) return;

    var endpoint = form.getAttribute('action');
    var submit = $('.contact-form__submit', form);
    var status = $('.contact-form__status', form);
    var emailLink = $('.contact__cta');
    var sendDirectly = /^https:\/\/formspree\.io\/f\/[a-z0-9]+\/?$/i.test(endpoint || '');
    var label = sendDirectly ? 'Send enquiry' : 'Open email draft';
    submit.textContent = label;
    $('.contact-form__hint', form).hidden = sendDirectly;
    form.hidden = false;

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (submit.disabled) return;

      var enquiry = new FormData(form);
      var name = enquiry.get('name').trim();
      var message = enquiry.get('message').trim();
      if (!name || !message) {
        status.textContent = 'Enter your name and message.';
        form.elements.namedItem(name ? 'message' : 'name').focus();
        return;
      }
      enquiry.set('name', name);
      enquiry.set('message', message);

      if (!sendDirectly) {
        var subject = encodeURIComponent('Portfolio enquiry: ' + enquiry.get('enquiry_type'));
        var body = encodeURIComponent('Name: ' + name + '\r\nEmail: ' + enquiry.get('email') + '\r\n\r\n' + message);
        status.textContent = 'If your email app opens, send the draft from there.';
        window.location.href = emailLink.href + '?subject=' + subject + '&body=' + body;
        return;
      }

      submit.disabled = true;
      submit.textContent = 'Sending…';
      status.textContent = 'Sending your enquiry.';
      try {
        var response = await fetch(endpoint, {
          method: 'POST', body: enquiry, headers: { Accept: 'application/json' },
          signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(15000) : undefined
        });
        if (!response.ok) {
          status.textContent = response.status === 429
            ? 'Please wait a minute and try again, or use the email link.'
            : 'Couldn’t send your message. Try again or use the email link.';
          return;
        }
        form.reset();
        status.textContent = 'Message sent. Thanks for getting in touch.';
      } catch {
        status.textContent = 'Couldn’t confirm delivery. Try again or use the email link.';
      } finally {
        submit.disabled = false;
        submit.textContent = label;
      }
    });
  }

  /* ========================================================================
     Copy buttons (contact email). Works with or without motion; falls back to
     selecting the text when the clipboard API is refused.
     ======================================================================== */
  function setupCopy() {
    var status = document.querySelector('.contact__status');
    var timer = 0;
    function say(msg) {
      if (!status) return;
      status.textContent = msg;
      clearTimeout(timer);
      timer = setTimeout(function () { status.textContent = ''; }, 2400);
    }
    function selectText(el) {
      try {
        var range = document.createRange();
        range.selectNodeContents(el);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (e) { /* nothing else to do */ }
    }
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.getAttribute('data-copy');
        var target = document.getElementById(btn.getAttribute('aria-describedby'));
        var done = function () { btn.textContent = 'Copied'; say('Email address copied'); setTimeout(function () { btn.textContent = 'Copy'; }, 2400); };
        var fallback = function () { if (target) selectText(target); say('Address selected. Press Ctrl+C to copy.'); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, fallback);
        } else {
          fallback();
        }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupCopy);
  else setupCopy();
})();
