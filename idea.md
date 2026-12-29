# Plataforma musical descentralizada en ICP

## 1. Objetivo

Desarrollar una plataforma musical web en Internet Computer Protocol (ICP) con frontend Angular y servicios backend en Motoko.

El MVP debe permitir consultar y reproducir el catálogo sin sesión, autenticar usuarios para gestionar favoritos y listas, permitir que artistas autorizados publiquen música y proporcionar paneles administrativos.

## 2. Alcance del MVP

### Incluido

- Landing page pública.
- Navegación y reproducción pública sin iniciar sesión.
- Perfil, favoritos y listas disponibles solo para usuarios autenticados.
- Inicio de sesión y cierre de sesión con Internet Identity.
- Perfil asociado al `Principal` autenticado.
- Catálogo de canciones, artistas y álbumes.
- Búsqueda por título, artista y género.
- Reproducción persistente de audio.
- Favoritos.
- Listas de reproducción personales.
- Subida de archivos por fragmentos.
- Solicitud y aprobación de cuentas de artista.
- Publicación de canciones y álbumes por artistas autorizados.
- Panel de administración para moderar usuarios, artistas y contenido.
- Procesos programados para estadísticas y rankings.
- Almacenamiento local de desarrollo y despliegue en ICP Mainnet.

### Fuera del MVP

- Pagos y suscripciones.
- Streaming privado, DRM o cifrado de audio.
- Recomendaciones basadas en IA.
- Redes sociales.
- Comentarios, valoraciones y seguimiento de artistas.
- Distribución entre múltiples canisters por sharding.
- Compensación económica a artistas.

## 3. Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular, TypeScript estricto, RxJS, Angular Router, Angular Signals |
| Backend | Motoko, Internet Computer |
| Autenticación | Internet Identity |
| Comunicación | `@dfinity/agent`, `@dfinity/auth-client`, interfaces Candid |
| Frontend desplegable | Angular assets alojados en un canister frontend |
| SEO público | Angular prerender/SSR compatible, metadatos dinámicos y datos estructurados |
| Desarrollo | ICP CLI, DFX local |
| Pruebas | Angular TestBed, Vitest/Jasmine o Jest compatible, pruebas PocketIC para Motoko |

Las dependencias deben fijarse a versiones compatibles con la versión de DFX utilizada.

## 4. Arquitectura

### Canisters iniciales

```text
frontend-canister
users-canister
music-canister
audio-canister
analytics-canister
```

| Canister | Responsabilidad |
|---|---|
| `frontend-canister` | Servir la aplicación Angular compilada y sus assets |
| `users-canister` | Identidad, perfiles, favoritos e listas de reproducción |
| `music-canister` | Canciones, artistas, álbumes, géneros y consultas del catálogo |
| `audio-canister` | Subida, almacenamiento, integridad y recuperación de fragmentos |
| `analytics-canister` | Reproducciones, agregaciones, rankings y tareas periódicas |

Separar responsabilidades por canister. Evitar un canister monolítico. Las llamadas entre canisters deben quedar aisladas en adaptadores.

### Dependencias

```text
Angular
  -> AuthService -> Internet Identity
  -> UsersService -> users-canister
  -> MusicService -> music-canister
  -> AudioService -> audio-canister
  -> AnalyticsService -> analytics-canister
  -> PlayerService -> HTML5 Audio API
```

El backend no debe depender del frontend. Los componentes no deben crear `Actor` ni manejar tipos Candid directamente.

## 5. Estructura del repositorio

```text
/
├── idea.md
├── dfx.json
├── frontend/
│   ├── landing/
│   │   ├── src/
│   │   └── package.json
│   ├── web-player/
│   │   ├── src/
│   │   └── package.json
│   ├── artist-panel/
│   │   ├── src/
│   │   └── package.json
│   └── admin-panel/
│       ├── src/
│       └── package.json
├── backend/
│   ├── users/
│   ├── music/
│   ├── audio/
│   └── analytics/
├── declarations/
├── scripts/
│   └── seo/
│       ├── prerender/
│       ├── sitemap/
│       └── structured-data/
└── tests/
```

Cada aplicación Angular debe ser independiente y desplegada por un canister frontend propio o compartido solo si las rutas y assets siguen una separación verificable.

### Responsabilidad de las aplicaciones

