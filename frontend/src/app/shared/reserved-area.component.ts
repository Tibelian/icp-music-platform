import { Component, computed, input } from '@angular/core';
import { UiStateComponent } from './ui-state.component';
import { UiState } from './ui-state.models';

@Component({
  selector: 'music-reserved-area',
  standalone: true,
  imports: [UiStateComponent],
  template: `
    <music-ui-state [state]="state()" />
  `,
})
export class ReservedAreaComponent {
  readonly area = input('de artista');

  protected readonly state = computed<UiState>(() => ({
    kind: 'denied',
    title: 'Acceso no disponible',
    message: `El área ${this.area()} está reservada para personas con ese rol. Esta versión no verifica roles ni carga contenido de esa área; la autorización real debe validarse en el canister.`,
    actions: [{ kind: 'link', label: 'Volver a explorar', route: '/explore' }],
  }));
}
