import React, { useEffect, useState } from 'react';
import { Clock, Crown, Shield, Skull, Sparkles, Sword, Trophy } from 'lucide-react';
import type {
  FeaturedMatchSnapshotDto,
  FeaturedRunCategoryKey,
  PublicPlayerMatchProfileDto,
} from '../firebase';
import { BASE_SPELLS, FUSION_RECIPES, PASSIVE_MAGICS, SPELL_INFUSIONS } from '../game/spells';
import { CLASSES, SUBJECTS } from '../game/subjects';
import type { ClassId, PassiveMagicId, SpellId, SubjectId } from '../game/types';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';
import {
  GrimoireFolio,
  PixelCornerBrackets,
  PixelSpellGlyph,
  PixelWaxSealDiamond,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface MatchDetailModalProps {
  profile: PublicPlayerMatchProfileDto;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<FeaturedRunCategoryKey, string> = {
  bestWave: 'Melhor Onda',
  totalDamageDealt: 'Maior Dano',
  monstersSlain: 'Mais Abates',
  latest: 'Partida Recente',
};

const RARITY_COLOR: Record<string, string> = {
  common: '#9e8f7a',
  rare: '#60a5fa',
  epic: '#c084fc',
  legendary: '#f59e0b',
  divine: '#fef08a',
  mythic: '#f43f5e',
};

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatCompact(value: number): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.round(n).toLocaleString('pt-BR');
}

export const MatchDetailModal: React.FC<MatchDetailModalProps> = ({ profile, onClose }) => {
  const initialCategory: FeaturedRunCategoryKey =
    profile.availableCategories.find((c) => c.key === profile.sortBy)?.key ||
    profile.availableCategories[0]?.key ||
    profile.sortBy;

  const [selectedCat, setSelectedCat] = useState<FeaturedRunCategoryKey>(initialCategory);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const activeMatch: FeaturedMatchSnapshotDto | null =
    profile.availableCategories.find((c) => c.key === selectedCat)?.match ||
    profile.featuredMatch ||
    null;

  const classId = (activeMatch?.characterClass || 'wizard') as ClassId;
  const subjectId = (activeMatch?.subject || 'human') as SubjectId;
  const classDef = CLASSES[classId];
  const subjectDef = SUBJECTS[subjectId];

  const avgDps = activeMatch
    ? activeMatch.avgDps > 0
      ? activeMatch.avgDps
      : activeMatch.durationSeconds > 0
      ? Math.round(activeMatch.totalDamageDealt / activeMatch.durationSeconds)
      : 0
    : 0;

  return (
    <GrimoireFolio
      title={`Registro de Batalha · ${profile.displayName} ${profile.tag}`}
      subtitle={`Posição #${profile.rank} de ${profile.totalPlayers} · Critério: ${CATEGORY_LABELS[profile.sortBy]}`}
      icon={<Trophy className="w-6 h-6 text-[#f3d078]" />}
      onClose={onClose}
      closeLabel="Fechar Perfil da Partida"
      maxWidthClass="max-w-4xl"
      zIndexClass="z-[60]"
    >
      {/* Category Switcher when player has multiple recorded featured runs */}
      {profile.availableCategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-3 shrink-0">
          <span className="font-pixel-ui text-[10px] text-[#9e8f7a] mr-1">Partida Exibida:</span>
          {profile.availableCategories.map((cat) => {
            const active = cat.key === selectedCat;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  triggerUiTick('tab');
                  setSelectedCat(cat.key);
                }}
                className={`px-2.5 py-1 border-2 font-pixel-ui text-[10px] cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#3b1512] border-[#f3d078] text-[#f3d078]'
                    : 'bg-[#140e0b] border-[#33271e] text-[#c4b59e] hover:border-[#8c6626]'
                }`}
              >
                {CATEGORY_LABELS[cat.key]} (W{cat.match.waveReached})
              </button>
            );
          })}
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1 space-y-3.5">
        {!activeMatch ? (
          <div className="instrument-bar p-6 text-center space-y-2">
            <div className="font-pixel-ui text-xs text-[#f3d078]">
              Registro Histórico Acumulado (Sem Detalhes da Build)
            </div>
            <p className="font-pixel text-lg text-[#c4b59e]">
              Este sobrevivente consolidou seus recordes antes do registro detalhado de builds. Os totais acumulados permanecem preservados abaixo:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <div className="grimoire-recess p-2.5">
                <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">ABATES TOTAIS</div>
                <div className="font-pixel-ui text-sm text-[#e8dcc8] mt-1 tabular-nums">
                  {formatCompact(profile.entry.monstersSlain)}
                </div>
              </div>
              <div className="grimoire-recess p-2.5">
                <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">DANO TOTAL</div>
                <div className="font-pixel-ui text-sm text-[#f3d078] mt-1 tabular-nums">
                  {formatCompact(profile.entry.totalDamageDealt)}
                </div>
              </div>
              <div className="grimoire-recess p-2.5">
                <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">MELHOR ONDA</div>
                <div className="font-pixel-ui text-sm text-[#7ac78f] mt-1 tabular-nums">
                  W{profile.entry.bestWave}
                </div>
              </div>
              <div className="grimoire-recess p-2.5">
                <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">PARTIDAS</div>
                <div className="font-pixel-ui text-sm text-[#e8dcc8] mt-1 tabular-nums">
                  {profile.entry.matchesCount}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Section 1: General Match Overview */}
            <div className="relative grimoire-recess p-3.5 sm:p-4 border-2 border-[#4d3b2d]">
              <PixelCornerBrackets tone="gold" />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="w-16 h-16 sanctum-alcove flex items-center justify-center shrink-0"
                    style={{ borderColor: subjectDef?.color || '#c89d54' }}
                  >
                    <PixelCharacterPortrait
                      subject={subjectDef ? subjectId : 'human'}
                      charClass={classDef ? classId : 'wizard'}
                      size={52}
                      animated={false}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-pixel-ui text-sm font-bold text-[#f3d078]">
                        {profile.displayName}
                      </span>
                      <span className="font-pixel-ui text-xs text-[#9e8f7a]">{profile.tag}</span>
                      <span className="px-2 py-0.5 bg-[#291712] border border-[#c89d54] font-pixel-ui text-[9px] text-[#f3d078]">
                        #{profile.rank} NO RANKING
                      </span>
                    </div>
                    <div className="font-pixel text-xl text-[#e8dcc8] leading-tight mt-1">
                      {classDef?.namePt || activeMatch.characterClass} ·{' '}
                      <span style={{ color: subjectDef?.color || '#7ac78f' }}>
                        {subjectDef?.namePt || activeMatch.subject}
                      </span>
                    </div>
                    <div className="font-pixel text-base text-[#c4b59e] flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                      <span>
                        Modo:{' '}
                        <strong className="text-[#7dd3fc]">
                          {activeMatch.mode === 'dungeon' ? 'Masmorra Solo' : 'Abismo Infinito'}
                        </strong>
                      </span>
                      <span>
                        Onda Final: <strong className="text-[#7ac78f]">W{activeMatch.waveReached}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#f3d078]" />
                        <strong>{formatDuration(activeMatch.durationSeconds)}</strong>
                      </span>
                      <span>
                        Velocidade:{' '}
                        <strong className="text-[#f3d078]">{activeMatch.gameSpeed || 1}X</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {activeMatch.activeSkill && (
                  <div className="bg-[#120d0a] border border-[#3d2e24] px-3 py-2 shrink-0 sm:max-w-[230px]">
                    <div className="font-pixel-ui text-[9px] text-[#d98a4e] uppercase">
                      Habilidade Ativa
                    </div>
                    <div className="font-pixel text-lg text-[#f3d078] leading-tight">
                      {activeMatch.activeSkill.namePt}
                    </div>
                    <div className="font-pixel text-sm text-[#9e8f7a]">
                      Recarga base: {activeMatch.activeSkill.cooldown}s
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Section 2: Combat Statistics */}
            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#c89d54] mb-2 flex items-center gap-1.5">
                <Sword className="w-3.5 h-3.5" />
                <span>Estatísticas de Combate</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="instrument-bar p-2.5">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">Dano da Partida</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#f3d078] tabular-nums mt-0.5">
                    {formatCompact(activeMatch.totalDamageDealt)}
                  </div>
                  {Math.round(profile.entry.totalDamageDealt) !== Math.round(activeMatch.totalDamageDealt) && (
                    <div className="font-pixel text-xs text-[#9e8f7a] tabular-nums mt-0.5">
                      Acumulado: {formatCompact(profile.entry.totalDamageDealt)}
                    </div>
                  )}
                </div>
                <div className="instrument-bar p-2.5">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">DPS Médio</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#fb923c] tabular-nums mt-0.5">
                    {formatCompact(avgDps)}/s
                  </div>
                </div>
                <div className="instrument-bar p-2.5">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">Inimigos Eliminados</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#e8dcc8] tabular-nums mt-0.5 flex items-center gap-1">
                    <Skull className="w-3.5 h-3.5 text-[#ef4444]" />
                    <span>{formatCompact(activeMatch.monstersSlain)}</span>
                  </div>
                </div>
                <div className="instrument-bar p-2.5">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">Chefes Derrotados</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#ef4444] tabular-nums mt-0.5 flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5" />
                    <span>{activeMatch.bossesSlain}</span>
                  </div>
                </div>
                <div className="instrument-bar p-2.5">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">Maior Dano (1 Golpe)</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#facc15] tabular-nums mt-0.5">
                    {activeMatch.highestHit > 0 ? formatCompact(activeMatch.highestHit) : '—'}
                  </div>
                </div>
                <div className="instrument-bar p-2.5">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">Nível Alcançado</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#7dd3fc] tabular-nums mt-0.5">
                    Nv.{activeMatch.levelReached}
                  </div>
                </div>
                <div className="instrument-bar p-2.5">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">Baús Abertos</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#c89d54] tabular-nums mt-0.5">
                    {activeMatch.chestsOpened}
                  </div>
                </div>
                <div className="instrument-bar p-2.5">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a]">Ondas da Morte</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#c084fc] tabular-nums mt-0.5">
                    {activeMatch.deathWavesSurvived}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Build Breakdown */}
            <div className="space-y-3">
              {/* Fusions */}
              {activeMatch.fusedSpells.length > 0 && (
                <div>
                  <h3 className="font-pixel-ui text-xs font-bold text-[#f3d078] mb-1.5 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Fusões Arcanas ({activeMatch.fusedSpells.length})</span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {activeMatch.fusedSpells.map((fid) => {
                      const fusionDef =
                        FUSION_RECIPES.find((f) => f.id === fid) || BASE_SPELLS[fid as SpellId];
                      return (
                        <div
                          key={fid}
                          className="px-3 py-1.5 bg-[#291712] border-2 border-[#f3d078] flex items-center gap-2"
                        >
                          <PixelWaxSealDiamond className="w-2.5 h-2.5" color="#f3d078" />
                          <span className="font-pixel-ui text-xs text-[#f3d078]">
                            {fusionDef?.namePt || fid}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Active Spells */}
              <div>
                <h3 className="font-pixel-ui text-xs font-bold text-[#7dd3fc] mb-1.5">
                  Magias Escolhidas ({activeMatch.activeSpells.length})
                </h3>
                {activeMatch.activeSpells.length === 0 ? (
                  <div className="instrument-bar p-2.5 font-pixel text-base text-[#9e8f7a]">
                    {activeMatch.mode === 'dungeon'
                      ? 'Modo Masmorra utiliza armas, sinergias e relíquias de classe listadas abaixo.'
                      : 'Nenhuma magia adicional registrada.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {activeMatch.activeSpells.map((sp) => {
                      const def = BASE_SPELLS[sp.id as SpellId];
                      return (
                        <div
                          key={sp.id}
                          className="grimoire-recess p-2.5 border border-[#3d2e24] flex items-start gap-2.5"
                        >
                          <PixelSpellGlyph
                            kind={def?.tag || def?.icon || 'arcane'}
                            color={def?.color || '#7dd3fc'}
                            className="w-4 h-4 mt-0.5 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-pixel-ui text-[11px] font-bold text-[#e8dcc8] truncate">
                                {def?.namePt || sp.id}
                              </span>
                              <span className="font-pixel-ui text-[10px] text-[#f3d078] shrink-0">
                                Nv.{sp.level}
                              </span>
                            </div>
                            {sp.totalDamageDealt !== undefined && sp.totalDamageDealt > 0 && (
                              <div className="font-pixel text-sm text-[#7ac78f]">
                                Dano: {formatCompact(sp.totalDamageDealt)}
                              </div>
                            )}
                            {sp.infusions && sp.infusions.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {sp.infusions.map((infId) => {
                                  const inf = SPELL_INFUSIONS[infId];
                                  return (
                                    <span
                                      key={infId}
                                      className="px-1.5 py-0.5 bg-[#0b0806] border text-[10px] font-pixel"
                                      style={{
                                        borderColor: inf?.color || '#c084fc',
                                        color: inf?.color || '#c084fc',
                                      }}
                                    >
                                      {inf?.namePt || infId}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Items, Relics & Artifacts */}
              <div>
                <h3 className="font-pixel-ui text-xs font-bold text-[#c89d54] mb-1.5">
                  Itens, Relíquias &amp; Artefatos ({activeMatch.items.length})
                </h3>
                {activeMatch.items.length === 0 ? (
                  <div className="instrument-bar p-2.5 font-pixel text-base text-[#9e8f7a]">
                    Nenhum item ou artefato coletado nesta partida.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {activeMatch.items.map((item, idx) => {
                      const col = RARITY_COLOR[item.rarity] || '#9e8f7a';
                      return (
                        <div
                          key={`${item.id}_${idx}`}
                          className="grimoire-recess p-2 border-l-4 flex items-center justify-between gap-2"
                          style={{ borderLeftColor: col }}
                        >
                          <div className="min-w-0">
                            <div className="font-pixel-ui text-[11px] font-bold text-[#e8dcc8] truncate">
                              {item.namePt}
                            </div>
                            <div className="font-pixel text-sm uppercase" style={{ color: col }}>
                              {item.rarity}
                              {item.kind ? ` · ${item.kind}` : ''}
                            </div>
                          </div>
                          <span className="font-pixel-ui text-[10px] text-[#f3d078] shrink-0">
                            Nv.{item.level}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Passive Magics */}
              {activeMatch.activePassives.length > 0 && (
                <div>
                  <h3 className="font-pixel-ui text-xs font-bold text-[#7ac78f] mb-1.5 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Melhorias Passivas ({activeMatch.activePassives.length})</span>
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {activeMatch.activePassives.map((p) => {
                      const pDef = PASSIVE_MAGICS[p.id as PassiveMagicId];
                      return (
                        <div
                          key={p.id}
                          className="px-2.5 py-1 bg-[#140e0b] border border-[#3d2e24] flex items-center gap-1.5"
                        >
                          <span
                            className="w-2 h-2 shrink-0"
                            style={{ backgroundColor: pDef?.color || '#7ac78f' }}
                          />
                          <span className="font-pixel text-base text-[#e8dcc8]">
                            {pDef?.namePt || p.id}
                          </span>
                          <span className="font-pixel-ui text-[9px] text-[#f3d078]">
                            Nv.{p.level}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </GrimoireFolio>
  );
};