| Aplicación | Acceso | Responsabilidad |
|---|---|---|
| `landing` | Público | Presentación, registro de acceso, descubrimiento y enlaces al reproductor |
| `web-player` | Público o autenticado | Catálogo, búsqueda, reproducción, favoritos y playlists |
| `artist-panel` | Rol `Artist` | Perfil artístico, drafts, subida, canciones, álbumes y estadísticas propias |
| `admin-panel` | Rol `Admin` | Usuarios, solicitudes de artista, moderación, catálogo y configuración |

## 6. Modelos de datos

### Principal

```text
Principal
```

El valor de identidad es el identificador principal. No se almacenan contraseñas.

### UserProfile

```text
principal: Principal
display_name: Text
roles: variant { Listener; Artist; Admin }
artist_status: variant { None; Pending; Approved; Suspended }
created_at: Nat64
updated_at: Nat64
favorite_song_ids: [Text]
```

Un usuario autenticado tiene siempre acceso de `Listener`.
`Artist` se concede solo después de aprobar una solicitud.
`Admin` se concede mediante una configuración autorizada y nunca por registro público.
Los roles deben conservarse en backend y validarse en cada operación sensible.

### ArtistApplication

```text
id: Text
principal: Principal
artist_name: Text
legal_name: ?Text
links: [Text]
status: variant { Pending; Approved; Rejected }
created_at: Nat64
reviewed_at: ?Nat64
reviewed_by: ?Principal
rejection_reason: ?Text
```

### Artist

```text
id: Text
name: Text
biography: ?Text
image_url: ?Text
created_at: Nat64
```

### Album

```text
id: Text
title: Text
artist_id: Text
cover_url: ?Text
release_date: ?Nat64
created_at: Nat64
```

### Song

```text
id: Text
title: Text
artist_id: Text
album_id: ?Text
genre: Text
duration_seconds: Nat32
cover_url: ?Text
audio_id: Text
mime_type: Text
owner: Principal
status: variant { Draft; Published; Removed }
created_at: Nat64
```

### Playlist

```text
id: Text
owner: Principal
name: Text
song_ids: [Text]
created_at: Nat64
updated_at: Nat64
```

### AudioChunk

```text
audio_id: Text
index: Nat32
data: Blob
```

### AudioUpload

```text
id: Text
owner: Principal
mime_type: Text
file_name: Text
byte_size: Nat64
chunk_size: Nat32
chunk_count: Nat32
sha256: Text
status: variant { Uploading; Complete; Failed }
created_at: Nat64
```

### PlaybackEvent

```text
song_id: Text
played_at: Nat64
listener: ?Principal
source: Text
duration_seconds: Nat32
```

Solo registrar reproducciones válidas y completadas suficientemente para evitar inflación por cargas accidentales.

### Ranking

```text
period: variant { Daily; Weekly; Monthly }
period_start: Nat64
song_ids: [Text]
play_counts: [Nat64]
generated_at: Nat64
```

## 7. Interfaces Candid

Definir las interfaces Candid como contrato antes de implementar los canisters. Las respuestas mutantes deben devolver `variant { Ok: T; Err: Error }`.

### Users

```text
get_profile() -> ProfileResult
create_profile(display_name: Text) -> ProfileResult
update_profile(display_name: Text) -> ProfileResult
add_favorite(song_id: Text) -> Result
remove_favorite(song_id: Text) -> Result
get_favorites() -> [Song]

submit_artist_application(input: ArtistApplicationInput) -> ArtistApplicationResult
get_my_artist_application() -> ArtistApplicationResult

create_playlist(name: Text) -> PlaylistResult
update_playlist(playlist_id: Text, name: Text) -> PlaylistResult
delete_playlist(playlist_id: Text) -> Result
add_song_to_playlist(playlist_id: Text, song_id: Text) -> PlaylistResult
remove_song_from_playlist(playlist_id: Text, song_id: Text) -> PlaylistResult
reorder_playlist(playlist_id: Text, song_ids: [Text]) -> PlaylistResult
get_my_playlists() -> [Playlist]
get_playlist(playlist_id: Text) -> PlaylistResult
```

### Music

