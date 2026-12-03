/* ==========================================================================
   work.js (owner: work, ES module) — wall, index, hover preview, case drawer.

   1. Data        PROJECTS mirrors assets/work/projects.json (manifest order).
                  theme = the client's AA-checked drawer palette, built from
                  projects.json `palette` (ratios against theme.bg; AA = 4.5
                  body, 3 large display; onAccent against accent):
                    Zebraa          fg 10.53  muted 5.30  display 10.53  onAccent 5.27
                    Sukunj          fg 11.07  muted 7.21  display 5.43   onAccent 6.76
                    Kaavya Store    fg 10.72  muted 6.27  display 8.23   onAccent 9.40
                    Zred            fg 16.57  muted 9.62  display 4.60   onAccent 4.88
                    Kaavya Incense  fg 10.60  muted 7.27  display 3.44   onAccent 5.74
                    Rolzone         fg 12.07  muted 7.60  display 4.14   onAccent 6.33
                    Speakfirst      fg 7.11   muted 5.38  display 4.51   onAccent 7.81
                  display is title / next-project size only. accent is a fill
                  (close button, kicker dot, wipe), never text on bg.
   2. Drawer      native <dialog> in the client's palette. Open: the panel grows
                  out of the clicked row (clip-path) under an accent layer in the
                  client colour, the accent wipes off, content lines rise.
                  Next/prev: cross-wipe in the next client's accent, palette and
                  content swap underneath. Close: reverse clip (0.35s) back into
                  the row. Scroll-scrubbed homepage tour, an "On mobile" phone
                  frame (real 390px capture, also scrubbed), focus trap, Esc
                  (cancel → animate → close), backdrop, arrow keys, focus return.
                  Order: lenis.stop() → showModal() → animate; core.js restarts
                  Lenis when [open] goes away (after focus has returned).
                  window.Site.openCase(slug, originEl).
   3. Delegation  any [data-open-case="<slug>"] on the page opens that case.
   4. Wall        DOM only (no WebGL). JS drift loop at different speeds, boosted
                  by Lenis velocity, velocity skewY (±3°), scroll parallax, tile
                  hover pauses its column, pause/play (WCAG 2.2.2). Mobile: slow
                  drift, no velocity coupling. Editorial line split by lines.
   5. Index       Flip filters, SplitText line reveals, rows via ScrollTrigger
                  .batch(), per-letter wdth wave on names (short text).
   6. Preview     Three.js plane (dynamic import on desktop + fine pointer only,
                  skipped on saveData or deviceMemory < 4), gsap.ticker render
                  with clamped dt, sleeps when idle, textures disposed. DOM card
                  fallback for no WebGL / low-end / reduced motion; inline thumbs
                  on touch (CSS).
   ScrollTriggers created here: 2 (wall) + 1 (index head) + 7 (row batch)
   + 2 (drawer tour + phone screen, only while open).
   Reduced motion: everything static, drawer opens and switches instantly,
   the browser frame and the phone screen scroll natively (focusable
   regions). No GSAP → still works (instant paths).
   ========================================================================== */

const IMG = 'assets/work/';

