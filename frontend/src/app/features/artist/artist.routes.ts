import { Routes } from '@angular/router';
import { ReservedAreaComponent } from '../../shared/reserved-area.component';

export const ARTIST_ROUTES: Routes = [
  {
    path: '**',
    component: ReservedAreaComponent,
    data: { area: 'de artista' },
    title: 'Área de artista — ICP Music Platform',
  },
];
