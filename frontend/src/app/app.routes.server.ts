import { RenderMode, ServerRoute } from '@angular/ssr';

export const SERVER_ROUTES: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'about', renderMode: RenderMode.Prerender },
  { path: 'explore', renderMode: RenderMode.Prerender },
  { path: 'player', renderMode: RenderMode.Client },
  { path: 'queue', renderMode: RenderMode.Client },
  { path: 'embed-demo', renderMode: RenderMode.Client },
  { path: 'login', renderMode: RenderMode.Prerender },
  { path: 'artists/:id', renderMode: RenderMode.Client },
  { path: 'albums/:id', renderMode: RenderMode.Client },
  { path: 'songs/:id', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Client },
];
