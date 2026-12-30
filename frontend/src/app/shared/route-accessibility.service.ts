import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class RouteAccessibilityService {
  readonly announcement = signal('');

  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);

  constructor() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.announcement.set('');
        setTimeout(() => this.focusPageHeading(), 0);
      });
  }

  private focusPageHeading(): void {
    const main = this.document.getElementById('main-content');
    const heading = main?.querySelector<HTMLElement>('h1');
    const focusTarget = heading ?? main;

    if (focusTarget) {
      if (heading) {
        heading.setAttribute('tabindex', '-1');
      }
      focusTarget.focus();
    }

    this.announcement.set(heading?.textContent?.trim() || this.title.getTitle());
  }
}
