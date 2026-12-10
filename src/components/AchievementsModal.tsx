import React, { useState, useEffect } from 'react';
import {
  ACHIEVEMENTS,
  AchievementCategory,
  getAchievementBonusShards,
  PersistentAchievementsState,
} from '../game/achievements';
import {
  EngravedProgressBar,
  GrimoireFolio,
  GrimoireTabNav,
  PixelLockIcon,
  PixelShardIcon,
  PixelTrophyIcon,
} from './grimoire/AbyssalPrimitives';

interface AchievementsModalProps {
  state: PersistentAchievementsState;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<'all' | AchievementCategory, string> = {
  all: 'Todas',
  combat: 'Combate',
  survival: 'Sobrevivência',
  exploration: 'Exploração',
  bosses: 'Chefes',
  classes: 'Classes',
};

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ state, onClose }) => {
  const [category, setCategory] = useState<'all' | AchievementCategory>('all');
  const unlockedSet = new Set(state.unlockedIds);
  const bonusShards = getAchievementBonusShards(state);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [onClose]);

  const list = ACHIEVEMENTS.filter((a) => category === 'all' || a.category === category);
  const completionPct = Math.round((state.unlockedIds.length / Math.max(1, ACHIEVEMENTS.length)) * 100);

  return (
    <GrimoireFolio
      title="Salão de Conquistas"
      subtitle="Registro de Feitos do Abismo e Recompensas Permanentes"
      icon={<PixelTrophyIcon className="w-6 h-6" unlocked={state.unlockedIds.length > 0} />}
      onClose={onClose}
      closeLabel="Fechar Conquistas"
      maxWidthClass="max-w-4xl"
    >
      {/* Master Registry Summary Rail */}
      <div className="instrument-bar p-3.5 mb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5 font-pixel-ui text-xs">
            <span className="text-[#c4b59e]">
              Marcos Selados:{' '}
              <strong className="text-[#f3d078]">
                {state.unlockedIds.length}/{ACHIEVEMENTS.length}
              </strong>
            </span>
            <span className="text-[#7ac78f] tabular-nums font-bold">{completionPct}% completo</span>
          </div>
          <EngravedProgressBar percent={completionPct} tone="emerald" heightClass="h-2.5" />
        </div>

        <div className="px-3 py-1.5 bg-[#191121] border-2 border-[#7c4d99] flex items-center gap-2 shrink-0">
          <PixelShardIcon className="w-4 h-4" />
          <div className="font-pixel text-base sm:text-lg text-[#e9d5ff] leading-none">
            <strong className="text-[#f3d078]">+{bonusShards}</strong> Fragmentos por Partida
          </div>
        </div>
      </div>

      <GrimoireTabNav<'all' | AchievementCategory>
        activeId={category}
        onSelect={setCategory}
        ariaLabel="Categorias de Conquistas"
        items={(Object.keys(CATEGORY_LABELS) as Array<'all' | AchievementCategory>).map((cat) => ({
          id: cat,
          label: CATEGORY_LABELS[cat],
          badge:
            cat === 'all'
              ? ACHIEVEMENTS.length
              : ACHIEVEMENTS.filter((a) => a.category === cat).length,
        }))}
      />

      {/* Deed Basalt Monoliths Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {list.map((ach) => {
          const isUnlocked = unlockedSet.has(ach.id);
          const currentVal = state.metrics[ach.metric] || 0;
          const pct = Math.max(0, Math.min(100, Math.round((currentVal / ach.target) * 100)));
          const isSecretLocked = ach.hidden && !isUnlocked;

          return (
            <div
              key={ach.id}
              className={`deed-tablet p-3.5 flex flex-col justify-between gap-2.5 relative ${
                isUnlocked ? '!border-[#c89d54]' : ''
              }`}
              style={{
                borderLeftWidth: '5px',
                borderLeftColor: isUnlocked ? '#4e9a67' : '#3d2e24',
              }}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                    isUnlocked
                      ? 'bg-[#132419] border-[#4e9a67]'
                      : 'bg-[#0a0807] border-[#33271e]'
                  }`}
                >
                  {isUnlocked ? (
                    <PixelTrophyIcon className="w-5 h-5" unlocked={true} />
                  ) : (
                    <PixelLockIcon className="w-4 h-4" color="#8c6626" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className="font-pixel-ui text-xs sm:text-sm font-bold leading-snug"
                      style={{ color: isUnlocked ? ach.accentColor : '#c4b59e' }}
                    >
                      {isSecretLocked ? 'Conquista Oculta' : ach.namePt}
                    </span>
                    <span
                      className={`font-pixel-ui text-[10px] font-bold px-1.5 py-0.5 border shrink-0 ${
                        isUnlocked
                          ? 'bg-[#132419] border-[#4e9a67] text-[#7ac78f]'
                          : 'bg-[#17120e] border-[#33271e] text-[#9e8f7a]'
                      }`}
                    >
                      {isUnlocked ? 'Selado' : 'Aberto'}
                    </span>
                  </div>

                  <p className="font-pixel text-base sm:text-lg text-[#e8dcc8] leading-snug">
                    {isSecretLocked
                      ? 'Descubra este marco sombrio explorando e enfrentando os horrores do Abismo.'
                      : ach.descriptionPt}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#241b15]">
                <EngravedProgressBar
                  percent={isUnlocked ? 100 : pct}
                  tone={isUnlocked ? 'emerald' : 'gold'}
                  heightClass="h-2.5"
                />

                <div className="flex items-center justify-between gap-2 font-pixel text-base">
                  <span className="text-[#9e8f7a] tabular-nums">
                    {Math.min(currentVal, ach.target)} / {ach.target}
                  </span>
                  <span className="flex items-center gap-1.5 text-[#c084fc] truncate">
                    <PixelShardIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      +{ach.rewardStartingShards} Frag · {ach.rewardTitlePt}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </GrimoireFolio>
  );
};
