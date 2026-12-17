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
  Maximize2,
  Minimize2,
  Lock,
} from 'lucide-react';
import { ActiveSpell, Artifact } from '../game/types';
import { HudSnapshot } from '../game/engine';
import { BASE_SPELLS } from '../game/spells';
import { sound } from '../game/audio';
import { triggerUiTick } from './grimoire/AbyssalPrimitives';
import { MusicNowPlaying } from './MusicNowPlaying';

interface GameHUDProps {
  snapshot: HudSnapshot;
  activeSpells: ActiveSpell[];
  artifacts: Artifact[];
  isAdminAuthorizedForGod?: boolean;
  compactHud?: boolean;
  isShortLandscape?: boolean;
  touchOverlayActive?: boolean;
  fullscreenSupported?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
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
  compactHud = false,
  isShortLandscape = false,
  touchOverlayActive = false,
  fullscreenSupported = false,
  isFullscreen = false,
  onToggleFullscreen,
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

  const compact = Boolean(compactHud || isShortLandscape);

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
    const safe = Math.max(0, Number.isFinite(secs) ? secs : 0);
    const m = Math.floor(safe / 60);
    const s = Math.floor(safe % 60);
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
    <div
      data-testid="game-hud-root"
      data-compact={compact ? 'true' : 'false'}
      className="fixed inset-0 pointer-events-none select-none z-20 flex flex-col justify-between overflow-hidden max-w-full"
    >
      {/* --- TOP HUD CLUSTER --- */}
      <div className="w-full max-w-full min-w-0" data-testid="hud-top-cluster">
        {/* Segmented Gold XP Strip */}
        <div
          className={`w-full bg-[#0a0806] border-[#4a392d] overflow-hidden ${
            compact ? 'h-2 border-b-2' : 'h-3 sm:h-4 border-b-4'
          }`}
        >
          <div
            className="h-full xp-bar-pixel transition-all duration-150"
            style={{ width: `${manaPct}%` }}
          />
        </div>

