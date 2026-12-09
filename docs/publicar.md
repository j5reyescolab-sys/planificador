# Publicar

`.github/workflows/pages.yml` prueba, compila y publica en GitHub Pages en cada push a `main`.

Activarlo (una vez, en github.com → repo → Settings):
1. General → Danger zone → Change visibility → **Public** (Pages gratis exige repo público).
2. Pages → Build and deployment → Source: **GitHub Actions**.
3. Actions → "Publicar en GitHub Pages" → Run workflow (o hacer cualquier push).
URL: `https://j5reyescolab-sys.github.io/planificador/`.

Alternativa sin hacerlo público: Vercel o Netlify (gratis), importando el repo
(build `npm run build`, carpeta `dist`).

## PWA (módulo 9)
`public/manifest.webmanifest` + iconos + `public/sw.js` (se registra solo en producción desde
`main.tsx`). Páginas: red primero y copia guardada sin conexión; assets: copia primero y se
refrescan. Instalar: botón en Perfil → «App y copia de seguridad» (Chrome/Android) o Compartir →
«Añadir a pantalla de inicio» (iPhone). Copia de seguridad en JSON (`data/backup.ts`).
Si cambias la estrategia de caché, sube `VERSION` en `sw.js`.
