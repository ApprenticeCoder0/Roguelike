import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_AUDIO_SETTINGS,
  clampVolume,
  computeChannelGain,
  pickWeightedNatureEvent,
  resolveBiomeSoundProfile,
  sanitizeAudioSettings,
  toPerceptualGain,
} from './audioSettings';

test('clampVolume clamps boundaries and handles non-finite inputs', () => {
  assert.equal(clampVolume(0.75), 0.75);
  assert.equal(clampVolume(-0.4), 0);
  assert.equal(clampVolume(1.8), 1);
  assert.equal(clampVolume(Number.NaN), 0);
  assert.equal(clampVolume(Number.POSITIVE_INFINITY), 0);
  assert.equal(clampVolume(0.334), 0.33);
});

test('computeChannelGain respects mute, channel toggles, and perceptual scaling', () => {
  const base = { ...DEFAULT_AUDIO_SETTINGS };
  assert.equal(computeChannelGain({ ...base, isMuted: true }, 'sfx'), 0);
  assert.equal(computeChannelGain({ ...base, isMuted: true }, 'nature'), 0);
  assert.equal(computeChannelGain({ ...base, sfxEnabled: false }, 'sfx'), 0);
  assert.equal(computeChannelGain({ ...base, natureEnabled: false }, 'nature'), 0);
  assert.equal(computeChannelGain({ ...base, ambientEnabled: false }, 'ambient'), 0);
  assert.equal(computeChannelGain({ ...base, uiEnabled: false }, 'ui'), 0);

  const expectedHalf = toPerceptualGain(0.5) * toPerceptualGain(0.8);
  const actualHalf = computeChannelGain(
    { ...base, masterVolume: 0.5, natureVolume: 0.8 },
    'nature'
  );
  assert.ok(Math.abs(actualHalf - expectedHalf) < 1e-6);
  assert.ok(actualHalf > 0 && actualHalf < 0.5);
});

test('sanitizeAudioSettings preserves defaults and migrates legacy sfx flag', () => {
  const migrated = sanitizeAudioSettings(null, false);
  assert.equal(migrated.sfxEnabled, false);
  assert.equal(migrated.masterVolume, DEFAULT_AUDIO_SETTINGS.masterVolume);

  const custom = sanitizeAudioSettings({
    masterVolume: 0.4,
    natureVolume: 0.9,
    uiVolume: 0.25,
    ambientEnabled: false,
  });
  assert.equal(custom.masterVolume, 0.4);
  assert.equal(custom.natureVolume, 0.9);
  assert.equal(custom.uiVolume, 0.25);
  assert.equal(custom.ambientEnabled, false);
  assert.equal(custom.natureEnabled, true);
});

test('resolveBiomeSoundProfile maps arenas and dungeon regions to distinct natural profiles', () => {
  const foundry = resolveBiomeSoundProfile('molten_foundry');
  const grove = resolveBiomeSoundProfile('fungal_grove');
  const chaos = resolveBiomeSoundProfile('chaos');
  const catacombs = resolveBiomeSoundProfile('buried_catacombs');

  assert.equal(foundry.footstepSurface, 'ember');
  assert.ok(foundry.weights.emberCrackle > foundry.weights.waterDrop);

  assert.equal(grove.footstepSurface, 'moss');
  assert.ok(grove.weights.leafRustle > grove.weights.emberCrackle);

  assert.equal(chaos.footstepSurface, 'void');
  assert.ok(chaos.weights.cosmicChime > 0.4);

  assert.equal(catacombs.footstepSurface, 'stone');
  assert.ok(catacombs.weights.waterDrop > 0.3);

  assert.equal(pickWeightedNatureEvent(foundry, 0.2), 'emberCrackle');
  assert.equal(pickWeightedNatureEvent(catacombs, 0.1), 'waterDrop');

  const citadel = resolveBiomeSoundProfile('obsidian_citadel');
  const cathedral = resolveBiomeSoundProfile('eclipse_cathedral');
  const throne = resolveBiomeSoundProfile('abyssal_throne');

  assert.equal(citadel.footstepSurface, 'ember');
  assert.ok(citadel.weights.emberCrackle > 0.5);
  assert.equal(cathedral.footstepSurface, 'void');
  assert.ok(cathedral.weights.cosmicChime > 0.5);
  assert.equal(throne.footstepSurface, 'void');
  assert.ok(throne.droneBaseHz < 46 && throne.weights.cosmicChime >= 0.45);
});
