import React, { useState } from 'react';
import {
  Pause,
  Volume2,
  VolumeX,
  Skull,
  BookOpen,
  Gamepad2,
  Activity,
  Store,
  Flame,
  Zap,
  Shield,
  Crown,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { ActiveSpell, Artifact } from '../game/types';
import { HudSnapshot } from '../game/engine';
import { BASE_SPELLS } from '../game/spells';
import { sound } from '../game/audio';
import { triggerUiTick } from './grimoire/AbyssalPrimitives';

interface GameHUDProps {
  snapshot: HudSnapshot;
  activeSpells: ActiveSpell[];
  artifacts: Artifact[];
  isAdminAuthorizedForGod?: boolean;
  onPause: () => void;
  onOpenEncyclopedia: () => void;
  onOpenMarket: () => void;
  onOpenSpiritContracts: () => void;
  onOpenAdminSandbox?: () => void;
  onTriggerActiveSkill: () => void;
  onEvolveGod: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  snapshot,
  activeSpells,
  artifacts,
  isAdminAuthorizedForGod = false,
  onPause,
  onOpenEncyclopedia,
  onOpenMarket,
  onOpenSpiritContracts,
  onOpenAdminSandbox,
  onTriggerActiveSkill,
  onEvolveGod,
}) => {
  const [isMuted, setIsMuted] = useState(sound.getMuted());
  const [showDpsMeter, setShowDpsMeter] = useState(false);

  React.useEffect(() => {
    return sound.subscribeSettings((settings) => {
      setIsMuted(settings.isMuted);
    });
  }, []);

  const {
    stats,
    time: runTime,
    kills,
    level,
    mana,
    reqMana: requiredMana,
    wave,
    waveRemaining,
    abyssalShards,
    berserker,
    activeBoss,
    deathEvent,
    classResource,
    isGamepad: isGamepadConnected,
    gamepadVendor = 'generic',
  } = snapshot;

  const isPlayStationPad = gamepadVendor === 'playstation';
  const skillPrompt = isGamepadConnected ? (isPlayStationPad ? '[△/R2]' : '[Y/RT]') : '[ESP]';
  const marketPrompt = isGamepadConnected ? (isPlayStationPad ? '[L1]' : '[LB]') : '[K]';
  const grimoirePrompt = isGamepadConnected ? (isPlayStationPad ? '[R1]' : '[RB]') : 'LAB';
  const padBadgeLabel =
    gamepadVendor === 'playstation'
      ? 'PS'
      : gamepadVendor === 'xbox'
      ? 'XBOX'
      : gamepadVendor === 'nintendo'
      ? 'SW'
      : 'PAD';

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const muted = sound.toggleMute();
    setIsMuted(muted);
    if (!muted) triggerUiTick('toggle');
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const hpPct = Math.max(0, Math.min(100, (stats.hp / (stats.maxHp || 1)) * 100));
  const shieldPct =
    stats.maxShield > 0 ? Math.max(0, Math.min(100, (stats.shield / stats.maxShield) * 100)) : 0;
  const manaPct = Math.max(0, Math.min(100, (mana / (requiredMana || 1)) * 100));
  const bossHpPct = activeBoss
    ? Math.max(0, Math.min(100, (activeBoss.hp / (activeBoss.maxHp || 1)) * 100))
    : 0;

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-20 flex flex-col justify-between overflow-hidden max-w-full">
      {/* --- FULL-WIDTH TOP SEGMENTED GOLD PIXEL XP BAR --- */}
      <div className="w-full max-w-full min-w-0">
        <div className="w-full h-4 bg-[#0a0806] border-b-4 border-[#4a392d] overflow-hidden">
          <div
            className="h-full xp-bar-pixel transition-all duration-150"
            style={{ width: `${manaPct}%` }}
          />
        </div>

        {/* --- TOP HUD BAR --- */}
        <div className="w-full max-w-full min-w-0 flex flex-wrap sm:flex-nowrap items-start justify-between gap-1.5 sm:gap-2 px-2 pt-2 sm:px-5 sm:pt-3">
          {/* TOP LEFT: Level, HP, Shield & Berserker's Instinct Cluster */}
          <div className="flex flex-col items-start gap-1.5 min-w-0 max-w-full">
            <div className="flex flex-wrap items-start gap-1.5 sm:gap-2 max-w-full">
              <div className="pixel-box px-2 py-1.5 sm:px-3 sm:py-2 flex flex-col gap-1 max-w-full">
                <div className="flex items-center justify-between gap-2 sm:gap-3">
                  <span className="font-pixel-title text-[9px] sm:text-[10px] text-[#f3d078] leading-none">
                    LV.{level}
                  </span>
                  <span className="font-pixel text-sm sm:text-base text-[#e8dcc8] tabular-nums leading-none">
                    {Math.round(stats.hp)}/{Math.round(stats.maxHp)}
                    {stats.shield > 0 ? (
                      <span className="text-[#7dd3fc] ml-1">+{Math.round(stats.shield)}</span>
                    ) : null}
                  </span>
                </div>

                <div className="w-24 sm:w-48 max-w-full h-3 sm:h-3.5 bg-[#1a0908] border-[3px] border-[#4a392d] overflow-hidden relative">
                  <div
                    className="h-full bg-[#c43c35] transition-all duration-100"
                    style={{
                      width: `${hpPct}%`,
                      boxShadow: 'inset 0 3px 0 #e86b64',
                    }}
                  />
                </div>

                {stats.maxShield > 0 && (
                  <div className="w-24 sm:w-48 max-w-full h-2 bg-[#0b131e] border-2 border-[#334155] overflow-hidden">
                    <div
                      className="h-full bg-[#38bdf8] transition-all duration-100"
                      style={{ width: `${shieldPct}%` }}
                    />
                  </div>
                )}
              </div>

              {isGamepadConnected && (
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 pixel-box font-pixel-title text-[9px] text-[#7ac78f] border-[#4e9a67]">
                  <Gamepad2 className="w-3.5 h-3.5 text-[#7ac78f]" />
                  <span>{padBadgeLabel}</span>
                </div>
              )}
            </div>

            {/* Reworked Berserker's Instinct Status Badge */}
            {berserker.owned && (
              <div
                className={`px-2 py-1 border-2 font-pixel-title text-[8px] flex items-center gap-1.5 ${
                  berserker.activeTimer > 0
                    ? 'bg-[#5c1916] border-[#f3d078] text-[#fff5e4]'
                    : berserker.cooldownTimer > 0
                    ? 'bg-[#17120e] border-[#4a392d] text-[#9e8f7a]'
                    : berserker.armed
                    ? 'bg-[#241911] border-[#c89d54] text-[#f3d078]'
                    : 'bg-[#1a1310] border-[#8f2622] text-[#d98a4e]'
                }`}
              >
                <Flame className="w-3 h-3 text-[#f97316] shrink-0" />
                {berserker.activeTimer > 0 ? (
                  <span className="tabular-nums">
                    FÚRIA {Math.ceil(berserker.activeTimer)}S (+15% ATQ/VEL)
                  </span>
                ) : berserker.cooldownTimer > 0 ? (
                  <span className="tabular-nums">
                    INSTINTO CD {Math.ceil(berserker.cooldownTimer)}S
                  </span>
                ) : berserker.armed ? (
                  <span>INSTINTO ARMADO (&lt;30% HP)</span>
                ) : (
                  <span>REARMAR (&gt;50% HP)</span>
                )}
              </div>
            )}
          </div>

          {/* TOP CENTER: Survival Timer, Wave Counter & Active Death Event */}
          <div className="flex flex-col items-center gap-1.5 shrink-0 max-w-full min-w-0">
            <div className="pixel-box px-2.5 py-1.5 sm:px-4 sm:py-2 text-center max-w-full">
              <div className="font-pixel-title text-xs sm:text-base text-[#e8dcc8] tabular-nums leading-none mb-1">
                {formatTime(runTime)}
              </div>
              <div className="font-pixel text-sm sm:text-base text-[#f3d078] uppercase leading-none">
                ONDA {wave} <span className="text-[#9e8f7a]">· {waveRemaining}s</span>
              </div>
            </div>

            {snapshot.chaos?.active && (
              <div
                data-testid="chaos-hud-badge"
                className="px-2.5 py-1 border-2 border-[#c084fc] bg-[#1e0b2e]/95 font-pixel-title text-[7px] sm:text-[8px] text-[#f3e8ff] flex flex-wrap items-center justify-center gap-1.5 max-w-full"
              >
                <span className="text-[#c084fc]">CHAOS</span>
                <span>· CLASSE/RAÇA ×{snapshot.chaos.baseStatsMultiplier}</span>
                <span>· HP INIMIGO ×{snapshot.chaos.enemyHpMultiplier.toFixed(2)}</span>
                <span className="text-[#d8b4fe]">· PRÓX W{snapshot.chaos.nextSurgeWave}</span>
              </div>
            )}

            {snapshot.sandboxTainted && (
              <div className="px-2 py-0.5 border border-[#f3d078] bg-[#241911]/95 font-pixel-title text-[7px] text-[#f3d078]">
                SANDBOX QA · SEM RANKING
              </div>
            )}

            {deathEvent?.active && (
              <div
                className={`px-3 py-1 border-[3px] font-pixel-title text-[8px] sm:text-[9px] flex items-center gap-2 max-w-full ${
                  deathEvent.isHighLevel
                    ? 'bg-[#4a0e0e] border-[#f3d078] text-[#fff5e4]'
                    : 'bg-[#2e1042] border-[#c084fc] text-[#f3e8ff]'
                }`}
              >
                <Skull className="w-3.5 h-3.5 text-[#ef4444] shrink-0" />
                <span className="truncate">
                  {deathEvent.namePt.toUpperCase()} ({Math.ceil(deathEvent.remainingTime)}S)
                </span>
              </div>
            )}
          </div>

          {/* TOP RIGHT: Slain, Abyssal Shards, Black Market & Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto flex-wrap justify-end max-w-full ml-auto sm:ml-0">
            <div className="pixel-box px-2 py-1.5 sm:px-2.5 sm:py-2 flex items-center gap-1">
              <Skull className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#c89d54]" />
              <span className="font-pixel-title text-[9px] sm:text-[10px] text-[#f3d078] tabular-nums leading-none">
                {kills}
              </span>
            </div>

            <button
              onClick={() => {
                triggerUiTick('select');
                onOpenMarket();
              }}
              title="Mercado Negro [K]"
              aria-label="Abrir Mercado Negro"
              className="px-2 py-1.5 sm:px-2.5 sm:py-2 pixel-btn-stone border-[#9c6ba6] hover:border-[#c084fc] text-[#e9d5ff] cursor-pointer flex items-center gap-1.5"
            >
              <Store className="w-3.5 h-3.5 text-[#c084fc]" />
              <span className="font-pixel-title text-[8px] sm:text-[9px] tabular-nums">
                {abyssalShards}
              </span>
              <span className="hidden lg:inline font-pixel-title text-[8px] text-[#9e8f7a]">{marketPrompt}</span>
            </button>

            <button
              onClick={() => {
                triggerUiTick('toggle');
                setShowDpsMeter(!showDpsMeter);
              }}
              title="Medidor de DPS"
              aria-label="Medidor de DPS"
              className={`p-1.5 sm:p-2 pixel-btn-stone cursor-pointer ${
                showDpsMeter ? 'border-[#c89d54] text-[#f3d078]' : 'text-[#e8dcc8]'
              }`}
            >
              <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              onClick={() => {
                triggerUiTick('select');
                onOpenEncyclopedia();
              }}
              title="Grimório Arcano [B]"
              aria-label="Abrir Grimório Arcano"
              className="p-1.5 sm:p-2 pixel-btn-stone text-[#f3d078] cursor-pointer flex items-center gap-1"
            >
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden md:inline font-pixel-title text-[9px] text-[#e8dcc8]">{grimoirePrompt}</span>
            </button>

            <button
              onClick={handleToggleMute}
              title="Áudio [M]"
              aria-label="Alternar Áudio"
              className="p-1.5 sm:p-2 pixel-btn-stone cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#c43c35]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f3d078]" />
              )}
            </button>

            {isAdminAuthorizedForGod && onOpenAdminSandbox && (
              <button
                onClick={onOpenAdminSandbox}
                title="Console Administrativo QA [F9]"
                aria-label="Abrir Console Administrativo QA"
                className="px-2 py-1.5 sm:px-2.5 sm:py-2 bg-[#2b1a0c] border-[3px] border-[#f3d078] hover:bg-[#3f2511] text-[#f3d078] cursor-pointer flex items-center gap-1"
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span className="font-pixel-title text-[8px] sm:text-[9px]">QA</span>
              </button>
            )}

            <button
              onClick={() => {
                triggerUiTick('select');
                onPause();
              }}
              title="Pausar [Esc / P]"
              aria-label="Pausar Jogo"
              className="p-1.5 sm:p-2 pixel-btn-stone cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#e8dcc8]" />
            </button>
          </div>
        </div>

        {/* --- BOSS HEALTH BAR (COMPACT TOP-PINNED, NEVER BLOCKS CENTER ARENA) --- */}
        {activeBoss && (
          <div className="w-full max-w-[calc(100vw-1rem)] sm:max-w-[460px] mx-auto px-2 mt-1.5 pointer-events-none space-y-1">
            <div className="pixel-box-crimson px-2.5 py-1.5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="font-pixel-title text-[9px] sm:text-[10px] text-[#f3d078] flex items-center gap-1.5 min-w-0">
                  <Skull className="w-3.5 h-3.5 text-[#c43c35] shrink-0" />
                  <span className="truncate">{activeBoss.name}</span>
                  {activeBoss.powerClassLabel && (
                    <span className="hidden sm:inline-block px-1 py-0.5 bg-[#1b120d] border border-[#f3d078] text-[7px] text-[#f3d078] shrink-0">
                      {activeBoss.powerClassLabel}
                    </span>
                  )}
                  {activeBoss.raceLabel && (
                    <span className="hidden md:inline-block px-1 py-0.5 bg-[#120e0b] border border-[#4a392d] text-[7px] text-[#e8dcc8] uppercase shrink-0">
                      {activeBoss.raceLabel}
                    </span>
                  )}
                  <span className="px-1 py-0.5 bg-[#090403] border border-[#c89d54] text-[7px] text-[#e8dcc8] shrink-0">
                    F{activeBoss.phase}
                  </span>
                  {activeBoss.vulnerable && (
                    <span className="px-1 py-0.5 bg-[#4e9a67] border border-[#fff5e4] text-[7px] text-[#090705] shrink-0">
                      VULN!
                    </span>
                  )}
                </div>
                <span className="font-pixel text-sm sm:text-base text-[#e8dcc8] tabular-nums leading-none shrink-0">
                  {Math.max(0, Math.round(activeBoss.hp))}/{activeBoss.maxHp}
                </span>
              </div>
              <div className="h-2.5 bg-[#090403] border-2 border-[#4a392d] overflow-hidden">
                <div
                  className="h-full bg-[#c43c35] transition-all duration-150"
                  style={{
                    width: `${bossHpPct}%`,
                    boxShadow: activeBoss.vulnerable
                      ? 'inset 0 2px 0 #7ac78f'
                      : 'inset 0 2px 0 #e69d45',
                  }}
                />
              </div>
              {activeBoss.patternInfo && (
                <div className="mt-0.5 font-pixel text-xs sm:text-sm text-[#f3d078] tracking-wide uppercase leading-none truncate">
                  ✦ {activeBoss.patternInfo}
                </div>
              )}
            </div>

            {activeBoss.secondaryBoss && (
              <div className="pixel-box px-2 py-1 border-2 border-[#8f2622]">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="font-pixel-title text-[8px] text-[#e8dcc8] flex items-center gap-1 min-w-0">
                    <Skull className="w-3 h-3 text-[#ef4444] shrink-0" />
                    <span className="truncate">{activeBoss.secondaryBoss.name}</span>
                    {activeBoss.secondaryBoss.powerClassLabel && (
                      <span className="hidden sm:inline-block px-1 py-0.5 bg-[#1b120d] border border-[#c89d54] text-[7px] text-[#f3d078] shrink-0">
                        {activeBoss.secondaryBoss.powerClassLabel}
                      </span>
                    )}
                  </span>
                  <span className="font-pixel text-xs sm:text-sm text-[#e8dcc8] tabular-nums leading-none shrink-0">
                    {Math.max(0, Math.round(activeBoss.secondaryBoss.hp))}/{activeBoss.secondaryBoss.maxHp}
                  </span>
                </div>
                <div className="h-1.5 bg-[#090403] border border-[#4a392d] overflow-hidden">
                  <div
                    className="h-full bg-[#d96b27] transition-all duration-150"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, (activeBoss.secondaryBoss.hp / (activeBoss.secondaryBoss.maxHp || 1)) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* --- REAL-TIME DPS METER POPOVER --- */}
      {showDpsMeter && (
        <div className="absolute top-24 left-2 right-2 sm:left-auto sm:right-4 w-auto sm:w-64 max-w-[calc(100vw-1rem)] pixel-box-gold p-3 pointer-events-auto">
          <div className="flex items-center justify-between border-b-2 border-[#362920] pb-1.5 mb-2">
            <span className="font-pixel-title text-[9px] text-[#f3d078]">SPELL DPS</span>
            <span className="font-pixel text-base text-[#9e8f7a]">
              {Math.round(
                activeSpells.reduce((acc, s) => acc + (s.totalDamageDealt || 0), 0) /
                  Math.max(1, runTime)
              )}
              /s
            </span>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {activeSpells.map((s) => {
              const def = BASE_SPELLS[s.id];
              if (!def) return null;
              const dps = Math.round((s.totalDamageDealt || 0) / Math.max(1, runTime));
              const totalDmg = Math.round(s.totalDamageDealt || 0);
              return (
                <div key={s.id} className="font-pixel text-base text-[#e8dcc8]">
                  <div className="flex justify-between items-center leading-tight">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 border border-[#090705] inline-block shrink-0"
                        style={{ backgroundColor: def.color }}
                      />
                      {def.namePt || def.name}
                    </span>
                    <span className="text-[#f3d078] tabular-nums">{dps} DPS</span>
                  </div>
                  <div className="flex justify-between text-sm text-[#9e8f7a] leading-none">
                    <span>
                      Lv.{s.level}
                      {s.infusions?.length ? ` (+${s.infusions.length})` : ''}
                    </span>
                    <span>{totalDmg} dmg</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* --- BOTTOM HUD BAR: Relics, Class Controls, Active Skill & Spells --- */}
      <div className="w-full max-w-full flex flex-col lg:flex-row items-center justify-between gap-2 px-2 pb-2 sm:px-5 sm:pb-4">
        {/* Left: Relic Badges & Class Resource / Special Buttons */}
        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5 sm:gap-2 pointer-events-auto max-w-full">
          <div className="pixel-box px-2.5 py-1.5 flex items-center gap-2 font-pixel-title text-[8px] sm:text-[9px] max-w-full">
            <Shield className="w-3.5 h-3.5 text-[#c89d54] shrink-0" />
            <span className="text-[#9e8f7a] truncate">{classResource.resourceLabel}:</span>
            <span className="text-[#f3d078] tabular-nums shrink-0">
              {classResource.resourceValue}/{classResource.resourceMax}
            </span>
          </div>

          {classResource.classId === 'elementalist' && (
            <button
              onClick={onOpenSpiritContracts}
              className="px-2.5 py-1.5 pixel-btn-crimson border-[#f97316] font-pixel-title text-[8px] sm:text-[9px] text-[#fff8eb] flex items-center gap-1.5 cursor-pointer max-w-full"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />
              <span>CONTRATOS ({classResource.spiritCount || 0})</span>
            </button>
          )}

          {classResource.canEvolveToGod && (
            <button
              onClick={onEvolveGod}
              className="px-2.5 py-1.5 bg-[#5c1916] border-[3px] border-[#fff5e4] hover:bg-[#8f2622] font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] flex items-center gap-1.5 cursor-pointer max-w-full"
            >
              <Crown className="w-3.5 h-3.5 text-[#fff5e4] shrink-0" />
              <span className="truncate">ASCENDER: DEUS DOS GUARDIÕES</span>
            </button>
          )}

          {artifacts.length > 0 && (
            <div className="hidden sm:flex items-center gap-1 overflow-x-auto max-w-[200px]">
              {artifacts.slice(-6).map((art, idx) => (
                <div
                  key={`${art.id}-${idx}`}
                  title={`${art.namePt}: ${art.descriptionPt}`}
                  className="w-6 h-6 bg-[#17120e] border-2 border-[#c89d54] flex items-center justify-center shrink-0 font-pixel-title text-[8px] text-[#f3d078]"
                >
                  ★
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Center/Right: Active Class Skill Button + Active Spells Bar */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pointer-events-auto max-w-full">
          <button
            onClick={onTriggerActiveSkill}
            disabled={!classResource.activeSkillReady}
            title={`${classResource.activeSkillName} [ESPAÇO / Q]`}
            className={`px-2.5 sm:px-3 py-1.5 sm:py-2 border-[3px] font-pixel-title text-[8px] sm:text-[9px] flex items-center gap-1.5 max-w-full ${
              classResource.activeSkillReady
                ? 'pixel-btn-crimson text-[#fff8eb] cursor-pointer'
                : 'bg-[#120e0b] border-[#362920] text-[#9e8f7a] cursor-not-allowed'
            }`}
          >
            <Zap
              className={`w-3.5 h-3.5 shrink-0 ${
                classResource.activeSkillReady ? 'text-[#f3d078]' : 'text-[#6e5644]'
              }`}
            />
            <span className="max-w-[125px] sm:max-w-[155px] truncate">{classResource.activeSkillName}</span>
            <span className="px-1 py-0.5 bg-[#090705] border border-[#4a392d] tabular-nums text-[8px] text-[#f3d078] shrink-0">
              {classResource.activeSkillReady
                ? skillPrompt
                : `${Math.ceil(classResource.activeSkillCooldown)}s`}
            </span>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pixel-box px-2 py-1.5 sm:px-3 sm:py-2 max-w-full">
            {activeSpells.map((spell) => {
              const def = BASE_SPELLS[spell.id];
              if (!def) return null;
              const isFusion = def.isFusion;
              const infusions = spell.infusions || [];

              return (
                <button
                  key={spell.id}
                  onClick={onOpenEncyclopedia}
                  title={`${def.namePt || def.name} (Lv.${spell.level})\nInfusões: ${
                    infusions.join(', ') || 'Nenhuma'
                  }`}
                  className={`relative w-9 h-9 sm:w-10 sm:h-10 bg-[#0b0806] flex items-center justify-center shrink-0 border-[3px] cursor-pointer ${
                    isFusion ? 'border-[#c89d54]' : 'border-[#4a392d] hover:border-[#c89d54]'
                  }`}
                >
                  <div
                    className="w-3.5 h-3.5 border-2 border-[#090705]"
                    style={{ backgroundColor: def.color || '#c89d54' }}
                  />

                  {infusions.length > 0 && (
                    <div className="absolute -top-1 -right-1 flex gap-0.5">
                      {infusions.map((inf, idx) => (
                        <span
                          key={idx}
                          className="w-2 h-2 border border-[#090705]"
                          style={{
                            backgroundColor:
                              inf === 'elemental_fire'
                                ? '#d96b27'
                                : inf === 'elemental_frost'
                                ? '#68a6a6'
                                : inf === 'elemental_shock'
                                ? '#e5b94c'
                                : inf === 'temporal_haste'
                                ? '#9c6ba6'
                                : '#4e9a67',
                          }}
                        />
                      ))}
                    </div>
                  )}

                  <span
                    className={`absolute -bottom-1.5 -right-1.5 px-1 font-pixel-title text-[8px] border border-[#090705] leading-tight ${
                      isFusion
                        ? 'bg-[#c89d54] text-[#090705]'
                        : spell.level >= def.maxLevel
                        ? 'bg-[#4e9a67] text-[#090705]'
                        : 'bg-[#231b15] text-[#f3d078]'
                    }`}
                  >
                    {isFusion ? '★' : spell.level}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
