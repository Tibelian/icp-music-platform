# Plan del Web Player

## Propósito y estado

Este documento planifica un reproductor reutilizable de música para la aplicación Angular y una futura integración en sitios externos. No implementa el reproductor ni afirma que estas capacidades existan ya.

El scaffold actual tiene rutas públicas y un catálogo DEMO de metadatos, pero no tiene reproducción, cola, servicios de audio, persistencia del player ni rutas `/player` o `/queue`. Los canisters Motoko están vacíos y aún no hay contratos Candid generados. El [plan Listener](frontend-listener-plan.md) ya contempla un player global como trabajo pendiente; este documento detalla ese slice sin modificar su alcance ni su estado.

### Convenciones de decisión

- **Acordado por el repositorio:** una sola aplicación Angular, TypeScript estricto, Angular Router, RxJS/Signals, servicios/adaptadores por dominio, Tailwind CSS + DaisyUI y publicación del frontend como assets ICP. El catálogo y la reproducción pública deben poder usarse sin iniciar sesión.
- **Propuesta de este plan:** un solo estado de player por aplicación SPA; audio mediante `HTMLAudioElement`; subida al canister `audio` por chunks Candid y reproducción desde una URL HTTP con soporte de Range/streaming para que el navegador gestione buffering y seek.
- **Pendiente de validar:** que ICP/canister pueda servir audio por HTTP Range de forma compatible y eficiente; API, URL, límites, MIME, formatos/transcodificación, hosting/CORS, persistencia entre dispositivos, estrategia y política de instancia del embed, autoplay y analítica. No tratar la propuesta de transporte como protocolo confirmado.

## Objetivos y fuera de alcance

### Objetivos

- Reproducir canciones publicadas de forma anónima y mantener la reproducción al navegar por rutas Angular.
- Ofrecer controles compactos y una experiencia ampliada con cola, controles completos y estado explícito.
- Restaurar de manera predecible la cola, canción, posición y preferencias después de una recarga o al volver a la aplicación.
- Compartir lógica de reproducción y contrato público entre la app principal y un Custom Element integrable por otros hosts.
- Funcionar con teclado, lectores de pantalla, pantallas pequeñas y navegadores que imponen restricciones de autoplay.
- Mantener separados los datos de catálogo, el estado de reproducción, la identidad y las preferencias locales.

### Fuera del primer alcance

- DRM, audio privado/cifrado, suscripciones, pagos, descargas, modo offline, transcodificación implementada o almacenamiento de audio en el navegador.
- Historial personal de escucha, recomendaciones, perfiles sociales o estadísticas individuales.
- Prometer reproducción en segundo plano cuando el SO o navegador la limite.
- Persistencia de estado sincronizada entre dispositivos o cuenta, hasta decidir e implementar un contrato backend específico.
- Tratar la subida Candid por chunks como mecanismo de entrega de playback: la subida y la reproducción son flujos separados.

## Rutas y superficies

Las rutas de esta tabla son **propuestas**, salvo `/songs/:id`, que ya existe como detalle placeholder/Demo. Las rutas de player deben añadirse a `frontend/src/app/features/public/public.routes.ts` y, si corresponde al renderizado, a `frontend/src/app/app.routes.server.ts`. Las páginas que dependan del estado del navegador no deben prerenderizar audio ni intentar reproducir durante SSR/prerender.

| Ruta/superficie | Acceso | Propósito |
|---|---|---|
| Barra global compacta | Pública | Player persistente en el shell raíz; canción, portada, play/pause, progreso breve, siguiente y acceso a la cola/player ampliado. |
| `/queue` | Pública | Ver la cola actual, canción en curso, orden y acciones de quitar/reordenar; la cola es estado local del player, no una playlist de cuenta. |
| `/player` | Pública | Vista ampliada tipo “ahora suena”: portada, metadatos, progreso/tiempo, volumen y controles completos. |
| `/songs/:id` | Pública | Detalle de catálogo existente; ofrecer “reproducir”/“añadir a cola” solo cuando el contenido publicado y el audio estén disponibles. |
| Cualquier ruta de la SPA | Pública o autenticada | Mantener el mismo estado y elemento de audio al cambiar de página, sin crear otro reproductor por ruta. |

Si la cola está vacía, `/queue` muestra un estado vacío con enlace a `/explore`. Si la canción o el audio ya no están disponibles, mostrar el elemento como no disponible y permitir quitarlo; no reproducirlo ni inventar una URL.

## Experiencia y comportamiento

### Compacto, ampliado y responsive