const PROJECTS = [
  {
    slug: 'zebraa', name: 'Zebraa', industry: 'GaN chargers and cables', type: 'store',
    tags: ['WordPress', 'Elementor', 'WooCommerce'], domain: 'zebraa.teamshriji.com',
    brief: 'Zebraa needed an online store where shoppers could compare GaN chargers and find compatible cables.',
    contribution: 'I built the ATOM range pages and shop layouts in WordPress and WooCommerce, with product specs and a catalogue organised by charger wattage.',
    visitUrl: 'https://zebraa.co.in/',
    visitNote: 'The current Zebraa site has since been rebuilt. This case shows the earlier WordPress version.',
    palette: ['#b9865b', '#fac0b2', '#8fa577'],
    theme: { bg: '#FAC0B2', fg: '#2B1A10', muted: '#6B4433', display: '#2B1A10', accent: '#B9865B', onAccent: '#2B1A10' },
    full: { w: 1200, h: 2733, alt: 'Full Zebraa homepage: the GenZ hero, ATOM series cards for the 65W, 45W, 30W and 20W GaN chargers in tan, pink, grey and sage, large charger specification tiles, a braided cable banner and a dark footer.' },
    pages: [
      { file: 'page-1.jpg', w: 1600, h: 1300, label: 'ATOM 20W charger page', alt: 'Zebraa ATOM 20W GaN charger page with an Overview and Buy Now bar, a close-up of a hand holding the white charger, and five brown-captioned tiles for design, elegance, size, speed and GaN technology.' },
      { file: 'page-2.jpg', w: 1600, h: 1200, label: 'Shop page', alt: 'Zebraa shop page with a tan \'45w ATOM Series, 50% charging in 30 minutes\' banner, four safety feature cards and a grid of white chargers with mint-green braided cables, struck-through prices and sale badges.' }
    ],
    mobile: { w: 600, h: 2400, alt: 'Zebraa homepage on a phone: a centred zebraa logo with menu and account icons, a rounded search bar, the GenZ hero photo, the ATOM series charger cards in two columns and the first specification tile.' }
  },
  {
    slug: 'sukunj', name: 'Sukunj', industry: 'Designer sarees', type: 'store',
    tags: ['Shopify'], domain: 'sukunj.in',
    brief: 'Sukunj needed an online store for designer sarees that shoppers could browse by occasion and collection.',
    contribution: 'I customised the Shopify theme, including the homepage banner slider, and laid out the occasion collections and saree product pages.',
    visitUrl: 'https://sukunj.in/',
    palette: ['#2a3730', '#d8a240', '#6b2638'],
    theme: { bg: '#2A3730', fg: '#F7F1E6', muted: '#CFC4AE', display: '#D8A240', accent: '#D8A240', onAccent: '#1E2621' },
    full: { w: 1200, h: 5625, alt: 'Full Sukunj homepage: the saree hero, a fabric name marquee, product rows, Shop by Occasion cards, video reels, a New Arrivals banner and grid, curated occasion collections, a Hindi collection banner, the brand story, a review and FAQs.' },
    pages: [
      { file: 'page-1.jpg', w: 1600, h: 1300, label: 'Banarasi saree product page', alt: 'Sukunj product page for a wine Banarasi silk saree with antique gold zari, with a large model photo and gallery on the left and the price, gold Add to cart and Buy now buttons and detail accordions on the right.' },
      { file: 'page-2.jpg', w: 1600, h: 1200, label: 'Best sellers collection', alt: 'Sukunj Best Sellers collection page on cream with a short intro, a filter sidebar for availability and price, and a four-column grid of models in red, grey, lilac and green sarees with prices.' }
    ],
    mobile: { w: 600, h: 2400, alt: 'Sukunj homepage on a phone: a cream announcement bar, the gold Sukunj logo between menu, search, account and bag icons, the \'Nazakat\' saree hero slide, a dark green fabric marquee and saree product cards.' }
  },
  {
    slug: 'kaavya-store', name: 'Kaavya Store', industry: 'Incense online store', type: 'store',
    tags: ['Shopify'], domain: 'kaavyastore.com',
    brief: 'Kaavya Store needed a retail storefront for its charcoal-free incense and bambooless dhoop ranges.',
    contribution: 'I customised the Shopify homepage banner and laid out the collection and product pages, with room for ratings, product details and delivery information.',
    visitUrl: 'https://kaavyastore.com/',
    palette: ['#fec657', '#d4b37e', '#9b6f50'],
    theme: { bg: '#FEC657', fg: '#2A1A0E', muted: '#5C3D1E', display: '#4A2A12', accent: '#3A2312', onAccent: '#FEC657' },
    full: { w: 1200, h: 4976, alt: 'Full Kaavya Store homepage: the charcoal-free hero, a tan Why choose Kaavya band, category cards, a product carousel, rows of dhoop stick jars on coloured backdrops, a Devanagari marquee, combo offers, a dark smoke banner, the brand story, reviews and footer.' },
    pages: [
      { file: 'page-1.jpg', w: 1600, h: 1300, label: 'Bamboo-Less collection page', alt: 'Kaavya Store Bamboo-Less collection page with a dark banner of colourful dhoop stick jars and lavender reading \'India\'s Finest Bamboo-Less incense\', above a five-column grid of tan product cards with ratings and prices.' },
      { file: 'page-2.jpg', w: 1600, h: 1200, label: 'Lobaan Shuddhi product page', alt: 'Kaavya Store product page for Lobaan Shuddhi bambooless dhoop sticks, with the jar photographed on olive green beside a smoking holder, a yellow Add to cart button, description accordions, delivery notes and payment logos.' }
    ],
    mobile: { w: 600, h: 2400, alt: 'Kaavya Store homepage on a phone: a mustard \'Charcoal Free\' bar, the Kaavya Incense logo, a \'Switch to Bambooless, 15% off\' hero slide with incense jars, an eight-icon Why choose Kaavya band and category cards.' }
  },
  {
    slug: 'zred', name: 'Zred', industry: 'Audio and mobile accessories', type: 'store',
    tags: ['WordPress', 'Elementor', 'WooCommerce'], domain: 'zred.co.in',
    brief: 'Zred needed an online catalogue for earbuds, neckbands, chargers and power banks.',
    contribution: 'I built the WordPress and WooCommerce shop layouts, with category shortcuts, sale prices and product pages that bring key specifications forward.',
    visitUrl: 'https://zred.co.in/',
    palette: ['#f50004', '#000000', '#f6e9d9'],
    theme: { bg: '#0A0A0A', fg: '#F6E9D9', muted: '#BFB3A5', display: '#F50004', accent: '#F50004', onAccent: '#000000' },
    full: { w: 1200, h: 3640, alt: 'Full Zred homepage: the earbuds hero, Shop by Category circles, a trending grid of power banks and chargers with sale prices, a dark neckband banner, data cables, a Why Zred section, customer reviews and a dark footer.' },
    pages: [
      { file: 'page-1.jpg', w: 1600, h: 1200, label: 'Power 80 charger product page', alt: 'Zred Power 80 Charger product page with a white charger on a warm spotlit backdrop, the sale price in red and a highlights list, above a \'You\'ll Love These Too\' row of chargers and earbuds.' },
      { file: 'page-2.jpg', w: 1600, h: 1300, label: 'Shop page', alt: 'Zred shop page with a four-column grid of earbuds, neckbands, chargers and red and white data cables on light grey cards, each with a sale badge, a struck-through price and a red offer price.' }
    ],
    mobile: { w: 600, h: 2400, alt: 'Zred homepage on a phone: the ZRED logo with menu and account icons, a rounded search bar, a dark \'Wireless Freedom\' neckband banner, Shop by Category icons and a two-column grid of power banks with sale prices.' }
  },
  {
    slug: 'kaavya-incense', name: 'Kaavya Incense', industry: 'Incense brand and wholesale', type: 'wholesale',
    tags: ['WordPress', 'Elementor', 'WooCommerce', 'Razorpay'], domain: 'kaavyaincense.com',
    brief: 'Kaavya Incense needed a wholesale site where retailers could browse offer packs and learn how to become a dealer.',
    contribution: 'I built the WooCommerce category and product pages, including layouts for retailer pricing and margin tables, plus a dealer section.',
    visitUrl: 'https://kaavyaincense.com/',
    palette: ['#e86918', '#7a4831', '#efe6d7'],
    theme: { bg: '#5A3020', fg: '#FFF8EE', muted: '#E3CDB4', display: '#E86918', accent: '#E86918', onAccent: '#1E0F06' },
    full: { w: 1200, h: 3854, alt: 'Full Kaavya Incense homepage: the scheme banner, arched cards for agarbatti, dhoop sticks, cones and sambrani cups, a product carousel with tiered prices, a dark brand story band, offer banners, reviews, a Become a Kaavya Dealer section and a brown footer.' },
    pages: [
      { file: 'page-1.jpg', w: 1600, h: 1200, label: 'Kacha Bella agarbatti product page', alt: 'Kaavya Incense product page for Kacha Bella box agarbatti, with a dark candlelit product photo, a retailer table of buy price, selling price and margin, brown Add to cart and Buy now buttons, and a review form.' },
      { file: 'page-2.jpg', w: 1600, h: 1300, label: 'Agarbatti category page', alt: 'Kaavya Incense Agarbatti category page with a sunlit beige banner of incense sticks in a vase, above a four-column grid of offer packs and boxed agarbatti with tiered prices and brown Add to cart buttons.' }
    ],
    mobile: { w: 600, h: 2400, alt: 'Kaavya Incense homepage on a phone: the orange Kaavya logo with menu and cart, a rounded search bar, the \'Buy more, save more\' banner, then \'Fragrance for Every Puja & Every Home\' with arched agarbatti and dhoop stick cards.' }
  },
  {
    slug: 'rolzone', name: 'Rolzone', industry: 'Phones, accessories and apparel marketplace', type: 'marketplace',
    tags: ['WordPress', 'Elementor', 'WooCommerce', 'Dokan'], domain: 'rolzone.in',
    brief: 'Rolzone needed a marketplace that made it easy to browse phones, accessories and apparel by category.',
    contribution: 'I built WooCommerce storefront layouts with category navigation, filtered listings and product pages for the marketplace.',
    visitUrl: 'https://rolzone.in/',
    palette: ['#043376', '#d18726', '#f0f5f9'],
    theme: { bg: '#043376', fg: '#FFFFFF', muted: '#C2CEE3', display: '#D18726', accent: '#D18726', onAccent: '#0D1326' },
    full: { w: 1200, h: 3539, alt: 'Full Rolzone homepage: the charger hero, navy category icons, a scrolling category strip, trending phones and chargers, dark audio promo tiles, TWS earbuds, a festive Smart Surprises banner, party speakers, product spotlight cards and a dark footer.' },
    pages: [
      { file: 'page-1.jpg', w: 1600, h: 1200, label: 'Texllo 33W charger product page', alt: 'Rolzone product page for the Texllo 33W charger TXD 818, with a large white charger photo and thumbnails, the price, highlights, Add to cart and blue Buy it now buttons, and a description tab panel.' },
      { file: 'page-2.jpg', w: 1600, h: 1300, label: 'Keypad phones category page', alt: 'Rolzone Keypad Phone category page with a filter sidebar for price and categories beside a three-column grid of feature phones on light grey cards, each with a struck-through price and a blue Select options button.' }
    ],
    mobile: { w: 600, h: 2400, alt: 'Rolzone homepage on a phone: a navy offer bar and header with the Rolzone logo and search, a Coolpad smartphone banner, round navy category icons, a Smartphones marquee and trending phone cards with prices.' }
  },
  {
    slug: 'speakfirst', name: 'Speakfirst', industry: 'Online spoken English classes', type: 'business',
    tags: ['WordPress', 'Elementor'], domain: 'speakfirst.in',
    brief: 'Speakfirst needed a website where parents and adults could compare spoken English programmes and enquire about classes.',
    contribution: 'I built the Elementor course layouts and placed call-back forms and demo-class links so visitors could enquire from the relevant page.',
    visitUrl: 'https://speakfirst.in/',
    palette: ['#264fbf', '#253165', '#ffc600'],
    theme: { bg: '#264FBF', fg: '#FFFFFF', muted: '#D6E0FA', display: '#FFC600', accent: '#FFC600', onAccent: '#253165' },
    full: { w: 1200, h: 2706, alt: 'Full Speakfirst homepage: the hero, four program cards for kids, adults, one-to-one and public speaking, a Why choose Speakfirst panel, five steps to start, student video reviews, a blue stats bar, a FAQ grid and a white footer.' },
    pages: [
      { file: 'page-1.jpg', w: 1600, h: 1300, label: 'Course for kids page', alt: 'Speakfirst Spoken English Course for Kids page with a girl using a phone on a lined-notebook background, a \'Register to get a Call Back\' form, a grey course details bar and lists of what children learn.' },
      { file: 'page-2.jpg', w: 1600, h: 1200, label: 'Online spoken English course page', alt: 'Speakfirst Online Spoken English course page with a black-and-white hero of a man speaking at a microphone and the line \'Do you speak English?\', above an enquiry form and course introduction text.' }
    ],
    mobile: { w: 600, h: 2400, alt: 'Speakfirst homepage on a phone: the blue logo and menu, a Live Online Classes tag, the \'Online Spoken English Classes\' headline, the girl with headphones at a laptop, feature points and blue demo class and WhatsApp buttons.' }
  }
];

/* Drawer "Type" (judged from the screenshots and evidence; not a filter). */
const TYPE_LABEL = { store: 'Online store', wholesale: 'Wholesale store', marketplace: 'Multi-vendor marketplace', business: 'Business website' };
/* Filters are platforms. A row's data-group lists every filter it belongs to
   (WooCommerce runs on WordPress, so those rows carry both). See the mapping
   comment above .filters in index.html. */
const FILTER_LABEL = { shopify: 'built on Shopify', wordpress: 'built on WordPress', woocommerce: 'built with WooCommerce' };
const inFilter = (row, key) => key === 'all' || (row.dataset.group || '').split(/\s+/).includes(key);
const THEME_VARS = { bg: '--c-bg', fg: '--c-fg', muted: '--c-muted', display: '--c-display', accent: '--c-accent', onAccent: '--c-on-accent' };
const bySlug = Object.fromEntries(PROJECTS.map((p) => [p.slug, p]));

/* ---------- helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pad2 = (n) => String(n).padStart(2, '0');
const afterLayout = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));

const Site = window.Site || (window.Site = {});
const MQ = Site.MQ || {
  motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)',
  desktop: '(min-width: 900px)', mobile: '(max-width: 899px)', finePointer: '(hover: hover) and (pointer: fine)'
};
const gsap = window.gsap || null;
const ST = window.ScrollTrigger || null;
const Split = window.SplitText || null;
const Flip = window.Flip || null;
const reduceMQ = window.matchMedia(MQ.reduce);
const canAnimate = () => !!gsap && !reduceMQ.matches;
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';
const isFocusable = (el) => !!(el && el.nodeType === 1 && typeof el.focus === 'function' && el.matches(FOCUSABLE));

/* shared between modules */
let hidePreview = () => {};
let previewFocus = () => {};
let resetFilter = () => {};
let quietFocus = false; // true while the drawer hands focus back (native restore + ours)

