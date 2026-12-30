import { Component } from '@angular/core';

@Component({
  selector: 'music-demo-data-banner',
  standalone: true,
  template: `
    <aside class="alert alert-info mb-8 items-start" aria-label="Datos de demostración">
      <span class="badge badge-warning">DEMO</span>
      <p>
        Catálogo ficticio y provisional; no procede de artistas reales, no incluye audio y no está
        conectado a canisters.
      </p>
    </aside>
  `,
})
export class DemoDataBannerComponent {}
