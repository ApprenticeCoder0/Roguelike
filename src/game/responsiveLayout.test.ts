import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyAnalogDeadzoneAndSensitivity,
  clampCanvasDpr,
  classifyViewport,
  computeResponsiveCanvasMetrics,
  getParticleQualityBudget,
  isShortLandscapeViewport,
  shouldAutoPauseOnVisibilityChange,
  shouldShowVirtualTouchControls,
} from './responsiveLayout';
import {
  CAMERA_ZOOM_DEFAULT,
  CAMERA_ZOOM_MAX,
  CAMERA_ZOOM_MIN,
  CAMERA_ZOOM_PRESETS,
  DEFAULT_UX_SETTINGS,
  computeEffectiveBossPulseZoom,
  sanitizeCameraZoom,
  sanitizeUxSettings,
} from './uxSettings';

test('Viewport classifier distinguishes mobile portrait, mobile landscape, tablet, and desktop', () => {
  assert.equal(classifyViewport(360, 800), 'mobile-portrait');
  assert.equal(classifyViewport(412, 915), 'mobile-portrait');
  assert.equal(classifyViewport(800, 360), 'mobile-landscape');
  assert.equal(classifyViewport(915, 412), 'mobile-landscape');
  assert.equal(classifyViewport(932, 430), 'mobile-landscape');
  assert.equal(classifyViewport(768, 1024), 'tablet');
  assert.equal(classifyViewport(1440, 900), 'desktop');

  assert.equal(isShortLandscapeViewport(915, 412), true);
  assert.equal(isShortLandscapeViewport(412, 915), false);
  assert.equal(isShortLandscapeViewport(1440, 900), false);
});

test('Canvas DPR clamping scales gracefully by quality tier without exceeding 2x', () => {
  assert.equal(clampCanvasDpr(3, 'high'), 2);
  assert.equal(clampCanvasDpr(1.75, 'high'), 1.75);
  assert.equal(clampCanvasDpr(3, 'medium'), 1.5);
  assert.equal(clampCanvasDpr(3, 'low'), 1);
  assert.equal(clampCanvasDpr(0, 'high'), 1);

  const metrics = computeResponsiveCanvasMetrics(800, 360, 3, 'high');
  assert.equal(metrics.cssWidth, 800);
  assert.equal(metrics.cssHeight, 360);
  assert.equal(metrics.dpr, 2);
  assert.equal(metrics.backingWidth, 1600);
  assert.equal(metrics.backingHeight, 720);
  assert.equal(metrics.isShortLandscape, true);
});

test('Analog stick deadzone and sensitivity math remains bounded within unit circle', () => {
  const inside = applyAnalogDeadzoneAndSensitivity(0.1, 0.1, 0.2, 1.5);
  assert.equal(inside.active, false);
  assert.equal(inside.magnitude, 0);

  const diagonal = applyAnalogDeadzoneAndSensitivity(0.8, 0.8, 0.18, 1.2);
  assert.equal(diagonal.active, true);
  assert.ok(Math.hypot(diagonal.x, diagonal.y) <= 1.0001);
  assert.ok(diagonal.magnitude > 0.8);
});

test('UX settings sanitization clamps extreme values and preserves safe defaults', () => {
  const clean = sanitizeUxSettings({
    compactHud: true,
    graphicsQuality: 'invalid' as never,
    reducedMotion: true,
    touchControls: {
      size: 5,
      opacity: 0.01,
      deadzone: 0.9,
      handedness: 'left',
      vibration: false,
      autoHideWithGamepad: false,
      forceVisible: true,
    },
    gamepadSettings: {
      stickSensitivity: 9,
      deadzone: 0.01,
      vibration: false,
    },
  });

  assert.equal(clean.compactHud, true);
  assert.equal(clean.graphicsQuality, DEFAULT_UX_SETTINGS.graphicsQuality);
  assert.equal(clean.reducedMotion, true);
  assert.equal(clean.touchControls.size, 1.4);
  assert.equal(clean.touchControls.opacity, 0.25);
  assert.equal(clean.touchControls.deadzone, 0.3);
  assert.equal(clean.touchControls.handedness, 'left');
  assert.equal(clean.touchControls.vibration, false);
  assert.equal(clean.gamepadSettings.stickSensitivity, 2.0);
  assert.equal(clean.gamepadSettings.deadzone, 0.08);
});