/* ==========================================================================
   2. Case drawer
   ========================================================================== */
const dialog = $('#case');
const sheet = $('#case-sheet');
const caseBody = $('#case-body');
const caseBar = dialog && $('.case__bar', dialog);
const prevBtn = dialog && $('[data-case="prev"]', dialog);
const nextBtn = dialog && $('[data-case="next"]', dialog);
const countEl = $('#case-count');
const wipe = dialog && $('.case__wipe', dialog);

let current = null;
let lastFocus = null;
let focusOverride = null;
let closing = false;
let openTl = null;
let closeTl = null;
let switchTl = null;
let contentTl = null;
let themeTween = null;
let titleSplit = null;
let tour = null;

function rowsNow() { return $$('#project-list .row'); }
function rowFor(slug) { return rowsNow().find((r) => r.dataset.slug === slug && !r.hidden) || null; }

function navOrder() {
  const visible = rowsNow().filter((r) => !r.hidden).map((r) => r.dataset.slug);
  return visible.includes(current) ? visible : PROJECTS.map((p) => p.slug);
}
let pendingSlug = null; // target of a cross-wipe still in flight (rapid arrow presses)
function neighbour(delta) {
  const order = navOrder();
  const i = order.indexOf(pendingSlug || current);
  return order[(i + delta + order.length) % order.length];
}

/* The drawer title is as big as the longest word allows: about 0.76em per
   letter at wdth 125 / weight 900 (measured: a 12-letter word = 8.2em). */
function titleFit(name) {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  return Math.max(5.5, longest * 0.76).toFixed(2);
}

function template(p, next, motion) {
  const view = motion
    ? '<div class="browser__view">'
    : `<div class="browser__view" tabindex="0" role="region" aria-label="Full ${esc(p.name)} homepage, scrollable">`;
  const pages = p.pages.length
    ? `<section class="case__pages" aria-labelledby="case-pages-title">
         <h3 class="case__h3" id="case-pages-title">Inside pages</h3>
         <div class="case__pages-list">
           ${p.pages.map((pg) => `<figure class="case__page"><img src="${IMG}${p.slug}/${pg.file}" alt="${esc(pg.alt)}" width="${pg.w}" height="${pg.h}" loading="lazy" decoding="async"><figcaption>${esc(pg.label)}</figcaption></figure>`).join('')}
         </div>
       </section>`
    : `<section class="case__pages" aria-labelledby="case-pages-title">
         <h3 class="case__h3" id="case-pages-title">Inside pages</h3>
         <p class="case__note">Only the homepage was captured for this project.</p>
       </section>`;
  // On mobile: the real 390px phone capture in a slim phone frame. Motion: the
  // screen scrubs with the drawer scroll (setupTour); reduced motion: a
  // focusable region that scrolls natively, like the browser frame.
  const screen = motion
    ? '<div class="phone__screen">'
    : `<div class="phone__screen" tabindex="0" role="region" aria-label="${esc(p.name)} homepage on a phone, scrollable">`;
  const mobile = p.mobile
    ? `<section class="case__mobile" aria-labelledby="case-mobile-title">
         <div class="case__mobile-copy">
           <h3 class="case__h3" id="case-mobile-title">On mobile</h3>
           <p class="case__mobile-text">The top of the same homepage on a phone, captured 390px wide.</p>
           <p class="case__hint">${motion ? 'Keep scrolling to move down the phone screen' : 'Scroll inside the phone to see more'}</p>
         </div>
         <figure class="case__phone">
           <div class="phone">
             <span class="phone__speaker" aria-hidden="true"></span>
             ${screen}<img src="${IMG}${p.slug}/mobile.jpg" alt="${esc(p.mobile.alt)}" width="${p.mobile.w}" height="${p.mobile.h}" loading="lazy" decoding="async"></div>
           </div>
         </figure>
       </section>`
    : '';
  const t = next.theme;
  return `
    <header class="case__head">
      <p class="case__kicker" data-reveal>${esc(p.industry)}</p>
      <h2 class="case__title" id="case-title" tabindex="-1" style="--fit:${titleFit(p.name)}"><span class="sr-only">${esc(p.name)}</span><span class="case__title-fx" aria-hidden="true">${esc(p.name)}</span></h2>
      <dl class="case__summary" data-reveal>
        <div><dt>What the client needed</dt><dd>${esc(p.brief)}</dd></div>
        <div><dt>What I did</dt><dd>${esc(p.contribution)}</dd></div>
      </dl>
      <div class="case__visit-row">
        <a class="btn btn--small case__visit" href="${esc(p.visitUrl)}" target="_blank" rel="noopener">Visit live site<span class="sr-only"> (opens in a new tab)</span></a>
        ${p.visitNote ? `<p class="case__visit-note">${esc(p.visitNote)}</p>` : ''}
      </div>
      <dl class="case__meta" data-reveal>
        <div><dt>Platform</dt><dd><ul class="case__tags">${p.tags.map((tag) => `<li>${esc(tag)}</li>`).join('')}</ul></dd></div>
        <div><dt>Domain</dt><dd>${esc(p.domain)}</dd></div>
        <div><dt>Type</dt><dd>${esc(TYPE_LABEL[p.type])}</dd></div>
        <div><dt>Brand colours</dt><dd><span class="case__swatches" aria-hidden="true">${p.palette.map((c) => `<i style="--c:${c}"></i>`).join('')}</span><span class="sr-only">${p.palette.map((c) => c.toUpperCase()).join(', ')}</span></dd></div>
      </dl>
    </header>
    <section class="case__tour" aria-labelledby="case-tour-title" data-reveal>
      <div class="case__tour-head">
        <h3 class="case__h3" id="case-tour-title">Full homepage</h3>
        <p class="case__hint">${motion ? 'Keep scrolling to move through the whole page' : 'Scroll inside the frame to see all of it'}</p>
      </div>
      <div class="case__tour-track">
        <figure class="case__frame">
          <div class="browser">
            <div class="browser__bar" aria-hidden="true"><span class="browser__dots"><i></i><i></i><i></i></span><span class="browser__url">${esc(p.domain)}</span></div>
            <span class="browser__progress" aria-hidden="true"><i></i></span>
            ${view}<img src="${IMG}${p.slug}/full.jpg" alt="${esc(p.full.alt)}" width="${p.full.w}" height="${p.full.h}" decoding="async"></div>
          </div>
        </figure>
      </div>
    </section>
    ${mobile}
    ${pages}
    <footer class="case__foot">
      <button class="case__next" type="button" data-case="next-big" style="--n-bg:${t.bg};--n-fg:${t.fg};--n-muted:${t.muted};--n-display:${t.display}">
        <span class="case__next-text"><span class="case__next-label">Next project</span><span class="case__next-name">${esc(next.name)}</span></span>
        <img class="case__next-thumb" src="${IMG}${next.slug}/thumb/cover.jpg" alt="" width="640" height="400" loading="lazy" decoding="async">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
      </button>
      <a class="case__all" href="#work" data-case="all">All work (${PROJECTS.length})</a>
    </footer>`;
}

function applyTheme(theme, animate) {
  const vars = {};
  Object.keys(THEME_VARS).forEach((k) => { vars[THEME_VARS[k]] = theme[k]; });
  if (themeTween) { themeTween.kill(); themeTween = null; }
  if (animate && canAnimate()) {
    themeTween = gsap.to(dialog, { ...vars, duration: 0.75, ease: 'site.inOut' });
  } else {
    Object.keys(vars).forEach((k) => dialog.style.setProperty(k, vars[k]));
  }
}

function killContent() {
  if (contentTl) { contentTl.kill(); contentTl = null; }
  if (titleSplit) { titleSplit.revert(); titleSplit = null; }
  killTour();
}

function render(slug, switching) {
  const p = bySlug[slug];
  current = slug;
  const next = bySlug[neighbour(1)];
  const prev = bySlug[neighbour(-1)];
  const motion = canAnimate();
  killContent();
  dialog.classList.toggle('is-static', !motion);
  caseBody.innerHTML = template(p, next, motion);
  // Count within the order Previous/Next actually walk (the filtered list when a filter is on)
  const order = navOrder();
  if (countEl) countEl.textContent = `${pad2(order.indexOf(slug) + 1)} / ${pad2(order.length)}`;
  prevBtn.setAttribute('aria-label', `Previous project: ${prev.name}`);
  nextBtn.setAttribute('aria-label', `Next project: ${next.name}`);
  sheet.scrollTop = 0;
  applyTheme(p.theme, switching);
}