```text
create_artist(input: ArtistInput) -> ArtistResult
create_album(input: AlbumInput) -> AlbumResult
create_song(input: SongInput) -> SongResult
update_song(song_id: Text, input: SongInput) -> SongResult
publish_song(song_id: Text) -> SongResult
remove_song(song_id: Text) -> Result

get_song(song_id: Text) -> SongResult
list_songs(page: Nat32, page_size: Nat32) -> SongPage
search(query: Text, page: Nat32, page_size: Nat32) -> SongPage
list_by_artist(artist_id: Text, page: Nat32, page_size: Nat32) -> SongPage
list_by_genre(genre: Text, page: Nat32, page_size: Nat32) -> SongPage

get_artist(artist_id: Text) -> ArtistResult
get_album(album_id: Text) -> AlbumResult
list_recent_songs(limit: Nat32) -> [Song]
list_popular_songs(limit: Nat32) -> [Song]
```

Funciones adicionales de artista y moderación:

```text
list_my_artist_songs(page: Nat32, page_size: Nat32) -> SongPage
create_artist_album(input: AlbumInput) -> AlbumResult
create_artist_song(input: SongInput) -> SongResult
update_artist_song(song_id: Text, input: SongInput) -> SongResult
publish_artist_song(song_id: Text) -> SongResult

list_artist_applications(status: Text, page: Nat32, page_size: Nat32) -> ApplicationPage
approve_artist(application_id: Text) -> ArtistApplicationResult
reject_artist(application_id: Text, reason: Text) -> ArtistApplicationResult
suspend_artist(principal: Principal) -> Result
restore_artist(principal: Principal) -> Result
moderate_song(song_id: Text, status: Text, reason: Text) -> SongResult
list_users(page: Nat32, page_size: Nat32) -> UserPage
set_admin(principal: Principal, enabled: Bool) -> Result
```

No exponer funciones administrativas a usuarios sin rol de propietario o administrador.

### Audio

```text
start_upload(file_name: Text, mime_type: Text, byte_size: Nat64) -> UploadResult
upload_chunk(upload_id: Text, index: Nat32, data: Blob) -> Result
complete_upload(upload_id: Text, sha256: Text) -> UploadResult
cancel_upload(upload_id: Text) -> Result
get_chunk(audio_id: Text, index: Nat32) -> ChunkResult
get_metadata(audio_id: Text) -> AudioMetadataResult
delete_audio(audio_id: Text) -> Result
```

Solo `Artist` o `Admin` puede iniciar una subida que se vincule a contenido publicado.

### Analytics

```text
record_play(song_id: Text, duration_seconds: Nat32, source: Text) -> Result
get_ranking(period: Text, period_start: Nat64, limit: Nat32) -> RankingResult
get_song_stats(song_id: Text) -> SongStatsResult
get_artist_stats(artist_id: Text) -> ArtistStatsResult
run_daily_batch(now: Nat64) -> Result
run_weekly_batch(now: Nat64) -> Result
run_monthly_batch(now: Nat64) -> Result
get_batch_status(batch_name: Text) -> BatchStatusResult
```

## 8. Errores

Definir un tipo Candid común:

```text
type Error = variant {
  NotFound;
  Unauthorized;
  Forbidden;
  InvalidInput;
  AlreadyExists;
  UploadIncomplete;
  UploadTooLarge;
  UnsupportedMediaType;
  ChunkMismatch;
  IntegrityCheckFailed;
  RateLimited;
  Internal;
};
```

No filtrar detalles internos, stack traces ni identidades sensibles.

## 9. Seguridad y autorización

- `caller` debe utilizarse como identidad autoritativa.
- Comparar el `Principal` con el propietario antes de actualizar o eliminar recursos.
- Validar permisos en cada canister.
- Rechazar llamadas anónimas en operaciones privadas.
- Validar formato, tamaño, nombre y metadatos en backend.
- Limitar el tamaño de cada chunk para respetar los límites de llamadas de ICP.
- Verificar que el `sha256` recibido coincide con la reconstrucción del archivo.
- Validar que todos los chunks estén presentes antes de marcar una subida como completa.
- Evitar operaciones administrativas sin autorización específica.
- Aplicar límites de frecuencia a uploads y escrituras públicas.
- Almacenar claves privadas únicamente fuera del repositorio y fuera del frontend.
- Validar upgrades y migraciones antes de desplegar nuevas versiones.
- Permitir consultas públicas de catálogo y reproducción solo para contenido publicado.
- Rechazar favoritos, playlists, perfil y historial para llamadas anónimas.
- Validar el rol `Artist` para creación y publicación de contenido propio.
- Validar el rol `Admin` para solicitudes de artista, moderación y gestión de roles.
- Impedir que un artista modifique canciones, álbumes o archivos de otro propietario.
- Impedir que una llamada administrativa altere el rol del último administrador.
- Evitar cambios masivos o endpoints administrativos sin límites y auditoría.
- Registrar auditoría de aprobaciones, rechazos, suspensiones y moderación.

