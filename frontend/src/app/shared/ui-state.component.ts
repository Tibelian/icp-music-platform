import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiState } from './ui-state.models';

@Component({
  selector: 'music-ui-state',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (state(); as current) {
      @switch (current.kind) {
        @case ('loading') {
          <div
            class="flex items-center justify-center gap-3 py-12 text-base-content/70"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            aria-busy="true"
          >
            <span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
            <span>{{ current.message }}</span>
          </div>
        }
        @case ('empty') {
          <section
            class="rounded-box border border-base-300 bg-base-200 p-6"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <h2 class="text-xl font-semibold">{{ current.title }}</h2>
            <p class="mt-2 text-base-content/70">{{ current.message }}</p>
          </section>
        }
        @case ('error') {
          <section class="alert alert-error items-start" role="alert" aria-atomic="true">
            <div>
              <h2 class="font-bold">{{ current.title }}</h2>
              <p>{{ current.message }}</p>
            </div>
          </section>
        }
        @case ('not-found') {
          <section class="hero min-h-72 px-4 py-12">
            <div class="hero-content w-full max-w-3xl items-start text-left">
              <div>
                <span class="badge badge-primary badge-outline mb-4">
                  {{ current.badge ?? 'No encontrado' }}
                </span>
                <h1 class="text-4xl font-bold md:text-5xl" tabindex="-1">
                  {{ current.title }}
                </h1>
                <p class="mt-4 max-w-2xl text-base-content/70">{{ current.message }}</p>
              </div>
            </div>
          </section>
        }
        @case ('denied') {
          <section class="hero min-h-72 px-4 py-12">
            <div class="hero-content w-full max-w-3xl items-start text-left">
              <div>
                <span class="badge badge-warning badge-outline mb-4">Acceso restringido</span>
                <h1 class="text-4xl font-bold md:text-5xl" tabindex="-1">
                  {{ current.title }}
                </h1>
                <p class="mt-4 max-w-2xl text-base-content/70">{{ current.message }}</p>
              </div>
            </div>
          </section>
        }
      }

      @if (current.kind !== 'loading' && current.actions?.length) {
        <div class="flex flex-wrap gap-3">
          @for (action of current.actions; track action.label) {
            @if (action.kind === 'link') {
              <a
                class="btn"
                [class.btn-primary]="action.style !== 'ghost'"
                [class.btn-ghost]="action.style === 'ghost'"
                [routerLink]="action.route"
              >
                {{ action.label }}
              </a>
            } @else {
              <button
                class="btn"
                [class.btn-primary]="action.style !== 'ghost'"
                [class.btn-ghost]="action.style === 'ghost'"
                type="button"
                (click)="retry.emit()"
              >
                {{ action.label }}
              </button>
            }
          }
        </div>
      }
    }
  `,
})
export class UiStateComponent {
  readonly state = input.required<UiState>();
  readonly retry = output<void>();
}