- **Desktop:** barra fija o sticky en el borde inferior, con altura reservada en el contenido para evitar que tape controles. Portada, título/artista enlazables al detalle, play/pause, anterior/siguiente, seek corto, tiempo y acceso visible a `/queue` y `/player`.
- **Móvil:** barra compacta de ancho completo respetando safe areas; controles táctiles con área objetivo recomendada de al menos 44 × 44 CSS px. Abrir `/player` como vista completa, manteniendo reproducción en curso y controles accesibles.
- **Vista ampliada:** reutilizar el mismo estado y comandos del player compacto; incluir artwork con fallback, título/artista/álbum si existe, progreso, tiempos, volumen, shuffle, repeat, cola y estados de reproducción. No montar un segundo `HTMLAudioElement`.
- El layout debe reservar espacio, mantener el foco al navegar y no depender de color o iconografía sin nombre accesible. Animaciones opcionales deben respetar `prefers-reduced-motion`.
- El tema es el `music-dark` configurado centralmente en `frontend/src/styles.css`; colores/variables del embed se documentarán como parte de su API, no se cambiará el tema del scaffold en este plan.

### Acciones y reglas de cola

- **Play/pause:** reflejar el resultado real de `HTMLMediaElement.play()`/eventos. Un rechazo por política del navegador no se presenta como reproducción iniciada; mostrar instrucción para una acción explícita del usuario.
- **Siguiente:** avanzar al siguiente elemento elegible de la cola. Al llegar al final, `repeat=all` vuelve al inicio; `repeat=off` detiene la reproducción y conserva la cola. Una canción eliminada/no disponible se omite con estado visible.
- **Anterior:** si la posición actual supera 3 segundos, volver al inicio de la canción actual; en caso contrario volver a la anterior elegible. Al principio de cola, permanecer en la primera canción salvo que `repeat=all` habilite el ciclo. El umbral de 3 segundos es una propuesta de UX, ajustable durante pruebas.
- **Agregar desde catálogo:** “Reproducir ahora” inicia el elemento y define claramente qué ocurre con la cola previa; propuesta: sustituirla por la selección cuando se invoca desde una pista aislada. “Añadir a cola” conserva reproducción y añade al final. La inserción tras la actual podrá añadirse si el diseño la requiere.
- **Reordenar/quitar:** solo cambia la cola del player actual. La vista debe distinguir canción actual y elementos no disponibles. El índice actual y referencias internas deben reconciliarse cuando se quita o reordena un elemento.
- **Final de pista:** actuar según modo repeat; no dejar el player en estado “playing” después de `ended`.
- La cola de reproducción no es una playlist persistida en `users-canister`; son conceptos distintos. La playlist de usuario podrá usar el comando “Reproducir playlist” para cargar una cola, después de autenticación y autorización backend.

### Progreso, seek y volumen

- Usar eventos nativos (`loadedmetadata`, `durationchange`, `timeupdate`, `seeking`, `seeked`, `waiting`, `playing`, `pause`, `ended`, `error`) y `currentTime`, `duration`, `seekable`, `buffered` del elemento.
- Formatear tiempo como `m:ss` o `h:mm:ss` según duración; actualizar la marca actual al menos una vez por segundo mientras se reproduce. La barra permite arrastrar/teclado y muestra posición actual, duración y porcentaje; durante seek, evitar saltos visuales hasta confirmar la posición si el medio no permite buscar.
- No asumir que todo audio es seekable ni que `duration` es finita. En ese caso deshabilitar seek, mostrar duración desconocida y explicar el estado si resulta necesario.
- Rechazar/clamp valores de seek fuera de rango y de volumen fuera de `[0, 1]`; no hacer llamadas costosas de backend por cada movimiento del slider.
- Volumen configurable y mute/unmute; recordar volumen y mute localmente. El volumen visual debe reflejar el estado efectivo, incluso tras restauración. El soporte de volumen por software/OS puede variar por navegador.
- Buffering debe distinguirse del pause voluntario, sin dar la impresión de que el usuario puede resolver buffering con play/pause repetidos.

### Shuffle y repeat

- `shuffle` es un booleano. Activarlo crea un orden aleatorio reproducible para los elementos pendientes, excluyendo la canción actual; evitar repetir elementos hasta completar el ciclo cuando haya suficientes canciones.
- Desactivarlo vuelve al orden normal de la cola. Mantener historia suficiente para que “anterior” no contradiga el recorrido aleatorio dentro de la sesión actual.
- `repeat` es una de `off | all | one`, en este orden al pulsar el control. `one` repite la misma canción al terminar; no confundir el estado visual con repeat-all.
- Exponer modo/estado en texto accesible (por ejemplo “Repetir canción”) y no solo mediante icono. La restauración conserva shuffle/repeat según el formato versionado del estado.