        {/* Single-Row Top Bar with Clean Alignment */}
        <div
          className={`w-full max-w-full min-w-0 flex items-start justify-between gap-1.5 sm:gap-2 safe-hud-top ${
            compact ? 'pt-1' : 'pt-1.5 sm:pt-2.5'
          }`}
        >
          {/* TOP LEFT: Level, HP, Shield & Berserker's Instinct */}
          <div className="flex flex-col items-start gap-1 min-w-0 shrink">
            <div className="flex items-start gap-1.5 max-w-full">
              <div
                className={`pixel-box flex flex-col gap-0.5 max-w-full ${
                  compact ? 'px-2 py-1' : 'px-2 py-1.5 sm:px-3 sm:py-2 sm:gap-1'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel-title text-[8px] sm:text-[10px] text-[#f3d078] leading-none">
                    LV.{level}
                  </span>
                  <span className="font-pixel text-xs sm:text-base text-[#e8dcc8] tabular-nums leading-none">
                    {Math.round(stats.hp)}/{Math.round(stats.maxHp)}
                    {stats.shield > 0 ? (
                      <span className="text-[#7dd3fc] ml-1">+{Math.round(stats.shield)}</span>
                    ) : null}
                  </span>
                </div>

                <div
                  className={`max-w-full bg-[#1a0908] border-2 border-[#4a392d] overflow-hidden relative ${
                    compact ? 'w-24 sm:w-32 h-2.5' : 'w-24 sm:w-44 h-3 sm:h-3.5'
                  }`}
                >
                  <div
                    className="h-full bg-[#c43c35] transition-all duration-100"
                    style={{
                      width: `${hpPct}%`,
                      boxShadow: 'inset 0 2px 0 #e86b64',
                    }}
                  />
                </div>

                {stats.maxShield > 0 && (
                  <div
                    className={`max-w-full bg-[#0b131e] border border-[#334155] overflow-hidden ${
                      compact ? 'w-24 sm:w-32 h-1.5' : 'w-24 sm:w-44 h-2'
                    }`}
                  >
                    <div
                      className="h-full bg-[#38bdf8] transition-all duration-100"
                      style={{ width: `${shieldPct}%` }}
                    />
                  </div>
                )}
              </div>

              {isGamepadConnected && !compact && (
                <div className="hidden sm:flex items-center gap-1 px-2 py-1.5 pixel-box font-pixel-title text-[8px] text-[#7ac78f] border-[#4e9a67]">
                  <Gamepad2 className="w-3.5 h-3.5 text-[#7ac78f]" />
                  <span>{padBadgeLabel}</span>
                </div>
              )}
            </div>

            {berserker.owned && (
              <div
                className={`px-1.5 py-0.5 border font-pixel-title text-[7px] sm:text-[8px] flex items-center gap-1 ${
                  berserker.activeTimer > 0
                    ? 'bg-[#5c1916] border-[#f3d078] text-[#fff5e4]'
                    : berserker.cooldownTimer > 0
                    ? 'bg-[#17120e] border-[#4a392d] text-[#9e8f7a]'
                    : berserker.armed
                    ? 'bg-[#241911] border-[#c89d54] text-[#f3d078]'
                    : 'bg-[#1a1310] border-[#8f2622] text-[#d98a4e]'
                }`}
              >
                <Flame className="w-2.5 h-2.5 text-[#f97316] shrink-0" />
                {berserker.activeTimer > 0 ? (
                  <span className="tabular-nums">
                    {compact ? `FÚRIA ${Math.ceil(berserker.activeTimer)}S` : `FÚRIA ${Math.ceil(berserker.activeTimer)}S (+15%)`}
                  </span>
                ) : berserker.cooldownTimer > 0 ? (
                  <span className="tabular-nums">CD {Math.ceil(berserker.cooldownTimer)}S</span>
                ) : berserker.armed ? (
                  <span>{compact ? 'ARMADO' : 'INSTINTO ARMADO'}</span>
                ) : (
                  <span>REARMAR</span>
                )}
              </div>
            )}
          </div>

          {/* TOP CENTER: Compact Survival Timer, Wave Counter & Event Alerts */}
          <div className="flex flex-col items-center gap-1 shrink-0 min-w-fit">
            <div
              className={`pixel-box text-center max-w-full ${
                compact ? 'px-2 py-1 flex items-center gap-2' : 'px-2.5 py-1 sm:px-4 sm:py-1.5'
              }`}
            >
              <div
                className={`font-pixel-title text-[#e8dcc8] tabular-nums leading-none whitespace-nowrap ${
                  compact ? 'text-[10px]' : 'text-xs sm:text-base mb-0.5'
                }`}
              >
                {formatTime(runTime)}
              </div>
              <div
                className={`font-pixel text-[#f3d078] uppercase leading-none whitespace-nowrap flex items-center justify-center gap-1.5 ${
                  compact ? 'text-xs' : 'text-xs sm:text-base'
                }`}
              >
                <span>{compact ? `O${wave} · ${Math.max(0, waveRemaining)}s` : `ONDA ${wave}`}</span>
                {!compact && <span className="text-[#9e8f7a]">· {Math.max(0, waveRemaining)}s</span>}
                <span
                  data-testid="hud-game-speed"
                  title={`Velocidade travada em ${snapshot.gameSpeed || 1}x durante a partida`}
                  className={`inline-flex items-center gap-0.5 px-1 py-0.5 border font-pixel-title text-[7px] leading-none ${
                    (snapshot.gameSpeed || 1) >= 3
                      ? 'bg-[#4f1412] border-[#ef4444] text-[#fecaca]'
                      : (snapshot.gameSpeed || 1) === 2
                      ? 'bg-[#2b1a10] border-[#f3d078] text-[#f3d078]'
                      : 'bg-[#16110d] border-[#3d2e24] text-[#9e8f7a]'
                  }`}
                >
                  <Lock className="w-2 h-2" />
                  <span>{snapshot.gameSpeed || 1}X</span>
                </span>
              </div>
            </div>

            {snapshot.chaos?.active && (
              <div
                data-testid="chaos-hud-badge"
                className="px-2 py-0.5 border border-[#c084fc] bg-[#1e0b2e]/95 font-pixel-title text-[7px] text-[#f3e8ff] flex items-center justify-center gap-1 max-w-full truncate"
              >
                <span className="text-[#c084fc]">CHAOS</span>
                <span>×{snapshot.chaos.baseStatsMultiplier}</span>
                {!compact && <span>· HP ×{snapshot.chaos.enemyHpMultiplier.toFixed(2)}</span>}
                <span className="text-[#d8b4fe]">· W{snapshot.chaos.nextSurgeWave}</span>
              </div>
            )}

            {snapshot.sandboxTainted && (
              <div className="px-1.5 py-0.5 border border-[#f3d078] bg-[#241911]/95 font-pixel-title text-[7px] text-[#f3d078]">
                QA
              </div>
            )}

            {deathEvent?.active && (
              <div
                className={`px-2 py-0.5 border-2 font-pixel-title text-[7px] sm:text-[8px] flex items-center gap-1 max-w-full ${
                  deathEvent.isHighLevel
                    ? 'bg-[#4a0e0e] border-[#f3d078] text-[#fff5e4]'
                    : 'bg-[#2e1042] border-[#c084fc] text-[#f3e8ff]'
                }`}
              >
                <Skull className="w-3 h-3 text-[#ef4444] shrink-0" />
                <span className="truncate max-w-[130px] sm:max-w-[240px]">
                  {deathEvent.namePt.toUpperCase()} ({Math.ceil(deathEvent.remainingTime)}S)
                </span>
              </div>
            )}
          </div>

          {/* TOP RIGHT: Slain, Black Market, DPS, Grimoire, Audio, Fullscreen, Pause + Now Playing */}
          <div className="flex flex-col items-end gap-1 min-w-0 shrink">
            <div className="flex items-center gap-1 pointer-events-auto flex-wrap justify-end min-w-0 shrink">
            <div
              className={`pixel-box flex items-center gap-1 ${
                compact ? 'px-1.5 py-1' : 'px-2 py-1.5'
              }`}
            >
              <Skull className="w-3.5 h-3.5 text-[#c89d54]" />
              <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] tabular-nums leading-none">
                {kills}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerUiTick('select');
                onOpenMarket();
              }}
              title="Mercado Negro [K]"
              aria-label="Abrir Mercado Negro"
              className={`pixel-btn-stone border-[#9c6ba6] hover:border-[#c084fc] text-[#e9d5ff] cursor-pointer flex items-center gap-1 ${
                compact ? 'px-1.5 py-1 min-h-[34px]' : 'px-2 py-1.5 min-h-[38px]'
              }`}
            >
              <Store className="w-3.5 h-3.5 text-[#c084fc]" />
              <span className="font-pixel-title text-[8px] tabular-nums">{abyssalShards}</span>
              {!compact && (
                <span className="hidden lg:inline font-pixel-title text-[8px] text-[#9e8f7a]">
                  {marketPrompt}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                triggerUiTick('toggle');
                setShowDpsMeter(!showDpsMeter);
              }}
              title="Medidor de DPS"
              aria-label="Medidor de DPS"
              className={`pixel-btn-stone cursor-pointer ${
                compact ? 'p-1.5 min-w-[34px] min-h-[34px]' : 'p-1.5 sm:p-2 min-w-[38px] min-h-[38px]'
              } flex items-center justify-center ${
                showDpsMeter ? 'border-[#c89d54] text-[#f3d078]' : 'text-[#e8dcc8]'
              }`}
            >
              <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                triggerUiTick('select');
                onOpenEncyclopedia();
              }}
              title="Grimório Arcano [B]"
              aria-label="Abrir Grimório Arcano"
              className={`pixel-btn-stone text-[#f3d078] cursor-pointer flex items-center gap-1 justify-center ${
                compact ? 'p-1.5 min-w-[34px] min-h-[34px]' : 'p-1.5 sm:p-2 min-w-[38px] min-h-[38px]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {!compact && (
                <span className="hidden md:inline font-pixel-title text-[8px] text-[#e8dcc8]">
                  {grimoirePrompt}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              title="Áudio [M]"
              aria-label="Alternar Áudio"
              className={`pixel-btn-stone cursor-pointer flex items-center justify-center ${
                compact ? 'p-1.5 min-w-[34px] min-h-[34px]' : 'p-1.5 sm:p-2 min-w-[38px] min-h-[38px]'
              }`}
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#c43c35]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f3d078]" />
              )}
            </button>

