import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { LiveAnnouncementComponent } from './live-announcement.component';
import { UiStateComponent } from './ui-state.component';
import { UiState } from './ui-state.models';

describe('UiStateComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LiveAnnouncementComponent, UiStateComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  function render(state: UiState) {
    const fixture = TestBed.createComponent(UiStateComponent);
    fixture.componentRef.setInput('state', state);
    fixture.detectChanges();
    return fixture;
  }

  it('announces loading as a polite, busy status', () => {
    const fixture = render({ kind: 'loading', message: 'Cargando canciones…' });
    const status = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement;

    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.textContent).toContain('Cargando canciones…');
  });

  it('distinguishes an empty result from an alerting error', () => {
    const emptyFixture = render({
      kind: 'empty',
      title: 'Sin resultados',
      message: 'Prueba otra búsqueda.',
    });
    expect(emptyFixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Sin resultados',
    );

    const errorFixture = render({
      kind: 'error',
      title: 'No se pudo cargar',
      message: 'Inténtalo de nuevo.',
    });
    expect(errorFixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudo cargar',
    );
  });

  it.each([
    ['not-found', 'Página no encontrada', 'No encontrado'],
    ['denied', 'Acceso no disponible', 'Acceso restringido'],
  ] as const)('renders %s as a labelled page heading with a safe route action', (kind, title, badge) => {
    const fixture = render({
      kind,
      title,
      message: 'Estado de navegación.',
      actions: [{ kind: 'link', label: 'Volver a explorar', route: '/explore' }],
    });

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(title);
    expect(fixture.nativeElement.querySelector('h1').getAttribute('tabindex')).toBe('-1');
    expect(fixture.nativeElement.textContent).toContain(badge);
    expect(fixture.nativeElement.querySelector('a[href="/explore"]')).not.toBeNull();
  });

  it('emits retry only for an explicit retry action', () => {
    const fixture = render({
      kind: 'error',
      title: 'Falló',
      message: 'Solicitud fallida.',
      actions: [{ kind: 'retry', label: 'Reintentar' }],
    });
    let retryCount = 0;
    fixture.componentInstance.retry.subscribe(() => retryCount++);

    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();

    expect(retryCount).toBe(1);
  });

  it('supports assertive live announcements for urgent feedback', () => {
    const fixture = TestBed.createComponent(LiveAnnouncementComponent);
    fixture.componentRef.setInput('message', 'La acción no se pudo completar.');
    fixture.componentRef.setInput('priority', 'assertive');
    fixture.detectChanges();

    const announcement = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(announcement.getAttribute('aria-live')).toBe('assertive');
    expect(announcement.getAttribute('aria-atomic')).toBe('true');
    expect(announcement.textContent).toContain('La acción no se pudo completar.');
  });
});
