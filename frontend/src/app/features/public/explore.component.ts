import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DemoDataBannerComponent } from '../../shared/demo-data-banner.component';
import { UiStateComponent } from '../../shared/ui-state.component';
import { PlayerService } from '../player/player.service';
import { CatalogService } from './catalog.service';

@Component({
  selector: 'music-explore',
  standalone: true,
  imports: [DemoDataBannerComponent, RouterLink, UiStateComponent],
  template: `
    <section class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <music-demo-data-banner />
      <header class="mb-10">
        <span class="badge badge-primary badge-outline mb-3">Catálogo Listener</span>
        <h1 class="text-4xl font-bold md:text-5xl">Explorar música</h1>
        <p class="mt-4 max-w-3xl text-base text-base-content/70">
          Descubre artistas, álbumes y canciones de muestra con clips originales sintetizados para
          esta demostración.
        </p>
      </header>

      @if (catalogState(); as state) {
        @if (state.status === 'loading') {
          <music-ui-state [state]="{ kind: 'loading', message: 'Cargando catálogo DEMO…' }" />
        } @else if (state.status === 'error') {
          <music-ui-state
            [state]="{
              kind: 'error',
              title: 'No se pudo cargar el catálogo',
              message: state.message,
              actions: [{ kind: 'retry', label: 'Reintentar' }],
            }"
            (retry)="reload()"
          />
        } @else if (
          state.catalog.artists.length === 0 &&
          state.catalog.albums.length === 0 &&
          state.catalog.songs.length === 0
        ) {
          <music-ui-state
            [state]="{
              kind: 'empty',
              title: 'Catálogo DEMO vacío',
              message: 'El catálogo DEMO está vacío por el momento.',
            }"
          />
        } @else {
          <section class="mb-12" aria-labelledby="songs-heading">
            <div class="mb-5 flex items-end justify-between gap-4">
              <div>
                <h2 id="songs-heading" class="text-2xl font-semibold">Canciones de muestra</h2>
                <p class="mt-1 text-sm text-base-content/60">Audio ficticio local, sin backend ni contenido de artistas reales.</p>
              </div>
            </div>
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              @if (state.catalog.songs.length === 0) {
                <music-ui-state
                  [state]="{
                    kind: 'empty',
                    title: 'Aún no hay canciones DEMO',
                    message: 'Vuelve más tarde para explorar canciones de muestra.',
                  }"
                />
              } @else {
                @for (song of state.catalog.songs; track song.id) {
                  <article class="card border border-base-300 bg-base-200 shadow-sm">
                    <img
                      class="mx-4 mt-4 aspect-[2/1] rounded-box object-cover"
                      [src]="'/covers/' + song.albumId + '.svg'"
                      [alt]="'Portada de ' + song.title"
                    />
                    <div class="card-body gap-2">
                      <h3 class="card-title text-lg">
                        <a class="link-hover" [routerLink]="['/songs', song.id]">{{ song.title }}</a>
                      </h3>
                      <p class="text-sm text-base-content/70">
                        <a class="link link-hover" [routerLink]="['/artists', song.artistId]">
                          {{ artistName(state.catalog, song.artistId) }}
                        </a>
                        <span aria-hidden="true"> · </span>{{ song.genre }}
                      </p>
                      <div class="card-actions justify-end">
                        <button class="btn btn-primary btn-sm" type="button" (click)="play(song.id)">
                          Reproducir
                        </button>
                        <button class="btn btn-ghost btn-sm" type="button" (click)="addToQueue(song.id)">
                          Añadir a cola
                        </button>
                        <a class="btn btn-ghost btn-sm" [routerLink]="['/albums', song.albumId]">
                          Ver álbum
                        </a>
                      </div>
                    </div>
                  </article>
                }
              }
            </div>
          </section>

          <section class="mb-12" aria-labelledby="artists-heading">
            <h2 id="artists-heading" class="mb-5 text-2xl font-semibold">Artistas</h2>
            @if (state.catalog.artists.length === 0) {
              <music-ui-state
                [state]="{
                  kind: 'empty',
                  title: 'Aún no hay artistas DEMO',
                  message: 'Vuelve más tarde para explorar artistas.',
                }"
              />
            } @else {
              <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                @for (artist of state.catalog.artists; track artist.id) {
                  <a
                    class="card border border-base-300 bg-base-100 transition-colors hover:border-primary"
                    [routerLink]="['/artists', artist.id]"
                  >
                    <div class="card-body">
                      <h3 class="card-title">{{ artist.name }}</h3>
                      <p class="text-sm text-base-content/70">{{ artist.biography }}</p>
                      <div class="mt-2 flex flex-wrap gap-2">
                        @for (genre of artist.genres; track genre) {
                          <span class="badge badge-outline">{{ genre }}</span>
                        }
                      </div>
                    </div>
                  </a>
                }
              </div>
            }
          </section>

          <section aria-labelledby="albums-heading">
            <h2 id="albums-heading" class="mb-5 text-2xl font-semibold">Álbumes</h2>
            @if (state.catalog.albums.length === 0) {
              <music-ui-state
                [state]="{
                  kind: 'empty',
                  title: 'Aún no hay álbumes DEMO',
                  message: 'Vuelve más tarde para explorar álbumes.',
                }"
              />
            } @else {
              <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                @for (album of state.catalog.albums; track album.id) {
                  <a
                    class="card border border-base-300 bg-base-100 transition-colors hover:border-primary"
                    [routerLink]="['/albums', album.id]"
                  >
                    <div class="card-body">
                      <h3 class="card-title">{{ album.title }}</h3>
                      <p class="text-sm text-base-content/70">
                        {{ artistName(state.catalog, album.artistId) }} · {{ album.releaseYear }}
                      </p>
                      <p>{{ album.description }}</p>
                    </div>
                  </a>
                }
              </div>
            }
          </section>
        }
      }
    </section>
  `,
})
export class ExploreComponent {
  private readonly catalog = inject(CatalogService);
  private readonly player = inject(PlayerService);
  protected readonly catalogState = this.catalog.state;

  protected artistName(catalog: { artists: { id: string; name: string }[] }, artistId: string) {
    return catalog.artists.find((artist) => artist.id === artistId)?.name ?? 'Artista DEMO';
  }

  protected reload(): void {
    void this.catalog.load();
  }

  protected play(songId: string): void {
    this.player.playNow(songId);
  }

  protected addToQueue(songId: string): void {
    this.player.addToQueue(songId);
  }
}
