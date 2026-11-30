/**
 * Fluid Gamepad & Input Abstraction for Magic Survival
 * Supports Xbox, PlayStation, Switch & Standard Gamepads with smooth 360-degree analog movement,
 * debounced menu navigation (D-pad & sticks), and tactical action buttons.
 */

export interface GamepadSnapshot {
  connected: boolean;
  name: string;
  // Movement vector (-1 to 1)
  moveX: number;
  moveY: number;
  isMoving: boolean;
  // Button states
  buttonA: boolean; // Confirm / Select card
  buttonB: boolean; // Cancel / Close / Back
  buttonX: boolean; // Grimoire / Detail
  buttonY: boolean; // Options
  buttonStart: boolean; // Pause / Resume
  buttonSelect: boolean; // Grimoire / Map
  // D-Pad navigation
  dpadUp: boolean;
  dpadDown: boolean;
  dpadLeft: boolean;
  dpadRight: boolean;
  // Discrete pulse events for menu navigation (fired only on press, with repeat rate)
  pressedConfirm: boolean;
  pressedCancel: boolean;
  pressedPause: boolean;
  pressedGrimoire: boolean;
  navUp: boolean;
  navDown: boolean;
  navLeft: boolean;
  navRight: boolean;
}

export class GamepadManager {
  private lastButtons: boolean[] = [];
  private navRepeatTimer: number = 0;
  private readonly DEADZONE = 0.18;
  private isConnected: boolean = false;
  private controllerName: string = '';

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('gamepadconnected', (e) => {
        this.isConnected = true;
        this.controllerName = e.gamepad.id || 'Gamepad';
      });
      window.addEventListener('gamepaddisconnected', () => {
        const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
        const anyActive = Array.from(gamepads).some((g) => g !== null && g.connected);
        this.isConnected = anyActive;
        if (!anyActive) this.controllerName = '';
      });
    }
  }

  public poll(dt: number = 0.016): GamepadSnapshot {
    const snapshot: GamepadSnapshot = {
      connected: false,
      name: '',
      moveX: 0,
      moveY: 0,
      isMoving: false,
      buttonA: false,
      buttonB: false,
      buttonX: false,
      buttonY: false,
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
      return snapshot;
    }

    this.isConnected = true;
    snapshot.connected = true;
    snapshot.name = pad.id.replace(/\([^)]*\)/g, '').trim() || 'Gamepad';

    // 1. Analog Stick Movement (Axes 0 & 1)
    let stickX = pad.axes[0] || 0;
    let stickY = pad.axes[1] || 0;
    const mag = Math.hypot(stickX, stickY);

    if (mag > this.DEADZONE) {
      // Smooth radial deadzone normalization
      const normalizedMag = Math.min(1.0, (mag - this.DEADZONE) / (1.0 - this.DEADZONE));
      snapshot.moveX = (stickX / mag) * normalizedMag;
      snapshot.moveY = (stickY / mag) * normalizedMag;
      snapshot.isMoving = true;
    }

    // 2. Buttons
    const btn = (idx: number) => {
      const b = pad!.buttons[idx];
      return !!(b && (typeof b === 'object' ? b.pressed : b === 1.0));
    };

    snapshot.buttonA = btn(0); // A / Cross
    snapshot.buttonB = btn(1); // B / Circle
    snapshot.buttonX = btn(2); // X / Square
    snapshot.buttonY = btn(3); // Y / Triangle
    snapshot.buttonSelect = btn(8); // Back / Share
    snapshot.buttonStart = btn(9); // Start / Options

    // D-Pad buttons
    snapshot.dpadUp = btn(12);
    snapshot.dpadDown = btn(13);
    snapshot.dpadLeft = btn(14);
    snapshot.dpadRight = btn(15);

    // If D-Pad is pressed, it can also drive movement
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

    // 3. Discrete Pulse Trigger for Menu Navigation
    const isJustPressed = (btnIdx: number) => {
      const current = btn(btnIdx);
      const prev = this.lastButtons[btnIdx] || false;
      return current && !prev;
    };

    snapshot.pressedConfirm = isJustPressed(0);
    snapshot.pressedCancel = isJustPressed(1);
    snapshot.pressedPause = isJustPressed(9);
    snapshot.pressedGrimoire = isJustPressed(8) || isJustPressed(2);

    // Menu Navigation Repeat Logic (Stick / D-pad)
    this.navRepeatTimer -= dt;
    const isNavUp = snapshot.dpadUp || stickY < -0.6;
    const isNavDown = snapshot.dpadDown || stickY > 0.6;
    const isNavLeft = snapshot.dpadLeft || stickX < -0.6;
    const isNavRight = snapshot.dpadRight || stickX > 0.6;

    if (this.navRepeatTimer <= 0) {
      if (isNavUp) {
        snapshot.navUp = true;
        this.navRepeatTimer = 0.22;
      } else if (isNavDown) {
        snapshot.navDown = true;
        this.navRepeatTimer = 0.22;
      } else if (isNavLeft) {
        snapshot.navLeft = true;
        this.navRepeatTimer = 0.22;
      } else if (isNavRight) {
        snapshot.navRight = true;
        this.navRepeatTimer = 0.22;
      }
    } else if (!isNavUp && !isNavDown && !isNavLeft && !isNavRight) {
      this.navRepeatTimer = 0;
    }

    // Save previous button states
    for (let i = 0; i < pad.buttons.length; i++) {
      this.lastButtons[i] = btn(i);
    }

    return snapshot;
  }
}

export const gamepad = new GamepadManager();
