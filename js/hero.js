/* ==========================================================================
   hero.js (owner: hero, ES module) — Brand Takeover hero

   1. Fit         The name fills the container width (port of Round 3 A),
                  capped by --hero-fit-max. Re-runs on resize, after
                  document.fonts.ready and after the intro (SplitText is
                  reverted so kerning comes back).
   2. Takeover    Hover or focus a brand in the strip: its plane glides to
                  the centre, the hero tints toward the brand and the caption
                  shows name + industry. Every theme is contrast-checked here
                  (small text >= 4.5:1 incl. the glow peak; the name >= 3:1
                  against the brightest pixel a plane can reach behind it).
                  Links carry data-open-case; work.js opens the case drawer.
                  Reduced motion: the palette still applies, instantly.
   3. Scene       Desktop tier only (fine pointer, >= 900px, no Save-Data,
                  deviceMemory >= 4, WebGL2): the "brand constellation", one
                  cover per brand (7) as rounded, slightly curved planes in depth with
                  drift, cursor parallax and depth of field (dimmer, greyer,
                  blurrier with distance via mip bias). A low-res mask of the
                  small-text areas caps plane brightness under copy, so the
                  planes never cost the text its contrast. No text in GL.
                  three.js is imported dynamically after fonts are ready, so
                  it is never on the critical path. One draw call per brand, DPR <= 1.5.
                  Renders on gsap.ticker after Lenis; pauses off screen and in
                  hidden tabs; disposes textures, materials, geometry, renderer.
   4. Intro       Once, ~1.5s. The name is painted at first paint (LCP), so
                  it starts visible but condensed (wdth 62, set in CSS before
                  is-ready) and widens to 125 char by char. Role, platforms,
                  CTAs and the strip rise in; the pitch only settles (visible).
                  Planes fly in from depth. No preloader, scroll never blocked.
   5. Transition  Desktop: one scrubbed timeline on a 100vh pin. Copy exits,
                  the name rises out and condenses, the brand columns wipe up
                  and paper follows, while the planes swoop into a wall-like
                  grid on the paper, handing over to the Work Wall below.
                  Mobile: a short scrubbed band of brand stripes below the
                  hero. Reduced motion: a static brand-colour divider (CSS).
                  Brand count: everything follows the strip (7 links now):
                  planes, slots, fly-in, landing grid, wipe and band.
   ========================================================================== */

const THREE_URL = '../vendor/three/three.module.min.js';

const hero = document.querySelector('.hero');
const Site = window.Site;
const gsap = window.gsap;

let threePromise = null;
function getThree() {
  if (!threePromise) {
    threePromise = import(THREE_URL).catch((err) => {
      console.warn('[hero] three.js unavailable, using the static composition', err);
      return null;
    });
  }
  return threePromise;
}

let webgl2 = null;
function sceneAllowed() {
  const c = navigator.connection;
  if (c && c.saveData) return false;
  if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory < 4) return false;
  if (webgl2 === null) webgl2 = detectWebGL2();
  return webgl2;
}

if (hero && Site) Site.ready(initHero);

/* ------------------------------------------------------------------------
   Colour + contrast helpers (WCAG relative luminance)
   ------------------------------------------------------------------------ */
const NIGHT = [13, 13, 15];
const BONE = [242, 240, 235];
const MUTED = [169, 166, 159];
const NIGHT_HEX = '#0d0d0f';
const BONE_HEX = '#f2f0eb';
const GLOW_OFF = 'rgba(13,13,15,0)';

// Brightness caps for the planes, in linear light (= relative luminance of a white pixel)
const IDLE_LEVEL = 0.085;  // nearest idle plane: bone name stays >= 6:1 over it
const FOCUS_LEVEL = 0.13;  // the plane brought forward by the takeover
const TEXT_LEVEL = 0.035;  // under small text: muted #A9A69F stays >= 5:1

function hexToRgb(hex) {
  let h = String(hex).trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(c) {
  return '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
}
function channel(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
function lum(c) { return 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]); }
function ratio(la, lb) { return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
function mix(a, b, t) { return a.map((v, i) => v + (b[i] - v) * t); }
function chroma(c) { return Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]); }

/* A takeover theme for one brand.
   bg    each palette colour is darkened toward night until muted text gets
         5:1 and bone 8:1; the one that keeps the most colour (chroma x how
         little it had to be darkened) wins, so Rolzone keeps its navy, Zred
         gets a deep red and Sukunj its wine. If nothing keeps real colour
         (score < 15) and a palette colour already passes as it is, the
         darkest such colour is used instead; otherwise the best darkened
         candidate stays (Zebraa and Kaavya Store get a dark warm brown).
   glow  brand colour behind the name, at the highest alpha that keeps the
         name 3.3:1 at its peak, bone text 4.6:1 at 40% of the peak and muted
         text 4.6:1 at 20% (where the small copy sits, see .hero__glow).
   name  the palette colour that needs the least lightening to reach 3.3:1
         against the brightest thing behind it (focused plane or glow). */
