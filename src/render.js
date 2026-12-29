/* Straverso renderer: delt av redigeringsartifakten (forhåndsvisning) og byggescriptet (statisk eksport).
   Ingen DOM-bruk på toppnivå, så filen kjører i både nettleser og Node. */
(function (root) {
  'use strict';
  const SV = {};

  /* ---------- hjelpere ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = (v, lang) => (v == null ? '' : typeof v === 'string' ? v : v[lang] || v.no || '');
  const uid = () => Math.random().toString(36).slice(2, 9);
  const slugify = (s) =>
    String(s || '').toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
      .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'side';
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const safeColor = (c, fb) => (/^#[0-9a-fA-F]{3,8}$/.test(c || '') ? c : fb);
  const safeUrl = (u) => {
    u = String(u || '').trim();
    if (/^(https?:\/\/|mailto:|tel:)/i.test(u)) return u;
    if (/^(\/|#)/.test(u)) return u;
    return '';
  };

  /* ---------- fonter (må finnes som @fontsource/<pakke> for eksport) ---------- */
  SV.FONTS = [
    { name: 'Playfair Display', pkg: 'playfair-display', kind: 'serif', italic: true },
    { name: 'Lora', pkg: 'lora', kind: 'serif', italic: true },
    { name: 'Merriweather', pkg: 'merriweather', kind: 'serif', italic: true },
    { name: 'Cormorant Garamond', pkg: 'cormorant-garamond', kind: 'serif', italic: true },
    { name: 'DM Serif Display', pkg: 'dm-serif-display', kind: 'serif', italic: true, weights: [400] },
    { name: 'Fraunces', pkg: 'fraunces', kind: 'serif', italic: true },
    { name: 'Source Serif 4', pkg: 'source-serif-4', kind: 'serif', italic: true },
    { name: 'EB Garamond', pkg: 'eb-garamond', kind: 'serif', italic: true },
    { name: 'Inter', pkg: 'inter', kind: 'sans', italic: true },
    { name: 'DM Sans', pkg: 'dm-sans', kind: 'sans', italic: true },
    { name: 'Poppins', pkg: 'poppins', kind: 'sans', italic: true },
    { name: 'Montserrat', pkg: 'montserrat', kind: 'sans', italic: true },
    { name: 'Work Sans', pkg: 'work-sans', kind: 'sans', italic: true },
    { name: 'Space Grotesk', pkg: 'space-grotesk', kind: 'sans', italic: false },
    { name: 'Manrope', pkg: 'manrope', kind: 'sans', italic: false },
    { name: 'Nunito', pkg: 'nunito', kind: 'sans', italic: true },
    { name: 'Raleway', pkg: 'raleway', kind: 'sans', italic: true },
    { name: 'IBM Plex Sans', pkg: 'ibm-plex-sans', kind: 'sans', italic: true },
    { name: 'Outfit', pkg: 'outfit', kind: 'sans', italic: false },
    { name: 'Lato', pkg: 'lato', kind: 'sans', italic: true },
  ];
  SV.WEIGHTS = [300, 400, 500, 600, 700];
  const fontByName = (n) => SV.FONTS.find((f) => f.name === n) || SV.FONTS[0];
  SV.fontStack = (name) => {
    const f = fontByName(name);
    return `'${f.name}', ${f.kind === 'serif' ? "Georgia, 'Times New Roman', serif" : "-apple-system, 'Segoe UI', system-ui, sans-serif"}`;
  };

  /* ---------- fargeforvalg ---------- */
  SV.PRESETS = {
    nattbla: { label: 'Nattblå', colors: { bg: '#1C2260', surface: '#222870', text: '#F5F2EB', text2: '#8890CC', accent: '#FF6B6B', accent2: '#BDB8E4' } },
    kull: { label: 'Kull', colors: { bg: '#06080F', surface: '#0C0F1E', text: '#EAE6DE', text2: '#7C85C0', accent: '#FF7575', accent2: '#9B95CC' } },
    kritt: { label: 'Kritt', colors: { bg: '#F0EDE8', surface: '#FFFFFF', text: '#0F0D26', text2: '#4A4480', accent: '#CC2020', accent2: '#8B85C1' } },
    skog: { label: 'Skog', colors: { bg: '#10241C', surface: '#17332A', text: '#F2EFE6', text2: '#8FB5A2', accent: '#E8B04A', accent2: '#BFD8C8' } },
  };

  /* ---------- standardinnhold (identisk med dagens straverso.com) ---------- */
  const img = (src, altNo, altEn, extra) => Object.assign({ src, alt: { no: altNo || '', en: altEn || altNo || '' }, zoom: 1, x: 50, y: 50, ratio: 'auto' }, extra || {});
  const B = (no, en) => ({ no, en });

  SV.defaultState = function () {
    const home = {
      id: 'home', slug: '', visible: true, title: B('Forside', 'Home'),
      sections: [
        {
          id: 'hero', type: 'hero', visible: true, anchor: 'topp',
          eyebrow: B('AI · Dybde · Nisje', 'AI · Depth · Niche'),
          h1: B('Straverso', 'Straverso'),
          tagline: B('Vi gjør det komplekse enkelt og intuitivt.', 'We make the complex simple and intuitive.'),
          body: B('Vi utvikler apper og arbeidsverktøy for miljøer der standardløsninger ofte blir for enkle — med dyp innsikt, AI og praktisk produktutvikling.',
            'We develop apps and tools for environments where off-the-shelf solutions fall short — with deep insight, AI and practical product development.'),
          cta1: { label: B('Utforsk produktene', 'Explore our products'), to: 'home#produkter' },
          cta2: { label: B('Ta kontakt', 'Get in touch'), to: 'home#kontakt' },
          layout: 'text-left', minHeight: 100, visual: 'spiral', visualImage: null, visualMobile: false,
          bg: { mode: 'bg' }, pad: { top: 120, bottom: 100 },
        },
        {
          id: 'phil', type: 'philosophy', visible: true, anchor: 'om-oss',
          label: B('Filosofi', 'Philosophy'),
          h2: B('Komplekse problemstillinger krever mer enn raske svar.', 'Complex challenges require more than quick answers.'),
          p1: B('Mange nisjer har arbeidsflyter, detaljer og behov som generelle verktøy ikke tar høyde for. Vi starter med å forstå problemet ordentlig: brukerne, konteksten og de små friksjonene som gjør hverdagen litt vanskeligere enn den trenger å være. Så bygger vi løsningen. Praktisk, rask og presis – med AI der det faktisk gir verdi.',
            "Many niches have workflows, details, and needs that general tools simply don't account for. We start by truly understanding the problem: the users, the context, and the small frictions that make everyday life harder than it needs to be. Then we build the solution — practical, fast, and precise, with AI where it actually adds value."),
          italic: B('Strata + Verso betyr å vende lagene. For oss handler det om å forstå et problem fra flere sider før vi bygger løsningen.',
            'Strata + Verso means turning the layers. For us, it means understanding a problem from every angle before we build the solution.'),
          gallery: [], numbered: true,
          pillars: [
            { id: 'p1', n: '01', h: B('Dybde', 'Depth'), t: B('Vi setter oss inn i fagområdet før vi designer løsningen. Det gir produkter som treffer faktiske behov, ikke bare antakelser.', 'We immerse ourselves in the domain before we design the solution. This gives us products that meet real needs, not just assumptions.') },
            { id: 'p2', n: '02', h: B('Helhet', 'Holism'), t: B('Gode produkter handler om mer enn funksjoner. Vi ser på arbeidsflyt, brukeropplevelse, data, drift og forretningsmodell samlet.', 'Great products are about more than features. We look at workflow, user experience, data, operations, and business model together.') },
            { id: 'p3', n: '03', h: B('Fremdrift', 'Progress'), t: B('Vi bruker moderne teknologi og AI for å teste, bygge og forbedre raskt – uten å hoppe over kvalitet og struktur.', 'We use modern technology and AI to test, build, and improve quickly — without skipping quality and structure.') },
          ],
          bg: { mode: 'surface' }, pad: { top: 130, bottom: 130 },
        },
        {
          id: 'prod', type: 'products', visible: true, anchor: 'produkter',
          label: B('Portefølje', 'Portfolio'),
          h2: B('Apper som løser utfordringer', 'Apps that solve real challenges'),
          sub: B('Fem produkter i utvikling. Fem nisjer som fortjener bedre løsninger.', 'Five products in development. Five niches that deserve better solutions.'),
          items: [
            { id: 'c1', name: 'Concertus', cat: B('Musikk', 'Music'), status: 'live', url: 'https://concertus.app', logo: img('/concertus-mark.svg', 'Concertus', 'Concertus', { ratio: 'auto' }),
              desc: B('Et digitalt arbeidsverktøy for kor, korps, band, sangere og orkestre. Samler stemmeøving, partitur, øvingsplanlegging og kommunikasjon i én løsning.', 'A digital work tool for choirs, bands, orchestras, and soloists. Brings voice practice, sheet music, scheduling, and communication into one platform.') },
            { id: 'c2', name: 'Omnibus', cat: B('Transport', 'Transport'), status: 'soon', url: '', logo: null,
              desc: B('Sanntids kollektivavganger. Enkel, rask og alltid oppdatert – uansett hvor du er i Norge. Widgets som viser dine avganger.', 'Real-time public transit departures. Simple, fast, and always updated — wherever you are in Norway. Widgets that show your departures.') },
            { id: 'c3', name: 'SmartDash', cat: B('Smart hjem', 'Smart home'), status: 'dev', url: '', logo: null,
              desc: B('Et samlet dashboard for smarthjemmet. Oversikt over enheter, rom og funksjoner på tvers av Home Assistant, Homey og HomeKit.', 'A unified dashboard for your smart home. Overview of devices, rooms, and functions across Home Assistant, Homey, and HomeKit.') },
            { id: 'c4', name: 'HomeTap', cat: B('Mat & drikke', 'Food & drink'), status: 'dev', url: '', logo: null,
              desc: B('Hjemmebrygging perfeksjonert. Oppskrifter, batcher, fat, flasker og lokasjoner – alt i én app, uansett hva du lager.', 'Home brewing perfected. Recipes, batches, barrels, bottles, and locations — all in one app, whatever you\'re making.') },
            { id: 'c5', name: 'Cally', cat: B('Produktivitet', 'Productivity'), status: 'dev', url: '', logo: null,
              desc: B('En AI-basert kalenderassistent for planlegging, prioritering og tidsblokkering med forslag basert på tid, oppgaver og kapasitet.', 'An AI-based calendar assistant for planning, prioritization, and time-blocking with suggestions based on time, tasks, and capacity.') },
          ],
          columns: 'auto', bg: { mode: 'bg' }, pad: { top: 130, bottom: 130 },
        },
        {
          id: 'team', type: 'people', visible: true, anchor: 'team',
          label: B('Teamet', 'The Team'),
          h2: B('Et lite team med bred erfaring.', 'A small team with broad experience.'),
          items: [
            { id: 'm1', name: 'Jo Henning Kolstad', role: B('Partner', 'Partner'), initials: 'JK', photo: null,
              bio: B('Bakgrunn innen salg, markedsføring og kommersiell utvikling. Jobber med posisjonering, brukerbehov og hvordan produktene skal nå markedet.', 'Background in sales, marketing, and commercial development. Works on positioning, user needs, and how our products reach the market.') },
            { id: 'm2', name: 'Paal Aamaas', role: B('Partner', 'Partner'), initials: 'PA', photo: null,
              bio: B('Fullstack-utvikler med erfaring innen AI, produktutvikling, forretningsutvikling og markedsføring. Jobber med teknisk arkitektur, utvikling og produktstrategi. Opptatt av å gjøre komplekse problemer om til enkle, brukbare løsninger.', 'Full-stack developer with experience in AI, product development, business development, and marketing. Handles technical architecture, development, and product strategy. Passionate about turning complex problems into simple, usable solutions.') },
          ],
          bg: { mode: 'surface' }, pad: { top: 130, bottom: 130 },
        },
        {
          id: 'contact', type: 'contact', visible: true, anchor: 'kontakt',
          label: B('Kontakt', 'Contact'),
          h2: B('La oss ta en prat', "Let's have a conversation"),
          body: B('Har du en nisje, arbeidsflyt eller produktidé som fortjener en bedre digital løsning? Ta gjerne kontakt – enten du er nysgjerrig på produktene våre eller vil diskutere et konkret behov.',
            "Have a niche, workflow, or product idea that deserves a better digital solution? Feel free to reach out — whether you're curious about our products or want to discuss a specific need."),
          cta: B('Send melding', 'Send a message'), email: 'post@straverso.com',
          bg: { mode: 'bg' }, pad: { top: 160, bottom: 160 },
        },
      ],
    };
    return {
      v: 1,
      site: {
        name: 'Straverso', url: 'https://www.straverso.com', analytics: true,
        title: B('Straverso – Vi gjør det komplekse enkelt og intuitivt.', 'Straverso – We make the complex simple and intuitive.'),
        description: B('Vi utvikler apper og arbeidsverktøy for miljøer der standardløsninger ofte blir for enkle. Med dyp innsikt, AI og praktisk produktutvikling lager vi løsninger som er raskere å bruke og enkle å forstå.',
          'We develop apps and tools for environments where off-the-shelf solutions fall short. With deep insight, AI and practical product development we create solutions that are faster to use and easy to understand.'),
        ogImage: '/og-image.png', favicon: '/icon.svg',
        logo: img('/hero-s.svg', 'Straverso logo', 'Straverso logo'),
        langs: ['no', 'en'],
      },
      design: {
        preset: 'nattbla',
        colors: Object.assign({}, SV.PRESETS.nattbla.colors),
        bgMode: 'solid', bgColor2: '#2B1F6E', bgAngle: 160, bgImage: null, bgOverlay: 55,
        fonts: { heading: 'Playfair Display', body: 'Inter' },
        headingWeight: 500, bodyWeight: 300, baseSize: 16, headingScale: 100, headingTracking: -0.3,
        uppercaseLabels: true,
        containerWidth: 1160, sectionPad: 100, radius: 0, cardStyle: 'outline', buttonStyle: 'outline',
        header: { logoSide: 'left', logoHeight: 42, wordmark: true, menuAlign: 'end', langPos: 'menu', sticky: true, blur: true },
        hero: { spiralFront: '#BDB8E4', spiralBack: '#FF6B6B', spiralSpeed: 100, h1Scale: 100 },
        align: 'left',
      },
      menu: [
        { id: 'm1', label: B('Om oss', 'About'), to: 'home#om-oss', visible: true },
        { id: 'm2', label: B('Produkter', 'Products'), to: 'home#produkter', visible: true },
        { id: 'm3', label: B('Team', 'Team'), to: 'home#team', visible: true },
        { id: 'm4', label: B('Kontakt', 'Contact'), to: 'home#kontakt', visible: true },
      ],
      pages: [home],
      articles: [],
      footer: {
        text: B('© 2026 Straverso AS · Tønsberg, Norge · Alle rettigheter reservert · Org.nr: 937 560 834 · D-U-N-S: 348438692',
          '© 2026 Straverso AS · Tønsberg, Norway · All rights reserved · Org.no: 937 560 834 · D-U-N-S: 348438692'),
        links: [],
        bg: { mode: 'bg' },
      },
      ui: { articlesLabel: B('Nyheter', 'News'), readMore: B('Les mer', 'Read more'), back: B('← Tilbake', '← Back'), statusLabels: {
        live: B('Live', 'Live'), soon: B('Kommer snart', 'Coming soon'), dev: B('I utvikling', 'In development') } },
    };
  };

  /* dyp sammenslåing av lagret tilstand over standardverdier (arrays erstattes, ikke slås sammen) */
  SV.mergeDefaults = function (saved, def) {
    if (Array.isArray(def)) return Array.isArray(saved) ? saved : def;
    if (def && typeof def === 'object') {
      const out = {};
      const s = saved && typeof saved === 'object' ? saved : {};
      for (const k of Object.keys(def)) out[k] = k in s ? SV.mergeDefaults(s[k], def[k]) : def[k];
      for (const k of Object.keys(s)) if (!(k in out)) out[k] = s[k];
      return out;
    }
    return saved === undefined ? def : saved;
  };
  SV.uid = uid; SV.slugify = slugify; SV.esc = esc; SV.L = L; SV.safeUrl = safeUrl;

  /* ---------- ruting ---------- */
  const LANGDIR = { no: '', en: 'en/' };
  const ARTSEG = { no: 'artikler', en: 'articles' };
  SV.pageById = (st, id) => st.pages.find((p) => p.id === id);
  SV.articleSorted = (st) => st.articles.filter((a) => a.visible !== false).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));

  SV.pathFor = function (st, route, lang) {
    const pre = '/' + LANGDIR[lang || 'no'];
    if (route.article) {
      const a = st.articles.find((x) => x.id === route.article);
      return pre + ARTSEG[lang] + '/' + (a ? a.slug : '') + '/';
    }
    const p = SV.pageById(st, route.page || 'home');
    if (!p || p.slug === '') return pre;
    return pre + p.slug + '/';
  };

  /* lenkemål: 'home#anker' | 'page:<id>' | 'article:<id>' | '#anker' | https://… | mailto:… */
  function resolveTo(st, to, ctx) {
    to = String(to || '');
    if (!to) return { href: '#', route: null };
    if (/^(https?:|mailto:|tel:)/i.test(to)) return { href: safeUrl(to) || '#', external: true };
    if (to[0] === '#') return { href: ctx.mode === 'export' ? to : '#', route: { page: ctx.route.page, hash: to.slice(1) }, same: true };
    if (to.startsWith('article:')) { const r = { article: to.slice(8) }; return { href: ctx.mode === 'export' ? SV.pathFor(st, r, ctx.lang) : '#', route: r }; }
    let pid = to, hash = '';
    if (to.startsWith('page:')) pid = to.slice(5);
    const i = pid.indexOf('#');
    if (i >= 0) { hash = pid.slice(i + 1); pid = pid.slice(0, i); }
    if (!SV.pageById(st, pid)) return { href: '#', route: null, broken: true };
    const r = { page: pid, hash };
    const href = ctx.mode === 'export' ? SV.pathFor(st, r, ctx.lang) + (hash ? '#' + hash : '') : '#';
    return { href, route: r };
  }
  SV.resolveTo = resolveTo;

  /* ---------- byggeklosser ---------- */
  function editAttr(ctx, path, multi) { return ctx.edit ? ` data-edit="${esc(path)}"${multi ? ' data-multi="1"' : ''}` : ''; }
  function Tx(ctx, tag, cls, path, obj, multi, extra) {
    // obj er {no,en}; path peker på objektet
    const val = L(obj, ctx.lang);
    const p = ctx.edit ? path + '.' + ctx.lang : '';
    return `<${tag} class="${cls}"${editAttr(ctx, p, multi)}${extra || ''}>${esc(val)}</${tag}>`;
  }
  function Ps(ctx, tag, cls, path, str, extra) {
    return `<${tag} class="${cls}"${editAttr(ctx, path)}${extra || ''}>${esc(str)}</${tag}>`;
  }
  function Link(ctx, to, cls, inner, attrs) {
    const r = resolveTo(ctx.state, to, ctx);
    const ext = r.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a class="${cls}" href="${esc(r.href)}" data-to="${esc(to)}"${ext}${attrs || ''}>${inner}</a>`;
  }
  function Img(ctx, im, path, cls, opt) {
    opt = opt || {};
    if (!im || !im.src) return ctx.edit && opt.placeholder ? `<div class="sv-img sv-img-empty ${cls || ''}" data-img="${esc(path)}"><span>+ Bilde</span></div>` : '';
    const ratio = im.ratio && im.ratio !== 'auto' ? `aspect-ratio:${im.ratio.replace(':', '/')};` : '';
    const z = clamp(Number(im.zoom) || 1, 1, 4), x = clamp(Number(im.x), 0, 100), y = clamp(Number(im.y), 0, 100);
    const src = ctx.imgSrc ? ctx.imgSrc(im.src) : im.src;
    const fit = opt.contain || im.fit === 'contain' ? 'contain' : 'cover';
    const cropped = im.ratio && im.ratio !== 'auto' || z !== 1 || fit === 'contain';
    const style = cropped ? `object-fit:${fit};object-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%;width:100%;height:100%;` : '';
    return `<div class="sv-img ${cls || ''}" style="${ratio}${opt.style || ''}"${ctx.edit ? ` data-img="${esc(path)}"` : ''}><img src="${esc(src)}" alt="${esc(L(im.alt, ctx.lang))}" loading="lazy" decoding="async"${style ? ` style="${style}"` : ''}></div>`;
  }

  function Gallery(ctx, s, P, key) {
    key = key || 'gallery';
    const g = s[key] || [];
    const grid = key === 'items' && s.layout === 'grid';
    const pv = clamp(Number(s.perView) || 3, 1, 4);
    const mode = ['full', 'max'].includes(s.galMode) ? s.galMode : 'count';
    const gw = clamp(Number(s.galMax) || 280, 120, 800);
    const shown = ctx.edit ? g : g.filter((x) => x && x.src);
    if (!shown.length) return '';
    const slides = g.map((x, i) => ({ x, i })).filter((o) => ctx.edit || (o.x && o.x.src)).map(({ x, i }) => {
      const gp = P + `.${key}.${i}`;
      const cap = ctx.edit || (x.caption && L(x.caption, ctx.lang)) ? Tx(ctx, 'figcaption', 'sv-gal-cap', gp + '.caption', x.caption || { no: '', en: '' }) : '';
      const auto = !x.ratio || x.ratio === 'auto';
      const im = auto ? Object.assign({}, x, { ratio: 'auto', zoom: 1, fit: 'cover' }) : x;
      return `<figure class="sv-gal-slide"${ctx.edit ? ` data-item="${gp}"` : ''}>${Img(ctx, im, gp, 'sv-gal-img' + (auto ? ' sv-gal-auto' : ''), { placeholder: true })}${cap}</figure>`;
    }).join('');
    const lbl = ctx.lang === 'en' ? ['Previous', 'Next'] : ['Forrige', 'Neste'];
    if (grid) return `<div class="sv-gal sv-gal-grid" style="--pv:${pv}"><div class="sv-gal-track">${slides}</div></div>`;
    return `<div class="sv-gal" data-gal data-mode="${mode}" style="--pv:${pv};--gw:${gw}px"><div class="sv-gal-track" tabindex="0">${slides}</div>` +
      `<div class="sv-gal-nav"><button type="button" class="sv-gal-btn" data-gal-dir="-1" aria-label="${lbl[0]}">‹</button><button type="button" class="sv-gal-btn" data-gal-dir="1" aria-label="${lbl[1]}">›</button></div></div>`;
  }

  function secBg(sec, st) {
    const b = sec.bg || { mode: 'bg' };
    let s = '';
    if (b.mode === 'surface') s = 'background:var(--sv-surface);';
    else if (b.mode === 'accent') s = 'background:var(--sv-accent);--sv-text:#fff;--sv-text2:rgba(255,255,255,.82);';
    else if (b.mode === 'custom') s = `background:${safeColor(b.color, 'transparent')};`;
    else if (b.mode === 'gradient') s = `background:linear-gradient(${clamp(Number(b.angle) || 160, 0, 360)}deg,${safeColor(b.color, '#1C2260')},${safeColor(b.color2, '#2B1F6E')});`;
    return s;
  }
  function secOpen(ctx, sec, extraCls, innerAttrs) {
    const pad = sec.pad || { top: 100, bottom: 100 };
    const scale = (st) => st;
    const al = sec.align || '';
    const attrs = ctx.edit ? ` data-sec="${esc(sec.id)}"` : '';
    const hidden = sec.visible === false ? ' sv-hidden' : '';
    return `<section class="sv-sec ${extraCls || ''}${hidden}${al ? ' sv-al-' + al : ''}" id="${esc(sec.anchor || sec.id)}"${attrs} style="padding-top:calc(${Number(pad.top) || 0}px * var(--sv-pad-scale));padding-bottom:calc(${Number(pad.bottom) || 0}px * var(--sv-pad-scale));${secBg(sec, ctx.state)}${innerAttrs || ''}">`;
  }
  const rev = (ctx) => (ctx.edit ? ' sv-in' : ' sv-reveal');

  function secPath(ctx) { return `pages.${ctx.pi}.sections.${ctx.si}`; }

  const SECTION = {
    hero(ctx, s) {
      const P = secPath(ctx), d = ctx.state.design;
      const lay = s.layout || 'text-left';
      let visual = '';
      if (s.visual === 'spiral') visual = `<div class="sv-spiral" data-front="${esc(d.hero.spiralFront)}" data-back="${esc(d.hero.spiralBack)}" data-speed="${esc(d.hero.spiralSpeed)}" aria-hidden="true"></div>`;
      else if (s.visual === 'image') visual = Img(ctx, s.visualImage, P + '.visualImage', 'sv-hero-img', { placeholder: true });
      const mh = clamp(Number(s.minHeight) || 100, 30, 100);
      return secOpen(ctx, s, `sv-hero sv-hero-${lay}${s.visualMobile ? ' sv-vis-mobile' : ''}`, `min-height:calc(${mh} * var(--sv-vh,1vh));`) +
        `<div class="sv-hero-text">` +
        Tx(ctx, 'p', 'sv-eyebrow', P + '.eyebrow', s.eyebrow) +
        Tx(ctx, 'h1', 'sv-h1', P + '.h1', s.h1) +
        Tx(ctx, 'p', 'sv-tagline', P + '.tagline', s.tagline) +
        Tx(ctx, 'p', 'sv-hero-body', P + '.body', s.body, true) +
        `<div class="sv-btns">` +
        Link(ctx, s.cta1.to, 'sv-btn sv-btn-primary', Tx(ctx, 'span', '', P + '.cta1.label', s.cta1.label), ' data-track="hero_cta:products"' + (ctx.edit ? ` data-linkpath="${P}.cta1.to"` : '')) +
        Link(ctx, s.cta2.to, 'sv-btn sv-btn-secondary', Tx(ctx, 'span', '', P + '.cta2.label', s.cta2.label), ' data-track="hero_cta:contact"' + (ctx.edit ? ` data-linkpath="${P}.cta2.to"` : '')) +
        `</div></div>` +
        (visual ? `<div class="sv-hero-visual">${visual}</div>` : '') + `</section>`;
    },
    philosophy(ctx, s) {
      const P = secPath(ctx);
      return secOpen(ctx, s, 'sv-phil') + `<div class="sv-container${rev(ctx)}">` +
        Tx(ctx, 'div', 'sv-label', P + '.label', s.label) +
        `<div class="sv-phil-grid"><div>` +
        Tx(ctx, 'h2', 'sv-h2', P + '.h2', s.h2) +
        Tx(ctx, 'p', 'sv-body', P + '.p1', s.p1, true) +
        Tx(ctx, 'p', 'sv-italic', P + '.italic', s.italic, true) +
        `</div><div class="sv-pillars">` +
        s.pillars.map((p, i) => `<div class="sv-pillar"${ctx.edit ? ` data-item="${P}.pillars.${i}"` : ''}>` +
          (s.numbered === false ? '' : Ps(ctx, 'span', 'sv-pn', P + `.pillars.${i}.n`, p.n)) +
          `<div>${Tx(ctx, 'h3', 'sv-h3', P + `.pillars.${i}.h`, p.h)}${Tx(ctx, 'p', 'sv-body', P + `.pillars.${i}.t`, p.t, true)}</div></div>`).join('') +
        `</div></div>` + Gallery(ctx, s, P) + `</div></section>`;
    },
    products(ctx, s) {
      const P = secPath(ctx), lab = ctx.state.ui.statusLabels;
      const cols = s.columns && s.columns !== 'auto' ? `grid-template-columns:repeat(${Number(s.columns)},minmax(0,1fr));` : '';
      return secOpen(ctx, s, 'sv-prod') + `<div class="sv-container${rev(ctx)}">` +
        Tx(ctx, 'div', 'sv-label', P + '.label', s.label) +
        `<div class="sv-prod-head">${Tx(ctx, 'h2', 'sv-h2', P + '.h2', s.h2)}${Tx(ctx, 'p', 'sv-body', P + '.sub', s.sub, true)}</div>` +
        `<div class="sv-cards" style="${cols}">` +
        s.items.map((c, i) => {
          const ip = P + `.items.${i}`;
          const inner =
            `<div class="sv-card-top">${Tx(ctx, 'span', 'sv-cat', ip + '.cat', c.cat)}${c.status && c.status !== 'none' && lab[c.status] ? `<span class="sv-pill sv-st-${esc(c.status)}">${esc(L(lab[c.status], ctx.lang))}</span>` : ''}</div>` +
            (c.logo && c.logo.src ? Img(ctx, c.logo, ip + '.logo', 'sv-card-logo', { contain: true }) : Ps(ctx, 'h3', 'sv-h3 sv-card-name', ip + '.name', c.name)) +
            Tx(ctx, 'p', 'sv-card-desc', ip + '.desc', c.desc, true);
          const dt = ctx.edit ? ` data-item="${ip}" data-linkpath="${ip}.url"` : '';
          if (c.url) {
            const r = resolveTo(ctx.state, c.url, ctx);
            return `<a class="sv-card sv-card-link" href="${esc(r.href)}" data-to="${esc(c.url)}" data-track="product_clicked:${esc(c.name)}" ${r.external ? 'target="_blank" rel="noopener noreferrer"' : ''}${dt}>${inner}</a>`;
          }
          return `<div class="sv-card"${dt}>${inner}</div>`;
        }).join('') + `</div></div></section>`;
    },
    people(ctx, s) {
      const P = secPath(ctx);
      return secOpen(ctx, s, 'sv-team') + `<div class="sv-container${rev(ctx)}">` +
        Tx(ctx, 'div', 'sv-label', P + '.label', s.label) + Tx(ctx, 'h2', 'sv-h2', P + '.h2', s.h2) +
        `<div class="sv-people">` +
        s.items.map((m, i) => {
          const ip = P + `.items.${i}`;
          const av = m.photo && m.photo.src ? Img(ctx, m.photo, ip + '.photo', 'sv-avatar sv-avatar-img', { style: 'aspect-ratio:1/1;' })
            : `<div class="sv-avatar">${Ps(ctx, 'span', '', ip + '.initials', m.initials)}</div>`;
          return `<div class="sv-card sv-person"${ctx.edit ? ` data-item="${ip}"` : ''}>${av}` +
            (ctx.edit && !(m.photo && m.photo.src) ? `<button class="sv-addphoto" data-img="${ip}.photo" type="button">+ Foto</button>` : '') +
            Ps(ctx, 'h3', 'sv-h3 sv-pname', ip + '.name', m.name) + Tx(ctx, 'p', 'sv-role', ip + '.role', m.role) + Tx(ctx, 'p', 'sv-body', ip + '.bio', m.bio, true) + `</div>`;
        }).join('') + `</div></div></section>`;
    },
    contact(ctx, s) {
      const P = secPath(ctx);
      const mail = 'mailto:' + s.email;
      return secOpen(ctx, s, 'sv-contact') + `<div class="sv-container${rev(ctx)}"><div class="sv-contact-in">` +
        Tx(ctx, 'div', 'sv-label sv-label-c', P + '.label', s.label) + Tx(ctx, 'h2', 'sv-h2', P + '.h2', s.h2) +
        Tx(ctx, 'p', 'sv-body sv-contact-body', P + '.body', s.body, true) +
        `<div class="sv-btns sv-btns-c">` +
        `<a class="sv-btn sv-btn-primary" href="${esc(mail)}" data-to="${esc(mail)}" data-track="contact_click:cta"${ctx.edit ? ` data-linkpath="${P}.email"` : ''}>${Tx(ctx, 'span', '', P + '.cta', s.cta)}</a>` +
        `<a class="sv-btn sv-btn-secondary" href="${esc(mail)}" data-to="${esc(mail)}" data-track="contact_click:address">${Ps(ctx, 'span', '', P + '.email', s.email)}</a>` +
        `</div></div></div></section>`;
    },
    gallery(ctx, s) {
      const P = secPath(ctx);
      return secOpen(ctx, s, 'sv-galsec') + `<div class="sv-container${rev(ctx)}">` +
        (s.label && (ctx.edit || L(s.label, ctx.lang)) ? Tx(ctx, 'div', 'sv-label', P + '.label', s.label) : '') +
        (s.h2 && (ctx.edit || L(s.h2, ctx.lang)) ? Tx(ctx, 'h2', 'sv-h2', P + '.h2', s.h2) : '') +
        `<div style="margin-top:${s.h2 && L(s.h2, ctx.lang) ? 40 : 0}px">${Gallery(ctx, Object.assign({}, s, { gallery: s.items }), P, 'items') || (ctx.edit ? '<p class="sv-body">Ingen bilder ennå. Legg til i innstillingene (⚙).</p>' : '')}</div></div></section>`;
    },
    richtext(ctx, s) {
      const P = secPath(ctx), pos = s.imagePos || 'right';
      const im = s.image && s.image.src ? Img(ctx, s.image, P + '.image', 'sv-rt-img', { placeholder: true }) : ctx.edit ? Img(ctx, null, P + '.image', 'sv-rt-img', { placeholder: true }) : '';
      return secOpen(ctx, s, 'sv-rt sv-rt-' + pos) + `<div class="sv-container${rev(ctx)}">` +
        (s.label ? Tx(ctx, 'div', 'sv-label', P + '.label', s.label) : '') +
        `<div class="sv-rt-grid${im ? '' : ' sv-rt-noimg'}"><div>` + Tx(ctx, 'h2', 'sv-h2', P + '.h2', s.h2) + Tx(ctx, 'div', 'sv-body sv-rich', P + '.body', s.body, true) + `</div>${im}</div></div></section>`;
    },
    video(ctx, s) {
      const P = secPath(ctx);
      const src = ctx.imgSrc ? ctx.imgSrc(s.src) : s.src;
      const v = s.src
        ? `<video class="sv-video" ${s.autoplay ? 'autoplay muted loop' : ''} playsinline controls preload="metadata"${s.poster ? ` poster="${esc(ctx.imgSrc ? ctx.imgSrc(s.poster) : s.poster)}"` : ''} src="${esc(src)}"></video>`
        : `<div class="sv-img sv-img-empty"${ctx.edit ? ` data-video="${P}"` : ''}><span>+ Video (mp4/webm)</span></div>`;
      return secOpen(ctx, s, 'sv-videosec') + `<div class="sv-container${rev(ctx)}">` +
        (s.h2 ? Tx(ctx, 'h2', 'sv-h2', P + '.h2', s.h2) : '') + v +
        (s.caption ? Tx(ctx, 'p', 'sv-caption', P + '.caption', s.caption) : '') + `</div></section>`;
    },
    articles(ctx, s) {
      const P = secPath(ctx), st = ctx.state;
      let list = SV.articleSorted(st);
      if (Number(s.count) > 0) list = list.slice(0, Number(s.count));
      const cards = list.map((a) => {
        const r = { article: a.id };
        const href = ctx.mode === 'export' ? SV.pathFor(st, r, ctx.lang) : '#';
        return `<a class="sv-card sv-card-link sv-art" href="${esc(href)}" data-to="article:${esc(a.id)}">` +
          (a.image && a.image.src ? Img(ctx, a.image, '', 'sv-art-img', { style: 'aspect-ratio:16/9;' }) : '') +
          `<div class="sv-card-top"><span class="sv-cat">${esc(fmtDate(a.date, ctx.lang))}</span></div>` +
          `<h3 class="sv-h3">${esc(L(a.title, ctx.lang))}</h3><p class="sv-card-desc">${esc(L(a.summary, ctx.lang))}</p></a>`;
      }).join('');
      return secOpen(ctx, s, 'sv-articles') + `<div class="sv-container${rev(ctx)}">` +
        Tx(ctx, 'div', 'sv-label', P + '.label', s.label) + Tx(ctx, 'h2', 'sv-h2', P + '.h2', s.h2) +
        (s.sub ? Tx(ctx, 'p', 'sv-body sv-art-sub', P + '.sub', s.sub, true) : '') +
        (cards ? `<div class="sv-cards">${cards}</div>` : `<p class="sv-body">${ctx.lang === 'en' ? 'No articles yet.' : 'Ingen artikler ennå.'}</p>`) +
        `</div></section>`;
    },
  };

  function fmtDate(d, lang) {
    if (!d) return '';
    const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return String(d);
    const NO = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
    const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return lang === 'en' ? `${EN[+m[2] - 1]} ${+m[3]}, ${m[1]}` : `${+m[3]}. ${NO[+m[2] - 1]} ${m[1]}`;
  }
  SV.fmtDate = fmtDate;

  /* ---------- navigasjon, bunn ---------- */
  function renderNav(ctx) {
    const st = ctx.state, h = st.design.header, lang = ctx.lang;
    const logo = st.site.logo;
    const logoSrc = logo && logo.src ? (ctx.imgSrc ? ctx.imgSrc(logo.src) : logo.src) : '';
    const homeHref = ctx.mode === 'export' ? SV.pathFor(st, { page: 'home' }, lang) : '#';
    const other = lang === 'no' ? 'en' : 'no';
    const langBtn = (st.site.langs || []).length > 1
      ? (ctx.mode === 'export'
        ? `<a class="sv-lang" href="${esc(SV.pathFor(st, ctx.route, other))}" hreflang="${other}" lang="${other}" aria-label="${other === 'en' ? 'Switch to English' : 'Bytt til norsk'}" data-track="lang_toggle:${other}">${other.toUpperCase()}</a>`
        : `<button class="sv-lang" type="button" data-setlang="${other}" aria-label="${other === 'en' ? 'Switch to English' : 'Bytt til norsk'}">${other.toUpperCase()}</button>`)
      : '';
    const hiddenTarget = (to) => { if (ctx.mode !== 'export') return false; let id = String(to || ''); if (id.startsWith('page:')) id = id.slice(5); id = id.split('#')[0]; const pg = st.pages.find((x) => x.id === id); return !!pg && pg.visible === false; };
    const items = st.menu.filter((m) => m.visible !== false && !hiddenTarget(m.to)).map((m, i) => {
      const idx = st.menu.indexOf(m);
      const r = resolveTo(st, m.to, ctx);
      return `<a class="sv-navlink" href="${esc(r.href)}" data-to="${esc(m.to)}"${r.external ? ' target="_blank" rel="noopener noreferrer"' : ''}${editAttr(ctx, `menu.${idx}.label.${lang}`)}${ctx.edit ? ` data-linkpath="menu.${idx}.to"` : ''}>${esc(L(m.label, lang))}</a>`;
    }).join('');
    const brand = `<a class="sv-brand" href="${esc(homeHref)}" data-to="home#topp">` +
      (logoSrc ? `<img src="${esc(logoSrc)}" alt="${esc(L(logo.alt, lang))}"${ctx.edit ? ' data-img="site.logo"' : ''} class="sv-logo">` : '') +
      (h.wordmark ? `<span class="sv-wordmark"${editAttr(ctx, 'site.name')}>${esc(st.site.name)}</span>` : '') + `</a>`;
    const cls = `sv-nav sv-nav-logo-${h.logoSide} sv-nav-menu-${h.menuAlign} sv-nav-lang-${h.langPos}${h.sticky ? '' : ' sv-nav-static'}${h.blur ? ' sv-nav-blur' : ''}`;
    return `<header class="${cls}"><div class="sv-container sv-nav-in">` +
      `<div class="sv-nav-brand">${brand}${h.langPos === 'logo' ? langBtn : ''}</div>` +
      `<nav class="sv-menu" aria-label="Hovedmeny">${items}</nav>` +
      (h.langPos === 'logo' ? '' : `<div class="sv-nav-lang">${langBtn}</div>`) +
      `<button class="sv-burger" type="button" aria-label="Meny" aria-expanded="false"><span></span><span></span><span></span></button>` +
      `</div></header>`;
  }

  function renderFooter(ctx) {
    const st = ctx.state, f = st.footer;
    const links = (f.links || []).filter((l) => { let id = String(l.to || '').replace(/^page:/, '').split('#')[0]; const pg = st.pages.find((x) => x.id === id); return !(ctx.mode === 'export' && pg && pg.visible === false); }).map((l, i) => Link(ctx, l.to, 'sv-footlink', esc(L(l.label, ctx.lang)))).join('');
    return `<footer class="sv-footer" style="${secBg(f, st)}"><div class="sv-container">` +
      Tx(ctx, 'p', 'sv-foot', 'footer.text', f.text, true) + (links ? `<div class="sv-footlinks">${links}</div>` : '') + `</div></footer>`;
  }

  /* ---------- hel side ---------- */
  SV.renderBody = function (state, o) {
    const ctx = { state, lang: o.lang || 'no', mode: o.mode || 'export', edit: !!o.edit, route: o.route || { page: 'home' }, imgSrc: o.imgSrc };
    let main = '';
    if (ctx.route.article) {
      const a = state.articles.find((x) => x.id === ctx.route.article);
      if (a) {
        const ai = state.articles.indexOf(a);
        const backHref = ctx.mode === 'export' ? SV.pathFor(state, { page: 'home' }, ctx.lang) : '#';
        main = `<section class="sv-sec sv-article" style="padding-top:calc(150px * var(--sv-pad-scale));padding-bottom:calc(120px * var(--sv-pad-scale));"><div class="sv-container sv-container-narrow">` +
          `<a class="sv-back" href="${esc(backHref)}" data-to="home">${esc(L(state.ui.back, ctx.lang))}</a>` +
          `<div class="sv-label">${esc(fmtDate(a.date, ctx.lang))}</div>` +
          Tx(ctx, 'h1', 'sv-h2 sv-art-title', `articles.${ai}.title`, a.title) +
          (a.image && a.image.src ? Img(ctx, a.image, `articles.${ai}.image`, 'sv-art-hero', { style: 'aspect-ratio:16/9;' }) : '') +
          Tx(ctx, 'div', 'sv-body sv-rich', `articles.${ai}.body`, a.body, true) +
          (a.source && safeUrl(a.source) ? `<p class="sv-source"><a href="${esc(safeUrl(a.source))}" target="_blank" rel="noopener noreferrer">${esc(ctx.lang === 'en' ? 'Source' : 'Kilde')}</a></p>` : '') +
          `</div></section>`;
      }
    } else {
      const pi = state.pages.findIndex((p) => p.id === (ctx.route.page || 'home'));
      const page = state.pages[pi] || state.pages[0];
      const idx = state.pages.indexOf(page);
      main = page.sections.filter((s) => ctx.edit || s.visible !== false).map((s, si) => {
        const c = Object.assign({}, ctx, { pi: idx, si });
        return SECTION[s.type] ? SECTION[s.type](c, s) : '';
      }).join('');
    }
    return renderNav(ctx) + `<main class="sv-main">${main}</main>` + renderFooter(ctx);
  };

  /* ---------- meta (kun eksport) ---------- */
  SV.pageMeta = function (state, route, lang) {
    let title, desc, ogImg = state.site.ogImage;
    if (route.article) {
      const a = state.articles.find((x) => x.id === route.article);
      title = (a ? L(a.title, lang) + ' – ' : '') + state.site.name; desc = a ? L(a.summary, lang) : '';
      if (a && a.image && a.image.src) ogImg = a.image.src;
    } else {
      const p = SV.pageById(state, route.page || 'home');
      title = !p || p.slug === '' ? L(state.site.title, lang) : L(p.title, lang) + ' – ' + state.site.name;
      desc = L(state.site.description, lang);
    }
    return { title, desc, ogImg };
  };

  /* ---------- CSS ---------- */
  SV.css = function (state, opt) {
    opt = opt || {};
    const d = state.design, c = d.colors, h = d.header;
    const hf = SV.fontStack(d.fonts.heading), bf = SV.fontStack(d.fonts.body);
    const bgc = safeColor(c.bg, '#1C2260');
    let bg = `background:${bgc};`;
    if (d.bgMode === 'gradient') bg = `background:linear-gradient(${clamp(Number(d.bgAngle) || 160, 0, 360)}deg,${bgc},${safeColor(d.bgColor2, '#2B1F6E')});background-attachment:fixed;`;
    if (d.bgMode === 'image' && d.bgImage && d.bgImage.src) {
      const u = (opt.imgSrc ? opt.imgSrc(d.bgImage.src) : d.bgImage.src).replace(/["'()\\]/g, '');
      const ov = clamp(Number(d.bgOverlay) || 0, 0, 100);
      bg = `background:linear-gradient(color-mix(in srgb,${bgc} ${ov}%,transparent),color-mix(in srgb,${bgc} ${ov}%,transparent)),url("${u}") ${clamp(Number(d.bgImage.x), 0, 100)}% ${clamp(Number(d.bgImage.y), 0, 100)}%/cover ${opt.fixedBg === false ? 'scroll' : 'fixed'};`;
    }
    const R = clamp(Number(d.radius) || 0, 0, 40);
    const card = { outline: 'background:var(--sv-card);border:1px solid var(--sv-border);', filled: 'background:var(--sv-surface);border:1px solid transparent;', elevated: 'background:var(--sv-card);border:1px solid var(--sv-border);box-shadow:0 12px 40px rgba(0,0,0,.28);' }[d.cardStyle] || '';
    const btnR = d.buttonStyle === 'pill' ? '999px' : R + 'px';
    const prim = d.buttonStyle === 'filled' || d.buttonStyle === 'pill' ? 'background:var(--sv-accent);color:#fff;' : 'background:transparent;color:var(--sv-accent);';
    const cw = clamp(Number(d.containerWidth) || 1160, 720, 1600);
    const ps = clamp(Number(d.sectionPad) || 100, 30, 200) / 100;
    const hw = clamp(Number(d.headingWeight) || 500, 300, 800), bw = clamp(Number(d.bodyWeight) || 300, 300, 600);
    const hs = clamp(Number(d.headingScale) || 100, 70, 140) / 100, h1s = clamp(Number(d.hero.h1Scale) || 100, 60, 140) / 100;
    const logoH = clamp(Number(h.logoHeight) || 42, 16, 120);
    const al = d.align === 'center' ? 'center' : 'left';
    return `
.sv-root{container-type:inline-size;container-name:sv;position:relative;--sv-bg:${bgc};--sv-surface:${safeColor(c.surface, '#222870')};--sv-text:${safeColor(c.text, '#F5F2EB')};--sv-text2:${safeColor(c.text2, '#8890CC')};--sv-accent:${safeColor(c.accent, '#FF6B6B')};--sv-accent2:${safeColor(c.accent2, '#BDB8E4')};
--sv-border:color-mix(in srgb,var(--sv-text2) 20%,transparent);--sv-card:color-mix(in srgb,var(--sv-text) 4%,transparent);--sv-navbg:color-mix(in srgb,var(--sv-bg) 90%,transparent);
--sv-hf:${hf};--sv-bf:${bf};--sv-pad-scale:${ps};--sv-r:${R}px;--sv-cw:${cw}px;
${bg}color:var(--sv-text);font-family:var(--sv-bf);font-weight:${bw};font-size:${clamp(Number(d.baseSize) || 16, 13, 22)}px;line-height:1.65;-webkit-font-smoothing:antialiased;text-wrap:pretty;overflow-x:clip;}
.sv-root *,.sv-root *::before,.sv-root *::after{box-sizing:border-box}
.sv-root :where(h1,h2,h3,p){margin:0}
.sv-root a{color:inherit}
.sv-hidden{opacity:.35;outline:2px dashed var(--sv-accent);outline-offset:-4px}
.sv-container{max-width:var(--sv-cw);margin:0 auto;padding:0 52px}
.sv-container-narrow{max-width:780px}
.sv-label{display:flex;align-items:center;gap:12px;font-size:.6875em;font-weight:600;letter-spacing:4px;${d.uppercaseLabels ? 'text-transform:uppercase;' : ''}color:var(--sv-accent);margin-bottom:28px}
.sv-label::before{content:'';width:28px;height:1px;background:var(--sv-accent);flex-shrink:0}
.sv-label-c{justify-content:center}
.sv-h1{font-family:var(--sv-hf);font-size:clamp(${Math.round(64 * h1s)}px,${(9 * h1s).toFixed(2)}cqw,${Math.round(112 * h1s)}px);font-weight:${hw};line-height:1.04;letter-spacing:-1.5px;margin-bottom:28px}
.sv-h2{font-family:var(--sv-hf);font-size:clamp(${Math.round(26 * hs)}px,${(3.5 * hs).toFixed(2)}cqw,${Math.round(44 * hs)}px);font-weight:${hw};line-height:1.16;letter-spacing:${Number(d.headingTracking) || 0}px;margin-bottom:22px}
.sv-h3{font-family:var(--sv-hf);font-size:1.25em;font-weight:${hw};color:var(--sv-text);margin-bottom:8px}
.sv-body{font-size:1em;color:var(--sv-text2);line-height:1.8}
.sv-rich{white-space:pre-line}
.sv-italic{margin-top:24px;font-size:.94em;font-style:italic;color:var(--sv-accent);line-height:1.7}
.sv-eyebrow{font-size:.6875em;font-weight:600;letter-spacing:4px;text-transform:uppercase;color:var(--sv-accent);margin-bottom:28px}
.sv-tagline{font-family:var(--sv-hf);font-size:clamp(${Math.round(30 * h1s)}px,${(5 * h1s).toFixed(2)}cqw,${Math.round(58 * h1s)}px);font-style:italic;font-weight:400;line-height:1.25;color:var(--sv-accent);max-width:560px;margin-bottom:28px}
.sv-hero-body{font-size:.94em;line-height:1.8;color:var(--sv-text2);max-width:440px;margin-bottom:52px}
.sv-btns{display:flex;gap:14px;flex-wrap:wrap}.sv-btns-c{justify-content:center}
.sv-btn{display:inline-block;padding:14px 42px;border:1px solid var(--sv-accent);font-size:.75em;font-weight:600;letter-spacing:2.5px;text-transform:uppercase;text-decoration:none;cursor:pointer;transition:background .2s,color .2s,border-color .2s;border-radius:${btnR}}
.sv-btn-primary{${prim}}
.sv-btn-primary:hover{background:var(--sv-accent);color:#fff;filter:${d.buttonStyle === 'outline' ? 'none' : 'brightness(1.1)'}}
.sv-btn-secondary{border-color:var(--sv-border);color:var(--sv-text2);background:transparent}
.sv-btn-secondary:hover{border-color:var(--sv-text2);color:var(--sv-text)}
.sv-sec{position:relative;text-align:${al}}
.sv-al-center{text-align:center}.sv-al-left{text-align:left}
.sv-al-center .sv-label{justify-content:center}.sv-al-center .sv-pillar,.sv-al-center .sv-card{text-align:center}
.sv-al-center .sv-btns{justify-content:center}.sv-al-center .sv-tagline,.sv-al-center .sv-hero-body{margin-left:auto;margin-right:auto}
/* topp */
.sv-nav{position:sticky;top:0;z-index:50;padding:10px 0;height:calc(${logoH}px + 20px);transition:background .3s,border-color .3s;border-bottom:1px solid transparent}
.sv-nav-static{position:relative}
.sv-nav.is-scrolled{background:var(--sv-navbg);border-bottom-color:var(--sv-border)}
.sv-nav-blur.is-scrolled{-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}
.sv-nav-in{display:flex;align-items:center;gap:28px;height:100%}
.sv-nav-brand{display:flex;align-items:center;gap:16px;order:1}
.sv-brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-family:var(--sv-hf);font-size:27px;font-weight:${hw};color:var(--sv-text)}
.sv-logo{height:${logoH}px;width:auto;display:block;flex-shrink:0}
.sv-menu{display:flex;gap:40px;order:2;margin-left:auto}
.sv-nav-lang{order:3}
.sv-navlink{font-size:.6875em;font-weight:600;letter-spacing:2px;text-transform:uppercase;text-decoration:none;color:var(--sv-text2);white-space:nowrap;transition:color .2s}
.sv-navlink:hover{color:var(--sv-accent)}
.sv-lang{background:transparent;border:1px solid var(--sv-border);color:var(--sv-text2);font:inherit;font-size:10px;font-weight:600;letter-spacing:2px;padding:6px 12px;cursor:pointer;text-decoration:none;display:inline-block;border-radius:${R}px;transition:all .2s}
.sv-lang:hover{border-color:var(--sv-accent);color:var(--sv-accent)}
.sv-nav-logo-right .sv-nav-brand{order:3}.sv-nav-logo-right .sv-menu{order:1;margin-left:0;margin-right:auto}.sv-nav-logo-right .sv-nav-lang{order:2}
.sv-nav-logo-right .sv-nav-in{flex-direction:row}
.sv-nav-menu-center .sv-nav-in{display:grid;grid-template-columns:1fr auto 1fr}
.sv-nav-menu-center .sv-menu{margin:0;justify-self:center;grid-column:2;grid-row:1}
.sv-nav-menu-center .sv-nav-brand{grid-column:1;grid-row:1}.sv-nav-menu-center .sv-nav-lang{grid-column:3;grid-row:1;justify-self:end}
.sv-nav-menu-center.sv-nav-logo-right .sv-nav-brand{grid-column:3;justify-self:end}.sv-nav-menu-center.sv-nav-logo-right .sv-nav-lang{grid-column:1;justify-self:start}
.sv-burger{display:none;background:transparent;border:1px solid var(--sv-border);width:40px;height:36px;padding:0 9px;cursor:pointer;flex-direction:column;justify-content:center;gap:5px;order:4;border-radius:${R}px}
.sv-burger span{display:block;height:1.5px;background:var(--sv-text2)}
/* hero */
.sv-main{margin-top:calc(-1 * (${logoH}px + 20px))}
.sv-nav-static+.sv-main{margin-top:0}
.sv-hero{display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:0 !important}
.sv-hero-text{display:flex;flex-direction:column;justify-content:center;padding:calc(120px * var(--sv-pad-scale)) clamp(32px,4cqw,60px) calc(100px * var(--sv-pad-scale)) max(52px,calc((100cqw - var(--sv-cw)) / 2 + 52px))}
.sv-hero-visual{position:relative;min-height:60cqh;align-self:stretch}
.sv-hero-visual .sv-spiral,.sv-hero-visual .sv-hero-img{position:absolute;inset:0;width:100%;height:100%}
.sv-hero-img{overflow:hidden}.sv-hero-img img{width:100%;height:100%;object-fit:cover}
.sv-spiral canvas{display:block;width:100%;height:100%}
.sv-hero-text-right .sv-hero-text,.sv-hero-text-right{}
.sv-hero-text-right .sv-hero-text{order:2;padding:calc(120px * var(--sv-pad-scale)) max(52px,calc((100cqw - var(--sv-cw)) / 2 + 52px)) calc(100px * var(--sv-pad-scale)) clamp(32px,4cqw,60px)}
.sv-hero-text-right .sv-hero-visual{order:1}
.sv-hero-centered{grid-template-columns:1fr;text-align:center}
.sv-hero-centered .sv-hero-text{align-items:center;padding:calc(110px * var(--sv-pad-scale)) 32px calc(90px * var(--sv-pad-scale));order:2}
.sv-hero-centered .sv-hero-visual{order:1;min-height:42cqh}
.sv-hero-centered .sv-btns{justify-content:center}.sv-hero-centered .sv-tagline,.sv-hero-centered .sv-hero-body{margin-left:auto;margin-right:auto}
/* seksjoner */
.sv-phil-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:80px;align-items:start}
.sv-pillars{display:flex;flex-direction:column;gap:40px;padding-top:4px}
.sv-pillar{display:flex;gap:20px}
.sv-pn{font-family:var(--sv-hf);font-size:.75em;color:var(--sv-accent);opacity:.7;flex-shrink:0;padding-top:4px}
.sv-prod-head{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:40px;align-items:end;margin-bottom:60px}
.sv-prod-head .sv-h2{margin:0}
.sv-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));gap:16px}
.sv-card{${card}padding:32px;border-radius:var(--sv-r);transition:border-color .2s,transform .2s;display:block;text-decoration:none;color:inherit}
.sv-card-link{cursor:pointer}.sv-card-link:hover{border-color:color-mix(in srgb,var(--sv-accent) 40%,transparent);transform:translateY(-3px)}
.sv-card-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}
.sv-cat{font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:var(--sv-text2)}
.sv-pill{font-size:10px;font-weight:600;letter-spacing:1px;text-transform:uppercase;padding:3px 10px;border-radius:100px;border:1px solid}
.sv-st-live{color:color-mix(in srgb,var(--sv-text) 45%,#27b57a);background:rgba(39,181,122,.12);border-color:rgba(39,181,122,.4)}
.sv-st-soon{color:color-mix(in srgb,var(--sv-text) 50%,#8B85C1);background:rgba(139,133,193,.12);border-color:rgba(139,133,193,.4)}
.sv-st-dev{color:color-mix(in srgb,var(--sv-text) 45%,#E08A4A);background:rgba(224,138,74,.12);border-color:rgba(224,138,74,.4)}
.sv-gal{margin-top:72px;position:relative}
.sv-gal-track{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;outline-offset:4px}
.sv-gal-track::-webkit-scrollbar{display:none}
.sv-gal{--pv:3}
.sv-gal-slide{margin:0;flex:0 0 100%;scroll-snap-align:start;min-width:0}
@container sv (min-width:700px){.sv-gal-slide{flex-basis:calc((100% - 16px*(min(var(--pv),2) - 1))/min(var(--pv),2))}}
@container sv (min-width:1040px){.sv-gal-slide{flex-basis:calc((100% - 16px*(var(--pv) - 1))/var(--pv))}}
.sv-gal[data-mode=full] .sv-gal-slide{flex:0 0 100%}
.sv-gal[data-mode=max] .sv-gal-slide{flex:0 0 100%}
@container sv (min-width:700px){.sv-gal[data-mode=max] .sv-gal-slide{flex:0 0 min(100%,var(--gw))}}
.sv-gal-auto:not(.sv-img-empty){aspect-ratio:auto!important}
.sv-gal-auto:not(.sv-img-empty) img{height:auto;object-fit:initial}
.sv-gal-img.sv-img-empty{aspect-ratio:4/3}
.sv-gal-grid .sv-gal-track{display:grid;overflow:visible;grid-template-columns:1fr}
@container sv (min-width:700px){.sv-gal-grid .sv-gal-track{grid-template-columns:repeat(min(var(--pv),2),minmax(0,1fr))}}
@container sv (min-width:1040px){.sv-gal-grid .sv-gal-track{grid-template-columns:repeat(var(--pv),minmax(0,1fr))}}
.sv-gal-grid .sv-gal-slide{flex-basis:auto}
.sv-gal-img{width:100%;overflow:hidden;border-radius:var(--sv-radius)}
.sv-gal-img img{display:block;width:100%;height:100%;object-fit:cover}
.sv-gal-cap{font-size:14px;color:var(--sv-text2);margin-top:10px;min-height:1em}
.sv-gal-nav{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}
.sv-gal-btn{width:44px;height:44px;border-radius:50%;border:1px solid color-mix(in srgb,var(--sv-text) 30%,transparent);background:transparent;color:var(--sv-text);font-size:22px;line-height:1;cursor:pointer}
.sv-gal-btn:hover{border-color:var(--sv-accent);color:var(--sv-accent)}
.sv-img-empty{display:flex;align-items:center;justify-content:center;border:1px dashed color-mix(in srgb,var(--sv-text) 35%,transparent);color:var(--sv-text2);min-height:140px}
.sv-card-name{font-size:1.625em;margin-bottom:10px}
.sv-card-logo{height:44px;width:auto;margin-bottom:10px}.sv-card-logo img{height:44px;width:auto;display:block;object-fit:contain}
.sv-card-desc{font-size:.875em;color:var(--sv-text2);line-height:1.75}
.sv-people{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:20px;margin-top:52px}
.sv-person{padding:44px;position:relative}
.sv-avatar{width:48px;height:48px;border-radius:50%;background:linear-gradient(135deg,var(--sv-accent2),color-mix(in srgb,var(--sv-accent2) 70%,#fff));font-family:var(--sv-hf);font-size:16px;color:#0A0C2E;margin-bottom:28px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.sv-al-center .sv-avatar{margin-left:auto;margin-right:auto}
.sv-avatar-img{width:96px;height:96px;background:none}
.sv-pname{font-size:1.375em;margin-bottom:6px}
.sv-role{font-size:.6875em;font-weight:600;letter-spacing:2.5px;text-transform:uppercase;color:var(--sv-accent);margin-bottom:18px}
.sv-contact-in{max-width:580px;margin:0 auto;text-align:center}
.sv-contact-body{margin:0 auto 52px}
.sv-rt-grid{display:grid;grid-template-columns:1fr 1fr;gap:64px;align-items:center}
.sv-rt-noimg{grid-template-columns:1fr}
.sv-rt-left .sv-rt-img{order:-1}
.sv-rt-top .sv-rt-grid{grid-template-columns:1fr}.sv-rt-top .sv-rt-img{order:-1}
.sv-img{overflow:hidden;border-radius:var(--sv-r);position:relative}
.sv-img img{display:block;max-width:100%}
.sv-img:not([style*="aspect-ratio"]) img{width:100%;height:auto}
.sv-img-empty{display:flex;align-items:center;justify-content:center;min-height:120px;border:1px dashed var(--sv-border);color:var(--sv-text2);font-size:13px;cursor:pointer}
.sv-video{width:100%;display:block;border-radius:var(--sv-r);background:#000;max-height:80vh}
.sv-caption{font-size:.8125em;color:var(--sv-text2);margin-top:10px}
.sv-art-img{margin:-32px -32px 22px;border-radius:var(--sv-r) var(--sv-r) 0 0}
.sv-art-hero{margin:28px 0}
.sv-back{display:inline-block;margin-bottom:28px;font-size:.8125em;color:var(--sv-text2);text-decoration:none}.sv-back:hover{color:var(--sv-accent)}
.sv-source{margin-top:28px;font-size:.8125em}.sv-source a{color:var(--sv-accent)}
.sv-footer{border-top:1px solid var(--sv-border);padding:28px 0;text-align:center}
.sv-foot{font-size:.6875em;color:var(--sv-text2);letter-spacing:.3px;line-height:1.6}
.sv-footlinks{margin-top:10px;display:flex;gap:18px;justify-content:center;flex-wrap:wrap}.sv-footlink{font-size:.6875em;color:var(--sv-text2)}
/* animasjon */
.sv-js .sv-reveal{opacity:0;transform:translateY(24px);transition:opacity .9s ease-out,transform .9s ease-out}
.sv-js .sv-reveal.sv-in{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){.sv-js .sv-reveal{opacity:1;transform:none;transition:none}}
/* responsivt (container query: virker også i forhåndsvisningsrammen) */
@container sv (max-width:1024px){
 .sv-hero{grid-template-columns:1fr}
 .sv-hero-text,.sv-hero-text-right .sv-hero-text{padding:100px 24px 60px;order:1}
 .sv-hero-visual{display:none}.sv-vis-mobile .sv-hero-visual{display:block;min-height:50cqw;order:2}
}
@container sv (max-width:900px){.sv-rt-grid{grid-template-columns:1fr}}
@container sv (max-width:768px){
 .sv-menu{display:none;position:absolute;top:100%;left:0;right:0;flex-direction:column;gap:0;background:var(--sv-bg);border-bottom:1px solid var(--sv-border);padding:8px 24px 16px;margin:0}
 .sv-menu.is-open{display:flex}
 .sv-menu .sv-navlink{padding:14px 0;border-bottom:1px solid var(--sv-border)}
 .sv-burger{display:flex}
 .sv-nav-in{gap:14px}.sv-nav-brand{margin-right:auto}.sv-nav-logo-right .sv-nav-brand{margin-right:0;margin-left:auto}
 .sv-nav-menu-center .sv-nav-in{display:flex}
 .sv-nav-logo-right .sv-menu{margin:0}.sv-nav-logo-right .sv-burger{order:0}
 .sv-nav-logo-right .sv-nav-lang{order:0}
}
@container sv (max-width:680px){.sv-container{padding:0 24px}.sv-person{padding:32px}.sv-btn{padding:14px 28px}}
`;
  };

  SV.fontFaceCss = function (state, urlFor) { // eksport: @font-face for valgte fonter
    const d = state.design, out = [];
    const used = [...new Set([d.fonts.heading, d.fonts.body])];
    for (const n of used) {
      const f = fontByName(n), ws = f.weights || SV.WEIGHTS;
      for (const w of ws) {
        const un = urlFor(f, w, 'normal');
        if (un) out.push(`@font-face{font-family:'${f.name}';font-style:normal;font-weight:${w};font-display:swap;src:url(${un}) format('woff2')}`);
        const ui = f.italic && w === 400 ? urlFor(f, w, 'italic') : null;
        if (ui) out.push(`@font-face{font-family:'${f.name}';font-style:italic;font-weight:${w};font-display:swap;src:url(${ui}) format('woff2')}`);
      }
    }
    return out.join('\n');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SV; else root.SV = SV;
})(typeof window !== 'undefined' ? window : globalThis);
