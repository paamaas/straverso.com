# Notater: nettsted og redigeringsartifakt (oppdatert 2026-12-04)

## Status
- Repo: github.com/paamaas/straverso.com (offentlig). Klonet og lest.
- Vercel-prosjekt: v0-straverso-marketing-website (Next.js 16, produksjon READY, domener straverso.com og www).
- Skriving til GitHub fra Claude er IKKE mulig ennå: Claude GitHub App mangler på repoet.
- Vercel Web Analytics svarer "not found" for prosjektet (ikke aktivert eller ingen data). Statistikk-API er derfor tomt.

## Dagens nettsted (kartlagt)
- Én side: Hero (3D-spiral, three.js), Om oss, Produkter (5 kort), Team (2 personer), Kontakt (mailto), bunntekst.
- Språk NO/EN via knapp i toppmeny (lib/translations.ts, lagres i localStorage).
- Fonter: Playfair Display og Inter via next/font (selvhostet av Next ved bygging).
- Temaer i CSS: Nattblå (standard), .t-kull, .t-kritt (ingen bryter på siden i dag).
- Ingen video, ingen skjema, ingen API-rute i repoet (CLAUDE.md nevner Resend, men ruten finnes ikke).
- Bilder: hero-s.svg (logo), concertus-mark.svg (134 kB), og-image.png, ikoner.
- Logo ligger øverst til venstre i dag.
- Vercel Analytics og Speed Insights lastes kun i produksjon.

## Valg så langt
- Beholde utseende og komponenter, men gjøre siden til ren statisk eksport (output: export) styrt av én content.json.
- Sikkerhetshoder legges i vercel.json (CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors).
- Redigeringsartifakt lagrer dine endringer i artifaktens egen database, atskilt fra designkoden, så de ikke overskrives.

## Åpne avklaringer
- Installere Claude GitHub App på paamaas/straverso.com (kreves for publisering).
- Aktivere Web Analytics i Vercel (kreves for statistikk).
- Vercel Analytics: bekreft personvernerklæring/informasjon, ingen informasjonskapsler brukes av Vercel Web Analytics, men siden bruker localStorage for språkvalg.
- Logo: bekreft at logoene (Straverso og Concertus) er dine egne.
- Fontlisens: Playfair Display og Inter er SIL Open Font License, fritt til kommersiell bruk.
- Concertus-lenke går til concertus.app (bekreft at domenet eies av Straverso).

## 2026-12-23 – første publisering
- Versjon «Karusell: iPhone-bilder» (v4) fra artifakten er lagt i `content/site.json` på grenen `static-site` for Vercel-forhåndsvisning. `main` er urørt.
- Concertus-skjermbilder (demodata, fra Apple Store-materiell) ligger i `content/img/`.
- Åpent: personvern-/informasjonskapselside, eierskap til logoer, `Playfair Display 300` mangler som fontfil (faller tilbake), kontaktskjema (mailto nå).
