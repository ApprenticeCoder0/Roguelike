import React from 'react';
import {
  Crown,
  Shield,
  Skull,
  Swords,
  Zap,
  Hand,
  LogOut,
  Volume2,
  VolumeX,
  Gamepad2,
  Maximize2,
  Minimize2,
  Lock,
} from 'lucide-react';
import { CLASS_EVOLUTIONS, DUNGEON_ARCHETYPES } from '../../game/dungeon/archetypes';
import { DUNGEON_REGIONS } from '../../game/dungeon/regions';
import { DungeonRunSnapshot } from '../../game/dungeon/types';
import { sound } from '../../game/audio';
import { gamepad, type GamepadVendor } from '../../game/gamepad';
import { PixelGearIcon, triggerUiTick } from '../grimoire/AbyssalPrimitives';
import { MusicNowPlaying } from '../MusicNowPlaying';

interface DungeonHUDProps {
  snapshot: DungeonRunSnapshot;
  localPlayerId: string;
  compactHud?: boolean;
  isShortLandscape?: boolean;
  touchOverlayActive?: boolean;
  fullscreenSupported?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onTriggerSkill: () => void;
  onInteract: () => void;
  onUseConsumable: (index: number) => void;
  onOpenSettings?: () => void;
  onLeave: () => void;
}