function makeTheme(colors) {
  const pal = colors.map(hexToRgb);
  const brand = pal[0];
  const Lb = lum(BONE), Lm = lum(MUTED);
  const passes = (c) => ratio(Lm, lum(c)) >= 5 && ratio(Lb, lum(c)) >= 8;

  let bg = NIGHT, bestBg = -1, darkest = null;
  pal.forEach((c) => {
    if (passes(c) && (!darkest || lum(c) < lum(darkest))) darkest = c;
    for (let s = 0; s <= 1.0001; s += 0.02) {
      const cand = mix(c, NIGHT, s);
      if (passes(cand)) {
        const score = chroma(cand) * (1 - s);
        if (score > bestBg) { bestBg = score; bg = cand; }
        break;
      }
    }
  });
  if (bestBg < 15 && darkest) bg = darkest;

  // name first (against the focused plane), then the strongest glow it allows
  const worst0 = Math.max(FOCUS_LEVEL, lum(bg));
  let best = BONE, bestScore = -1;
  pal.forEach((c) => {
    for (let s = 0; s <= 1.0001; s += 0.04) {
      const cand = mix(c, BONE, s);
      if (ratio(lum(cand), worst0) >= 3.3) {
        const score = chroma(cand);
        if (score > bestScore) { best = cand; bestScore = score; }
        break;
      }
    }
  });

  let ga = 0.5, peak = bg;
  const glowOk = (a) => {
    const at = (k) => lum(mix(bg, brand, a * k));
    return ratio(Lb, at(0.4)) >= 4.6 && ratio(Lm, at(0.2)) >= 4.6 && ratio(lum(best), at(1)) >= 3.3;
  };
  for (; ga > 0; ga -= 0.02) { if (glowOk(ga)) break; }
  ga = Math.max(0, ga);
  peak = mix(bg, brand, ga);
  const worst = Math.max(FOCUS_LEVEL, lum(peak));

  return {
    bg: rgbToHex(bg),
    glow: `rgba(${brand.map(Math.round).join(',')},${ga.toFixed(2)})`,
    name: rgbToHex(best),
    brand: colors[0],
    check: { // for verification in devtools: hero._heroDebug.brands[i].theme.check
      boneOnBg: +ratio(Lb, lum(bg)).toFixed(2),
      mutedOnBg: +ratio(Lm, lum(bg)).toFixed(2),
      boneOnGlow40: +ratio(Lb, lum(mix(bg, brand, ga * 0.4))).toFixed(2),
      mutedOnGlow20: +ratio(Lm, lum(mix(bg, brand, ga * 0.2))).toFixed(2),
      nameOnWorst: +ratio(lum(best), worst).toFixed(2),
    },
  };
}

function detectWebGL2() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch (e) {
    return false;
  }
}

/* ------------------------------------------------------------------------
   Init
   ------------------------------------------------------------------------ */
function initHero(SiteApi) {
  const q = (s) => hero.querySelector(s);
  const qa = (s) => Array.from(hero.querySelectorAll(s));
  const band = document.querySelector('.hero-band');
  const els = {
    zone: q('.hero__zone'),
    name: q('.hero__name'),
    fit: q('.hero__name .fit'),
    intro: q('.hero__intro'),
    role: q('.hero__role'),
    platforms: qa('.hero__platforms li'),
    foot: q('.hero__foot'),
    pitch: q('.hero__pitch'),
    ctas: qa('.hero__ctas .btn'),
    brands: q('.hero-brands'),
    head: q('.hero-brands__head'),
    label: q('.hero-brands__label'),
    list: q('.hero-brands__list'),
    links: qa('.hero-brands__list a'),
    bars: qa('.hero-brands__bar'),
    names: qa('.hero-brands__name'),
    nowName: q('.hero-brands__now-name'),
    nowInd: q('.hero-brands__now-ind'),
    shade: q('.hero__shade'),
    wipe: q('.hero__wipe'),
    colBrand: qa('.hero__col-brand'),
    colPaper: qa('.hero__col-paper'),
    band,
    stripes: band ? Array.from(band.children) : [],
  };
  if (!els.name || !els.fit) return;

  const brands = els.links.map((a, i) => {
    const st = a.style;
    const colors = [st.getPropertyValue('--c1'), st.getPropertyValue('--c2'), st.getPropertyValue('--c3')]
      .map((v) => v.trim()).filter(Boolean);
    const slug = a.dataset.openCase;
    return {
      index: i,
      slug,
      name: (a.querySelector('.hero-brands__name') || a).textContent.trim(),
      industry: a.dataset.industry || '',
      thumb: `assets/work/${slug}/thumb/cover.jpg`,
      theme: makeTheme(colors.length ? colors : [NIGHT_HEX]),
    };
  });

  // Scroll-driven state read by the scene every frame.
  const state = { copyOut: 0, land: 0, takeover: 0 };
  let scene = null;
  let introPlayed = false;

  /* ---------- 1. Fit ---------- */
  const refit = () => { fitName(els); if (scene) scene.relayout(); };
  refit();
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(refit);
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refit);
  }
  let lastW = window.innerWidth, lastH = window.innerHeight, fitRaf = 0;
  window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight;
    if (w === lastW && Math.abs(h - lastH) < 120) return; // mobile URL bar
    lastW = w; lastH = h;
    cancelAnimationFrame(fitRaf);
    fitRaf = requestAnimationFrame(refit);
  });

  /* ---------- 2. Takeover ---------- */
  const takeover = setupTakeover(els, brands, state, () => scene, SiteApi);

  Object.defineProperty(hero, '_heroDebug', {
    value: { state, brands, get scene() { return scene; } },
    configurable: true,
  });

  if (!gsap || !SiteApi.mm) return;

  SiteApi.mm.add({
    motion: SiteApi.MQ.motion,
    reduce: SiteApi.MQ.reduce,
    desktop: SiteApi.MQ.desktop,
    mobile: SiteApi.MQ.mobile,
    fine: SiteApi.MQ.finePointer,
  }, (ctx) => {
    const c = ctx.conditions;
    if (!c.motion) return undefined; // reduced motion: static collage + divider (CSS)
    const isDesktop = !!(c.desktop && c.fine);

    /* ---------- 4. Intro (once per page load, only at the top) ---------- */
    let introTl = null;
    if (!introPlayed && window.scrollY < 40) introTl = playIntro(els, refit);
    introPlayed = true;
    const introStart = gsap.ticker.time;

    /* ---------- 5. Transition ----------
       The pinned wipe only makes sense with the constellation landing into the
       wall. Desktop without WebGL gets no pin: the static collage, then the
       brand-colour divider (.hero.no-webgl + .hero-band), then the wall. Before,
       the wipe ended on a full screen of empty paper there. */
    let stage = null;
    const noWebGL = () => {
      hero.classList.add('no-webgl');
      if (stage) {
        if (stage.scrollTrigger) stage.scrollTrigger.kill(true);
        stage.kill();
        stage = null;
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      }
    };
    const sceneOk = isDesktop && sceneAllowed();
    if (sceneOk) stage = setupDesktopScroll(els, state, takeover);
    else if (!isDesktop) setupMobileScroll(els);

    /* ---------- 3. Scene (desktop tier only) ---------- */
    let cancelled = false;
    if (isDesktop) {
      if (!sceneOk) {
        noWebGL();
      } else {
        getThree().then((THREE) => {
          if (cancelled) return;
          if (!THREE) { noWebGL(); return; }
          try {
            scene = createScene(THREE, {
              els, brands, state,
              introStart: introTl ? introStart : gsap.ticker.time - 0.1,
              onLost: () => { if (scene) scene.dispose(); scene = null; noWebGL(); },
            });
            hero.classList.add('is-webgl');
            if (takeover.active() >= 0) scene.focus(takeover.active());
          } catch (err) {
            console.warn('[hero] WebGL scene failed, using the static composition', err);
            if (scene) scene.dispose();
            scene = null;
            noWebGL();
          }
        });
      }
    }

    return () => {
      cancelled = true;
      if (scene) scene.dispose();
      scene = null;
      state.copyOut = state.land = 0;
      hero.classList.remove('is-webgl', 'no-webgl');
      els.name.removeAttribute('aria-label'); // in case the intro was cut short
      els.fit.removeAttribute('aria-hidden');
    };
  });
}

