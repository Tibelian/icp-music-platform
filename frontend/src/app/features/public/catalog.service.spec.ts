import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CatalogService } from './catalog.service';

const VALID_CATALOG = {
  version: 1,
  artists: [
    {
      id: 'fictitious-artist',
      name: 'Artista Ficticio',
      biography: 'Proyecto ficticio de pruebas.',
      genres: ['ambiental'],
    },
  ],
  albums: [
    {
      id: 'fictitious-album',
      title: 'Álbum Ficticio',
      artistId: 'fictitious-artist',
      releaseYear: 2025,
      description: 'Álbum ficticio de pruebas.',
    },
  ],
  songs: [
    {
      id: 'fictitious-song',
      title: 'Canción Ficticia',
      artistId: 'fictitious-artist',
      albumId: 'fictitious-album',
      genre: 'ambiental',
      durationSeconds: 180,
    },
  ],
};

describe('CatalogService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the local JSON and validates linked artist, album, and song data', async () => {
    const service = TestBed.inject(CatalogService);
    const load = service.load();

    expect(service.state()).toEqual({ status: 'loading' });
    http.expectOne('/data/catalog.demo.json').flush(VALID_CATALOG);
    await load;

    const state = service.state();
    expect(state.status).toBe('ready');
    if (state.status === 'ready') {
      expect(state.catalog.songs[0].artistId).toBe(state.catalog.artists[0].id);
      expect(state.catalog.songs[0].albumId).toBe(state.catalog.albums[0].id);
    }
  });

  it('exposes invalid relationships instead of accepting a malformed catalog', async () => {
    const service = TestBed.inject(CatalogService);
    const load = service.load();
    http
      .expectOne('/data/catalog.demo.json')
      .flush({
        ...VALID_CATALOG,
        songs: [{ ...VALID_CATALOG.songs[0], artistId: 'missing-artist' }],
      });
    await load;

    const state = service.state();
    expect(state.status).toBe('error');
    if (state.status === 'error') {
      expect(state.message).toContain('relaciones');
    }
  });

  it('rejects an invalid JSON payload with a visible format error', async () => {
    const service = TestBed.inject(CatalogService);
    const load = service.load();
    http.expectOne('/data/catalog.demo.json').flush('{ invalid');
    await load;

    const state = service.state();
    expect(state.status).toBe('error');
    if (state.status === 'error') {
      expect(state.message).toMatch(/formato esperado|JSON válido/);
    }
  });

  it('shows a clear error when the local JSON request fails', async () => {
    const service = TestBed.inject(CatalogService);
    const load = service.load();
    http.expectOne('/data/catalog.demo.json').error(new ProgressEvent('error'));
    await load;

    const state = service.state();
    expect(state.status).toBe('error');
    if (state.status === 'error') {
      expect(state.message).toContain('No se pudo cargar');
    }
  });
});
