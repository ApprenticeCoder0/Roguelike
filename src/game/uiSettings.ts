import {
  DEFAULT_AUDIO_SETTINGS,
  type AudioSettingsState,
  sanitizeAudioSettings,
} from './audioSettings';
import { INFINITE_ARENAS, type InfiniteArenaId } from './arenas';
import { CLASSES, SUBJECTS } from './subjects';
import type { ClassId, SubjectId } from './types';

export type FontScalePreset = 'normal' | 'large' | 'xlarge' | 'xxlarge';

export const FONT_SCALE_FACTORS: Record<FontScalePreset, number> = {
  normal: 1.0,
  large: 1.15,
  xlarge: 1.3,
  xxlarge: 1.45,
};

export const FONT_SCALE_OPTIONS: Array<{
  id: FontScalePreset;
  labelPt: string;
  pctLabel: string;
  multiplierLabel: string;
  previewPt: string;
  factor: number;
}> = [
  { id: 'normal', labelPt: 'Padrão', pctLabel: '100%', multiplierLabel: '100%', previewPt: 'Texto compacto', factor: 1.0 },
  { id: 'large', labelPt: 'Grande', pctLabel: '115%', multiplierLabel: '115%', previewPt: 'Leitura confortável', factor: 1.15 },
  { id: 'xlarge', labelPt: 'Extra', pctLabel: '130%', multiplierLabel: '130%', previewPt: 'Destaque ampliado', factor: 1.3 },
  { id: 'xxlarge', labelPt: 'Máximo', pctLabel: '145%', multiplierLabel: '145%', previewPt: 'Máxima legibilidade', factor: 1.45 },
];

export interface UserAccountPreferences {
  selectedSubject: SubjectId;
  selectedClass: ClassId;
  selectedArenaId: InfiniteArenaId;
  fontScale: FontScalePreset;
  tutorialCompleted: boolean;
  showDamageNumbers: boolean;
  screenShakeEnabled: boolean;
  virtualJoystickEnabled: boolean;
  audio: AudioSettingsState;
  updatedAtMs: number;
}

export const DEFAULT_USER_PREFERENCES: UserAccountPreferences = {
  selectedSubject: 'human',
  selectedClass: 'wizard',
  selectedArenaId: 'basalt_ruins',
  fontScale: 'normal',
  tutorialCompleted: false,
  showDamageNumbers: true,
  screenShakeEnabled: true,
  virtualJoystickEnabled: true,
  audio: { ...DEFAULT_AUDIO_SETTINGS },
  updatedAtMs: 0,
};

const USER_PREFS_STORAGE_PREFIX = 'ms_user_prefs_v1_';

export function isValidFontScale(value: unknown): value is FontScalePreset {
  return typeof value === 'string' && value in FONT_SCALE_FACTORS;
}

export function sanitizeFontScale(value: unknown): FontScalePreset {
  return isValidFontScale(value) ? value : 'normal';
}

export function sanitizeUserPreferences(
  raw: Partial<UserAccountPreferences> | null | undefined,
  fallback: UserAccountPreferences = DEFAULT_USER_PREFERENCES
): UserAccountPreferences {
  if (!raw || typeof raw !== 'object') {
    return {
      ...fallback,
      audio: sanitizeAudioSettings(fallback.audio),
    };
  }

  const subjectCandidate =
    typeof raw.selectedSubject === 'string' && raw.selectedSubject in SUBJECTS
      ? (raw.selectedSubject as SubjectId)
      : fallback.selectedSubject;

  const classCandidate =
    typeof raw.selectedClass === 'string' && raw.selectedClass in CLASSES
      ? (raw.selectedClass as ClassId)
      : fallback.selectedClass;

  const arenaCandidate =
    typeof raw.selectedArenaId === 'string' && raw.selectedArenaId in INFINITE_ARENAS
      ? (raw.selectedArenaId as InfiniteArenaId)
      : fallback.selectedArenaId;

  const updatedAtMs =
    typeof raw.updatedAtMs === 'number' && Number.isFinite(raw.updatedAtMs) && raw.updatedAtMs >= 0
      ? Math.min(9_999_999_999_999, Math.floor(raw.updatedAtMs))
      : fallback.updatedAtMs;

  return {
    selectedSubject: subjectCandidate,
    selectedClass: classCandidate,
    selectedArenaId: arenaCandidate,
    fontScale: isValidFontScale(raw.fontScale) ? raw.fontScale : fallback.fontScale,
    tutorialCompleted:
      typeof raw.tutorialCompleted === 'boolean'
        ? raw.tutorialCompleted
        : fallback.tutorialCompleted,
    showDamageNumbers:
      typeof raw.showDamageNumbers === 'boolean'
        ? raw.showDamageNumbers
        : fallback.showDamageNumbers,
    screenShakeEnabled:
      typeof raw.screenShakeEnabled === 'boolean'
        ? raw.screenShakeEnabled
        : fallback.screenShakeEnabled,
    virtualJoystickEnabled:
      typeof raw.virtualJoystickEnabled === 'boolean'
        ? raw.virtualJoystickEnabled
        : fallback.virtualJoystickEnabled,
    audio: sanitizeAudioSettings(raw.audio || fallback.audio),
    updatedAtMs,
  };
}

export function mergeUserPreferences(
  localPrefs: UserAccountPreferences | null | undefined,
  remotePrefs: UserAccountPreferences | null | undefined
): UserAccountPreferences {
  const cleanLocal = sanitizeUserPreferences(localPrefs);
  if (!remotePrefs) return cleanLocal;
  const cleanRemote = sanitizeUserPreferences(remotePrefs);
  const tutorialCompleted = cleanLocal.tutorialCompleted || cleanRemote.tutorialCompleted;
  const winner = cleanRemote.updatedAtMs >= cleanLocal.updatedAtMs ? cleanRemote : cleanLocal;
  return {
    ...winner,
    tutorialCompleted,
  };
}

export function getUserPrefsStorageKey(uid?: string | null): string {
  const cleanUid = typeof uid === 'string' ? uid.replace(/[^a-zA-Z0-9_-]/g, '') : '';
  return `${USER_PREFS_STORAGE_PREFIX}${cleanUid || 'guest'}`;
}

export function readStoredUserPreferences(uid?: string | null): UserAccountPreferences {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return sanitizeUserPreferences(null);
    }
    const rawJson = window.localStorage.getItem(getUserPrefsStorageKey(uid));
    if (!rawJson) return sanitizeUserPreferences(null);
    return sanitizeUserPreferences(JSON.parse(rawJson) as Partial<UserAccountPreferences>);
  } catch {
    return sanitizeUserPreferences(null);
  }
}

export function writeStoredUserPreferences(
  prefs: UserAccountPreferences,
  uid?: string | null
): void {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return;
    }
    window.localStorage.setItem(getUserPrefsStorageKey(uid), JSON.stringify(prefs));
  } catch {
    // Ignore quota / privacy errors
  }
}

export function applyFontScaleToDocument(scale: FontScalePreset): void {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const clean = sanitizeFontScale(scale);
  const factor = FONT_SCALE_FACTORS[clean];
  document.documentElement.style.setProperty('--ui-font-scale', String(factor));
  document.documentElement.dataset.fontScale = clean;
}
