import React, { useState, useEffect } from 'react';
import { BASE_SPELLS, FUSION_RECIPES, PASSIVE_MAGIC_LIST, PASSIVE_MAGICS, SPELL_INFUSIONS } from '../game/spells';
import { ARTIFACTS, DIVINE_RELICS, SUPPORT_ARTIFACTS } from '../game/artifacts';
import { ENEMY_TYPE_CODEX, RACE_DEFINITIONS, RANK_LABELS_PT } from '../game/bestiary';
import { BOSS_DEFINITIONS, BOSS_ORDER_BY_TIER } from '../game/waves';
import { getItemMaxStacks } from '../game/loot';
import { SpellId, ActiveSpell, ActivePassiveMagic, EnemyRace } from '../game/types';
import { gamepad } from '../game/gamepad';
import {
  GrimoireFolio,
  GrimoireTabItem,
  GrimoireTabNav,
  PixelChestIcon,
  PixelCrownIcon,
  PixelGrimoireIcon,
  PixelShardIcon,
  PixelSkullIcon,
  PixelSpellGlyph,
  PixelWaxSealDiamond,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface EncyclopediaModalProps {
  onClose: () => void;
  activeSpells?: ActiveSpell[];
  activePassives?: ActivePassiveMagic[];
  runTime?: number;
}

type CodexTab = 'lab' | 'fusions' | 'spells' | 'enemies' | 'artifacts' | 'lore';

export const EncyclopediaModal: React.FC<EncyclopediaModalProps> = ({
  onClose,
  activeSpells = [],
  activePassives = [],
  runTime = 0,
}) => {
  const [tab, setTab] = useState<CodexTab>(
    activeSpells.length > 0 ? 'lab' : 'fusions'
  );
  const [enemyRaceFilter, setEnemyRaceFilter] = useState<EnemyRace | 'all'>('all');

  useEffect(() => {
    let animId: number;
    const pollGamepad = () => {
      const state = gamepad.poll(0.016);
      if (state.connected && (state.pressedCancel || state.pressedPause || state.pressedGrimoire)) {
        onClose();
        return;
      }
      animId = requestAnimationFrame(pollGamepad);
    };
    animId = requestAnimationFrame(pollGamepad);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'Escape' || e.key === 'b' || e.key === 'B') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const baseSpellList = Object.keys(BASE_SPELLS)
    .filter((k) => !BASE_SPELLS[k as SpellId].isFusion)
    .map((k) => BASE_SPELLS[k as SpellId]);

  const tabItems: GrimoireTabItem<CodexTab>[] = [
    ...(activeSpells.length > 0
      ? [
          {
            id: 'lab' as const,
            label: 'Lab',
            icon: <PixelSpellGlyph kind="arcane" className="w-4 h-4" />,
            badge: activeSpells.length,
          },
        ]
      : []),
    {
      id: 'fusions',
      label: 'Fusões',
      icon: <PixelShardIcon className="w-4 h-4" color="#f3d078" />,
      badge: FUSION_RECIPES.length,
    },
    {
      id: 'spells',
      label: 'Magias',
      icon: <PixelSpellGlyph kind="fire" className="w-4 h-4" />,
      badge: baseSpellList.length + PASSIVE_MAGIC_LIST.length,
    },
    {
      id: 'enemies',
      label: 'Inimigos',
      icon: <PixelSkullIcon className="w-4 h-4" color="#e05b54" />,
      badge: ENEMY_TYPE_CODEX.length,
    },
    {
      id: 'artifacts',
      label: 'Baús & Relíquias',
      icon: <PixelChestIcon className="w-4 h-4" />,
    },
    {
      id: 'lore',
      label: 'Guia',
      icon: <PixelGrimoireIcon className="w-4 h-4" />,
    },
  ];

  return (
    <GrimoireFolio
      title="Grimório Arcano & Códice"
      subtitle={`${baseSpellList.length} Magias Base · ${FUSION_RECIPES.length} Fusões Cataclísmicas · Bestiário & Baús`}
      icon={<PixelGrimoireIcon className="w-6 h-6" />}
      onClose={onClose}
      closeLabel="Fechar Grimório"
      maxWidthClass="max-w-5xl"
    >
      <GrimoireTabNav<CodexTab>
        activeId={tab}
        onSelect={setTab}
        ariaLabel="Capítulos do Grimório Arcano"
        items={tabItems}
      />

      {/* Scrollable Codex Content */}
      <div className="overflow-y-auto pr-1 flex-1 min-h-0">
        {/* TAB 0: SPELL LAB */}
        {tab === 'lab' && (
          <div className="flex flex-col gap-4">
            <div className="instrument-bar p-3 border-l-4 border-l-[#b83630] font-pixel text-lg text-[#e8dcc8] leading-snug">
              <strong className="text-[#f3d078]">Laboratório Arcano:</strong> Inspecione suas magias ativas,
              acompanhe Infusões Elementais e prepare combinações para as {FUSION_RECIPES.length} Fusões Mágicas.
            </div>

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#f3d078] mb-2.5 flex items-center gap-2">
                <PixelSpellGlyph kind="fire" className="w-4 h-4" />
                <span>Magias Ativas da Partida ({activeSpells.length})</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeSpells.map((s) => {
                  const def = BASE_SPELLS[s.id];
                  if (!def) return null;
                  const dps = Math.round((s.totalDamageDealt || 0) / Math.max(1, runTime));
                  const infusions = s.infusions || [];

                  return (
                    <div
                      key={s.id}
                      className="codex-folio-spine p-3.5 flex flex-col justify-between"
                      style={{ borderLeftWidth: '5px', borderLeftColor: def.color || '#c89d54' }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <PixelSpellGlyph
                              kind={def.tag || def.icon || 'arcane'}
                              color={def.color}
                              className="w-4 h-4"
                            />
                            <span className="font-pixel-ui text-xs sm:text-sm font-bold text-[#e8dcc8] truncate">
                              {def.namePt}
                            </span>
                          </div>
                          <span className="font-pixel-ui text-[11px] font-bold text-[#f3d078] shrink-0">
                            {def.isFusion ? 'Fusão' : `Lv.${s.level}/${def.maxLevel}`}
                          </span>
                        </div>
                        <span className="font-pixel text-base text-[#9e8f7a] block mb-2">
                          {def.name}
                        </span>

                        <div className="border-t border-[#241b15] pt-2 mb-2">
                          <span className="font-pixel-ui text-[11px] font-semibold text-[#d98a4e] block mb-1">
                            Infusões Arcanas ({infusions.length}/3)
                          </span>
                          {infusions.length === 0 ? (
                            <span className="font-pixel text-base text-[#9e8f7a]">
                              Nenhuma vinculada ainda. Aparece ao subir de nível.
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {infusions.map((infId, i) => {
                                const infDef = SPELL_INFUSIONS[infId];
                                return (
                                  <span
                                    key={i}
                                    className="px-2 py-0.5 font-pixel text-sm bg-[#17120e] border border-[#c89d54] text-[#f3d078]"
                                  >
                                    {infDef?.namePt || infId}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#241b15] flex justify-between font-pixel text-base text-[#9e8f7a]">
                        <span>
                          Total: <strong className="text-[#e8dcc8] tabular-nums">{Math.round(s.totalDamageDealt || 0)}</strong>
                        </span>
                        <span>
                          Dano/s: <strong className="text-[#f3d078] tabular-nums">{dps} DPS</strong>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {activePassives.length > 0 && (
              <div>
                <h3 className="font-pixel-ui text-xs font-bold text-[#7ac78f] mb-2 flex items-center gap-2">
                  <PixelSpellGlyph kind="shield" color="#4e9a67" className="w-4 h-4" />
                  <span>Magias Passivas Ativas ({activePassives.length})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {activePassives.map((ap) => {
                    const pDef = PASSIVE_MAGICS[ap.id];
                    if (!pDef) return null;
                    return (
                      <div key={ap.id} className="p-2.5 bg-[#0e1812] border-2 border-[#4e9a67]">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-pixel-ui text-xs font-bold text-[#f3d078]">
                            {pDef.namePt}
                          </span>
                          <span className="font-pixel-ui text-[11px] font-bold text-[#7ac78f]">
                            Nv.{ap.level}/{pDef.maxLevel}
                          </span>
                        </div>
                        <p className="font-pixel text-base text-[#e8dcc8] leading-tight">
                          {pDef.perLevelDescPt}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#d98a4e] mb-2 flex items-center gap-2">
                <PixelWaxSealDiamond className="w-3 h-3" color="#c89d54" />
                <span>Códice de Infusões Arcanas</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {Object.entries(SPELL_INFUSIONS).map(([infKey, inf]) => (
                  <div
                    key={infKey}
                    className="instrument-bar p-2.5"
                    style={{ borderLeftWidth: '4px', borderLeftColor: inf.color }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-pixel-ui text-xs font-bold" style={{ color: inf.color }}>
                        {inf.namePt}
                      </span>
                      <span className="font-pixel text-base text-[#9e8f7a]">{inf.name}</span>
                    </div>
                    <p className="font-pixel text-base text-[#e8dcc8] leading-tight">
                      {inf.descriptionPt}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: MAGIC FUSIONS */}
        {tab === 'fusions' && (
          <div className="flex flex-col gap-3">
            <div className="instrument-bar p-3 border-l-4 border-l-[#c89d54] font-pixel text-lg text-[#e8dcc8] leading-snug">
              <strong className="text-[#f3d078]">Pacto de Fusão:</strong> Evolua a Magia Primária até{' '}
              <strong className="text-[#f3d078]">Lv.7</strong> e a Secundária até{' '}
              <strong className="text-[#7ac78f]">Lv.5+</strong> para liberar a carta de Fusão ao subir de nível.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FUSION_RECIPES.map((recipe) => {
                const primary = BASE_SPELLS[recipe.primarySpell];
                const secondary = BASE_SPELLS[recipe.secondarySpell];
                const fused = BASE_SPELLS[recipe.id];

                const activePrimary = activeSpells.find((s) => s.id === recipe.primarySpell);
                const activeSecondary = activeSpells.find((s) => s.id === recipe.secondarySpell);
                const hasFused = activeSpells.some((s) => s.id === recipe.id);
                const isReady =
                  (activePrimary?.level || 0) >= 7 && (activeSecondary?.level || 0) >= 5;

                return (
                  <div
                    key={recipe.id}
                    className={`codex-folio-spine p-3.5 flex flex-col justify-between ${
                      hasFused
                        ? '!bg-[#21170f] !border-[#c89d54]'
                        : isReady
                        ? '!bg-[#101c13] !border-[#4e9a67]'
                        : ''
                    }`}
                    style={{
                      borderLeftWidth: '5px',
                      borderLeftColor: recipe.color || '#c89d54',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelSpellGlyph
                            kind={fused?.tag || fused?.icon || 'arcane'}
                            color={recipe.color}
                            className="w-4 h-4"
                          />
                          <span className="font-pixel-ui text-xs sm:text-sm font-bold text-[#f3d078] truncate">
                            {recipe.namePt}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 font-pixel-ui text-[10px] font-bold border shrink-0 ${
                            hasFused
                              ? 'bg-[#c89d54] border-[#f3d078] text-[#090705]'
                              : isReady
                              ? 'bg-[#4e9a67] border-[#7ac78f] text-[#090705]'
                              : activePrimary || activeSecondary
                              ? 'bg-[#5c1916] border-[#b83630] text-[#f3d078]'
                              : 'bg-[#1d1612] border-[#3d2e24] text-[#9e8f7a]'
                          }`}
                        >
                          {hasFused
                            ? 'Fundida'
                            : isReady
                            ? 'Pronta'
                            : activePrimary || activeSecondary
                            ? 'Em Curso'
                            : 'Selada'}
                        </span>
                      </div>
                      <span className="font-pixel text-base text-[#9e8f7a] block mb-2">
                        {recipe.name}
                      </span>

                      {/* Clean Hairline Formula Band */}
                      <div className="border-y border-[#241b15] py-1.5 mb-2 flex flex-wrap items-center gap-1.5 font-pixel text-base">
                        <span
                          className={
                            activePrimary && activePrimary.level >= 7
                              ? 'text-[#7ac78f] font-bold'
                              : 'text-[#f3d078]'
                          }
                        >
                          {primary?.namePt} ({activePrimary ? `Lv.${activePrimary.level}/7` : 'Lv.7'})
                        </span>
                        <span className="text-[#c89d54] font-bold">+</span>
                        <span
                          className={
                            activeSecondary && activeSecondary.level >= 5
                              ? 'text-[#7ac78f] font-bold'
                              : 'text-[#e8dcc8]'
                          }
                        >
                          {secondary?.namePt} ({activeSecondary ? `Lv.${activeSecondary.level}/5` : 'Lv.5'})
                        </span>
                      </div>

                      <p className="font-pixel text-base text-[#e8dcc8] leading-snug">
                        {recipe.descriptionPt}
                      </p>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-[#241b15] flex items-center justify-between font-pixel text-base text-[#9e8f7a]">
                      <span>
                        Dano: <strong className="text-[#f3d078] tabular-nums">{fused?.baseDamage}</strong>
                      </span>
                      <span>
                        Elemento: <strong className="text-[#e8dcc8] uppercase">{fused?.tag}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: BASE MAGICS & PASSIVE MAGICS */}
        {tab === 'spells' && (
          <div className="space-y-5">
            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#7ac78f] mb-2.5 flex items-center gap-2">
                <PixelSpellGlyph kind="shield" color="#4e9a67" className="w-4 h-4" />
                <span>Magias Passivas Básicas ({PASSIVE_MAGIC_LIST.length}) · Atributos Base</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {PASSIVE_MAGIC_LIST.map((passive) => (
                  <div
                    key={passive.id}
                    className="p-3 bg-[#0e1812] border-2 border-[#39734d] flex flex-col justify-between"
                    style={{ borderLeftWidth: '4px', borderLeftColor: '#7ac78f' }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-pixel-ui text-xs font-bold text-[#f3d078]">
                          {passive.namePt}
                        </span>
                        <span className="font-pixel text-base text-[#7ac78f] shrink-0">
                          Máx Lv.{passive.maxLevel}
                        </span>
                      </div>
                      <span className="font-pixel text-sm text-[#9e8f7a] block mb-1">
                        {passive.name}
                      </span>
                      <p className="font-pixel text-base text-[#e8dcc8] leading-snug mb-1.5">
                        {passive.descriptionPt}
                      </p>
                    </div>
                    <div className="pt-1.5 border-t border-[#1f3325] font-pixel text-base text-[#7ac78f]">
                      {passive.perLevelDescPt}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#d98a4e] mb-2.5 flex items-center gap-2">
                <PixelSpellGlyph kind="fire" className="w-4 h-4" />
                <span>Magias de Combate ({baseSpellList.length})</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {baseSpellList.map((spell) => (
                  <div
                    key={spell.id}
                    className="codex-folio-spine p-3.5 flex flex-col justify-between"
                    style={{ borderLeftWidth: '5px', borderLeftColor: spell.color || '#c89d54' }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelSpellGlyph
                            kind={spell.tag || spell.icon || 'arcane'}
                            color={spell.color}
                            className="w-4 h-4"
                          />
                          <span className="font-pixel-ui text-xs sm:text-sm font-bold text-[#f3d078] truncate">
                            {spell.namePt}
                          </span>
                        </div>
                        <span className="font-pixel text-base text-[#7ac78f] shrink-0">
                          Máx Lv.{spell.maxLevel}
                        </span>
                      </div>
                      <span className="font-pixel text-base text-[#9e8f7a] block mb-1.5">
                        {spell.name}
                      </span>

                      <p className="font-pixel text-base text-[#e8dcc8] leading-snug mb-2">
                        {spell.descriptionPt}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#241b15] flex items-center justify-between font-pixel text-base text-[#9e8f7a]">
                      <span>
                        Dano: <strong className="text-[#e8dcc8] tabular-nums">{spell.baseDamage}</strong>
                      </span>
                      <span>
                        Recarga: <strong className="text-[#e8dcc8] tabular-nums">{spell.baseCooldown}s</strong>
                      </span>
                      <span>
                        Elemento: <strong className="text-[#f3d078] uppercase">{spell.tag}</strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ENEMY TYPES, RESISTANCES, WEAKNESSES & SWARM BEHAVIOR */}
        {tab === 'enemies' && (
          <div className="space-y-4">
            <div className="instrument-bar p-3 border-l-4 border-l-[#b83630] font-pixel text-lg text-[#e8dcc8] leading-snug">
              <strong className="text-[#f3d078]">Comportamento de Enxame:</strong> As hordas combinam enxames
              frontais (cercam rotas de fuga), flanqueadores velozes, artilharia que mantém distância segura e
              criaturas que deixam perigos ao morrer. Explorar{' '}
              <strong className="text-[#7ac78f]">Fraquezas (+25% dano)</strong> e evitar{' '}
              <strong className="text-[#fca5a5]">Resistências (-22% dano)</strong> é vital nas ondas avançadas.
            </div>

            {/* Race Filter Index */}
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => {
                  triggerUiTick('tab');
                  setEnemyRaceFilter('all');
                }}
                className={`px-2.5 py-1 border-2 font-pixel-ui text-[11px] font-bold cursor-pointer transition-colors ${
                  enemyRaceFilter === 'all'
                    ? 'bg-[#c89d54] border-[#f3d078] text-[#090705]'
                    : 'bg-[#120d0a] border-[#33271e] text-[#9e8f7a] hover:text-[#e8dcc8]'
                }`}
              >
                Todas ({ENEMY_TYPE_CODEX.length})
              </button>
              {Object.values(RACE_DEFINITIONS).map((race) => (
                <button
                  key={race.id}
                  onClick={() => {
                    triggerUiTick('tab');
                    setEnemyRaceFilter(race.id);
                  }}
                  className={`px-2.5 py-1 border-2 font-pixel-ui text-[11px] font-semibold cursor-pointer transition-colors ${
                    enemyRaceFilter === race.id
                      ? 'bg-[#5c1916] border-[#c89d54] text-[#f3d078]'
                      : 'bg-[#120d0a] border-[#33271e] text-[#9e8f7a] hover:text-[#e8dcc8]'
                  }`}
                >
                  {race.namePt}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ENEMY_TYPE_CODEX.filter(
                (entry) => enemyRaceFilter === 'all' || entry.race === enemyRaceFilter
              ).map((enemy) => {
                const race = RACE_DEFINITIONS[enemy.race];
                return (
                  <div
                    key={enemy.id}
                    className="deed-tablet p-3.5 flex flex-col justify-between gap-2"
                    style={{ borderLeftWidth: '5px', borderLeftColor: race.badgeColor }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-pixel-ui text-xs sm:text-sm font-bold text-[#f3d078]">
                          {enemy.namePt}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0 font-pixel-ui text-[11px]">
                          <span style={{ color: race.badgeColor }}>{race.namePt}</span>
                          <span className="text-[#6e5644]">·</span>
                          <span className="text-[#c4b59e]">{RANK_LABELS_PT[enemy.defaultTier]}</span>
                        </div>
                      </div>

                      <div className="font-pixel text-base text-[#d98a4e] leading-none mb-1.5">
                        {enemy.name} · Enxame: {enemy.swarmRolePt}
                      </div>

                      <p className="font-pixel text-base text-[#e8dcc8] leading-snug mb-2">
                        {enemy.swarmBehaviorPt}
                      </p>

                      {/* Clean Hairline Weakness/Resistance Register */}
                      <div className="border-t border-[#241b15] pt-2 font-pixel text-base space-y-0.5">
                        {race.weakTags.length > 0 && (
                          <div className="text-[#7ac78f]">
                            Fraqueza (+25%): <strong>{race.weakTags.join(', ').toUpperCase()}</strong>
                          </div>
                        )}
                        {race.resistTags.length > 0 ? (
                          <div className="text-[#fca5a5]">
                            Resiste (-22%): <strong>{race.resistTags.join(', ').toUpperCase()}</strong>
                          </div>
                        ) : (
                          <div className="text-[#9e8f7a]">Sem resistência elemental</div>
                        )}
                        {(race.freezeImmune ||
                          race.bonusArmorRatio ||
                          enemy.id === 'bulwark' ||
                          enemy.id === 'chrono_gear' ||
                          race.lifestealRatio) && (
                          <div className="text-[#d9cbb4] text-base pt-0.5">
                            Traços:{' '}
                            {[
                              race.freezeImmune ? 'Imune a Gelo' : null,
                              race.bonusArmorRatio || enemy.id === 'bulwark' || enemy.id === 'chrono_gear'
                                ? 'Blindado'
                                : null,
                              race.lifestealRatio ? 'Dreno Vital' : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-1.5 border-t border-[#241b15] font-pixel text-base text-[#c4b59e] leading-tight">
                      Tática: {enemy.combatTipsPt}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: CHEST-ONLY LOOT CODEX */}
        {tab === 'artifacts' && (
          <div className="space-y-5">
            <div className="instrument-bar p-3 border-l-4 border-l-[#c89d54] font-pixel text-lg text-[#e8dcc8]">
              <strong className="text-[#f3d078]">Regra Absoluta dos Baús:</strong> Todos os equipamentos,
              relíquias e artefatos divinos existem apenas dentro de Baús. Cada baú apresenta{' '}
              <strong className="text-[#f3d078]">2 opções distintas (Comum)</strong> ou{' '}
              <strong className="text-[#f3d078]">3 opções distintas (Raro, Épico e Divino)</strong> sem repetição no mesmo baú, com{' '}
              <strong className="text-[#7ac78f]">1,5% / 4% / 8,5%</strong> de chance de Relíquia (Comum/Raro/Épico) e Artefatos Divinos exclusivos em Baús Divinos.
            </div>

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#fff5e4] mb-2.5 flex items-center gap-2">
                <PixelCrownIcon className="w-4 h-4" />
                <span>Artefatos Divinos (Exclusivos de Baú Divino)</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DIVINE_RELICS.map((art) => (
                  <div
                    key={art.id}
                    className="soul-pact-plate p-3.5"
                    style={{ borderLeftWidth: '5px', borderLeftColor: '#f3d078' }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-pixel-ui text-xs sm:text-sm font-bold text-[#fff5e4]">
                        {art.namePt}
                      </span>
                      <span className="font-pixel-ui text-[10px] font-bold px-1.5 py-0.5 bg-[#5c1916] border border-[#f3d078] text-[#fff5e4]">
                        Divino
                      </span>
                    </div>
                    <p className="font-pixel text-base text-[#e8dcc8] leading-tight">
                      {art.descriptionPt}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#7ac78f] mb-2.5 flex items-center gap-2">
                <PixelShardIcon className="w-4 h-4" color="#4e9a67" />
                <span>Relíquias Ancestrais (Baús Comum / Raro / Épico)</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ARTIFACTS.map((art) => (
                  <div
                    key={art.id}
                    className="deed-tablet p-3.5"
                    style={{ borderLeftWidth: '4px', borderLeftColor: '#4e9a67' }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-pixel-ui text-xs sm:text-sm font-bold text-[#f3d078]">
                        {art.namePt}
                      </span>
                      <span className="font-pixel-ui text-[10px] font-bold text-[#7ac78f]">
                        Relíquia
                      </span>
                    </div>
                    <p className="font-pixel text-base text-[#e8dcc8] leading-tight">
                      {art.descriptionPt}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#d98a4e] mb-2.5 flex items-center gap-2">
                <PixelChestIcon className="w-4 h-4" />
                <span>Itens de Suporte &amp; Instinto do Berserker (Exclusivos de Baús)</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SUPPORT_ARTIFACTS.map((art) => (
                  <div
                    key={art.id}
                    className="instrument-bar p-3"
                  >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-pixel-ui text-xs sm:text-sm font-bold text-[#e8dcc8]">
                          {art.namePt}
                        </span>
                        <span className="font-pixel-ui text-[10px] uppercase text-[#c89d54]">
                          {art.rarity} · Máx {getItemMaxStacks(art.id)}x
                        </span>
                      </div>
                      <p className="font-pixel text-base text-[#c4b59e] leading-tight">
                        {art.descriptionPt}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        {/* TAB 5: GUIDE */}
        {tab === 'lore' && (
          <div className="space-y-3 font-pixel text-lg text-[#e8dcc8] leading-snug">
            <div className="instrument-bar p-3.5 border-l-4 border-l-[#c89d54]">
              <h4 className="font-pixel-ui text-sm font-bold text-[#f3d078] mb-1.5">
                Sistema de Baús, Escolhas &amp; Mercado Negro
              </h4>
              <p className="text-[#c4b59e]">
                Baús possuem cadência controlada e exibem 2 opções (Comum) ou 3 opções distintas (Raro, Épico e Divino) para escolher 1 item sem duplicatas. Inimigos não derrubam itens diretos — apenas Baús e Fragmentos Abissais. Use o Mercado Negro [K] para reciclar itens repetidos ou aprimorá-los até +5.
              </p>
            </div>

            <div className="instrument-bar p-3.5 border-l-4 border-l-[#4e9a67]">
              <h4 className="font-pixel-ui text-sm font-bold text-[#7ac78f] mb-1.5">
                {BOSS_ORDER_BY_TIER.length} Chefes (Incl. 6 ULTRA HARD), {Object.keys(RACE_DEFINITIONS).length} Raças &amp; Eventos da Morte
              </h4>
              <p className="text-[#c4b59e]">
                São {BOSS_ORDER_BY_TIER.length} Chefes organizados por Rank e Classe de Poder (Tier I a X), incluindo 6 Soberanos ULTRA HARD nas ondas 15, 20, 22, 25, 27 e 30+, encontros Duplos a partir da Onda 22 e {Object.keys(RACE_DEFINITIONS).length} Raças distintas. Eventos da Morte nunca coincidem com ondas de Chefe.
              </p>
            </div>

            <div className="p-3.5 bg-[#120d0a] border-2 border-[#4d3b2d]">
              <h4 className="font-pixel-ui text-sm font-bold text-[#f3d078] mb-2.5">
                Panteão dos {BOSS_ORDER_BY_TIER.length} Chefes do Abismo
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BOSS_ORDER_BY_TIER.map((bossId) => {
                  const boss = BOSS_DEFINITIONS[bossId];
                  const raceName = RACE_DEFINITIONS[boss.race]?.namePt || boss.race;
                  return (
                    <div
                      key={bossId}
                      className="deed-tablet p-2.5"
                      style={{
                        borderLeftWidth: '4px',
                        borderLeftColor: boss.ultraHard ? '#ef4444' : boss.glowColor,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="font-pixel-ui text-xs font-bold text-[#f3d078] truncate">
                          {boss.titlePt}
                        </span>
                        <span className="font-pixel-ui text-[9px] text-[#fca5a5] shrink-0">
                          {boss.ultraHard ? `ULTRA HARD · W${boss.minWave}+` : boss.tierRoman}
                        </span>
                      </div>
                      <div className="font-pixel text-sm text-[#c89d54]">
                        {raceName} · {boss.primaryNamePt} / {boss.specialNamePt}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="instrument-bar p-3.5 border-l-4 border-l-[#b83630]">
              <h4 className="font-pixel-ui text-sm font-bold text-[#c43c35] mb-1.5">
                Habilidades Ativas, Lich &amp; Elementalista
              </h4>
              <p className="text-[#c4b59e]">
                Pressione [ESPAÇO] ou [Q] para usar a Habilidade Ativa da sua classe. O Lich ergue monstros abatidos como mortos-vivos; o Elementalista firma Contratos Espirituais no HUD até conjurar o Deus dos Espíritos.
              </p>
            </div>

            <div className="p-3.5 bg-[#120d0a] border-2 border-[#4d3b2d]">
              <h4 className="font-pixel-ui text-sm font-bold text-[#f3d078] mb-2.5">
                Bestiário: As {Object.keys(RACE_DEFINITIONS).length} Raças do Abismo
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {Object.values(RACE_DEFINITIONS).map((race) => (
                  <div
                    key={race.id}
                    className="deed-tablet p-3"
                    style={{ borderLeftWidth: '4px', borderLeftColor: race.badgeColor }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className="font-pixel-ui text-xs font-bold"
                        style={{ color: race.badgeColor }}
                      >
                        {race.namePt}
                      </span>
                      <span className="font-pixel text-sm text-[#9e8f7a]">{race.name}</span>
                    </div>
                    <p className="font-pixel text-base text-[#e8dcc8] leading-snug mb-1.5">
                      {race.descriptionPt}
                    </p>
                    <div className="font-pixel text-sm space-y-0.5 border-t border-[#241b15] pt-1.5">
                      {race.weakTags.length > 0 && (
                        <div className="text-[#7ac78f]">
                          Fraqueza: {race.weakTags.join(', ').toUpperCase()}
                        </div>
                      )}
                      {race.resistTags.length > 0 && (
                        <div className="text-[#fca5a5]">
                          Resiste: {race.resistTags.join(', ').toUpperCase()}
                        </div>
                      )}
                      {(race.freezeImmune || race.lifestealRatio || race.bonusArmorRatio) && (
                        <div className="text-[#d9cbb4]">
                          {[
                            race.freezeImmune ? 'Imune a Gelo' : null,
                            race.lifestealRatio ? 'Dreno Vital' : null,
                            race.bonusArmorRatio ? 'Blindado' : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </GrimoireFolio>
  );
};
