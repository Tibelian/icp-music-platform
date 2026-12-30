import { Routes } from '@angular/router';
import { PageComponent } from './shared/page.component';
import { ARTIST_ROUTES } from './features/artist/artist.routes';
import { ADMIN_ROUTES } from './features/admin/admin.routes';
import { PUBLIC_ROUTES } from './features/public/public.routes';

export const APP_ROUTES: Routes = [
  ...PUBLIC_ROUTES,
  {
    path: 'artist',
    children: ARTIST_ROUTES,
  },
  {
    path: 'admin',
    children: ADMIN_ROUTES,
  },
  {
    path: '**',
    component: PageComponent,
    data: {
      title: 'Página no encontrada',
      description: 'La página solicitada no existe.',
    },
    title: 'Página no encontrada',
  },
];
