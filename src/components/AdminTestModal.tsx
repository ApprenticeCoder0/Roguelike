import React, { useEffect, useState } from 'react';
import type { GameEngine } from '../game/engine';
import { BASE_SPELLS, FUSION_RECIPES, SPELL_INFUSIONS } from '../game/spells';
import { BOSS_DEFINITIONS, BOSS_ORDER_BY_TIER, DEATH_EVENT_CATALOG } from '../game/waves';
import { POWER_CLASSES, RACE_DEFINITIONS } from '../game/bestiary';
import type { BossArchetype, ChestTier, SpellId, SpellInfusionType } from '../game/types';
import {
  GrimoireFolio,
  GrimoireTabNav,
  PixelChestIcon,
  PixelChevronIcon,
  PixelCrownIcon,
  PixelShardIcon,
  PixelSkullIcon,
  PixelSpellGlyph,
  PixelSwordIcon,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface AdminTestModalProps {
  engine: GameEngine;
  adminEmail: string | null;
  serverUpdating?: boolean;
  onToggleServerUpdating?: (nextUpdating: boolean) => Promise<void>;
  onSyncCollections: () => void;
  onClose: (resume?: boolean) => void;
}

type AdminTab = 'hero' | 'spells' | 'waves_bosses' | 'loot_events';

const ALL_BASE_SPELL_IDS = (Object.keys(BASE_SPELLS) as SpellId[]).filter(
  (id) => !BASE_SPELLS[id].isFusion
);

export const AdminTestModal: React.FC<AdminTestModalProps> = ({
  engine,
  adminEmail,
  serverUpdating = false,
  onToggleServerUpdating,
  onSyncCollections,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('hero');
  const [feedback, setFeedback] = useState<string>(
    'Modo de Testes Administrativos ativo. Escolha qualquer sistema para validar.'
  );
  const [selectedSpellForInfusion, setSelectedSpellForInfusion] = useState<SpellId>(
    engine.activeSpells[0]?.id || 'fireball'
  );
  const [customWave, setCustomWave] = useState<number>(Math.max(1, engine.currentWave));
  const [, forceTick] = useState<number>(0);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose(true);
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [onClose]);

  const diag = engine.adminGetDiagnostics();

  const runAction = (
    msg: string,
    action: () => boolean,
    closeAfter: boolean = false,
    resumeOnClose: boolean = true
  ) => {
    const ok = action();
    onSyncCollections();
    forceTick((n) => n + 1);
    if (ok) triggerUiTick('toggle');
    setFeedback(ok ? msg : 'Ação bloqueada: conta administrativa não autorizada.');
    if (ok && closeAfter) {
      onClose(resumeOnClose);
    }
  };

  return (
    <GrimoireFolio
      title="Câmara de Testes Administrativos (QA)"
      subtitle={
        <span>
          Administrador verificado: <span className="text-[#7ac78f]">{adminEmail || 'ADMIN'}</span> · Teste
          combate, fusões, {BOSS_ORDER_BY_TIER.length} chefes, baús e manutenção ao máximo.
        </span>
      }
      icon={<PixelCrownIcon className="w-6 h-6" />}
      onClose={() => onClose(true)}
      closeLabel="Fechar Console Admin"
      maxWidthClass="max-w-5xl"
      zIndexClass="z-[65]"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-pixel text-base text-[#9e8f7a]">
            <PixelCrownIcon className="w-4 h-4" />
            <span>Atalho rápido durante o jogo: [F9]</span>
          </div>
          <button
            onClick={() => {
              triggerUiTick('select');
              onClose(true);
            }}
            className="px-5 py-2 seal-btn-crimson font-pixel-ui text-xs font-bold text-[#fff5e4] cursor-pointer ml-auto"
          >
            Voltar ao Jogo
          </button>
        </div>
      }
    >
      {/* Live Diagnostics Strip */}
      <div className="instrument-bar grid grid-cols-2 sm:grid-cols-5 divide-x divide-[#241b15] mb-3 shrink-0">
        <div className="p-2.5">
          <div className="font-pixel-ui text-[10px] text-[#9e8f7a]">Onda Atual</div>
          <div className="font-pixel-ui text-sm font-bold text-[#f3d078] tabular-nums">{diag.currentWave}</div>
        </div>
        <div className="p-2.5">
          <div className="font-pixel-ui text-[10px] text-[#9e8f7a]">Inimigos / Chefes</div>
          <div className="font-pixel-ui text-sm font-bold text-[#e8dcc8] tabular-nums">
            {diag.enemies} / <span className="text-[#ef4444]">{diag.bossCount}</span>
          </div>
        </div>
        <div className="p-2.5">
          <div className="font-pixel-ui text-[10px] text-[#9e8f7a]">Projéteis</div>
          <div className="font-pixel-ui text-sm font-bold text-[#38bdf8] tabular-nums">{diag.projectiles}</div>
        </div>
        <div className="p-2.5">
          <div className="font-pixel-ui text-[10px] text-[#9e8f7a]">Partículas Pool</div>
          <div className="font-pixel-ui text-sm font-bold text-[#c084fc] tabular-nums">{diag.activeParticles}/1600</div>
        </div>
        <div className="p-2.5 col-span-2 sm:col-span-1">
          <div className="font-pixel-ui text-[10px] text-[#9e8f7a]">Proteção QA</div>
          <div className="font-pixel-ui text-[11px] font-bold text-[#7ac78f]">
            {diag.invulnerable ? 'Imortal ON' : 'Normal'} · {diag.oneHitKill ? '1-Hit ON' : 'Real'}
          </div>
        </div>
      </div>

      <div className="instrument-bar p-2.5 border-l-4 border-l-[#c89d54] mb-3 font-pixel text-lg text-[#f3d078] shrink-0">
        {feedback}
      </div>

      <GrimoireTabNav<AdminTab>
        activeId={activeTab}
        onSelect={setActiveTab}
        ariaLabel="Abas do Console Admin"
        items={[
          { id: 'hero', label: 'Herói & Servidor', icon: <PixelSwordIcon className="w-4 h-4" /> },
          { id: 'spells', label: 'Magias & Fusões', icon: <PixelSpellGlyph kind="fire" className="w-4 h-4" /> },
          { id: 'waves_bosses', label: `Ondas & ${BOSS_ORDER_BY_TIER.length} Chefes`, icon: <PixelSkullIcon className="w-4 h-4" /> },
          { id: 'loot_events', label: 'Baús, Runas & Eventos', icon: <PixelChestIcon className="w-4 h-4" /> },
        ]}
      />

      {/* Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1 space-y-4">
        {activeTab === 'hero' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <button
              onClick={() =>
                runAction(
                  !diag.invulnerable ? 'Modo Imortal QA ativado.' : 'Modo Imortal QA desativado.',
                  () => {
                    engine.adminToggleInvulnerable();
                    return true;
                  }
                )
              }
              className={`p-3 border-2 text-left cursor-pointer ${
                diag.invulnerable
                  ? 'bg-[#1a3324] border-[#7ac78f] text-[#fff5e4]'
                  : 'pixel-btn-stone text-[#e8dcc8]'
              }`}
            >
              <div className="font-pixel-ui text-xs font-bold mb-1">
                Imortalidade QA: {diag.invulnerable ? 'Ligada' : 'Desligada'}
              </div>
              <div className="font-pixel text-base text-[#9e8f7a]">
                Bloqueia todo dano ao jogador para stress test de chefes e ondas.
              </div>
            </button>

            <button
              onClick={() =>
                runAction(
                  !diag.oneHitKill ? 'Modo 1-Hit Kill QA ativado.' : 'Modo 1-Hit Kill QA desativado.',
                  () => {
                    engine.adminToggleOneHitKill();
                    return true;
                  }
                )
              }
              className={`p-3 border-2 text-left cursor-pointer ${
                diag.oneHitKill
                  ? 'bg-[#4a1614] border-[#ef4444] text-[#fff5e4]'
                  : 'pixel-btn-stone text-[#e8dcc8]'
              }`}
            >
              <div className="font-pixel-ui text-xs font-bold mb-1">
                Abate Instantâneo: {diag.oneHitKill ? 'Ligado' : 'Desligado'}
              </div>
              <div className="font-pixel text-base text-[#9e8f7a]">
                Qualquer magia elimina instantaneamente inimigos e chefes para validar drops.
              </div>
            </button>

            <button
              onClick={() =>
                runAction('HP, Escudo e Recarga da Ativa restaurados ao máximo.', () =>
                  engine.adminFullHealAndShield()
                )
              }
              className="p-3 pixel-btn-stone text-left cursor-pointer"
            >
              <div className="font-pixel-ui text-xs font-bold text-[#7ac78f] mb-1">
                Restaurar Vida + Escudo + Ativa
              </div>
              <div className="font-pixel text-base text-[#9e8f7a]">
                Enche HP, concede 120+ de Escudo e zera o cooldown da classe.
              </div>
            </button>

            <button
              onClick={() =>
                runAction('+500 Fragmentos Abissais adicionados.', () => engine.adminGrantShards(500))
              }
              className="p-3 pixel-btn-stone text-left cursor-pointer"
            >
              <div className="font-pixel-ui text-xs font-bold text-[#c084fc] mb-1">
                +500 Fragmentos Abissais
              </div>
              <div className="font-pixel text-base text-[#9e8f7a]">
                Teste o Mercado Negro (+5 upgrades) e todos os Contratos Espirituais.
              </div>
            </button>

            <button
              onClick={() =>
                runAction(
                  'Nível +1 concedido! Abrindo seleção real de melhoria.',
                  () => engine.adminForceLevelUp(1, true),
                  true,
                  false
                )
              }
              className="p-3 pixel-btn-crimson text-left cursor-pointer"
            >
              <div className="font-pixel-ui text-xs font-bold text-[#f3d078] mb-1">
                Subir +1 Nível (Abrir Modal)
              </div>
              <div className="font-pixel text-base text-[#e8dcc8]">
                Dispara o modal real de Level-Up para validar cartas e passivas.
              </div>
            </button>

            <button
              onClick={() =>
                runAction('+5 Níveis adicionados instantaneamente.', () =>
                  engine.adminForceLevelUp(5, false)
                )
              }
              className="p-3 pixel-btn-stone text-left cursor-pointer"
            >
              <div className="font-pixel-ui text-xs font-bold text-[#38bdf8] mb-1">
                Avançar +5 Níveis Rápido
              </div>
              <div className="font-pixel text-base text-[#9e8f7a]">
                Sobe 5 níveis sem pausar para testar requisitos de evolução.
              </div>
            </button>

            <button
              onClick={() =>
                runAction('Todas as 9 Magias Passivas maximizadas!', () => engine.adminMaxAllPassives())
              }
              className="p-3 pixel-btn-stone text-left cursor-pointer"
            >
              <div className="font-pixel-ui text-xs font-bold text-[#f3d078] mb-1">
                Maximizar 9 Magias Passivas
              </div>
              <div className="font-pixel text-base text-[#9e8f7a]">
                Inteligência, Vitalidade, Conjuração, Efusão, Celeridade, Mira, Concentração, Explorador e Égide no máx.
              </div>
            </button>

            <button
              onClick={() =>
                runAction('Ascensão Deus dos Guardiões ativada!', () => engine.adminTestGodAscension())
              }
              className="p-3 bg-[#2c190a] border-2 border-[#f3d078] text-left cursor-pointer hover:bg-[#3f2410]"
            >
              <div className="font-pixel-ui text-xs font-bold text-[#f3d078] mb-1 flex items-center gap-1.5">
                <PixelCrownIcon className="w-3.5 h-3.5" />
                <span>Ascender: Deus dos Guardiões</span>
              </div>
              <div className="font-pixel text-base text-[#e8dcc8]">
                Transforma imediatamente o herói em Deus dos Guardiões com sentinelas e Raios Celestiais.
              </div>
            </button>

            <button
              onClick={() =>
                runAction('Todos os 7 Contratos Espirituais invocados!', () =>
                  engine.adminSpawnAllSpirits()
                )
              }
              className="p-3 pixel-btn-stone text-left cursor-pointer"
            >
              <div className="font-pixel-ui text-xs font-bold text-[#fb923c] mb-1">
                Invocar Todos os Espíritos (Elementalista)
              </div>
              <div className="font-pixel text-base text-[#9e8f7a]">
                Ativa todos os 7 espíritos (incluindo Rei e Deus dos Espíritos) ao redor do herói.
              </div>
            </button>

            {onToggleServerUpdating && (
              <button
                onClick={() => {
                  triggerUiTick('toggle');
                  void onToggleServerUpdating(!serverUpdating);
                  setFeedback(
                    !serverUpdating
                      ? 'Solicitando ativação do aviso: Servidor em Atualização...'
                      : 'Desativando aviso de Servidor em Atualização...'
                  );
                }}
                className={`p-3 border-2 text-left cursor-pointer ${
                  serverUpdating
                    ? 'bg-[#422006] border-[#f3d078] text-[#fff5e4]'
                    : 'pixel-btn-stone text-[#e8dcc8]'
                }`}
              >
                <div className="font-pixel-ui text-xs font-bold text-[#f3d078] mb-1">
                  Servidor em Atualização: {serverUpdating ? 'ATIVO' : 'Normal'}
                </div>
                <div className="font-pixel text-base text-[#9e8f7a]">
                  Ativa/desativa o aviso global de manutenção exibido no menu e durante a partida.
                </div>
              </button>
            )}
          </div>
        )}

        {activeTab === 'spells' && (
          <div className="space-y-4">
            <div className="instrument-bar p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="font-pixel-ui text-xs font-bold text-[#f3d078]">
                  Injetor de Infusões Elementais (Teste de Partículas de Impacto)
                </span>
                <select
                  value={selectedSpellForInfusion}
                  onChange={(e) => setSelectedSpellForInfusion(e.target.value as SpellId)}
                  aria-label="Selecionar magia para infusão"
                  className="bg-[#17120e] border-2 border-[#c89d54] px-2.5 py-1 font-pixel text-base text-[#f3d078]"
                >
                  {ALL_BASE_SPELL_IDS.map((id) => (
                    <option key={id} value={id}>
                      {BASE_SPELLS[id].namePt} ({BASE_SPELLS[id].tag.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.values(SPELL_INFUSIONS).map((inf) => (
                  <button
                    key={inf.type}
                    onClick={() =>
                      runAction(
                        `Infusão ${inf.namePt} aplicada em ${BASE_SPELLS[selectedSpellForInfusion].namePt}!`,
                        () => engine.adminApplyInfusion(selectedSpellForInfusion, inf.type as SpellInfusionType)
                      )
                    }
                    className="px-2.5 py-1.5 pixel-btn-stone text-xs font-pixel-ui font-bold cursor-pointer"
                    style={{ borderColor: inf.color, color: inf.color }}
                  >
                    + {inf.namePt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#c89d54] mb-2">
                Desbloquear ou Maximizar Magias Base &amp; Expansão ({ALL_BASE_SPELL_IDS.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {ALL_BASE_SPELL_IDS.map((id) => {
                  const def = BASE_SPELLS[id];
                  const owned = engine.activeSpells.find((s) => s.id === id);
                  return (
                    <button
                      key={id}
                      onClick={() =>
                        runAction(`${def.namePt} maximizada (Lv.${def.maxLevel})!`, () =>
                          engine.adminGrantOrMaxSpell(id, true)
                        )
                      }
                      className={`p-2 border-2 text-left cursor-pointer ${
                        owned ? 'bg-[#1c1610] border-[#c89d54]' : 'bg-[#0b0806] border-[#33271e] hover:border-[#c89d54]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-pixel-ui text-xs font-semibold text-[#e8dcc8] truncate">
                          {def.namePt}
                        </span>
                        <span className="font-pixel text-sm uppercase shrink-0" style={{ color: def.color }}>
                          {owned ? `Lv.${owned.level}` : def.tag}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#f3d078] mb-2">
                Forjar Fusão Lendária Instantaneamente ({FUSION_RECIPES.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {FUSION_RECIPES.map((fusion) => (
                  <button
                    key={fusion.id}
                    onClick={() =>
                      runAction(`Fusão ${fusion.namePt} forjada!`, () => engine.adminForceFusion(fusion.id))
                    }
                    className="codex-folio-spine p-2.5 hover:!border-[#f3d078] text-left cursor-pointer"
                  >
                    <div className="font-pixel-ui text-xs font-bold mb-0.5" style={{ color: fusion.color }}>
                      {fusion.namePt}
                    </div>
                    <div className="font-pixel text-sm text-[#9e8f7a]">
                      {BASE_SPELLS[fusion.primarySpell]?.namePt} + {BASE_SPELLS[fusion.secondarySpell]?.namePt}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'waves_bosses' && (
          <div className="space-y-4">
            <div className="instrument-bar p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel-ui text-xs font-bold text-[#f3d078]">Saltar Onda:</span>
                {[1, 5, 10, 15, 22, 25, 30].map((w) => (
                  <button
                    key={w}
                    onClick={() => {
                      setCustomWave(w);
                      runAction(`Onda ajustada para ${w}!`, () => engine.adminJumpToWave(w));
                    }}
                    className="px-2.5 py-1 pixel-btn-stone font-pixel-ui text-xs font-bold text-[#e8dcc8] cursor-pointer"
                  >
                    W{w}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={customWave}
                  onChange={(e) => setCustomWave(Math.max(1, Number(e.target.value) || 1))}
                  aria-label="Número da onda"
                  className="w-16 bg-[#17120e] border-2 border-[#c89d54] px-2 py-1 font-pixel text-base text-[#f3d078]"
                />
                <button
                  onClick={() =>
                    runAction(`Onda ajustada para ${customWave}!`, () => engine.adminJumpToWave(customWave))
                  }
                  className="px-2.5 py-1 pixel-btn-crimson font-pixel-ui text-xs font-bold text-[#fff5e4] cursor-pointer flex items-center gap-1"
                >
                  <span>Ir</span>
                  <PixelChevronIcon className="w-3 h-3" color="#fff5e4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() =>
                    runAction('Enxame de 12 monstros invocado!', () =>
                      engine.adminSpawnEnemyPack('normal', 12)
                    )
                  }
                  className="px-2.5 py-1.5 pixel-btn-stone font-pixel-ui text-xs font-bold text-[#e8dcc8] cursor-pointer"
                >
                  +12 Monstros
                </button>
                <button
                  onClick={() =>
                    runAction('3 Elites invocados!', () => engine.adminSpawnEnemyPack('elite', 3))
                  }
                  className="px-2.5 py-1.5 pixel-btn-stone border-[#c89d54] font-pixel-ui text-xs font-bold text-[#f3d078] cursor-pointer"
                >
                  +3 Elites
                </button>
                <button
                  onClick={() =>
                    runAction('Minichefe Golias invocado!', () =>
                      engine.adminSpawnEnemyPack('miniboss', 1)
                    )
                  }
                  className="px-2.5 py-1.5 pixel-btn-stone border-[#f97316] font-pixel-ui text-xs font-bold text-[#fb923c] cursor-pointer"
                >
                  +1 Minichefe
                </button>
                <button
                  onClick={() =>
                    runAction('Arena limpa de inimigos e projéteis hostis.', () =>
                      engine.adminClearArenaEnemies()
                    )
                  }
                  className="px-2.5 py-1.5 bg-[#4a1614] border-2 border-[#ef4444] font-pixel-ui text-xs font-bold text-[#fca5a5] cursor-pointer flex items-center gap-1.5"
                >
                  <PixelSkullIcon className="w-3.5 h-3.5" color="#fca5a5" />
                  <span>Limpar Arena</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() =>
                  runAction('Duelo Duplo invocado: Kronos + Aurelius!', () =>
                    engine.adminSpawnBoss('warden', 'pontiff')
                  )
                }
                className="px-3 py-2 pixel-btn-crimson font-pixel-ui text-xs font-bold text-[#fff5e4] cursor-pointer"
              >
                Testar Chefes Duplos (Kronos + Aurelius)
              </button>
              <button
                onClick={() =>
                  runAction('Duelo Duplo Apex invocado: Astralis + Cassiel!', () =>
                    engine.adminSpawnBoss('chronos', 'seraph')
                  )
                }
                className="px-3 py-2 pixel-btn-crimson font-pixel-ui text-xs font-bold text-[#f3d078] cursor-pointer"
              >
                Testar Apex Duplo (Astralis + Cassiel)
              </button>
            </div>

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#f3d078] mb-2">
                Invocar Qualquer Um dos {BOSS_ORDER_BY_TIER.length} Chefes ({BOSS_ORDER_BY_TIER.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {BOSS_ORDER_BY_TIER.map((archetype: BossArchetype) => {
                  const def = BOSS_DEFINITIONS[archetype];
                  const raceName = RACE_DEFINITIONS[def.race]?.namePt || def.race;
                  const powerRoman = POWER_CLASSES[def.powerClass]?.roman || def.tierRoman;
                  return (
                    <button
                      key={archetype}
                      onClick={() =>
                        runAction(`Chefe ${def.titlePt} invocado na arena!`, () =>
                          engine.adminSpawnBoss(archetype)
                        )
                      }
                      className={`deed-tablet p-2.5 text-left cursor-pointer ${
                        def.ultraHard
                          ? '!border-[#ef4444] hover:!border-[#f3d078]'
                          : 'hover:!border-[#ef4444]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="font-pixel-ui text-xs font-bold text-[#f3d078] truncate">
                          {def.titlePt}
                        </span>
                        {def.ultraHard && (
                          <span className="px-1 py-0.5 bg-[#5c1916] border border-[#ef4444] font-pixel-ui text-[8px] text-[#fff5e4] shrink-0">
                            ULTRA HARD
                          </span>
                        )}
                      </div>
                      <div className="font-pixel text-sm text-[#c89d54]">
                        {powerRoman} · {raceName}{def.minWave ? ` · W${def.minWave}+` : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'loot_events' && (
          <div className="space-y-4">
            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#f3d078] mb-2">
                Invocar Baús aos Pés do Herói (Caminhe sobre eles para abrir)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    { tier: 'common' as ChestTier, label: 'Baú Comum', color: '#fbbf24' },
                    { tier: 'rare' as ChestTier, label: 'Baú Raro', color: '#60a5fa' },
                    { tier: 'epic' as ChestTier, label: 'Baú Épico', color: '#c084fc' },
                    { tier: 'divine' as ChestTier, label: 'Baú Divino (3x)', color: '#fff5e4' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.tier}
                    onClick={() =>
                      runAction(
                        `${c.label} invocado aos pés do jogador! Feche o console e toque no baú.`,
                        () => engine.adminSpawnChest(c.tier),
                        true
                      )
                    }
                    className="soul-pact-plate p-3 text-left cursor-pointer"
                    style={{ borderColor: c.color }}
                  >
                    <div className="font-pixel-ui text-xs font-bold" style={{ color: c.color }}>
                      {c.label}
                    </div>
                    <div className="font-pixel text-sm text-[#9e8f7a] mt-1">
                      Gera baú ao lado e fecha o console para coleta imediata.
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#38bdf8] mb-2">
                Invocar Runas Mágicas
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={() =>
                    runAction('Runa Imã invocada aos pés do jogador!', () =>
                      engine.adminSpawnRune('magnet'),
                      true
                    )
                  }
                  className="p-3 pixel-btn-stone border-[#38bdf8] text-left cursor-pointer"
                >
                  <div className="font-pixel-ui text-xs font-bold text-[#38bdf8] flex items-center gap-1.5">
                    <PixelShardIcon className="w-4 h-4" color="#38bdf8" />
                    <span>Runa Imã</span>
                  </div>
                  <div className="font-pixel text-base text-[#9e8f7a]">
                    Atrai instantaneamente todos os orbes de mana da arena.
                  </div>
                </button>

                <button
                  onClick={() =>
                    runAction('Runa Destruição invocada aos pés do jogador!', () =>
                      engine.adminSpawnRune('destruction'),
                      true
                    )
                  }
                  className="p-3 pixel-btn-stone border-[#ef4444] text-left cursor-pointer"
                >
                  <div className="font-pixel-ui text-xs font-bold text-[#ef4444] flex items-center gap-1.5">
                    <PixelSpellGlyph kind="fire" color="#ef4444" className="w-4 h-4" />
                    <span>Runa Destruição</span>
                  </div>
                  <div className="font-pixel text-base text-[#9e8f7a]">
                    Detona toda a horda normal na tela para testar drops e partículas.
                  </div>
                </button>
              </div>
            </div>

            <div>
              <h3 className="font-pixel-ui text-xs font-bold text-[#ef4444] mb-2">
                Disparar Eventos da Morte
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {Object.values(DEATH_EVENT_CATALOG).map((ev) => (
                  <button
                    key={ev.id}
                    onClick={() =>
                      runAction(`Evento ${ev.namePt} iniciado!`, () => engine.adminTriggerDeathEvent(ev.id))
                    }
                    className={`p-3 border-2 text-left cursor-pointer ${
                      ev.isHighLevel
                        ? 'bg-[#361110] border-[#f3d078]'
                        : 'bg-[#1f102c] border-[#c084fc]'
                    }`}
                  >
                    <div className="font-pixel-ui text-xs font-bold text-[#fff5e4] mb-1">
                      {ev.namePt}
                    </div>
                    <div className="font-pixel text-base text-[#d4c4ac] leading-tight">
                      {ev.descriptionPt} ({ev.durationSeconds}s → Baú {ev.rewardChestTier.toUpperCase()})
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </GrimoireFolio>
  );
};
