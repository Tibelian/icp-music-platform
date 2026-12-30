# Plan del frontend para el rol `Listener`

## Propósito y alcance

Este documento desglosa el diseño y la implementación de la experiencia del rol `Listener` en la aplicación Angular única del MVP. Cubre páginas públicas que funcionan sin sesión y páginas personales que requieren autenticación con Internet Identity. Sirve como guía de trabajo por entregas verticales e identifica qué partes ya están ejecutadas frente a las que continúan pendientes.

El scaffold inicial conectaba rutas de ejemplo a `PageComponent`. El estado actual ya incluye el shell Listener y un primer catálogo local DEMO descrito abajo, pero aún no implementa autenticación, búsqueda, favoritos, playlists, reproducción, guards ni servicios que llamen a canisters. Los canisters Motoko están vacíos y todavía no hay contratos Candid generados. Cada fase de implementación debe respetar esa frontera y definir los contratos antes de integrar actores.

## Principios que se mantienen

- Una sola app Angular standalone, con límites de rutas y features públicos, de artista y de administración; no crear apps Angular separadas.
- Angular Router, TypeScript estricto y RxJS/Signals usados de forma consistente. Los componentes presentan estado y delegan lógica a servicios/adaptadores tipados; ningún componente crea actores ni manipula tipos Candid directamente.
- La identidad procede del `Principal` de Internet Identity. No hay contraseñas propias de la plataforma. Cada canister valida `caller` y autorización en backend; un guard del navegador es comodidad de UX, no una barrera de seguridad.
- No añadir un gateway. La app se comunica con adaptadores por dominio (`users`, `music`, `audio`, `analytics`) una vez que existan interfaces verificadas.
- El contenido musical y la reproducción pública no requieren perfil. Las operaciones personales sí requieren sesión y autorización del canister correspondiente.
- El frontend se despliega como assets estáticos en el `frontend-canister`. El prerender es de build estático; no se ejecuta un servidor Node.js en el canister.
- Las restricciones de audio siguen abiertas: se desea playback persistente y se han considerado recuperación de chunks y una posible entrega HTTP por rango para `HTMLAudio`, pero no se fija aquí un protocolo Candid, URL de streaming ni estrategia de buffering.
- Conservar el tema central `music-dark` y personalizable en `frontend/src/styles.css`, basado en Tailwind CSS y DaisyUI.

## Estado actual: shell y catálogo provisional

- **Slice 1 (shell y navegación): completado.** Existe un shell público Listener, navegación adaptativa, títulos por ruta, pantalla wildcard de no encontrado y placeholders reservados para Artist/Admin. La navegación Listener no incorpora enlaces globales a esas áreas; este trabajo no añade autenticación ni autorización real.
- **Catálogo público: parcialmente implementado como DEMO local.** `/explore` y los detalles `/artists/:id`, `/albums/:id` y `/songs/:id` leen `frontend/public/data/catalog.demo.json` a través de `CatalogService`. Los datos son ficticios, contienen solo metadatos y enlazan canciones, álbumes y artistas; no son un catálogo de producción ni una integración con `music`/`audio` canister o Candid.
- La carga comienza automáticamente en el navegador sin bloquear el arranque de la aplicación; el prerender no solicita la ruta relativa del JSON. La interfaz distingue carga, error de petición/formato/relaciones, catálogo vacío y entidad desconocida, y permite reintentar el fallo. El banner DEMO aclara que no hay reproducción ni integración backend.
- El parser valida estructura, campos requeridos, IDs únicos y coherencia de las relaciones antes de exponer el catálogo. Hay pruebas Vitest para carga, relaciones inválidas, JSON inválido, error de red, navegación directa a detalles y entidad no encontrada.
- **Pendiente:** acordar contratos de lectura pública de `music`, estado de publicación, paginación y errores; después sustituir la fuente local mediante un adaptador tipado. No considerar el catálogo provisional como cierre del Slice 0 o Slice 3.
- **Slice 2 (estados compartidos y accesibilidad): implementado.** `UiState` es una unión discriminada para carga, vacío, error, no encontrado y acceso denegado; `UiStateComponent` los presenta con roles/encabezados semánticos y clases DaisyUI basadas en tokens del tema. Se reutiliza en catálogo, 404 y áreas reservadas, sin añadir autorización ni comportamiento de negocio.
- `RouteAccessibilityService` enfoca el `h1` tras navegación Angular (usa el `main` como respaldo si el contenido aún carga) y actualiza una región polite con el encabezado de la página. `LiveAnnouncementComponent` también permite una prioridad assertive para anuncios urgentes; los errores inline se presentan como alertas.
- **Pruebas automatizadas del frontend:** la última ejecución de Vitest pasa 21 tests y cubre variantes/roles de `UiStateComponent`, acciones explícitas, headings de no encontrado/denegado, navegación con foco y anuncio, landmarks/skip link, además de las pruebas previas del shell y del catálogo. La auditoría manual completa con lector de pantalla, contraste y teclado móvil/escritorio sigue pendiente; las pruebas no certifican WCAG.