/* ------------------------------------------------------------------------
   1. Fit the name to the container width
   ------------------------------------------------------------------------ */
function fitName(els) {
  const el = els.name;
  const cs = getComputedStyle(el);
  const cap = parseFloat(cs.getPropertyValue('--hero-fit-max')) || 240;
  const prevFvs = el.style.fontVariationSettings;
  el.style.fontSize = '100px';
  el.style.fontVariationSettings = '"wdth" 125'; // measure at the final width axis
  const chars = el.querySelectorAll('.hero__char');
  chars.forEach((ch) => { ch.style.fontVariationSettings = '"wdth" 125'; });
  const avail = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const width = els.fit.getBoundingClientRect().width;
  chars.forEach((ch) => { ch.style.fontVariationSettings = ''; });
  el.style.fontVariationSettings = prevFvs;
  if (avail > 0 && width > 0) {
    el.style.fontSize = Math.min((100 * avail / width) * 0.985, cap).toFixed(2) + 'px';
  } else {
    el.style.fontSize = '';
  }
}

/* ------------------------------------------------------------------------
   2. Takeover (hover/focus parity; the scene part runs when it exists)
   ------------------------------------------------------------------------ */
function setupTakeover(els, brands, state, getScene, SiteApi) {
  let active = -1, hoverIdx = -1, focusIdx = -1;
  if (gsap) gsap.set(hero, { '--hero-bg': NIGHT_HEX, '--hero-glow': GLOW_OFF, '--hero-name': BONE_HEX });

  const blocked = () => state.copyOut > 0.02;
  const dur = () => (SiteApi.reduced || !gsap ? 0 : 0.75);

  function apply(i) {
    if (i >= 0 && blocked()) i = -1;
    if (i === active) return;
    active = i;
    const b = brands[i];
    hero.classList.toggle('is-takeover', i >= 0);
    els.links.forEach((a, j) => a.classList.toggle('is-active', j === i));
    if (b) {
      els.nowName.textContent = b.name;
      els.nowInd.textContent = b.industry;
    }
    const to = b
      ? { '--hero-bg': b.theme.bg, '--hero-glow': b.theme.glow, '--hero-name': b.theme.name }
      : { '--hero-bg': NIGHT_HEX, '--hero-glow': GLOW_OFF, '--hero-name': BONE_HEX };
    if (gsap) {
      gsap.to(hero, Object.assign({ duration: dur(), ease: 'site.out', overwrite: 'auto' }, to));
      gsap.to(state, { takeover: b ? 1 : 0, duration: b ? 0.9 : 0.7, ease: 'site.out', overwrite: 'auto' });
    } else {
      Object.keys(to).forEach((k) => hero.style.setProperty(k, to[k]));
    }
    const scene = getScene();
    if (scene) scene.focus(i);
  }
  const resolve = () => apply(hoverIdx >= 0 ? hoverIdx : focusIdx);

  els.links.forEach((a, i) => {
    a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hoverIdx = i; resolve(); } });
    a.addEventListener('focus', () => { focusIdx = i; resolve(); });
  });
  els.list.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hoverIdx = -1; resolve(); } });
  els.list.addEventListener('focusout', (e) => {
    if (!els.list.contains(e.relatedTarget)) { focusIdx = -1; resolve(); }
  });

  return {
    active: () => active,
    release: () => { hoverIdx = -1; focusIdx = -1; apply(-1); },
  };
}

/* ------------------------------------------------------------------------
   4. Intro
   ------------------------------------------------------------------------ */
