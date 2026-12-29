# ICP Music Platform

Scaffold inicial de la plataforma descrita en [idea.md](idea.md). El MVP usa una única aplicación Angular con rutas públicas, de artista y de administración, y cuatro canisters de dominio vacíos (`users`, `music`, `audio` y `analytics`) más el canister de assets `frontend`.

## Requisitos

- Node.js `22.22.3` o una versión compatible indicada en `frontend/package.json`.
- DFX instalado en un entorno compatible con ICP local.
- npm incluido con Node.js.

## Desarrollo de Angular

Desde `frontend/`:

```sh
npm install
npm start
```

El servidor de Angular sirve las páginas de ejemplo. No requiere DFX para la vista local.

## Despliegue local con DFX

Desde la raíz del repositorio:

```sh
cd frontend
npm install
npm run build
cd ..
dfx start --background
dfx deploy
```

`dfx deploy` muestra la URL local del canister `frontend`. Hay que volver a ejecutar `npm run build` antes de desplegar cambios del frontend. El build genera HTML estático para las rutas públicas marcadas como `RenderMode.Prerender` en `frontend/src/app/app.routes.server.ts`; no se despliega ni ejecuta un servidor Node.js en el canister.

Las rutas públicas con IDs dinámicos y el sitemap requerirán generación a partir del catálogo cuando exista contenido y esté definida la integración con `music`. Las rutas de artista y administración son solo estructura: todavía no incluyen guards ni autorización. No deben considerarse protegidas hasta implementar controles de acceso tanto en Angular como en los canisters.

## Límites del scaffold

- Angular no crea actores ni llama todavía a canisters. Las integraciones irán en servicios/adaptadores por dominio, una vez definidos y generados los contratos Candid; no se añade un gateway.
- Los canisters Motoko están vacíos. Cada dominio debe validar los permisos usando el caller; la comprobación de roles entre canisters debe limitarse a callers de confianza.
- La subida de audio y su reproducción solo tienen límites conceptuales por ahora; no se fija un protocolo Candid ni HTTP de streaming.
- El tema `music-dark`, su paleta y las utilidades/componentes Tailwind + DaisyUI se configuran centralmente en `frontend/src/styles.css`.
- `idea.md` se conserva como documento de requisitos; la decisión confirmada del MVP es una sola app Angular, no cuatro.

Para cambiar el tema, edita el bloque `@plugin "daisyui/theme"` en `frontend/src/styles.css`. Las rutas del prerender y el sitemap deberán actualizarse mediante el proceso de build cuando se conecte el catálogo.
