import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlayerService } from './player.service';

@Component({
  selector: 'music-queue-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8" aria-labelledby="queue-heading">
      <header class="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span class="badge badge-primary badge-outline mb-2">Cola local del reproductor</span>
          <h1 id="queue-heading" class="text-3xl font-bold sm:text-4xl">A continuación</h1>
        </div>
        <a class="btn btn-ghost" routerLink="/explore">Explorar música</a>
      </header>

      @if (player.state().queue.length === 0) {
        <div class="rounded-box bg-base-200 p-8 text-center">
          <h2 class="text-2xl font-semibold">La cola está vacía</h2>
          <p class="mt-2 text-base-content/70">Añade canciones DEMO desde el catálogo para empezar.</p>
          <a class="btn btn-primary mt-5" routerLink="/explore">Explorar música</a>
        </div>
      } @else {
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p class="text-sm text-base-content/65">{{ player.state().queue.length }} canciones en esta cola</p>
          <a class="btn btn-primary btn-sm" routerLink="/player">Abrir reproductor</a>
        </div>
        <ol class="space-y-2">
          @for (track of player.state().queue; track $index) {
            <li
              class="flex items-center gap-3 rounded-box border p-3"
              [class.border-primary]="player.state().currentIndex === $index"
              [class.border-base-300]="player.state().currentIndex !== $index"
              [class.bg-primary/10]="player.state().currentIndex === $index"
            >
              <span class="w-7 text-center text-sm tabular-nums text-base-content/55">{{ $index + 1 }}</span>
              <img class="h-12 w-12 rounded-lg object-cover" [src]="track.artworkUrl" [alt]="'Portada de ' + track.albumTitle" />
              <div class="min-w-0 flex-1">
                <p class="truncate font-semibold">{{ track.title }}</p>
                <p class="truncate text-sm text-base-content/65">{{ track.artistName }} · {{ track.albumTitle }}</p>
              </div>
              @if (player.state().currentIndex === $index) {
                <span class="badge badge-primary">Ahora</span>
              } @else {
                <button class="btn btn-ghost btn-sm" type="button" aria-label="Reproducir ahora" (click)="player.playQueueIndex($index)">Reproducir</button>
              }
              <button class="btn btn-ghost btn-sm" type="button" [disabled]="$index === 0" [attr.aria-label]="'Mover ' + track.title + ' arriba'" (click)="player.moveInQueue($index, $index - 1)">↑</button>
              <button class="btn btn-ghost btn-sm" type="button" [disabled]="$index === player.state().queue.length - 1" [attr.aria-label]="'Mover ' + track.title + ' abajo'" (click)="player.moveInQueue($index, $index + 1)">↓</button>
              <button class="btn btn-ghost btn-sm" type="button" [attr.aria-label]="'Quitar ' + track.title + ' de la cola'" (click)="player.removeFromQueue($index)">Quitar</button>
            </li>
          }
        </ol>
      }
    </section>
  `,
})
export class QueuePageComponent {
  protected readonly player = inject(PlayerService);
}