### Metadatos y portada

- El view model de reproducción contiene como mínimo `songId`, `title`, `artistName`, `durationSeconds?`, `coverUrl?`, disponibilidad, fuente/origen opcional y datos mínimos para resolver el audio.
- Metadatos autoritativos provienen de `MusicService`; un fixture de test o catálogo DEMO no debe tratarse como catálogo productivo ni dar una URL de audio implícita.
- Mostrar artista y portada con fallback y texto alternativo; no cargar URL arbitraria ni HTML procedente de metadatos. Limitar protocolos de URL de portada/audio y validar contenido servido.
- Actualizar metadatos del player y Media Session al cambiar de pista; no usar metadatos privados o datos personales en notificaciones del sistema.

## Máquina de estados y fallos

Modelar estado explícito y tipado; no reducirlo a un booleano `isPlaying`. Estados visibles recomendados: `idle` (sin selección), `loading` (resolviendo metadatos/recurso), `ready` (disponible y detenido), `playing`, `paused`, `buffering`, `ended`, `unavailable` y `error`. `seeking` puede representarse como bandera dentro del estado de reproducción.

| Condición | Resultado visible | Recuperación |
|---|---|---|
| Cola vacía | Player inactivo; `/queue` explica que no hay canciones. | Explorar catálogo. |
| Resolviendo metadatos o URL | `loading`, controles que no se pueden ejecutar temporalmente y feedback accesible. | Completar o presentar error. |
| Red lenta / `waiting` durante reproducción | `buffering`, conservar posición y controles apropiados. | El navegador continúa; permitir pausar/cancelar si aplica. |
| Recurso retirado, faltante o sin URL | `unavailable`; conservar contexto de cola y permitir quitar/avanzar. | Actualizar catálogo/reintentar solo si el fallo puede ser transitorio. |
| Error de red/formato/servidor | `error` con mensaje seguro, pista afectada y opción “Reintentar”. | Reintentar bajo acción explícita; no borrar la cola. |
| `play()` rechazado por autoplay | Mantener estado detenido/pausado; explicar que se necesita interacción. | Botón explícito de reproducción. |
| Restauración corrupta, expirada o incompatible | Ignorar el snapshot inválido de forma registrada y comenzar sin restaurarlo; sin bloqueo del shell. | Nueva reproducción crea un estado válido. |

Los reintentos no deben duplicar eventos de analítica ni reintentar indefinidamente. No reutilizar URLs vencidas: resolver una nueva fuente a través del adaptador antes de reintentar. Mostrar errores al usuario sin stack traces, IDs sensibles ni detalles internos de canister.

## Persistencia y restauración

- Servicio de persistencia local independiente del store en memoria. Propuesta inicial: snapshot versionado en `localStorage` para cola ligera y preferencias; migrar a IndexedDB solo si tamaño, concurrencia o requisitos lo justifican.
- Guardar IDs y metadatos mínimos de la cola, índice/canción actual, posición aproximada, volumen, mute, shuffle/repeat y fecha de actualización. Guardar la intención previa de reproducción únicamente para informar/restaurar UI, nunca para auto-iniciar audio sin gesto.
- No persistir bytes de audio, URLs temporales firmadas, tokens, credenciales, `Principal`, identificadores de sesión de Internet Identity ni datos de analítica. Revalidar IDs/disponibilidad y resolver una URL fresca al restaurar.
- Limitar y validar tamaño/esquema de snapshot; versionar formato, tolerar campos desconocidos si procede y descartar versiones/corrupciones no migrables. Definir TTL para cola y posición, evitando snapshots indefinidos de contenido retirado.
- Persistir cambios de cola y preferencias de inmediato con debounce razonable para posición; guardar también en `pagehide`/visibilidad oculta si el navegador permite terminar la escritura. La pérdida abrupta de energía puede dejar una posición aproximada.
- Al volver a la app, reconstruir cola/canción/posición y dejar el elemento en pausa/ready. **Restaurar estado no equivale a reanudar sonido:** los navegadores pueden bloquear autoplay tras reload, cambio de pestaña, embed o expiración de activación del usuario. La persona debe pulsar play; cualquier reproducción automática requiere un gesto vigente y resultado real del browser.
- Alcance propuesto: persistencia local en el mismo navegador/perfil. Sin sincronización entre dispositivos ni por cuenta hasta una decisión explícita sobre backend, privacidad y conflictos.
- Definir comportamiento de logout: como el playback es público, propuesta inicial es conservar la cola pública local y permitir que continúe; limpiar solo caches/datos privados de usuarios. Confirmar con la política de sesión antes de lanzamiento.

