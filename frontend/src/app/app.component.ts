import { Component, inject, Injector } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MiniPlayerComponent } from './features/player/mini-player.component';
import { registerMusicPlayerElement } from './features/player/player-embed.element';
import { PlayerService } from './features/player/player.service';
import { LiveAnnouncementComponent } from './shared/live-announcement.component';
import { RouteAccessibilityService } from './shared/route-accessibility.service';

@Component({
  selector: 'music-root',
  standalone: true,
  imports: [LiveAnnouncementComponent, MiniPlayerComponent, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <music-live-announcement [message]="routeAccessibility.announcement()" />
    <a
      class="link link-primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-box focus:bg-base-100 focus:p-3"
      href="#main-content"
    >
      Saltar al contenido
    </a>
    <header class="sticky top-0 z-20 border-b border-base-300 bg-base-100">
      <div class="navbar mx-auto min-h-16 max-w-7xl px-3 sm:px-6 lg:px-8">
        <div class="navbar-start">
          <a
            class="btn btn-ghost px-2 text-lg font-bold tracking-wide"
            routerLink="/"
            aria-label="ICP Music, inicio"
          >
            ICP Music
          </a>
        </div>

        <nav class="navbar-center hidden md:flex" aria-label="Navegación principal">
          <ul class="menu menu-horizontal gap-1 px-0">
            @for (item of navigationItems; track item.path) {
              <li>
                <a
                  [routerLink]="item.path"
                  routerLinkActive="active"
                  [routerLinkActiveOptions]="{ exact: item.exact }"
                  ariaCurrentWhenActive="page"
                >
                  {{ item.label }}
                </a>
              </li>
            }
          </ul>
        </nav>

        <div class="navbar-end gap-2">
          <a class="btn btn-primary btn-sm" routerLink="/login">Iniciar sesión</a>
          <details class="dropdown dropdown-end md:hidden">
            <summary
              class="btn btn-ghost btn-square"
              aria-label="Abrir navegación principal"
            >
              <svg
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                class="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </summary>
            <ul
              class="menu dropdown-content z-20 mt-3 w-52 rounded-box bg-base-200 p-2 shadow-lg"
              aria-label="Navegación móvil"
            >
              @for (item of navigationItems; track item.path) {
                <li>
                  <a
                    [routerLink]="item.path"
                    routerLinkActive="active"
                    [routerLinkActiveOptions]="{ exact: item.exact }"
                    ariaCurrentWhenActive="page"
                  >
                    {{ item.label }}
                  </a>
                </li>
              }
            </ul>
          </details>
        </div>
      </div>
    </header>
    <main id="main-content" class="min-h-[calc(100vh-4rem)] bg-base-100 pb-28 sm:pb-24" tabindex="-1">
      <router-outlet />
    </main>
    <music-mini-player />
  `,
})
export class AppComponent {
  private readonly injector = inject(Injector);
  private readonly player = inject(PlayerService);
  protected readonly routeAccessibility = inject(RouteAccessibilityService);

  constructor() {
    registerMusicPlayerElement(this.player, this.injector);
  }

  protected readonly navigationItems = [
    { label: 'Inicio', path: '/', exact: true },
    { label: 'Explorar', path: '/explore', exact: false },
    { label: 'Buscar', path: '/search', exact: false },
    { label: 'Biblioteca', path: '/library', exact: false },
  ];
}