/* Stagger the content in: title lines rise out of their masks, then the rest. */
function contentIn() {
  if (contentTl) contentTl.kill();
  if (titleSplit) { titleSplit.revert(); titleSplit = null; }
  const tl = gsap.timeline();
  const fx = $('.case__title-fx', caseBody);
  if (Split && fx) {
    titleSplit = Split.create(fx, { type: 'lines', mask: 'lines', aria: 'none', linesClass: 'case__ln' });
    tl.from(titleSplit.lines, { yPercent: 105, duration: 1, stagger: 0.09, ease: 'site.out' }, 0);
  }
  tl.from($$('[data-reveal]', caseBody), { y: 36, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'site.out', clearProps: 'transform,opacity,visibility' }, 0.08);
  tl.eventCallback('onComplete', () => { if (titleSplit) { titleSplit.revert(); titleSplit = null; } contentTl = null; });
  contentTl = tl;
  return tl;
}

/* Clip rectangle (relative to the sheet) that the reveal grows from. */
function clipFrom(origin) {
  const d = dialog.getBoundingClientRect();
  const W = d.width;
  const H = d.height;
  const r = origin && origin.getBoundingClientRect ? origin.getBoundingClientRect() : null;
  if (r && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) {
    const t = clamp(r.top - d.top, 0, H - 2);
    const b = clamp(d.bottom - r.bottom, 0, H - t - 2);
    let l = clamp(r.left - d.left, 0, W);
    let rr = clamp(d.right - r.right, 0, W);
    if (W - l - rr < 48) { l = 0; rr = 0; } // origin outside the sheet: full-width band
    return `inset(${t}px ${rr}px ${b}px ${l}px round 14px)`;
  }
  return `inset(0px 0px 0px ${W}px round 0px)`; // from the right edge
}

const WIPE_HIDDEN = 'inset(0% 0% 0% 100%)';
const WIPE_FULL = 'inset(0% 0% 0% 0%)';
const WIPE_GONE = 'inset(0% 100% 0% 0%)';

/* Open: the panel grows out of the row under the client's accent, the accent
   wipes off to reveal the panel in the client's background, content rises. */
function playOpen(origin) {
  if (!canAnimate()) { dialog.classList.add('is-in'); return; }
  gsap.set(dialog, { clipPath: clipFrom(origin) });
  if (wipe) gsap.set(wipe, { clipPath: WIPE_FULL });
  requestAnimationFrame(() => dialog.classList.add('is-in'));
  openTl = gsap.timeline({ onComplete: () => { gsap.set(dialog, { clearProps: 'clipPath' }); openTl = null; } });
  openTl.to(dialog, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 0.8, ease: 'site.inOut' }, 0);
  if (wipe) openTl.to(wipe, { clipPath: WIPE_GONE, duration: 0.7, ease: 'site.inOut' }, 0.34).set(wipe, { clipPath: WIPE_HIDDEN });
  if (caseBar) openTl.from(caseBar.children, { opacity: 0, y: -10, duration: 0.6, stagger: 0.06, ease: 'site.out', clearProps: 'opacity,visibility,transform' }, 0.55);
  openTl.add(contentIn(), 0.5);
}

function openCase(slug, origin, opts = {}) {
  if (!dialog || !bySlug[slug]) return;
  hidePreview(true);
  if (closing) {
    if (closeTl) closeTl.kill();
    closeTl = null;
    closing = false;
    if (gsap) gsap.set([dialog, sheet], { clearProps: 'clipPath,opacity,visibility,transform' });
    dialog.classList.add('is-in');
  }
  if (dialog.open) { switchTo(slug, true); return; }
  const ret = opts.returnFocus || origin;
  lastFocus = isFocusable(ret) ? ret : document.activeElement;
  focusOverride = null;
  render(slug, false);
  if (Site.lenis) Site.lenis.stop(); // core.js also syncs this on [open]
  dialog.showModal();
  document.documentElement.classList.add('has-modal');
  playOpen(origin);
  $('#case-title', dialog).focus({ preventScroll: true });
  afterLayout(setupTour);
}

/* Next / previous: a cross-wipe in the next client's accent covers the panel,
   palette and content swap underneath, the wipe leaves, content rises. */
function switchTo(slug, focusTitle) {
  pendingSlug = slug;
  const swap = () => {
    pendingSlug = null;
    render(slug, false);
    if (focusTitle) $('#case-title', dialog).focus({ preventScroll: true });
    afterLayout(setupTour);
  };
  if (!canAnimate() || !wipe) { swap(); return; }
  if (switchTl) switchTl.kill();
  gsap.set(wipe, { backgroundColor: bySlug[slug].theme.accent });
  switchTl = gsap.timeline({ onComplete: () => { switchTl = null; gsap.set(wipe, { clearProps: 'backgroundColor' }); } });
  switchTl.to(wipe, { clipPath: WIPE_FULL, duration: 0.36, ease: 'site.inOut' })
    .add(swap)
    .to(wipe, { clipPath: WIPE_GONE, duration: 0.55, ease: 'site.inOut' }, '+=0.04')
    .add(() => contentIn(), '<0.12')
    .set(wipe, { clipPath: WIPE_HIDDEN });
}

function finishClose() {
  killContent();
  if (openTl) { openTl.kill(); openTl = null; }
  if (switchTl) { switchTl.kill(); switchTl = null; }
  pendingSlug = null;
  if (wipe && gsap) gsap.set(wipe, { clearProps: 'clipPath,backgroundColor' });
  quietFocus = true;
  if (dialog.open) dialog.close();
  closing = false;
  closeTl = null;
  if (gsap) gsap.set([dialog, sheet], { clearProps: 'clipPath,opacity,visibility,transform' });
  document.documentElement.classList.remove('has-modal');

  let target = focusOverride;
  if (!target) {
    const row = rowFor(current);
    const fromRow = lastFocus && lastFocus.classList && lastFocus.classList.contains('row__open');
    if (fromRow && row) target = $('.row__open', row);
    else if (lastFocus && lastFocus !== document.body && document.contains(lastFocus)) target = lastFocus;
  }
  if (target) target.focus({ preventScroll: true });
  quietFocus = false;
  hidePreview(true);
  if (target && target.classList.contains('row__open')) previewFocus(target);
  if (focusOverride) {
    const el = focusOverride;
    requestAnimationFrame(() => {
      if (Site.scrollTo) Site.scrollTo(el, { offset: -(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72) - 24 });
      else el.scrollIntoView({ block: 'start' });
    });
  }
  focusOverride = null;
}

function closeCase() {
  if (!dialog || !dialog.open || closing) return;
  closing = true;
  dialog.classList.remove('is-in');
  if (!canAnimate()) { finishClose(); return; }
  if (openTl) openTl.progress(1);
  if (switchTl) switchTl.progress(1);
  const row = rowFor(current);
  const target = row ? $('.row__inner', row) : null;
  const to = clipFrom(target);
  // reverse wipe back into the row (or the right edge), 0.35s
  closeTl = gsap.timeline({ onComplete: finishClose });
  closeTl.to(sheet, { autoAlpha: 0, duration: 0.18, ease: 'site.inOut' }, 0)
    .fromTo(dialog, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: to, duration: 0.35, ease: 'site.inOut' }, 0);
}

function go(delta, keepFocus) {
  if (closing) return;
  const hadFocusInBody = caseBody.contains(document.activeElement);
  // prev/next buttons keep focus; from inside the content (e.g. "Next project") focus moves to the new title
  switchTo(neighbour(delta), !keepFocus || hadFocusInBody);
}

/* Homepage tour: the frame sticks; the screenshot travels with the drawer scroll. */
const TOUR_RATIO = 1.6; // screenshot px per scrolled px
function killTour() {
  if (!tour) return;
  if (ST) ST.removeEventListener('refreshInit', tour.size);
  [tour.tween, tour.phone].forEach((tw) => { if (tw) { if (tw.scrollTrigger) tw.scrollTrigger.kill(); tw.kill(); } });
  if (tour.track) tour.track.style.height = '';
  tour = null;
}
function setupTour() {
  killTour();
  if (!dialog.open || !canAnimate() || !ST) return;
  const track = $('.case__tour-track', caseBody);
  const frame = $('.case__frame', caseBody);
  const view = $('.browser__view', caseBody);
  const img = view && $('img', view);
  const prog = $('.browser__progress i', caseBody);
  if (!track || !frame || !img) return;
  const range = () => Math.max(0, img.offsetHeight - view.clientHeight);
  const stickyTop = () => parseFloat(getComputedStyle(frame).top) || 0;
  const size = () => { track.style.height = `${Math.round(frame.offsetHeight + range() / TOUR_RATIO)}px`; };
  size();
  const tween = gsap.fromTo(img, { y: 0 }, {
    y: () => -range(),
    ease: 'none',
    scrollTrigger: {
      trigger: track,
      scroller: sheet,
      start: () => `top top+=${stickyTop()}`,
      end: () => `bottom top+=${stickyTop() + frame.offsetHeight}`,
      scrub: 0.5,
      invalidateOnRefresh: true,
      onUpdate: (self) => { if (prog) prog.style.transform = `scaleX(${self.progress.toFixed(4)})`; }
    }
  });
  // On mobile: the phone screen moves down the capture while the phone
  // crosses the drawer (from 85% to 15% of the sheet height).
  const screen = $('.phone__screen', caseBody);
  const shot = screen && $('img', screen);
  const phone = shot ? gsap.fromTo(shot, { y: 0 }, {
    y: () => -Math.max(0, shot.offsetHeight - screen.clientHeight),
    ease: 'none',
    scrollTrigger: { trigger: screen, scroller: sheet, start: 'top 85%', end: 'bottom 15%', scrub: 0.5, invalidateOnRefresh: true }
  }) : null;
  tour = { tween, phone, track, size };
  ST.addEventListener('refreshInit', size);
}