## Inventario de rutas y páginas

La tabla refleja las rutas declaradas hoy en `frontend/src/app/features/public/public.routes.ts`, `artist.routes.ts`, `admin.routes.ts` y `frontend/src/app/app.routes.ts`, junto con los requisitos de `idea.md`. El scaffold aún no asocia la sesión ni guards a esas rutas: las categorías de acceso describen el comportamiento objetivo, no controles ya implementados.

### Públicas: accesibles sin iniciar sesión

| Ruta | Página para `Listener` | Datos/objetivo | SEO objetivo |
|---|---|---|---|
| `/` | Landing/inicio público | Propuesta de valor, descubrimiento y enlaces a explorar e iniciar sesión. | `Organization` o `WebSite`; título, descripción, canonical y Open Graph. |
| `/about` | Acerca de | Información pública de la plataforma. | Indexable; metadata propia. |
| `/login` | Inicio de sesión | Iniciar con Internet Identity; al volver, recuperar el destino interno permitido si lo hay. | Pública técnicamente, `noindex`; nunca mostrar datos personales en el HTML prerenderizado. |
| `/explore` | Explorar catálogo | Listado público paginado de canciones publicadas; puntos de entrada al artista, álbum y playback. | Indexable como `CollectionPage`, con contenido público prerenderizable cuando esté disponible durante build. |
| `/search?q=...` | Resultados de búsqueda | Buscar por título, artista o género; la ruta declarada es `/search` y `q` es un query param, no un segmento adicional. | `noindex,follow`; canonical sin parámetros de tracking. |
| `/artists/:id` | Perfil público de artista | Datos del artista y canciones/álbumes públicos relacionados. | `MusicGroup`; prerender de IDs conocidos solo si un proceso de build puede resolver contenido publicado. |
| `/albums/:id` | Detalle público de álbum | Metadatos públicos y canciones pertenecientes al álbum. | `MusicAlbum`; prerender de IDs conocidos cuando exista catálogo en build. |
| `/songs/:id` | Detalle público de canción | Metadatos y acción de reproducción de una canción publicada. | `MusicRecording`; no indexar canciones retiradas o inexistentes. |

Si una persona autenticada visita una ruta pública, la página continúa siendo pública; los controles personalizados pueden ofrecer acciones adicionales, sin alterar la visibilidad del contenido.

### Requieren una sesión autenticada como `Listener`

| Ruta | Página personal | Datos/acciones esperadas | SEO |
|---|---|---|---|
| `/library` | Biblioteca personal | Punto de acceso a favoritos y playlists; el contenido exacto de biblioteca aún requiere decisión. | `noindex,follow`; no prerenderizar ni incluir en sitemap. |
| `/favorites` | Favoritos | Consultar, reproducir y quitar canciones favoritas; acceder a detalles públicos. | `noindex,follow`; no prerenderizar ni incluir en sitemap. |
| `/playlists` | Mis playlists | Listar, crear y eliminar playlists propias; enlazar a detalle. | `noindex,follow`; no prerenderizar ni incluir en sitemap. |
| `/playlists/:id` | Detalle de playlist | Consultar, reordenar y modificar las canciones de una playlist propia; iniciar playback. | `noindex,follow`; no prerenderizar ni incluir en sitemap. |
| `/profile` | Perfil de usuario | Ver y actualizar el perfil asociado al `Principal`; gestionar sesión. | `noindex,follow`; no prerenderizar ni incluir en sitemap. |

Una visita anónima a cualquiera de estas rutas debe conservar de forma segura la ruta de retorno y conducir a `/login`. Después de autenticarse, el acceso solo se concede si el canister también autoriza al caller.

### Reservadas a `Artist` o `Admin`; no forman parte de la experiencia `Listener`

| Ruta actual | Rol objetivo | Tratamiento desde la experiencia Listener |
|---|---|---|
| `/artist/dashboard` | `Artist` | No incluir en navegación Listener. Si un Listener la solicita, explicar que el área requiere rol de artista y ofrecer regreso al catálogo. |
| `/artist/profile` | `Artist` | Igual; no confundir con `/profile`, que es el perfil personal del Listener. |
| `/artist/songs` | `Artist` | Fuera del alcance Listener. |
| `/artist/albums` | `Artist` | Fuera del alcance Listener. |
| `/artist/upload` | `Artist` autorizado (y permisos específicos) | Fuera del alcance Listener; no exponer subida de audio al Listener. |
| `/admin/dashboard` | `Admin` | No incluir en navegación Listener; rechazar según rol. |
| `/admin/users` | `Admin` | Fuera del alcance Listener. |
| `/admin/artists` | `Admin` | Fuera del alcance Listener. |
| `/admin/songs` | `Admin` | Fuera del alcance Listener. |
| `/admin/albums` | `Admin` | Fuera del alcance Listener. |
| `/admin/jobs` | `Admin` | Fuera del alcance Listener. |

`/artist` y `/admin` redirigen actualmente a sus dashboards. Las rutas de esos roles no tienen guards. La interfaz de solicitud para convertirse en artista se menciona en `idea.md`, pero no tiene ruta propia en el scaffold: decidir si forma parte del recorrido Listener y cuál será su URL antes de implementarla. Solicitar el rol no equivale a obtenerlo.

