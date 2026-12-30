import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DemoDataBannerComponent } from '../../shared/demo-data-banner.component';
import { UiStateComponent } from '../../shared/ui-state.component';
import {
  CatalogEntityType,
  DemoAlbum,
  DemoArtist,
  DemoSong,
} from './catalog.models';
import { CatalogService } from './catalog.service';
import { PlayerService } from '../player/player.service';

type CatalogDetail =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'not-found'; entityType: CatalogEntityType }
  | { status: 'artist'; artist: DemoArtist; albums: DemoAlbum[]; songs: DemoSong[] }
  | { status: 'album'; album: DemoAlbum; artist: DemoArtist; songs: DemoSong[] }
  | { status: 'song'; song: DemoSong; album: DemoAlbum; artist: DemoArtist };

@Component({
  selector: 'music-catalog-detail',
  standalone: true,
  imports: [DemoDataBannerComponent, RouterLink, UiStateComponent],
  template: `
    <section class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <music-demo-data-banner />

      @if (detail(); as page) {
        @switch (page.status) {
          @case ('loading') {
            <music-ui-state [state]="{ kind: 'loading', message: 'Cargando detalle DEMO…' }" />
          }
          @case ('error') {
            <music-ui-state
              [state]="{
                kind: 'error',
                title: 'No se pudo cargar el catálogo',
                message: page.message,
                actions: [{ kind: 'retry', label: 'Reintentar' }],
              }"
              (retry)="reload()"
            />
          }
          @case ('not-found') {
            <music-ui-state
              [state]="{
                kind: 'not-found',
                title: 'Contenido DEMO no encontrado',
                message: 'No encontramos ' + entityLabel(page.entityType) + ' en el catálogo local.',
                actions: [{ kind: 'link', label: 'Volver a explorar', route: '/explore' }],
              }"
            />
          }
          @case ('artist') {
            <article>
              <span class="badge badge-primary badge-outline mb-3">Artista DEMO</span>
              <h1 class="text-4xl font-bold md:text-5xl">{{ page.artist.name }}</h1>
              <p class="mt-4 max-w-3xl text-lg text-base-content/70">
                {{ page.artist.biography }}
              </p>
              <div class="mt-4 flex flex-wrap gap-2">
                @for (genre of page.artist.genres; track genre) {
                  <span class="badge badge-outline">{{ genre }}</span>
                }
              </div>

              <section class="mt-10" aria-labelledby="artist-albums">
                <h2 id="artist-albums" class="mb-4 text-2xl font-semibold">Álbumes</h2>
                @if (page.albums.length === 0) {
                  <music-ui-state
                    [state]="{
                      kind: 'empty',
                      title: 'Sin álbumes DEMO',
                      message: 'Este artista no tiene álbumes DEMO.',
                    }"
                  />
                } @else {
                  <ul class="space-y-3">
                    @for (album of page.albums; track album.id) {
                      <li>
                        <a class="link link-hover text-lg" [routerLink]="['/albums', album.id]">
                          {{ album.title }}
                        </a>
                        <span class="ml-2 text-sm text-base-content/60">{{ album.releaseYear }}</span>
                      </li>
                    }
                  </ul>
                }
              </section>

              <section class="mt-10" aria-labelledby="artist-songs">
                <h2 id="artist-songs" class="mb-4 text-2xl font-semibold">Canciones</h2>
                @if (page.songs.length === 0) {
                  <music-ui-state
                    [state]="{
                      kind: 'empty',
                      title: 'Sin canciones DEMO',
                      message: 'Este artista no tiene canciones DEMO.',
                    }"
                  />
                } @else {
                  <ul class="space-y-3">
                    @for (song of page.songs; track song.id) {
                      <li>
                        <a class="link link-hover" [routerLink]="['/songs', song.id]">
                          {{ song.title }}
                        </a>
                        <span class="ml-2 text-sm text-base-content/60">{{ song.genre }}</span>
                      </li>
                    }
                  </ul>
                }
              </section>
            </article>
          }
          @case ('album') {
            <article>
              <span class="badge badge-primary badge-outline mb-3">Álbum DEMO</span>
              <h1 class="text-4xl font-bold md:text-5xl">{{ page.album.title }}</h1>
              <p class="mt-3 text-base-content/70">
                <a class="link link-hover" [routerLink]="['/artists', page.artist.id]">
                  {{ page.artist.name }}
                </a>
                <span aria-hidden="true"> · </span>{{ page.album.releaseYear }}
              </p>
              <p class="mt-5 max-w-3xl text-lg text-base-content/70">{{ page.album.description }}</p>
              <section class="mt-10" aria-labelledby="album-songs">
                <h2 id="album-songs" class="mb-4 text-2xl font-semibold">Canciones</h2>
                @if (page.songs.length === 0) {
                  <music-ui-state
                    [state]="{
                      kind: 'empty',
                      title: 'Sin canciones DEMO',
                      message: 'Este álbum no tiene canciones DEMO.',
                    }"
                  />
                } @else {
                  <ol class="list-inside list-decimal space-y-3">
                    @for (song of page.songs; track song.id) {
                      <li>
                        <a class="link link-hover" [routerLink]="['/songs', song.id]">
                          {{ song.title }}
                        </a>
                        <span class="ml-2 text-sm text-base-content/60">{{ song.genre }}</span>
                      </li>
                    }
                  </ol>
                }
              </section>
            </article>
          }
          @case ('song') {
            <article>
              <span class="badge badge-primary badge-outline mb-3">Canción DEMO</span>
              <h1 class="text-4xl font-bold md:text-5xl">{{ page.song.title }}</h1>
              <p class="mt-3 text-lg text-base-content/70">
                <a class="link link-hover" [routerLink]="['/artists', page.artist.id]">
                  {{ page.artist.name }}
                </a>
              </p>
              <div class="mt-5 flex flex-wrap gap-3">
                <button class="btn btn-primary" type="button" (click)="play(page.song.id)">
                  Reproducir
                </button>
                <button class="btn btn-ghost" type="button" (click)="addToQueue(page.song.id)">
                  Añadir a cola
                </button>
              </div>
              <dl class="mt-8 grid gap-4 sm:grid-cols-2">
                <div class="rounded-box bg-base-200 p-4">
                  <dt class="text-sm text-base-content/60">Género</dt>
                  <dd class="mt-1 font-medium">{{ page.song.genre }}</dd>
                </div>
                <div class="rounded-box bg-base-200 p-4">
                  <dt class="text-sm text-base-content/60">Álbum</dt>
                  <dd class="mt-1 font-medium">
                    <a class="link link-hover" [routerLink]="['/albums', page.album.id]">
                      {{ page.album.title }}
                    </a>
                  </dd>
                </div>
              </dl>
            </article>
          }
        }
      }
    </section>
  `,
})
export class CatalogDetailComponent {
  private readonly catalog = inject(CatalogService);
  private readonly player = inject(PlayerService);
  readonly id = input('');
  readonly kind = input<CatalogEntityType>('artist');

