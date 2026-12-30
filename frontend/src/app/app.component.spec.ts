import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { AppComponent } from './app.component';
import { APP_ROUTES } from './app.routes';
import { CatalogService } from './features/public/catalog.service';

const TEST_CATALOG = {
  version: 1,
  artists: [
    {
      id: 'fictitious-artist',
      name: 'Artista Ficticio',
      biography: 'Proyecto ficticio para pruebas.',
      genres: ['ambiental'],
    },
  ],
  albums: [
    {
      id: 'fictitious-album',
      title: 'Álbum Ficticio',
      artistId: 'fictitious-artist',
      releaseYear: 2025,
      description: 'Álbum ficticio para pruebas.',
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

describe('Listener application shell', () => {
  async function createShell() {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter(APP_ROUTES, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    return { fixture, router: TestBed.inject(Router) };
  }

  async function loadTestCatalog(): Promise<void> {
    const load = TestBed.inject(CatalogService).load();
    TestBed.inject(HttpTestingController)
      .expectOne('/data/catalog.demo.json')
      .flush(TEST_CATALOG);
    await load;
  }

  it('offers public and Listener navigation without global Artist or Admin links', async () => {
    const { fixture } = await createShell();
    const paths = Array.from(
      fixture.nativeElement.querySelectorAll(
        'nav[aria-label="Navegación principal"] a',
      ) as NodeListOf<HTMLAnchorElement>,
      (link) => link.getAttribute('href'),
    );

    expect(paths).toEqual(['/', '/explore', '/search', '/library']);
    expect(fixture.nativeElement.querySelector('a[href="/artist/dashboard"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/admin/dashboard"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="#main-content"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('music-mini-player')).not.toBeNull();
    expect(customElements.get('icp-music-player')).toBeDefined();
    expect(
      fixture.nativeElement
        .querySelector('nav[aria-label="Navegación principal"]')
        .classList.contains('md:flex'),
    ).toBe(true);
    expect(fixture.nativeElement.querySelector('details.dropdown').classList.contains('md:hidden'))
      .toBe(true);
  });

  it('keeps the skip link and main landmark keyboard reachable', async () => {
    const { fixture } = await createShell();
    const skipLink = fixture.nativeElement.querySelector(
      'a[href="#main-content"]',
    ) as HTMLAnchorElement;
    const main = fixture.nativeElement.querySelector('main#main-content') as HTMLElement;

    skipLink.focus();

    expect(document.activeElement).toBe(skipLink);
    expect(main.tabIndex).toBe(-1);
    expect(fixture.nativeElement.querySelectorAll('header')).toHaveLength(1);
    expect(fixture.nativeElement.querySelectorAll('nav')).toHaveLength(1);
    expect(fixture.nativeElement.querySelectorAll('main')).toHaveLength(1);
  });

  it('moves focus to the new page heading and announces its label after navigation', async () => {
    const { fixture, router } = await createShell();

    await router.navigateByUrl('/explore');
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toContain('Explorar música');
    expect(
      fixture.nativeElement.querySelector('music-live-announcement [role="status"]')?.textContent,
    ).toContain('Explorar música');
  });

  it.each([
    ['/artist/upload', 'de artista', 'Área de artista — ICP Music Platform'],
    ['/admin/users', 'de administración', 'Área de administración — ICP Music Platform'],
  ])('keeps reserved route %s out of its feature area', async (url, area, title) => {
    const { fixture, router } = await createShell();

    await router.navigateByUrl(url);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('music-reserved-area')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain(area);
    expect(fixture.nativeElement.querySelector('music-page')).toBeNull();
    expect(document.title).toBe(title);
  });

  it('renders a dedicated not-found page and updates the document title', async () => {
    const { fixture, router } = await createShell();

    await router.navigateByUrl('/not-a-real-page');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('music-not-found')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Página no encontrada',
    );
    expect(fixture.nativeElement.querySelector('.badge')?.textContent).toContain('404');
    expect(fixture.nativeElement.querySelector('a[href="/explore"]')).not.toBeNull();
    expect(document.title).toBe('Página no encontrada — ICP Music Platform');
  });

  it('applies the configured page title on direct public navigation', async () => {
    const { fixture, router } = await createShell();

    await router.navigateByUrl('/explore');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Explorar música');
    expect(document.title).toBe('Explorar — ICP Music Platform');
  });

  it.each([
    ['/player', 'Ahora suena', 'Reproductor — ICP Music Platform'],
    ['/queue', 'A continuación', 'Cola de reproducción — ICP Music Platform'],
    ['/embed-demo', 'Demo de reproductor embebible', 'Demo embebible — ICP Music Platform'],
  ])('opens the persistent player surface at %s', async (url, heading, title) => {
    const { fixture, router } = await createShell();

    await router.navigateByUrl(url);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(heading);
    expect(document.title).toBe(title);
    expect(fixture.nativeElement.querySelector('music-mini-player')).not.toBeNull();
  });

  it.each([
    ['/artists/fictitious-artist', 'Artista Ficticio', '/albums/fictitious-album'],
    ['/albums/fictitious-album', 'Álbum Ficticio', '/songs/fictitious-song'],
    ['/songs/fictitious-song', 'Canción Ficticia', '/albums/fictitious-album'],
  ])('resolves the DEMO entity and its related link at %s', async (url, name, relatedPath) => {
    const { fixture, router } = await createShell();
    await loadTestCatalog();

    await router.navigateByUrl(url);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(name);
    expect(fixture.nativeElement.querySelector(`a[href="${relatedPath}"]`)).not.toBeNull();
    expect(fixture.nativeElement.querySelector('music-demo-data-banner')).not.toBeNull();
  });

  it('shows an entity-specific not-found state for an unknown catalog ID', async () => {
    const { fixture, router } = await createShell();
    await loadTestCatalog();

    await router.navigateByUrl('/songs/missing-song');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('esta canción');
    expect(fixture.nativeElement.querySelector('a[href="/explore"]')).not.toBeNull();
  });
});
