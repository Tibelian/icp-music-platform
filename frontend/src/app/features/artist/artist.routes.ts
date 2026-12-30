import { Routes } from '@angular/router';
import { PageComponent } from '../../shared/page.component';

export const ARTIST_ROUTES: Routes = [
  {
    path: 'dashboard',
    component: PageComponent,
    data: {
      title: 'Panel de artista',
      description: 'Resumen del área de artista.',
    },
    title: 'Panel de artista — ICP Music Platform',
  },
  {
    path: 'profile',
    component: PageComponent,
    data: {
      title: 'Perfil artístico',
      description: 'Gestión del perfil artístico.',
    },
    title: 'Perfil artístico — ICP Music Platform',
  },
  {
    path: 'songs',
    component: PageComponent,
    data: {
      title: 'Canciones',
      description: 'Gestión de canciones propias.',
    },
    title: 'Canciones — ICP Music Platform',
  },
  {
    path: 'albums',
    component: PageComponent,
    data: {
      title: 'Álbumes',
      description: 'Gestión de álbumes propios.',
    },
    title: 'Álbumes — ICP Music Platform',
  },
  {
    path: 'upload',
    component: PageComponent,
    data: {
      title: 'Subir música',
      description: 'Los límites de la futura subida de audio se definirán más adelante.',
    },
    title: 'Subir música — ICP Music Platform',
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
];
