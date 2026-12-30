export interface DemoArtist {
  id: string;
  name: string;
  biography: string;
  genres: string[];
}

export interface DemoAlbum {
  id: string;
  title: string;
  artistId: string;
  releaseYear: number;
  description: string;
}

export interface DemoSong {
  id: string;
  title: string;
  artistId: string;
  albumId: string;
  genre: string;
  durationSeconds: number;
}

export interface DemoCatalog {
  version: 1;
  artists: DemoArtist[];
  albums: DemoAlbum[];
  songs: DemoSong[];
}

export type CatalogEntityType = 'artist' | 'album' | 'song';

export class CatalogDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CatalogDataError';
  }
}

export function parseDemoCatalog(value: unknown): DemoCatalog {
  if (!isRecord(value) || value['version'] !== 1) {
    throw invalidCatalog();
  }

  const artists = readArray(value['artists'], readArtist);
  const albums = readArray(value['albums'], readAlbum);
  const songs = readArray(value['songs'], readSong);

  assertUniqueIds(artists, 'artistas');
  assertUniqueIds(albums, 'álbumes');
  assertUniqueIds(songs, 'canciones');

  const artistIds = new Set(artists.map((artist) => artist.id));
  const albumsById = new Map(albums.map((album) => [album.id, album]));

  for (const album of albums) {
    if (!artistIds.has(album.artistId)) {
      throw new CatalogDataError('El catálogo DEMO contiene un álbum sin artista asociado.');
    }
  }

  for (const song of songs) {
    const album = albumsById.get(song.albumId);
    if (!artistIds.has(song.artistId) || !album || album.artistId !== song.artistId) {
      throw new CatalogDataError(
        'El catálogo DEMO contiene una canción con relaciones de artista o álbum inválidas.',
      );
    }
  }

  return { version: 1, artists, albums, songs };
}

function readArray<T>(value: unknown, readItem: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) {
    throw invalidCatalog();
  }

  return value.map(readItem);
}

function readArtist(value: unknown): DemoArtist {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value['id']) ||
    !isNonEmptyString(value['name']) ||
    !isNonEmptyString(value['biography']) ||
    !Array.isArray(value['genres']) ||
    !value['genres'].every(isNonEmptyString)
  ) {
    throw invalidCatalog();
  }

  return {
    id: value['id'],
    name: value['name'],
    biography: value['biography'],
    genres: value['genres'],
  };
}

function readAlbum(value: unknown): DemoAlbum {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value['id']) ||
    !isNonEmptyString(value['title']) ||
    !isNonEmptyString(value['artistId']) ||
    !isInteger(value['releaseYear']) ||
    !isNonEmptyString(value['description'])
  ) {
    throw invalidCatalog();
  }

  return {
    id: value['id'],
    title: value['title'],
    artistId: value['artistId'],
    releaseYear: value['releaseYear'],
    description: value['description'],
  };
}

function readSong(value: unknown): DemoSong {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value['id']) ||
    !isNonEmptyString(value['title']) ||
    !isNonEmptyString(value['artistId']) ||
    !isNonEmptyString(value['albumId']) ||
    !isNonEmptyString(value['genre']) ||
    !isInteger(value['durationSeconds']) ||
    value['durationSeconds'] <= 0
  ) {
    throw invalidCatalog();
  }

  return {
    id: value['id'],
    title: value['title'],
    artistId: value['artistId'],
    albumId: value['albumId'],
    genre: value['genre'],
    durationSeconds: value['durationSeconds'],
  };
}

function assertUniqueIds<T extends { id: string }>(items: T[], label: string): void {
  const ids = new Set(items.map((item) => item.id));
  if (ids.size !== items.length) {
    throw new CatalogDataError(`El catálogo DEMO contiene IDs duplicados en ${label}.`);
  }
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

function invalidCatalog(): CatalogDataError {
  return new CatalogDataError(
    'El archivo local del catálogo DEMO no tiene el formato esperado.',
  );
}