### Rutas no encontradas y fallos de contenido

- El `**` actual muestra `PageComponent` con copy de “Página no encontrada”; no hay una página 404 especializada ni un estado HTTP 404 real.
- Distinguir la URL inexistente, el identificador inválido, contenido `NotFound` y contenido retirado (`Removed`); no presentarlos como datos vacíos.
- La respuesta HTTP y la reescritura de rutas de assets estáticos deben verificarse en despliegue ICP antes de prometer códigos 404 reales. La SPA por sí sola no los garantiza.

## Navegación y estructura compartida

### Shell Listener

Crear una shell compartida para rutas públicas y autenticadas, manteniendo el reproductor persistente en el nivel de aplicación para que una navegación Angular no lo destruya. La shell debe separar:

- **Cabecera:** marca/enlace a `/`, entrada a explorar, búsqueda, acceso de sesión y menú de cuenta. Mostrar el nombre/identidad solo de forma deliberada, nunca filtrar `Principal` en URL, metadata o logs de UI.
- **Navegación principal:** inicio, explorar y biblioteca personal. Favoritos y playlists pueden aparecer como accesos secundarios de biblioteca; validar su descubribilidad en pruebas de usabilidad.
- **Contenido:** `router-outlet`, título visible y foco accesible al cambiar de página.
- **Reproductor persistente:** canción actual, controles, progreso, volumen, cola y estados descritos abajo; acciones compatibles con la ruta y el tipo de sesión.
- **Mensajes globales:** banners/toasts accesibles para éxito, fallo recuperable y estado de sesión; no sustituir el error inline cuando el usuario deba corregir un formulario.

El scaffold pone enlaces directos de Artistas y Administración en todas las páginas. Deben sustituirse por navegación condicionada al rol y/o eliminarse del shell Listener; ocultar un enlace es una decisión de UX, no control de acceso.

### Reglas de rutas, guards y retorno

1. Resolver carga/hidratación de sesión antes de decidir navegación privada; evitar un flash de contenido protegido o un redirect prematuro.
2. Un visitante anónimo en página privada recibe redirect a `/login` con `returnUrl` relativo, validado en la app para impedir open redirects.
3. Una persona autenticada sin `Listener` (por ejemplo, estado inválido o identidad anónima) no obtiene datos personales. La autorización definitiva sigue siendo del canister.
4. Para las rutas `/artist/**` y `/admin/**`, presentar un estado de acceso denegado contextual o una salida segura al catálogo; no asumir rol por parámetros ni estado local.
5. Si una consulta privada devuelve `Unauthorized`/`Forbidden`, invalidar de forma coherente los datos privados en memoria y solicitar autenticación o mostrar acceso denegado, sin reintentos silenciosos infinitos.
6. En logout, limpiar sesión y cachés personales en memoria, detener/limpiar recursos de reproducción que dependan de identidad y navegar a `/`; definir si la canción pública actual debe continuar sin atribución antes de implementar.

### Flujos end-to-end

#### Descubrimiento y reproducción pública

1. Entrar en `/` o `/explore` sin sesión.
2. Cargar contenido publicado; paginar el catálogo y abrir `/artists/:id`, `/albums/:id` o `/songs/:id`.
3. Iniciar una canción desde listado o detalle; mantener reproducción al navegar entre rutas.
4. Poder pausar, reanudar, saltar a canción anterior/siguiente, buscar posición, cambiar volumen y recorrer la cola.
5. Si falla el acceso al audio, conservar catálogo/metadatos, mostrar fallo reproducible y ofrecer reintento sin perder innecesariamente la cola.
6. La reproducción pública no debe crear perfil, favorito ni playlist. El registro de playback se somete a la decisión de privacidad y a la operación que se defina para `AnalyticsService`.

#### Buscar y abrir contenido

1. Enviar `q` desde la barra de búsqueda o `/search?q=...`; normalizar espacios sin perder el texto legible.
2. Reflejar estado de búsqueda y paginación en URL para admitir recarga/enlace compartido, sujeto a decisión de límites y parámetros indexables.
3. Abrir resultado público; un ID inexistente, retirado o error de servicio produce el estado que corresponde, no un falso “sin resultados”.

#### Iniciar sesión e identidad

1. Desde `/login`, iniciar el flujo oficial de Internet Identity sin pedir contraseña local.
2. Mostrar espera, cancelación/fallo y confirmación de sesión de manera comprensible; nunca afirmar login antes de recibir resultado válido.
3. Asociar el perfil con `Principal`; crear perfil solo según el contrato de `users` y una decisión explícita sobre onboarding/nombre inicial.
4. Tras éxito, volver al `returnUrl` interno permitido o al inicio; si ya hay sesión válida, decidir si `/login` redirige automáticamente.
5. Mantener público el catálogo y la reproducción pública si la autenticación no está disponible; no hacer que el contenido público dependa de auth.

#### Marcar y quitar favorito