function playIntro(els, refit) {
  const SplitText = window.SplitText;
  let split = null;
  // The whole name is now at its final axis; the chars carry the intro axis.
  gsap.set(els.name, { '--name-wdth': 125 });
  if (SplitText) {
    // Split the inner .fit span (not the h1), so the span itself survives
    // revert() and the scroll timeline keeps a live reference to it. The h1
    // carries the accessible name while the chars exist.
    els.name.setAttribute('aria-label', els.fit.textContent.trim());
    split = SplitText.create(els.fit, { type: 'chars', charsClass: 'hero__char', aria: 'hidden' });
    gsap.set(split.chars, { '--cw': 62 });
  } else {
    gsap.set(els.name, { '--name-wdth': 62 });
  }
  refit();

  const tl = gsap.timeline({
    defaults: { ease: 'site.out' },
    onComplete: () => {
      if (split) {
        split.revert();
        els.fit.removeAttribute('aria-hidden');
        els.name.removeAttribute('aria-label');
      }
      refit();
    },
  });
  if (split) tl.to(split.chars, { '--cw': 125, duration: 1.15, stagger: 0.055 }, 0.05);
  else tl.to(els.name, { '--name-wdth': 125, duration: 1.3 }, 0.05);
  tl.from(els.role, { y: 16, autoAlpha: 0, duration: 0.8 }, 0.22)
    .from(els.platforms, { y: 12, autoAlpha: 0, duration: 0.7, stagger: 0.05 }, 0.3)
    .from(els.pitch, { y: 14, duration: 1.0 }, 0.3)
    .from(els.ctas, { y: 20, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.46)
    .from(els.bars, { scaleX: 0, transformOrigin: '0% 50%', duration: 0.85, stagger: 0.04, ease: 'site.inOut', clearProps: 'transform,transformOrigin' }, 0.5)
    .from(els.label, { autoAlpha: 0, y: 8, duration: 0.6, clearProps: 'opacity,visibility,transform' }, 0.62)
    .from(els.names, { autoAlpha: 0, y: 8, duration: 0.55, stagger: 0.04 }, 0.66);
  return tl;
}

/* ------------------------------------------------------------------------
   5. Hero → wall transition
   ------------------------------------------------------------------------ */
function setupDesktopScroll(els, state, takeover) {
  const ST = window.ScrollTrigger;
  if (!ST) return null;
  gsap.set(els.wipe, { visibility: 'visible' });
  const no = { immediateRender: false };
  const stag = 0.022;
  const lastCol = Math.max(0, els.colPaper.length - 1); // one wipe column per brand

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      id: 'hero-stage', trigger: hero, start: 'top top', end: '+=100%',
      pin: true, scrub: true, refreshPriority: 1, invalidateOnRefresh: true,
      onUpdate: (self) => { if (self.progress > 0.01 && takeover.active() >= 0) takeover.release(); },
    },
  });
  tl.fromTo(state, { copyOut: 0 }, { copyOut: 1, duration: 0.24, ...no }, 0)
    // opacity, not autoAlpha: the CTAs and brand links must stay in the Tab order (see the focusin below)
    .fromTo(els.intro, { y: 0, opacity: 1 }, { y: -44, opacity: 0, duration: 0.2, ease: 'power1.in', ...no }, 0)
    .fromTo(els.foot, { y: 0, opacity: 1 }, { y: -32, opacity: 0, duration: 0.2, ease: 'power1.in', ...no }, 0.03)
    .fromTo(els.brands, { y: 0, opacity: 1 }, { y: 20, opacity: 0, duration: 0.18, ease: 'power1.in', ...no }, 0.06)
    .fromTo(els.name, { '--name-squeeze': 0 }, { '--name-squeeze': 50, duration: 0.3, ease: 'power1.in', ...no }, 0.02)
    .fromTo(els.fit, { yPercent: 0 }, { yPercent: -118, duration: 0.26, ease: 'power2.in', ...no }, 0.05)
    .fromTo(els.colBrand, { scaleY: 0 }, { scaleY: 1, duration: 0.26, stagger: stag, ease: 'power2.out', ...no }, 0.18)
    .fromTo(els.colPaper, { scaleY: 0 }, { scaleY: 1, duration: 0.26, stagger: stag, ease: 'power2.inOut', ...no }, 0.38)
    .fromTo(els.zone, { scaleY: 1 }, { scaleY: 0, duration: 0.26 + stag * lastCol, ease: 'power1.inOut', ...no }, 0.38)
    .fromTo(state, { land: 0 }, { land: 1, duration: 0.7, ...no }, 0.22)
    .to({}, { duration: 0.001 }, 0.999);

  // Keyboard: focus moving into the hero while the transition has faded its copy
  // scrolls back to the top, so the focused CTA or brand link is visible again.
  if (!hero.dataset.focusReturn) {
    hero.dataset.focusReturn = '1';
    hero.addEventListener('focusin', () => {
      const st = ST.getById('hero-stage');
      if (st && st.progress > 0.01) Site.scrollTo(0, { immediate: true });
    });
  }
  return tl;
}

function setupMobileScroll(els) {
  if (!window.ScrollTrigger || !els.band || !els.stripes.length) return;
  gsap.fromTo(els.stripes, { scaleY: 0 }, {
    scaleY: 1,
    ease: 'none',
    stagger: 0.05,
    immediateRender: true,
    scrollTrigger: { trigger: els.band, start: 'top bottom', end: 'bottom 55%', scrub: true, invalidateOnRefresh: true },
  });
}

/* ------------------------------------------------------------------------
   3. The brand constellation (three.js, desktop tier)
   ------------------------------------------------------------------------ */
const CAM_Z = 10;
const FOV = 35;