function initDrawer() {
  if (!dialog || !sheet || !caseBody) return;

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) { closeCase(); return; }
    const ctl = e.target.closest('[data-case]');
    if (!ctl) return;
    const action = ctl.dataset.case;
    if (action === 'close') closeCase();
    else if (action === 'prev') go(-1, true);
    else if (action === 'next') go(1, true);
    else if (action === 'next-big') go(1, false);
    else if (action === 'all') {
      e.preventDefault();
      resetFilter();
      focusOverride = $('#work-title');
      closeCase();
    }
  });

  // Esc animates out instead of the instant native close.
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeCase(); });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1, true);
      return;
    }
    if (e.key !== 'Tab') return;
    const focusables = $$(FOCUSABLE, dialog).filter((el) => !el.disabled && el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !dialog.contains(active) || active === $('#case-title', dialog))) {
      if (active === $('#case-title', dialog)) return; // let Shift+Tab from the title go to the bar naturally
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault(); first.focus();
    }
  });

  // Safety net if the dialog is closed by other means (e.g. a forced Esc).
  dialog.addEventListener('close', () => {
    dialog.classList.remove('is-in');
    document.documentElement.classList.remove('has-modal');
    if (closing || closeTl) return;
    killContent();
    if (switchTl) { switchTl.kill(); switchTl = null; }
    if (gsap) gsap.set([dialog, sheet], { clearProps: 'clipPath,opacity,visibility,transform' });
    if (gsap && wipe) gsap.set(wipe, { clearProps: 'clipPath,backgroundColor' });
  });

  Site.openCase = (slug, originEl) => openCase(slug, originEl || null);
}

/* ==========================================================================
   3. Page-wide [data-open-case] delegation (capture, so core's anchor
      handler sees defaultPrevented and leaves the scroll alone).
   ========================================================================== */
function initDelegation() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('[data-open-case]');
    if (!el || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const slug = el.getAttribute('data-open-case');
    if (!bySlug[slug]) return;
    e.preventDefault();
    openCase(slug, el);
  }, true);
}

/* ==========================================================================
   4. Wall
   ========================================================================== */
function initWall() {
  const wall = $('#wall');
  if (!wall) return;
  const colsWrap = $('.wall__cols', wall);
  const cols = $$('.wall__col', wall);
  const toggle = $('#wall-toggle');
  const line = $('.wall__line', wall);
  const lineText = line && $('.wall__text', line);
  let userPaused = false;

  // Images: everything ships lazy; upgrade the displayed columns once the wall
  // is near (native lazy-loading is unreliable inside moving, masked columns).
  const loadVisible = () => cols.forEach((col) => {
    if (getComputedStyle(col).display === 'none') return;
    $$('img[loading="lazy"]', col).forEach((img) => { img.loading = 'eager'; });
  });
  let near = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries, io) => {
      if (entries.some((en) => en.isIntersecting)) { near = true; loadVisible(); io.disconnect(); }
    }, { rootMargin: '120% 0px' }).observe(wall);
  } else { near = true; loadVisible(); }
  window.addEventListener('resize', () => { if (near) loadVisible(); }, { passive: true });

  // Mouse users can click a screenshot to open its case (the index is the keyboard route).
  colsWrap.addEventListener('click', (e) => {
    const tile = e.target.closest('.tile');
    if (tile && bySlug[tile.dataset.slug]) openCase(tile.dataset.slug, tile);
  });

  const setPaused = (paused) => {
    userPaused = paused;
    wall.classList.toggle('is-paused', paused);
    if (!toggle) return;
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play the moving screenshots' : 'Pause the moving screenshots');
    const txt = $('.wall-toggle__text', toggle);
    if (txt) txt.textContent = paused ? 'Play' : 'Pause';
  };
  if (toggle) toggle.addEventListener('click', () => setPaused(!userPaused));

  if (!Site.mm || !gsap) return;

  Site.mm.add({ motion: MQ.motion, mobile: MQ.mobile }, (ctx) => {
    if (!ctx.conditions.motion) { if (toggle) toggle.hidden = true; return undefined; }
    if (toggle) toggle.hidden = false;
    wall.classList.add('is-live');

    const PAR = [0.15, -0.09, 0.21, -0.07, 0.17]; // parallax travel, fraction of wall height
    const SKEW = [1, 0.82, 1.12, 0.88, 1.04];
    let cs = [];
    let clones = [];

    const build = () => {
      clones.forEach((c) => c.remove());
      clones = [];
      const wallH = wall.offsetHeight;
      cs = cols.map((col, i) => {
        const track = $('.wall__track', col);
        track.style.transform = '';
        if (getComputedStyle(col).display === 'none') return null;
        const originals = Array.from(track.children);
        const setH = track.offsetHeight; // n × (tile + gap)
        if (!setH) return null;
        const par = Math.abs(PAR[i % PAR.length]) * wallH;
        const offset = Math.abs(parseFloat(getComputedStyle(track).marginTop) || 0);
        // shift the loop up by (par + offset) so the top never shows a gap,
        // then add enough copies to cover the bottom
        const shift = -(par + offset);
        const copies = Math.max(1, Math.ceil((wallH + 2 * par + offset) / setH));
        for (let k = 0; k < copies; k += 1) {
          originals.forEach((t) => { const c = t.cloneNode(true); track.appendChild(c); clones.push(c); });
        }
        if (near) $$('img[loading="lazy"]', track).forEach((img) => { img.loading = 'eager'; });
        const dur = parseFloat(col.dataset.dur) || 75;
        const dir = col.dataset.dir === 'up' ? -1 : 1;
        const prevY = cs[i] ? cs[i].y : 0;
        return { col, track, setH, shift, dir, speed: setH / dur, y: prevY % setH, k: SKEW[i % SKEW.length], par: PAR[i % PAR.length], hover: false };
      });
    };
    build();

    // Tile hover pauses its column (mouse only).
    const onOver = (e) => { if (e.pointerType !== 'mouse') return; const col = e.target.closest('.wall__col'); cs.forEach((c) => { if (c) c.hover = c.col === col; }); };
    const onOut = (e) => { if (!e.relatedTarget || !colsWrap.contains(e.relatedTarget)) cs.forEach((c) => { if (c) c.hover = false; }); };
    colsWrap.addEventListener('pointerover', onOver);
    colsWrap.addEventListener('pointerout', onOut);

    // One loop does it all while the wall is on screen: drift at each column's
    // speed, a surge from Lenis velocity, a velocity skew that eases back to
    // rest, scroll parallax per column and the editorial lines drifting apart.
    const coupled = !ctx.conditions.mobile; // phones: slow constant drift only
    let skew = 0;
    let running = false;
    let progress = 0;
    let lineMasks = [];
    const tick = (time, deltaMs) => {
      const dt = Math.min(deltaMs, 64) / 1000;
      const v = coupled && Site.lenis ? Site.lenis.velocity || 0 : 0;
      skew += (clamp(v * 0.12, -3, 3) - skew) * (1 - Math.exp(-dt * 8));
      if (Math.abs(skew) < 0.001) skew = 0;
      const still = userPaused || !!document.querySelector('dialog[open]');
      const boost = still ? 0 : Math.min(Math.abs(v) * 8, 360);
      const wallH = wall.offsetHeight;
      for (let i = 0; i < cs.length; i += 1) {
        const c = cs[i];
        if (!c) continue;
        if (!still && !c.hover) {
          c.y += c.dir * (c.speed + boost) * dt;
          c.y = ((c.y % c.setH) - c.setH) % c.setH; // keep in [-setH, 0]
        }
        const par = c.par * wallH * (1 - 2 * progress);
        c.col.style.transform = `translate3d(0, ${par.toFixed(1)}px, 0)`;
        c.track.style.transform = `translate3d(0, ${(c.shift + c.y).toFixed(2)}px, 0) skewY(${(skew * c.k).toFixed(3)}deg)`;
      }
      for (let i = 0; i < lineMasks.length; i += 1) {
        lineMasks[i].style.transform = `translate3d(${((i % 2 ? -1 : 1) * 7 * (1 - 2 * progress)).toFixed(2)}%, 0, 0)`;
      }
    };
    const start = () => { if (!running) { running = true; gsap.ticker.add(tick); } };
    const stop = () => { if (running) { running = false; gsap.ticker.remove(tick); } };
    tick(0, 0);
    const viewST = ST && ST.create({
      trigger: wall, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => { progress = self.progress; },
      onToggle: (self) => { progress = self.progress; if (self.isActive) start(); else { tick(0, 0); stop(); } }
    });
    if (viewST) { progress = viewST.progress; if (viewST.isActive) start(); }

    let lastW = window.innerWidth;
    let rt = 0;
    const onResize = () => {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(rt);
      rt = setTimeout(() => { build(); tick(0, 0); }, 180);
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Editorial line (split by lines): ink slabs wipe in left to right and the
    // words rise inside them; the loop above drifts the lines apart.
    let lineSplit = null;
    if (Split && lineText) {
      lineSplit = Split.create(lineText, {
        type: 'lines',
        mask: 'lines',
        aria: 'none',
        linesClass: 'wall__ln',
        autoSplit: true,
        onSplit(self) {
          line.classList.add('is-split');
          lineMasks = self.lines.map((l) => l.parentNode);
          const inner = self.lines.map((l) => { const s = document.createElement('span'); s.className = 'wall__ln-in'; while (l.firstChild) s.appendChild(l.firstChild); l.appendChild(s); return s; });
          tick(0, 0);
          const tl = gsap.timeline({ scrollTrigger: { trigger: line, start: 'top 84%', toggleActions: 'play none none reverse' } });
          tl.fromTo(self.lines, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, stagger: 0.13, ease: 'site.inOut' }, 0)
            .from(inner, { yPercent: 105, duration: 0.95, stagger: 0.13, ease: 'site.out' }, 0.22);
          return tl;
        }
      });
    }

    return () => {
      stop();
      colsWrap.removeEventListener('pointerover', onOver);
      colsWrap.removeEventListener('pointerout', onOut);
      cols.forEach((col) => { col.style.transform = ''; });
      lineMasks.forEach((m) => { m.style.transform = ''; });
      window.removeEventListener('resize', onResize);
      if (viewST) viewST.kill();
      clones.forEach((c) => c.remove());
      cs.forEach((c) => { if (c) c.track.style.transform = ''; });
      if (lineSplit) lineSplit.revert();
      if (line) line.classList.remove('is-split');
      wall.classList.remove('is-live');
      if (toggle) toggle.hidden = true;
    };
  });
}

