import React, { useState, useEffect, useRef } from 'react';
import { UpgradeOption } from '../game/types';
import { sound } from '../game/audio';
import { gamepad } from '../game/gamepad';
import type { InputMode } from '../game/uxSettings';
import {
  OrnamentalDivider,
  PixelCornerBrackets,
  PixelCrownIcon,
  PixelSpellGlyph,
} from './grimoire/AbyssalPrimitives';

interface LevelUpModalProps {
  level: number;
  options: UpgradeOption[];
  inputMode?: InputMode;
  onSelect: (option: UpgradeOption) => void;
  onEmptyFallback?: () => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  level,
  options,
  inputMode = 'keyboard',
  onSelect,
  onEmptyFallback,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedIndexRef = useRef(0);
  const optionsRef = useRef(options);
  const onSelectRef = useRef(onSelect);
  const submittedRef = useRef(false);
  const emptyHandledRef = useRef(false);

  useEffect(() => {
    selectedIndexRef.current = selectedIndex;
  }, [selectedIndex]);

  useEffect(() => {
    optionsRef.current = options;
    submittedRef.current = false;
    emptyHandledRef.current = false;
    if (selectedIndexRef.current >= options.length) {
      setSelectedIndex(0);
      selectedIndexRef.current = 0;
    }
    if (options.length === 0 && !emptyHandledRef.current) {
      emptyHandledRef.current = true;
      onEmptyFallback?.();
    }
  }, [options, level, onEmptyFallback]);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let animId: number;

