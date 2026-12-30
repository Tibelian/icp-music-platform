import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CatalogDataError, DemoCatalog, parseDemoCatalog } from './catalog.models';

export type CatalogState =
  | { status: 'loading' }
  | { status: 'ready'; catalog: DemoCatalog }
  | { status: 'error'; message: string };

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private loadRequest: Promise<void> | null = null;

  readonly state = signal<CatalogState>({ status: 'loading' });

  load(): Promise<void> {
    if (this.loadRequest) {
      return this.loadRequest;
    }

    if (this.state().status === 'ready') {
      return Promise.resolve();
    }

    this.state.set({ status: 'loading' });
    this.loadRequest = firstValueFrom(
      this.http.get<unknown>('/data/catalog.demo.json'),
    )
      .then(parseDemoCatalog)
      .then((catalog) => this.state.set({ status: 'ready', catalog }))
      .catch((error: unknown) => {
        this.state.set({ status: 'error', message: this.errorMessage(error) });
        this.loadRequest = null;
      });

    return this.loadRequest;
  }

  private errorMessage(error: unknown): string {
    if (error instanceof CatalogDataError) {
      return error.message;
    }

    if (error instanceof HttpErrorResponse && error.error instanceof SyntaxError) {
      return 'El archivo local del catálogo DEMO no contiene JSON válido.';
    }

    return 'No se pudo cargar el catálogo DEMO. Comprueba el archivo local e inténtalo de nuevo.';
  }
}