/* ==========================================================================
   5. Index: filters, reveals, name wave
   ========================================================================== */
function initIndex() {
  const list = $('#project-list');
  if (!list) return;
  const rows = $$('.row', list);
  const chips = $$('.filters .chip');
  const status = $('#filter-status');
  let activeFilter = 'all';
  let revealsLive = null; // set while scroll reveals are pending

  // Row → drawer. The button is the keyboard / screen reader control; the
  // whole row is the mouse and touch target.
  rows.forEach((row) => {
    const btn = $('.row__open', row);
    const inner = $('.row__inner', row);
    btn.addEventListener('click', (e) => { e.stopPropagation(); openCase(row.dataset.slug, inner, { returnFocus: btn }); });
    inner.addEventListener('click', (e) => {
      if (e.target.closest('.row__open')) return;
      if (window.getSelection && String(window.getSelection()).length) return;
      openCase(row.dataset.slug, inner, { returnFocus: btn });
    });
  });

  function applyFilter(key, announce = true) {
    activeFilter = key;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === key)));
    if (revealsLive) revealsLive(); // finish pending reveals so shown rows are never half-hidden
    const animate = canAnimate() && !!Flip;
    const state = animate ? Flip.getState(rows, { props: 'opacity' }) : null;
    let count = 0;
    rows.forEach((row) => {
      const show = inFilter(row, key);
      if (show) count += 1;
      row.hidden = !show;
    });
    hidePreview(true);
    if (animate) {
      Flip.from(state, {
        duration: 0.75,
        ease: 'site.inOut',
        absolute: true,
        prune: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.18, stagger: 0.06, ease: 'site.out' }),
        onLeave: (els) => gsap.to(els, { opacity: 0, y: -24, duration: 0.35, ease: 'site.inOut' }),
        onComplete: () => { if (ST) ST.refresh(); }
      });
    } else if (ST) {
      ST.refresh();
    }
    if (announce && status) {
      status.textContent = key === 'all'
        ? `Showing all ${count} projects.`
        : `Showing ${count} ${count === 1 ? 'project' : 'projects'} ${FILTER_LABEL[key]}.`;
    }
  }
  chips.forEach((chip) => chip.addEventListener('click', () => { if (chip.dataset.filter !== activeFilter) applyFilter(chip.dataset.filter); }));
  // Keyboard users who tab in before a row has revealed never meet a hidden name.
  list.addEventListener('focusin', () => { if (revealsLive) revealsLive(); });
  resetFilter = () => { if (activeFilter !== 'all') applyFilter('all'); };

  if (!Site.mm || !gsap) return;

  // Signature: letters widen one after another (wdth 100 → 125) on hover / focus.
  Site.mm.add({ motion: MQ.motion }, (ctx) => {
    if (!ctx.conditions.motion || !Split) return undefined;
    const splits = [];
    const offs = [];
    rows.forEach((row) => {
      const btn = $('.row__open', row);
      const label = $('.row__label', row);
      const inner = $('.row__inner', row);
      const name = label.textContent.trim();
      btn.setAttribute('aria-label', name);
      const s = Split.create(label, { type: 'chars', charsClass: 'ch', aria: 'none' });
      label.classList.add('is-split');
      gsap.set(s.chars, { '--w': 100 });
      splits.push({ s, label, btn });
      let hover = false;
      let focus = false;
      const wave = () => {
        const on = hover || focus;
        gsap.to(s.chars, {
          '--w': on ? 125 : 100,
          duration: on ? 0.75 : 0.55,
          ease: on ? 'site.out' : 'site.inOut',
          stagger: { each: 0.03, from: on ? 'start' : 'end' },
          overwrite: true
        });
      };
      const enter = (e) => { if (e.pointerType === 'touch') return; hover = true; wave(); };
      const leave = () => { if (!hover) return; hover = false; wave(); };
      const fin = () => { let kb = true; try { kb = btn.matches(':focus-visible'); } catch (_) { /* old browsers */ } if (kb) { focus = true; wave(); } };
      const fout = () => { if (!focus) return; focus = false; wave(); };
      inner.addEventListener('pointerenter', enter);
      inner.addEventListener('pointerleave', leave);
      btn.addEventListener('focus', fin);
      btn.addEventListener('blur', fout);
      offs.push(() => {
        inner.removeEventListener('pointerenter', enter);
        inner.removeEventListener('pointerleave', leave);
        btn.removeEventListener('focus', fin);
        btn.removeEventListener('blur', fout);
      });
    });

    // Scroll reveals: title letters, intro, chips, then each row draws its rule
    // and its name rises out of the line.
    const work = $('#work');
    const head = $('.work__head', work);
    const titleFx = $('.work__title-fx', work);
    const headBits = $$('.section-title__count, .work__intro, .filters .chip, .index__labels', work);
    const headTl = (lines) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: head, start: 'top 82%', once: true } });
      if (lines) tl.from(lines, { yPercent: 105, duration: 1.05, stagger: 0.1, ease: 'site.out' }, 0);
      tl.from(headBits, { opacity: 0, y: 26, duration: 0.8, stagger: 0.06, ease: 'site.out', clearProps: 'opacity,visibility,transform' }, 0.18);
      return tl;
    };
    let titleSplit = null;
    if (titleFx) {
      titleSplit = Split.create(titleFx, {
        type: 'lines', mask: 'lines', aria: 'none', linesClass: 'work__ln', autoSplit: true,
        onSplit: (self) => headTl(self.lines)
      });
    } else headTl(null);

    const parts = (row) => ({
      rule: $('.row__rule', row),
      label: $('.row__label', row),
      rest: $$('.row__num, .row__thumb, .row__sub, .row__industry, .row__tags, .row__arrow', row).filter((el) => getComputedStyle(el).display !== 'none')
    });
    const pending = new Set(rows);
    rows.forEach((row) => {
      const p = parts(row);
      gsap.set(p.rule, { scaleX: 0 });
      gsap.set(p.label, { yPercent: 110 });
      gsap.set(p.rest, { opacity: 0, y: 18 });
    });
    const rowIn = (row, delay) => {
      if (!pending.has(row)) return;
      pending.delete(row);
      const p = parts(row);
      gsap.timeline({ delay })
        .to(p.rule, { scaleX: 1, duration: 1.2, ease: 'site.inOut' }, 0)
        .to(p.label, { yPercent: 0, duration: 1, ease: 'site.out', clearProps: 'transform' }, 0.1)
        .to(p.rest, { opacity: 1, y: 0, duration: 0.8, stagger: 0.05, ease: 'site.out', clearProps: 'opacity,visibility,transform' }, 0.22);
    };
    const batch = ST ? ST.batch(rows, {
      start: 'top 92%',
      once: true,
      interval: 0.1,
      batchMax: 6,
      onEnter: (els) => els.forEach((row, i) => rowIn(row, i * 0.09))
    }) : [];
    revealsLive = () => {
      pending.forEach((row) => {
        const p = parts(row);
        gsap.set(p.rule, { scaleX: 1 });
        gsap.set(p.label, { clearProps: 'transform' });
        gsap.set(p.rest, { clearProps: 'opacity,visibility,transform' });
      });
      pending.clear();
      batch.forEach((t) => t.kill());
      revealsLive = null;
    };

    return () => {
      offs.forEach((off) => off());
      splits.forEach(({ s, label, btn }) => { s.revert(); label.classList.remove('is-split'); btn.removeAttribute('aria-label'); });
      if (titleSplit) titleSplit.revert();
      batch.forEach((t) => t.kill());
      rows.forEach((row) => gsap.set($$('.row__rule, .row__label, .row__num, .row__thumb, .row__sub, .row__industry, .row__tags, .row__arrow', row), { clearProps: 'all' }));
      revealsLive = null;
    };
  });

  // Hover preview: WebGL on desktop with a fine pointer and motion; the DOM
  // card for reduced motion or no WebGL; touch / narrow get inline thumbs (CSS).
  Site.mm.add({ desktop: MQ.desktop, fine: MQ.finePointer, motion: MQ.motion }, (ctx) => {
    const { desktop, fine, motion } = ctx.conditions;
    if (!desktop || !fine) return undefined;
    const pv = setupPreview(list, motion);
    return () => pv.destroy();
  });
}