## 10. Subida y reproducción

### Subida

1. Seleccionar archivo.
2. Validar extensión, MIME, tamaño máximo y derechos de publicación.
3. Crear el registro de subida.
4. Dividir el archivo en chunks.
5. Enviar los chunks secuencialmente o con concurrencia limitada.
6. Reintentar chunks fallidos sin duplicar registros.
7. Calcular el hash SHA-256.
8. Completar la subida en el `audio-canister`.
9. Crear metadatos en el `music-canister`.
10. Publicar solo si el hash y los metadatos son válidos.

La subida debe ser reanudable. Cancelar elimina únicamente los chunks asociados a la subida del propietario.

### Streaming

- Evitar descargar el archivo completo antes de iniciar la reproducción.
- Implementar recuperación de chunks por índice.
- La API del navegador debe consumir rangos o fragmentos compatibles con el formato.
- Inicialmente, admitir MP3; añadir WAV y FLAC solo si el navegador objetivo puede reproducirlos sin conversión externa.
- Mantener caché local de chunks solo dentro de límites definidos.
- Gestionar errores de red y reintentos desde `PlayerService`.

## 11. Frontend

### Rutas

```text
Landing:
/                         Landing page pública
/about                    Información pública
/login                    Inicio de sesión

Web player:
/                         Inicio público
/explore                  Catálogo público
/search?q=...             Búsqueda pública
/artists/:id              Perfil público de artista
/albums/:id               Álbum público
/songs/:id                Detalle público de canción
/library                  Requiere autenticación
/favorites                Requiere autenticación
/playlists                Requiere autenticación
/playlists/:id            Requiere autenticación
/profile                  Requiere autenticación

Artist panel:
/artist/dashboard         Estadísticas del artista
/artist/profile           Perfil artístico
/artist/songs             Gestión de canciones
/artist/albums            Gestión de álbumes
/artist/upload            Subida y publicación

Admin panel:
/admin/dashboard          Resumen operativo
/admin/users              Gestión de usuarios
/admin/artists            Solicitudes y artistas
/admin/songs              Moderación musical
/admin/albums             Moderación de álbumes
/admin/jobs               Estado y ejecución de procesos
```

Las rutas de biblioteca, favoritos y playlists requieren autenticación.
Las rutas de artista requieren `Artist`.
Las rutas administrativas requieren `Admin`.
El landing y el reproductor público deben funcionar sin sesión.

### Layout

- Sidebar de navegación.
- Barra superior de búsqueda.
- Contenido principal responsive.
- Reproductor persistente inferior.
- Indicadores de carga, éxito y error.
- Tema oscuro como inicial.

### Servicios Angular

| Servicio | Responsabilidad |
|---|---|
| `AuthService` | Internet Identity, sesión y `Principal` |
| `UsersService` | Perfil, favoritos y listas |
| `MusicService` | Catálogo y búsquedas |
| `AudioService` | Subidas y recuperación de audio |
| `AnalyticsService` | Reproducciones, estadísticas y rankings |
| `PlayerService` | Cola, reproducción, posición y volumen |

Usar componentes sin lógica blockchain. Encapsular HTTP/actor calls en servicios. Usar `Signal` o `Observable` consistentemente dentro de cada dominio.

### Reproductor

Mantener una única instancia persistente durante la navegación.

Estado mínimo:

```text
currentSong
queue
currentIndex
isPlaying
isShuffle
repeatMode
volume
currentTime
duration
```

Operaciones:

```text
play(song)
pause()
toggle()
previous()
next()
seek(seconds)
setVolume(volume)
shuffle()
setRepeat(mode)
```

La reproducción pública no crea perfil, favorito ni playlist.
Una reproducción autenticada puede asociarse al `Principal` solo para historial y estadísticas permitidas.
Los límites de privacidad deben aplicarse antes de mostrar historial o datos agregados.

