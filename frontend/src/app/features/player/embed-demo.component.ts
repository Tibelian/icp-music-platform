import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmbeddedTrack } from './player.models';

type MusicPlayerElement = HTMLElement & { tracks: readonly EmbeddedTrack[] };

@Component({
  selector: 'music-embed-demo',
  standalone: true,
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8" aria-labelledby="embed-heading">
      <span class="badge badge-primary badge-outline mb-3">Custom Element</span>
      <h1 id="embed-heading" class="text-3xl font-bold sm:text-4xl">Demo de reproductor embebible</h1>
      <p class="mt-3 max-w-2xl text-base-content/70">
        Este host usa <code>&lt;icp-music-player&gt;</code> y la misma cola y el mismo audio que el
        reproductor global. La pista ficticia requiere una acción explícita para reproducirse.
      </p>

      <icp-music-player #embeddedPlayer theme="light" class="mt-8 block"></icp-music-player>

      <div class="mt-6 flex flex-wrap gap-3">
        <a class="btn btn-ghost" routerLink="/player">Abrir reproductor</a>
        <a class="btn btn-ghost" routerLink="/queue">Ver cola compartida</a>
      </div>
    </section>
  `,
})
export class EmbedDemoComponent implements AfterViewInit {
  @ViewChild('embeddedPlayer', { read: ElementRef })
  private embeddedPlayer?: ElementRef<MusicPlayerElement>;

  private readonly demoTracks: readonly EmbeddedTrack[] = [{
    id: 'host-demo-brisa',
    title: 'Brisa inventada',
    artist: 'Proyecto ficticio',
    album: 'Host demo',
    src: '/audio/pequena-brujula-de-papel.wav',
    durationSeconds: 12,
    artwork: '/covers/cuaderno-del-hielo-dulce.svg',
  }];

  ngAfterViewInit(): void {
    if (this.embeddedPlayer) {
      this.embeddedPlayer.nativeElement.tracks = this.demoTracks;
    }
  }
}
