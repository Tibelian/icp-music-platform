import { EffectRef, Injector, effect } from '@angular/core';
import { EmbeddedTrack } from './player.models';
import { PlayerService } from './player.service';

const ELEMENT_NAME = 'icp-music-player';

export function registerMusicPlayerElement(
  player: PlayerService,
  injector: Injector,
  registry: CustomElementRegistry | undefined = globalThis.customElements,
): void {
  if (!registry || registry.get(ELEMENT_NAME)) {
    return;
  }

  class MusicPlayerElement extends HTMLElement {
    private readonly root: ShadowRoot;
    private stateEffect: EffectRef | null = null;
    private isConnectedToDocument = false;

    constructor() {
      super();
      this.root = this.attachShadow({ mode: 'open' });
      this.root.innerHTML = `
        <style>
          :host {
            display: block;
            color: var(--icp-player-color, #f4f2f8);
            font: 500 14px/1.4 system-ui, sans-serif;
          }
          .player { display: grid; gap: 12px; padding: 14px; border: 1px solid var(--icp-player-border, #46424f); border-radius: 14px; background: var(--icp-player-surface, #211e29); }
          .track { display: flex; align-items: center; gap: 12px; min-width: 0; }
          .art { width: 48px; height: 48px; flex: none; border-radius: 8px; object-fit: cover; background: linear-gradient(135deg, #b493ff, #36c2ba); }
          .meta { min-width: 0; flex: 1; }
          .title, .artist { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
          .title { font-weight: 700; }
          .artist, .status { color: var(--icp-player-muted, #b9b4c3); font-size: 12px; }
          .controls, .timeline { display: flex; align-items: center; justify-content: center; gap: 8px; }
          button { min-width: 42px; min-height: 42px; border: 0; border-radius: 999px; color: inherit; background: transparent; cursor: pointer; font: inherit; }
          button:hover, button:focus-visible { outline: 2px solid var(--icp-player-accent, #b493ff); outline-offset: 2px; }
          button.primary { padding: 0 16px; color: #17131f; background: var(--icp-player-accent, #b493ff); font-weight: 700; }
          input { min-width: 40px; flex: 1; accent-color: var(--icp-player-accent, #b493ff); }
          .time { min-width: 40px; color: var(--icp-player-muted, #b9b4c3); font-size: 11px; text-align: center; font-variant-numeric: tabular-nums; }
          .error { color: #ff9eae; }
          :host([theme="light"]) { --icp-player-color: #211e29; --icp-player-muted: #625d6d; --icp-player-surface: #f4f2f8; --icp-player-border: #d4d0dc; }
          @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; } }
        </style>
        <section class="player" aria-label="Reproductor de música ICP">
          <div class="track">
            <img class="art" alt="" />
            <div class="meta">
              <div class="title">Elige una canción</div>
              <div class="artist">ICP Music</div>
            </div>
            <span class="status" aria-live="polite"></span>
          </div>
          <div class="timeline">
            <span class="time current">0:00</span>
            <input class="progress" type="range" min="0" max="0" value="0" aria-label="Progreso de reproducción" disabled />
            <span class="time duration">--:--</span>
          </div>
          <div class="controls">
            <button type="button" data-action="previous" aria-label="Canción anterior">|◀</button>
            <button class="primary" type="button" data-action="play" aria-label="Reproducir">Reproducir</button>
            <button type="button" data-action="next" aria-label="Canción siguiente">▶|</button>
          </div>
          <div class="error" role="alert" hidden></div>
        </section>
      `;

      this.root.querySelector('[data-action="play"]')?.addEventListener('click', () => {
        void player.togglePlayback();
      });
      this.root.querySelector('[data-action="next"]')?.addEventListener('click', () => player.next());
      this.root.querySelector('[data-action="previous"]')?.addEventListener('click', () => player.previous());
      this.root.querySelector('.progress')?.addEventListener('input', (event) => {
        const input = event.target;
        if (input instanceof HTMLInputElement) {
          player.seek(Number(input.value));
        }
      });
    }

    set tracks(value: readonly EmbeddedTrack[]) {
      try {
        player.setExternalQueue(value);
      } catch (error) {
        this.dispatch('icp-player-error', { message: errorMessage(error) });
      }
    }

    get tracks(): readonly EmbeddedTrack[] {
      return player.state().queue.map((track) => ({
        id: track.id,
        title: track.title,
        artist: track.artistName,
        src: track.audioUrl ?? '',
        album: track.albumTitle,
        durationSeconds: track.durationSeconds ?? undefined,
        artwork: track.artworkUrl ?? undefined,
      }));
    }

    connectedCallback(): void {
      this.isConnectedToDocument = true;
      this.stateEffect = effect(() => this.render(), { injector });
    }

    disconnectedCallback(): void {
      this.isConnectedToDocument = false;
      this.stateEffect?.destroy();
      this.stateEffect = null;
    }

    play(): Promise<void> {
      return player.togglePlayback();
    }

    pause(): void {
      player.pause();
    }

    next(): void {
      player.next();
    }

    private render(): void {
      if (!this.isConnectedToDocument) {
        return;
      }
      const state = player.state();
      const track = player.currentTrack();
      const title = this.root.querySelector('.title');
      const artist = this.root.querySelector('.artist');
      const image = this.root.querySelector('.art');
      const status = this.root.querySelector('.status');
      const playButton = this.root.querySelector<HTMLButtonElement>('[data-action="play"]');
      const progress = this.root.querySelector<HTMLInputElement>('.progress');
      const error = this.root.querySelector<HTMLElement>('.error');
      const currentTime = this.root.querySelector('.current');
      const duration = this.root.querySelector('.duration');
      if (!title || !artist || !image || !status || !playButton || !progress || !error || !currentTime || !duration) {
        return;
      }

      title.textContent = track?.title ?? 'Elige una canción';
      artist.textContent = track ? [track.artistName, track.albumTitle].filter(Boolean).join(' · ') : 'ICP Music';
      image.setAttribute('alt', track?.albumTitle ? `Portada de ${track.albumTitle}` : '');
      if (track?.artworkUrl) {
        image.setAttribute('src', track.artworkUrl);
      } else {
        image.removeAttribute('src');
      }
      playButton.textContent = state.status === 'playing' || state.status === 'buffering'
        ? 'Pausar'
        : 'Reproducir';
      playButton.setAttribute('aria-label', playButton.textContent);
      status.textContent = state.status === 'buffering' ? 'Cargando…' : state.status === 'playing' ? 'En reproducción' : '';
      progress.max = String(state.durationSeconds ?? 0);
      progress.value = String(state.currentTimeSeconds);
      progress.disabled = !track || state.durationSeconds === null;
      progress.setAttribute('aria-valuetext', `${timeLabel(state.currentTimeSeconds)} de ${timeLabel(state.durationSeconds)}`);
      currentTime.textContent = timeLabel(state.currentTimeSeconds);
      duration.textContent = timeLabel(state.durationSeconds);
      error.hidden = !state.errorMessage;
      error.textContent = state.errorMessage ?? '';
      this.dispatch('icp-player-state-change', {
        status: state.status,
        trackId: track?.id ?? null,
        currentTimeSeconds: state.currentTimeSeconds,
      });
    }

    private dispatch(name: string, detail: Record<string, unknown>): void {
      this.dispatchEvent(new CustomEvent(name, {
        bubbles: true,
        composed: true,
        detail,
      }));
    }
  }

  registry.define(ELEMENT_NAME, MusicPlayerElement);
}

function timeLabel(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return '--:--';
  }
  const wholeSeconds = Math.floor(seconds);
  return `${Math.floor(wholeSeconds / 60)}:${String(wholeSeconds % 60).padStart(2, '0')}`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'La configuración del reproductor no es válida.';
}