## 11.1. Compatibilidad SEO

El landing, el catálogo público, los perfiles de artista, los álbumes y las páginas de canciones deben ser indexables sin autenticación.

### Requisitos

- Configurar Angular prerender o SSR compatible con el despliegue estático de ICP.
- Pre-renderizar las rutas públicas principales en build.
- Generar HTML navegable para contenido publicado, aunque JavaScript no esté disponible.
- No usar rutas basadas únicamente en fragmentos `#`.
- Configurar URLs limpias y canonicals únicas.
- Implementar redirecciones y respuestas 404 reales para contenido inexistente o retirado.
- Evitar contenido público que dependa de datos de sesión.
- Ocultar y no indexar rutas privadas, administrativas y de artista.
- Evitar parámetros de tracking en las URLs canonicals.
- Servir `robots.txt`, `sitemap.xml` y metadatos Open Graph desde assets accesibles.
- Actualizar el sitemap cuando se publiquen, eliminen o despubliquen canciones y álbumes.

El servidor de ICP puede servir HTML prerenderizado, pero no debe asumir un runtime Node.js dentro del canister.
Angular SSR puede utilizarse como prerender o generación estática; no se debe diseñar una dependencia en un servidor SSR externo para el MVP.

### Metadatos por página

Cada ruta pública debe proporcionar:

- `<title>` único.
- `<meta name="description">`.
- `<link rel="canonical">`.
- Open Graph: `og:title`, `og:description`, `og:image`, `og:type` y `og:url`.
- Twitter Card cuando esté disponible.
- Idioma y `hreflang` si existen versiones regionales.
- Datos estructurados JSON-LD adecuados:
  - Landing: `Organization` o `WebSite`.
  - Catálogo: `CollectionPage`.
  - Artista: `MusicGroup`.
  - Álbum: `MusicAlbum`.
  - Canción: `MusicRecording`.
- Estado de la página según el contenido publicado; no publicar páginas indexables de contenido retirado.

Usar `Title`, `Meta` y `DOCUMENT` de Angular para metadatos dinámicos después de cargar datos.
El prerender debe ejecutar las mismas funciones de metadatos para que el HTML inicial contenga el resultado final.

### Contenido y rastreo

- Usar enlaces reales `<a routerLink>` o equivalentes rastreables.
- Incluir heading principal único y jerarquía semántica.
- Proporcionar texto alternativo a imágenes y portadas.
- Mantener títulos, URLs y descripciones sin datos personales.
- Evitar cargar metadatos SEO desde rutas privadas.
- Evitar contenido duplicado entre landing, reproductor y paneles.
- Limitar paginación, facetas y parámetros de búsqueda indexables.
- Definir `noindex,follow` en búsqueda, biblioteca, favoritos, playlists, panel de artista y panel administrativo.
- Configurar caché HTTP apropiado para HTML, imágenes, audio y assets estáticos.

### Rendimiento para SEO

- Mantener Core Web Vitals dentro de objetivos medibles.
- Aplicar carga diferida a imágenes no críticas.
- Definir dimensiones de imágenes de portada.
- Evitar JavaScript bloqueante innecesario.
- Evitar recursos externos críticos.
- Implementar Lazy Loading por feature.
- Evitar layout shift en el reproductor persistente.

## 12. Persistencia y actualización

- Usar memoria estable de Motoko para datos que deban sobrevivir upgrades.
- Identificar todos los tipos persistentes y migraciones.
- Evitar desestructuras que rompan compatibilidad Candid.
- Versionar el estado persistente.
- Crear datos de ejemplo separados de producción.
- Aplicar límites y paginación a todas las consultas potencialmente grandes.

## 13. Rendimiento

- Paginación en listados y búsquedas.
- Índices en memoria o estructuras adecuadas para consultas frecuentes.
- Envío de chunks sin enviar archivos completos.
- Caché no crítica en el frontend.
- Monitorización de memoria estable, ciclos y tamaño de llamadas.
- Pruebas con catálogos y archivos superiores al tamaño típico de MVP.

No asumir que un canister puede almacenar indefinidamente el catálogo completo.

## 14. Procesos batch y planificación