## Accesibilidad, teclado y Media Session

- Todos los botones tienen nombre accesible y estado (`aria-pressed`/`aria-label` cuando corresponda), foco visible y orden lógico. El control de progreso debe tener etiqueta, mínimo/máximo/valor y etiqueta textual de tiempo actual/duración.
- Soportar teclado nativo para botones y sliders. Opcionalmente atajos globales documentados (play/pause, anterior/siguiente) solo si no interfieren con inputs, edición, teclas del navegador o contenido editable; evitar interceptar espacio/flechas fuera del player enfocado.
- Anunciar con `aria-live="polite"` cambios importantes (pista, estado, error, seek completado), no cada tick de tiempo ni cada porcentaje de progreso. Marcar buffering de manera que no genere anuncios repetitivos.
- Verificar contraste WCAG 2.2 AA como objetivo de diseño, zoom/reflow al 200%, área táctil móvil y estados focus/disabled/error en tema oscuro.
- Integrar `MediaSession` cuando exista y esté soportada: `metadata` con título/artista/álbum/portada; handlers compatibles para play, pause, previoustrack, nexttrack y seekto. Comprobar soporte por feature detection y registrar errores sin romper playback. La API es mejora progresiva, no requisito para reproducir.
- Al cambiar o retirar la pista, actualizar/limpiar metadata y handlers. No asumir que Media Session está disponible en todos los browsers o contextos embebidos.

## Arquitectura propuesta

Mantener la arquitectura de la app única descrita por `README.md` y `frontend-listener-plan.md`: componentes standalone de presentación, Angular Router, servicios raíz con Signals/RxJS y adaptadores tipados por dominio. Los componentes no crean actores ni importan tipos Candid directamente.

| Unidad | Responsabilidad y límites |
|---|---|
| `PlayerService` | Fuente de verdad global: queue, current item, status, current time/duration, volume/mute, shuffle/repeat, errores. Expone estado de solo lectura y comandos (`play`, `pause`, `next`, `previous`, `seek`, `setVolume`, `toggleMute`, queue operations). Coordina AudioService, persistencia y Media Session sin contener UI. |
| `AudioService` | Adaptador del `HTMLAudioElement`: asignar/revocar recurso si corresponde, traducir eventos DOM a señales/eventos tipados, ejecutar play/pause/seek/volume, limpiar listeners y elemento al destruir. Una instancia por PlayerService dentro de la app principal. |
| `MusicService` | Resolver metadatos públicos y vigencia/publicación de canciones. Adaptador del canister `music` cuando exista contrato generado. |
| `AudioSourceResolver` / adaptador de audio | Obtener una URL reproducible válida y su información de MIME/expiración para `HTMLAudioElement`. Aísla el contrato pendiente del canister `audio`; no devuelve chunks al componente ni obliga a exponer URL temporal en storage. |
| Store/persistencia | Serializar/validar snapshot local versionado y restaurarlo en pausa. Separar DTO persistido de entidades Candid y de view models. No guardar credenciales ni audio. |
| Barra compacta, vista ampliada y cola | Componentes presentacionales standalone con inputs/estado y comandos del PlayerService. No crean instancias de audio ni duplican reglas de cola. |
| Media Session adapter | Feature detection, mapeo de metadata/handlers y limpieza independiente de componentes. |
| Backend `audio` | Seguir siendo responsable de autorización de upload, chunks, integridad y disponibilidad. Debe diseñar y validar por separado cómo sirve recursos de playback por HTTP y compatibilidad Range; la interfaz HTTP no queda confirmada por `get_chunk` Candid. |
| Backend `music` | Exponer solo metadatos/canciones publicadas para playback anónimo y resolver retirada/disponibilidad de manera inequívoca. |
| Backend `analytics` | Solo recibe eventos según contrato de privacidad acordado. Nunca es dependencia síncrona para iniciar/reanudar una pista. |

### Ciclo de vida persistente en la SPA

Colocar la instancia/hosting del player en `AppComponent` o en un shell raíz que no sea hijo del `router-outlet`, y proporcionar `PlayerService` en el inyector de aplicación. El mini-player, `/player` y `/queue` consumen el mismo servicio. La navegación no destruye ni vuelve a crear el elemento de audio; el destroy de la aplicación libera handlers/recurso de forma explícita.

