/**
 * Fluid Gamepad & Input Abstraction for Magic Survival
 * Supports Xbox, PlayStation (PS4 DualShock / PS5 DualSense), Nintendo Switch & Generic USB/BT pads
 * with smooth 360-degree analog movement, non-standard POV hat decoding (axes[9]),
 * Right Stick aiming/scrolling, bumpers/triggers, and per-instance edge detection.
 */

import { applyAnalogDeadzoneAndSensitivity } from './responsiveLayout';

export type GamepadVendor = 'playstation' | 'xbox' | 'nintendo' | 'generic';

export interface GamepadSnapshot {
  connected: boolean;
  name: string;
  vendor: GamepadVendor;
  // Left Stick / D-Pad movement vector (-1 to 1)
  moveX: number;
  moveY: number;
  isMoving: boolean;
  // Right Stick analog vector (-1 to 1)
  rx: number;
  ry: number;
  // Face & Shoulder Button states
  buttonA: boolean; // Xbox A / PS Cross (✕) / Switch B
  buttonB: boolean; // Xbox B / PS Circle (○) / Switch A
  buttonX: boolean; // Xbox X / PS Square (□) / Switch Y
  buttonY: boolean; // Xbox Y / PS Triangle (△) / Switch X
  buttonL1: boolean; // LB / L1
  buttonR1: boolean; // RB / R1
  buttonL2: boolean; // LT / L2
  buttonR2: boolean; // RT / R2
  buttonStart: boolean; // Menu / Options / +
  buttonSelect: boolean; // View / Share / Create / -
  // D-Pad navigation
  dpadUp: boolean;
  dpadDown: boolean;
  dpadLeft: boolean;
  dpadRight: boolean;
  // Discrete pulse events (edge-triggered, isolated per GamepadManager instance)
  pressedConfirm: boolean;
  pressedCancel: boolean;
  pressedPause: boolean;
  pressedGrimoire: boolean;
  pressedSkill: boolean;
  pressedL1: boolean;
  pressedR1: boolean;
  pressedL2: boolean;
  pressedR2: boolean;
  pressedX: boolean;
  navUp: boolean;
  navDown: boolean;
  navLeft: boolean;
  navRight: boolean;
}

export function detectGamepadVendor(id: string): GamepadVendor {
  const lower = (id || '').toLowerCase();
  if (
    lower.includes('xbox') ||
    lower.includes('xinput') ||
    lower.includes('microsoft') ||
    lower.includes('045e')
  ) {
    return 'xbox';
  }
  if (
    lower.includes('nintendo') ||
    lower.includes('joy-con') ||
    lower.includes('pro controller') ||
    lower.includes('057e')
  ) {
    return 'nintendo';
  }
  if (
    lower.includes('dualsense') ||
    lower.includes('dualshock') ||
    lower.includes('playstation') ||
    lower.includes('sony') ||
    lower.includes('054c') ||
    lower.includes('wireless controller')
  ) {
    return 'playstation';
  }
  return 'generic';
}

/**
 * Decodes HID POV Hat axis values (commonly axes[9] on non-standard DualSense / DualShock / generic USB drivers)
 * into 4-way D-Pad booleans. Neutral values (> 1.1 or NaN, e.g. DualSense 3.2857) return all false.
 */
export function decodePovHatAxis(hat: number): {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
} {
  if (!Number.isFinite(hat) || hat < -1.08 || hat > 1.08) {
    return { up: false, down: false, left: false, right: false };
  }
  // Standard 8-way POV mapping on [-1, +1]:
  // -1.00 = Up, -0.714 = Up-Right, -0.428 = Right, -0.143 = Down-Right,
  // +0.143 = Down, +0.428 = Down-Left, +0.714 = Left, +1.00 = Up-Left
  const up = hat <= -0.57 || hat >= 0.85;
  const right = hat >= -0.86 && hat <= -0.02;
  const down = hat >= -0.29 && hat <= 0.57;
  const left = hat >= 0.28 && hat <= 1.08;
  return { up, down, left, right };
}

