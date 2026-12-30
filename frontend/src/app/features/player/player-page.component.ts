import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatPlaybackTime } from './player.models';
import { PlayerService } from './player.service';

@Component({
  selector: 'music-player-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8" aria-labelledby="player-heading">
      <div class="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="badge badge-primary badge-outline mb-2">Reproducción DEMO</span>
          <h1 id="player-heading" class="text-3xl font-bold sm:text-4xl">Ahora suena</h1>
        </div>
        <a class="btn btn-ghost" routerLink="/queue">Ver cola</a>
      </div>

      @if (player.currentTrack(); as track) {
        <div class="grid items-center gap-8 rounded-box border border-base-300 bg-base-200 p-5 sm:grid-cols-[minmax(16rem,0.9fr)_1.1fr] sm:p-8">
          <img
            class="mx-auto aspect-square w-full max-w-md rounded-box object-cover shadow-xl"
            [src]="track.artworkUrl"
            [alt]="'Portada de ' + track.albumTitle"
          />
          <div>
            <p class="text-sm uppercase tracking-widest text-primary">Reproduciendo</p>
            <h2 class="mt-2 text-3xl font-bold">{{ track.title }}</h2>
            <p class="mt-2 text-lg text-base-content/70">{{ track.artistName }}</p>
            <p class="text-sm text-base-content/55">{{ track.albumTitle }}</p>

            <div class="mt-8 flex items-center gap-3">
              <span class="min-w-12 text-right text-sm tabular-nums">{{ time(player.state().currentTimeSeconds) }}</span>
              <input
                class="range range-primary"
                type="range"
                min="0"
                [max]="player.state().durationSeconds ?? 0"
                [value]="player.state().currentTimeSeconds"
                [disabled]="!canSeek()"
                [attr.aria-label]="'Progreso de ' + track.title"
                [attr.aria-valuetext]="time(player.state().currentTimeSeconds) + ' de ' + time(player.state().durationSeconds)"
                (input)="seek($event)"
              />
              <span class="min-w-12 text-sm tabular-nums">{{ time(player.state().durationSeconds) }}</span>
            </div>

            <div class="mt-6 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <button class="btn btn-ghost" type="button" [attr.aria-pressed]="player.state().shuffle" aria-label="Alternar reproducción aleatoria" (click)="player.toggleShuffle()">Aleatorio</button>
              <button class="btn btn-ghost" type="button" aria-label="Canción anterior" (click)="player.previous()">Anterior</button>
              <button class="btn btn-primary btn-circle btn-lg" type="button" [attr.aria-label]="playLabel()" (click)="player.togglePlayback()">
                {{ playGlyph() }}
              </button>
              <button class="btn btn-ghost" type="button" aria-label="Canción siguiente" (click)="player.next()">Siguiente</button>
              <button class="btn btn-ghost" type="button" [attr.aria-label]="'Repetir: ' + player.state().repeat" (click)="player.cycleRepeat()">Repetir: {{ player.state().repeat }}</button>
            </div>

            <div class="mt-5 flex items-center gap-3">
              <button class="btn btn-ghost btn-sm" type="button" [attr.aria-label]="player.state().muted ? 'Activar sonido' : 'Silenciar'" (click)="player.toggleMute()">
                {{ player.state().muted ? 'Activar sonido' : 'Silenciar' }}
              </button>
              <label class="sr-only" for="player-volume">Volumen</label>
              <input
                id="player-volume"
                class="range range-secondary range-sm max-w-48"
                type="range"
                min="0"
                max="1"
                step="0.01"
                [value]="player.state().muted ? 0 : player.state().volume"
                (input)="setVolume($event)"
              />
              <span class="text-xs text-base-content/60">{{ statusLabel() }}</span>
            </div>
            @if (player.state().errorMessage; as error) {
              <p class="alert alert-error mt-5" role="alert">{{ error }}</p>
            }
          </div>
        </div>
      } @else {
        <div class="rounded-box bg-base-200 p-8 text-center">
          <h2 class="text-2xl font-semibold">Aún no hay ninguna canción</h2>
          <p class="mt-2 text-base-content/70">Explora el catálogo DEMO y elige una pista para reproducir.</p>
          <a class="btn btn-primary mt-5" routerLink="/explore">Explorar música</a>
        </div>
      }
    </section>
  `,
})
export class PlayerPageComponent {
  protected readonly player = inject(PlayerService);

  protected time(seconds: number | null): string {
    return formatPlaybackTime(seconds);
  }

  protected canSeek(): boolean {
    return this.player.state().durationSeconds !== null;
  }

  protected seek(event: Event): void {
    this.player.seek(Number((event.target as HTMLInputElement).value));
  }

  protected setVolume(event: Event): void {
    this.player.setVolume(Number((event.target as HTMLInputElement).value));
  }

  protected playLabel(): string {
    return this.player.state().status === 'playing' || this.player.state().status === 'buffering'
      ? 'Pausar'
      : 'Reproducir';
  }

  protected playGlyph(): string {
    return this.playLabel() === 'Pausar' ? 'Ⅱ' : '▶';
  }

  protected statusLabel(): string {
    const status = this.player.state().status;
    return status === 'buffering' ? 'Cargando audio…' : status === 'playing' ? 'En reproducción' : 'En pausa';
  }
}