// Slots in viewport space at their own depth: nx/ny in -1..1 (ny up),
// z = depth, w = width as a share of the viewport width at z = 0.
// One slot per brand, indexed by its position in the strip (0 = first link).
// Hand-tuned for 7: three planes left of the name, three right, one deep in
// the top centre, so the composition stays balanced around "Himanshu". The
// covers with rich, dark imagery get the near slots (they read best at the
// idle brightness cap); the white-background covers sit deeper.
const SLOTS = [
  { nx: 0.32, ny: 0.02, z: -4.2, w: 0.25, ry: -0.18, rz: -0.02 },  // 0 behind the name, right
  { nx: -0.64, ny: 0.5, z: -0.5, w: 0.24, ry: 0.34, rz: -0.04 },   // 1 near, top left
  { nx: -0.88, ny: -0.02, z: -3.2, w: 0.25, ry: 0.4, rz: 0.03 },   // 2 bleeds off the left
  { nx: 0.62, ny: 0.52, z: -2.2, w: 0.26, ry: -0.32, rz: 0.035 },  // 3 mid, top right
  { nx: 0.04, ny: 0.74, z: -7.5, w: 0.27, ry: -0.02, rz: 0.02 },   // 4 deep, top centre
  { nx: 0.93, ny: -0.1, z: -0.4, w: 0.2, ry: -0.44, rz: -0.03 },   // 5 near, bleeds off the right
  { nx: -0.3, ny: 0.2, z: -9.5, w: 0.28, ry: 0.12, rz: 0 },        // 6 deep, behind the name, left
];
// A brand beyond the table still gets a plane: deep, spread on a golden-angle spiral.
function slotFor(k) {
  if (SLOTS[k]) return SLOTS[k];
  const a = k * 2.39996;
  return { nx: Math.cos(a) * 0.72, ny: 0.2 + Math.sin(a) * 0.5, z: -8 - (k % 3) * 1.6, w: 0.26, ry: -Math.cos(a) * 0.3, rz: 0 };
}
const FLY_ORDER = [0, 1, 5, 3, 2, 6, 4]; // brand indices, first to arrive first (unlisted ones arrive last)
const LAND_COLS = 4; // fallback column count when #wall isn't in the page
const LAND_OFFSETS = [0.16, 0, 0.3, 0.06, 0.22]; // column bottoms lifted by this × tile height (ragged, like the wall)
const LAND_STAGGER = 0.045; // landing delay per grid slot, as a share of state.land
const LAND_SPREAD = 0.315;  // cap on the total stagger (first to last plane), so lots of brands still land

/* --hero-overlap (on <html>): how far #wall is pulled up under the end of the
   hero transition, so it continues right below the landed planes. Set by the
   scene's landing layout; 0 (removed) whenever there is no scene. work.css reads
   it as `margin-top: calc(-1 * var(--hero-overlap, 0px))`. */
let heroOverlap = 0;
function setHeroOverlap(px) {
  px = Math.max(0, Math.round(px));
  if (px === heroOverlap) return;
  heroOverlap = px;
  const root = document.documentElement;
  if (px > 0) {
    root.style.setProperty('--hero-overlap', px + 'px');
    root.classList.add('has-hero-overlap');
  } else {
    root.style.removeProperty('--hero-overlap');
    root.classList.remove('has-hero-overlap');
  }
  // everything below the hero moved: re-measure the triggers after this task
  if (window.ScrollTrigger) setTimeout(() => window.ScrollTrigger.refresh(), 0);
}

const VERT = /* glsl */`
uniform float uBend;
uniform float uWave;
uniform float uPhase;
uniform float uTime;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;                 // unit plane, scaled by the mesh
  float nx = p.x * 2.0;
  p.z += uBend * nx * nx;            // gentle cylinder: edges curve toward the viewer
  p.z += sin(p.y * 3.0 + uTime * 0.9 + uPhase) * uWave;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const FRAG = /* glsl */`