Implementar tareas periódicas mediante `Timer` de Motoko en `analytics-canister`.
Cada tarea debe registrar inicio, finalización, estado, número de registros procesados y errores.
Las ejecuciones manuales deben estar reservadas a `Admin`.
Las ejecuciones deben ser idempotentes y reanudables.

```text
daily-ranking:      cada 24 horas
weekly-ranking:     cada 7 días
monthly-ranking:    primer periodo de cada mes
cleanup:            cada 24 horas
playlist-refresh:   según intervalos definidos por el sistema
```

Procesos iniciales:

- Calcular top de reproducciones diario.
- Calcular top de reproducciones semanal.
- Calcular top de reproducciones mensual.
- Consolidar reproducciones por canción y artista.
- Limpiar eventos de reproducción cuyo periodo de retención haya expirado.
- Generar playlists automáticas futuras, como "más escuchadas", "recientes" y "tendencias".
- Detectar inconsistencias entre reproducciones, catálogo y estadísticas.

El almacenamiento detallado de reproducciones debe mantenerse dentro de una política de retención configurable.
Los rankings publicados deben derivarse de conteos agregados y no exponer usuarios individuales.

## 15. Plan de implementación

### Fase 1: Infraestructura

1. Crear proyecto Angular y configuración DFX.
2. Crear canisters vacíos.
3. Definir canister IDs y declaraciones Candid.
4. Verificar ejecución local.
5. Desplegar frontend y backend en entorno local.

### Fase 2: Autenticación y usuarios

1. Integrar Internet Identity.
2. Implementar `users-canister`.
3. Crear perfil.
4. Proteger operaciones privadas.
5. Añadir favoritos y listas.
6. Implementar registro público sin privilegios personales.
7. Implementar solicitudes de artista y aprobación administrativa.
8. Implementar validación de roles `Listener`, `Artist` y `Admin`.

### Fase 3: Catálogo

1. Implementar modelos de artistas, álbumes y canciones.
2. Implementar operaciones Candid.
3. Añadir paginación y búsqueda.
4. Conectar Angular.
5. Validar autorización y errores.

### Fase 4: Audio

1. Implementar inicio, chunks y finalización de uploads.
2. Implementar persistencia estable.
3. Verificar tamaños y SHA-256.
4. Implementar recuperación por índice.
5. Integrar reproducción progresiva.

### Fase 5: Experiencia musical

1. Implementar reproductor persistente.
2. Integrar cola y controles.
3. Integrar favoritos y listas.
4. Añadir páginas de catálogo y detalle.
5. Aplicar estados responsive y accesibles.
6. Crear landing page separada.
7. Crear proyecto Angular del panel de artista.
8. Crear proyecto Angular del panel administrativo.
9. Implementar paneles con guards por rol.
10. Implementar procesos de analytics y rankings con timers.
11. Configurar prerender del landing y las páginas públicas.
12. Implementar metadatos dinámicos, canonical, sitemap y robots.txt.
13. Añadir datos estructurados para artistas, álbumes y canciones.

### Fase 6: Validación

1. Ejecutar pruebas unitarias e integración.
2. Ejecutar pruebas PocketIC.
3. Ejecutar pruebas de permisos.
4. Ejecutar pruebas de subida y corrupción.
5. Ejecutar pruebas de upgrade.
6. Ejecutar build de producción.

### Fase 7: Despliegue

1. Ejecutar identidad de despliegue gestionada fuera del repositorio.
2. Crear canisters en Mainnet.
3. Financiar canisters con ciclos.
4. Desplegar backend y frontend.
5. Verificar frontend, autenticación, catálogo y reproducción.

## 16. Pruebas

### Backend

- Creación y actualización de perfiles.
- Acceso anónimo denegado.
- Modificación de recursos ajenos denegada.
- Propietario autorizado.
- Paginación y límites.
- Subida de chunks válida e incompleta.
- Reordenación de chunks.
- SHA-256 correcto e incorrecto.
- Eliminación y reemplazo de audio.
- Migraciones y upgrades.
- Acceso público a catálogo y reproducción.
- Acceso anónimo denegado a favoritos y playlists.
- Solicitud, aprobación y rechazo de artistas.
- Suspensión y restauración de artistas.
- Operaciones administrativas realizadas solo por `Admin`.
- Modificación de contenido propio realizada solo por `Artist`.
- Registro, consolidación y ranking de reproducciones.
- Ejecución idempotente de tareas batch.
- Auditoría de operaciones administrativas.

