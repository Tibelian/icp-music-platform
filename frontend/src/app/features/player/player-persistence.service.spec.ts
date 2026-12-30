import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { describe, expect, it } from 'vitest';
import { PlayerPersistenceService } from './player-persistence.service';
import { PlayerTrack } from './player.models';

const track: PlayerTrack = {
  id: 'known-track',
  title: 'Demo',
  artistName: 'Demo artist',
  albumId: 'demo-album',
  albumTitle: 'Demo album',
  durationSeconds: 12,
  artworkUrl: null,
};

describe('PlayerPersistenceService', () => {
  it('discards corrupt JSON instead of restoring it', () => {
    window.localStorage.setItem('icp-music.player.v1', '{corrupt');
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
    });

    const service = TestBed.inject(PlayerPersistenceService);
    const restored = service.restore(new Map([[track.id, track]]));

    expect(restored).toBeNull();
    expect(window.localStorage.getItem('icp-music.player.v1')).toBeNull();
  });

  it('discards a valid snapshot whose track ID no longer exists', () => {
    window.localStorage.setItem('icp-music.player.v1', JSON.stringify({
      version: 1,
      queueIds: ['removed-track'],
      currentIndex: 0,
      positionSeconds: 3,
      volume: 0.5,
      muted: false,
      shuffle: false,
      repeat: 'off',
      updatedAt: Date.now(),
    }));
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
    });

    const service = TestBed.inject(PlayerPersistenceService);

    expect(service.restore(new Map([[track.id, track]]))).toBeNull();
    expect(window.localStorage.getItem('icp-music.player.v1')).toBeNull();
  });
});
