import { Routes } from '@angular/router';
import { PageComponent } from '../../shared/page.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: 'dashboard',
    component: PageComponent,
    data: {
      title: 'Administración',
      description: 'Resumen del área de administración.',
    },
    title: 'Administración — ICP Music Platform',
  },
  {
    path: 'users',
    component: PageComponent,
    data: {
      title: 'Usuarios',
      description: 'Gestión de usuarios.',
    },
    title: 'Usuarios — ICP Music Platform',
  },
  {
    path: 'artists',
    component: PageComponent,
    data: {
      title: 'Artistas',
      description: 'Solicitudes y gestión de artistas.',
    },
    title: 'Artistas — ICP Music Platform',
  },
  {
    path: 'songs',
    component: PageComponent,
    data: {
      title: 'Canciones',
      description: 'Moderación de canciones.',
    },
    title: 'Canciones — ICP Music Platform',
  },
  {
    path: 'albums',
    component: PageComponent,
    data: {
      title: 'Álbumes',
      description: 'Moderación de álbumes.',
    },
    title: 'Álbumes — ICP Music Platform',
  },
  {
    path: 'jobs',
    component: PageComponent,
    data: {
      title: 'Procesos',
      description: 'Estado de los procesos programados.',
    },
    title: 'Procesos — ICP Music Platform',
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
];
