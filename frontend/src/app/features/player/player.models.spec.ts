import { describe, expect, it } from 'vitest';
import {
  PlayerTrack,
  formatPlaybackTime,
  restorePlayerSnapshot,
  shuffleAfterCurrent,
} from './player.models';

const tracks: PlayerTrack[] = [
  {
    id: 'one',
    title: 'One',
    artistName: 'Demo',
    albumId: 'album',
    albumTitle: 'Album',
    durationSeconds: 12,
    artworkUrl: null,
  },
  {
    id: 'two',
    title: 'Two',
    artistName: 'Demo',
    albumId: 'album',
    albumTitle: 'Album',
    durationSeconds: 12,
    artworkUrl: null,
  },
];

describe('player models', () => {
  it('shuffles the pending tracks without moving the current track or dropping entries', () => {
    const shuffled = shuffleAfterCurrent(['a', 'b', 'c', 'd'], 2, () => 0);

    expect(shuffled[0]).toBe('c');
    expect([...shuffled].sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('restores only known track IDs and clamps the selected index', () => {
    const restored = restorePlayerSnapshot({
      version: 1,
      queueIds: ['one', 'removed', 'two'],
      currentIndex: 9,
      positionSeconds: 4.5,
      volume: 0.6,
      muted: false,
      shuffle: true,
      repeat: 'all',
      updatedAt: 1000,
    }, new Map(tracks.map((track) => [track.id, track])), 1000);

    expect(restored?.queue.map((track) => track.id)).toEqual(['one', 'two']);
    expect(restored?.snapshot.currentIndex).toBe(1);
    expect(restored?.snapshot.positionSeconds).toBe(4.5);
  });

  it('keeps the selected known track when earlier saved IDs have been removed', () => {
    const restored = restorePlayerSnapshot({
      version: 1,
      queueIds: ['one', 'removed', 'two'],
      currentIndex: 2,
      positionSeconds: 4,
      volume: 0.6,
      muted: false,
      shuffle: false,
      repeat: 'off',
      updatedAt: 1000,
    }, new Map(tracks.map((track) => [track.id, track])), 1000);

    expect(restored?.snapshot.currentIndex).toBe(1);
    expect(restored && restored.queue[restored.snapshot.currentIndex].id).toBe('two');
  });

  it.each([
    null,
    { version: 2 },
    { version: 1, queueIds: ['missing'], currentIndex: 0, positionSeconds: 0, volume: 0.5, muted: false, shuffle: false, repeat: 'off', updatedAt: 1000 },
    { version: 1, queueIds: ['one'], currentIndex: 0, positionSeconds: 0, volume: 2, muted: false, shuffle: false, repeat: 'off', updatedAt: 1000 },
  ])('rejects an invalid or obsolete saved state: %o', (snapshot) => {
    expect(restorePlayerSnapshot(snapshot, new Map(tracks.map((track) => [track.id, track])), 1000)).toBeNull();
  });

  it('formats short and long playback times safely', () => {
    expect(formatPlaybackTime(65.9)).toBe('1:05');
    expect(formatPlaybackTime(3661)).toBe('1:01:01');
    expect(formatPlaybackTime(null)).toBe('--:--');
  });
});
