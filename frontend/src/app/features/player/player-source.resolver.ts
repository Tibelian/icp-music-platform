import { Injectable } from '@angular/core';
import { PlayerTrack } from './player.models';

@Injectable({ providedIn: 'root' })
export class PlayerSourceResolver {
  resolve(track: PlayerTrack): string {
    if (track.audioUrl) {
      return track.audioUrl;
    }
    return `/audio/${encodeURIComponent(track.id)}.wav`;
  }
}