/* ==========================================================================
   6. Hover preview
   ========================================================================== */
const PLANE_RATIO = 1.6; // 16:10, same as the covers
const planeSize = () => { const w = clamp(window.innerWidth * 0.26, 300, 420); return { w, h: w / PLANE_RATIO }; };

function setupPreview(list, motion) {
  const work = $('#work');
  const header = $('#site-header');
  let ctrl = null;          // active renderer (GL or DOM)
  let glPending = false;
  let destroyed = false;
  const st = { visible: false, slug: null, mode: null, x: 0, y: 0, cx: 0, cy: 0 };

  const useCtrl = (next) => {
    if (ctrl && ctrl !== next) ctrl.destroy();
    ctrl = next;
    if (st.visible && st.slug) { ctrl.show(st.slug); ctrl.moveTo(st.x, st.y, true, st.mode); }
  };
  const dom = () => createDomPreview($('#preview'), motion);

  const tryGL = () => {
    if (glPending || destroyed || ctrl) return;
    glPending = true;
    const conn = navigator.connection;
    const lowEnd = (conn && conn.saveData) || (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory < 4);
    if (lowEnd || !webgl2Available()) { useCtrl(dom()); return; }
    import('../vendor/three/three.module.min.js').then((THREE) => {
      if (destroyed) return;
      const gl = createGLPreview(THREE, work, () => { if (!destroyed) useCtrl(dom()); });
      useCtrl(gl || dom());
    }).catch(() => { if (!destroyed) useCtrl(dom()); });
  };

  let io = null;
  if (motion) {
    // lazy: load three + one cover thumb per project when the index nears the viewport
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { tryGL(); io.disconnect(); io = null; } }, { rootMargin: '100% 0px' });
      io.observe(list);
    }
    list.addEventListener('pointerenter', tryGL, { once: true });
  } else {
    ctrl = dom();
  }

  const size = () => (ctrl ? ctrl.size() : planeSize());

  // Float just above the cursor so the hovered row stays readable; drop below
  // when there is no room under the header.
  const pointerSpot = (cx, cy) => {
    const { w, h } = size();
    const minTop = (header ? Math.max(0, header.getBoundingClientRect().bottom) : 0) + 10;
    let y = cy - h - 30;
    if (y < minTop) y = cy + 30;
    const x = clamp(cx - w / 2, 10, window.innerWidth - w - 10);
    return { x, y };
  };
  // Keyboard: beside the focused row (below, else above), right-aligned, no distortion.
  const rowSpot = (row) => {
    const r = row.getBoundingClientRect();
    const lr = list.getBoundingClientRect();
    const { w, h } = size();
    let y = r.bottom + 12;
    if (y + h > window.innerHeight - 12) y = r.top - h - 12;
    return { x: lr.right - w - 16, y: Math.max(12, y) };
  };

  const show = (slug) => { st.visible = true; st.slug = slug; if (ctrl) ctrl.show(slug); };
  const move = (x, y, snap, mode) => { st.x = x; st.y = y; st.mode = mode; if (ctrl) ctrl.moveTo(x, y, snap, mode); };
  const hide = (instant) => { st.visible = false; st.mode = null; if (ctrl) ctrl.hide(instant); };
  hidePreview = hide;

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const row = e.target.closest('.row');
    if (!row || (dialog && dialog.open)) return;
    const first = !st.visible || st.mode !== 'pointer';
    st.cx = e.clientX; st.cy = e.clientY;
    const spot = pointerSpot(e.clientX, e.clientY);
    show(row.dataset.slug);
    move(spot.x, spot.y, first, 'pointer');
  };
  const onLeave = () => { if (st.mode === 'pointer') hide(); };
  const onScroll = () => {
    if (!st.visible) return;
    if (st.mode === 'pointer') {
      const el = document.elementFromPoint(st.cx, st.cy);
      const row = el && el.closest('.row');
      if (row && list.contains(row)) show(row.dataset.slug); else hide();
    } else if (st.mode === 'keyboard') {
      const btn = document.activeElement;
      if (btn && btn.classList.contains('row__open')) { const s = rowSpot(btn.closest('.row')); move(s.x, s.y, false, 'keyboard'); }
    }
  };
  const onFocusIn = (e) => {
    if (quietFocus) return;
    const btn = e.target.closest && e.target.closest('.row__open');
    if (!btn) return;
    let kb = true;
    try { kb = btn.matches(':focus-visible'); } catch (_) { /* old browsers */ }
    if (!kb) return;
    tryGL();
    const row = btn.closest('.row');
    const first = !st.visible;
    show(row.dataset.slug);
    const s = rowSpot(row);
    move(s.x, s.y, first, 'keyboard');
  };
  const onFocusOut = (e) => { if (!quietFocus && st.mode === 'keyboard' && !list.contains(e.relatedTarget)) hide(); };
  previewFocus = (btn) => onFocusIn({ target: btn });
  const onVis = () => { if (document.hidden) hide(true); };

  list.addEventListener('pointermove', onMove);
  list.addEventListener('pointerleave', onLeave);
  list.addEventListener('focusin', onFocusIn);
  list.addEventListener('focusout', onFocusOut);
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVis);

  return {
    destroy() {
      destroyed = true;
      if (io) io.disconnect();
      list.removeEventListener('pointerenter', tryGL);
      list.removeEventListener('pointermove', onMove);
      list.removeEventListener('pointerleave', onLeave);
      list.removeEventListener('focusin', onFocusIn);
      list.removeEventListener('focusout', onFocusOut);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVis);
      if (ctrl) ctrl.destroy();
      ctrl = null;
      hidePreview = () => {};
      previewFocus = () => {};
    }
  };
}

function webgl2Available() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
    return true;
  } catch (_) { return false; }
}

/* DOM fallback: B's floating card (eased with rAF, snaps under reduced motion). */
function createDomPreview(el, motion) {
  if (!el) return { show() {}, hide() {}, moveTo() {}, size: planeSize, destroy() {} };
  const imgs = {};
  if (!el.dataset.built) {
    PROJECTS.forEach((p) => {
      const img = document.createElement('img');
      img.className = 'preview__img';
      img.alt = '';
      img.width = 1600; img.height = 1000;
      img.decoding = 'async';
      img.dataset.slug = p.slug;
      img.sizes = '420px';
      img.srcset = `${IMG}${p.slug}/thumb/cover.jpg 640w, ${IMG}${p.slug}/cover.jpg 1600w`;
      img.src = `${IMG}${p.slug}/thumb/cover.jpg`;
      el.appendChild(img);
    });
    el.dataset.built = '1';
  }
  $$('.preview__img', el).forEach((img) => { imgs[img.dataset.slug] = img; });
  el.classList.toggle('is-instant', !motion);
  const pv = { x: 0, y: 0, tx: 0, ty: 0, raf: 0, slug: null };
  const place = () => { el.style.translate = `${Math.round(pv.x)}px ${Math.round(pv.y)}px`; };
  const tick = () => {
    pv.x += (pv.tx - pv.x) * 0.16;
    pv.y += (pv.ty - pv.y) * 0.16;
    place();
    pv.raf = Math.abs(pv.tx - pv.x) > 0.3 || Math.abs(pv.ty - pv.y) > 0.3 ? requestAnimationFrame(tick) : 0;
  };
  return {
    show(slug) {
      if (pv.slug !== slug) {
        pv.slug = slug;
        Object.keys(imgs).forEach((s) => imgs[s].classList.toggle('is-active', s === slug));
      }
      el.classList.add('is-visible');
    },
    hide() { el.classList.remove('is-visible'); },
    moveTo(x, y, snap) {
      pv.tx = x; pv.ty = y;
      if (snap || !motion) { pv.x = x; pv.y = y; cancelAnimationFrame(pv.raf); pv.raf = 0; place(); } else if (!pv.raf) pv.raf = requestAnimationFrame(tick);
    },
    size: () => ({ w: el.offsetWidth || planeSize().w, h: el.offsetHeight || planeSize().h }),
    destroy() { cancelAnimationFrame(pv.raf); el.classList.remove('is-visible'); }
  };
}

/* WebGL: one plane in a fixed full-viewport canvas. It follows the cursor with
   inertia, bends and RGB-splits with velocity, and wipes between covers.
   Renders only while visible or settling; sleeps when idle. */
