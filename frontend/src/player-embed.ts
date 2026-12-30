import { provideHttpClient } from '@angular/common/http';
import { ApplicationRef } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { registerMusicPlayerElement } from './app/features/player/player-embed.element';
import { PlayerService } from './app/features/player/player.service';

const APPLICATION_KEY = '__icpMusicPlayerEmbedApplication' as const;
type EmbedWindow = Window & {
  __icpMusicPlayerEmbedApplication?: Promise<ApplicationRef>;
};

const view = globalThis.window as EmbedWindow;
if (!view.customElements.get('icp-music-player') && !view[APPLICATION_KEY]) {
  const applicationPromise = createApplication({
    providers: [provideHttpClient()],
  });
  view[APPLICATION_KEY] = applicationPromise;
  void applicationPromise.then(
    (application) => {
      registerMusicPlayerElement(
        application.injector.get(PlayerService),
        application.injector,
      );
    },
    (error: unknown) => {
      console.error('No se pudo inicializar el reproductor embebible.', error);
    },
  );
}