  protected readonly detail = computed<CatalogDetail>(() => {
    const state = this.catalog.state();
    if (state.status !== 'ready') {
      return state.status === 'error'
        ? { status: 'error', message: state.message }
        : { status: 'loading' };
    }

    const { artists, albums, songs } = state.catalog;
    const id = this.id();
    const kind = this.kind();

    if (kind === 'artist') {
      const artist = artists.find((item) => item.id === id);
      return artist
        ? {
            status: 'artist',
            artist,
            albums: albums.filter((album) => album.artistId === artist.id),
            songs: songs.filter((song) => song.artistId === artist.id),
          }
        : { status: 'not-found', entityType: kind };
    }

    if (kind === 'album') {
      const album = albums.find((item) => item.id === id);
      const artist = album && artists.find((item) => item.id === album.artistId);
      return album && artist
        ? {
            status: 'album',
            album,
            artist,
            songs: songs.filter((song) => song.albumId === album.id),
          }
        : { status: 'not-found', entityType: kind };
    }

    const song = songs.find((item) => item.id === id);
    const album = song && albums.find((item) => item.id === song.albumId);
    const artist = song && artists.find((item) => item.id === song.artistId);
    return song && album && artist
      ? { status: 'song', song, album, artist }
      : { status: 'not-found', entityType: kind };
  });

  protected entityLabel(kind: CatalogEntityType): string {
    return kind === 'artist' ? 'este artista' : kind === 'album' ? 'este álbum' : 'esta canción';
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
