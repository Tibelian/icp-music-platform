import { Component } from '@angular/core';

@Component({
  selector: 'music-demo-data-banner',
  standalone: true,
  template: `
    <aside class="alert alert-info mb-8 items-start" aria-label="Datos de demostración">
      <span class="badge badge-warning">DEMO</span>
      <p>
        Catálogo y audio ficticios para pruebas; no procede de artistas reales ni está conectado a
        canisters.
      </p>
    </aside>
  `,
})
export class DemoDataBannerComponent {}