1. Un Listener autenticado pulsa “Añadir a favoritos” en canción/listado/detalle/player.
2. Confirmar acción mediante `UsersService`/`users-canister`, actualizar visualmente estado pending y evitar doble envío.
3. Reconciliar contra respuesta del canister; permitir quitar favorito y reflejarlo en `/favorites`.
4. Si un visitante anónimo pulsa favorito, solicitar login con retorno a la ruta y acción solo si se decide expresamente; no ejecutar una mutación antes de auth.
5. Las canciones ya retiradas o inexistentes se indican como no disponibles; no reconstruir sus metadatos desde caché sin señal de publicación vigente.

#### Crear y gestionar playlists

1. Desde `/playlists` o acciones explícitas, crear playlist con nombre válido y devolver al detalle.
2. Abrir `/playlists/:id`; paginar/mostrar canciones según tamaño acordado, reproducir y añadir/quitar canciones públicas.
3. Permitir editar nombre, eliminar playlist y reordenar solo si la interfaz Candid acordada soporta estas operaciones. Confirmar eliminación destructiva.
4. Usar operaciones existentes en el diseño (`create_playlist`, `update_playlist`, `delete_playlist`, `add_song_to_playlist`, `remove_song_from_playlist`, `reorder_playlist`, `get_my_playlists`, `get_playlist`) como propuesta de contrato, no como API implementada.
5. Si playlist no pertenece al caller, el backend responde denegado/no encontrado según política para no revelar existencia; UI ofrece volver a `/playlists`.

#### Perfil, biblioteca y logout

1. `/profile` lee/crea/actualiza el perfil del `Principal` a través de `UsersService`; validar campos una vez definido el contrato exacto.
2. `/library` ofrece una composición de favoritos y playlists cuando se acuerde su contenido; no inventar historial, descargas, recomendaciones ni playlists automáticas para el Listener.
3. Cerrar sesión invalida caché privada y credenciales de cliente según el API oficial de `AuthService`, confirma el estado nuevo y navega a `/`.

#### Área de artista/admin desde Listener

Si un Listener visita una ruta reservada, mostrar acceso denegado sin cargar datos de esa área; permitir regresar a catálogo. La candidatura a artista es un flujo distinto y abierto: si se aprueba incluirlo, usar el estado de solicitud definido en `ArtistApplication` y bloquear publicación/subida hasta aprobación, sin agregar rutas por inferencia.

## Responsabilidades de interfaz, servicios y datos

| Área | Responsabilidad frontend | Fuente / límite |
|---|---|---|
| Shell, rutas y guards | Navegación, accesibilidad/foco, distinción pública/privada/rol y manejo de URL. | Angular Router; defensa de UX. La autorización real pertenece a cada canister. |
| `AuthService` | Iniciar/cerrar Internet Identity, exponer estado de sesión/caller de forma tipada y resolver cambios de sesión. | `@dfinity/auth-client` según diseño; usar APIs y flows oficiales verificados, no simulaciones de `Principal`. |
| `UsersService` | Perfil, favoritos, playlists propias; unificar errores Candid y acciones pending. | `users-canister`; contrato aún por definir/generar. |
| `MusicService` | Página de canciones, búsqueda, artista, álbum y canción publicadas. | `music-canister`; modelos guía `Song`, `Artist`, `Album`; paginación y errores deben tiparse al definir Candid. |
| `AudioService` | Proveer recurso reproducible al player y traducir fallos de audio. | `audio-canister`; interfaz/protocolo de chunks o HTTP Range pendiente, fuera del alcance de este plan fijar uno. Sin uploads Listener. |
| `PlayerService` | Estado global cola/canción/reproducción/posición/volumen/repeat/shuffle; recursos del navegador y ciclo de vida. | HTML5 Audio API y adaptador de `AudioService`; componente no crea `Actor`. |
| `AnalyticsService` | Solo registrar/consultar lo que esté acordado para playback público y métricas permitidas. | `analytics-canister`; no exponer listener individual ni inventar historial personal. Retención/consentimiento deben resolverse. |
| Componentes/presentación | Rendering declarativo y formularios accesibles; señales/observables sin llamadas blockchain en templates. | Estado tipado de casos de uso; no guardar verdad de permisos solo en cliente. |

### Datos de referencia y presentación

- `UserProfile`: asociado a `Principal`, nombre visible, roles/estado de artista y campos temporales según `idea.md`; no incluir datos privados en rutas, SEO o estado público.
- `Song`: `id`, título, artista, álbum opcional, género, duración, portada opcional, `audio_id`, MIME, owner, estado y fecha según modelo guía. Solo canciones publicadas son públicas.
- `Artist` y `Album`: mostrar relaciones mediante IDs y consultas de `MusicService`; definir tamaño/formato de imagen, fallback y paginación de catálogo más adelante.
- `Playlist`: `id`, owner, nombre, `song_ids` y tiempos según modelo guía. La pertenencia y el orden deben confirmarse con el canister; los items `Removed` requieren tratamiento definido.
- `AudioChunk`, `AudioUpload`, `PlaybackEvent` y `Ranking` existen en `idea.md`, pero las rutas Listener solo deben usar el mínimo necesario para playback; upload/administración y analíticas detalladas quedan excluidos.
- Separar estado remoto, estado de autenticación y estado de player; documentar para cada valor si es compartido globalmente, privado o cacheable.