SSR/prerender debe renderizar una shell estable sin tocar APIs exclusivas del navegador (`window`, `localStorage`, `Audio`, `navigator.mediaSession`) hasta el contexto cliente. El audio no forma parte del contenido prerenderizado ni inicia actividad en servidor.

## Reutilización y contrato de embed

### Qué se comparte y qué aporta cada host

Compartir en el producto: máquina de estados, comandos, reglas de cola, políticas de seek/repeat/shuffle, persistencia local opcional, componente de controles, accesibilidad y adaptador Media Session.

Cada host integrador debe proporcionar o configurar: origen del bundle, lista/resolvedor de metadatos y recursos reproducibles, base URL/adapter para audio, permisos de reproducción, política CORS y CSP, branding/tema, y contexto de consentimiento/analítica si lo utiliza. El Custom Element no debe asumir acceso al Internet Identity del host, a la sesión de la plataforma, ni a canisters desde cualquier dominio. Debe poder funcionar con una fuente de datos inyectada por el host, sin actor global ni gateway implícito.

### Superficie pública propuesta

Definir un paquete/artefacto versionado de Custom Element basado en Angular Elements o una opción equivalente, tras verificar tamaño del bundle, bootstrap único y compatibilidad de Angular. No duplicar la lógica del player entre app y embed. El Custom Element recibe datos complejos mediante propiedades JS tipadas; no aceptar configuración sensible por atributos HTML serializados.

| Superficie | Contrato propuesto |
|---|---|
| Nombre del elemento | Nombre versionado y namespaced, por ejemplo `<icp-music-player>`. El nombre final y la distribución quedan pendientes de decisión. |
| Propiedades de entrada | `config` tipado para resolver catálogo/audio y opciones; `queue`/`initialTrack` como objetos con IDs y metadatos mínimos. No usar URL arbitraria recibida de markup sin validación. |
| Atributos simples | `theme`, `compact` y `disabled` opcionales. Definir parsing/precedencia entre propiedades y atributos; autoplay solo expresa intención y nunca sortea bloqueo del navegador. |
| Métodos públicos | `play()`, `pause()`, `next()`, `previous()`, `seek(seconds)`, `loadQueue(items)` y `clearQueue()`. Documentar errores/rechazos y estado previo/posterior. |
| Eventos DOM | `player-ready`, `track-change`, `state-change`, `queue-change`, `playback-error`; `CustomEvent` con `bubbles: true`, `composed: true` cuando atraviese Shadow DOM, payload versionado y sin identidad del usuario. Evitar emitir el progreso cada frame; si se requiere evento de progreso, limitar frecuencia y documentarlo. |
| Aislamiento visual | Evaluar Shadow DOM para contener estilos; exponer tokens CSS/`::part` estables. Si Angular Elements no da aislamiento suficiente, definir una estrategia de estilos versionada antes de prometer soporte externo. |
| Ciclo de vida | Crear un solo runtime por elemento, desconectar observers/listeners y detener/soltar recursos al quitarlo del DOM según política configurable explícita. Reinsertar no debe duplicar streams ni listeners. |
| Multi-instancia | Decidir ownership antes de release. Propuesta inicial: cada elemento controla su propia cola/instancia; un solo `<icp-music-player>` por host es el escenario soportado del MVP externo. No asumir singleton global entre varias copias del bundle. |
| Versionado/distribución | Versionar contrato semánticamente; documentar versión mínima de navegador, peer/runtime dependencies si aplica, CSP/CORS, política de cambios incompatibles y canal CDN/npm/asset ICP. No publicar URL de distribución antes de decidir ownership y soporte. |

La API de embed no debe exponer métodos arbitrarios sobre `HTMLAudioElement`, tipos internos Angular/Signals, actores Candid ni objetos de autenticación. Un host puede observar eventos y solicitar comandos, pero la política de autoplay del browser permanece intacta.

### Requisitos de seguridad y compatibilidad del embed

- Rechazar esquemas peligrosos; permitir únicamente protocolos de audio/portada acordados, idealmente HTTPS en despliegue, con allowlist/orígenes configurable.
- El origen de audio debe responder CORS apropiado para los dominios que lo incrustan. Si usa Range: comprobar `Range`, `206 Partial Content`, `Content-Range`, `Accept-Ranges`, `Content-Length`, `Content-Type`, solicitudes `HEAD`/`GET` y rangos inválidos; validar cache y URLs temporales en cada browser objetivo.
- Publicar ejemplos de directivas mínimas CSP (`media-src`, `connect-src`, `script-src`, `style-src`) y documentar requisitos concretos del bundle. No exigir `unsafe-inline`/`unsafe-eval` por omisión.
- Las políticas de permisos iframe/Permissions Policy, autoplay, cookie/credenciales third-party y protección contra tracking deben documentarse; no enviar credenciales cross-origin por defecto.
- El host decide CORS/CSP del documento que integra; el player no puede sobreescribirlos ni prometer funcionar si los bloquean.
- No registrar ni transmitir a Analytics los eventos emitidos por defecto. El host debe habilitar una integración consentida y acordada.

