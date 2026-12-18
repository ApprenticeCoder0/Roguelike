import type { GameSpeed } from './types';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type TouchHandedness = 'right' | 'left';
export type InputMode = 'keyboard' | 'touch' | 'gamepad';

export const CAMERA_ZOOM_MIN = 0.25;
export const CAMERA_ZOOM_MAX = 1.48;
export const CAMERA_ZOOM_DEFAULT = 1.3;
export const CAMERA_ZOOM_PRESETS = [0.25, 0.5, 0.75, 1.0, 1.3, 1.48] as const;

export interface TouchControlsSettings {
  size: number;
  opacity: number;
  deadzone: number;
  handedness: TouchHandedness;
  vibration: boolean;
  autoHideWithGamepad: boolean;
  forceVisible: boolean;
}

export interface GamepadCustomizationSettings {
  stickSensitivity: number;
  deadzone: number;
  vibration: boolean;
}

export interface UserUxSettings {
  compactHud: boolean;
  graphicsQuality: GraphicsQuality;
  reducedMotion: boolean;
  selectedGameSpeed: GameSpeed;
  cameraZoom: number;
  touchControls: TouchControlsSettings;
  gamepadSettings: GamepadCustomizationSettings;
}

export const DEFAULT_USER_UX_CAMERA_ZOOM = CAMERA_ZOOM_DEFAULT;

export const DEFAULT_UX_SETTINGS: UserUxSettings = {
  compactHud: false,
  graphicsQuality: 'high',
  reducedMotion: false,
  selectedGameSpeed: 1,
  cameraZoom: CAMERA_ZOOM_DEFAULT,
  touchControls: {
    size: 1.0,
    opacity: 0.78,
    deadzone: 0.12,
    handedness: 'right',
    vibration: true,
    autoHideWithGamepad: true,
    forceVisible: false,
  },
  gamepadSettings: {
    stickSensitivity: 1.0,
    deadzone: 0.18,
    vibration: true,
  },
};

const UX_SETTINGS_STORAGE_PREFIX = 'ms_ux_settings_v1_';

function clampNumber(value: unknown, min: number, max: number, fallback: number, decimals = 2): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const clamped = Math.max(min, Math.min(max, value));
  const factor = Math.pow(10, decimals);
  return Math.round(clamped * factor) / factor;
}

export function sanitizeCameraZoom(
  value: unknown,
  fallback: number = CAMERA_ZOOM_DEFAULT
): number {
  const safeFallback =
    typeof fallback === 'number' && Number.isFinite(fallback)
      ? Math.max(CAMERA_ZOOM_MIN, Math.min(CAMERA_ZOOM_MAX, Math.round(fallback * 100) / 100))
      : CAMERA_ZOOM_DEFAULT;
  return clampNumber(value, CAMERA_ZOOM_MIN, CAMERA_ZOOM_MAX, safeFallback, 2);
}

export function computeEffectiveBossPulseZoom(
  baseZoom: number,
  peakRatioZoom: number
): number {
  const safeBase = sanitizeCameraZoom(baseZoom, CAMERA_ZOOM_DEFAULT);
  const safePeak =
    typeof peakRatioZoom === 'number' && Number.isFinite(peakRatioZoom)
      ? peakRatioZoom
      : CAMERA_ZOOM_DEFAULT;
  const scaled = safeBase * (safePeak / CAMERA_ZOOM_DEFAULT);
  return Math.round(Math.max(CAMERA_ZOOM_MIN, Math.min(CAMERA_ZOOM_MAX, scaled)) * 1000) / 1000;
}

export function sanitizeGameSpeed(value: unknown, fallback: GameSpeed = 1): GameSpeed {
  if (value === 1 || value === 2 || value === 3) return value;
  return fallback === 1 || fallback === 2 || fallback === 3 ? fallback : 1;
}

export function isValidGraphicsQuality(value: unknown): value is GraphicsQuality {
  return value === 'low' || value === 'medium' || value === 'high';
}