## Estados de UX y manejo de errores

Cada página/caso de uso debe especificar e implementar estados observables; no utilizar un único spinner infinito ni “lista vacía” para ocultar fallos.

| Estado | Comportamiento requerido |
|---|---|
| Inicial/carga | Skeleton o indicador con texto accesible y tamaño que preserve layout; deshabilitar solo la acción afectada. |
| Carga incremental | Mantener resultados actuales al paginar/refrescar y anunciar progreso; evitar duplicados. |
| Éxito | Actualizar UI desde respuesta confirmada; mensaje breve y live region para mutaciones. |
| Vacío genuino | Explicar qué está vacío y ofrecer siguiente acción viable (explorar, buscar, crear playlist); distinguir primera visita de filtro sin resultados. |
| Error recuperable | Mensaje no técnico, conservar consulta/draft/cola cuando proceda y acción “Reintentar”; no presentar fallback como éxito. |
| Error de validación | Error de campo asociado programáticamente, foco al primer error y corrección sin borrar el resto del formulario. |
| Sin conexión/timeout | Informar que el dato no se confirmó; permitir reintento idempotente o volver a consultar antes de repetir mutación. |
| `Unauthorized` | Sesión requerida o expirada; ir a `/login` solo tras decisión de flujo y preservar retorno permitido. |
| `Forbidden` | Sesión insuficiente/rol no permitido; página de acceso denegado y navegación segura al catálogo. |
| `NotFound` / ID inválido | Estado de contenido inexistente separado del empty; volver a explorar o búsqueda. |
| Contenido retirado | Mensaje de indisponibilidad; detener playback y evitar indexarlo o mostrar controles de mutación. |
| Recurso corrupto/incompatible | Error del reproductor específico, conservar contexto y ofrecer otra canción/volver a detalle. |
| Anónimo | Acciones de perfil/favorito/playlist deben solicitar auth o explicarse; el contenido público continúa disponible. |
| No habilitado aún | No introducir botones que aparenten éxito: comunicar que la función todavía no está disponible o no exponerla. |

Mapear las variantes de error cuando se acuerde el tipo común de `idea.md` (`NotFound`, `Unauthorized`, `Forbidden`, `InvalidInput`, `AlreadyExists`, `UploadIncomplete`, `UploadTooLarge`, `UnsupportedMediaType`, `ChunkMismatch`, `IntegrityCheckFailed`, `RateLimited`, `Internal`). La UI Listener no debería recibir errores específicos de upload que no usa; nunca mostrar stack traces, identidades sensibles ni detalles internos.

## Responsive, accesibilidad y calidad visual

- Diseñar mobile-first para explorar, buscar, detalle, auth y player; soportar teclado/puntero y pantallas amplias. Definir breakpoints y comportamiento exactos durante diseño, no duplicar layouts/applications.
- El reproductor persistente debe reservar espacio, no tapar foco/contenido ni causar layout shift; controles esenciales alcanzables en móvil y teclado.
- Usar landmarks (`header`, `nav`, `main`), un `h1` principal, jerarquía headings, enlaces reales rastreables y botones para acciones.
- Etiquetas visibles, instrucciones y errores asociados a controles; controles de icono con nombre accesible y estados pressed/current comunicados.
- Soportar teclado completo, foco visible/no atrapado, orden lógico, escape en overlays y restauración razonable de foco tras navegación/modal.
- Anunciar a tecnologías asistivas cambios de página, búsqueda, mutaciones, cola, loading y errores con regiones live con moderación; no anunciar cada segundo de progreso de audio.
- Contraste legible en el tema `music-dark`, texto alternativo para portadas/arte (decorativo si no añade información), subtítulos/transcripciones no son parte de MVP musical confirmado y quedan como cuestión de producto.
- Objetivo de diseño: WCAG 2.2 AA como referencia de aceptación; verificar herramientas automáticas y recorrido manual con teclado/lector de pantalla, no tratar el resultado automático como certificación.
- Respetar `prefers-reduced-motion`, zoom/reflow y tamaños táctiles suficientes; validar el tema configurable de DaisyUI con estados normal/focus/disabled/error.

## SEO, render y navegación pública