    const pollGamepad = () => {
      const state = gamepad.poll(0.016);
      const opts = optionsRef.current;
      if (state.connected && opts.length > 0) {
        if (state.navLeft || state.navUp) {
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : opts.length - 1));
          sound.playHit();
        } else if (state.navRight || state.navDown) {
          setSelectedIndex((prev) => (prev < opts.length - 1 ? prev + 1 : 0));
          sound.playHit();
        } else if (state.pressedConfirm) {
          const chosen = opts[selectedIndexRef.current];
          if (chosen && !submittedRef.current) {
            submittedRef.current = true;
            sound.playPowerup();
            onSelectRef.current(chosen);
            return;
          }
        }
      }
      animId = requestAnimationFrame(pollGamepad);
    };

    animId = requestAnimationFrame(pollGamepad);

    const handleKeyDown = (e: KeyboardEvent) => {
      const opts = optionsRef.current;
      if (e.key >= '1' && e.key <= '4') {
        const idx = parseInt(e.key, 10) - 1;
        if (opts[idx] && !submittedRef.current) {
          submittedRef.current = true;
          e.preventDefault();
          sound.playPowerup();
          onSelectRef.current(opts[idx]);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'a' || e.key === 'A') {
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : Math.max(0, opts.length - 1)));
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'd' || e.key === 'D') {
        setSelectedIndex((prev) => (prev < opts.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const chosen = opts[selectedIndexRef.current];
        if (chosen && !submittedRef.current) {
          submittedRef.current = true;
          sound.playPowerup();
          onSelectRef.current(chosen);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const getRarityStyle = (opt: UpgradeOption) => {
    if (opt.type === 'fusion') {
      return {
        label: 'Fusão Cataclísmica',
        boxClass: 'grimoire-folio bg-[#211509]',
        ribbonClass: 'bg-[#c89d54] text-[#090705]',
        tone: 'gold' as const,
      };
    }
    if (opt.type === 'arcane_infusion') {
      return {
        label: 'Infusão Arcana',
        boxClass: 'grimoire-folio-crimson bg-[#1e0d0c]',
        ribbonClass: 'bg-[#8f2622] text-[#fff5e4]',
        tone: 'crimson' as const,
      };
    }
    if (opt.isLegendary) {
      return {
        label: 'Lendário',
        boxClass: 'grimoire-folio bg-[#1c150a]',
        ribbonClass: 'bg-[#f3d078] text-[#090705]',
        tone: 'gold' as const,
      };
    }
    if (opt.type === 'passive_magic') {
      return {
        label: 'Magia Passiva',
        boxClass: 'grimoire-folio border-[#4e9a67] bg-[#0e1912]',
        ribbonClass: 'bg-[#4e9a67] text-[#090705]',
        tone: 'iron' as const,
      };
    }
    if (opt.levelBadge?.includes('MAX')) {
      return {
        label: 'Maestria',
        boxClass: 'grimoire-folio border-[#4e9a67] bg-[#101c13]',
        ribbonClass: 'bg-[#4e9a67] text-[#090705]',
        tone: 'iron' as const,
      };
    }
    if (opt.type === 'new_spell') {
      return {
        label: 'Nova Magia',
        boxClass: 'grimoire-folio border-[#c89d54] bg-[#17120e]',
        ribbonClass: 'bg-[#362920] text-[#f3d078]',
        tone: 'gold' as const,
      };
    }
    return {
      label: 'Dádiva Arcana',
      boxClass: 'grimoire-folio border-[#4d3b2d] bg-[#14100d]',
      ribbonClass: 'bg-[#231b15] text-[#e8dcc8]',
      tone: 'iron' as const,
    };
  };

  const controlHint =
    inputMode === 'gamepad'
      ? 'Escolha uma dádiva arcana · D-Pad para mover · [A / ✕] para selar'
      : inputMode === 'touch'
      ? 'Toque em uma carta abaixo para selar sua dádiva arcana'
      : `Escolha uma dádiva arcana · Teclas [1-${options.length}], Setas ou Clique`;

  if (options.length === 0) {
    return null;
  }

  return (
    <div
      data-gamepad-self-handled="true"
      data-testid="levelup-modal"
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop sm:p-5 bg-[#070504]/90 select-none overflow-hidden"
    >
      <div className="relative w-full max-w-6xl flex flex-col items-center max-h-full min-h-0 overflow-y-auto overflow-x-hidden touch-scroll-y py-1 sm:py-2 px-0.5">
        {/* Ornate Dark Fantasy Level Up Header */}
        <div className="levelup-header flex flex-col items-center mb-2 sm:mb-5 w-full max-w-md px-1 shrink-0">
          <div className="hidden sm:block w-full mb-1.5 landscape-compact-hide">
            <OrnamentalDivider label="Despertar Arcano" />
          </div>

          <div className="levelup-title-box grimoire-folio px-5 sm:px-7 py-2 sm:py-3 relative max-w-full">
            <PixelCornerBrackets tone="gold" />
            <h2
              className="font-pixel-display text-xs sm:text-xl text-[#f3d078] text-center leading-snug break-words"
              style={{ textShadow: '3px 3px 0 #3d110e' }}
            >
              LEVEL UP! [ {level} ]
            </h2>
          </div>

          <p className="levelup-hint landscape-compact-hide font-pixel text-sm sm:text-xl text-[#c4b59e] mt-2.5 sm:mt-3 text-center leading-tight break-words max-w-full">
            {controlHint}
          </p>
        </div>

        {/* Relic / Grimoire Tarot Cards Grid */}
        <div
          data-count={options.length}
          className={`levelup-cards-grid grid grid-cols-1 sm:grid-cols-2 ${
            options.length >= 4 ? 'lg:grid-cols-4' : 'md:grid-cols-3'
          } gap-2 sm:gap-3.5 w-full min-w-0`}
        >
          {options.map((opt, idx) => {
            const rarity = getRarityStyle(opt);
            const isFusion = opt.type === 'fusion';
            const isSelected = selectedIndex === idx;
            const formattedBadge = opt.levelBadge ? opt.levelBadge.replace(/→/g, '▸') : '';

            return (
              <button
                key={idx}
                type="button"
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => {
                  if (submittedRef.current) return;
                  submittedRef.current = true;
                  sound.playPowerup();
                  onSelect(opt);
                }}
                className={`levelup-card group relative text-left p-2.5 sm:p-5 sm:flex sm:flex-col sm:justify-between cursor-pointer transition-transform duration-75 min-w-0 max-w-full ${rarity.boxClass} ${
                  isSelected ? 'ring-2 ring-[#f3d078] -translate-y-0.5' : 'opacity-95 hover:opacity-100'
                }`}
              >
                <PixelCornerBrackets tone={rarity.tone} />

                {/* Rarity Ribbon + Mobile Level Badge + Key Hint */}
                <div className="levelup-card-top w-full flex flex-wrap items-center justify-between pb-1 sm:pb-2 border-b sm:border-b-2 border-[#2a2018] mb-0.5 sm:mb-3 gap-1">
                  <div className="flex flex-wrap items-center gap-1 min-w-0">
                    <span className={`px-1.5 sm:px-2 py-0.5 font-pixel-ui text-[9px] sm:text-[10px] font-bold border border-[#090705] truncate max-w-full ${rarity.ribbonClass}`}>
                      {rarity.label}
                    </span>
                    {formattedBadge && (
                      <span className="sm:hidden px-1.5 py-0.5 bg-[#0b0806] border border-[#4d3b2d] font-pixel-ui text-[9px] font-bold text-[#f3d078] whitespace-nowrap">
                        {formattedBadge.replace(/^PASSIVE\s+/i, '')}
                      </span>
                    )}
                  </div>

                  <span
                    className={`px-1.5 sm:px-2 py-0.5 font-pixel-ui text-[10px] sm:text-xs font-bold border-2 shrink-0 ${
                      isSelected
                        ? 'bg-[#c89d54] text-[#090705] border-[#f3d078]'
                        : 'bg-[#0b0806] border-[#4d3b2d] text-[#9e8f7a]'
                    }`}
                  >
                    [{idx + 1}]
                  </span>
                </div>

                {/* Sanctum Alcove Spell Medallion */}
                <div className="levelup-card-media flex flex-col items-center justify-center sm:my-2 gap-1 sm:gap-0">
                  <div className="levelup-card-alcove w-11 h-11 sm:w-16 sm:h-16 sanctum-alcove flex items-center justify-center relative shrink-0">
                    <PixelSpellGlyph
                      kind={opt.icon || opt.title}
                      className="w-6 h-6 sm:w-8 sm:h-8"
                    />
                    {isFusion && (
                      <PixelCrownIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 absolute -top-1.5 -right-1.5 sm:-top-2 sm:-right-2" />
                    )}
                  </div>

                  {formattedBadge && (
                    <span className="levelup-card-level hidden sm:inline-block sm:mt-2 px-1.5 sm:px-2.5 py-0.5 bg-[#0b0806] border border-[#4d3b2d] font-pixel-ui text-[9px] sm:text-[11px] font-bold text-[#f3d078] text-center max-w-full truncate">
                      {formattedBadge}
                    </span>
                  )}
                </div>

                {/* Card Title & Parchment Description */}
                <div className="levelup-card-body w-full text-left sm:text-center sm:my-2 min-w-0">
                  <h3 className={`font-pixel-ui text-xs sm:text-base font-bold leading-snug mb-0.5 sm:mb-1 ${isFusion ? 'text-[#f3d078]' : 'text-[#e8dcc8]'}`}>
                    {opt.titlePt || opt.title}
                  </h3>
                  <span className="levelup-card-title-sub hidden sm:block font-pixel text-sm sm:text-base text-[#9e8f7a] mb-1 leading-none">
                    {opt.title}
                  </span>

                  <p className="levelup-card-desc font-pixel text-[15px] sm:text-lg text-[#d4c3aa] leading-tight sm:leading-snug sm:min-h-[36px] line-clamp-3 sm:line-clamp-none">
                    {opt.description}
                  </p>
                </div>

                {/* Bottom Action Strip */}
                <div className="levelup-card-footer hidden sm:flex w-full mt-1.5 pt-2 border-t-2 border-[#2a2018] items-center justify-center">
                  <span className="font-pixel-ui text-xs font-bold text-[#c89d54] group-hover:text-[#f3d078]">
                    Selar Dádiva
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