uniform sampler2D uMap;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform vec2 uSize;      // image size (world)
uniform float uPad;      // shadow margin around the image (world)
uniform float uRadius;
uniform float uOpacity;
uniform float uLevel;
uniform float uTextLevel;
uniform float uVig;
uniform float uSat;
uniform float uBias;
uniform float uShadow;
uniform vec3 uTint;
uniform float uTintAmt;
varying vec2 vUv;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 full = uSize + 2.0 * uPad;
  vec2 p = (vUv - 0.5) * full;
  vec2 b = uSize * 0.5;
  float d = sdRoundBox(p, b, uRadius);
  float aa = fwidth(d) * 0.8;
  float shape = 1.0 - smoothstep(-aa, aa, d);

  // soft drop shadow, only once the planes have landed on paper
  float sd = sdRoundBox(p - vec2(0.0, -uPad * 0.3), b, uRadius);
  float sh = uShadow * 0.16 * (1.0 - smoothstep(-uPad * 0.35, uPad * 0.95, sd));
  float a = shape + sh * (1.0 - shape);
  if (a * uOpacity <= 0.002) discard;

  // flipY is off (ImageBitmap), so flip here; mip bias = cheap depth blur
  vec2 uv = clamp(p / uSize + 0.5, 0.0, 1.0);
  vec3 c = texture2D(uMap, vec2(uv.x, 1.0 - uv.y), uBias).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c = mix(c, uTint * (0.3 + l), uTintAmt);
  c = clamp(c, 0.0, 1.0);

  // Brightness cap (linear light): lower under small text (uMask), vignette
  vec2 sc = gl_FragCoord.xy / uRes;
  float clear = texture2D(uMask, sc).r;
  float level = min(uLevel, mix(uTextLevel, 1.0, clear));
  level *= 1.0 - uVig * smoothstep(0.32, 0.78, length((sc - 0.5) * vec2(1.0, 0.9)));
  float rim = smoothstep(-aa * 3.0, -aa * 0.5, d) * shape;
  c = mix(c * level, vec3(level), rim * 0.5 * (1.0 - uShadow));

  gl_FragColor = vec4(c * shape / max(a, 1e-4), a * uOpacity);
  #include <colorspace_fragment>
}
`;

function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function smooth(a, b, v) { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

function createScene(THREE, opts) {
  const { els, brands, state, onLost } = opts;

  const canvas = document.createElement('canvas');
  canvas.className = 'hero__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  hero.insertBefore(canvas, els.wipe.nextSibling);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false, // the SDF edges are already anti-aliased
    alpha: true,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  camera.position.set(0, 0, CAM_Z);
  const group = new THREE.Group();
  scene.add(group);

  // Small-text mask: white = planes may reach full level, black = TEXT_LEVEL
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = 96; maskCanvas.height = 64;
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  const maskTex = new THREE.CanvasTexture(maskCanvas);
  maskTex.colorSpace = THREE.NoColorSpace;
  maskTex.generateMipmaps = false;
  maskTex.minFilter = THREE.LinearFilter;
  maskTex.magFilter = THREE.LinearFilter;

  const shared = {
    uTime: { value: 0 },
    uMask: { value: maskTex },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTextLevel: { value: TEXT_LEVEL },
    uVig: { value: 1 },
  };

  const geo = new THREE.PlaneGeometry(1, 1, 24, 16);
  const anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const halfTan = Math.tan((FOV * Math.PI) / 360);
  const layout = { aspect: 1, nameNY: 0, land: [] };
  let disposed = false;
  const uploads = [];

  // One plane per brand (never a plane without a brand), placed by its slot.
  const planes = brands.map((brand, k) => {
    const slot = slotFor(k);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: shared.uTime,
        uMask: shared.uMask,
        uRes: shared.uRes,
        uTextLevel: shared.uTextLevel,
        uVig: shared.uVig,
        uMap: { value: null },
        uSize: { value: new THREE.Vector2(1, 0.625) },
        uPad: { value: 0.1 },
        uRadius: { value: 0.03 },
        uOpacity: { value: 0 },
        uLevel: { value: IDLE_LEVEL },
        uSat: { value: 0.9 },
        uBias: { value: 0 },
        uShadow: { value: 0 },
        uTint: { value: new THREE.Color(brand ? brand.theme.brand : '#ffffff') },
        uTintAmt: { value: 0 },
        uBend: { value: 0.1 },
        uWave: { value: 0.02 },
        uPhase: { value: hash(k + 1) * 6.28 },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    mesh.frustumCulled = false; // the vertex bend moves vertices outside the unit bounds
    group.add(mesh);
    const r = (n) => hash(k * 7.13 + n);
    return {
      k, slot, brand, mesh, mat, tex: null, source: null,
      intro: 0, focus: 0, landSlot: 0,
      f1: 0.11 + r(1) * 0.08, f2: 0.09 + r(2) * 0.07, f3: 0.07 + r(3) * 0.05,
      p1: r(4) * 6.28, p2: r(5) * 6.28, p3: r(6) * 6.28,
      ax: 0.18 + r(7) * 0.14, ay: 0.12 + r(8) * 0.1, az: 0.3 + r(9) * 0.3,
    };
  });

  // Landing slots are assigned in computeLanding (they follow the wall's columns).

  // Covers decode off the main thread (ImageBitmap); upload one per frame.
  planes.forEach((p) => {
    if (!p.brand) return;
    loadSource(p.brand.thumb).then((source) => {
      if (disposed) { if (source && source.close) source.close(); return; }
      const tex = new THREE.Texture(source);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.flipY = false;
      tex.anisotropy = anisotropy;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      p.tex = tex; p.source = source;
      p.mat.uniforms.uMap.value = tex;
      uploads.push(p);
    }).catch(() => { /* a missing cover just leaves that plane out */ });
  });

  function arrive(p) {
    p.mesh.visible = true;
    const order = FLY_ORDER.indexOf(p.k);
    const at = opts.introStart + 0.12 + (order < 0 ? Math.max(FLY_ORDER.length, p.k) : order) * 0.055;
    gsap.to(p, { intro: 1, duration: 1.25, delay: Math.max(0, at - gsap.ticker.time), ease: 'site.out' });
  }

  /* ---------- layout + mask ---------- */
  const textEls = () => [els.role, ...els.platforms, els.pitch, ...els.ctas, els.head, els.list].filter(Boolean);

  function lineRects(el) {
    // Text line boxes, not the (often wider) block box
    if (el.matches('p')) {
      const range = document.createRange();
      range.selectNodeContents(el);
      return Array.from(range.getClientRects());
    }
    return [el.getBoundingClientRect()];
  }

  function updateMask(hr) {
    const W = maskCanvas.width, H = maskCanvas.height;
    const sx = W / hr.width, sy = H / hr.height;
    maskCtx.fillStyle = '#fff';
    maskCtx.fillRect(0, 0, W, H);
    maskCtx.fillStyle = '#000';
    const pad = 34;
    textEls().forEach((el) => {
      lineRects(el).forEach((r) => {
        if (!r.width || !r.height) return;
        maskCtx.fillRect((r.left - hr.left - pad) * sx, (r.top - hr.top - pad) * sy,
          (r.width + pad * 2) * sx, (r.height + pad * 2) * sy);
      });
    });
    blurMask(maskCtx, W, H, 2);
    maskTex.needsUpdate = true;
  }

  /* The landing grid IS the top of the wall: the planes land in the wall's own
     columns (same x and width as #wall .wall__col), bottom-aligned on a baseline,
     and work.css pulls #wall up by --hero-overlap so it continues right under
     them. No blank band between the hero and the wall (the v1 gap). */
  function wallColumns() {
    const box = document.querySelector('#wall .wall__cols');
    if (!box) return [];
    const left = box.getBoundingClientRect().left - hero.getBoundingClientRect().left;
    return Array.from(box.querySelectorAll('.wall__col'))
      .filter((c) => c.offsetWidth > 0)
      .map((c) => ({ x: left + c.offsetLeft, w: c.offsetWidth }));
  }

  function computeLanding(w, h) {
    const header = 72;
    const wpp = (2 * halfTan * CAM_Z) / h; // world units per CSS px at z = 0
    let cols = wallColumns();
    if (!cols.length) {
      // fallback (no wall in the page): 4 even columns in the content width
      const gutter = Math.min(56, Math.max(16, w * 0.04));
      const inner = Math.min(w - 2 * gutter, 1440);
      const g = Math.min(28, Math.max(16, w * 0.016));
      const cw = (inner - g * (LAND_COLS - 1)) / LAND_COLS;
      cols = Array.from({ length: LAND_COLS }, (_, i) => ({ x: (w - inner) / 2 + i * (cw + g), w: cw }));
    }
    const n = cols.length;
    const gap = n > 1 ? Math.max(8, cols[1].x - (cols[0].x + cols[0].w)) : 18;

    // One plane per brand over n columns. The extras are spread evenly across
    // the columns, so the pattern stays symmetric where it can: 7 planes give
    // 1,2,1,2,1 over 5 columns and 2,1,2,2 over 4 (8 gave 2,1,2,1,2 and 2,2,2,2).
    const counts = cols.map(() => Math.floor(planes.length / n));
    const extra = planes.length - counts.reduce((a, b) => a + b, 0);
    for (let j = 0; j < extra; j++) counts[Math.min(n - 1, Math.round(((j + 0.5) * n) / extra - 0.5))]++;
    const maxCount = Math.max(...counts);
    const lift = (i) => LAND_OFFSETS[i % LAND_OFFSETS.length];
    const maxLift = Math.max(...cols.map((_, i) => lift(i)));

    // Tiles are as wide as the wall's columns. The columns stand on a baseline
    // near the BOTTOM of the screen, so the covers travel down into place (the
    // v1.0 feel the owner asked to keep) and the wall continues straight below
    // them. Shrink the tiles only if the tallest column wouldn't fit under the header.
    let tileW = cols[0].w;
    let tileH = tileW * 0.625;
    const baseline = h - Math.max(24, gap * 1.5);
    const stackH = () => maxCount * tileH + (maxCount - 1) * gap + maxLift * tileH;
    const room = baseline - header - gap;
    if (stackH() > room) { const s = room / stackH(); tileH *= s; tileW *= s; }

    // Slots: planes left → right by x into columns, top → bottom by y inside one
    const sorted = planes.slice().sort((a, b) => a.slot.nx - b.slot.nx);
    layout.land = [];
    let k = 0;
    cols.forEach((col, i) => {
      const group = sorted.slice(k, k + counts[i]).sort((a, b) => b.slot.ny - a.slot.ny);
      k += counts[i];
      const bottom = baseline - lift(i) * tileH; // ragged, wall-like column bottoms
      const cx = col.x + col.w / 2;
      group.forEach((p, r) => {
        const cy = bottom - (group.length - 1 - r) * (tileH + gap) - tileH / 2;
        p.landSlot = layout.land.length;
        layout.land.push({ x: (cx - w / 2) * wpp, y: -(cy - h / 2) * wpp, w: tileW * wpp });
      });
    });

    // The wall starts one gap below the baseline
    setHeroOverlap(h - (baseline + gap));
  }

  function relayout() {
    if (disposed) return;
    const w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h) return;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const maxPx = 2560 * 1440;
    if (w * h * dpr * dpr > maxPx) dpr = Math.sqrt(maxPx / (w * h));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(shared.uRes.value);
    layout.aspect = camera.aspect;
    const hr = hero.getBoundingClientRect();
    const nr = els.name.getBoundingClientRect();
    layout.nameNY = 1 - 2 * ((nr.top + nr.height * 0.5 - hr.top) / hr.height);
    computeLanding(w, h);
    updateMask(hr);
  }

  let roTimer = 0;
  const ro = new ResizeObserver(() => { clearTimeout(roTimer); roTimer = setTimeout(relayout, 120); });
  ro.observe(hero);
  relayout();

  /* ---------- pointer ---------- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const onLeave = () => { pointer.tx = 0; pointer.ty = 0; };
  hero.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerleave', onLeave);

  /* ---------- frame (gsap.ticker, after Lenis) ---------- */
  let time = 0;
  let driftTime = 0;
  function frame(t, deltaMs) {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0, (deltaMs || 16) / 1000)); // clamp after tab switches
    time += dt;
    // Ambient drift (plane float, group sway, vertex wave) runs on its own clock that
    // eases to a stop between 4s and 6s: nothing moves on its own for more than ~5s
    // without a pause control (WCAG 2.2.2). Pointer parallax and takeovers stay live.
    driftTime += dt * (1 - smooth(4, 6, time));
    shared.uTime.value = driftTime;

    if (uploads.length) {
      const p = uploads.shift();
      renderer.initTexture(p.tex);
      arrive(p);
    }

    const land = state.land;
    const still = 1 - smooth(0, 0.6, land); // parallax + drift fade out while landing
    const ease = 1 - Math.exp(-dt * 2.6);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    group.rotation.y = (pointer.x * 0.1 + Math.sin(driftTime * 0.07) * 0.04) * still;
    group.rotation.x = pointer.y * 0.06 * still;
    camera.position.x = pointer.x * 0.3 * still;
    camera.position.y = -pointer.y * 0.18 * still;
    camera.lookAt(0, 0, -4 * still);

    shared.uTextLevel.value = lerp(TEXT_LEVEL, 1, smooth(0.1, 0.7, state.copyOut));
    shared.uVig.value = 1 - smooth(0.05, 0.5, land);

    // landing stagger per grid slot, derived from the plane count
    const lastSlot = Math.max(1, planes.length - 1);
    const stagger = Math.min(LAND_STAGGER, LAND_SPREAD / lastSlot);
    const landSpan = 1 - lastSlot * stagger; // each plane's own landing window

    const aspectW = Math.min(layout.aspect, 1.9);
    const viewW0 = 2 * halfTan * CAM_Z * aspectW; // visible width at z = 0 (capped)
    const focusZ = 3;
    const focusDist = CAM_Z - focusZ;
    const focusW = 0.42 * 2 * halfTan * focusDist * layout.aspect;
    const focusY = layout.nameNY * halfTan * focusDist;

    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      if (!p.mesh.visible) continue;
      const s = p.slot;
      const dist0 = CAM_Z - s.z;
      const hh = halfTan * dist0, hw = hh * layout.aspect;
      // per-plane landing progress, staggered by grid slot
      const lt = clamp01((land - p.landSlot * stagger) / landSpan);
      const lp = easeInOut(lt);
      const calm = (1 - p.focus * 0.85) * (1 - lp);
      const ie = Math.max(p.intro, lp);

      let x = s.nx * hw + Math.sin(driftTime * p.f1 + p.p1) * p.ax * calm;
      let y = s.ny * hh + Math.cos(driftTime * p.f2 + p.p2) * p.ay * calm;
      let z = s.z + Math.sin(driftTime * p.f3 + p.p3) * p.az * calm;
      // intro: bloom out of the deep centre
      const spread = 0.35 + 0.65 * ie;
      x *= spread; y *= spread; z -= (1 - ie) * 26;
      // takeover: glide to the centre of the name
      const f = p.focus;
      x = lerp(x, 0, f); y = lerp(y, focusY, f); z = lerp(z, focusZ, f);
      let w = lerp(s.w * viewW0, focusW, f);
      // landing: swoop forward, then settle flat into the wall grid
      const L = layout.land[p.landSlot];
      if (L && lp > 0) {
        x = lerp(x, L.x, lp); y = lerp(y, L.y, lp);
        z = lerp(z, 0, lp) + Math.sin(lp * Math.PI) * 2.2;
        w = lerp(w, L.w, lp);
      }

      const h = w * 0.625;
      const pad = w * 0.08;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.set(w + pad * 2, h + pad * 2, 1);
      p.mesh.rotation.set(
        Math.cos(time * 0.23 + p.p2) * 0.04 * calm,
        (s.ry * (1 - f) + Math.sin(time * 0.29 + p.p1) * 0.05 * calm) * (1 - lp),
        s.rz * (1 - f) * (1 - lp),
      );

      const u = p.mat.uniforms;
      const dist = CAM_Z - z;
      const far = clamp01((dist - 10) / 12) * (1 - lp);
      let level = IDLE_LEVEL * (1 - 0.66 * far);
      level *= 1 - 0.72 * state.takeover * (1 - f);
      level = lerp(level, FOCUS_LEVEL, f);
      level = lerp(level, 1, smooth(0.25, 0.85, lt));
      u.uLevel.value = level;
      u.uSat.value = lerp(lerp(lerp(0.92, 0.28, far), 1, f), 1, lp);
      u.uBias.value = far * 3.2 * (1 - f);
      u.uTintAmt.value = 0.16 * f * (1 - lp);
      u.uShadow.value = smooth(0.5, 1, lt);
      u.uSize.value.set(w, h);
      u.uPad.value = pad;
      u.uRadius.value = w * 0.03;
      u.uBend.value = w * (0.05 + 0.02 * Math.sin(driftTime * 0.5 + p.p3)) * (1 - 0.6 * f) * (1 - lp);
      u.uWave.value = w * 0.008 * calm;
      u.uOpacity.value = Math.pow(ie, 1.4) * (1 - smooth(CAM_Z - 4, CAM_Z - 0.9, z));
    }

    renderer.render(scene, camera);
  }

  /* ---------- run only when visible ---------- */
  let inView = true, running = false;
  function sync() {
    const should = !disposed && inView && !document.hidden;
    if (should && !running) { running = true; gsap.ticker.add(frame); }
    else if (!should && running) { running = false; gsap.ticker.remove(frame); }
  }
  const io = new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    sync();
  });
  io.observe(hero);
  document.addEventListener('visibilitychange', sync);
  sync();

  const onContextLost = (e) => { e.preventDefault(); onLost(); };
  canvas.addEventListener('webglcontextlost', onContextLost);

  function focus(index) {
    planes.forEach((p) => {
      const on = !!p.brand && p.brand.index === index;
      gsap.to(p, { focus: on ? 1 : 0, duration: on ? 1.1 : 0.8, ease: 'site.out', overwrite: true });
    });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    running = false;
    gsap.ticker.remove(frame);
    io.disconnect();
    ro.disconnect();
    clearTimeout(roTimer);
    document.removeEventListener('visibilitychange', sync);
    hero.removeEventListener('pointermove', onMove);
    hero.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    planes.forEach((p) => {
      gsap.killTweensOf(p);
      p.mat.dispose();
      if (p.tex) p.tex.dispose(); // material.dispose() does not free textures
      if (p.source && p.source.close) p.source.close();
    });
    geo.dispose();
    maskTex.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    setHeroOverlap(0); // no landed planes any more: the wall goes back to normal flow
  }

  return { focus, relayout, dispose, planes, renderer, layout };
}

function loadSource(url) {
  return fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.status + ' ' + url);
    return r.blob();
  }).then((blob) => {
    if ('createImageBitmap' in window) return createImageBitmap(blob);
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = URL.createObjectURL(blob);
    });
  });
}

// Two-pass box blur on the red channel (the mask is tiny: 96x64)
function blurMask(ctx, w, h, r) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const a = new Float32Array(w * h);
  const tmp = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4];
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0, n = 0;
        for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < w) { s += a[y * w + xx]; n++; } }
        tmp[y * w + x] = s / n;
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0, n = 0;
        for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < h) { s += tmp[yy * w + x]; n++; } }
        a[y * w + x] = s / n;
      }
    }
  }
  for (let i = 0; i < w * h; i++) { const v = a[i]; d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
}
