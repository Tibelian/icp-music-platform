import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, InjectionToken, PLATFORM_ID, inject } from '@angular/core';

export type PlayerAudioEvent =
  | 'loadedmetadata'
  | 'durationchange'
  | 'timeupdate'
  | 'seeked'
  | 'playing'
  | 'pause'
  | 'waiting'
  | 'ended'
  | 'error';

export interface PlayerAudioPort {
  readonly currentTime: number;
  readonly duration: number | null;
  readonly canSeek: boolean;
  subscribe(listener: (event: PlayerAudioEvent) => void): () => void;
  setSource(source: string): void;
  clear(): void;
  play(): Promise<void>;
  pause(): void;
  seekTo(seconds: number): void;
  setVolume(volume: number): void;
  setMuted(muted: boolean): void;
}

const AUDIO_ELEMENT_KEY = '__icpMusicPlatformAudioElement';

@Injectable({ providedIn: 'root' })
export class BrowserPlayerAudioPort implements PlayerAudioPort {
  private readonly audio: HTMLAudioElement | null;

  constructor(
    @Inject(DOCUMENT) document: Document,
    @Inject(PLATFORM_ID) platformId: object,
  ) {
    if (!isPlatformBrowser(platformId) || !document.defaultView) {
      this.audio = null;
      return;
    }

    const view = document.defaultView as Window & {
      __icpMusicPlatformAudioElement?: HTMLAudioElement;
    };
    this.audio = view[AUDIO_ELEMENT_KEY] ?? document.createElement('audio');
    if (!view[AUDIO_ELEMENT_KEY]) {
      this.audio.preload = 'metadata';
      this.audio.setAttribute('aria-hidden', 'true');
      this.audio.style.display = 'none';
      document.body.append(this.audio);
      view[AUDIO_ELEMENT_KEY] = this.audio;
    }
  }

  get currentTime(): number {
    return this.audio?.currentTime ?? 0;
  }

  get duration(): number | null {
    const duration = this.audio?.duration;
    return duration !== undefined && Number.isFinite(duration) && duration > 0
      ? duration
      : null;
  }

  get canSeek(): boolean {
    return (this.audio?.seekable.length ?? 0) > 0;
  }

  subscribe(listener: (event: PlayerAudioEvent) => void): () => void {
    if (!this.audio) {
      return () => undefined;
    }

    const events: PlayerAudioEvent[] = [
      'loadedmetadata',
      'durationchange',
      'timeupdate',
      'seeked',
      'playing',
      'pause',
      'waiting',
      'ended',
      'error',
    ];
    const handlers = events.map((event) => {
      const handler = () => listener(event);
      this.audio?.addEventListener(event, handler);
      return { event, handler };
    });

    return () => {
      for (const { event, handler } of handlers) {
        this.audio?.removeEventListener(event, handler);
      }
    };
  }

  setSource(source: string): void {
    if (!this.audio) {
      return;
    }
    this.audio.src = source;
    this.audio.load();
  }

  clear(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
  }

  play(): Promise<void> {
    return this.audio?.play() ?? Promise.resolve();
  }

  pause(): void {
    this.audio?.pause();
  }

  seekTo(seconds: number): void {
    if (this.audio && this.canSeek) {
      this.audio.currentTime = seconds;
    }
  }

  setVolume(volume: number): void {
    if (this.audio) {
      this.audio.volume = volume;
    }
  }

  setMuted(muted: boolean): void {
    if (this.audio) {
      this.audio.muted = muted;
    }
  }
}

export const PLAYER_AUDIO = new InjectionToken<PlayerAudioPort>('PLAYER_AUDIO', {
  providedIn: 'root',
  factory: () => inject(BrowserPlayerAudioPort),
});
