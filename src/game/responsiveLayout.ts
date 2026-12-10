import type { GraphicsQuality } from './uxSettings';

export type ViewportProfile =
  | 'mobile-portrait'
  | 'mobile-landscape'
  | 'tablet'
  | 'desktop';

export interface ResponsiveCanvasMetrics {
  cssWidth: number;
  cssHeight: number;
  dpr: number;
  backingWidth: number;
  backingHeight: number;
  profile: ViewportProfile;
  isShortLandscape: boolean;
}

export interface ParticleQualityBudget {
  maxImpactBurstsPerFrame: number;
  trailEmitProbability: number;
  deathBurstScale: number;
  ambientOrbFactor: number;
}

export function isShortLandscapeViewport(width: number, height: number): boolean {
  const w = Number.isFinite(width) ? width : 0;
  const h = Number.isFinite(height) ? height : 0;
  return h > 0 && h <= 500 && w > h;
}

export function classifyViewport(width: number, height: number): ViewportProfile {
  const w = Math.max(1, Number.isFinite(width) ? width : 1024);
  const h = Math.max(1, Number.isFinite(height) ? height : 768);
  if (isShortLandscapeViewport(w, h)) {
    return 'mobile-landscape';
  }
  if (w <= 540) {
    return 'mobile-portrait';
  }
  if (w <= 1024) {
    return 'tablet';
  }
  return 'desktop';
}

export function clampCanvasDpr(
  rawDevicePixelRatio: number,
  quality: GraphicsQuality = 'high'
): number {
  const raw = Number.isFinite(rawDevicePixelRatio) && rawDevicePixelRatio > 0 ? rawDevicePixelRatio : 1;
  if (quality === 'low') return 1;
  if (quality === 'medium') return Math.min(1.5, Math.max(1, raw));
  return Math.min(2, Math.max(1, raw));
}

export function computeResponsiveCanvasMetrics(
  cssWidth: number,
  cssHeight: number,
  rawDpr: number,
  quality: GraphicsQuality = 'high'
): ResponsiveCanvasMetrics {
  const safeW = Math.max(1, Math.round(Number.isFinite(cssWidth) ? cssWidth : 320));
  const safeH = Math.max(1, Math.round(Number.isFinite(cssHeight) ? cssHeight : 240));
  const dpr = clampCanvasDpr(rawDpr, quality);
  return {
    cssWidth: safeW,
    cssHeight: safeH,
    dpr,
    backingWidth: Math.max(1, Math.round(safeW * dpr)),
    backingHeight: Math.max(1, Math.round(safeH * dpr)),
    profile: classifyViewport(safeW, safeH),
    isShortLandscape: isShortLandscapeViewport(safeW, safeH),
  };
}

export function applyAnalogDeadzoneAndSensitivity(
  rawX: number,
  rawY: number,
  deadzone: number,
  sensitivity: number = 1.0
): { x: number; y: number; magnitude: number; active: boolean } {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const y = Number.isFinite(rawY) ? rawY : 0;
  const dz = Math.max(0, Math.min(0.85, Number.isFinite(deadzone) ? deadzone : 0.18));
  const sens = Math.max(0.25, Math.min(2.5, Number.isFinite(sensitivity) ? sensitivity : 1.0));

  const mag = Math.hypot(x, y);
  if (mag <= dz || mag <= 1e-6) {
    return { x: 0, y: 0, magnitude: 0, active: false };
  }

  const normalized = Math.min(1, ((mag - dz) / Math.max(0.001, 1 - dz)) * sens);
  return {
    x: (x / mag) * normalized,
    y: (y / mag) * normalized,
    magnitude: normalized,
    active: normalized > 0,
  };
}

export function getParticleQualityBudget(quality: GraphicsQuality): ParticleQualityBudget {
  if (quality === 'low') {
    return {
      maxImpactBurstsPerFrame: 8,
      trailEmitProbability: 0.35,
      deathBurstScale: 0.45,
      ambientOrbFactor: 0.3,
    };
  }
  if (quality === 'medium') {
    return {
      maxImpactBurstsPerFrame: 14,
      trailEmitProbability: 0.68,
      deathBurstScale: 0.72,
      ambientOrbFactor: 0.65,
    };
  }
  return {
    maxImpactBurstsPerFrame: 22,
    trailEmitProbability: 1.0,
    deathBurstScale: 1.0,
    ambientOrbFactor: 1.0,
  };
}

export function shouldShowVirtualTouchControls(params: {
  virtualJoystickEnabled: boolean;
  forceVisible: boolean;
  hasTouchCapability: boolean;
  gamepadConnected: boolean;
  autoHideWithGamepad: boolean;
  gameState: string;
  hasBlockingModal: boolean;
}): boolean {
  if (!params.virtualJoystickEnabled) return false;
  if (params.gameState !== 'playing' || params.hasBlockingModal) return false;
  if (params.gamepadConnected && params.autoHideWithGamepad && !params.forceVisible) return false;
  return params.hasTouchCapability || params.forceVisible;
}

export function shouldAutoPauseOnVisibilityChange(params: {
  hidden: boolean;
  gameState: string;
  hasBlockingModal: boolean;
}): boolean {
  if (!params.hidden) return false;
  if (params.gameState !== 'playing') return false;
  if (params.hasBlockingModal) return false;
  return true;
}
