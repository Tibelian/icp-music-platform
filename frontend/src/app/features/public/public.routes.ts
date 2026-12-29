import { Routes } from '@angular/router';
import { PageComponent } from '../../shared/page.component';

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
    component: PageComponent,
    data: {
      title: 'Explorar música',
      description: 'El catálogo y la búsqueda se conectarán al music canister.',
    },
    title: 'Explorar — ICP Music Platform',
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
    component: PageComponent,
    data: {
      title: 'Artista',
      description: 'Perfil público de artista.',
    },
    title: 'Artista — ICP Music Platform',
  },
  {
    path: 'albums/:id',
    component: PageComponent,
    data: {
      title: 'Álbum',
      description: 'Contenido público del álbum.',
    },
    title: 'Álbum — ICP Music Platform',
  },
  {
    path: 'songs/:id',
    component: PageComponent,
    data: {
      title: 'Canción',
      description: 'Contenido público de la canción.',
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
