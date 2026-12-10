import React, { useEffect, useState, useCallback } from 'react';
import type { BossDialogueLine } from './GodHandCutsceneModal';
import { sound } from '../game/audio';

interface BossDialogueBannerProps {
  lines: BossDialogueLine[];
  onComplete: () => void;
}

export const BossDialogueBanner: React.FC<BossDialogueBannerProps> = ({ lines, onComplete }) => {
  const [idx, setIdx] = useState(0);
  const [typedChars, setTypedChars] = useState(0);

  const safeLines = lines.length > 0 ? lines : [{ speaker: 'SOLARIS ECLIPSE', text: '...' }];
  const current = safeLines[idx] || safeLines[safeLines.length - 1];
  const isTyping = typedChars < current.text.length;
  const isPhase2 = current.speaker.includes('FASE II');

  useEffect(() => {
    setIdx(0);
    setTypedChars(0);
  }, [lines]);

  useEffect(() => {
    if (typedChars >= current.text.length) return;
    const timer = window.setTimeout(() => {
      setTypedChars((c) => {
        const next = c + 1;
        if (next % 4 === 0) {
          sound.playUiTick('slider');
        }
        return next;
      });
    }, 20);
    return () => window.clearTimeout(timer);
  }, [typedChars, current.text.length]);

  const handleAdvance = useCallback(() => {
    if (isTyping) {
      setTypedChars(current.text.length);
      return;
    }
    sound.playUiTick('select');
    if (idx < safeLines.length - 1) {
      setIdx((i) => i + 1);
      setTypedChars(0);
    } else {
      onComplete();
    }
  }, [isTyping, current.text.length, idx, safeLines.length, onComplete]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        sound.playUiTick('cancel');
        onComplete();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleAdvance, onComplete]);

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[85] safe-hud-bottom sm:pb-6 pt-3 px-3 sm:px-6 bg-gradient-to-t from-[#050307] via-[#09050b]/95 to-transparent pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Diálogo de Chefe"
      data-testid="boss-dialogue-banner"
    >
      <div className="max-w-3xl mx-auto">
        <div
          className={`p-4 sm:p-5 border-2 shadow-2xl ${
            isPhase2
              ? 'bg-[#1f0a12] border-[#ff387d]'
              : 'bg-[#16100d] border-[#ffe46b]'
          }`}
        >
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`font-pixel-title text-xs sm:text-sm tracking-wider uppercase truncate ${
                  isPhase2 ? 'text-[#ff387d]' : 'text-[#ffe46b]'
                }`}
              >
                {current.speaker}
              </span>
              <span className="font-pixel text-sm text-[#c7b8a0] whitespace-nowrap shrink-0">
                {idx + 1}/{safeLines.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playUiTick('cancel');
                onComplete();
              }}
              className="px-2.5 py-1 bg-[#261a14] border border-[#c89d54] text-[#f3d078] hover:bg-[#36251c] font-pixel-title text-[10px] uppercase cursor-pointer whitespace-nowrap shrink-0"
            >
              [ESC] PULAR
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdvance}
            className="w-full text-left cursor-pointer focus-visible:outline-none"
          >
            <p className="font-pixel text-xl sm:text-2xl text-[#f7efe4] leading-snug min-h-[2.8rem]">
              {current.text.slice(0, typedChars)}
            </p>
            <div className="mt-2 text-right font-pixel text-sm text-[#c7b8a0]">
              Clique ou pressione [ESPAÇO] para continuar
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
