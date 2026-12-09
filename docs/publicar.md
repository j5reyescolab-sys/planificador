# Publicar

`.github/workflows/pages.yml` prueba, compila y publica en GitHub Pages en cada push a `main`.

Activarlo (una vez, en github.com → repo → Settings):
1. General → Danger zone → Change visibility → **Public** (Pages gratis exige repo público).
2. Pages → Build and deployment → Source: **GitHub Actions**.
3. Actions → "Publicar en GitHub Pages" → Run workflow (o hacer cualquier push).
URL: `https://j5reyescolab-sys.github.io/planificador/`.

Alternativa sin hacerlo público: Vercel o Netlify (gratis), importando el repo
(build `npm run build`, carpeta `dist`).
