import React, { useEffect, useState } from 'react';
import { Crown, Flame, Package, Sparkles, Store, Trophy, Skull } from 'lucide-react';
import {
  AscensionComparison,
  ClassEvolutionId,
  DungeonChestModalState,
  DungeonPlayerState,
  DungeonRunSnapshot,
  DungeonUpgradeChoice,
} from '../../game/dungeon/types';
import { GrimoireFolio, triggerUiTick } from '../grimoire/AbyssalPrimitives';

export const DungeonLevelUpModal: React.FC<{
  level: number;
  choices: DungeonUpgradeChoice[];
  onSelect: (optionId: string) => void;
}> = ({ level, choices, onSelect }) => {
  if (!choices || choices.length === 0) return null;
  return (
    <GrimoireFolio
      title={`EVOLUÇÃO · NÍVEL ${level}`}
      subtitle="Escolha uma melhoria tática compatível com sua classe e sinergias"
      icon={<Sparkles className="w-5 h-5 text-[#f3d078]" />}
      maxWidthClass="max-w-3xl"
      zIndexClass="z-50"
    >
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
          {choices.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                triggerUiTick('select');
                onSelect(opt.id);
              }}
              className="p-2.5 sm:p-3.5 bg-[#15100d] border-2 border-[#4d3b2d] hover:border-[#f3d078] text-left cursor-pointer flex flex-col justify-between gap-1.5 sm:gap-2"
            >
              <div>
                <div className="font-pixel text-xs sm:text-sm uppercase tracking-wide" style={{ color: opt.color }}>
                  {opt.rarity} · {opt.tags.join(' / ')}
                </div>
                <div className="font-pixel-title text-[10px] text-[#f3d078] mt-0.5 sm:mt-1">{opt.titlePt}</div>
                <p className="font-pixel text-[15px] sm:text-lg text-[#e8dcc8] leading-tight sm:leading-snug mt-1 sm:mt-2">{opt.descriptionPt}</p>
              </div>
              <span className="hidden sm:inline font-pixel-title text-[8px] text-[#7ac78f]">SELECIONAR ▸</span>
            </button>
          ))}
        </div>
      </div>
    </GrimoireFolio>
  );
};

export const DungeonChestModal: React.FC<{
  modal: DungeonChestModalState;
  onSelect: (optionId: string) => void;
}> = ({ modal, onSelect }) => {
  if (!modal?.options || modal.options.length === 0) return null;
  return (
    <GrimoireFolio
      title={modal.chestLabelPt}
      subtitle="Escolha 1 recompensa para sua expedição"
      icon={<Package className="w-5 h-5 text-[#f3d078]" />}
      maxWidthClass="max-w-4xl"
      zIndexClass="z-50"
    >
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
          {modal.options.map((opt) => (
            <button
              key={opt.optionId}
              type="button"
              onClick={() => {
                triggerUiTick('select');
                onSelect(opt.optionId);
              }}
              className="p-2.5 sm:p-3.5 bg-[#15100d] border-2 border-[#4d3b2d] hover:border-[#f3d078] text-left cursor-pointer flex flex-col justify-between gap-1.5 sm:gap-2"
            >
              <div>
                <div className="font-pixel text-xs sm:text-sm uppercase" style={{ color: opt.color }}>
                  {opt.rarity} · {opt.subtitlePt}
                </div>
                <div className="font-pixel-title text-[10px] text-[#f3d078] mt-0.5 sm:mt-1">{opt.titlePt}</div>
                <p className="font-pixel text-[15px] sm:text-lg text-[#e8dcc8] leading-tight sm:leading-snug mt-1 sm:mt-2">{opt.descriptionPt}</p>
                <div className="hidden sm:block font-pixel text-sm text-[#c89d54] mt-2">
                  Tags: {opt.tags.join(', ')}
                </div>
              </div>
              <span className="hidden sm:inline font-pixel-title text-[8px] text-[#f3d078]">REIVINDICAR ▸</span>
            </button>
          ))}
        </div>
      </div>
    </GrimoireFolio>
  );
};