### Frontend

- Login y logout.
- Persistencia del reproductor entre rutas.
- Controles de reproducción.
- Cola vacía y cola ordenada.
- Estados de carga y error.
- Validación de archivo antes de subir.
- Reintentos de chunks.
- Rutas protegidas.
- Landing page funcional sin sesión.
- Guardas de rutas por `Listener`, `Artist` y `Admin`.
- Acciones privadas ocultas y protegidas para usuarios anónimos.
- Panel de artista para subir y gestionar contenido propio.
- Panel administrativo para aprobar artistas y moderar contenido.
- HTML prerenderizado disponible para rutas públicas.
- Metadatos únicos y canonicals en landing, artista, álbum y canción.
- JSON-LD válido por tipo de contenido público.
- Sitemap actualizado sin incluir rutas privadas.
- `robots.txt` correcto.
- Rutas privadas con `noindex`.
- Contenido publicado rastreable sin JavaScript.
- Respuesta 404 para páginas públicas inexistentes.

## 17. Criterios de aceptación del MVP

- El proyecto compila y ejecuta localmente mediante DFX.
- Internet Identity inicia y cierra sesión.
- El perfil se crea y actualiza mediante el `Principal` autenticado.
- El catálogo se consulta por paginación.
- La búsqueda devuelve canciones por título, artista o género.
- Un usuario autorizado puede subir una canción.
- El archivo se conserva y recupera por chunks.
- El reproductor reproduce, pausa, reanuda y cambia de canción.
- El reproductor sigue activo al navegar.
- El usuario puede crear, modificar y eliminar listas propias.
- El usuario puede añadir y quitar favoritos.
- Las operaciones ajenas están prohibidas en backend.
- La build de producción se despliega en Mainnet.
- Un usuario anónimo puede acceder al landing y reproducir canciones.
- Un usuario anónimo no puede crear playlists ni añadir favoritos.
- Un usuario autenticado puede solicitar convertirse en artista.
- Un administrador puede aprobar o rechazar solicitudes de artista.
- Un artista aprobado puede subir y publicar canciones y álbumes propios.
- Un artista no puede gestionar contenido de otro artista.
- Un administrador puede moderar usuarios y contenido.
- Los rankings diario, semanal y mensual se generan mediante procesos periódicos.
- Las rutas públicas contienen HTML prerenderizado y metadatos válidos.
- El sitemap incluye solo contenido público publicado.
- Las rutas privadas no son indexables.

## 18. Convenciones de implementación

- Mantener TypeScript estricto.
- Separar presentación, estado y comunicación.
- Usar componentes standalone o módulos consistentes dentro de todo el proyecto.
- Tipar todas las interfaces Candid generadas.
- Evitar duplicación entre servicios.
- Evitar llamadas costosas dentro de templates.
- Liberar suscripciones, handlers y recursos de audio.
- Gestionar errores sin mostrar información técnica sensible.
- Mantener el proyecto compilable después de cada fase.
- Ejecutar el subconjunto de pruebas relevante antes de ampliar funcionalidad.
- Mantener metadatos SEO tipados y centralizados.
- Validar HTML prerenderizado antes de cada despliegue público.

## 19. Flujo de trabajo del asistente de IA

- Leer este documento antes de modificar el proyecto.
- Trabajar por fases pequeñas y verificables.
- Implementar la infraestructura antes de la interfaz.
- No inventar APIs de ICP ni funciones Candid.
- Consultar documentación oficial ante dudas sobre SDK o canisters.
- No introducir APIs obsoletas.
- No modificar funcionalidades existentes sin necesidad.
- No almacenar credenciales, identidades privadas ni claves de despliegue.
- Mantener `dfx.json`, declaraciones y documentación sincronizados.
- Añadir pruebas para cambios de backend y reglas de autorización.

## 20. Recursos oficiales

- Internet Computer: https://internetcomputer.org/
- Documentación: https://internetcomputer.org/docs/
- ICP JavaScript SDK: https://js.icp.build/
- Internet Identity: https://identity.internetcomputer.org/
- Motoko: https://internetcomputer.org/docs/building-apps/getting-started/motoko
- DFINITY GitHub: https://github.com/dfinity
