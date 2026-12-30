import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatPlaybackTime } from './player.models';
import { PlayerService } from './player.service';

@Component({
  selector: 'music-mini-player',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section
      class="fixed inset-x-0 bottom-0 z-30 border-t border-base-300 bg-base-200/95 shadow-2xl backdrop-blur"
      aria-label="Reproductor de música"
    >
      @if (player.currentTrack(); as track) {
        <div class="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:px-6 lg:px-8">
          <div class="flex min-w-0 items-center gap-3">
            <img
              class="h-11 w-11 shrink-0 rounded-lg object-cover"
              [src]="track.artworkUrl"
              [alt]="'Portada de ' + track.albumTitle"
            />
            <div class="min-w-0">
              <a class="block truncate font-semibold hover:underline" [routerLink]="['/songs', track.id]">
                {{ track.title }}
              </a>
              <p class="truncate text-sm text-base-content/65">{{ track.artistName }}</p>
            </div>
          </div>

          <div class="flex items-center justify-end gap-1 sm:justify-center">
            <button class="btn btn-ghost btn-sm" type="button" aria-label="Canción anterior" (click)="player.previous()">
              <span aria-hidden="true">|◀</span>
            </button>
            <button
              class="btn btn-primary btn-circle btn-sm"
              type="button"
              [attr.aria-label]="playLabel()"
              (click)="player.togglePlayback()"
            >
              <span aria-hidden="true">{{ playGlyph() }}</span>
            </button>
            <button class="btn btn-ghost btn-sm" type="button" aria-label="Canción siguiente" (click)="player.next()">
              <span aria-hidden="true">▶|</span>
            </button>
            <a class="btn btn-ghost btn-sm" routerLink="/queue" aria-label="Abrir cola de reproducción">
              Cola
            </a>
            <a class="btn btn-ghost btn-sm hidden sm:inline-flex" routerLink="/player">Ampliar</a>
          </div>

          <div class="col-span-2 hidden items-center gap-2 sm:col-span-1 sm:flex">
            <span class="min-w-10 text-right text-xs tabular-nums">{{ time(player.state().currentTimeSeconds) }}</span>
            <input
              class="range range-primary range-xs"
              type="range"
              min="0"
              [max]="player.state().durationSeconds ?? 0"
              [value]="player.state().currentTimeSeconds"
              [disabled]="!canSeek()"
              [attr.aria-label]="'Progreso de ' + track.title"
              [attr.aria-valuetext]="time(player.state().currentTimeSeconds) + ' de ' + time(player.state().durationSeconds)"
              (input)="seek($event)"
            />
            <span class="min-w-10 text-xs tabular-nums">{{ time(player.state().durationSeconds) }}</span>
          </div>
        </div>
        @if (player.state().errorMessage; as error) {
          <p class="px-4 pb-2 text-center text-sm text-error" role="alert">{{ error }}</p>
        }
      } @else {
        <div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <p class="text-sm text-base-content/70">Elige una canción DEMO para empezar a escuchar.</p>
          <a class="btn btn-primary btn-sm" routerLink="/explore">Explorar música</a>
        </div>
      }
    </section>
  `,
})
export class MiniPlayerComponent {
  protected readonly player = inject(PlayerService);

  protected playLabel(): string {
    return this.player.state().status === 'playing' || this.player.state().status === 'buffering'
      ? 'Pausar'
      : 'Reproducir';
  }

  protected playGlyph(): string {
    return this.playLabel() === 'Pausar' ? 'Ⅱ' : '▶';
  }

  protected time(seconds: number | null): string {
    return formatPlaybackTime(seconds);
  }

  protected canSeek(): boolean {
    return this.player.state().durationSeconds !== null;
  }

  protected seek(event: Event): void {
    this.player.seek(Number((event.target as HTMLInputElement).value));
  }
}
