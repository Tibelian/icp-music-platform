import { Routes } from '@angular/router';
import { PageComponent } from '../../shared/page.component';
import { CatalogDetailComponent } from './catalog-detail.component';
import { ExploreComponent } from './explore.component';
import { PlayerPageComponent } from '../player/player-page.component';
import { QueuePageComponent } from '../player/queue-page.component';
import { EmbedDemoComponent } from '../player/embed-demo.component';

export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    component: PageComponent,
    data: {
      title: 'Música para todos',
      description: 'Descubre una plataforma musical construida sobre Internet Computer.',
    },
    title: 'ICP Music Platform',
  },
  {
    path: 'about',
    component: PageComponent,
    data: {
      title: 'Acerca de',
      description: 'Conoce la plataforma y su arquitectura.',
    },
    title: 'Acerca de — ICP Music Platform',
  },
  {
    path: 'login',
    component: PageComponent,
    data: {
      title: 'Iniciar sesión',
      description: 'La autenticación se integrará en una fase posterior.',
    },
    title: 'Iniciar sesión — ICP Music Platform',
  },
  {
    path: 'explore',
    component: ExploreComponent,
    data: {
      title: 'Explorar música',
      description: 'Explora artistas, álbumes y canciones de metadatos DEMO locales.',
    },
    title: 'Explorar — ICP Music Platform',
  },
  {
    path: 'player',
    component: PlayerPageComponent,
    title: 'Reproductor — ICP Music Platform',
  },
  {
    path: 'queue',
    component: QueuePageComponent,
    title: 'Cola de reproducción — ICP Music Platform',
  },
  {
    path: 'embed-demo',
    component: EmbedDemoComponent,
    title: 'Demo embebible — ICP Music Platform',
  },
  {
    path: 'search',
    component: PageComponent,
    data: {
      title: 'Buscar',
      description: 'La búsqueda del catálogo se añadirá en una fase posterior.',
    },
    title: 'Buscar — ICP Music Platform',
  },
  {
    path: 'artists/:id',
    component: CatalogDetailComponent,
    data: {
      title: 'Artista',
      description: 'Perfil público de artista.',
      kind: 'artist',
    },
    title: 'Artista — ICP Music Platform',
  },
  {
    path: 'albums/:id',
    component: CatalogDetailComponent,
    data: {
      title: 'Álbum',
      description: 'Contenido público del álbum.',
      kind: 'album',
    },
    title: 'Álbum — ICP Music Platform',
  },
  {
    path: 'songs/:id',
    component: CatalogDetailComponent,
    data: {
      title: 'Canción',
      description: 'Contenido público de la canción.',
      kind: 'song',
    },
    title: 'Canción — ICP Music Platform',
  },
  {
    path: 'library',
    component: PageComponent,
    data: {
      title: 'Biblioteca',
      description: 'Biblioteca personal, pendiente de autenticación.',
    },
    title: 'Biblioteca — ICP Music Platform',
  },
  {
    path: 'favorites',
    component: PageComponent,
    data: {
      title: 'Favoritos',
      description: 'Favoritos personales, pendientes de autenticación.',
    },
    title: 'Favoritos — ICP Music Platform',
  },
  {
    path: 'playlists',
    component: PageComponent,
    data: {
      title: 'Listas',
      description: 'Listas personales, pendientes de autenticación.',
    },
    title: 'Listas — ICP Music Platform',
  },
  {
    path: 'playlists/:id',
    component: PageComponent,
    data: {
      title: 'Lista',
      description: 'Detalle de una lista personal.',
    },
    title: 'Lista — ICP Music Platform',
  },
  {
    path: 'profile',
    component: PageComponent,
    data: {
      title: 'Perfil',
      description: 'Perfil de usuario, pendiente de autenticación.',
    },
    title: 'Perfil — ICP Music Platform',
  },
];
