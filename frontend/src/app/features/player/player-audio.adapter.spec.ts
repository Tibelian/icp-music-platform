import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrowserPlayerAudioPort } from './player-audio.adapter';

describe('BrowserPlayerAudioPort', () => {
  it('reuses one document audio element across adapter instances', () => {
    const platformId = TestBed.inject(PLATFORM_ID);
    const first = new BrowserPlayerAudioPort(document, platformId);
    const second = new BrowserPlayerAudioPort(document, platformId);

    first.setVolume(0.25);
    second.setVolume(0.75);

    const audioElements = Array.from(document.querySelectorAll('audio'));
    expect(audioElements.filter((audio) => audio.volume === 0.75)).toHaveLength(1);
  });
});
