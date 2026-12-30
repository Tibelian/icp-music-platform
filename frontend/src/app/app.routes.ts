import { Routes } from '@angular/router';
import { NotFoundComponent } from './shared/not-found.component';
import { ReservedAreaComponent } from './shared/reserved-area.component';
import { ARTIST_ROUTES } from './features/artist/artist.routes';
import { ADMIN_ROUTES } from './features/admin/admin.routes';
import { PUBLIC_ROUTES } from './features/public/public.routes';

export const APP_ROUTES: Routes = [
  ...PUBLIC_ROUTES,
  {
    path: 'artist',
    children: [
      {
        path: '',
        pathMatch: 'full',
        component: ReservedAreaComponent,
        data: { area: 'de artista' },
        title: 'Área de artista — ICP Music Platform',
      },
      ...ARTIST_ROUTES,
    ],
  },
  {
    path: 'admin',
    children: [
      {
        path: '',
        pathMatch: 'full',
        component: ReservedAreaComponent,
        data: { area: 'de administración' },
        title: 'Área de administración — ICP Music Platform',
      },
      ...ADMIN_ROUTES,
    ],
  },
  {
    path: '**',
    component: NotFoundComponent,
    title: 'Página no encontrada — ICP Music Platform',
  },
];
