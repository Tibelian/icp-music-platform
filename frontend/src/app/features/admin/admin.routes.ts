import { Routes } from '@angular/router';
import { ReservedAreaComponent } from '../../shared/reserved-area.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '**',
    component: ReservedAreaComponent,
    data: { area: 'de administración' },
    title: 'Área de administración — ICP Music Platform',
  },
];
