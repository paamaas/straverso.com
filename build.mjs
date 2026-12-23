// Bygger det statiske nettstedet (site/) fra content/site.json. Ingen kjøretidskode på serveren.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const SV = require('./src/render.js');
const root = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(root, 'site');
const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const mk = (p) => fs.mkdirSync(p, { recursive: true });
const write = (p, s) => { mk(path.dirname(p)); fs.writeFileSync(p, s); };
const copyDir = (a, b) => { if (!fs.existsSync(a)) return; mk(b); for (const e of fs.readdirSync(a, { withFileTypes: true })) { const s = path.join(a, e.name), d = path.join(b, e.name); e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d); } };

fs.rmSync(OUT, { recursive: true, force: true });
mk(OUT);

const saved = JSON.parse(rd('content/site.json'));
const st = SV.mergeDefaults(saved, SV.defaultState());
const E = SV.esc, L = SV.L;
const base = st.site.url.replace(/\/$/, '');

/* statiske filer */
copyDir(path.join(root, 'public'), OUT);
copyDir(path.join(root, 'content/img'), path.join(OUT, 'img'));
mk(path.join(OUT, 'vendor'));
fs.copyFileSync(path.join(root, 'node_modules/three/build/three.module.min.js'), path.join(OUT, 'vendor/three.module.min.js'));

/* fonter (selvhostet, ingen forespørsler til Google) */
const fontsUsed = [...new Set([st.design.fonts.heading, st.design.fonts.body])];
const missing = [];
const fontCss = SV.fontFaceCss(st, (f, w, style) => {
  const file = `${f.pkg}-latin-${w}-${style}.woff2`;
  const src = path.join(root, 'node_modules/@fontsource', f.pkg, 'files', file);
  if (!fs.existsSync(src)) { missing.push(file); return null; }
  mk(path.join(OUT, 'fonts')); fs.copyFileSync(src, path.join(OUT, 'fonts', file));
  return `/fonts/${file}`;
});
if (missing.length) console.warn('Mangler fontfiler (hoppes over):', missing.join(', '));

/* CSS og JS */
const css = `html,body{margin:0;background:${st.design.colors.bg}}\n` + fontCss + '\n' + SV.css(st);
write(path.join(OUT, 'assets/site.css'), css);
write(path.join(OUT, 'assets/site.js'), rd('src/behaviors.js') + `\n;(function(){var r=document.querySelector('.sv-root');if(r)SVB.init(r,{threeUrl:'/vendor/three.module.min.js',track:true});})();\n`);
if (st.site.analytics) {
  write(path.join(OUT, 'assets/va.js'), "window.va=window.va||function(){(window.vaq=window.vaq=window.vaq||[]).push(arguments)};window.si=window.si||function(){(window.siq=window.siq||[]).push(arguments)};\n");
}

/* sider */
const langs = st.site.langs && st.site.langs.length ? st.site.langs : ['no'];
const routes = [];
for (const p of st.pages) if (p.visible !== false) routes.push({ page: p.id });
for (const a of st.articles) if (a.visible !== false) routes.push({ article: a.id });

const abs = (u) => (/^https?:/.test(u) ? u : base + u);
const htmlFor = (route, lang) => {
  const m = SV.pageMeta(st, route, lang);
  const body = SV.renderBody(st, { lang, mode: 'export', route });
  const alt = langs.map((l) => `<link rel="alternate" hreflang="${l}" href="${E(base + SV.pathFor(st, route, l))}">`).join('\n');
  const url = base + SV.pathFor(st, route, lang);
  const ld = route.page === 'home' || (!route.article && !route.page) ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: 'Straverso AS', legalName: 'Straverso AS', url: base, logo: base + '/apple-icon.png', email: st.footer && 'post@straverso.com', address: { '@type': 'PostalAddress', addressLocality: 'Tønsberg', addressCountry: 'NO' }, taxID: '937560834', duns: '348438692' }).replace(/</g, '\\u003c')}</script>` : '';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${E(m.title)}</title>
<meta name="description" content="${E(m.desc)}">
<link rel="canonical" href="${E(url)}">
${alt}
<meta property="og:type" content="website"><meta property="og:site_name" content="${E(st.site.name)}"><meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'nb_NO'}">
<meta property="og:title" content="${E(m.title)}"><meta property="og:description" content="${E(m.desc)}"><meta property="og:url" content="${E(url)}"><meta property="og:image" content="${E(abs(m.ogImg || ''))}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${E(m.title)}"><meta name="twitter:description" content="${E(m.desc)}"><meta name="twitter:image" content="${E(abs(m.ogImg || ''))}">
<link rel="icon" href="${E(st.site.favicon || '/icon.svg')}"><link rel="apple-touch-icon" href="/apple-icon.png">
<link rel="stylesheet" href="/assets/site.css">
${ld}
</head>
<body>
<div class="sv-root">
${body}
</div>
${st.site.analytics ? '<script src="/assets/va.js"></script><script defer src="/_vercel/insights/script.js"></script>' : ''}
<script src="/assets/site.js" defer></script>
</body>
</html>
`;
};
const outFile = (route, lang) => path.join(OUT, SV.pathFor(st, route, lang).replace(/^\//, ''), 'index.html');
let n = 0;
for (const lang of langs) for (const r of routes) { write(outFile(r, lang), htmlFor(r, lang)); n++; }

write(path.join(OUT, '404.html'), `<!doctype html><html lang="no"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fant ikke siden – ${E(st.site.name)}</title><link rel="stylesheet" href="/assets/site.css"></head><body><div class="sv-root"><main class="sv-main" style="margin:0"><section class="sv-sec" style="padding:160px 0"><div class="sv-container"><div class="sv-label">404</div><h1 class="sv-h2">Fant ikke siden</h1><p class="sv-body">Siden finnes ikke eller er flyttet. <a href="/" style="color:var(--sv-accent)">Til forsiden</a></p></div></section></main></div></body></html>`);
write(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
const urls = [];
for (const lang of langs) for (const r of routes) urls.push(`<url><loc>${E(base + SV.pathFor(st, r, lang))}</loc></url>`);
write(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);

console.log(`OK: ${n} sider bygget i site/ (fonter: ${fontsUsed.join(', ')})`);
