import React from 'react';
import { FlaskConical } from 'lucide-react';
import { PlayerStats, ActiveSpell, InventoryItem } from '../game/types';
import { BASE_SPELLS } from '../game/spells';
import { getItemMaxStacks, getItemStackCount } from '../game/loot';
import type { NeonConsumableItem } from '../services/neonEconomyClient';
import { CONSUMABLE_DEFS } from '../game/cosmetics';
import { MusicNowPlaying } from './MusicNowPlaying';
import {
  CAMERA_ZOOM_DEFAULT,
  CAMERA_ZOOM_PRESETS,
  sanitizeCameraZoom,
} from '../game/uxSettings';
import {
  GrimoireFolio,
  GrimoireTabNav,
  PixelChestIcon,
  PixelGearIcon,
  PixelGrimoireIcon,
  PixelShardIcon,
  PixelSpellGlyph,
  PixelSwordIcon,
  SealPrimaryButton,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface PauseModalProps {
  stats: PlayerStats;
  runTime: number;
  kills: number;
  level: number;
  wave: number;
  abyssalShards: number;
  activeSpells: ActiveSpell[];
  inventory: InventoryItem[];
  cameraZoom?: number;
  onChangeCameraZoom?: (zoom: number) => void;
  consumables?: NeonConsumableItem[];
  activeConsumablesUsed?: string[];
  busyConsumableId?: string | null;
  onConsumeItem?: (itemId: string) => void;
  onResume: () => void;
  onAbandon: () => void;
  onOpenEncyclopedia: () => void;
  onOpenMarket: () => void;
  onOpenSettings?: () => void;
  onOpenTutorial?: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  stats,
  runTime,
  kills,
  level,
  wave,
  abyssalShards,
  activeSpells,
  inventory,
  cameraZoom = CAMERA_ZOOM_DEFAULT,
  onChangeCameraZoom,
  consumables = [],
  activeConsumablesUsed = [],
  busyConsumableId = null,
  onConsumeItem,
  onResume,
  onAbandon,
  onOpenEncyclopedia,
  onOpenMarket,
  onOpenSettings,
  onOpenTutorial,
}) => {
  const [activeTab, setActiveTab] = React.useState<'stats' | 'magics' | 'artifacts'>('stats');
  const safeZoom = sanitizeCameraZoom(cameraZoom);
  const cameraZoomPct = Math.round(safeZoom * 100);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <GrimoireFolio
      title="Jogo Pausado"
      subtitle={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm sm:text-base">
          <span>
            Onda <strong className="text-[#f3d078]">{wave}</strong>
          </span>
          <span>
            Lv <strong className="text-[#e8dcc8]">{level}</strong>
          </span>
          <span>
            Tempo <strong className="text-[#e8dcc8] tabular-nums">{formatTime(runTime)}</strong>
          </span>
          <span>
            Abates <strong className="text-[#c43c35] tabular-nums">{kills}</strong>
          </span>
          <span>
            Frag <strong className="text-[#c084fc] tabular-nums">{abyssalShards}</strong>
          </span>
        </span>
      }
      icon={<PixelGearIcon className="w-6 h-6" />}
      onClose={onResume}
      closeLabel="Retomar Jogo"
      maxWidthClass="max-w-2xl"
      footer={
        <div className="flex flex-col gap-2">
          <SealPrimaryButton onClick={onResume} className="!py-2.5">
            CONTINUAR NO ABISMO
          </SealPrimaryButton>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                triggerUiTick('select');
                onOpenMarket();
              }}
              className="min-h-[40px] py-1.5 px-2 pixel-btn-stone border-[#7c4d99] font-pixel-ui text-[10px] sm:text-xs font-bold text-[#e9d5ff] cursor-pointer flex items-center justify-center gap-1"
            >
              <PixelShardIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Mercado</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerUiTick('select');
                onOpenEncyclopedia();
              }}
              className="min-h-[40px] py-1.5 px-2 pixel-btn-stone font-pixel-ui text-[10px] sm:text-xs font-bold text-[#e8dcc8] cursor-pointer flex items-center justify-center gap-1"
            >
              <PixelGrimoireIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Grimório</span>
            </button>

            {onOpenTutorial && (
              <button
                type="button"
                onClick={() => {
                  triggerUiTick('select');
                  onOpenTutorial();
                }}
                className="min-h-[40px] py-1.5 px-2 pixel-btn-stone border-[#4e9a67] font-pixel-ui text-[10px] sm:text-xs font-bold text-[#7ac78f] cursor-pointer flex items-center justify-center gap-1"
              >
                <span className="truncate">Guia</span>
              </button>
            )}

            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  triggerUiTick('select');
                  onOpenSettings();
                }}
                className="min-h-[40px] py-1.5 px-2 pixel-btn-stone font-pixel-ui text-[10px] sm:text-xs font-bold text-[#e8dcc8] cursor-pointer flex items-center justify-center gap-1"
              >
                <PixelGearIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Opções</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                triggerUiTick('select');
                onAbandon();
              }}
              className="min-h-[40px] py-1.5 px-2 bg-[#4f1412] border-2 border-[#82221e] hover:border-[#c89d54] text-[#fff5e4] font-pixel-ui text-[10px] sm:text-xs font-bold cursor-pointer flex items-center justify-center gap-1"
            >
              <span className="truncate">Altar</span>
            </button>
          </div>
        </div>
      }
    >
      <MusicNowPlaying
        variant="panel"
        testId="pause-music-now-playing"
        className="mb-2 shrink-0"
      />

      {onChangeCameraZoom && (
        <div
          data-testid="pause-camera-zoom"
          className="instrument-bar px-2.5 py-2 mb-2 shrink-0 space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel-ui text-[10px] sm:text-xs font-bold text-[#f3d078] truncate">
              Zoom da Câmera · <span data-testid="pause-camera-zoom-value" className="text-[#7ac78f] tabular-nums">{cameraZoomPct}%</span>
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="pause-camera-zoom-dec"
                aria-label="Diminuir zoom"
                onClick={() => {
                  triggerUiTick('select');
                  onChangeCameraZoom(sanitizeCameraZoom(safeZoom - 0.05));
                }}
                className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
              >
                -
              </button>
              <button
                type="button"
                data-testid="pause-camera-zoom-inc"
                aria-label="Aumentar zoom"
                onClick={() => {
                  triggerUiTick('select');
                  onChangeCameraZoom(sanitizeCameraZoom(safeZoom + 0.05));
                }}
                className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
            {CAMERA_ZOOM_PRESETS.map((preset) => {
              const pct = Math.round(preset * 100);
              const active = cameraZoomPct === pct;
              return (
                <button
                  key={pct}
                  type="button"
                  data-testid={`pause-camera-zoom-preset-${pct}`}
                  aria-pressed={active}
                  onClick={() => {
                    triggerUiTick('select');
                    onChangeCameraZoom(preset);
                  }}
                  className={`min-h-[30px] px-1.5 py-1 border font-pixel-ui text-[10px] font-bold tabular-nums cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#2b1f13] border-[#f3d078] text-[#f3d078]'
                      : 'pixel-btn-stone border-[#4a3723] text-[#d5c6ad]'
                  }`}
                >
                  {pct}%
                </button>
              );
            })}
          </div>
        </div>
      )}

      {onConsumeItem && consumables.length > 0 && (
        <div
          data-testid="pause-consumables"
          className="instrument-bar px-2.5 py-2 mb-2 shrink-0 space-y-1.5"
        >
          <div className="font-pixel-ui text-[10px] font-bold text-[#7ac78f] flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5 shrink-0" />
            <span>Consumíveis Rápidos</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {consumables.map((item) => {
              const def = CONSUMABLE_DEFS[item.itemId];
              const used = activeConsumablesUsed.includes(item.itemId);
              const busy = busyConsumableId === item.itemId;
              return (
                <button
                  key={item.itemId}
                  type="button"
                  disabled={used || busy}
                  onClick={() => {
                    triggerUiTick('select');
                    onConsumeItem(item.itemId);
                  }}
                  title={def?.shortEffectPt || item.descriptionPt}
                  className={`min-h-[30px] px-2.5 py-1 border font-pixel-ui text-[10px] font-bold cursor-pointer flex items-center gap-1.5 ${
                    used
                      ? 'bg-[#1a2e22] border-[#4e9a67] text-[#a7f3d0] cursor-not-allowed'
                      : 'pixel-btn-stone border-[#c89d54] text-[#f3d078]'
                  }`}
                >
                  <span
                    className="w-2 h-2 shrink-0"
                    style={{ backgroundColor: item.accentColor }}
                    aria-hidden="true"
                  />
                  <span className="truncate max-w-[140px]">{item.namePt}</span>
                  <span className="tabular-nums opacity-90">
                    {busy ? '...' : used ? 'Ativo' : `x${item.quantity}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <GrimoireTabNav<'stats' | 'magics' | 'artifacts'>
        activeId={activeTab}
        onSelect={setActiveTab}
        ariaLabel="Inspeção de Pausa"
        items={[
          { id: 'stats', label: 'Atributos', icon: <PixelSwordIcon className="w-4 h-4" /> },
          {
            id: 'magics',
            label: 'Magias',
            icon: <PixelSpellGlyph kind="fire" className="w-4 h-4" />,
            badge: activeSpells.length,
          },
          {
            id: 'artifacts',
            label: 'Baús',
            icon: <PixelChestIcon className="w-4 h-4" />,
            badge: inventory.length,
          },
        ]}
      />

      {/* Single Vertical Scrollable Middle Zone (Zero Nested Scrolls) */}
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1">
        {activeTab === 'stats' && (
          <div className="instrument-bar grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5 font-pixel text-base sm:text-lg text-[#e8dcc8] p-3">
            <div className="flex items-center justify-between gap-2 border-b border-[#241b15] pb-1 min-w-0">
              <span className="flex items-center gap-1.5 text-[#c43c35] min-w-0 truncate">
                <PixelSpellGlyph kind="heart" color="#c43c35" className="w-4 h-4 shrink-0" /> HP
              </span>
              <span className="font-bold tabular-nums shrink-0">
                {Math.round(stats.hp)}/{Math.round(stats.maxHp)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-[#241b15] pb-1 min-w-0">
              <span className="flex items-center gap-1.5 text-[#7dd3fc]">
                <PixelSpellGlyph kind="shield" color="#7dd3fc" className="w-4 h-4" /> Escudo
              </span>
              <span className="text-[#7dd3fc] tabular-nums">
                {Math.round(stats.shield)}/{Math.round(stats.maxShield)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-[#241b15] pb-1">
              <span className="flex items-center gap-1.5 text-[#d96b27]">
                <PixelSpellGlyph kind="fire" className="w-4 h-4" /> Ataque
              </span>
              <span className="text-[#f3d078] font-bold tabular-nums">{Math.round(stats.attack)}</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#241b15] pb-1">
              <span className="flex items-center gap-1.5 text-[#7ac78f]">
                <PixelSpellGlyph kind="heart" color="#7ac78f" className="w-4 h-4" /> Regen
              </span>
              <span className="text-[#7ac78f] tabular-nums">+{stats.hpRegen.toFixed(1)}/s</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#241b15] pb-1">
              <span className="flex items-center gap-1.5 text-[#e5b94c]">
                <PixelSpellGlyph kind="zap" className="w-4 h-4" /> Amplif.
              </span>
              <span className="text-[#f3d078] tabular-nums">+{Math.round(stats.attackAmplify * 100)}%</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#241b15] pb-1">
              <span className="flex items-center gap-1.5 text-[#6b9ac4]">
                <PixelSpellGlyph kind="shield" color="#6b9ac4" className="w-4 h-4" /> Armadura
              </span>
              <span className="tabular-nums">
                {stats.armor} / -{Math.round(stats.damageTakenReduction * 100)}%
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-[#241b15] pb-1">
              <span className="flex items-center gap-1.5 text-[#f3d078]">
                <PixelSwordIcon className="w-4 h-4" /> Crítico
              </span>
              <span className="tabular-nums">
                {Math.round(stats.critRate * 100)}% ({Math.round(stats.critDamage * 100)}%)
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-[#241b15] pb-1">
              <span className="flex items-center gap-1.5 text-[#c084fc]">
                <PixelSpellGlyph kind="wind" color="#c084fc" className="w-4 h-4" /> Evasão
              </span>
              <span className="tabular-nums">{Math.round(stats.evasionRate * 100)}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[#7ac78f]">
                <PixelSpellGlyph kind="wind" color="#7ac78f" className="w-4 h-4" /> Velocidade
              </span>
              <span className="tabular-nums">{Math.round(stats.moveSpeed)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[#9eb8b8]">
                <PixelSpellGlyph kind="clock" color="#9eb8b8" className="w-4 h-4" /> Aceleração
              </span>
              <span className="tabular-nums">-{Math.round(stats.cooldownReduction * 100)}%</span>
            </div>
          </div>
        )}

        {activeTab === 'magics' && (
          <div className="flex flex-col gap-2">
            {activeSpells.map((s) => {
              const def = BASE_SPELLS[s.id];
              if (!def) return null;
              const dps = Math.round((s.totalDamageDealt || 0) / Math.max(1, runTime));

              return (
                <div
                  key={s.id}
                  className="codex-folio-spine p-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2"
                  style={{ borderLeftWidth: '4px', borderLeftColor: def.color || '#c89d54' }}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1 basis-[170px]">
                    <PixelSpellGlyph
                      kind={def.tag || def.icon || 'arcane'}
                      color={def.color}
                      className="w-5 h-5 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-pixel-ui text-xs font-bold text-[#e8dcc8] break-words">
                        {def.namePt} · {def.isFusion ? 'Fusão' : `Lv.${s.level}`}
                      </div>
                      <div className="font-pixel text-sm text-[#9e8f7a] uppercase leading-none mt-0.5 truncate">
                        Magia · {def.tag}
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-pixel shrink-0 ml-auto">
                    <div className="text-base sm:text-lg text-[#f3d078] leading-none tabular-nums">
                      {dps} DPS
                    </div>
                    <div className="text-xs sm:text-sm text-[#9e8f7a] tabular-nums">
                      {Math.round(s.totalDamageDealt || 0)} total
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'artifacts' && (
          <div className="flex flex-col gap-2">
            {inventory.length === 0 ? (
              <div className="instrument-bar text-center font-pixel text-lg text-[#9e8f7a] py-8 px-4">
                Nenhum item obtido ainda. Todos os equipamentos, relíquias e artefatos divinos vêm exclusivamente de Baús!
              </div>
            ) : (
              inventory.map((item) => {
                const stackCount = getItemStackCount(inventory, item.id);
                const maxStacks = item.maxStacks ?? getItemMaxStacks(item.id);
                return (
                  <div
                    key={item.uid}
                    className="deed-tablet p-2.5"
                    style={{ borderLeftWidth: '4px', borderLeftColor: '#f3d078' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="font-pixel-ui text-xs font-bold text-[#f3d078] break-words">
                        {item.namePt} (+{item.level}/{item.maxLevel}) · Stack {stackCount}/{maxStacks}
                      </span>
                      <span className="font-pixel text-sm uppercase text-[#9e8f7a] shrink-0">
                        Baú {item.originChestTier}
                      </span>
                    </div>
                    <div className="font-pixel text-base text-[#e8dcc8] leading-tight break-words">
                      {item.descriptionPt}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </GrimoireFolio>
  );
};
