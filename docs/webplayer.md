# Webplayer Listener

The Listener shell has one document-scoped HTML audio element and one Angular `PlayerService`, mounted outside the router outlet. Its state survives route changes and is saved locally under `icp-music.player.v1`. A reload restores the queue, selected track, approximate position, volume, mute, shuffle and repeat state in pause; playback always requires a user gesture.

The local demo catalog has six original, twelve-second synthesized WAV clips and three locally authored SVG covers. Regenerate the audio with `scripts/generate-demo-audio.ps1`. `PlayerSourceResolver` maps catalog IDs to `/audio/<id>.wav`; replace this adapter to resolve a future HTTP audio-canister URL. This demo does not call canisters or define a Candid/Range contract.

## In-app controls

- `/player` shows expanded controls; `/queue` shows the active queue with play, move and remove actions.
- “Reproducir” from a catalog song starts that song in the catalog queue; “Añadir a cola” appends it.
- Previous restarts the current song after three seconds, otherwise selects the prior queue item; at the first item it restarts, unless repeat-all wraps to the end.
- Next advances the queue. At the end, repeat-off stops and retains the queue; repeat-all wraps; repeat-one replays the ended song. Shuffle randomizes the pending items without repeating an item during the pass.
- A failed or blocked source is reported in the player. Restored browser state never bypasses autoplay restrictions.

## Custom Element

The standalone bundle is built with:

```sh
cd frontend
npm run build:player-embed
```

Serve the complete `frontend/dist/icp-player-embed/browser` output from a static host and load its `main.js` as a module. It registers `<icp-music-player>` without bootstrapping the platform shell. In an Angular host, the same element can be registered against the host's `PlayerService`; the platform shell does this automatically.

```html
<script type="module" src="/vendor/icp-player/main.js"></script>
<icp-music-player id="demo-player" theme="light"></icp-music-player>
<script type="module">
  await customElements.whenDefined('icp-music-player');
  const player = document.querySelector('#demo-player');
  player.tracks = [
    {
      id: 'host-demo-1',
      title: 'Brisa inventada',
      artist: 'Proyecto ficticio',
      album: 'Demo',
      src: new URL('/audio/original.wav', location.href).href,
      durationSeconds: 12,
      artwork: new URL('/covers/original.svg', location.href).href
    }
  ];
  player.addEventListener('icp-player-state-change', ({ detail }) => console.log(detail));
  player.addEventListener('icp-player-error', ({ detail }) => console.error(detail.message));
</script>
```

The `tracks` property accepts an array of `{ id, title, artist, src, album?, durationSeconds?, artwork? }`. The `src` and `artwork` values must resolve to HTTP(S) URLs. Methods are `play()`, `pause()` and `next()`. Events `icp-player-state-change` and `icp-player-error` bubble and cross the Shadow DOM boundary; state details contain playback status, track ID and current time, while errors contain a safe message. The `theme="light"` attribute selects a light surface; dark is the default. Hosts may override `--icp-player-accent`, `--icp-player-color`, `--icp-player-muted`, `--icp-player-surface` and `--icp-player-border`.

The app's `/embed-demo` route shows a minimal host passing a track array as a property; it shares the same queue as the Listener mini/full player.

One embed runtime shares one audio element and queue across all of its custom elements in a document. Supplying `tracks` replaces that shared queue, and does not autoplay. This is a browser-side integration, not an authentication bridge: no Internet Identity/session or analytics data is shared with the host. State is scoped to the current origin/browser and is not synchronized across domains or devices. The host is responsible for serving audio/artwork and configuring its own CSP, media policy and any required CORS behavior. Cross-origin audio can fail based on the source server and browser policy; the player does not proxy media or bypass those restrictions.

Catalog-backed state can be restored by the Listener app after catalog validation. An external host must set its `tracks` property again after each load because host-provided track sources are intentionally not persisted.

The embed bundle is a build artifact, not a published npm package. Its source/API and output shape are versioned with this repository; there is no claim of support for cross-origin authentication, shared state across different origins, or a specific audio-canister streaming protocol.