test('Touch overlay visibility and visibilitychange auto-pause respect state and gamepad presence', () => {
  assert.equal(
    shouldShowVirtualTouchControls({
      virtualJoystickEnabled: true,
      forceVisible: false,
      hasTouchCapability: true,
      gamepadConnected: true,
      autoHideWithGamepad: true,
      gameState: 'playing',
      hasBlockingModal: false,
    }),
    false
  );

  assert.equal(
    shouldShowVirtualTouchControls({
      virtualJoystickEnabled: true,
      forceVisible: false,
      hasTouchCapability: true,
      gamepadConnected: false,
      autoHideWithGamepad: true,
      gameState: 'playing',
      hasBlockingModal: false,
    }),
    true
  );

  assert.equal(
    shouldShowVirtualTouchControls({
      virtualJoystickEnabled: true,
      forceVisible: true,
      hasTouchCapability: false,
      gamepadConnected: true,
      autoHideWithGamepad: true,
      gameState: 'playing',
      hasBlockingModal: false,
    }),
    true
  );

  assert.equal(
    shouldAutoPauseOnVisibilityChange({
      hidden: true,
      gameState: 'playing',
      hasBlockingModal: false,
    }),
    true
  );

  assert.equal(
    shouldAutoPauseOnVisibilityChange({
      hidden: true,
      gameState: 'paused',
      hasBlockingModal: false,
    }),
    false
  );

  assert.equal(
    shouldAutoPauseOnVisibilityChange({
      hidden: false,
      gameState: 'playing',
      hasBlockingModal: false,
    }),
    false
  );

  const lowBudget = getParticleQualityBudget('low');
  const highBudget = getParticleQualityBudget('high');
  assert.ok(lowBudget.maxImpactBurstsPerFrame < highBudget.maxImpactBurstsPerFrame);
  assert.ok(lowBudget.trailEmitProbability < highBudget.trailEmitProbability);
});

test('Camera zoom range covers 25% to 148%, preserves defaults, and scales boss pulses proportionally', () => {
  assert.equal(CAMERA_ZOOM_MIN, 0.25);
  assert.equal(CAMERA_ZOOM_MAX, 1.48);
  assert.equal(CAMERA_ZOOM_DEFAULT, 1.3);
  assert.equal(DEFAULT_UX_SETTINGS.cameraZoom, 1.3);
  assert.deepEqual([...CAMERA_ZOOM_PRESETS], [0.25, 0.5, 0.75, 1.0, 1.3, 1.48]);

  assert.equal(sanitizeCameraZoom(0.05), 0.25);
  assert.equal(sanitizeCameraZoom(0.25), 0.25);
  assert.equal(sanitizeCameraZoom(0.5), 0.5);
  assert.equal(sanitizeCameraZoom(3.0), 1.48);
  assert.equal(sanitizeCameraZoom(Number.NaN), 1.3);

  const clean = sanitizeUxSettings({ cameraZoom: 0.25 });
  assert.equal(clean.cameraZoom, 0.25);
  const clampedLow = sanitizeUxSettings({ cameraZoom: 0.01 });
  assert.equal(clampedLow.cameraZoom, 0.25);
  const clampedHigh = sanitizeUxSettings({ cameraZoom: 5.0 });
  assert.equal(clampedHigh.cameraZoom, 1.48);

  const pulseAtDefault = computeEffectiveBossPulseZoom(1.3, 1.48);
  assert.equal(pulseAtDefault, 1.48);

  const pulseAtHalf = computeEffectiveBossPulseZoom(0.5, 1.48);
  assert.ok(pulseAtHalf > 0.5 && pulseAtHalf < 0.65);

  const pulseAtQuarter = computeEffectiveBossPulseZoom(0.25, 1.48);
  assert.ok(pulseAtQuarter >= 0.25 && pulseAtQuarter < 0.35);
});
