import React from 'react';
import { RunSummary, SubjectId, ClassId } from '../game/types';
import { BASE_SPELLS } from '../game/spells';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';
import {
  GrimoireFolio,
  PixelChestIcon,
  PixelClockIcon,
  PixelCrownIcon,
  PixelShardIcon,
  PixelSkullIcon,
  PixelSpellGlyph,
  PixelSwordIcon,
  SealPrimaryButton,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

export interface GameOverNeonRewardInfo {
  status: 'awarded' | 'note';
  shardsAwarded?: number;
  balance?: number;
  message: string;
}

interface GameOverModalProps {
  summary: RunSummary;
  subject?: SubjectId;
  charClass?: ClassId;
  neonReward?: GameOverNeonRewardInfo | null;
  onRestart: () => void;
  onHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  subject = 'human',
  charClass = 'wizard',
  neonReward = null,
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
      subtitle={`Sua centelha arcana foi reivindicada pelo Abismo · Velocidade ${summary.gameSpeed || 1}X`}
      icon={<PixelSkullIcon className="w-6 h-6" color="#c43c35" />}
      variant="crimson"
      maxWidthClass="max-w-xl"
      footer={
        <div className="flex flex-col sm:flex-row gap-2.5 w-full">
          <SealPrimaryButton data-start="true" onClick={onRestart} className="flex-1 !py-2.5">
            TENTAR NOVAMENTE
          </SealPrimaryButton>

          <button
            type="button"
            onClick={() => {
              triggerUiTick('select');
              onHome();
            }}
            className="min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-6 pixel-btn-stone font-pixel-ui text-xs font-bold text-[#e8dcc8] cursor-pointer"
          >
            <span>Altar</span>
          </button>
        </div>
      }
    >
      <div className="flex-1 min-h-0 flex flex-col items-center text-center overflow-y-auto touch-scroll-y pr-1">
        {/* Fallen Vessel Sanctum Memorial Pedestal */}
        <div className="relative mb-3 mt-1 shrink-0">
          <div className="w-20 h-20 sm:w-24 sm:h-24 sanctum-alcove !border-[#82221e] flex items-center justify-center relative">
            <PixelCharacterPortrait subject={subject} charClass={charClass} size={64} animated={false} />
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
            Partida em Modo Sandbox QA / Deus dos Guardiões — não contabilizada no Ranking Global, em conquistas nem em Fragmentos Permanentes.
          </div>
        )}

        {/* Engraved Memorial Stats Ledger */}
        <div className="w-full instrument-bar grid grid-cols-2 sm:grid-cols-4 divide-x divide-y divide-[#241b15] mb-3">
          <div className="p-2 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelClockIcon className="w-3 h-3" /> Tempo
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#e8dcc8] tabular-nums">
              {formatTime(summary.survivedTime)}
            </span>
          </div>

          <div className="p-2 flex flex-col items-center">
            <span className="font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">Onda</span>
            <span className="font-pixel-ui text-sm font-bold text-[#f3d078] tabular-nums">
              {summary.waveReached}
            </span>
          </div>

          <div className="p-2 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelSkullIcon className="w-3 h-3" color="#c43c35" /> Abates
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#f3d078] tabular-nums">
              {summary.enemiesSlain}
            </span>
          </div>

          <div className="p-2 flex flex-col items-center">
            <span className="font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">Nível</span>
            <span className="font-pixel-ui text-sm font-bold text-[#7ac78f] tabular-nums">
              Lv.{summary.levelReached}
            </span>
          </div>

          <div className="p-2 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelCrownIcon className="w-3 h-3" color="#ef4444" /> Chefes
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#e8dcc8] tabular-nums">
              {summary.bossesSlain}
            </span>
          </div>

          <div className="p-2 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelChestIcon className="w-3 h-3" /> Baús
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#f3d078] tabular-nums">
              {summary.chestsOpened}
            </span>
          </div>

          <div className="p-2 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelSwordIcon className="w-3 h-3" /> Eclipses
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#c084fc] tabular-nums">
              {summary.deathWavesSurvived}
            </span>
          </div>

          <div className="p-2 flex flex-col items-center">
            <span className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9e8f7a] mb-0.5">
              <PixelSpellGlyph kind="fire" className="w-3 h-3" /> Dano
            </span>
            <span className="font-pixel-ui text-sm font-bold text-[#c43c35] tabular-nums">
              {Math.round(summary.totalDamage)}
            </span>
          </div>
        </div>

        {neonReward && (
          <div
            data-testid="gameover-neon-reward"
            className={`w-full mb-3 px-3 py-2 border flex flex-wrap items-center justify-center gap-2 font-pixel text-base ${
              neonReward.status === 'awarded'
                ? 'bg-[#1c1326] border-[#a855f7] text-[#f3e8ff]'
                : 'bg-[#14100c] border-[#4a3723] text-[#c4b59e]'
            }`}
          >
            <PixelShardIcon className="w-4 h-4 shrink-0" />
            <span>{neonReward.message}</span>
          </div>
        )}

        {/* Magics Wielded */}
        {summary.activeSpells.length > 0 && (
          <div className="w-full text-left pb-1">
            <span className="font-pixel-ui text-xs font-bold text-[#c4b59e] block mb-1.5">
              Arsenal Arcano ({summary.activeSpells.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {summary.activeSpells.map((s) => {
                const def = BASE_SPELLS[s.id];
                return (
                  <span
                    key={s.id}
                    className={`px-2 py-0.5 font-pixel text-sm sm:text-base border flex items-center gap-1.5 ${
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
      </div>
    </GrimoireFolio>
  );
};