- Indexables sin sesión: `/`, `/about`, `/explore` y contenido publicado accesible en `/artists/:id`, `/albums/:id`, `/songs/:id`.
- `noindex,follow`: `/login`, `/search`, `/library`, `/favorites`, `/playlists`, `/playlists/:id`, `/profile` y toda área `/artist/**` o `/admin/**`.
- Mantener títulos y descripción por contenido con `Title`/`Meta`; usar canonical único, Open Graph, JSON-LD (`Organization`/`WebSite`, `CollectionPage`, `MusicGroup`, `MusicAlbum`, `MusicRecording`) cuando haya datos confiables.
- Los actuales `SERVER_ROUTES` prerenderizan `/`, `/about`, `/explore`, `/login`; no se debe inferir que `/login` ya incluye metadata `noindex`. Revisar su clasificación/metadata antes de producción.
- Los detalles dinámicos actuales (`artists/:id`, `albums/:id`, `songs/:id`) son `RenderMode.Client`. La compatibilidad SEO completa requiere una lista de IDs y datos publicados en build, proceso repetible de prerender y actualización de sitemap tras publicar/retirar contenido.
- No prerenderizar datos personales, sesiones ni rutas reservadas. No depender de server Node remoto; los assets estáticos de ICP no garantizan por sí solos canonical, sitemap dinámico ni status 404.
- Al llegar desde un resultado o enlace directo, la página debe poder cargar datos propios sin depender de haber visitado antes `/explore`.

## Criterios de aceptación de la experiencia Listener

### Navegación y acceso

- [ ] Se puede navegar a cada ruta pública del inventario sin identidad y el catálogo no depende de login.
- [ ] Las cinco páginas personales redirigen a login de forma predecible si no hay sesión; al autenticar vuelven solo a `returnUrl` interno validado.
- [ ] El estado de auth inicial/carga/logout no muestra contenido privado ni enlaces de rol indebidos.
- [ ] Listener no recibe acceso UI a artista/admin; backend deniega también operaciones sin rol/caller permitido.
- [ ] La ruta desconocida y el ID inválido muestran error apropiado, no un `PageComponent` genérico como éxito.

### Contenido y cuenta

- [ ] `/explore` pagina catálogo publicado y diferencia cargando/vacío/error/reintento.
- [ ] `/search?q=...` busca título/artista/género, conserva consulta y pagina sin borrar resultados ante fallo.
- [ ] Detalle de artista/álbum/canción carga directamente por ID, enlaza relaciones públicas y rechaza contenido no disponible.
- [ ] Login/logout usan Internet Identity sin contraseñas locales; `/profile` no expone identidad en URL/SEO.
- [ ] Favoritos se leen/escriben para el caller propietario; duplicados, timeout y fallo del backend no crean estado falso.
- [ ] Playlist propia soporta operaciones acordadas; no permite leer/editar playlists de otra persona y confirma acciones destructivas.
- [ ] `/library` solo contiene elementos de biblioteca ya aprobados como alcance.

### Playback, accesibilidad y privacidad

- [ ] Player único sobrevive navegación Angular, maneja cola y controles mínimos de `idea.md`, y soporta estados no reproducible/error.
- [ ] Playback público funciona anónimo y no crea automáticamente perfil, favorito, playlist o historial personal.
- [ ] La atribución/registro Analytics respeta la política de privacidad acordada; no se filtran identidades individuales en vistas públicas.
- [ ] Páginas y formularios funcionan con teclado, foco discernible, headings/landmarks y feedback accesible; se valida móvil/escritorio y zoom.

### SEO y calidad operativa

- [ ] Rutas indexables tienen HTML/metadatos iniciales coherentes cuando se construye; privadas y login llevan `noindex` y nunca entran al sitemap.
- [ ] Canonical y JSON-LD no contienen IDs/datos sin verificar, tracking o contenido retirado.
- [ ] Build estático del frontend funciona sin réplica DFX activa cuando se usan mocks/datos de prueba aprobados.
- [ ] Errores de actor/red se mapean a mensajes seguros y acciones de retry; no se ocultan con defaults o catches silenciosos.

## Secuencia propuesta de vertical slices

El orden prioriza una ruta pública funcional y mantiene contratos backend como prerequisito explícito. Las pruebas de cada slice se añaden con su implementación. Para el Slice 1 se elige Vitest mediante el builder oficial `@angular/build:unit-test`; el runner E2E queda pendiente de decidir antes de añadir pruebas end-to-end.

