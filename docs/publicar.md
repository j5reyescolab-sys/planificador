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

## Copia en tu cuenta de Google (no perder el perfil)
Los datos viven en el navegador de ese dispositivo (IndexedDB). Para no perderlos: Perfil → «App y
copia de seguridad» → archivo `.json` o **Guardar en Google** (carpeta oculta de Drive solo para
esta app; no lee correo ni otros archivos). Restaurar: onboarding («¿Ya usabas la app?») o Perfil.
Configuración única de Google (gratis, ~5 min, la hace el dueño de la cuenta):
1. console.cloud.google.com → proyecto nuevo → APIs y servicios → Biblioteca → activar **Google Drive API**.
2. Pantalla de consentimiento OAuth: tipo Externo, nombre «Planificador», añade tu Gmail en **Usuarios de prueba** y el permiso `.../auth/drive.appdata`.
3. Credenciales → Crear ID de cliente OAuth → Aplicación web → Orígenes JavaScript autorizados: `https://j5reyescolab-sys.github.io` (y `http://localhost:4173` para probar).
4. Copia el «ID de cliente» y pégalo en la app (Perfil → ID de cliente de Google). Opcional: variable `VITE_GOOGLE_CLIENT_ID` al compilar.
No se pudo probar aquí (sin cuenta de Google): verificar en el dispositivo real.
