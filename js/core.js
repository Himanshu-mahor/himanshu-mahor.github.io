/* ==========================================================================
   core.js (owner: core) — loaded before every section script.

   1. window.Site     shared API: Site.reduced, Site.lenis, Site.mm, Site.ready(fn)
   2. GSAP setup      registers ScrollTrigger, SplitText, Flip, CustomEase and
                      two eases: "site.out" and "site.inOut".
   3. Lenis           smooth scroll synced to ScrollTrigger via gsap.ticker.
                      Not created under prefers-reduced-motion (native scroll).
   4. Anchors         same-page links scroll with Lenis and move focus.
   5. Dialogs         Lenis stops while any <dialog> is open and restarts on close.
   6. Header          body[data-header="dark"] over [data-header-theme="dark"]
                      sections; body[data-scrolled] after 8px; hides on fast
                      scroll down, shows on scroll up.
   7. Refresh         ScrollTrigger.refresh() after fonts + images settle.

   Section scripts register with Site.ready(fn). fn receives the Site object
   and runs once fonts are ready (so SplitText measures the real font).
   Use Site.mm (a gsap.matchMedia) with the conditions below for anything
   that animates, so reduced motion gets the static path automatically:
     Site.mm.add({ motion: Site.MQ.motion, desktop: Site.MQ.desktop }, (ctx) => {...})
   ========================================================================== */
(function () {
  'use strict';

  var docEl = document.documentElement;
  docEl.classList.add('js');

  var MQ = {
    motion: '(prefers-reduced-motion: no-preference)',
    reduce: '(prefers-reduced-motion: reduce)',
    desktop: '(min-width: 900px)',
    mobile: '(max-width: 899px)',
    finePointer: '(hover: hover) and (pointer: fine)'
  };
  var reduced = window.matchMedia(MQ.reduce).matches;
  if (reduced) docEl.classList.add('is-reduced');

  var queue = [];
  var isReady = false;

  var Site = (window.Site = {
    MQ: MQ,
    reduced: reduced,
    lenis: null,
    mm: null,
    gsap: window.gsap || null,
    ready: function (fn) {
      // Always async: if core is already ready (fonts cached), a module calling
      // Site.ready() at its top level must finish evaluating first, or its later
      // `const` declarations are still in the temporal dead zone (hero.js hit this).
      if (isReady) { Promise.resolve().then(function () { safeRun(fn); }); } else { queue.push(fn); }
    },
    scrollTo: function (target, opts) {
      var el = typeof target === 'string' ? document.querySelector(target) : target;
      if (Site.lenis) {
        Site.lenis.scrollTo(el || target, Object.assign({ offset: 0, duration: 1.2 }, opts || {}));
      } else {
        // Native path (reduced motion): honour numbers and offset too, e.g. "Back to top" = scrollTo(0)
        var y = typeof target === 'number' ? target : (el ? el.getBoundingClientRect().top + window.scrollY : null);
        if (y != null) window.scrollTo(0, Math.max(0, y + ((opts && opts.offset) || 0)));
      }
    }
  });

  function safeRun(fn) {
    try { fn(Site); } catch (err) { console.error('[Site.ready]', err); }
  }

  /* ---------- 2. GSAP ---------- */
  var gsap = window.gsap;
  if (gsap) {
    var plugins = [window.ScrollTrigger, window.SplitText, window.Flip, window.CustomEase].filter(Boolean);
    gsap.registerPlugin.apply(gsap, plugins);
    if (window.CustomEase) {
      window.CustomEase.create('site.out', '0.16, 1, 0.3, 1');
      window.CustomEase.create('site.inOut', '0.65, 0, 0.35, 1');
    }
    gsap.defaults({ ease: window.CustomEase ? 'site.out' : 'power3.out', duration: 0.6 });
    Site.mm = gsap.matchMedia();
  }

  /* ---------- 3. Lenis ---------- */
  if (!reduced && window.Lenis && gsap) {
    var lenis = new window.Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.2,
      autoRaf: false,
      // Let inner scrollers (case drawer, lightbox) scroll natively
      prevent: function (node) { return !!(node.closest && node.closest('dialog, [data-lenis-prevent]')); }
    });
    Site.lenis = lenis;
    if (window.ScrollTrigger) lenis.on('scroll', window.ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- 4. Anchors ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    var id = a.getAttribute('href');
    if (id === '#' || id.length < 2) return;
    var target = document.getElementById(id.slice(1));
    if (!target) return;
    e.preventDefault();
    var offset = id === '#main' || id === '#top' ? 0 : -8;
    Site.scrollTo(target, { offset: offset });
    // Sandboxed frames (e.g. a Claude Artifact preview) may refuse history changes
    try { history.pushState(null, '', id); } catch (err) { /* keep scrolling + focus working */ }
    // Move focus for keyboard and screen reader users
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ---------- 5. Dialogs stop Lenis ---------- */
  function syncDialogs() {
    if (!Site.lenis) return;
    var anyOpen = !!document.querySelector('dialog[open]');
    if (anyOpen) Site.lenis.stop(); else Site.lenis.start();
  }
  new MutationObserver(syncDialogs).observe(document.documentElement, {
    subtree: true, attributes: true, attributeFilter: ['open']
  });

  /* ---------- 6. Header ---------- */
  function setupHeader() {
    var body = document.body;
    var lastY = window.scrollY;
    var darkZones = Array.prototype.slice.call(document.querySelectorAll('[data-header-theme="dark"]'));

    function update() {
      var y = window.scrollY;
      if (y > 8) body.setAttribute('data-scrolled', ''); else body.removeAttribute('data-scrolled');
      // header sits over a dark zone?
      var probe = 36; // middle of the header
      var dark = darkZones.some(function (z) {
        var r = z.getBoundingClientRect();
        return r.top <= probe && r.bottom >= probe;
      });
      body.setAttribute('data-header', dark ? 'dark' : 'light');
      // hide on scroll down (past the first screen), show on scroll up.
      // A jump (deep link, anchor, back/forward) is not a scroll: keep the header visible.
      var delta = y - lastY;
      if (Math.abs(delta) > window.innerHeight * 0.6) body.removeAttribute('data-header-hidden');
      else if (y > window.innerHeight && delta > 6 && !document.querySelector('dialog[open]')) body.setAttribute('data-header-hidden', '');
      else if (delta < -4 || y < window.innerHeight) body.removeAttribute('data-header-hidden');
      lastY = y;
    }
    if (Site.lenis) Site.lenis.on('scroll', update);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    // keyboard users tabbing into the header always see it
    document.querySelector('.site-header') && document.querySelector('.site-header').addEventListener('focusin', function () {
      body.removeAttribute('data-header-hidden');
    });
    update();
  }

  /* ---------- 7. Boot ---------- */
  function boot() {
    setupHeader();
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    // Never wait forever for fonts
    var timeout = new Promise(function (r) { setTimeout(r, 1500); });
    Promise.race([fontsReady, timeout]).then(function () {
      isReady = true;
      docEl.classList.add('is-ready');
      var fns = queue.slice(); queue.length = 0;
      fns.forEach(safeRun);
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
    window.addEventListener('load', function () {
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
