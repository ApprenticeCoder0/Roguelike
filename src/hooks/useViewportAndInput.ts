import { useEffect, useState } from 'react';
import {
  classifyViewport,
  isShortLandscapeViewport,
  type ViewportProfile,
} from '../game/responsiveLayout';
import { detectGamepadVendor, type GamepadVendor } from '../game/gamepad';
import type { InputMode } from '../game/uxSettings';

export interface ViewportAndInputState {
  width: number;
  height: number;
  profile: ViewportProfile;
  isShortLandscape: boolean;
  isMobileViewport: boolean;
  hasTouchCapability: boolean;
  gamepadConnected: boolean;
  gamepadVendor: GamepadVendor;
  inputMode: InputMode;
}

function readHasTouchCapability(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  return Boolean(
    coarse ||
      'ontouchstart' in window ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
  );
}

function readConnectedPad(): { connected: boolean; vendor: GamepadVendor } {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) {
    return { connected: false, vendor: 'generic' };
  }
  try {
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected) {
        return { connected: true, vendor: detectGamepadVendor(p.id || '') };
      }
    }
  } catch {
    // ignore
  }
  return { connected: false, vendor: 'generic' };
}

export function useViewportAndInput(): ViewportAndInputState {
  const [state, setState] = useState<ViewportAndInputState>(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const h = typeof window !== 'undefined' ? window.innerHeight : 720;
    const profile = classifyViewport(w, h);
    const hasTouch = readHasTouchCapability();
    const pad = readConnectedPad();
    const inputMode: InputMode = pad.connected
      ? 'gamepad'
      : hasTouch && profile !== 'desktop'
      ? 'touch'
      : 'keyboard';
    return {
      width: w,
      height: h,
      profile,
      isShortLandscape: isShortLandscapeViewport(w, h),
      isMobileViewport: profile === 'mobile-portrait' || profile === 'mobile-landscape',
      hasTouchCapability: hasTouch,
      gamepadConnected: pad.connected,
      gamepadVendor: pad.vendor,
      inputMode,
    };
  });

  useEffect(() => {
    const updateViewport = () => {
      const w = window.visualViewport?.width || window.innerWidth || 1280;
      const h = window.visualViewport?.height || window.innerHeight || 720;
      const profile = classifyViewport(w, h);
      const hasTouch = readHasTouchCapability();
      const pad = readConnectedPad();
      setState((prev) => ({
        ...prev,
        width: Math.round(w),
        height: Math.round(h),
        profile,
        isShortLandscape: isShortLandscapeViewport(w, h),
        isMobileViewport: profile === 'mobile-portrait' || profile === 'mobile-landscape',
        hasTouchCapability: hasTouch,
        gamepadConnected: pad.connected,
        gamepadVendor: pad.vendor,
      }));
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setState((prev) => ({
          ...prev,
          hasTouchCapability: true,
          inputMode: prev.gamepadConnected ? prev.inputMode : 'touch',
        }));
      } else if (e.pointerType === 'mouse') {
        setState((prev) => ({
          ...prev,
          inputMode: prev.gamepadConnected ? prev.inputMode : 'keyboard',
        }));
      }
    };

    const onKeyDown = () => {
      setState((prev) => (prev.inputMode === 'keyboard' ? prev : { ...prev, inputMode: 'keyboard' }));
    };

    const onGamepadChange = () => {
      const pad = readConnectedPad();
      setState((prev) => ({
        ...prev,
        gamepadConnected: pad.connected,
        gamepadVendor: pad.vendor,
        inputMode: pad.connected
          ? 'gamepad'
          : prev.hasTouchCapability && prev.profile !== 'desktop'
          ? 'touch'
          : 'keyboard',
      }));
    };

    const pollInterval = window.setInterval(() => {
      const pad = readConnectedPad();
      setState((prev) => {
        if (prev.gamepadConnected === pad.connected && prev.gamepadVendor === pad.vendor) {
          return prev;
        }
        return {
          ...prev,
          gamepadConnected: pad.connected,
          gamepadVendor: pad.vendor,
          inputMode: pad.connected
            ? 'gamepad'
            : prev.hasTouchCapability && prev.profile !== 'desktop'
            ? 'touch'
            : 'keyboard',
        };
      });
    }, 900);

    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    document.addEventListener('fullscreenchange', updateViewport);
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('gamepadconnected', onGamepadChange);
    window.addEventListener('gamepaddisconnected', onGamepadChange);

    return () => {
      window.clearInterval(pollInterval);
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
      document.removeEventListener('fullscreenchange', updateViewport);
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('gamepadconnected', onGamepadChange);
      window.removeEventListener('gamepaddisconnected', onGamepadChange);
    };
  }, []);

  return state;
}
