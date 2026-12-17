export type AudioChannel = 'ambient' | 'nature' | 'sfx' | 'ui';

export type AudioBiome =
  | 'title'
  | 'basalt_ruins'
  | 'molten_foundry'
  | 'fungal_grove'
  | 'chaos'
  | 'obsidian_citadel'
  | 'eclipse_cathedral'
  | 'abyssal_throne'
  | 'buried_catacombs'
  | 'abyssal_forge'
  | 'fungal_forest';

export type FootstepSurface = 'stone' | 'ember' | 'moss' | 'void';

export interface AudioSettingsState {
  isMuted: boolean;
  masterVolume: number;
  ambientVolume: number;
  natureVolume: number;
  sfxVolume: number;
  uiVolume: number;
  ambientEnabled: boolean;
  natureEnabled: boolean;
  sfxEnabled: boolean;
  uiEnabled: boolean;
}

export interface BiomeSoundProfile {
  biome: AudioBiome;
  droneBaseHz: number;
  droneDetuneHz: number;
  droneFilterHz: number;
  droneLfoHz: number;
  droneLevel: number;
  windCenterHz: number;
  windQ: number;
  windLfoHz: number;
  windLevel: number;
  eventIntervalMinMs: number;
  eventIntervalMaxMs: number;
  footstepSurface: FootstepSurface;
  weights: {
    waterDrop: number;
    emberCrackle: number;
    leafRustle: number;
    cricket: number;
    bird: number;
    cosmicChime: number;
  };
}

export const AUDIO_SETTINGS_STORAGE_KEY = 'ms_audio_settings_v1';
export const LEGACY_SFX_STORAGE_KEY = 'ms_sfx_enabled';

export const DEFAULT_AUDIO_SETTINGS: AudioSettingsState = {
  isMuted: false,
  masterVolume: 0.75,
  ambientVolume: 0.65,
  natureVolume: 0.75,
  sfxVolume: 0.85,
  uiVolume: 0.75,
  ambientEnabled: true,
  natureEnabled: true,
  sfxEnabled: true,
  uiEnabled: true,
};

export function clampVolume(value: number): number {
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    return 0;
  }
  const clamped = Math.max(0, Math.min(1, value));
  return Math.round(clamped * 100) / 100;
}

export function toPerceptualGain(linear: number): number {
  const v = clampVolume(linear);
  if (v <= 0) return 0;
  return Math.pow(v, 1.35);
}

export function computeChannelGain(
  settings: AudioSettingsState,
  channel: AudioChannel
): number {
  if (settings.isMuted) return 0;

  const master = toPerceptualGain(settings.masterVolume);
  if (master <= 0) return 0;

  switch (channel) {
    case 'ambient':
      return settings.ambientEnabled ? master * toPerceptualGain(settings.ambientVolume) : 0;
    case 'nature':
      return settings.natureEnabled ? master * toPerceptualGain(settings.natureVolume) : 0;
    case 'sfx':
      return settings.sfxEnabled ? master * toPerceptualGain(settings.sfxVolume) : 0;
    case 'ui':
      return settings.uiEnabled ? master * toPerceptualGain(settings.uiVolume) : 0;
    default:
      return master;
  }
}

export function sanitizeAudioSettings(
  raw: Partial<AudioSettingsState> | null | undefined,
  legacySfxEnabled?: boolean
): AudioSettingsState {
  const base = { ...DEFAULT_AUDIO_SETTINGS };
  if (typeof legacySfxEnabled === 'boolean') {
    base.sfxEnabled = legacySfxEnabled;
  }
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  return {
    isMuted: typeof raw.isMuted === 'boolean' ? raw.isMuted : base.isMuted,
    masterVolume:
      typeof raw.masterVolume === 'number' ? clampVolume(raw.masterVolume) : base.masterVolume,
    ambientVolume:
      typeof raw.ambientVolume === 'number' ? clampVolume(raw.ambientVolume) : base.ambientVolume,
    natureVolume:
      typeof raw.natureVolume === 'number' ? clampVolume(raw.natureVolume) : base.natureVolume,
    sfxVolume:
      typeof raw.sfxVolume === 'number' ? clampVolume(raw.sfxVolume) : base.sfxVolume,
    uiVolume:
      typeof raw.uiVolume === 'number' ? clampVolume(raw.uiVolume) : base.uiVolume,
    ambientEnabled:
      typeof raw.ambientEnabled === 'boolean' ? raw.ambientEnabled : base.ambientEnabled,
    natureEnabled:
      typeof raw.natureEnabled === 'boolean' ? raw.natureEnabled : base.natureEnabled,
    sfxEnabled:
      typeof raw.sfxEnabled === 'boolean' ? raw.sfxEnabled : base.sfxEnabled,
    uiEnabled:
      typeof raw.uiEnabled === 'boolean' ? raw.uiEnabled : base.uiEnabled,
  };
}

