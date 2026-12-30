import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { computed, DestroyRef, effect, Inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { CatalogService } from '../public/catalog.service';
import { DemoCatalog } from '../public/catalog.models';
import { PLAYER_AUDIO, PlayerAudioEvent, PlayerAudioPort } from './player-audio.adapter';
import {
  PlayerState,
  PlayerTrack,
  RepeatMode,
  createCatalogTracks,
  parseEmbeddedTracks,
  restorePlayerSnapshot,
  shuffleAfterCurrent,
} from './player.models';
import { PlayerPersistenceService } from './player-persistence.service';
import { PlayerSourceResolver } from './player-source.resolver';

const INITIAL_STATE: PlayerState = {
  queue: [],
  currentIndex: -1,
  status: 'idle',
  currentTimeSeconds: 0,
  durationSeconds: null,
  volume: 0.8,
  muted: false,
  shuffle: false,
  repeat: 'off',
  errorMessage: null,
};

@Injectable({ providedIn: 'root' })
export class PlayerService {
  readonly state = signal<PlayerState>(INITIAL_STATE);
  readonly currentTrack = computed(() => {
    const state = this.state();
    return state.queue[state.currentIndex] ?? null;
  });
  readonly hasTrack = computed(() => this.currentTrack() !== null);

  private catalogTracks: PlayerTrack[] = [];
  private readonly tracksById = new Map<string, PlayerTrack>();
  private catalogInitialized = false;
  private restorePosition: number | null = null;
  private lastSavedPosition = -10;
  private readonly isBrowser: boolean;

  constructor(
    @Inject(PLAYER_AUDIO) private readonly audio: PlayerAudioPort,
    private readonly catalog: CatalogService,
    private readonly persistence: PlayerPersistenceService,
    private readonly sourceResolver: PlayerSourceResolver,
    @Inject(DOCUMENT) private readonly document: Document,
    @Inject(PLATFORM_ID) platformId: object,
    destroyRef: DestroyRef,
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    destroyRef.onDestroy(this.audio.subscribe((event) => this.handleAudioEvent(event)));
    effect(() => {
      const state = this.catalog.state();
      if (state.status === 'ready') {
        this.setCatalog(state.catalog);
      }
    });
  }

  setCatalog(catalog: DemoCatalog): void {
    const tracks = createCatalogTracks(catalog);
    this.catalogTracks = tracks;
    this.tracksById.clear();
    for (const track of tracks) {
      this.tracksById.set(track.id, track);
    }

    if (this.catalogInitialized) {
      return;
    }
    this.catalogInitialized = true;

    const restored = this.persistence.restore(this.tracksById);
    if (!restored) {
      return;
    }

    const { snapshot, queue } = restored;
    this.restorePosition = snapshot.positionSeconds;
    this.audio.setVolume(snapshot.volume);
    this.audio.setMuted(snapshot.muted);
    this.state.set({
      queue,
      currentIndex: snapshot.currentIndex,
      status: 'paused',
      currentTimeSeconds: snapshot.positionSeconds,
      durationSeconds: queue[snapshot.currentIndex]?.durationSeconds ?? null,
      volume: snapshot.volume,
      muted: snapshot.muted,
      shuffle: snapshot.shuffle,
      repeat: snapshot.repeat,
      errorMessage: null,
    });
    this.loadCurrentSource();
    this.updateMediaSession();
  }

  playNow(trackId: string): void {
    const index = this.catalogTracks.findIndex((track) => track.id === trackId);
    if (index < 0) {
      this.setError('La canción ya no está disponible en el catálogo DEMO.');
      return;
    }
    this.setQueue(this.catalogTracks, index, true);
  }

  addToQueue(trackId: string): void {
    const track = this.tracksById.get(trackId);
    if (!track) {
      this.setError('La canción ya no está disponible en el catálogo DEMO.');
      return;
    }

    const current = this.state();
    if (!this.currentTrack()) {
      this.setQueue([track], 0, false);
      return;
    }
    this.updateState({ queue: [...current.queue, track] });
  }

  setExternalQueue(value: unknown): void {
    const baseUrl = this.document.defaultView?.location.href ?? 'http://localhost/';
    const tracks = parseEmbeddedTracks(value, baseUrl);
    if (tracks.length === 0) {
      throw new Error('La cola embebida debe contener al menos una canción.');
    }
    this.setQueue(tracks, 0, false);
  }

  togglePlayback(): Promise<void> {
    const current = this.state();
    if (current.status === 'playing' || current.status === 'buffering') {
      this.pause();
      return Promise.resolve();
    }
    if (!this.currentTrack()) {
      return Promise.resolve();
    }
    if (current.status === 'ended') {
      this.audio.seekTo(0);
      this.updateState({ currentTimeSeconds: 0 });
    }
    return this.startPlayback();
  }

  pause(): void {
    this.audio.pause();
    const status = this.currentTrack() ? 'paused' : 'idle';
    this.updateState({ status });
  }

  next(): void {
    const current = this.state();
    if (current.queue.length < 1) {
      return;
    }
    if (current.currentIndex < current.queue.length - 1) {
      this.selectIndex(current.currentIndex + 1, current.status === 'playing' || current.status === 'buffering');
      return;
    }
    if (current.repeat === 'all') {
      this.selectIndex(0, current.status === 'playing' || current.status === 'buffering');
      return;
    }
    this.audio.pause();
    const duration = current.durationSeconds;
    this.updateState({
      status: 'ended',
      currentTimeSeconds: duration ?? current.currentTimeSeconds,
    });
  }

  playQueueIndex(index: number): void {
    this.selectIndex(index, true);
  }

  previous(): void {
    const current = this.state();
    if (current.queue.length === 0) {
      return;
    }
    if (current.currentTimeSeconds > 3) {
      this.seek(0);
      return;
    }
    if (current.currentIndex > 0) {
      this.selectIndex(current.currentIndex - 1, current.status === 'playing' || current.status === 'buffering');
      return;
    }
    if (current.repeat === 'all') {
      this.selectIndex(current.queue.length - 1, current.status === 'playing' || current.status === 'buffering');
      return;
    }
    this.seek(0);
  }

  seek(seconds: number): void {
    if (!Number.isFinite(seconds) || !this.audio.canSeek) {
      return;
    }
    const duration = this.audio.duration ?? this.state().durationSeconds;
    const position = Math.max(0, Math.min(seconds, duration ?? seconds));
    this.audio.seekTo(position);
    this.updateState({ currentTimeSeconds: position });
  }

  setVolume(volume: number): void {
    if (!Number.isFinite(volume)) {
      return;
    }
    const normalized = Math.max(0, Math.min(1, volume));
    const muted = normalized === 0;
    this.audio.setVolume(normalized);
    this.audio.setMuted(muted);
    this.updateState({ volume: normalized, muted });
  }

  toggleMute(): void {
    const muted = !this.state().muted;
    this.audio.setMuted(muted);
    this.updateState({ muted });
  }

  toggleShuffle(): void {
    const current = this.state();
    const shuffle = !current.shuffle;
    if (!shuffle || current.queue.length < 2) {
      this.updateState({ shuffle });
      return;
    }
    const queue = shuffleAfterCurrent(current.queue, current.currentIndex);
    this.updateState({ queue, currentIndex: 0, shuffle });
  }

  cycleRepeat(): void {
    const modes: RepeatMode[] = ['off', 'all', 'one'];
    const current = this.state().repeat;
    this.updateState({ repeat: modes[(modes.indexOf(current) + 1) % modes.length] });
  }

  removeFromQueue(index: number): void {
    const current = this.state();
    if (index < 0 || index >= current.queue.length) {
      return;
    }

    const queue = current.queue.filter((_, itemIndex) => itemIndex !== index);
    if (queue.length === 0) {
      this.audio.pause();
      this.audio.clear();
      this.updateState({ ...INITIAL_STATE, volume: current.volume, muted: current.muted, shuffle: current.shuffle, repeat: current.repeat });
      this.persistence.clear();
      return;
    }

    const currentRemoved = index === current.currentIndex;
    const shouldContinue = currentRemoved && (current.status === 'playing' || current.status === 'buffering');
    const currentIndex = index < current.currentIndex
      ? current.currentIndex - 1
      : currentRemoved
        ? Math.min(index, queue.length - 1)
        : current.currentIndex;
    if (currentRemoved) {
      this.audio.pause();
      this.restorePosition = 0;
    }
    this.updateState({
      queue,
      currentIndex,
      ...(currentRemoved
        ? { status: 'paused' as const, currentTimeSeconds: 0, durationSeconds: queue[currentIndex].durationSeconds }
        : {}),
    });
    if (currentRemoved) {
      this.loadCurrentSource();
      if (shouldContinue) {
        void this.startPlayback();
      }
    }
  }

  moveInQueue(fromIndex: number, toIndex: number): void {
    const current = this.state();
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= current.queue.length ||
      toIndex >= current.queue.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    const queue = [...current.queue];
    const [track] = queue.splice(fromIndex, 1);
    queue.splice(toIndex, 0, track);
    let currentIndex = current.currentIndex;
    if (fromIndex === current.currentIndex) {
      currentIndex = toIndex;
    } else if (fromIndex < current.currentIndex && toIndex >= current.currentIndex) {
      currentIndex -= 1;
    } else if (fromIndex > current.currentIndex && toIndex <= current.currentIndex) {
      currentIndex += 1;
    }
    this.updateState({ queue, currentIndex });
  }

  private setQueue(queue: PlayerTrack[], index: number, autoplay: boolean): void {
    if (index < 0 || index >= queue.length) {
      return;
    }
    this.audio.pause();
    this.restorePosition = 0;
    this.updateState({
      queue: [...queue],
      currentIndex: index,
      status: 'ready',
      currentTimeSeconds: 0,
      durationSeconds: queue[index].durationSeconds,
      errorMessage: null,
    });
    this.loadCurrentSource();
    if (autoplay) {
      void this.startPlayback();
    }
  }

  private selectIndex(index: number, autoplay: boolean): void {
    const current = this.state();
    if (index < 0 || index >= current.queue.length) {
      return;
    }
    this.audio.pause();
    this.restorePosition = 0;
    this.updateState({
      currentIndex: index,
      status: 'ready',
      currentTimeSeconds: 0,
      durationSeconds: current.queue[index].durationSeconds,
      errorMessage: null,
    });
    this.loadCurrentSource();
    if (autoplay) {
      void this.startPlayback();
    }
  }

  private loadCurrentSource(): void {
    const track = this.currentTrack();
    if (!track) {
      return;
    }
    this.audio.setSource(this.sourceResolver.resolve(track));
  }

  private async startPlayback(): Promise<void> {
    try {
      await this.audio.play();
      this.updateState({ status: 'playing', errorMessage: null });
      this.updateMediaSession();
    } catch (error) {
      const denied = error instanceof DOMException && error.name === 'NotAllowedError';
      this.updateState({
        status: 'paused',
        errorMessage: denied
          ? 'El navegador requiere que pulses reproducir para iniciar el audio.'
          : 'No se pudo reproducir esta fuente de audio. Comprueba la conexión e inténtalo de nuevo.',
      });
    }
  }

  private handleAudioEvent(event: PlayerAudioEvent): void {
    if (!this.currentTrack()) {
      return;
    }
    if (event === 'loadedmetadata' || event === 'durationchange') {
      const duration = this.audio.duration ?? this.currentTrack()?.durationSeconds ?? null;
      this.updateState({ durationSeconds: duration });
      if (this.restorePosition !== null && this.audio.canSeek) {
        this.audio.seekTo(this.restorePosition);
        this.updateState({ currentTimeSeconds: this.restorePosition });
        this.restorePosition = null;
        this.persist();
      }
      return;
    }
    if (event === 'timeupdate' || event === 'seeked') {
      const currentTimeSeconds = this.audio.currentTime;
      const durationSeconds = this.audio.duration ?? this.state().durationSeconds;
      this.updateState({ currentTimeSeconds, durationSeconds });
      if (Math.abs(currentTimeSeconds - this.lastSavedPosition) >= 10) {
        this.lastSavedPosition = currentTimeSeconds;
        this.persist();
      }
      return;
    }
    if (event === 'waiting') {
      if (this.state().status === 'playing') {
        this.updateState({ status: 'buffering' });
      }
      return;
    }
    if (event === 'playing') {
      this.updateState({ status: 'playing', errorMessage: null });
      return;
    }
    if (event === 'pause') {
      if (this.state().status !== 'ended' && this.state().status !== 'error') {
        this.updateState({ status: 'paused' });
      }
      return;
    }
    if (event === 'ended') {
      const current = this.state();
      if (current.repeat === 'one') {
        this.audio.seekTo(0);
        void this.startPlayback();
      } else if (current.currentIndex < current.queue.length - 1) {
        this.selectIndex(current.currentIndex + 1, true);
      } else if (current.repeat === 'all' && current.queue.length > 0) {
        this.selectIndex(0, true);
      } else {
        this.updateState({
          status: 'ended',
          currentTimeSeconds: current.durationSeconds ?? current.currentTimeSeconds,
        });
      }
      return;
    }
    if (event === 'error') {
      this.setError('No se pudo cargar esta canción. La fuente puede no estar disponible o no ser compatible.');
    }
  }

  private updateState(patch: Partial<PlayerState>): void {
    this.state.update((current) => ({ ...current, ...patch }));
    this.persist();
    this.updateMediaSession();
  }

  private setError(message: string): void {
    this.updateState({ status: 'error', errorMessage: message });
  }

  private persist(): void {
    const current = this.state();
    const snapshot = restorePlayerSnapshot({
      version: 1,
      queueIds: current.queue.map((track) => track.id),
      currentIndex: current.currentIndex,
      positionSeconds: current.currentTimeSeconds,
      volume: current.volume,
      muted: current.muted,
      shuffle: current.shuffle,
      repeat: current.repeat,
      updatedAt: Date.now(),
    }, new Map(current.queue.map((track) => [track.id, track])));
    if (snapshot) {
      this.persistence.save(snapshot.snapshot);
    }
  }

  private updateMediaSession(): void {
    if (!this.isBrowser || !this.document.defaultView) {
      return;
    }
    const mediaSession = this.document.defaultView.navigator.mediaSession;
    if (!mediaSession) {
      return;
    }
    const track = this.currentTrack();
    if (track && typeof MediaMetadata !== 'undefined') {
      mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artistName,
        album: track.albumTitle,
        artwork: track.artworkUrl ? [{ src: track.artworkUrl }] : [],
      });
    } else {
      mediaSession.metadata = null;
    }
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => void this.togglePlayback()],
      ['pause', () => this.pause()],
      ['nexttrack', () => this.next()],
      ['previoustrack', () => this.previous()],
      ['seekto', (details) => {
        if (details.seekTime !== undefined) {
          this.seek(details.seekTime);
        }
      }],
    ];
    for (const [action, handler] of handlers) {
      try {
        mediaSession.setActionHandler(action, handler);
      } catch {
        // Unsupported actions are optional and do not affect audio playback.
      }
    }
    if (this.audio.duration !== null && this.audio.duration > 0) {
      try {
        mediaSession.setPositionState({
          duration: this.audio.duration,
          position: Math.min(this.audio.currentTime, this.audio.duration),
          playbackRate: 1,
        });
      } catch {
        // Some browser implementations reject position updates before metadata settles.
      }
    }
  }
}
