import React from 'react';
import { RunSummary, SubjectId, ClassId } from '../game/types';
import { BASE_SPELLS } from '../game/spells';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';
import {
  GrimoireFolio,
  OrnamentalDivider,
  PixelChestIcon,
  PixelClockIcon,
  PixelCrownIcon,
  PixelSkullIcon,
  PixelSpellGlyph,
  PixelSwordIcon,
  SealPrimaryButton,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface GameOverModalProps {
  summary: RunSummary;
  subject?: SubjectId;
  charClass?: ClassId;
  onRestart: () => void;
  onHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  subject = 'human',
  charClass = 'wizard',
  onRestart,
  onHome,
}) => {
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <GrimoireFolio
      title="Você Pereceu"
      subtitle="Sua centelha arcana foi reivindicada pelo Abismo"
      icon={<PixelSkullIcon className="w-6 h-6" color="#c43c35" />}
      variant="crimson"
      maxWidthClass="max-w-xl"
    >
      <div className="flex flex-col items-center text-center overflow-y-auto pr-1">
        {/* Fallen Vessel Sanctum Memorial Pedestal */}
        <div className="relative mb-4 mt-1">
          <div className="w-24 h-24 sanctum-alcove !border-[#82221e] flex items-center justify-center relative">
            <PixelCharacterPortrait
              subject={subject}
              charClass={charClass}
              size={68}
              animated={false}
            />
            <div
              aria-hidden="true"
              className="absolute bottom-0 inset-x-0 h-1 bg-[#8f2622] border-t border-[#c89d54]"
            />
          </div>
          <div className="absolute -bottom-2 -right-2 bg-[#17120e] border-2 border-[#c89d54] p-1">
            <PixelSkullIcon className="w-4 h-4" color="#c43c35" />
          </div>
        </div>

        {summary.sandboxTainted && (
          <div
            data-testid="sandbox-tainted-banner"
            className="w-full mb-3 px-3 py-2 bg-[#2a1510] border border-[#d98a4e] text-[#f3d078] font-pixel text-base leading-snug text-center"
          >
            Partida em Modo Sandbox QA / Deus dos Guardiões — não contabilizada no Ranking Global nem em conquistas.
          </div>
        )}

        {/* Engraved Memorial Stats Ledger */}
        <div className="w-full instrument-bar grid grid-cols-2 sm:grid-cols-4 divide-x divide-y divide-[#241b15] mb-4">
          <div className="p-2.5 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelClockIcon className="w-3 h-3" /> Tempo
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#e8dcc8] tabular-nums">
              {formatTime(summary.survivedTime)}
            </span>
          </div>

          <div className="p-2.5 flex flex-col items-center">
            <span className="font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">Onda</span>
            <span className="font-pixel-ui text-sm font-bold text-[#f3d078] tabular-nums">
              {summary.waveReached}
            </span>
          </div>

          <div className="p-2.5 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelSkullIcon className="w-3 h-3" color="#c43c35" /> Abates
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#f3d078] tabular-nums">
              {summary.enemiesSlain}
            </span>
          </div>

          <div className="p-2.5 flex flex-col items-center">
            <span className="font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">Nível</span>
            <span className="font-pixel-ui text-sm font-bold text-[#7ac78f] tabular-nums">
              Lv.{summary.levelReached}
            </span>
          </div>

          <div className="p-2.5 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelCrownIcon className="w-3 h-3" color="#ef4444" /> Chefes
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#e8dcc8] tabular-nums">
              {summary.bossesSlain}
            </span>
          </div>

          <div className="p-2.5 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelChestIcon className="w-3 h-3" /> Baús
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#f3d078] tabular-nums">
              {summary.chestsOpened}
            </span>
          </div>

          <div className="p-2.5 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelSwordIcon className="w-3 h-3" /> Eclipses
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#c084fc] tabular-nums">
              {summary.deathWavesSurvived}
            </span>
          </div>

          <div className="p-2.5 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelSpellGlyph kind="fire" className="w-3 h-3" /> Dano
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#c43c35] tabular-nums">
              {Math.round(summary.totalDamage)}
            </span>
          </div>
        </div>

        {/* Magics Wielded */}
        {summary.activeSpells.length > 0 && (
          <div className="w-full mb-4 text-left">
            <span className="font-pixel-ui text-xs font-bold text-[#c4b59e] block mb-2">
              Arsenal Arcano ({summary.activeSpells.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {summary.activeSpells.map((s) => {
                const def = BASE_SPELLS[s.id];
                return (
                  <span
                    key={s.id}
                    className={`px-2 py-0.5 font-pixel text-base border flex items-center gap-1.5 ${
                      def?.isFusion
                        ? 'bg-[#241911] text-[#f3d078] border-[#c89d54]'
                        : 'bg-[#0b0806] text-[#e8dcc8] border-[#33271e]'
                    }`}
                  >
                    <PixelSpellGlyph
                      kind={def?.tag || def?.icon || 'arcane'}
                      color={def?.color}
                      className="w-3.5 h-3.5"
                    />
                    <span>
                      {def?.namePt || def?.name} {def?.isFusion ? '· Fusão' : `(Lv.${s.level})`}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <OrnamentalDivider tone="crimson" className="mb-4" />

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 w-full">
          <SealPrimaryButton
            data-start="true"
            onClick={onRestart}
            className="flex-1 !py-3"
          >
            TENTAR NOVAMENTE
          </SealPrimaryButton>

          <button
            onClick={() => {
              triggerUiTick('select');
              onHome();
            }}
            className="flex items-center justify-center gap-2 py-3 px-6 pixel-btn-stone font-pixel-ui text-xs font-bold text-[#e8dcc8] cursor-pointer"
          >
            <span>Altar</span>
          </button>
        </div>
      </div>
    </GrimoireFolio>
  );
};