export function sanitizeUxSettings(
  raw: Partial<UserUxSettings> | null | undefined,
  fallback: UserUxSettings = DEFAULT_UX_SETTINGS
): UserUxSettings {
  if (!raw || typeof raw !== 'object') {
    return {
      compactHud: fallback.compactHud,
      graphicsQuality: fallback.graphicsQuality,
      reducedMotion: fallback.reducedMotion,
      selectedGameSpeed: sanitizeGameSpeed(fallback.selectedGameSpeed, 1),
      cameraZoom: sanitizeCameraZoom(fallback.cameraZoom, CAMERA_ZOOM_DEFAULT),
      touchControls: { ...fallback.touchControls },
      gamepadSettings: { ...fallback.gamepadSettings },
    };
  }

  const rawTouch: Partial<TouchControlsSettings> =
    raw.touchControls && typeof raw.touchControls === 'object' ? raw.touchControls : {};
  const rawPad: Partial<GamepadCustomizationSettings> =
    raw.gamepadSettings && typeof raw.gamepadSettings === 'object' ? raw.gamepadSettings : {};

  return {
    compactHud: typeof raw.compactHud === 'boolean' ? raw.compactHud : fallback.compactHud,
    graphicsQuality: isValidGraphicsQuality(raw.graphicsQuality)
      ? raw.graphicsQuality
      : fallback.graphicsQuality,
    reducedMotion:
      typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : fallback.reducedMotion,
    selectedGameSpeed: sanitizeGameSpeed(
      raw.selectedGameSpeed,
      fallback.selectedGameSpeed
    ),
    cameraZoom: sanitizeCameraZoom(raw.cameraZoom, fallback.cameraZoom),
    touchControls: {
      size: clampNumber(rawTouch.size, 0.75, 1.4, fallback.touchControls.size),
      opacity: clampNumber(rawTouch.opacity, 0.25, 0.95, fallback.touchControls.opacity),
      deadzone: clampNumber(rawTouch.deadzone, 0.05, 0.3, fallback.touchControls.deadzone),
      handedness:
        rawTouch.handedness === 'left' || rawTouch.handedness === 'right'
          ? rawTouch.handedness
          : fallback.touchControls.handedness,
      vibration:
        typeof rawTouch.vibration === 'boolean'
          ? rawTouch.vibration
          : fallback.touchControls.vibration,
      autoHideWithGamepad:
        typeof rawTouch.autoHideWithGamepad === 'boolean'
          ? rawTouch.autoHideWithGamepad
          : fallback.touchControls.autoHideWithGamepad,
      forceVisible:
        typeof rawTouch.forceVisible === 'boolean'
          ? rawTouch.forceVisible
          : fallback.touchControls.forceVisible,
    },
    gamepadSettings: {
      stickSensitivity: clampNumber(
        rawPad.stickSensitivity,
        0.5,
        2.0,
        fallback.gamepadSettings.stickSensitivity
      ),
      deadzone: clampNumber(rawPad.deadzone, 0.08, 0.35, fallback.gamepadSettings.deadzone),
      vibration:
        typeof rawPad.vibration === 'boolean'
          ? rawPad.vibration
          : fallback.gamepadSettings.vibration,
    },
  };
}

export function getUxSettingsStorageKey(uid?: string | null): string {
  const cleanUid = typeof uid === 'string' ? uid.replace(/[^a-zA-Z0-9_-]/g, '') : '';
  return `${UX_SETTINGS_STORAGE_PREFIX}${cleanUid || 'guest'}`;
}

export function readStoredUxSettings(uid?: string | null): UserUxSettings {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return sanitizeUxSettings(null);
    }
    const rawJson = window.localStorage.getItem(getUxSettingsStorageKey(uid));
    if (!rawJson) return sanitizeUxSettings(null);
    return sanitizeUxSettings(JSON.parse(rawJson) as Partial<UserUxSettings>);
  } catch {
    return sanitizeUxSettings(null);
  }
}

export function writeStoredUxSettings(settings: UserUxSettings, uid?: string | null): void {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return;
    }
    window.localStorage.setItem(getUxSettingsStorageKey(uid), JSON.stringify(sanitizeUxSettings(settings)));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function isEffectiveReducedMotion(reducedMotionSetting: boolean): boolean {
  if (reducedMotionSetting) return true;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }
  return false;
}

export function applyUxSettingsToDocument(settings: UserUxSettings): void {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const clean = sanitizeUxSettings(settings);
  const root = document.documentElement;
  root.dataset.graphicsQuality = clean.graphicsQuality;
  root.dataset.compactHud = clean.compactHud ? 'true' : 'false';
  root.dataset.reducedMotion = isEffectiveReducedMotion(clean.reducedMotion) ? 'true' : 'false';
  root.dataset.cameraZoom = String(Math.round(clean.cameraZoom * 100));
}