## Privacidad, analítica y datos locales

- La cola y preferencias son locales a la instancia/navegador en la primera entrega. Informar que limpiar storage o cambiar de navegador puede perderlas.
- No incluir título/cola en logs técnicos remotos sin necesidad. No almacenar tokens, `Principal`, URLs firmadas o bytes de audio en snapshot.
- Diferenciar medición agregada de historial individual. Definir si la reproducción anónima genera `PlaybackEvent`, cuándo cuenta como reproducción válida (idea.md propone solo eventos válidos y suficientemente completados), fuente, retención, atribución, consentimiento, deduplicación/reintentos y si Analytics es opcional.
- No bloquear audio por caída del canister Analytics. Enviar solo eventos mínimos tras las reglas aprobadas; no asociar `listener` por defecto ni convertir el player en historial de escucha personal.
- Definir política de limpieza local, expiración de cola y retirada de contenido; ofrecer “vaciar cola” y respetar configuración del navegador.
- La sincronización entre dispositivos requiere un diseño posterior (auth, ownership, conflicto de cola, retención y consentimiento); no elevar el estado local al `users-canister` por conveniencia.

## Plan de entrega vertical y gates

| Slice | Entregable | Dependencias y gate de salida |
|---|---|---|
| 0. Resolver decisiones/contratos | Acordar modelo público de track y resolver recurso; validar Range/streaming en ICP realista; formatos/MIME/transcodificación; browsers; almacenamiento local/TTL; política de autoplay y logout; autoplay en embeds, ownership multi-instancia, estrategia de bundle y Analytics. | Sin URL/protocolo de audio inventado. Gate: contrato versionado aprobado, límites/errores y proof-of-concept de lectura HTTP con Range o decisión documentada sobre alternativa. |
| 1. Estado y comandos puros | Definir tipos estrictos, máquina de estados, reglas de cola/previous/repeat/shuffle y pruebas unitarias independientes del DOM. | Depende de slice 0 para view model y semántica; gate: casos límite de cola/reducer pasan y ninguna regla vive duplicada en componente. |
| 2. AudioService y fuente reproducible | Adaptar un solo `HTMLAudioElement`, mapear eventos, seekable/buffering/error y resolver URL por adapter; validar reproducción/seeking con recurso de prueba propio. | Depende de contratos de slice 0; gate: MIME soportado y Range/seek verificados en matriz de browsers acordada; si falta transporte, bloquear esta integración y no simular backend como producción. |
| 3. Player persistente compacto | Integrar host fuera de `router-outlet`, mini player responsivo, controles básicos play/pause/previous/next y navegación con playback continuo. | Depende de slices 1–2; gate: recorrer varias rutas/refresh del router no recrea audio ni pierde estado de memoria. |
| 4. Cola y vistas ampliadas | Implementar `/queue`, `/player`, “reproducir ahora”, añadir, ordenar/quitar, empty/unavailable y metadatos/portada. | Depende de slice 3 y metadatos públicos; gate: transiciones de cola y rutas consumen la misma instancia/estado. |
| 5. Progreso, volumen, shuffle/repeat | Slider de seek con tiempo en vivo, volumen/mute, shuffle, repeat off/all/one, anterior con umbral acordado. | Depende de slices 1–4; gate: fin de pista y límites no causan estados imposibles ni saltos a items retirados. |
| 6. Restauración local | Snapshot versionado con migración/validación/TTL; restaurar cola, actual, posición y preferencias en pausa, resolver fuente fresca y reanudar solo tras gesto. | Depende de modelo estable de slice 1 y `AudioSourceResolver`; gate: recarga reconstituye estado válido sin iniciar audio automáticamente. |
| 7. Accesibilidad y Media Session | Labels/live regions/teclado/contraste y feature detection de Media Session. | Puede avanzar en paralelo a slices 4–6; gate: auditoría teclado/screen reader y fallback cuando Media Session no existe. |
| 8. Custom Element inicial | Envolver los mismos servicios/UI en contrato público, configuración/resolver inyectable, eventos y CSS API; documentar CORS/CSP/autoplay y distribución. | Depende de política de ownership/API del slice 0 y player app estable; gate: host HTML externo de prueba controla player por contrato sin importar tipos Angular ni filtrar datos de sesión. |
| 9. Analytics opcional y hardening | Integrar evento mínimo según política decidida; revisión de privacidad, errores, performance y matriz de browser/host externo. | Depende de política aprobada y player estable; gate: Analytics no bloquea playback ni duplica eventos en retry y consentimiento está probado. |

