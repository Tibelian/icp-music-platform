import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'music-reserved-area',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section
      class="hero min-h-[calc(100vh-4rem)] px-4 py-16"
      aria-labelledby="reserved-area-title"
    >
      <div class="hero-content w-full max-w-3xl items-start text-left">
        <div>
          <span class="badge badge-warning badge-outline mb-4">Área reservada</span>
          <h1 id="reserved-area-title" class="text-4xl font-bold md:text-6xl">
            Acceso no disponible
          </h1>
          <p class="mt-5 max-w-2xl text-lg text-base-content/70">
            El área {{ area }} está reservada para personas con ese rol. Esta versión no verifica
            roles ni carga contenido de esa área; la autorización real debe validarse en el canister.
          </p>
          <a class="btn btn-primary mt-8" routerLink="/explore">Volver a explorar</a>
        </div>
      </div>
    </section>
  `,
})
export class ReservedAreaComponent {
  @Input() area = 'de artista';
}
