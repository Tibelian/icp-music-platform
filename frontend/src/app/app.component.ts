import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'music-root',
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  template: `
    <header class="navbar border-b border-base-300 bg-base-100 px-4 lg:px-12">
      <a class="btn btn-ghost text-lg font-bold tracking-wide" routerLink="/">ICP Music</a>
      <nav class="ml-auto flex gap-2" aria-label="Navegación principal">
        <a class="btn btn-ghost btn-sm" routerLink="/explore">Explorar</a>
        <a class="btn btn-ghost btn-sm" routerLink="/artist/dashboard">Artistas</a>
        <a class="btn btn-ghost btn-sm" routerLink="/admin/dashboard">Administración</a>
      </nav>
    </header>
    <main class="min-h-[calc(100vh-4rem)] bg-base-100">
      <router-outlet />
    </main>
  `,
})
export class AppComponent {}