Los slices 2–6 son el camino crítico del playback integrado. El Custom Element no debe presentarse como disponible antes del slice 8; analítica no es prerequisito para escuchar música. Mantener mocks de UI claramente aislados y no llamar a canisters hasta tener contratos Candid definidos/generados.

## Estrategia de pruebas y criterios medibles

### Pruebas por capa

- **Reglas puras:** cola vacía/1/múltiples elementos, quitar o reordenar actual y siguiente, previous a ambos lados del umbral, shuffle sin repetición durante el ciclo, repeat off/all/one y elementos no disponibles.
- **`AudioService`:** eventos DOM, `play()` resuelto/rechazado, `waiting`/`playing`, `ended`, error de red/decode, duration desconocida, rangos no seekable, cleanup de listeners y una sola instancia.
- **`PlayerService`:** transición y comandos, restauración de estado corrupto/incompatible, debounce de posición, no autoplay tras restore, no pérdida de cola por error retryable, cleanup de recursos.
- **Componentes/TestBed:** compact/expanded/queue, teclado y ARIA, estados loading/buffering/error/unavailable/empty, responsive, `prefers-reduced-motion`, no duplicar player por cambio de ruta.
- **HTTP/ICP:** aceptación parcial de Range y seek real sobre deployment/prueba que refleje el canister; CORS/MIME/cache/URLs expiradas; error y recovery. Un test unitario de mock no reemplaza esta validación.
- **Custom Element:** integración desde una página externa mínima, propiedades y atributos, método/eventos/versionado, montaje y desmontaje repetido, CSS/theme, más de una instancia según política decidida, CSP/CORS y autoplay bloqueado.
- **E2E/manual:** anónimo inicia y navega mientras suena, abre cola/player, busca posición, cambia volumen/modos, recarga y confirma restauración pausada, falla red y reintenta, pista retirada se salta, uso teclado/táctil y al menos navegadores de la matriz acordada.

### Criterios de aceptación MVP

1. Un único `HTMLAudioElement`/reproductor permanece activo al navegar por **al menos 5 rutas** seguidas; la posición no se reinicia por cambio de ruta.
2. Una pista se reproduce, pausa, reanuda y permite anterior/siguiente; al terminar aplica correctamente cada modo repeat y el orden shuffle no repite pistas antes de cerrar el ciclo (salvo cola de una pista o cambio explícito).
3. El seek es operable con teclado y puntero cuando el medio es seekable; tiempo visible se actualiza con un error máximo de **1 segundo** respecto a `currentTime` en reproducción normal.
4. En recarga, una cola/snapshot válido recupera items, pista, posición aproximada (objetivo: diferencia **≤ 5 segundos** en condiciones normales) y preferencias, pero el audio permanece detenido hasta una acción válida del usuario.
5. Modo sin cola, metadatos faltantes, buffering, medio no disponible, error recuperable y rechazo de autoplay tienen mensajes/estados diferenciados; reintentar no vacía cola ni genera bucle automático.
6. El player y sus acciones esenciales funcionan con teclado, foco visible, nombres accesibles para todos los botones y lector de pantalla sin anuncios de cada tick.
7. La ruta `/queue` permite inspeccionar y editar la cola actual, y `/player` y la barra compacta reflejan el mismo elemento, posición y estado.
8. Playback público no requiere sesión ni crea perfil/favorito/playlist; al añadir acciones personales, se implementan guards de UX y autorización real en los canisters, sin asumir que existan en el scaffold actual.
9. La reproducción por HTTP/rango queda probada en el entorno ICP y browsers soportados antes de afirmar compatibilidad de seek/streaming; si no es viable, el gate se considera fallido y se revisa el transporte.
10. Un Custom Element de prueba (cuando se complete su slice) se puede instalar en una página externa con inputs/documentación públicos, mostrar errores seguros y no leer auth/analytics del host sin configuración expresa.

## Riesgos y decisiones pendientes

