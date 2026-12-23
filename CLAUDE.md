# Straverso.com

Statisk markedsside for Straverso AS (norsk UI, `<html lang="no">`, engelsk på `/en/`). Ingen serverkode, database eller innlogging.

## Slik fungerer det
- `content/site.json` er hele innholdet og designet. Bilder ligger i `content/img/`, faste filer i `public/`.
- `src/render.js` (felles renderer) og `src/behaviors.js` brukes både av bygget og av redigeringsartifakten.
- `node build.mjs` skriver `site/`. `node serve.mjs` er lokal testserver (`npm run dev`).
- `vercel.json`: ingen framework, byggekommando `node build.mjs`, output `site`, sikkerhetshoder inkl. streng CSP.
- Redigering skjer i artifakten «Straverso – nettstedsredigering». Versjonen markert ★ der publiseres hit.
- Skjema: `mailto` inntil videre. Fonter er selvhostet (@fontsource, SIL OFL).

## Regler
- Ikke publiser til GitHub/Vercel før eieren sier ifra.
- All tekst er norsk bokmål, med engelsk parallelt.
- Se `NOTATER.md` og `docs/` for status og valg.