            {fullscreenSupported && onToggleFullscreen && (
              <button
                type="button"
                onClick={() => {
                  triggerUiTick('toggle');
                  onToggleFullscreen();
                }}
                title={isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}
                aria-label={isFullscreen ? 'Sair da Tela Cheia' : 'Ativar Tela Cheia'}
                className={`pixel-btn-stone cursor-pointer flex items-center justify-center text-[#c89d54] ${
                  compact ? 'p-1.5 min-w-[34px] min-h-[34px]' : 'p-1.5 sm:p-2 min-w-[38px] min-h-[38px]'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                )}
              </button>
            )}

            {isAdminAuthorizedForGod && onOpenAdminSandbox && (
              <button
                type="button"
                onClick={onOpenAdminSandbox}
                title="Console Administrativo QA [F9]"
                aria-label="Abrir Console Administrativo QA"
                className="px-2 py-1.5 bg-[#2b1a0c] border-2 border-[#f3d078] hover:bg-[#3f2511] text-[#f3d078] cursor-pointer flex items-center gap-1 min-h-[34px]"
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span className="font-pixel-title text-[8px]">QA</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                triggerUiTick('select');
                onPause();
              }}
              title="Pausar [Esc / P]"
              aria-label="Pausar Jogo"
              className={`pixel-btn-stone cursor-pointer flex items-center justify-center ${
                compact ? 'p-1.5 min-w-[34px] min-h-[34px]' : 'p-1.5 sm:p-2 min-w-[38px] min-h-[38px]'
              }`}
            >
              <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#e8dcc8]" />
            </button>
            </div>

            {!showDpsMeter && (
              <MusicNowPlaying
                variant="hud"
                testId="hud-music-now-playing"
              />
            )}
          </div>
        </div>

        {/* --- BOSS HEALTH BAR (SLIM TOP-PINNED, NEVER COVERS CENTER) --- */}
        {activeBoss && (
          <div
            className={`w-full mx-auto px-2 mt-1 pointer-events-none space-y-1 ${
              compact ? 'max-w-[320px] sm:max-w-[380px]' : 'max-w-[calc(100vw-1rem)] sm:max-w-[440px]'
            }`}
          >
            <div className={`pixel-box-crimson ${compact ? 'px-2 py-1' : 'px-2.5 py-1.5'}`}>
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <div className="font-pixel-title text-[8px] sm:text-[10px] text-[#f3d078] flex items-center gap-1 min-w-0">
                  <Skull className="w-3 h-3 text-[#c43c35] shrink-0" />
                  <span className="truncate">{activeBoss.name}</span>
                  {activeBoss.powerClassLabel && !compact && (
                    <span className="hidden sm:inline-block px-1 bg-[#1b120d] border border-[#f3d078] text-[7px] text-[#f3d078] shrink-0">
                      {activeBoss.powerClassLabel}
                    </span>
                  )}
                  {(activeBoss.maxPhases || 1) > 1 && (
                    <span className="px-1 bg-[#090403] border border-[#c89d54] text-[7px] text-[#e8dcc8] shrink-0">
                      F{activeBoss.phase}/{activeBoss.maxPhases}
                    </span>
                  )}
                  {activeBoss.vulnerable && (
                    <span className="px-1 bg-[#4e9a67] border border-[#fff5e4] text-[7px] text-[#090705] shrink-0">
                      VULN!
                    </span>
                  )}
                </div>
                <span className="font-pixel text-xs sm:text-sm text-[#e8dcc8] tabular-nums leading-none shrink-0">
                  {Math.max(0, Math.round(activeBoss.hp))}/{activeBoss.maxHp}
                  {(activeBoss.shieldHp || 0) > 0 && (
                    <span className="text-[#38bdf8] ml-1">+{Math.round(activeBoss.shieldHp!)}</span>
                  )}
                </span>
              </div>
              <div className="h-2 bg-[#090403] border border-[#4a392d] overflow-hidden relative">
                <div
                  className="h-full bg-[#c43c35] transition-all duration-150"
                  style={{
                    width: `${bossHpPct}%`,
                    boxShadow: activeBoss.vulnerable
                      ? 'inset 0 2px 0 #7ac78f'
                      : 'inset 0 2px 0 #e69d45',
                  }}
                />
                {(activeBoss.shieldHp || 0) > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-[#38bdf8]/75 border-r border-[#e0f2fe] transition-all duration-150"
                    style={{
                      width: `${Math.max(
                        3,
                        Math.min(100, ((activeBoss.shieldHp || 0) / Math.max(1, activeBoss.maxHp * 0.3)) * 100)
                      )}%`,
                    }}
                  />
                )}
              </div>
              {(activeBoss.patternInfo || activeBoss.phaseLabel) && !compact && (
                <div className="mt-0.5 flex items-center justify-between gap-2 font-pixel text-xs leading-none">
                  <span className="text-[#f3d078] uppercase truncate min-w-0">
                    {activeBoss.patternInfo ? `✦ ${activeBoss.patternInfo}` : ''}
                  </span>
                  {activeBoss.phaseLabel && (activeBoss.phase >= 2 || (activeBoss.maxPhases || 1) >= 3) && (
                    <span className="text-[#c89d54] text-[10px] shrink-0 uppercase">
                      {activeBoss.phaseLabel}
                    </span>
                  )}
                </div>
              )}
            </div>

            {activeBoss.secondaryBoss && (
              <div className="pixel-box px-2 py-0.5 border-2 border-[#8f2622]">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="font-pixel-title text-[7px] sm:text-[8px] text-[#e8dcc8] flex items-center gap-1 min-w-0">
                    <Skull className="w-2.5 h-2.5 text-[#ef4444] shrink-0" />
                    <span className="truncate">{activeBoss.secondaryBoss.name}</span>
                    {(activeBoss.secondaryBoss.maxPhases || 1) > 1 && (
                      <span className="px-1 bg-[#090403] border border-[#c89d54] text-[6px] text-[#e8dcc8] shrink-0">
                        F{activeBoss.secondaryBoss.phase}/{activeBoss.secondaryBoss.maxPhases}
                      </span>
                    )}
                  </span>
                  <span className="font-pixel text-xs text-[#e8dcc8] tabular-nums leading-none shrink-0">
                    {Math.max(0, Math.round(activeBoss.secondaryBoss.hp))}/
                    {activeBoss.secondaryBoss.maxHp}
                  </span>
                </div>
                <div className="h-1.5 bg-[#090403] border border-[#4a392d] overflow-hidden">
                  <div
                    className="h-full bg-[#d96b27] transition-all duration-150"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (activeBoss.secondaryBoss.hp /
                            (activeBoss.secondaryBoss.maxHp || 1)) *
                            100
                        )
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
        <div
          className={`absolute left-2 right-2 sm:left-auto sm:right-4 w-auto sm:w-64 max-w-[calc(100vw-1rem)] pixel-box-gold p-2.5 pointer-events-auto ${
            compact ? 'top-14 max-h-[55dvh]' : 'top-20 sm:top-24 max-h-[60dvh]'
          } flex flex-col`}
        >
          <div className="flex items-center justify-between border-b-2 border-[#362920] pb-1 mb-1.5 shrink-0">
            <span className="font-pixel-title text-[9px] text-[#f3d078]">SPELL DPS</span>
            <span className="font-pixel text-sm sm:text-base text-[#9e8f7a]">
              {Math.round(
                activeSpells.reduce((acc, s) => acc + (s.totalDamageDealt || 0), 0) /
                  Math.max(1, runTime)
              )}
              /s
            </span>
          </div>
          <div className="space-y-1.5 overflow-y-auto touch-scroll-y min-h-0">
            {activeSpells.map((s) => {
              const def = BASE_SPELLS[s.id];
              if (!def) return null;
              const dps = Math.round((s.totalDamageDealt || 0) / Math.max(1, runTime));
              const totalDmg = Math.round(s.totalDamageDealt || 0);
              return (
                <div key={s.id} className="font-pixel text-sm sm:text-base text-[#e8dcc8]">
                  <div className="flex justify-between items-center leading-tight">
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <span
                        className="w-2.5 h-2.5 border border-[#090705] inline-block shrink-0"
                        style={{ backgroundColor: def.color }}
                      />
                      <span className="truncate">{def.namePt || def.name}</span>
                    </span>
                    <span className="text-[#f3d078] tabular-nums shrink-0">{dps} DPS</span>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm text-[#9e8f7a] leading-none">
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

      {/* --- BOTTOM HUD BAR (AVOIDS TOUCH OVERLAY CORNERS WHEN ACTIVE) --- */}
      <div
        className={`w-full max-w-full flex items-end gap-2 safe-hud-bottom ${
          touchOverlayActive
            ? 'justify-center px-28 sm:px-36'
            : 'flex-col sm:flex-row justify-between'
        }`}
      >
        {/* Left/Center Info: Class Resource, Elementalist Contracts / Ascension, Relics */}
        {!touchOverlayActive && (
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pointer-events-auto max-w-full">
            <div className="pixel-box px-2 py-1 flex items-center gap-1.5 font-pixel-title text-[8px] max-w-full">
              <Shield className="w-3 h-3 text-[#c89d54] shrink-0" />
              <span className="text-[#9e8f7a] truncate">{classResource.resourceLabel}:</span>
              <span className="text-[#f3d078] tabular-nums shrink-0">
                {classResource.resourceValue}/{classResource.resourceMax}
              </span>
            </div>

            {classResource.classId === 'elementalist' && (
              <button
                type="button"
                onClick={onOpenSpiritContracts}
                className="px-2 py-1 pixel-btn-crimson border-[#f97316] font-pixel-title text-[8px] text-[#fff8eb] flex items-center gap-1 cursor-pointer max-w-full min-h-[34px]"
              >
                <Sparkles className="w-3 h-3 text-[#f3d078] shrink-0" />
                <span>CONTRATOS ({classResource.spiritCount || 0})</span>
              </button>
            )}

            {classResource.canEvolveToGod && (
              <button
                type="button"
                onClick={onEvolveGod}
                className="px-2 py-1 bg-[#5c1916] border-2 border-[#fff5e4] hover:bg-[#8f2622] font-pixel-title text-[8px] text-[#f3d078] flex items-center gap-1 cursor-pointer max-w-full min-h-[34px]"
              >
                <Crown className="w-3 h-3 text-[#fff5e4] shrink-0" />
                <span className="truncate">ASCENDER</span>
              </button>
            )}

            {artifacts.length > 0 && !compact && (
              <div className="hidden md:flex items-center gap-1 overflow-x-auto max-w-[170px]">
                {artifacts.slice(-5).map((art, idx) => (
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
        )}

        {/* Active Class Skill + Spells Strip */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 pointer-events-auto max-w-full">
          {!touchOverlayActive && (
            <button
              type="button"
              onClick={onTriggerActiveSkill}
              disabled={!classResource.activeSkillReady}
              title={`${classResource.activeSkillName} [ESPAÇO / Q]`}
              className={`px-2.5 py-1.5 border-2 font-pixel-title text-[8px] flex items-center gap-1.5 max-w-full min-h-[36px] ${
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
              {!compact && (
                <span className="max-w-[125px] truncate">{classResource.activeSkillName}</span>
              )}
              <span className="px-1 py-0.5 bg-[#090705] border border-[#4a392d] tabular-nums text-[8px] text-[#f3d078] shrink-0">
                {classResource.activeSkillReady
                  ? skillPrompt
                  : `${Math.ceil(classResource.activeSkillCooldown)}s`}
              </span>
            </button>
          )}

          <div
            className={`flex items-center justify-center gap-1 pixel-box max-w-full overflow-x-auto ${
              compact ? 'px-1.5 py-1' : 'px-2 py-1.5'
            }`}
          >
            {activeSpells.map((spell) => {
              const def = BASE_SPELLS[spell.id];
              if (!def) return null;
              const isFusion = def.isFusion;
              const infusions = spell.infusions || [];

              return (
                <button
                  type="button"
                  key={spell.id}
                  onClick={onOpenEncyclopedia}
                  title={`${def.namePt || def.name} (Lv.${spell.level})\nInfusões: ${
                    infusions.join(', ') || 'Nenhuma'
                  }`}
                  className={`relative bg-[#0b0806] flex items-center justify-center shrink-0 border-2 cursor-pointer ${
                    compact ? 'w-7 h-7' : 'w-8 h-8 sm:w-9 sm:h-9'
                  } ${isFusion ? 'border-[#c89d54]' : 'border-[#4a392d] hover:border-[#c89d54]'}`}
                >
                  <div
                    className={`border border-[#090705] ${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'}`}
                    style={{ backgroundColor: def.color || '#c89d54' }}
                  />

                  {infusions.length > 0 && !compact && (
                    <div className="absolute -top-1 -right-1 flex gap-0.5">
                      {infusions.map((inf, idx) => (
                        <span
                          key={idx}
                          className="w-1.5 h-1.5 border border-[#090705]"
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
                    className={`absolute -bottom-1 -right-1 px-0.5 font-pixel-title text-[7px] border border-[#090705] leading-tight ${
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
