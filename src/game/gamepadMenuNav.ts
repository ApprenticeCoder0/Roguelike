import { GamepadManager } from './gamepad';
import { sound } from './audio';

type Direction = 'up' | 'down' | 'left' | 'right';

function isElementVisible(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled')) return false;
  if (el.getAttribute('aria-disabled') === 'true') return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 4 && rect.height > 4;
}

function findActiveModalRoot(): HTMLElement | null {
  const dialogs = Array.from(
    document.querySelectorAll<HTMLElement>('[role="dialog"], [data-gamepad-modal="true"]')
  ).filter((el) => isElementVisible(el));
  if (dialogs.length > 0) {
    return dialogs[dialogs.length - 1];
  }
  // Fallback for fixed full-screen overlays (TitleScreen, PauseModal, GameOverModal, etc.)
  const overlays = Array.from(
    document.querySelectorAll<HTMLElement>('div.fixed.inset-0')
  ).filter((el) => {
    if (!isElementVisible(el)) return false;
    const cls = el.className || '';
    return !cls.includes('pointer-events-none');
  });
  return overlays.length > 0 ? overlays[overlays.length - 1] : null;
}

function getFocusableElements(root: HTMLElement): HTMLElement[] {
  const candidates = Array.from(
    root.querySelectorAll<HTMLElement>(
      'button, [role="switch"], [role="tab"], input[type="range"], a[href], select'
    )
  );
  return candidates.filter((el) => isElementVisible(el));
}

function pickNextElement(
  elements: HTMLElement[],
  current: HTMLElement | null,
  dir: Direction
): HTMLElement | null {
  if (elements.length === 0) return null;
  if (!current || !elements.includes(current)) {
    return elements[0];
  }

  const curRect = current.getBoundingClientRect();
  const cx = curRect.left + curRect.width / 2;
  const cy = curRect.top + curRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of elements) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const ex = r.left + r.width / 2;
    const ey = r.top + r.height / 2;
    const dx = ex - cx;
    const dy = ey - cy;

    let valid = false;
    let primary = 0;
    let perp = 0;

    if (dir === 'up' && dy < -8) {
      valid = true;
      primary = -dy;
      perp = Math.abs(dx);
    } else if (dir === 'down' && dy > 8) {
      valid = true;
      primary = dy;
      perp = Math.abs(dx);
    } else if (dir === 'left' && dx < -8) {
      valid = true;
      primary = -dx;
      perp = Math.abs(dy);
    } else if (dir === 'right' && dx > 8) {
      valid = true;
      primary = dx;
      perp = Math.abs(dy);
    }

    if (!valid) continue;
    const score = primary + perp * 2.2;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  if (best) return best;

  const idx = elements.indexOf(current);
  if (dir === 'down' || dir === 'right') {
    return elements[(idx + 1) % elements.length];
  }
  return elements[(idx - 1 + elements.length) % elements.length];
}

function stepRangeInput(input: HTMLInputElement, delta: number) {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const step = Math.max(1, Number(input.step || 1)) * 5;
  const current = Number(input.value || 0);
  const next = Math.max(min, Math.min(max, current + delta * step));
  if (next === current) return;

  const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  if (valueSetter) {
    valueSetter.call(input, String(next));
  } else {
    input.value = String(next);
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

export function startGamepadMenuNavigation(options?: {
  onResumePaused?: () => void;
}): () => void {
  const manager = new GamepadManager();
  let focusedEl: HTMLElement | null = null;
  let lastTime = performance.now();
  let rafId: number | null = null;

  const clearFocusRing = () => {
    if (focusedEl) {
      focusedEl.classList.remove('gamepad-focus');
      focusedEl = null;
    }
    document.querySelectorAll('.gamepad-focus').forEach((el) => el.classList.remove('gamepad-focus'));
  };

  const setFocus = (next: HTMLElement | null) => {
    if (focusedEl && focusedEl !== next) {
      focusedEl.classList.remove('gamepad-focus');
    }
    focusedEl = next;
    if (focusedEl) {
      focusedEl.classList.add('gamepad-focus');
      focusedEl.focus({ preventScroll: true });
      focusedEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
    lastTime = now;

    const pad = manager.poll(dt);
    const modalRoot = findActiveModalRoot();
    const isPlayingState = document.body.dataset.state === 'playing';
    const selfHandled = Boolean(document.querySelector('[data-gamepad-self-handled="true"]'));

    if (!pad.connected || (isPlayingState && !modalRoot) || selfHandled) {
      if (focusedEl) clearFocusRing();
      rafId = requestAnimationFrame(tick);
      return;
    }

    const scopeRoot = modalRoot || document.body;
    const focusables = getFocusableElements(scopeRoot);
    if (focusedEl && !focusables.includes(focusedEl)) {
      clearFocusRing();
    }

    // L1 / R1 cycles tabs inside the active modal
    if (pad.pressedL1 || pad.pressedR1) {
      const tabs = Array.from(scopeRoot.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
        isElementVisible
      );
      if (tabs.length > 1) {
        const activeIdx = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
        const baseIdx = activeIdx >= 0 ? activeIdx : 0;
        const nextIdx = pad.pressedR1
          ? (baseIdx + 1) % tabs.length
          : (baseIdx - 1 + tabs.length) % tabs.length;
        sound.playUiTick('tab');
        tabs[nextIdx].click();
        setFocus(tabs[nextIdx]);
      }
    }

    // Right Stick smooth scroll inside scrollable folio containers
    if (Math.abs(pad.ry) > 0.25) {
      const scrollables = Array.from(
        scopeRoot.querySelectorAll<HTMLElement>('.overflow-y-auto')
      ).filter(isElementVisible);
      const targetScroll =
        scrollables.find((el) => el.scrollHeight > el.clientHeight + 8) || scrollables[0];
      if (targetScroll) {
        targetScroll.scrollTop += pad.ry * 480 * dt;
      }
    }

    // Start button resumes when on Pause screen with no sub-modal
    if (pad.pressedPause && document.body.dataset.state === 'paused' && options?.onResumePaused) {
      const topDialog = document.querySelectorAll('[role="dialog"]').length;
      if (topDialog <= 1) {
        options.onResumePaused();
        rafId = requestAnimationFrame(tick);
        return;
      }
    }

    // Directional navigation (Left/Right adjusts focused range slider if active!)
    if (
      focusedEl instanceof HTMLInputElement &&
      focusedEl.type === 'range' &&
      (pad.navLeft || pad.navRight)
    ) {
      stepRangeInput(focusedEl, pad.navRight ? 1 : -1);
    } else if (pad.navUp || pad.navDown || pad.navLeft || pad.navRight) {
      const dir: Direction = pad.navUp
        ? 'up'
        : pad.navDown
        ? 'down'
        : pad.navLeft
        ? 'left'
        : 'right';
      const next = pickNextElement(focusables, focusedEl, dir);
      if (next && next !== focusedEl) {
        sound.playUiTick('select');
        setFocus(next);
      }
    }

    if (pad.pressedConfirm) {
      const target = focusedEl && focusables.includes(focusedEl) ? focusedEl : focusables[0];
      if (target) {
        setFocus(target);
        target.click();
      }
    } else if (pad.pressedCancel) {
      const closeBtn = scopeRoot.querySelector<HTMLElement>(
        '[aria-label*="Fechar"], [aria-label*="Voltar"], [aria-label*="Close"]'
      );
      if (closeBtn && isElementVisible(closeBtn)) {
        closeBtn.click();
      } else {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      }
    }

    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);

  return () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    clearFocusRing();
  };
}