| Slice | Trabajo y entregable | Depende de | Pruebas/gate de salida |
|---|---|---|---|
| 0. Confirmar decisiones y contratos | Resolver definición de Listener, contenido de `/library`, solicitud de artista, política Analytics/privacidad, formatos de audio, paginación y URLs. Definir interfaces Candid tipadas para lecturas públicas y acciones de users antes de crear actores Angular. | Ninguna | Revisión de contratos y decisiones abiertas registradas; sin mocks que finjan capacidades backend. |
| 1. Shell y navegación de rutas | **Completado:** shell pública, layouts, nav adaptativa, títulos, wildcard 404 en UI y secciones reservadas Artist/Admin sin enlaces globales en el shell Listener. La autenticación/guards reales siguen pendientes. | 0; puede comenzar con rutas actuales y datos estáticos | Tests de rutas directas y not-found pasan; smoke test manual completo de teclado/viewport sigue siendo una tarea de validación. |
| 2. Estados compartidos y accesibilidad | **Implementado:** unión tipada `UiState`, renderer DaisyUI reutilizado en catálogo/404/áreas reservadas, errores y acciones inline, foco al encabezado tras navegación y región live con etiqueta de página. Sin lógica de autorización o negocio. | 1 | Vitest cubre estados, roles ARIA, acciones, landmarks/skip link, foco y anuncio de navegación; auditoría manual de lector de pantalla, contraste y teclado en varios viewports sigue pendiente. |
| 3. Catálogo público | **Parcial:** `/explore` y detalles de artista/álbum/canción navegan sobre JSON DEMO local validado; no hay `MusicService`, paginación, publicación ni contenido retirado. Tras acordar el contrato `music`, reemplazar la fuente con un adaptador tipado y conservar estados/relaciones. | 0, 1, 2; contrato `music` acordado para completar integración | Tests actuales cubren fuente local, forma/relaciones inválidas, fallo de petición, carga directa y no encontrado; siguen pendientes paginación, respuesta/error real del canister y build del adaptador. |
| 4. Búsqueda | Barra accesible, URL `/search?q=...`, submit/debounce según decisión, filtro por título/artista/género, vacíos, error y paginación. | 3; operación `search` de Music | Tests query encode/decode, cambio de URL, consulta vacía, límites y fallo. |
| 5. Internet Identity y ciclo de perfil | `AuthService`; estado inicial, conectar/cancelar/fallo/logout, `/login`, `/profile`, onboarding de perfil si se decide, y `returnUrl` seguro. | 0, 1, 2; contrato Auth/Users; no necesita catálogo para integrar login | Tests con AuthClient mock/fakes y guards; visitante anónimo, sesión restaurada y logout sin filtración privada. |
| 6. Guardas y contexto personal | Clasificar las cinco rutas privadas; guard de sesión, loading de auth, redirects y navegación de acceso denegado por rol reservado. Aplicar `noindex`. | 5; shell del slice 1 | Tests anónimo/authenticated/denegado, rutas directas, `returnUrl` abierto rechazado y fallo `Unauthorized` de backend. |
| 7. Favoritos | `UsersService` de favoritos; affordances de favorito en detalle/listado/player y `/favorites`; reconciliar mutation con respuesta servidor. | 3, 5, 6; operaciones `get_favorites`, `add_favorite`, `remove_favorite` definidas | Tests optimistic/pending si se adopta, doble click, rechazo, refresh, canción removida y propiedad caller. |
| 8. Playlists | `/playlists`, `/playlists/:id`, crear/editar/eliminar, añadir/quitar/reordenar y acciones de playback sobre lista propia. | 3, 5, 6; contrato completo Users (incl. orden/ownership) | Tests de validación, empty, orden, no-owner, error de mutación, confirmación de borrar y recarga. |
| 9. Biblioteca | Componer acceso a favoritos y playlists; sumar otras secciones solo tras una decisión explícita. | 7, 8; decisión de producto sobre `/library` | Test de composición, loading parcial, estado vacío y navegación a las listas. |
| 10. Player público persistente | `PlayerService` único y `AudioService` detrás de adaptador estable; cola/controles/teclas, navegación sin destruir audio, estado unavailable/retry. No acoplar a un protocolo antes de definir audio. | 3 para selección de canción; decisión/contrato de audio. Puede avanzar con HTMLAudio y fixtures | Tests unitarios de reducer/cola/controles, integración de navegación, evento de error/retry y test manual de formato/navegador. |
| 11. Analytics/privacidad de playback | Acordar cuándo contar una reproducción válida, fuente, duración, usuario opcional, consentimiento/retención y qué expone UI; conectar Analytics sin datos individuales públicos. | 10; contrato `record_play` y política de privacidad | Tests que confirman que playback anónimo no crea perfil y evento solo se envía bajo reglas acordadas; verificar privacidad. |
| 12. SEO y generación estática | Metadata por ruta pública, canonical/JSON-LD, parámetros controlados, prerender IDs disponibles durante build y sitemap/robots sincronizados. Marcar `/login` y privadas como no indexables. | 3, 4; fuente de catálogo/IDs en build y decisión de publicación | Revisar HTML generado sin JS, metadata de 404/removidos, canonical, noindex y exclusión privada del sitemap. |
| 13. End-to-end y hardening | Flujos anónimo y Listener autenticado, errores/red lenta, responsive, privacidad, build limpio y revisión de auditoría. | Slices 1–12 según alcance decidido | E2E de escenarios felices y fallidos; TestBed por unidad; build estático; accesibilidad manual/automática; validar funcionamiento local con y sin DFX. |

No empezar un slice que dependa de interfaces no decididas sustituyéndolas por llamadas Candid inventadas. Los fixtures/mock son para presentación y tests claramente aislados, no deben mostrarse como integración real.

## Plan de pruebas por capa