export class GamepadManager {
  private lastButtons: boolean[] = [];
  private lastPov: { up: boolean; down: boolean; left: boolean; right: boolean } = {
    up: false,
    down: false,
    left: false,
    right: false,
  };
  private navRepeatTimer: number = 0;
  private deadzone: number = 0.18;
  private stickSensitivity: number = 1.0;
  private readonly RIGHT_STICK_DEADZONE = 0.2;
  private isConnected: boolean = false;
  private controllerName: string = '';
  private controllerVendor: GamepadVendor = 'generic';

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('gamepadconnected', (e) => {
        const eventPad = (e as Partial<GamepadEvent>).gamepad;
        const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
        const pad = eventPad || Array.from(gamepads).find((g) => g !== null && g.connected) || null;
        this.isConnected = Boolean(pad);
        this.controllerName = pad?.id || 'Gamepad';
        this.controllerVendor = pad ? detectGamepadVendor(pad.id || '') : 'generic';
      });
      window.addEventListener('gamepaddisconnected', () => {
        const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
        const active = Array.from(gamepads).find((g) => g !== null && g.connected);
        this.isConnected = Boolean(active);
        this.controllerName = active?.id || '';
        this.controllerVendor = active ? detectGamepadVendor(active.id || '') : 'generic';
      });
    }
  }

  public setTuning(deadzone: number, stickSensitivity: number): void {
    this.deadzone = Math.max(0.08, Math.min(0.35, Number.isFinite(deadzone) ? deadzone : 0.18));
    this.stickSensitivity = Math.max(
      0.5,
      Math.min(2.0, Number.isFinite(stickSensitivity) ? stickSensitivity : 1.0)
    );
  }

  public getLastVendor(): GamepadVendor {
    return this.controllerVendor;
  }

  public isGamepadConnected(): boolean {
    return this.isConnected;
  }

  public poll(dt: number = 0.016): GamepadSnapshot {
    const snapshot: GamepadSnapshot = {
      connected: false,
      name: '',
      vendor: 'generic',
      moveX: 0,
      moveY: 0,
      isMoving: false,
      rx: 0,
      ry: 0,
      buttonA: false,
      buttonB: false,
      buttonX: false,
      buttonY: false,
      buttonL1: false,
      buttonR1: false,
      buttonL2: false,
      buttonR2: false,
      buttonStart: false,
      buttonSelect: false,
      dpadUp: false,
      dpadDown: false,
      dpadLeft: false,
      dpadRight: false,
      pressedConfirm: false,
      pressedCancel: false,
      pressedPause: false,
      pressedGrimoire: false,
      pressedSkill: false,
      pressedL1: false,
      pressedR1: false,
      pressedL2: false,
      pressedR2: false,
      pressedX: false,
      navUp: false,
      navDown: false,
      navLeft: false,
      navRight: false,
    };

    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      return snapshot;
    }

    const gamepads = navigator.getGamepads();
    let pad: Gamepad | null = null;
    for (let i = 0; i < gamepads.length; i++) {
      if (gamepads[i] && gamepads[i]!.connected) {
        pad = gamepads[i];
        break;
      }
    }

    if (!pad) {
      this.isConnected = false;
      this.controllerVendor = 'generic';
      this.lastButtons = [];
      return snapshot;
    }

    const vendor = detectGamepadVendor(pad.id || '');
    this.isConnected = true;
    this.controllerName = pad.id || 'Gamepad';
    this.controllerVendor = vendor;

    snapshot.connected = true;
    snapshot.vendor = vendor;
    snapshot.name = pad.id.replace(/\([^)]*\)/g, '').trim() || 'Gamepad';

    // 1. Left Analog Stick Movement (Axes 0 & 1)
    const stickX = pad.axes[0] || 0;
    const stickY = pad.axes[1] || 0;
    const tunedLeft = applyAnalogDeadzoneAndSensitivity(
      stickX,
      stickY,
      this.deadzone,
      this.stickSensitivity
    );
    if (tunedLeft.active) {
      snapshot.moveX = tunedLeft.x;
      snapshot.moveY = tunedLeft.y;
      snapshot.isMoving = true;
    }

    // 2. Right Analog Stick Aim / Scroll (Axes 2 & 3, fallback axes 2 & 5 on some non-standard pads)
    const rStickX = pad.axes[2] || 0;
    const rStickY =
      pad.mapping !== 'standard' && pad.axes.length >= 6 && Math.abs(pad.axes[3] || 0) < 0.05
        ? pad.axes[5] || pad.axes[3] || 0
        : pad.axes[3] || 0;
    const rMag = Math.hypot(rStickX, rStickY);
    if (rMag > this.RIGHT_STICK_DEADZONE) {
      const rNorm = Math.min(1.0, (rMag - this.RIGHT_STICK_DEADZONE) / (1.0 - this.RIGHT_STICK_DEADZONE));
      snapshot.rx = (rStickX / rMag) * rNorm;
      snapshot.ry = (rStickY / rMag) * rNorm;
    }

    // 3. Buttons (Standard W3C layout + analog triggers)
    const btn = (idx: number) => {
      const b = pad!.buttons[idx];
      if (!b) return false;
      if (typeof b === 'object') {
        return Boolean(b.pressed || (typeof b.value === 'number' && b.value > 0.35));
      }
      return b === 1.0;
    };

    snapshot.buttonA = btn(0); // A / Cross (✕)
    snapshot.buttonB = btn(1); // B / Circle (○)
    snapshot.buttonX = btn(2); // X / Square (□)
    snapshot.buttonY = btn(3); // Y / Triangle (△)
    snapshot.buttonL1 = btn(4); // LB / L1
    snapshot.buttonR1 = btn(5); // RB / R1
    snapshot.buttonL2 = btn(6); // LT / L2
    snapshot.buttonR2 = btn(7); // RT / R2
    snapshot.buttonSelect = btn(8); // View / Share / Create
    snapshot.buttonStart = btn(9); // Menu / Options / Start

    // D-Pad standard buttons (12..15) + non-standard POV hat axes[9] fallback (DualSense / DualShock Linux/HID)
    let dUp = btn(12);
    let dDown = btn(13);
    let dLeft = btn(14);
    let dRight = btn(15);

    if (
      pad.mapping !== 'standard' &&
      !dUp &&
      !dDown &&
      !dLeft &&
      !dRight &&
      pad.axes.length >= 10
    ) {
      const pov = decodePovHatAxis(pad.axes[9]);
      dUp = pov.up;
      dDown = pov.down;
      dLeft = pov.left;
      dRight = pov.right;
    }

    snapshot.dpadUp = dUp;
    snapshot.dpadDown = dDown;
    snapshot.dpadLeft = dLeft;
    snapshot.dpadRight = dRight;

    if (snapshot.dpadUp) snapshot.moveY = -1;
    if (snapshot.dpadDown) snapshot.moveY = 1;
    if (snapshot.dpadLeft) snapshot.moveX = -1;
    if (snapshot.dpadRight) snapshot.moveX = 1;

    if (snapshot.moveX !== 0 || snapshot.moveY !== 0) {
      const mLen = Math.hypot(snapshot.moveX, snapshot.moveY);
      if (mLen > 1) {
        snapshot.moveX /= mLen;
        snapshot.moveY /= mLen;
      }
      snapshot.isMoving = true;
    }

    // 4. Discrete Edge-Triggered Pulses
    const isJustPressed = (btnIdx: number) => btn(btnIdx) && !this.lastButtons[btnIdx];

    snapshot.pressedConfirm = isJustPressed(0);
    snapshot.pressedCancel = isJustPressed(1);
    snapshot.pressedX = isJustPressed(2);
    snapshot.pressedL1 = isJustPressed(4);
    snapshot.pressedR1 = isJustPressed(5);
    snapshot.pressedL2 = isJustPressed(6);
    snapshot.pressedR2 = isJustPressed(7);
    snapshot.pressedPause = isJustPressed(9);
    snapshot.pressedGrimoire = isJustPressed(8) || isJustPressed(5);
    snapshot.pressedSkill = isJustPressed(3) || isJustPressed(7);

    // 5. Menu Navigation Repeat Logic (Stick / D-pad / POV hat)
    this.navRepeatTimer -= dt;
    const isNavUp = snapshot.dpadUp || stickY < -0.58;
    const isNavDown = snapshot.dpadDown || stickY > 0.58;
    const isNavLeft = snapshot.dpadLeft || stickX < -0.58;
    const isNavRight = snapshot.dpadRight || stickX > 0.58;

    const freshPov =
      (dUp && !this.lastPov.up) ||
      (dDown && !this.lastPov.down) ||
      (dLeft && !this.lastPov.left) ||
      (dRight && !this.lastPov.right);

    if (this.navRepeatTimer <= 0 || freshPov) {
      if (isNavUp) {
        snapshot.navUp = true;
        this.navRepeatTimer = 0.2;
      } else if (isNavDown) {
        snapshot.navDown = true;
        this.navRepeatTimer = 0.2;
      } else if (isNavLeft) {
        snapshot.navLeft = true;
        this.navRepeatTimer = 0.2;
      } else if (isNavRight) {
        snapshot.navRight = true;
        this.navRepeatTimer = 0.2;
      }
    } else if (!isNavUp && !isNavDown && !isNavLeft && !isNavRight) {
      this.navRepeatTimer = 0;
    }

    for (let i = 0; i < pad.buttons.length; i++) {
      this.lastButtons[i] = btn(i);
    }
    this.lastPov = { up: dUp, down: dDown, left: dLeft, right: dRight };

    return snapshot;
  }
}

export const gamepad = new GamepadManager();
