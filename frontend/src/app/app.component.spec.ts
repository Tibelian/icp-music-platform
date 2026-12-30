import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { AppComponent } from './app.component';
import { APP_ROUTES } from './app.routes';

describe('Listener application shell', () => {
  async function createShell() {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter(APP_ROUTES, withComponentInputBinding())],
    }).compileComponents();

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    return { fixture, router: TestBed.inject(Router) };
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
    expect(
      fixture.nativeElement
        .querySelector('nav[aria-label="Navegación principal"]')
        .classList.contains('md:flex'),
    ).toBe(true);
    expect(fixture.nativeElement.querySelector('details.dropdown').classList.contains('md:hidden'))
      .toBe(true);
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
});
