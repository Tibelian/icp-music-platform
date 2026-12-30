import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'music-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="hero min-h-[calc(100vh-4rem)] px-4 py-16" aria-labelledby="not-found-title">
      <div class="hero-content w-full max-w-3xl items-start text-left">
        <div>
          <span class="badge badge-primary badge-outline mb-4">404</span>
          <h1 id="not-found-title" class="text-4xl font-bold md:text-6xl">
            Página no encontrada
          </h1>
          <p class="mt-5 max-w-2xl text-lg text-base-content/70">
            No encontramos una página en esta dirección. Puedes volver a explorar el catálogo o
            regresar al inicio.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <a class="btn btn-primary" routerLink="/explore">Explorar música</a>
            <a class="btn btn-ghost" routerLink="/">Ir al inicio</a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundComponent {}
