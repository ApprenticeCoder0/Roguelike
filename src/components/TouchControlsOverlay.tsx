import React, { useEffect, useRef, useState } from 'react';
import { Flame, Hand, FlaskConical, Crown, Sparkles } from 'lucide-react';
import { applyAnalogDeadzoneAndSensitivity } from '../game/responsiveLayout';
import type { TouchControlsSettings } from '../game/uxSettings';

interface TouchControlsOverlayProps {
  visible: boolean;
  settings: TouchControlsSettings;
  mode: 'infinite' | 'dungeon';
  activeSkillName?: string;
  activeSkillCooldown: number;
  onMoveVector: (active: boolean, vx: number, vy: number) => void;
  onTriggerSkill: () => void;
  onInteract?: () => void;
  canInteractHint?: boolean;
  consumables?: Array<{ id: string; namePt: string; charges: number }>;
  onUseConsumable?: (index: number) => void;
  showContractsButton?: boolean;
  onOpenContracts?: () => void;
  showGodAscensionButton?: boolean;
  onTriggerGodAscension?: () => void;
}

interface StickVisualState {
  active: boolean;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
}

function pulseVibration(enabled: boolean, ms = 12) {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported vibration API
  }
}

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  visible,
  settings,
  mode,
  activeSkillName = 'Habilidade',
  activeSkillCooldown,
  onMoveVector,
  onTriggerSkill,
  onInteract,
  canInteractHint = false,
  consumables = [],
  onUseConsumable,
  showContractsButton = false,
  onOpenContracts,
  showGodAscensionButton = false,
  onTriggerGodAscension,
}) => {
  const stickZoneRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const stickOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickVisual, setStickVisual] = useState<StickVisualState>({
    active: false,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
  });

  const baseRadius = Math.round(52 * settings.size);
  const knobSize = Math.round(36 * settings.size);
  const skillBtnSize = Math.round(60 * settings.size);
  const secondaryBtnSize = Math.round(48 * settings.size);
  const stickOnRight = settings.handedness === 'left';

  useEffect(() => {
    if (!visible) {
      stickPointerIdRef.current = null;
      setStickVisual({ active: false, originX: 0, originY: 0, knobX: 0, knobY: 0 });
      onMoveVector(false, 0, 0);
    }
  }, [visible, onMoveVector]);

  useEffect(() => {
    return () => {
      onMoveVector(false, 0, 0);
    };
  }, [onMoveVector]);

  if (!visible) return null;

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const dx = clientX - stickOriginRef.current.x;
    const dy = clientY - stickOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(baseRadius, dist);
    const angle = Math.atan2(dy, dx);
    const knobDx = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const knobDy = dist > 0 ? Math.sin(angle) * clampedDist : 0;

    setStickVisual({
      active: true,
      originX: stickOriginRef.current.x,
      originY: stickOriginRef.current.y,
      knobX: stickOriginRef.current.x + knobDx,
      knobY: stickOriginRef.current.y + knobDy,
    });

    const vec = applyAnalogDeadzoneAndSensitivity(
      dx / Math.max(1, baseRadius),
      dy / Math.max(1, baseRadius),
      settings.deadzone,
      1.0
    );
    onMoveVector(true, vec.x, vec.y);
  };

  const releaseStick = (pointerId: number) => {
    if (stickPointerIdRef.current !== pointerId) return;
    stickPointerIdRef.current = null;
    setStickVisual((prev) => ({ ...prev, active: false }));
    onMoveVector(false, 0, 0);
  };

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore capture errors on synthetic pointers
    }
    stickPointerIdRef.current = e.pointerId;
    stickOriginRef.current = { x: e.clientX, y: e.clientY };
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    releaseStick(e.pointerId);
  };

  const skillReady = activeSkillCooldown <= 0.05;

  return (
    <div
      className="fixed inset-0 z-20 pointer-events-none select-none touch-action-pad"
      data-testid="touch-controls-overlay"
    >
      {/* Dynamic Thumbstick Capture Half (opposite side from action cluster) */}
      <div
        ref={stickZoneRef}
        onPointerDown={handleStickPointerDown}
        onPointerMove={handleStickPointerMove}
        onPointerUp={handleStickPointerUp}
        onPointerCancel={handleStickPointerUp}
        className={`pointer-events-auto touch-action-pad fixed top-16 sm:top-20 bottom-0 ${
          stickOnRight ? 'right-0 w-[48%]' : 'left-0 w-[48%]'
        }`}
        aria-label="Controle direcional virtual"
      >
        {/* Resting subtle guide cue when idle */}
        {!stickVisual.active && (
          <div
            className={`absolute flex items-center justify-center border-2 border-[#c89d54]/45 bg-[#120d0a]/45 pointer-events-none ${
              stickOnRight ? 'right-5 sm:right-8' : 'left-5 sm:left-8'
            }`}
            style={{
              width: baseRadius * 1.4,
              height: baseRadius * 1.4,
              bottom: 'max(1.25rem, calc(var(--safe-bottom) + var(--netlify-safe-bottom) + 0.5rem))',
              opacity: settings.opacity * 0.72,
              boxShadow: 'inset 0 0 0 2px rgba(9,7,5,0.65)',
            }}
          >
            <div
              className="border-2 border-[#f3d078]/60 bg-[#8f2622]/60"
              style={{ width: knobSize * 0.75, height: knobSize * 0.75 }}
            />
          </div>
        )}
      </div>

      {/* Active Dynamic Joystick Visual */}
      {stickVisual.active && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none"
          style={{
            left: stickVisual.originX - baseRadius,
            top: stickVisual.originY - baseRadius,
            width: baseRadius * 2,
            height: baseRadius * 2,
            opacity: settings.opacity,
          }}
        >
          <div
            className="w-full h-full border-2 border-[#c89d54] bg-[#140f0c]/65"
            style={{ boxShadow: 'inset 0 0 0 2px #090705' }}
          />
          <div
            className="absolute bg-[#8f2622] border-2 border-[#f3d078]"
            style={{
              width: knobSize,
              height: knobSize,
              left: baseRadius + (stickVisual.knobX - stickVisual.originX) - knobSize / 2,
              top: baseRadius + (stickVisual.knobY - stickVisual.originY) - knobSize / 2,
              boxShadow: '0 2px 0 #090705',
            }}
          />
        </div>
      )}

      {/* Action Buttons Cluster (opposite thumb from joystick) */}
      <div
        className={`fixed pointer-events-auto flex flex-col items-end gap-2 touch-action-pad ${
          stickOnRight
            ? 'left-3 sm:left-5 items-start'
            : 'right-3 sm:right-5 items-end'
        }`}
        style={{
          bottom: 'max(0.85rem, calc(var(--safe-bottom) + var(--netlify-safe-bottom) + 0.45rem))',
          opacity: settings.opacity,
        }}
      >
        {/* Contextual Rare / Class Action Row */}
        {(showGodAscensionButton || showContractsButton || consumables.length > 0) && (
          <div className="flex flex-wrap items-center gap-2">
            {showGodAscensionButton && onTriggerGodAscension && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  pulseVibration(settings.vibration, 20);
                  onTriggerGodAscension();
                }}
                style={{ minWidth: secondaryBtnSize, minHeight: secondaryBtnSize }}
                className="px-2.5 py-1.5 bg-[#4f1412] border-2 border-[#f3d078] text-[#fff8eb] font-pixel-ui text-[10px] flex items-center gap-1 cursor-pointer active:translate-y-0.5"
                title="Ascender para Deus"
              >
                <Crown className="w-4 h-4 text-[#f3d078]" />
                <span>ASCENDER</span>
              </button>
            )}

            {showContractsButton && onOpenContracts && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  pulseVibration(settings.vibration, 10);
                  onOpenContracts();
                }}
                style={{ minWidth: secondaryBtnSize, minHeight: secondaryBtnSize }}
                className="px-2.5 py-1.5 bg-[#1b1224]/90 border-2 border-[#a855f7] text-[#e9d5ff] font-pixel-ui text-[10px] flex items-center gap-1 cursor-pointer active:translate-y-0.5"
                title="Contratos Espirituais"
              >
                <Sparkles className="w-4 h-4 text-[#c084fc]" />
                <span>ESPÍRITOS</span>
              </button>
            )}

            {mode === 'dungeon' &&
              onUseConsumable &&
              consumables.slice(0, 2).map((c, idx) => (
                <button
                  key={`${c.id}_${idx}`}
                  type="button"
                  disabled={c.charges <= 0}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (c.charges > 0) {
                      pulseVibration(settings.vibration, 10);
                      onUseConsumable(idx);
                    }
                  }}
                  style={{ minWidth: secondaryBtnSize, minHeight: secondaryBtnSize }}
                  className="px-2 py-1 bg-[#14100d]/90 border-2 border-[#c89d54] disabled:opacity-40 text-[#f3d078] font-pixel-ui text-[10px] flex items-center gap-1 cursor-pointer active:translate-y-0.5"
                  title={c.namePt}
                >
                  <FlaskConical className="w-4 h-4 text-[#7ac78f]" />
                  <span className="tabular-nums">x{c.charges}</span>
                </button>
              ))}
          </div>
        )}

        {/* Primary Action Row */}
        <div className="flex items-end gap-2.5">
          {mode === 'dungeon' && onInteract && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                pulseVibration(settings.vibration, 12);
                onInteract();
              }}
              style={{ width: secondaryBtnSize, height: secondaryBtnSize }}
              className={`border-2 flex flex-col items-center justify-center font-pixel-ui text-[9px] cursor-pointer active:translate-y-0.5 ${
                canInteractHint
                  ? 'bg-[#3b2914]/95 border-[#f3d078] text-[#fff8eb]'
                  : 'bg-[#17120e]/85 border-[#6e5644] text-[#c7b8a0]'
              }`}
              title="Interagir com Altar / Baú"
              aria-label="Interagir"
            >
              <Hand className="w-4 h-4 mb-0.5" />
              <span>USAR</span>
            </button>
          )}

          {/* Active Class Skill Primary Touch Trigger */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (skillReady) pulseVibration(settings.vibration, 16);
              onTriggerSkill();
            }}
            style={{
              width: skillBtnSize,
              height: skillBtnSize,
              boxShadow: skillReady
                ? 'inset 0 2px 0 #c43c35, 0 4px 0 #050403'
                : 'inset 0 2px 0 #2b211a, 0 4px 0 #050403',
            }}
            className={`border-2 flex flex-col items-center justify-center font-pixel-ui cursor-pointer active:translate-y-0.5 transition-colors ${
              skillReady
                ? 'bg-[#6b1a17]/95 border-[#f3d078] text-[#fff8eb]'
                : 'bg-[#14100d]/85 border-[#4d3b2d] text-[#9e8f7a]'
            }`}
            title={activeSkillName}
            aria-label={`Ativar ${activeSkillName}`}
          >
            {skillReady ? (
              <>
                <Flame className="w-5 h-5 text-[#f3d078]" />
                <span className="text-[9px] tracking-wider mt-0.5">SKILL</span>
              </>
            ) : (
              <span className="font-pixel-display text-xs tabular-nums text-[#e8dcc8]">
                {Math.ceil(activeSkillCooldown)}s
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