export const AscensionModal: React.FC<{
  comparisons: AscensionComparison[];
  onConfirm: (evolutionId: ClassEvolutionId) => void;
  onClose: () => void;
}> = ({ comparisons, onConfirm, onClose }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const comp = comparisons[selectedIdx] || comparisons[0];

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

  if (!comp) return null;

  return (
    <GrimoireFolio
      title="ALTAR DE ASCENSÃO & SACRIFÍCIO"
      subtitle="Compare os ganhos da nova forma contra o sacrifício dos itens temporários desta expedição"
      icon={<Crown className="w-5 h-5 text-[#f3d078]" />}
      onClose={onClose}
      variant="crimson"
      maxWidthClass="max-w-4xl"
      zIndexClass="z-50"
      footer={
        <div className="flex flex-wrap justify-end gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 pixel-btn-stone font-pixel-title text-[9px] cursor-pointer"
          >
            MANTER BUILD ATUAL
          </button>
          <button
            type="button"
            data-testid="confirm-ascension-btn"
            onClick={() => {
              triggerUiTick('select');
              onConfirm(comp.evolution.id);
            }}
            className="px-5 py-2 pixel-btn-crimson font-pixel-title text-[9px] cursor-pointer"
          >
            SACRIFICAR E ASCENDER
          </button>
        </div>
      }
    >
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y space-y-3 sm:space-y-4 pr-1">
        {/* Path selector (2 evolutions per class) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {comparisons.map((c, idx) => (
            <button
              key={c.evolution.id}
              type="button"
              onClick={() => {
                triggerUiTick('select');
                setSelectedIdx(idx);
              }}
              className={`p-3 border-2 text-left cursor-pointer ${
                idx === selectedIdx
                  ? 'bg-[#361614] border-[#f3d078]'
                  : 'bg-[#15100d] border-[#4d3b2d] hover:border-[#8c6626]'
              }`}
            >
              <div className="font-pixel-title text-[10px]" style={{ color: c.evolution.color }}>
                {c.evolution.namePt}
              </div>
              <div className="font-pixel text-lg text-[#e8dcc8]">{c.evolution.identityPt}</div>
            </button>
          ))}
        </div>

        {/* Before / After Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="grimoire-recess p-3 border-[#8f2622]">
            <div className="font-pixel-title text-[9px] text-[#fca5a5] mb-2">
              SACRIFÍCIO EXIGIDO (TEMPORÁRIO)
            </div>
            <ul className="font-pixel text-lg text-[#e8dcc8] space-y-1">
              <li>• Consome: {comp.tributeNamePt}</li>
              <li>• Arma perdida: {comp.sacrificedWeaponName || 'Nenhuma'}</li>
              <li>
                • Equipamentos sacrificados ({comp.sacrificedGearNames.length}):{' '}
                {comp.sacrificedGearNames.join(', ') || 'Nenhum'}
              </li>
              <li>
                • Relíquias sacrificadas ({comp.sacrificedRelicNames.length}):{' '}
                {comp.sacrificedRelicNames.join(', ') || 'Nenhuma'}
              </li>
            </ul>
          </div>

          <div className="grimoire-recess p-3 border-[#4e9a67]">
            <div className="font-pixel-title text-[9px] text-[#7ac78f] mb-2">
              GANHOS DA ASCENSÃO
            </div>
            <ul className="font-pixel text-lg text-[#e8dcc8] space-y-1">
              {comp.gainedBenefitsPt.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Stat Table Comparison */}
        <div className="grimoire-recess p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-center font-pixel">
          <div className="min-w-0">
            <div className="text-[#9e8f7a] text-sm">HP MÁX</div>
            <div className="text-[#e8dcc8] text-base sm:text-lg tabular-nums">
              {comp.beforeStats.maxHp} → <span className="text-[#7ac78f]">{comp.afterStats.maxHp}</span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[#9e8f7a] text-sm">ATAQUE</div>
            <div className="text-[#e8dcc8] text-base sm:text-lg tabular-nums">
              {comp.beforeStats.attackPower} →{' '}
              <span className="text-[#f3d078]">{comp.afterStats.attackPower}</span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[#9e8f7a] text-sm">VEL. ATQ</div>
            <div className="text-[#e8dcc8] text-base sm:text-lg tabular-nums">
              {comp.beforeStats.attackSpeed} →{' '}
              <span className="text-[#f3d078]">{comp.afterStats.attackSpeed}</span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[#9e8f7a] text-sm">ARMADURA</div>
            <div className="text-[#e8dcc8] text-base sm:text-lg tabular-nums">
              {comp.beforeStats.armor} →{' '}
              <span className="text-[#38bdf8]">{comp.afterStats.armor}</span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[#9e8f7a] text-sm">CRÍTICO</div>
            <div className="text-[#e8dcc8] text-base sm:text-lg tabular-nums">
              {Math.round(comp.beforeStats.critChance * 100)}% →{' '}
              <span className="text-[#f3d078]">{Math.round(comp.afterStats.critChance * 100)}%</span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[#9e8f7a] text-sm">ÍNDICE</div>
            <div className="text-[#e8dcc8] text-base sm:text-lg tabular-nums">
              {comp.beforePowerScore} →{' '}
              <span className="text-[#c084fc]">{comp.afterEstimatedPowerScore}</span>
            </div>
          </div>
        </div>
      </div>
    </GrimoireFolio>
  );
};

export const DungeonRoomInteractionModal: React.FC<{
  mode: 'merchant' | 'event' | 'rest';
  player: DungeonPlayerState;
  onAction: (
    action: 'forge_weapon' | 'buy_potion' | 'buy_relic' | 'event_tribute' | 'event_blessing' | 'rest_heal'
  ) => void;
  onClose: () => void;
}> = ({ mode, player, onAction, onClose }) => {
  const forgeCost = 35 + (player.weapon?.level || 1) * 15;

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

  return (
    <GrimoireFolio
      title={
        mode === 'merchant'
          ? 'MERCADOR ERRANTE & FORJA'
          : mode === 'event'
          ? 'ALTAR DOS PACTOS ANTIGOS'
          : 'FOGUEIRA DE SANTUÁRIO'
      }
      subtitle={`Seus Fragmentos: ${player.goldShards}`}
      icon={
        mode === 'merchant' ? (
          <Store className="w-5 h-5 text-[#38bdf8]" />
        ) : (
          <Flame className="w-5 h-5 text-[#f97316]" />
        )
      }
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      zIndexClass="z-50"
    >
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1">
        {mode === 'merchant' && (
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!player.weapon || player.goldShards < forgeCost}
              onClick={() => onAction('forge_weapon')}
              className="w-full p-3 pixel-btn-stone text-left flex flex-wrap justify-between items-center gap-2 cursor-pointer disabled:opacity-45"
            >
              <span className="font-pixel text-lg sm:text-xl text-[#e8dcc8] min-w-0 break-words">
                Reforjar Arma ({player.weapon?.namePt || 'Sem arma'})
              </span>
              <span className="font-pixel-title text-[9px] text-[#f3d078] shrink-0 ml-auto">{forgeCost} Frag</span>
            </button>
            <button
              type="button"
              disabled={player.goldShards < 25}
              onClick={() => onAction('buy_potion')}
              className="w-full p-3 pixel-btn-stone text-left flex flex-wrap justify-between items-center gap-2 cursor-pointer disabled:opacity-45"
            >
              <span className="font-pixel text-lg sm:text-xl text-[#e8dcc8] min-w-0 break-words">Comprar Elixir Carmesim (+2 cargas)</span>
              <span className="font-pixel-title text-[9px] text-[#f3d078] shrink-0 ml-auto">25 Frag</span>
            </button>
            <button
              type="button"
              disabled={player.goldShards < 55}
              onClick={() => onAction('buy_relic')}
              className="w-full p-3 pixel-btn-stone text-left flex flex-wrap justify-between items-center gap-2 cursor-pointer disabled:opacity-45"
            >
              <span className="font-pixel text-lg sm:text-xl text-[#e8dcc8] min-w-0 break-words">Adquirir Relíquia de Sinergia</span>
              <span className="font-pixel-title text-[9px] text-[#c084fc] shrink-0 ml-auto">55 Frag</span>
            </button>
          </div>
        )}

        {mode === 'event' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onAction('event_tribute')}
              className="w-full p-3.5 pixel-btn-crimson text-left cursor-pointer"
            >
              <div className="font-pixel-title text-[9px] text-[#f3d078]">
                PACTO DE SANGUE (-25% HP ATUAL)
              </div>
              <div className="font-pixel text-lg text-[#fff8eb] mt-1">
                Receba +1 Tributo da Ascensão e +25 Fragmentos.
              </div>
            </button>
            <button
              type="button"
              onClick={() => onAction('event_blessing')}
              className="w-full p-3.5 pixel-btn-stone text-left cursor-pointer"
            >
              <div className="font-pixel-title text-[9px] text-[#7ac78f]">BÊNÇÃO DA RELÍQUIA</div>
              <div className="font-pixel text-lg text-[#e8dcc8] mt-1">
                Receba um Equipamento aleatório compatível e cure 20% HP.
              </div>
            </button>
          </div>
        )}

        {mode === 'rest' && (
          <div className="space-y-3">
            <p className="font-pixel text-xl text-[#e8dcc8]">
              Descanse junto às brasas sagradas para recuperar forças antes do trono do Chefe.
            </p>
            <button
              type="button"
              onClick={() => onAction('rest_heal')}
              className="w-full py-3 pixel-btn-crimson font-pixel-title text-[10px] cursor-pointer"
            >
              DESCANSAR (+45% HP · ESCUDO MÁXIMO · RECURSO)
            </button>
          </div>
        )}
      </div>
    </GrimoireFolio>
  );
};

export const DungeonEndModal: React.FC<{
  snapshot: DungeonRunSnapshot;
  localPlayerId: string;
  onReturnHome: () => void;
}> = ({ snapshot, localPlayerId, onReturnHome }) => {
  const victory = snapshot.status === 'victory';
  return (
    <GrimoireFolio
      title={victory ? 'EXPEDIÇÃO CONCLUÍDA!' : 'EXPEDIÇÃO FRACASSADA'}
      subtitle={`Tempo: ${Math.floor(snapshot.elapsedTime)}s · Dificuldade: ${snapshot.difficulty.toUpperCase()} · Velocidade: ${snapshot.sessionMode === 'coop' ? 1 : snapshot.gameSpeed || 1}X`}
      icon={
        victory ? (
          <Trophy className="w-5 h-5 text-[#f3d078]" />
        ) : (
          <Skull className="w-5 h-5 text-[#ef4444]" />
        )
      }
      variant={victory ? 'gold' : 'crimson'}
      maxWidthClass="max-w-3xl"
      zIndexClass="z-50"
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onReturnHome}
            className="w-full sm:w-auto px-6 py-2.5 pixel-btn-crimson font-pixel-title text-[10px] cursor-pointer"
          >
            VOLTAR AO MENU PRINCIPAL
          </button>
        </div>
      }
    >
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {snapshot.players.map((p) => (
            <div
              key={p.id}
              className={`p-3 border-2 ${
                p.id === localPlayerId
                  ? 'bg-[#211914] border-[#f3d078]'
                  : 'bg-[#120d0a] border-[#3d2e24]'
              }`}
            >
              <div className="font-pixel-title text-[9px] text-[#f3d078]">{p.name}</div>
              <div className="font-pixel text-lg text-[#e8dcc8] mt-1">
                Nv.{p.level} · Abates: {p.kills} · Dano: {Math.round(p.damageDealt)}
                {p.revivesDone > 0 ? ` · Reviveu: ${p.revivesDone}` : ''}
              </div>
              <div className="font-pixel text-base text-[#7ac78f]">
                Sinergias: {p.activeSynergies.map((s) => s.namePt).join(', ') || 'Nenhuma'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </GrimoireFolio>
  );
};
