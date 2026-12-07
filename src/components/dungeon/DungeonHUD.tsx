import React from 'react';
import { Crown, Shield, Skull, Swords, Zap, Hand, LogOut, Volume2, VolumeX, Gamepad2 } from 'lucide-react';
import { CLASS_EVOLUTIONS, DUNGEON_ARCHETYPES } from '../../game/dungeon/archetypes';
import { DUNGEON_REGIONS } from '../../game/dungeon/regions';
import { DungeonRunSnapshot } from '../../game/dungeon/types';
import { sound } from '../../game/audio';
import { gamepad, type GamepadVendor } from '../../game/gamepad';
import { PixelGearIcon, triggerUiTick } from '../grimoire/AbyssalPrimitives';

interface DungeonHUDProps {
  snapshot: DungeonRunSnapshot;
  localPlayerId: string;
  onTriggerSkill: () => void;
  onInteract: () => void;
  onUseConsumable: (index: number) => void;
  onOpenSettings?: () => void;
  onLeave: () => void;
}

export const DungeonHUD: React.FC<DungeonHUDProps> = ({
  snapshot,
  localPlayerId,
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
    <div className="fixed inset-0 pointer-events-none select-none z-20 flex flex-col justify-between overflow-hidden max-w-full">
      {/* Top XP Bar */}
      <div className="w-full max-w-full min-w-0">
        <div className="w-full h-3 bg-[#0a0806] border-b-2 border-[#4a392d] overflow-hidden">
          <div className="h-full xp-bar-pixel transition-all duration-150" style={{ width: `${xpPct}%` }} />
        </div>

        {/* Top Row: Player Stats + Room/Boss Objective + Route Minimap */}
        <div className="w-full max-w-full min-w-0 flex flex-wrap items-start justify-between gap-2 px-2 pt-2 sm:px-5">
          {/* Player Core Panel */}
          <div className="flex flex-col gap-1.5 w-full sm:w-auto max-w-full min-w-0">
            <div className="pixel-box px-2.5 sm:px-3 py-1.5 sm:py-2 flex flex-col gap-1 w-full sm:min-w-[210px] max-w-full min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-pixel-title text-[9px] text-[#f3d078] truncate">
                  LV.{me.level} · {evo ? evo.namePt : arch.namePt}
                </span>
                <span className="font-pixel text-base text-[#e8dcc8] tabular-nums shrink-0">
                  {Math.round(me.stats.hp)}/{Math.round(me.stats.maxHp)}
                  {me.stats.shield > 0 ? (
                    <span className="text-[#38bdf8] ml-1">+{Math.round(me.stats.shield)}</span>
                  ) : null}
                </span>
              </div>

              <div className="w-full h-3 bg-[#1a0908] border-2 border-[#4a392d] overflow-hidden">
                <div className="h-full bg-[#c43c35]" style={{ width: `${hpPct}%` }} />
              </div>

              {me.stats.maxShield > 0 && (
                <div className="w-full h-1.5 bg-[#0b131e] border border-[#334155] overflow-hidden">
                  <div className="h-full bg-[#38bdf8]" style={{ width: `${shieldPct}%` }} />
                </div>
              )}

              <div className="flex items-center justify-between gap-3 text-sm font-pixel text-[#c4b59e]">
                <span>
                  {arch.resourceLabelPt}: {Math.round(me.resource)}/{me.maxResource}
                </span>
                <span className="text-[#f3d078] tabular-nums">
                  Frag: {me.goldShards} {me.tributeCount > 0 ? `· Tributo: ${me.tributeCount}` : ''}
                </span>
              </div>
            </div>

            {/* Co-op Party Frames (only when >1 player) */}
            {snapshot.players.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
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
                        className={`px-2 py-1 border-2 bg-[#120d0a] ${
                          ally.downed ? 'border-[#ef4444]' : 'border-[#4a392d]'
                        }`}
                      >
                        <div className="font-pixel-title text-[7px] text-[#e8dcc8] flex items-center gap-1">
                          <span>{ally.name}</span>
                          {ally.downed && <span className="text-[#ef4444]">CAÍDO</span>}
                        </div>
                        <div className="w-24 h-1.5 bg-[#1a0908] mt-1">
                          <div className="h-full bg-[#4e9a67]" style={{ width: `${allyHp}%` }} />
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Center: Region, Room Objective & Boss Bar */}
          <div className="flex flex-col items-center gap-1.5 w-full sm:w-auto max-w-md min-w-0 mx-auto">
            <div className="pixel-box px-3 py-1.5 text-center max-w-full">
              <div className="font-pixel-title text-[8px] text-[#c89d54] break-words">
                {region.namePt} · SALA {(currentRoom?.depth || 0) + 1}/7 · {snapshot.scaleSnapshot.tierLabelPt}
              </div>
              <div className="font-pixel text-base sm:text-lg text-[#f3d078] leading-tight mt-0.5 break-words">
                {snapshot.objectivePt}
              </div>
            </div>

            {boss && (
              <div className="pixel-box-crimson px-3 py-1.5 w-full sm:min-w-[260px] max-w-full">
                <div className="flex items-center justify-between gap-2 font-pixel-title text-[8px] text-[#f3d078] mb-1">
                  <span className="flex items-center gap-1 min-w-0 truncate">
                    <Skull className="w-3.5 h-3.5 text-[#ef4444] shrink-0" />
                    <span className="truncate">{boss.namePt}</span>
                    <span className="shrink-0">F{boss.phase}</span>
                  </span>
                  <span className="tabular-nums shrink-0">
                    {Math.max(0, Math.round(boss.hp))}/{boss.maxHp}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#090403] border border-[#4a392d]">
                  <div
                    className="h-full bg-[#c43c35]"
                    style={{ width: `${Math.max(0, (boss.hp / Math.max(1, boss.maxHp)) * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Top Right: Branching Route Minimap + Leave */}
          <div className="flex flex-wrap items-start justify-end gap-1.5 sm:gap-2 pointer-events-auto ml-auto sm:ml-0 max-w-full">
            <div className="hidden sm:block pixel-box px-2.5 py-2">
              <div className="font-pixel-title text-[7px] text-[#c89d54] mb-1">ROTA</div>
              <div className="flex items-center gap-1.5">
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
                            className={`w-3 h-3 border ${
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

            {padInfo.connected && (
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
                className="p-2 pixel-btn-stone cursor-pointer text-[#e8dcc8]"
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
              className="p-2 pixel-btn-stone cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-[#c43c35]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#f3d078]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                triggerUiTick('cancel');
                onLeave();
              }}
              title="Encerrar Expedição"
              className="p-2 pixel-btn-stone cursor-pointer text-[#e8dcc8]"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Transient Room / Event Banner */}
      {snapshot.recentBannerPt && (
        <div className="mx-auto px-4 py-1.5 bg-[#1a0b09]/95 border-2 border-[#c89d54] font-pixel-title text-[9px] text-[#f3d078] pointer-events-none">
          {snapshot.recentBannerPt}
        </div>
      )}

      {/* Bottom HUD: Gear, Synergies, Consumables, Active Skill & Interact */}
      <div className="w-full max-w-full flex flex-wrap items-end justify-between gap-2 px-2 pb-2 sm:px-5 sm:pb-3 pointer-events-auto">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full min-w-0">
          {/* Weapon & Gear Summary */}
          <div className="pixel-box px-2.5 sm:px-3 py-1.5 flex items-center gap-2 max-w-full min-w-0">
            <Swords className="w-4 h-4 text-[#f3d078] shrink-0" />
            <div className="font-pixel text-base leading-tight min-w-0">
              <div className="text-[#f3d078] truncate">
                {me.weapon ? `${me.weapon.namePt} +${me.weapon.level}` : 'Forma Pura Ascendida'}
              </div>
              <div className="text-[#9e8f7a] text-sm truncate">
                Equip: {Object.values(me.gear).filter(Boolean).length}/6 · Relíquias: {me.relics.length}
              </div>
            </div>
          </div>

          {/* Active Synergies */}
          {me.activeSynergies.length > 0 && (
            <div className="pixel-box-gold px-2.5 py-1.5 flex items-center gap-1.5 max-w-full min-w-0">
              <Crown className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />
              <span className="font-pixel text-base text-[#f3d078] truncate">
                {me.activeSynergies.map((s) => `${s.namePt}${s.tier === 2 ? ' II' : ''}`).join(' · ')}
              </span>
            </div>
          )}

          {/* Consumables */}
          {me.consumables.map((c, idx) => (
            <button
              key={`${c.id}-${idx}`}
              type="button"
              onClick={() => onUseConsumable(idx)}
              title={c.descriptionPt}
              className="px-2.5 py-1.5 pixel-btn-stone font-pixel-title text-[8px] cursor-pointer flex items-center gap-1.5 max-w-full"
            >
              <Shield className="w-3.5 h-3.5 shrink-0" style={{ color: c.color }} />
              <span className="truncate">
                {consumableHint(idx)} {c.namePt} ({c.charges})
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 max-w-full ml-auto">
          <button
            type="button"
            onClick={() => {
              triggerUiTick('select');
              onInteract();
            }}
            data-testid="dungeon-interact-btn"
            className="px-2.5 sm:px-3 py-1.5 sm:py-2 pixel-btn-stone border-[#c89d54] font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] cursor-pointer flex items-center gap-1.5 max-w-full"
          >
            <Hand className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">INTERAGIR {interactHint}</span>
          </button>

          <button
            type="button"
            onClick={onTriggerSkill}
            disabled={!skillReady}
            data-testid="dungeon-skill-btn"
            className={`px-2.5 sm:px-3 py-1.5 sm:py-2 border-2 font-pixel-title text-[8px] sm:text-[9px] flex items-center gap-1.5 max-w-full ${
              skillReady
                ? 'pixel-btn-crimson cursor-pointer'
                : 'bg-[#120d0a] border-[#362920] text-[#9e8f7a] cursor-not-allowed'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />
            <span className="max-w-[140px] truncate">{skillName}</span>
            <span className="tabular-nums shrink-0">
              {me.activeSkillCooldown > 0 ? `${Math.ceil(me.activeSkillCooldown)}s` : skillHint}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
