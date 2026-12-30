import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { describe, expect, it } from 'vitest';
import { CatalogService } from '../public/catalog.service';
import { DemoCatalog } from '../public/catalog.models';
import { PLAYER_AUDIO, PlayerAudioEvent, PlayerAudioPort } from './player-audio.adapter';
import { PlayerPersistenceService } from './player-persistence.service';
import { PlayerService } from './player.service';

const catalog: DemoCatalog = {
  version: 1,
  artists: [{ id: 'artist', name: 'Demo Artist', biography: 'Fictional', genres: ['ambient'] }],
  albums: [{ id: 'album', title: 'Demo Album', artistId: 'artist', releaseYear: 2026, description: 'Fictional' }],
  songs: [
    { id: 'one', title: 'One', artistId: 'artist', albumId: 'album', genre: 'ambient', durationSeconds: 12 },
    { id: 'two', title: 'Two', artistId: 'artist', albumId: 'album', genre: 'ambient', durationSeconds: 12 },
    { id: 'three', title: 'Three', artistId: 'artist', albumId: 'album', genre: 'ambient', durationSeconds: 12 },
  ],
};

class FakeAudio implements PlayerAudioPort {
  currentTime = 0;
  duration: number | null = 12;
  canSeek = true;
  source = '';
  volume = 1;
  muted = false;
  playCount = 0;
  private listener: ((event: PlayerAudioEvent) => void) | null = null;

  subscribe(listener: (event: PlayerAudioEvent) => void): () => void {
    this.listener = listener;
    return () => {
      this.listener = null;
    };
  }

  setSource(source: string): void {
    this.source = source;
    this.currentTime = 0;
    this.emit('loadedmetadata');
  }

  clear(): void {
    this.source = '';
    this.currentTime = 0;
  }

  async play(): Promise<void> {
    this.playCount += 1;
    this.emit('playing');
  }

  pause(): void {
    this.emit('pause');
  }

  seekTo(seconds: number): void {
    this.currentTime = seconds;
  }

  setVolume(volume: number): void {
    this.volume = volume;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  emit(event: PlayerAudioEvent): void {
    this.listener?.(event);
  }
}

describe('PlayerService', () => {
  let audio: FakeAudio;
  let player: PlayerService;

  function setup(): void {
    audio = new FakeAudio();
    TestBed.configureTestingModule({
      providers: [
        PlayerService,
        { provide: PLAYER_AUDIO, useValue: audio },
        { provide: CatalogService, useValue: { state: signal({ status: 'loading' }) } },
        {
          provide: PlayerPersistenceService,
          useValue: { restore: () => null, save: () => undefined, clear: () => undefined },
        },
      ],
    });
    player = TestBed.inject(PlayerService);
    player.setCatalog(catalog);
  }

  it('applies off repeat by ending at the last queue item', () => {
    setup();
    player.playNow('three');
    audio.emit('ended');

    expect(player.currentTrack()?.id).toBe('three');
    expect(player.state().status).toBe('ended');
  });

  it('wraps to the start for repeat all', () => {
    setup();
    player.playNow('one');
    player.cycleRepeat();
    player.playQueueIndex(2);
    audio.emit('ended');

    expect(player.currentTrack()?.id).toBe('one');
    expect(player.state().status).toBe('playing');
  });

  it('restarts the current track for repeat one', () => {
    setup();
    player.playNow('one');
    player.cycleRepeat();
    player.cycleRepeat();
    const playsBeforeEnd = audio.playCount;
    audio.emit('ended');

    expect(player.currentTrack()?.id).toBe('one');
    expect(audio.currentTime).toBe(0);
    expect(audio.playCount).toBeGreaterThan(playsBeforeEnd);
  });

  it('seeks within the known duration and clamps volume', () => {
    setup();
    player.playNow('one');
    player.seek(999);
    player.setVolume(2);

    expect(audio.currentTime).toBe(12);
    expect(player.state().volume).toBe(1);
    expect(player.state().muted).toBe(false);
  });

  it('reports an unavailable audio source without discarding the queue', () => {
    setup();
    player.playNow('one');
    audio.emit('error');

    expect(player.state().status).toBe('error');
    expect(player.state().errorMessage?.toLowerCase()).toContain('no se pudo cargar');
    expect(player.state().queue.map((track) => track.id)).toEqual(['one', 'two', 'three']);
  });

  it('queues embedded tracks without autoplay and rejects non-HTTP sources', () => {
    setup();
    player.setExternalQueue([{
      id: 'host-track',
      title: 'Host demo',
      artist: 'Fictional',
      src: 'https://example.test/demo.wav',
    }]);

    expect(player.currentTrack()?.id).toBe('host-track');
    expect(audio.playCount).toBe(0);
    expect(() => player.setExternalQueue([{
      id: 'unsafe',
      title: 'Unsafe',
      artist: 'Fictional',
      src: 'javascript:alert(1)',
    }])).toThrow('HTTP o HTTPS');
  });

  it('uses previous to restart after three seconds and otherwise selects the prior track', async () => {
    setup();
    player.playNow('one');
    await Promise.resolve();
    player.next();
    await Promise.resolve();
    expect(player.currentTrack()?.id).toBe('two');

    audio.seekTo(5);
    audio.emit('timeupdate');
    player.previous();
    expect(player.currentTrack()?.id).toBe('two');
    expect(audio.currentTime).toBe(0);

    player.previous();
    expect(player.currentTrack()?.id).toBe('one');
  });

  it('keeps the current song selected when queue items are moved around', () => {
    setup();
    player.playNow('two');
    player.moveInQueue(0, 2);

    expect(player.state().queue.map((track) => track.id)).toEqual(['two', 'three', 'one']);
    expect(player.currentTrack()?.id).toBe('two');
    expect(player.state().currentIndex).toBe(0);
  });
});