const VERT = /* glsl */`
  uniform vec2 uVel;
  uniform float uTime;
  uniform float uShow;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float bx = sin(uv.y * 3.14159265);
    float by = sin(uv.x * 3.14159265);
    // the middle leads, the edges trail: the card bows along its motion
    p.x += uVel.x * bx * 0.13;
    p.y -= uVel.y * by * 0.13;
    float spd = clamp(length(uVel), 0.0, 1.0);
    p.y += sin(uv.x * 8.0 + uTime * 7.0) * 0.022 * spd;
    p.x += sin(uv.y * 6.0 + uTime * 5.0) * 0.012 * spd;
    p.xy *= mix(0.84, 1.0, uShow);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const FRAG = /* glsl */`
  uniform sampler2D uTex0;
  uniform sampler2D uTex1;
  uniform float uMix;
  uniform float uShow;
  uniform float uTime;
  uniform vec2 uVel;
  uniform vec2 uSize;
  uniform float uRadius;
  uniform float uMat;
  uniform vec3 uMat0;
  uniform vec3 uMat1;
  varying vec2 vUv;

  float sdRound(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  vec3 split(sampler2D t, vec2 uv, vec2 off) {
    return vec3(texture2D(t, uv + off).r, texture2D(t, uv).g, texture2D(t, uv - off).b);
  }
  void main() {
    vec2 px = vUv * uSize;
    vec2 c = px - uSize * 0.5;
    float outer = 1.0 - smoothstep(-1.0, 0.5, sdRound(c, uSize * 0.5, uRadius));
    vec2 inner = uSize - 2.0 * uMat;
    float imgMask = 1.0 - smoothstep(-1.0, 0.5, sdRound(c, inner * 0.5, max(uRadius - uMat, 2.0)));
    vec2 iuv = (px - vec2(uMat)) / inner;
    iuv = (iuv - 0.5) * mix(0.88, 1.0, uShow) + 0.5;
    // liquid crossfade: a soft ripple in the UVs while two covers mix
    float mixAmt = 1.0 - abs(2.0 * uMix - 1.0);
    iuv += vec2(sin(iuv.y * 11.0 + uTime * 3.0), cos(iuv.x * 9.0 - uTime * 2.4)) * 0.018 * mixAmt;
    vec2 off = vec2(uVel.x, -uVel.y) * 0.014;
    vec3 a = split(uTex0, iuv, off);
    vec3 b = split(uTex1, iuv, off);
    // diagonal soft wipe from the top-left corner
    float e = (1.0 - vUv.y) * 0.6 + vUv.x * 0.4;
    float w = smoothstep(e, e + 0.22, uMix * 1.22);
    vec3 img = mix(a, b, w);
    vec3 mat = mix(uMat0, uMat1, w);
    vec3 col = mix(mat, img, imgMask);
    // reveal upwards from the cursor side
    float rv = smoothstep(vUv.y, vUv.y + 0.1, uShow * 1.1);
    gl_FragColor = vec4(col, outer * rv);
    #include <colorspace_fragment>
  }
`;

function createGLPreview(THREE, host, onLost) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'default' });
  } catch (_) { return null; }
  if (!renderer || !renderer.getContext()) return null;

  const canvas = renderer.domElement;
  canvas.className = 'work-gl';
  canvas.setAttribute('aria-hidden', 'true');
  // DPR cap 1.5, matching the hero and docs/design/03-motion.md (the canvas is full-viewport)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  renderer.setSize(vw, vh, false); // CSS keeps the canvas at 100vw × 100vh
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, vw, 0, -vh, -100, 100);
  let { w: pw, h: ph } = planeSize();

  const loader = new THREE.TextureLoader();
  const textures = {};
  const mats = {};
  PROJECTS.forEach((p) => {
    const tex = loader.load(`${IMG}${p.slug}/thumb/cover.jpg`, () => wake());
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    textures[p.slug] = tex;
    mats[p.slug] = new THREE.Color(p.theme.bg);
  });

  const uniforms = {
    uTex0: { value: null }, uTex1: { value: null }, uMix: { value: 1 },
    uVel: { value: new THREE.Vector2() }, uTime: { value: 0 }, uShow: { value: 0 },
    uSize: { value: new THREE.Vector2(pw, ph) }, uRadius: { value: 14 }, uMat: { value: 6 },
    uMat0: { value: new THREE.Color() }, uMat1: { value: new THREE.Color() }
  };
  const geometry = new THREE.PlaneGeometry(1, 1, 32, 20);
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.scale.set(pw, ph, 1);
  scene.add(mesh);

  const st = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, mode: null, slug: null, visible: false };
  let running = false;

  function tick(time, deltaMs) {
    const dt = clamp(deltaMs, 1, 64) / 1000;
    const k = 1 - Math.exp(-dt * 8.5);
    const px = st.x;
    const py = st.y;
    st.x += (st.tx - st.x) * k;
    st.y += (st.ty - st.y) * k;
    const kb = st.mode === 'keyboard';
    const tvx = kb ? 0 : clamp((st.x - px) / dt / 2600, -1, 1);
    const tvy = kb ? 0 : clamp((st.y - py) / dt / 2600, -1, 1);
    const kv = 1 - Math.exp(-dt * 11);
    st.vx += (tvx - st.vx) * kv;
    st.vy += (tvy - st.vy) * kv;
    uniforms.uVel.value.set(st.vx, st.vy);
    uniforms.uTime.value += dt;
    mesh.position.set(st.x + pw / 2, -(st.y + ph / 2), 0);
    renderer.render(scene, camera);
    const moving = Math.abs(st.tx - st.x) > 0.15 || Math.abs(st.ty - st.y) > 0.15 || Math.abs(st.vx) > 0.002 || Math.abs(st.vy) > 0.002;
    const tweening = gsap.isTweening(uniforms.uShow) || gsap.isTweening(uniforms.uMix);
    if (!moving && !tweening) sleep();
  }
  function wake() {
    if (running || document.hidden) return;
    running = true;
    canvas.style.visibility = 'visible';
    gsap.ticker.add(tick);
  }
  function sleep() {
    if (!running) return;
    running = false;
    gsap.ticker.remove(tick);
    st.vx = 0; st.vy = 0;
    if (uniforms.uShow.value <= 0.001) canvas.style.visibility = 'hidden';
  }

  const onResize = () => {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.right = vw; camera.bottom = -vh;
    camera.updateProjectionMatrix();
    ({ w: pw, h: ph } = planeSize());
    mesh.scale.set(pw, ph, 1);
    uniforms.uSize.value.set(pw, ph);
    wake();
  };
  window.addEventListener('resize', onResize);

  const onContextLost = (e) => { e.preventDefault(); api.destroy(); if (onLost) onLost(); };
  canvas.addEventListener('webglcontextlost', onContextLost);

  const api = {
    show(slug) {
      const tex = textures[slug];
      if (!tex) return;
      if (!st.visible) {
        uniforms.uTex0.value = tex; uniforms.uTex1.value = tex; uniforms.uMix.value = 1;
        uniforms.uMat0.value.copy(mats[slug]); uniforms.uMat1.value.copy(mats[slug]);
        st.visible = true; st.slug = slug;
        gsap.to(uniforms.uShow, { value: 1, duration: 0.75, ease: 'site.out', overwrite: true });
        wake();
      } else if (slug !== st.slug) {
        const showing0 = uniforms.uMix.value >= 0.5;
        uniforms.uTex0.value = showing0 ? uniforms.uTex1.value : uniforms.uTex0.value;
        uniforms.uMat0.value.copy(showing0 ? uniforms.uMat1.value : uniforms.uMat0.value);
        uniforms.uTex1.value = tex;
        uniforms.uMat1.value.copy(mats[slug]);
        uniforms.uMix.value = 0;
        st.slug = slug;
        gsap.to(uniforms.uMix, { value: 1, duration: 0.65, ease: 'site.inOut', overwrite: true });
        wake();
      }
    },
    hide(instant) {
      if (!st.visible && uniforms.uShow.value === 0) return;
      st.visible = false; st.slug = null;
      gsap.to(uniforms.uShow, { value: 0, duration: instant ? 0 : 0.4, ease: 'site.inOut', overwrite: true });
      if (instant) { uniforms.uShow.value = 0; renderer.clear(); sleep(); canvas.style.visibility = 'hidden'; return; }
      wake();
    },
    moveTo(x, y, snap, mode) {
      st.tx = x; st.ty = y; st.mode = mode;
      if (snap) { st.x = x; st.y = y; }
      wake();
    },
    size: () => ({ w: pw, h: ph }),
    destroy() {
      sleep();
      gsap.killTweensOf([uniforms.uShow, uniforms.uMix]);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      Object.values(textures).forEach((t) => t.dispose());
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    }
  };
  return api;
}

/* ==========================================================================
   Boot
   ========================================================================== */
initDrawer();
initDelegation();
const start = () => {
  try { initWall(); } catch (err) { console.error('[work] wall', err); }
  try { initIndex(); } catch (err) { console.error('[work] index', err); }
};
if (typeof Site.ready === 'function') Site.ready(start);
else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