| Tema | Riesgo/decisión necesaria | Responsable sugerido / gate |
|---|---|---|
| Playback desde ICP | `get_chunk` Candid del diseño no implica una URL HTTP Range consumible por `HTMLAudioElement`; buffering y seek podrían exigir un endpoint/protocolo/infraestructura aún inexistente. | Contrato `audio` + prueba de streaming antes de slice 2. |
| Formatos | Compatibilidad de MP3/WAV/FLAC depende de browser/codec; MIME no garantiza decode. Sin transcodificación, biblioteca de formatos es limitada. | Producto/backend define formatos MVP y matriz; no aceptar formato solo por extensión. |
| Autoplay | Políticas varían por gesto, browser, iframe y reload; persistir `wasPlaying` no concede permiso para sonar automáticamente. | Decidir UX de restore; probar en browsers e iframe, sin eludir restricciones. |
| Persistencia y privacidad | Cola local puede contener metadatos y quedar en dispositivo compartido; localStorage es editable/limpiable y no sincroniza. | Decidir TTL, consentimiento/aviso, logout y necesidad futura de sync. |
| URLs de audio | URLs temporales pueden expirar, filtrar acceso o fallar en CORS; snapshot debe almacenar IDs, no credenciales/URLs vencidas. | Resolver fuente fresca y definir cache/credenciales/CORS con backend. |
| Multi-instancia | Varios reproductores podrían reproducir simultáneamente o duplicar audio/bundle; un singleton de SPA no se comparte automáticamente con Custom Elements. | Definir ownership y alcance de soporte externo antes de publicar embed. |
| Embedding | CSP, CORS, Shadow DOM, tamaño/versionado del bundle y compatibilidad Angular pueden limitar hosts externos. | Prototipo en host independiente, documentar matriz y API versionada. |
| Analytics | Eventos de playback pueden ser tracking; definición de evento válido, consentimiento, retención y deduplicación siguen abiertas. | Aprobación de producto/privacidad; integración opcional y no bloqueante. |
| Contenido retirado | El estado local no asegura que canción publicada siga disponible. | Resolver metadata/URL en backend y mostrar unavailable sin cache obsoleta. |

### Preguntas que deben cerrarse antes del slice dependiente

1. ¿Cuál será el endpoint HTTP real del audio-canister/infraestructura y cómo garantiza Range, MIME, CORS, caché y autorización del contenido público? ¿Qué prueba representa fielmente ICP?
2. ¿Qué formatos/códecs son MVP y se requiere transcodificación o solo audio que el navegador soporte nativamente?
3. ¿Cuál política de reanudación y autoplay se comunica al usuario? ¿La cola sobrevive logout, cuánto dura, y qué hace “Reproducir ahora” con la cola actual?
4. ¿Estado local solamente o sincronización futura por cuenta? ¿Cuál retención/aviso para cola y metadatos en dispositivo compartido?
5. ¿El embed tiene una fuente/resolver genérico proporcionado por el host o integra directamente un endpoint público de ICP? ¿Quién opera/distribuye/versiona el bundle?
6. ¿Se soportan varios Custom Elements por página o solo uno? ¿Se comparte sesión/cola entre ellos o cada elemento es independiente?
7. ¿Se desea analítica, bajo qué consentimiento, definición de reproducción válida y retención? ¿Qué datos (si alguno) se atribuyen a un listener?
8. ¿Cuál matriz mínima de browser, móvil, iframe y tecnologías asistivas debe ser soportada?

## Referencias del repositorio

- [Requisitos, arquitectura y modelo conceptual](../idea.md) — stack, canisters, AudioChunk/AudioUpload, `get_chunk`, formatos propuestos y criterios de persistencia/reproducción.
- [Plan de frontend Listener](frontend-listener-plan.md) — shell, reproducción persistente pendiente, límites de autenticación y arquitectura por servicios.
- [Límites y arranque del scaffold](../README.md) — app única, canisters vacíos, ausencia de contratos Candid y protocolo de audio no definido.
- `frontend/src/app/app.component.ts` — shell raíz actual y `router-outlet`.
- `frontend/src/app/features/public/public.routes.ts` — rutas públicas/placeholder actuales.
- `frontend/src/app/app.routes.server.ts` — rutas de prerender y client render actuales.
- `frontend/src/styles.css` — tema DaisyUI/Tailwind central.
- `dfx.json` — canisters declarados (`frontend`, `users`, `music`, `audio`, `analytics`).

## Exclusiones de este documento

Este cambio añade planificación únicamente. No implementa código, componentes, servicios, contratos, rutas, backend, datos de canciones, audio de artistas reales ni configuración del scaffold; tampoco modifica `idea.md` ni el plan Listener.