export function readStoredAudioSettings(): AudioSettingsState {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return { ...DEFAULT_AUDIO_SETTINGS };
    }
    const legacyRaw = window.localStorage.getItem(LEGACY_SFX_STORAGE_KEY);
    const legacySfx = legacyRaw === 'false' ? false : legacyRaw === 'true' ? true : undefined;
    const rawJson = window.localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY);
    if (!rawJson) {
      return sanitizeAudioSettings(null, legacySfx);
    }
    const parsed = JSON.parse(rawJson) as Partial<AudioSettingsState>;
    return sanitizeAudioSettings(parsed, legacySfx);
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function writeStoredAudioSettings(settings: AudioSettingsState): void {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return;
    }
    window.localStorage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    window.localStorage.setItem(
      LEGACY_SFX_STORAGE_KEY,
      settings.sfxEnabled ? 'true' : 'false'
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resolveBiomeSoundProfile(biome: AudioBiome): BiomeSoundProfile {
  switch (biome) {
    case 'molten_foundry':
    case 'abyssal_forge':
      return {
        biome,
        droneBaseHz: 49, // Low G1 furnace hum
        droneDetuneHz: 0.45,
        droneFilterHz: 145,
        droneLfoHz: 0.08,
        droneLevel: 0.052,
        windCenterHz: 320,
        windQ: 1.6,
        windLfoHz: 0.14,
        windLevel: 0.038,
        eventIntervalMinMs: 900,
        eventIntervalMaxMs: 2200,
        footstepSurface: 'ember',
        weights: {
          waterDrop: 0.08,
          emberCrackle: 0.62,
          leafRustle: 0.05,
          cricket: 0.0,
          bird: 0.05,
          cosmicChime: 0.2,
        },
      };
    case 'fungal_grove':
    case 'fungal_forest':
      return {
        biome,
        droneBaseHz: 61.74, // B1 organic hollow
        droneDetuneHz: 0.35,
        droneFilterHz: 165,
        droneLfoHz: 0.06,
        droneLevel: 0.042,
        windCenterHz: 540,
        windQ: 1.1,
        windLfoHz: 0.11,
        windLevel: 0.048,
        eventIntervalMinMs: 1100,
        eventIntervalMaxMs: 2600,
        footstepSurface: 'moss',
        weights: {
          waterDrop: 0.28,
          emberCrackle: 0.04,
          leafRustle: 0.34,
          cricket: 0.22,
          bird: 0.1,
          cosmicChime: 0.02,
        },
      };
    case 'chaos':
      return {
        biome,
        droneBaseHz: 51.91, // G#1 astral abyss
        droneDetuneHz: 0.7,
        droneFilterHz: 210,
        droneLfoHz: 0.13,
        droneLevel: 0.05,
        windCenterHz: 620,
        windQ: 2.1,
        windLfoHz: 0.17,
        windLevel: 0.04,
        eventIntervalMinMs: 1200,
        eventIntervalMaxMs: 2600,
        footstepSurface: 'void',
        weights: {
          waterDrop: 0.12,
          emberCrackle: 0.12,
          leafRustle: 0.1,
          cricket: 0.0,
          bird: 0.12,
          cosmicChime: 0.54,
        },
      };
    case 'obsidian_citadel':
      return {
        biome,
        droneBaseHz: 46.25, // F#1 deep citadel anvil
        droneDetuneHz: 0.55,
        droneFilterHz: 160,
        droneLfoHz: 0.095,
        droneLevel: 0.054,
        windCenterHz: 350,
        windQ: 1.7,
        windLfoHz: 0.15,
        windLevel: 0.04,
        eventIntervalMinMs: 950,
        eventIntervalMaxMs: 2100,
        footstepSurface: 'ember',
        weights: {
          waterDrop: 0.06,
          emberCrackle: 0.58,
          leafRustle: 0.04,
          cricket: 0.0,
          bird: 0.04,
          cosmicChime: 0.28,
        },
      };
    case 'eclipse_cathedral':
      return {
        biome,
        droneBaseHz: 58.27, // A#1 hollow cathedral choir drone
        droneDetuneHz: 0.8,
        droneFilterHz: 230,
        droneLfoHz: 0.14,
        droneLevel: 0.052,
        windCenterHz: 680,
        windQ: 2.3,
        windLfoHz: 0.16,
        windLevel: 0.042,
        eventIntervalMinMs: 1150,
        eventIntervalMaxMs: 2450,
        footstepSurface: 'void',
        weights: {
          waterDrop: 0.16,
          emberCrackle: 0.08,
          leafRustle: 0.06,
          cricket: 0.0,
          bird: 0.08,
          cosmicChime: 0.62,
        },
      };
    case 'abyssal_throne':
      return {
        biome,
        droneBaseHz: 43.65, // F1 ninth-circle sovereign hum
        droneDetuneHz: 0.9,
        droneFilterHz: 195,
        droneLfoHz: 0.16,
        droneLevel: 0.056,
        windCenterHz: 520,
        windQ: 2.2,
        windLfoHz: 0.19,
        windLevel: 0.044,
        eventIntervalMinMs: 900,
        eventIntervalMaxMs: 2050,
        footstepSurface: 'void',
        weights: {
          waterDrop: 0.08,
          emberCrackle: 0.34,
          leafRustle: 0.04,
          cricket: 0.0,
          bird: 0.04,
          cosmicChime: 0.50,
        },
      };
    case 'buried_catacombs':
      return {
        biome,
        droneBaseHz: 55, // A1 crypt resonance
        droneDetuneHz: 0.3,
        droneFilterHz: 135,
        droneLfoHz: 0.055,
        droneLevel: 0.046,
        windCenterHz: 390,
        windQ: 1.8,
        windLfoHz: 0.09,
        windLevel: 0.036,
        eventIntervalMinMs: 1300,
        eventIntervalMaxMs: 2800,
        footstepSurface: 'stone',
        weights: {
          waterDrop: 0.48,
          emberCrackle: 0.12,
          leafRustle: 0.08,
          cricket: 0.06,
          bird: 0.1,
          cosmicChime: 0.16,
        },
      };
    case 'title':
      return {
        biome,
        droneBaseHz: 55,
        droneDetuneHz: 0.35,
        droneFilterHz: 130,
        droneLfoHz: 0.06,
        droneLevel: 0.032,
        windCenterHz: 420,
        windQ: 1.3,
        windLfoHz: 0.1,
        windLevel: 0.03,
        eventIntervalMinMs: 1500,
        eventIntervalMaxMs: 3200,
        footstepSurface: 'stone',
        weights: {
          waterDrop: 0.22,
          emberCrackle: 0.32,
          leafRustle: 0.16,
          cricket: 0.14,
          bird: 0.1,
          cosmicChime: 0.06,
        },
      };
    case 'basalt_ruins':
    default:
      return {
        biome: 'basalt_ruins',
        droneBaseHz: 55, // A1 ruins drone
        droneDetuneHz: 0.4,
        droneFilterHz: 150,
        droneLfoHz: 0.07,
        droneLevel: 0.045,
        windCenterHz: 460,
        windQ: 1.4,
        windLfoHz: 0.11,
        windLevel: 0.044,
        eventIntervalMinMs: 1200,
        eventIntervalMaxMs: 2700,
        footstepSurface: 'stone',
        weights: {
          waterDrop: 0.26,
          emberCrackle: 0.18,
          leafRustle: 0.2,
          cricket: 0.18,
          bird: 0.12,
          cosmicChime: 0.06,
        },
      };
  }
}

export type NatureEventKind = keyof BiomeSoundProfile['weights'];

export function pickWeightedNatureEvent(
  profile: BiomeSoundProfile,
  roll: number
): NatureEventKind {
  const entries = Object.entries(profile.weights) as Array<[NatureEventKind, number]>;
  const total = entries.reduce((sum, [, w]) => sum + Math.max(0, w), 0);
  if (total <= 0) return 'waterDrop';

  const normalizedRoll = Math.max(0, Math.min(0.999999, roll)) * total;
  let acc = 0;
  for (const [kind, weight] of entries) {
    acc += Math.max(0, weight);
    if (normalizedRoll < acc) {
      return kind;
    }
  }
  return entries[0][0];
}
