import React, { useState, useEffect } from 'react';
import { UpgradeOption } from '../game/types';
import { sound } from '../game/audio';
import { gamepad } from '../game/gamepad';
import {
  OrnamentalDivider,
  PixelCornerBrackets,
  PixelCrownIcon,
  PixelSpellGlyph,
} from './grimoire/AbyssalPrimitives';

interface LevelUpModalProps {
  level: number;
  options: UpgradeOption[];
  onSelect: (option: UpgradeOption) => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({ level, options, onSelect }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    let animId: number;

    const pollGamepad = () => {
      const state = gamepad.poll(0.016);
      if (state.connected) {
        if (state.navLeft || state.navUp) {
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : options.length - 1));
          sound.playHit();
        } else if (state.navRight || state.navDown) {
          setSelectedIndex((prev) => (prev < options.length - 1 ? prev + 1 : 0));
          sound.playHit();
        } else if (state.pressedConfirm) {
          if (options[selectedIndex]) {
            sound.playPowerup();
            onSelect(options[selectedIndex]);
            return;
          }
        }
      }
      animId = requestAnimationFrame(pollGamepad);
    };

    animId = requestAnimationFrame(pollGamepad);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '4') {
        const idx = parseInt(e.key, 10) - 1;
        if (options[idx]) {
          sound.playPowerup();
          onSelect(options[idx]);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : options.length - 1));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setSelectedIndex((prev) => (prev < options.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (options[selectedIndex]) {
          sound.playPowerup();
          onSelect(options[selectedIndex]);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [options, selectedIndex, onSelect]);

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

  return (
    <div
      data-gamepad-self-handled="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-[#070504]/90 select-none overflow-hidden"
    >
      <div className="relative w-full max-w-6xl flex flex-col items-center max-h-[96dvh] overflow-y-auto overflow-x-hidden touch-pan-y overscroll-contain py-2">
        {/* Ornate Dark Fantasy Level Up Header */}
        <div className="flex flex-col items-center mb-4 sm:mb-6 w-full max-w-md px-1">
          <div className="w-full mb-2">
            <OrnamentalDivider label="Despertar Arcano" />
          </div>

          <div className="grimoire-folio px-4 sm:px-7 py-2.5 sm:py-3 relative max-w-full">
            <PixelCornerBrackets tone="gold" />
            <h2
              className="font-pixel-display text-base sm:text-xl text-[#f3d078] text-center leading-snug break-words"
              style={{ textShadow: '3px 3px 0 #3d110e' }}
            >
              LEVEL UP! [ {level} ]
            </h2>
          </div>

          <p className="font-pixel text-base sm:text-xl text-[#c4b59e] mt-2 text-center break-words max-w-full">
            Escolha uma dádiva arcana · Teclas [1-{options.length}] ou D-Pad / [A]
          </p>
        </div>

        {/* Relic / Grimoire Tarot Cards Grid */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            options.length >= 4 ? 'lg:grid-cols-4' : 'md:grid-cols-3'
          } gap-3 sm:gap-3.5 w-full min-w-0`}
        >
          {options.map((opt, idx) => {
            const rarity = getRarityStyle(opt);
            const isFusion = opt.type === 'fusion';
            const isSelected = selectedIndex === idx;

            return (
              <button
                key={idx}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => {
                  sound.playPowerup();
                  onSelect(opt);
                }}
                className={`group relative text-left p-3.5 sm:p-5 flex flex-col justify-between cursor-pointer transition-transform duration-75 min-w-0 max-w-full ${rarity.boxClass} ${
                  isSelected ? 'ring-2 ring-[#f3d078] -translate-y-0.5' : 'opacity-95 hover:opacity-100'
                }`}
              >
                <PixelCornerBrackets tone={rarity.tone} />

                {/* Rarity Ribbon + Key Hint */}
                <div className="w-full flex flex-wrap items-center justify-between pb-2.5 border-b-2 border-[#2a2018] mb-3 gap-1.5">
                  <span className={`px-2 py-0.5 font-pixel-ui text-[10px] font-bold border border-[#090705] ${rarity.ribbonClass}`}>
                    {rarity.label}
                  </span>

                  <span
                    className={`px-2 py-0.5 font-pixel-ui text-xs font-bold border-2 shrink-0 ${
                      isSelected
                        ? 'bg-[#c89d54] text-[#090705] border-[#f3d078]'
                        : 'bg-[#0b0806] border-[#4d3b2d] text-[#9e8f7a]'
                    }`}
                  >
                    [{idx + 1}]
                  </span>
                </div>

                {/* Sanctum Alcove Spell Medallion */}
                <div className="flex flex-col items-center justify-center my-2">
                  <div className="w-16 h-16 sanctum-alcove flex items-center justify-center relative">
                    <PixelSpellGlyph
                      kind={opt.icon || opt.title}
                      className="w-8 h-8"
                    />
                    {isFusion && (
                      <PixelCrownIcon className="w-4 h-4 absolute -top-2 -right-2" />
                    )}
                  </div>

                  {opt.levelBadge && (
                    <span className="mt-2.5 px-2.5 py-0.5 bg-[#0b0806] border border-[#4d3b2d] font-pixel-ui text-[11px] font-bold text-[#f3d078] text-center">
                      {opt.levelBadge.replace(/→/g, '▸')}
                    </span>
                  )}
                </div>

                {/* Card Title & Parchment Description */}
                <div className="w-full text-center my-2">
                  <h3 className={`font-pixel-ui text-sm sm:text-base font-bold leading-snug mb-1 ${isFusion ? 'text-[#f3d078]' : 'text-[#e8dcc8]'}`}>
                    {opt.titlePt || opt.title}
                  </h3>
                  <span className="font-pixel text-base text-[#9e8f7a] block mb-1.5 leading-none">
                    {opt.title}
                  </span>

                  <p className="font-pixel text-lg text-[#d4c3aa] leading-snug min-h-[44px]">
                    {opt.description}
                  </p>
                </div>

                {/* Bottom Action Strip */}
                <div className="w-full mt-2 pt-2.5 border-t-2 border-[#2a2018] flex items-center justify-center">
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
