import { Component } from '@angular/core';
import { UiStateComponent } from './ui-state.component';
import { UiState } from './ui-state.models';

@Component({
  selector: 'music-not-found',
  standalone: true,
  imports: [UiStateComponent],
  template: `
    <music-ui-state [state]="state" />
  `,
})
export class NotFoundComponent {
  protected readonly state: UiState = {
    kind: 'not-found',
    title: 'Página no encontrada',
    message:
      'No encontramos una página en esta dirección. Puedes volver a explorar el catálogo o regresar al inicio.',
    badge: '404',
    actions: [
      { kind: 'link', label: 'Explorar música', route: '/explore' },
      { kind: 'link', label: 'Ir al inicio', route: '/', style: 'ghost' },
    ],
  };
}