- **Rutas/guards:** acceso directo, query/params, refresh de sesión, anon, Listener, rol inadecuado, ruta no encontrada, regreso seguro al destino.
- **Servicios/adaptadores:** mapping de tipos Candid a view-models, argumentos de paginación, `Result`/errores, timeout/reintento, ownership y estados de cancelación.
- **Componentes/TestBed:** renders de load/empty/error/success, formularios, semántica y estados aria; `UiStateComponent` y anuncios/foco tras navegación; no duplicar lógica de servicio en plantilla.
- **Player:** única instancia al cambiar rutas, estados de HTMLAudio, cola/repeat/shuffle, seek inválido, cleanup de handlers y failure de AudioService.
- **E2E:** anónimo explora/busca/reproduce; inicia sesión y vuelve; Listener favorita; crea playlist, añade canción, reordena, reproduce; denegación por ownership; logout elimina vistas privadas.
- **SEO:** inspeccionar HTML prerenderizado y metadata de páginas públicas; validar `noindex`, canonical sin tracking, sitemap solo de contenido publicado; no asumir status 404 real del canister sin test del servidor.
- **Accesibilidad/responsive:** teclado completo, foco al navegar/abrir modal, lector de pantalla para errores/mutaciones, contraste del tema, reflow/zoom, viewport pequeño y amplio; considerar pruebas con `prefers-reduced-motion`.
- **Calidad:** `npm ci`, build de producción, pruebas configuradas y `npm audit` de dependencias al actualizar. El despliegue DFX es check separado; el funcionamiento de frontend con fixture no debe depender de PocketIC disponible.

## Supuestos, decisiones abiertas y fuera de alcance

### Supuestos explícitos

- `Listener` es el rol base que obtiene toda persona autenticada; navegación pública no requiere este rol ni perfil.
- La sesión de auth habilita acceso a perfil/favoritos/playlists, pero cada canister vuelve a validar caller y permisos.
- Las páginas de artista, álbum y canción muestran solo contenido publicado y consultable públicamente.
- El usuario puede llegar a un detalle por URL directa; la carga del detalle no depende del estado previo de `/explore`.
- La aplicación y el player comparten un único shell/servicio en esta arquitectura Angular; no son cuatro proyectos independientes.

### Decisiones abiertas antes o durante implementación

1. ¿Qué representa exactamente `/library`: accesos a playlists/favoritos o secciones adicionales? No inventar historial ni biblioteca offline.
2. ¿La solicitud de artista pertenece a Listener, qué campos se solicitan y cuál es su ruta/estado tras enviar/rechazar/aprobar?
3. ¿Cuál es la UX si Internet Identity cancela o se pierde la sesión durante mutación/playback? ¿Se conserva player público tras logout?
4. ¿Qué política define “reproducción válida”, atribución anónima/autenticada, retención y consentimiento de Analytics?
5. ¿Cómo se entrega audio reproducible desde el canister al browser: chunks, HTTP Range/streaming u otra interfaz? ¿Formatos/MIME soportados? El diseño no debe codificar URL o API inventada.
6. ¿Tamaños máximos de página, orden por defecto, filtros de catálogo, longitud/rate limit de búsqueda y comportamiento para cero resultados?
7. ¿Cómo representa Candid resultados/error, estado de publicación, IDs, covers/URLs y relaciones; qué error distingue playlist no propia de no existente?
8. ¿Se permite retry automático para mutaciones y qué operaciones son idempotentes? ¿Qué caché/local storage está permitida para datos privados/player?
9. ¿Qué destino/canonical host se usará al desplegar ICP y qué proceso genera rutas dinámicas/sitemap conforme cambia el catálogo?
10. ¿Cuál runner E2E se adopta? Vitest queda elegido para pruebas unitarias desde el Slice 1; `idea.md` enumera opciones E2E, pero no fija una herramienta.
11. ¿Qué navegadores/formato de portada y recursos de arte se soportan? ¿Existen requisitos de captions/transcripción accesible para contenido musical?

### Fuera de alcance de este plan

- Implementar funcionalidades, modificar rutas/código o desplegar; este documento es exclusivamente planificación.
- Implementar canisters, Candid, gateway, políticas de autorización backend o datos de ejemplo de producción.
- Paneles Artist/Admin, aprobación/moderación, upload por chunks, derechos de publicación y gestión de canciones propias.
- Pagos, suscripciones, DRM/streaming privado, recomendaciones IA, redes sociales, comentarios, valoraciones, follow y compensación a artistas.
- Historial personal de escucha, descargas/offline, playlists automáticas o recomendaciones, salvo que el alcance se amplíe de forma explícita.
- Afirmar que cualquier guard Angular protege datos: la autorización final está en los canisters.
- Fijar protocolo de audio, API ICP no documentada, detalles de contratos Candid no acordados o SSR Node dentro del canister.

## Referencias del repositorio

- [Requisitos y arquitectura](../idea.md), especialmente secciones de canisters, modelos, interfaces, permisos, frontend, player, SEO y pruebas.
- [Arranque y límites actuales](../README.md).
- Rutas declaradas: `frontend/src/app/app.routes.ts`, `frontend/src/app/features/public/public.routes.ts`, `frontend/src/app/features/artist/artist.routes.ts`, `frontend/src/app/features/admin/admin.routes.ts`.
- Renderizado: `frontend/src/app/app.routes.server.ts`.
- Shell actual de ejemplo: `frontend/src/app/app.component.ts`.
- Tema configurable: `frontend/src/styles.css`.
