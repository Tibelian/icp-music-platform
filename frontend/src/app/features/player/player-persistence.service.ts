import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { PlayerSnapshot, PlayerTrack, restorePlayerSnapshot } from './player.models';

const STORAGE_KEY = 'icp-music.player.v1';

@Injectable({ providedIn: 'root' })
export class PlayerPersistenceService {
  lastStorageError: string | null = null;
  private readonly storage: Storage | null;

  constructor(
    @Inject(DOCUMENT) document: Document,
    @Inject(PLATFORM_ID) platformId: object,
  ) {
    if (!isPlatformBrowser(platformId) || !document.defaultView) {
      this.storage = null;
      return;
    }
    try {
      this.storage = document.defaultView.localStorage;
    } catch (error) {
      this.lastStorageError = errorMessage(error);
      this.storage = null;
    }
  }

  restore(tracksById: ReadonlyMap<string, PlayerTrack>) {
    if (!this.storage) {
      return null;
    }

    let serialized: string | null;
    try {
      serialized = this.storage.getItem(STORAGE_KEY);
    } catch (error) {
      this.lastStorageError = errorMessage(error);
      return null;
    }
    if (!serialized) {
      return null;
    }

    let value: unknown;
    try {
      value = JSON.parse(serialized);
    } catch {
      this.remove();
      return null;
    }

    const restored = restorePlayerSnapshot(value, tracksById);
    if (!restored) {
      this.remove();
    }
    return restored;
  }

  save(snapshot: PlayerSnapshot): void {
    if (!this.storage) {
      return;
    }

    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      this.lastStorageError = null;
    } catch (error) {
      this.lastStorageError = errorMessage(error);
    }
  }

  clear(): void {
    this.remove();
  }

  private remove(): void {
    try {
      this.storage?.removeItem(STORAGE_KEY);
    } catch (error) {
      this.lastStorageError = errorMessage(error);
    }
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'No se pudo acceder al almacenamiento local.';
}