export const DungeonHUD: React.FC<DungeonHUDProps> = ({
  snapshot,
  localPlayerId,
  compactHud = false,
  isShortLandscape = false,
  touchOverlayActive = false,
  fullscreenSupported = false,
  isFullscreen = false,
  onToggleFullscreen,
  onTriggerSkill,
  onInteract,
  onUseConsumable,
  onOpenSettings,
  onLeave,
}) => {
  const [isMuted, setIsMuted] = React.useState(sound.getMuted());
  const [padInfo, setPadInfo] = React.useState<{ connected: boolean; vendor: GamepadVendor }>({
    connected: gamepad.isGamepadConnected(),
    vendor: gamepad.getLastVendor(),
  });
  React.useEffect(() => {
    const unsub = sound.subscribeSettings((settings) => {
      setIsMuted(settings.isMuted);
    });
    const timer = window.setInterval(() => {
      setPadInfo({
        connected: gamepad.isGamepadConnected(),
        vendor: gamepad.getLastVendor(),
      });
    }, 500);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, []);

  const compact = Boolean(compactHud || isShortLandscape);
  const isPsPad = padInfo.vendor === 'playstation';
  const interactHint = padInfo.connected ? (isPsPad ? '[✕]' : '[A]') : '[E]';
  const skillHint = padInfo.connected ? (isPsPad ? '[△/R2]' : '[Y/RT]') : '[ESP]';
  const consumableHint = (idx: number) =>
    padInfo.connected ? (idx === 0 ? (isPsPad ? '[L1]' : '[LB]') : isPsPad ? '[R1]' : '[RB]') : `[${idx + 1}]`;

  const me = snapshot.players.find((p) => p.id === localPlayerId) || snapshot.players[0];
  if (!me) return null;

  const arch = DUNGEON_ARCHETYPES[me.archetypeId];
  const evo = me.evolutionId ? CLASS_EVOLUTIONS[me.evolutionId] : null;
  const region = DUNGEON_REGIONS[snapshot.regionId];
  const currentRoom = snapshot.map.rooms[snapshot.currentRoomId];
  const boss = snapshot.enemies.find((e) => e.isBoss || e.isMiniboss);

  const hpPct = Math.max(0, Math.min(100, (me.stats.hp / Math.max(1, me.stats.maxHp)) * 100));
  const shieldPct =
    me.stats.maxShield > 0
      ? Math.max(0, Math.min(100, (me.stats.shield / me.stats.maxShield) * 100))
      : 0;
  const xpPct = Math.max(0, Math.min(100, (me.xp / Math.max(1, me.nextXp)) * 100));
  const skillName = evo ? evo.newActiveSkill.namePt : arch.activeSkill.namePt;
  const skillReady = me.activeSkillCooldown <= 0 && me.resource >= 20;

  const roomsList = Object.values(snapshot.map.rooms);
  const depths = [0, 1, 2, 3, 4, 5, 6];

  return (
    <div
      data-testid="dungeon-hud-root"
      data-compact={compact ? 'true' : 'false'}
      className="fixed inset-0 pointer-events-none select-none z-20 flex flex-col justify-between overflow-hidden max-w-full"
    >
      {/* Top XP Bar & Compact Cluster */}
      <div className="w-full max-w-full min-w-0">
        <div className={`w-full bg-[#0a0806] border-b-2 border-[#4a392d] overflow-hidden ${compact ? 'h-2' : 'h-2.5 sm:h-3'}`}>
          <div className="h-full xp-bar-pixel transition-all duration-150" style={{ width: `${xpPct}%` }} />
        </div>

        <div className={`w-full max-w-full min-w-0 flex items-start justify-between gap-1.5 sm:gap-2 safe-hud-top ${compact ? 'pt-1' : 'pt-1.5'}`}>
          {/* Player Core Panel */}
          <div className="flex flex-col gap-1 min-w-0 shrink">
            <div className={`pixel-box flex flex-col gap-0.5 max-w-full min-w-0 ${compact ? 'px-2 py-1 w-32 sm:w-44' : 'px-2.5 py-1.5 w-36 sm:min-w-[205px]'}`}>
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] truncate">
                  LV.{me.level} · {evo ? evo.namePt : arch.namePt}
                </span>
                <span className="font-pixel text-xs sm:text-base text-[#e8dcc8] tabular-nums shrink-0">
                  {Math.round(me.stats.hp)}/{Math.round(me.stats.maxHp)}
                  {me.stats.shield > 0 ? (
                    <span className="text-[#38bdf8] ml-1">+{Math.round(me.stats.shield)}</span>
                  ) : null}
                </span>
              </div>

              <div className={`w-full bg-[#1a0908] border border-[#4a392d] overflow-hidden ${compact ? 'h-2' : 'h-2.5'}`}>
                <div className="h-full bg-[#c43c35]" style={{ width: `${hpPct}%` }} />
              </div>

              {me.stats.maxShield > 0 && (
                <div className="w-full h-1.5 bg-[#0b131e] border border-[#334155] overflow-hidden">
                  <div className="h-full bg-[#38bdf8]" style={{ width: `${shieldPct}%` }} />
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-pixel text-[#c4b59e] leading-none">
                <span className="truncate">
                  {arch.resourceLabelPt}: {Math.round(me.resource)}/{me.maxResource}
                </span>
                <span className="text-[#f3d078] tabular-nums shrink-0">
                  Frag: {me.goldShards}
                </span>
              </div>
            </div>

            {snapshot.players.length > 1 && (
              <div className="flex flex-wrap gap-1">
                {snapshot.players
                  .filter((p) => p.id !== localPlayerId)
                  .map((ally) => {
                    const allyHp = Math.max(
                      0,
                      Math.min(100, (ally.stats.hp / Math.max(1, ally.stats.maxHp)) * 100)
                    );
                    return (
                      <div
                        key={ally.id}
                        className={`px-1.5 py-0.5 border bg-[#120d0a] ${
                          ally.downed ? 'border-[#ef4444]' : 'border-[#4a392d]'
                        }`}
                      >
                        <div className="font-pixel-title text-[7px] text-[#e8dcc8] flex items-center gap-1">
                          <span className="truncate max-w-[70px]">{ally.name}</span>
                          {ally.downed && <span className="text-[#ef4444]">CAÍDO</span>}
                        </div>
                        <div className="w-20 h-1 bg-[#1a0908] mt-0.5">
                          <div className="h-full bg-[#4e9a67]" style={{ width: `${allyHp}%` }} />
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Center: Room Objective & Boss Bar */}
          <div className="flex flex-col items-center gap-1 min-w-0 shrink mx-auto">
            <div className={`pixel-box text-center max-w-full ${compact ? 'px-2 py-1' : 'px-3 py-1'}`}>
              <div className="font-pixel-title text-[7px] sm:text-[8px] text-[#c89d54] truncate flex items-center justify-center gap-1.5">
                <span className="truncate">
                  {compact ? `SALA ${(currentRoom?.depth || 0) + 1}/7` : `${region.namePt} · SALA ${(currentRoom?.depth || 0) + 1}/7`}
                </span>
                <span
                  data-testid="dungeon-hud-game-speed"
                  title={
                    snapshot.sessionMode === 'coop'
                      ? 'Velocidade fixada em 1x no Co-op'
                      : `Velocidade fixada em ${snapshot.gameSpeed || 1}x`
                  }
                  className={`inline-flex items-center gap-0.5 px-1 py-0.5 border text-[7px] leading-none shrink-0 ${
                    (snapshot.gameSpeed || 1) >= 3
                      ? 'bg-[#4f1412] border-[#ef4444] text-[#fecaca]'
                      : (snapshot.gameSpeed || 1) === 2
                      ? 'bg-[#2b1a10] border-[#f3d078] text-[#f3d078]'
                      : 'bg-[#16110d] border-[#3d2e24] text-[#9e8f7a]'
                  }`}
                >
                  <Lock className="w-2 h-2" />
                  <span>{snapshot.sessionMode === 'coop' ? 1 : snapshot.gameSpeed || 1}X</span>
                </span>
              </div>
              <div className="font-pixel text-xs sm:text-base text-[#f3d078] leading-tight truncate max-w-[170px] sm:max-w-[320px]">
                {snapshot.objectivePt}
              </div>
            </div>

            {boss && (
              <div className="pixel-box-crimson px-2.5 py-1 w-full max-w-[260px] sm:max-w-[340px]">
                <div className="flex items-center justify-between gap-2 font-pixel-title text-[8px] text-[#f3d078] mb-0.5">
                  <span className="flex items-center gap-1 min-w-0 truncate">
                    <Skull className="w-3 h-3 text-[#ef4444] shrink-0" />
                    <span className="truncate">{boss.namePt}</span>
                    <span className="shrink-0">F{boss.phase}</span>
                  </span>
                  <span className="tabular-nums shrink-0">
                    {Math.max(0, Math.round(boss.hp))}/{boss.maxHp}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#090403] border border-[#4a392d]">
                  <div
                    className="h-full bg-[#c43c35]"
                    style={{ width: `${Math.max(0, (boss.hp / Math.max(1, boss.maxHp)) * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Top Right: Route Minimap (Desktop/Tablet) + Options + Audio + Fullscreen + Leave + Now Playing */}
          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className="flex flex-wrap items-start justify-end gap-1 pointer-events-auto shrink-0">
            {!compact && (
              <div className="hidden md:block pixel-box px-2 py-1.5">
                <div className="font-pixel-title text-[7px] text-[#c89d54] mb-1">ROTA</div>
                <div className="flex items-center gap-1">
                  {depths.map((d) => {
                    const nodes = roomsList.filter((r) => r.depth === d);
                    return (
                      <div key={d} className="flex flex-col gap-1">
                        {nodes.map((r) => {
                          const isCur = r.id === snapshot.currentRoomId;
                          return (
                            <div
                              key={r.id}
                              title={`${r.titlePt} (${r.riskTagPt})`}
                              className={`w-2.5 h-2.5 border ${
                                isCur
                                  ? 'bg-[#f3d078] border-[#fff5e4]'
                                  : r.cleared
                                  ? 'bg-[#4e9a67] border-[#7ac78f]'
                                  : r.visited
                                  ? 'bg-[#8f2622] border-[#c89d54]'
                                  : 'bg-[#17120e] border-[#4d3b2d]'
                              }`}
                            />
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {padInfo.connected && !compact && (
              <div className="hidden sm:flex items-center gap-1 px-2 py-1.5 pixel-box border-[#4e9a67] font-pixel-title text-[8px] text-[#7ac78f]">
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>{isPsPad ? 'PS' : padInfo.vendor === 'xbox' ? 'XBOX' : 'PAD'}</span>
              </div>
            )}

            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  triggerUiTick('select');
                  onOpenSettings();
                }}
                title="Opções & Áudio"
                aria-label="Opções e Áudio"
                className="p-1.5 sm:p-2 min-w-[36px] min-h-[36px] pixel-btn-stone cursor-pointer text-[#e8dcc8] flex items-center justify-center"
              >
                <PixelGearIcon className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const muted = sound.toggleMute();
                setIsMuted(muted);
                if (!muted) triggerUiTick('toggle');
              }}
              title="Alternar Áudio [M]"
              aria-label="Alternar Áudio"
              className="p-1.5 sm:p-2 min-w-[36px] min-h-[36px] pixel-btn-stone cursor-pointer flex items-center justify-center"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-[#c43c35]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#f3d078]" />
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
                className="p-1.5 sm:p-2 min-w-[36px] min-h-[36px] pixel-btn-stone cursor-pointer text-[#c89d54] flex items-center justify-center"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                triggerUiTick('cancel');
                onLeave();
              }}
              title="Encerrar Expedição"
              aria-label="Encerrar Expedição"
              className="p-1.5 sm:p-2 min-w-[36px] min-h-[36px] pixel-btn-stone cursor-pointer text-[#e8dcc8] flex items-center justify-center"
            >
              <LogOut className="w-4 h-4" />
            </button>
            </div>

            <MusicNowPlaying
              variant="hud"
              testId="dungeon-music-now-playing"
            />
          </div>
        </div>
      </div>

      {/* Transient Room / Event Banner */}
      {snapshot.recentBannerPt && (
        <div className="mx-auto px-3 py-1 bg-[#1a0b09]/95 border-2 border-[#c89d54] font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] pointer-events-none max-w-[90vw] truncate">
          {snapshot.recentBannerPt}
        </div>
      )}

      {/* Bottom HUD: Gear, Synergies, Consumables, Active Skill & Interact */}
      <div
        className={`w-full max-w-full flex items-end gap-2 safe-hud-bottom pointer-events-auto ${
          touchOverlayActive ? 'justify-center px-28 sm:px-36' : 'flex-wrap justify-between'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5 max-w-full min-w-0">
          <div className="pixel-box px-2 py-1 flex items-center gap-1.5 max-w-full min-w-0">
            <Swords className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />
            <div className="font-pixel text-xs sm:text-base leading-tight min-w-0">
              <div className="text-[#f3d078] truncate">
                {me.weapon ? `${me.weapon.namePt} +${me.weapon.level}` : 'Forma Pura Ascendida'}
              </div>
              {!compact && (
                <div className="text-[#9e8f7a] text-xs truncate">
                  Equip: {Object.values(me.gear).filter(Boolean).length}/6 · Relíquias: {me.relics.length}
                </div>
              )}
            </div>
          </div>

          {me.activeSynergies.length > 0 && (
            <div className="pixel-box-gold px-2 py-1 flex items-center gap-1 max-w-full min-w-0">
              <Crown className="w-3 h-3 text-[#f3d078] shrink-0" />
              <span className="font-pixel text-xs sm:text-base text-[#f3d078] truncate">
                {me.activeSynergies.map((s) => `${s.namePt}${s.tier === 2 ? ' II' : ''}`).join(' · ')}
              </span>
            </div>
          )}

          {!touchOverlayActive &&
            me.consumables.map((c, idx) => (
              <button
                key={`${c.id}-${idx}`}
                type="button"
                onClick={() => onUseConsumable(idx)}
                title={c.descriptionPt}
                className="px-2 py-1.5 pixel-btn-stone font-pixel-title text-[8px] cursor-pointer flex items-center gap-1 max-w-full min-h-[34px]"
              >
                <Shield className="w-3 h-3 shrink-0" style={{ color: c.color }} />
                <span className="truncate">
                  {consumableHint(idx)} {c.namePt} ({c.charges})
                </span>
              </button>
            ))}
        </div>

        {!touchOverlayActive && (
          <div className="flex flex-wrap items-center justify-end gap-1.5 max-w-full ml-auto">
            <button
              type="button"
              onClick={() => {
                triggerUiTick('select');
                onInteract();
              }}
              data-testid="dungeon-interact-btn"
              className="px-2.5 py-1.5 pixel-btn-stone border-[#c89d54] font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] cursor-pointer flex items-center gap-1 max-w-full min-h-[36px]"
            >
              <Hand className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">INTERAGIR {interactHint}</span>
            </button>

            <button
              type="button"
              onClick={onTriggerSkill}
              disabled={!skillReady}
              data-testid="dungeon-skill-btn"
              className={`px-2.5 py-1.5 border-2 font-pixel-title text-[8px] sm:text-[9px] flex items-center gap-1 max-w-full min-h-[36px] ${
                skillReady
                  ? 'pixel-btn-crimson cursor-pointer'
                  : 'bg-[#120d0a] border-[#362920] text-[#9e8f7a] cursor-not-allowed'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />
              {!compact && <span className="max-w-[120px] truncate">{skillName}</span>}
              <span className="tabular-nums shrink-0">
                {me.activeSkillCooldown > 0 ? `${Math.ceil(me.activeSkillCooldown)}s` : skillHint}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
