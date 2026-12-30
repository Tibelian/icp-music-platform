import { DemoAlbum, DemoCatalog, DemoSong } from '../public/catalog.models';

export type RepeatMode = 'off' | 'all' | 'one';
export type PlaybackStatus = 'idle' | 'ready' | 'playing' | 'paused' | 'buffering' | 'ended' | 'error';

export interface PlayerTrack {
  id: string;
  title: string;
  artistName: string;
  albumId: string;
  albumTitle: string;
  durationSeconds: number | null;
  artworkUrl: string | null;
  audioUrl?: string;
}

export interface PlayerState {
  queue: PlayerTrack[];
  currentIndex: number;
  status: PlaybackStatus;
  currentTimeSeconds: number;
  durationSeconds: number | null;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  errorMessage: string | null;
}

export interface PlayerSnapshot {
  version: 1;
  queueIds: string[];
  currentIndex: number;
  positionSeconds: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  updatedAt: number;
}

export interface EmbeddedTrack {
  id: string;
  title: string;
  artist: string;
  src: string;
  album?: string;
  durationSeconds?: number;
  artwork?: string;
}

export function createCatalogTracks(catalog: DemoCatalog): PlayerTrack[] {
  const albums = new Map<string, DemoAlbum>(catalog.albums.map((album) => [album.id, album]));
  const artists = new Map(catalog.artists.map((artist) => [artist.id, artist.name]));

  return catalog.songs.flatMap((song: DemoSong) => {
    const album = albums.get(song.albumId);
    const artistName = artists.get(song.artistId);
    if (!album || !artistName) {
      return [];
    }

    return [{
      id: song.id,
      title: song.title,
      artistName,
      albumId: album.id,
      albumTitle: album.title,
      durationSeconds: song.durationSeconds,
      artworkUrl: `/covers/${album.id}.svg`,
    }];
  });
}

export function parseEmbeddedTracks(value: unknown, baseUrl: string): PlayerTrack[] {
  if (!Array.isArray(value)) {
    throw new Error('La propiedad tracks debe ser una lista de canciones.');
  }

  return value.map((item: unknown) => {
    if (!isRecord(item)) {
      throw new Error('Cada canción embebida debe ser un objeto.');
    }

    const id = item['id'];
    const title = item['title'];
    const artist = item['artist'];
    const src = item['src'];
    const album = item['album'];
    const duration = item['durationSeconds'];
    const artwork = item['artwork'];
    if (
      !isNonEmptyString(id) ||
      !isNonEmptyString(title) ||
      !isNonEmptyString(artist) ||
      !isNonEmptyString(src) ||
      (album !== undefined && !isNonEmptyString(album)) ||
      (duration !== undefined && (!isFiniteNumber(duration) || duration <= 0)) ||
      (artwork !== undefined && !isNonEmptyString(artwork))
    ) {
      throw new Error('Una canción embebida tiene metadatos o fuente inválidos.');
    }

    const audioUrl = safeHttpUrl(src, baseUrl);
    const artworkUrl = artwork ? safeHttpUrl(artwork, baseUrl) : null;
    return {
      id,
      title,
      artistName: artist,
      albumId: id,
      albumTitle: album ?? '',
      durationSeconds: duration ?? null,
      artworkUrl,
      audioUrl,
    };
  });
}

export function restorePlayerSnapshot(
  value: unknown,
  tracksById: ReadonlyMap<string, PlayerTrack>,
  now = Date.now(),
): { snapshot: PlayerSnapshot; queue: PlayerTrack[] } | null {
  if (!isRecord(value) || value['version'] !== 1) {
    return null;
  }

  const rawQueue = value['queueIds'];
  const index = value['currentIndex'];
  const position = value['positionSeconds'];
  const volume = value['volume'];
  const muted = value['muted'];
  const shuffle = value['shuffle'];
  const repeat = value['repeat'];
  const updatedAt = value['updatedAt'];
  if (
    !Array.isArray(rawQueue) ||
    rawQueue.length > 500 ||
    !rawQueue.every(isNonEmptyString) ||
    !isInteger(index) ||
    !isFiniteNumber(position) ||
    position < 0 ||
    !isFiniteNumber(volume) ||
    volume < 0 ||
    volume > 1 ||
    typeof muted !== 'boolean' ||
    typeof shuffle !== 'boolean' ||
    !isRepeatMode(repeat) ||
    !isFiniteNumber(updatedAt) ||
    updatedAt > now ||
    now - updatedAt > 30 * 24 * 60 * 60 * 1000
  ) {
    return null;
  }

  const validEntries = rawQueue
    .map((id, originalIndex) => ({
      track: tracksById.get(id),
      originalIndex,
    }))
    .filter((entry): entry is { track: PlayerTrack; originalIndex: number } => entry.track !== undefined);
  const queue = validEntries.map((entry) => entry.track);
  if (queue.length === 0) {
    return null;
  }

  const restoredIndex = validEntries.findIndex((entry) => entry.originalIndex === index);
  const selectedIndex = restoredIndex >= 0
    ? restoredIndex
    : Math.min(Math.max(index, 0), queue.length - 1);
  const snapshot: PlayerSnapshot = {
    version: 1,
    queueIds: queue.map((track) => track.id),
    currentIndex: selectedIndex,
    positionSeconds: position,
    volume,
    muted,
    shuffle,
    repeat,
    updatedAt,
  };
  return { snapshot, queue };
}

export function shuffleAfterCurrent<T>(
  items: readonly T[],
  currentIndex: number,
  random: () => number = Math.random,
): T[] {
  if (items.length < 2 || currentIndex < 0 || currentIndex >= items.length) {
    return [...items];
  }

  const remaining = items.filter((_, index) => index !== currentIndex);
  for (let index = remaining.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [remaining[index], remaining[swapIndex]] = [remaining[swapIndex], remaining[index]];
  }
  return [items[currentIndex], ...remaining];
}

export function formatPlaybackTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return '--:--';
  }

  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return minutes >= 60
    ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
    : `${minutes}:${String(remainder).padStart(2, '0')}`;
}

function safeHttpUrl(value: string, baseUrl: string): string {
  const url = new URL(value, baseUrl);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Las fuentes embebidas solo pueden usar HTTP o HTTPS.');
  }
  return url.href;
}

function isRepeatMode(value: unknown): value is RepeatMode {
  return value === 'off' || value === 'all' || value === 'one';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
