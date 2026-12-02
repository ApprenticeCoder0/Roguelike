import React from 'react';
import { Volume2, VolumeX, ShieldCheck, LogIn, LogOut, Trophy, AlertTriangle } from 'lucide-react';
import { sound } from '../game/audio';
import { SubjectId, ClassId } from '../game/types';
import { SUBJECTS, CLASSES } from '../game/subjects';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';
import { Compass } from 'lucide-react';
import { INFINITE_ARENA_LIST, InfiniteArenaId } from '../game/arenas';
import type { ServerStatusDto } from '../firebase';
import {
  AbyssalCrestEmblem,
  OrnamentalDivider,
  PixelCornerBrackets,
  PixelGearIcon,
  PixelGrimoireIcon,
  PixelSwordIcon,
  PixelTrophyIcon,
  PixelWaxSealDiamond,
  SealPrimaryButton,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface TitleScreenProps {
  selectedSubject: SubjectId;
  selectedClass: ClassId;
  selectedArenaId: InfiniteArenaId;
  onSelectArena: (arenaId: InfiniteArenaId) => void;
  isModalOpen?: boolean;
  achievementsUnlockedCount: number;
  achievementsTotalCount: number;
  startingBonusShards: number;
  dungeonCompletedCount: number;
  authEmail: string | null;
  isAdminAuthorizedForGod: boolean;
  authLoading?: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onStart: () => void;
  onOpenDungeonSetup: () => void;
  onOpenLeaderboard: () => void;
  onOpenEncyclopedia: () => void;
  onOpenCharacterSelect: () => void;
  onOpenAchievements: () => void;
  onOpenSettings?: () => void;
  serverStatus?: ServerStatusDto | null;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedSubject,
  selectedClass,
  selectedArenaId,
  onSelectArena,
  isModalOpen = false,
  achievementsUnlockedCount,
  achievementsTotalCount,
  startingBonusShards,
  dungeonCompletedCount,
  authEmail,
  isAdminAuthorizedForGod,
  authLoading = false,
  onSignIn,
  onSignOut,
  onStart,
  onOpenDungeonSetup,
  onOpenLeaderboard,
  onOpenEncyclopedia,
  onOpenCharacterSelect,
  onOpenAchievements,
  onOpenSettings,
  serverStatus,
}) => {
  const [isMuted, setIsMuted] = React.useState(sound.getMuted());
  const chosenSubject = SUBJECTS[selectedSubject];
  const chosenClass = CLASSES[selectedClass];

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const muted = sound.toggleMute();
    setIsMuted(muted);
    if (!muted) triggerUiTick('toggle');
  };

  React.useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (isModalOpen) return;
      if (
        e.target instanceof HTMLElement &&
        e.target.tagName === 'BUTTON' &&
        e.target.dataset.start !== 'true'
      ) {
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart, isModalOpen]);

  const classStatusBadge = chosenClass?.isAdminExclusive
    ? '● CELESTIAL ADMIN'
    : chosenClass?.evolvesInto
    ? '● ASCENSÃO SKY'
    : '● DESPERTO';

  return (
    <div className="relative z-10 w-full h-full flex flex-col justify-between px-3 py-3 sm:px-8 sm:py-6 select-none overflow-y-auto touch-pan-y overscroll-contain bloodmoon-vignette">
      {/* Top Bar: Minimal Engraved Mark + Auth / Audio Clasps */}
      <header className="relative z-10 w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <span className="torch-flame shrink-0" aria-hidden="true" />
          <div className="flex flex-col">
            <span
              className="font-pixel-title text-[9px] sm:text-[10px] text-[#f3d078] tracking-wider leading-none"
              style={{ textShadow: '2px 2px 0 #090705' }}
            >
              ABYSS OF MAGICS
            </span>
            <span className="font-pixel text-base text-[#c4b59e] leading-none mt-0.5">
              Crônicas do Grimório Arcano
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {authEmail ? (
            <button
              onClick={() => {
                triggerUiTick('select');
                onSignOut();
              }}
              disabled={authLoading}
              title={`Conectado como ${authEmail} — Clique para sair`}
              className={`px-3 py-2 bg-[#17120e] border-2 flex items-center gap-2 cursor-pointer transition-colors ${
                isAdminAuthorizedForGod
                  ? 'border-[#7ac78f] hover:border-[#f3d078]'
                  : 'border-[#4d3b2d] hover:border-[#c89d54]'
              }`}
              style={{ boxShadow: 'inset 0 2px 0 #261d17, 0 3px 0 #050403' }}
            >
              {isAdminAuthorizedForGod && (
                <ShieldCheck className="w-3.5 h-3.5 text-[#7ac78f] shrink-0" />
              )}
              <span className="font-pixel-title text-[8px] text-[#e8dcc8] max-w-[145px] truncate">
                {isAdminAuthorizedForGod ? 'ADMIN VERIFICADO' : authEmail}
              </span>
              <LogOut className="w-3.5 h-3.5 text-[#9e8f7a] shrink-0" />
            </button>
          ) : (
            <button
              onClick={() => {
                triggerUiTick('select');
                onSignIn();
              }}
              disabled={authLoading}
              title="Entrar com conta Google para verificar acesso administrativo"
              className="px-3 py-2 bg-[#17120e] border-2 border-[#4d3b2d] hover:border-[#c89d54] flex items-center gap-1.5 cursor-pointer transition-colors"
              style={{ boxShadow: 'inset 0 2px 0 #261d17, 0 3px 0 #050403' }}
            >
              <LogIn className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />
              <span className="font-pixel-title text-[8px] text-[#e8dcc8]">
                {authLoading ? 'CONECTANDO...' : 'ENTRAR (GOOGLE)'}
              </span>
            </button>
          )}

          {onOpenSettings && (
            <button
              onClick={() => {
                triggerUiTick('select');
                onOpenSettings();
              }}
              title="Tome of Options"
              aria-label="Settings"
              className="w-10 h-10 bg-[#17120e] border-2 border-[#4d3b2d] hover:border-[#c89d54] flex items-center justify-center cursor-pointer transition-colors"
              style={{ boxShadow: 'inset 0 2px 0 #261d17, 0 3px 0 #050403' }}
            >
              <PixelGearIcon className="w-5 h-5" />
            </button>
          )}

          <button
            onClick={handleToggleMute}
            title="Toggle Audio [M]"
            aria-label="Toggle Audio"
            className="w-10 h-10 bg-[#17120e] border-2 border-[#4d3b2d] hover:border-[#c89d54] flex items-center justify-center cursor-pointer transition-colors"
            style={{ boxShadow: 'inset 0 2px 0 #261d17, 0 3px 0 #050403' }}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-[#c43c35]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#f3d078]" />
            )}
          </button>
        </div>
      </header>

      {serverStatus?.updating && (
        <div
          role="status"
          className="relative z-10 w-full max-w-6xl mx-auto mt-2 px-4 py-2.5 bg-[#36160d]/95 border-2 border-[#f3d078] flex items-center gap-3 shrink-0"
          style={{ boxShadow: '0 4px 0 #050403' }}
        >
          <AlertTriangle className="w-5 h-5 text-[#f3d078] shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="font-pixel-title text-[9px] text-[#f3d078] uppercase mr-2">
              SERVIDOR EM ATUALIZAÇÃO:
            </span>
            <span className="font-pixel text-lg text-[#fff5e4]">
              {serverStatus.message}
            </span>
          </div>
        </div>
      )}

      {/* Main Asymmetrical Composition over Live Pixel Dungeon Viewport */}
      <main className="relative z-10 w-full max-w-6xl mx-auto my-auto flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-5 lg:gap-12 py-3 sm:py-4">
        {/* Left Column: Bespoke Crest Title Lockup + Primary Seal + Index Folios */}
        <div className="flex flex-col items-start w-full max-w-xl">
          {/* Integrated Emblem & Stacked Display Lockup */}
          <div className="flex items-center gap-4 mb-3">
            <div
              className="w-16 h-16 sm:w-20 sm:h-20 bg-[#140e0b] border-2 border-[#8c6626] flex items-center justify-center shrink-0 grimoire-chamfer-sm"
              style={{ boxShadow: 'inset 0 0 0 2px #090705, 0 5px 0 #050403' }}
            >
              <AbyssalCrestEmblem className="w-12 h-12 sm:w-14 sm:h-14" />
            </div>

            <div>
              <h1
                className="font-pixel-title text-2xl sm:text-5xl text-[#f3d078] uppercase leading-[1.22]"
                style={{
                  textShadow: '4px 4px 0 #4f1412, -2px -2px 0 #140b07, 0 8px 0 #050403',
                }}
              >
                MAGIC
                <br />
                SURVIVAL
              </h1>
            </div>
          </div>

          <div className="w-full max-w-md mb-5 sm:mb-6">
            <OrnamentalDivider label="O GRIMÓRIO DO ABISMO" tone="crimson" />
          </div>

          {/* Primary Action & Bound Folio Index */}
          <div className="flex flex-col gap-2.5 w-full max-w-md">
            <SealPrimaryButton
              data-start="true"
              onClick={onStart}
              rightBadge={
                <span className="font-pixel-title text-[8px] sm:text-[9px] px-2 py-1 bg-[#2b0907] border-2 border-[#c89d54] text-[#f3d078]">
                  [ENTER]
                </span>
              }
            >
              ENTER THE ABYSS
            </SealPrimaryButton>

            {/* Survival Arena Selector */}
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                {INFINITE_ARENA_LIST.map((arena) => {
                  const active = arena.id === selectedArenaId;
                  const isChaos = arena.id === 'chaos';
                  return (
                    <button
                      key={arena.id}
                      type="button"
                      data-testid={`arena-option-${arena.id}`}
                      onClick={() => {
                        triggerUiTick('select');
                        onSelectArena(arena.id);
                      }}
                      title={arena.descriptionPt}
                      className={`px-2 py-1.5 border-2 text-left cursor-pointer transition-colors ${
                        active
                          ? isChaos
                            ? 'bg-[#281238] border-[#c084fc] text-[#f3e8ff]'
                            : 'bg-[#2b1a10] border-[#f3d078] text-[#f3d078]'
                          : isChaos
                          ? 'bg-[#170c21] border-[#5b21b6] text-[#d8b4fe] hover:border-[#c084fc] hover:text-[#f3e8ff]'
                          : 'bg-[#120d0a] border-[#3d2e24] text-[#9e8f7a] hover:border-[#8c6626] hover:text-[#e8dcc8]'
                      }`}
                    >
                      <div className="font-pixel-title text-[8px] truncate">{arena.namePt}</div>
                      <div className="font-pixel text-xs leading-tight mt-0.5">
                        {arena.subtitlePt}
                      </div>
                    </button>
                  );
                })}
              </div>
              {(() => {
                const activeArena = INFINITE_ARENA_LIST.find((a) => a.id === selectedArenaId);
                if (!activeArena) return null;
                return (
                  <div
                    className={`px-2.5 py-1 border text-xs font-pixel leading-tight ${
                      activeArena.id === 'chaos'
                        ? 'bg-[#1b0d26]/90 border-[#7e22ce] text-[#e9d5ff]'
                        : 'bg-[#120d0a]/90 border-[#362920] text-[#c4b59e]'
                    }`}
                  >
                    {activeArena.descriptionPt}
                  </div>
                );
              })()}
            </div>

            <div className="pt-1 flex flex-col gap-2">
              <button
                type="button"
                data-testid="open-dungeon-mode"
                onClick={() => {
                  triggerUiTick('select');
                  onOpenDungeonSetup();
                }}
                className="group w-full px-3 sm:px-4 py-3 folio-nav-plate border-[#c89d54] flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0 truncate">
                  <Compass className="w-4 h-4 text-[#f3d078] shrink-0" />
                  <span className="truncate">MASMORRA SOLO</span>
                </span>
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#7ac78f] shrink-0 flex items-center gap-1.5">
                  <span>
                    {`EXPEDIÇÃO SOLO (${dungeonCompletedCount})`}
                  </span>
                  <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform">▸</span>
                </span>
              </button>

              <button
                type="button"
                data-testid="open-global-ranking"
                onClick={() => {
                  triggerUiTick('select');
                  onOpenLeaderboard();
                }}
                className="group w-full px-3 sm:px-4 py-3 folio-nav-plate flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0 truncate">
                  <Trophy className="w-4 h-4 text-[#f3d078] shrink-0" />
                  <span className="truncate">RANKING GLOBAL</span>
                </span>
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] shrink-0 flex items-center gap-1.5">
                  <span>CONTAS REGISTRADAS</span>
                  <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform">▸</span>
                </span>
              </button>

              <button
                onClick={() => {
                  triggerUiTick('select');
                  onOpenCharacterSelect();
                }}
                className="group w-full px-3 sm:px-4 py-3 folio-nav-plate flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 shrink-0">
                  <PixelSwordIcon className="w-4 h-4 shrink-0" />
                  <span>VESSEL &amp; CLASS</span>
                </span>
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] min-w-0 truncate flex items-center gap-1.5">
                  <span className="truncate">{chosenClass?.name.toUpperCase()}</span>
                  <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform shrink-0">▸</span>
                </span>
              </button>

              <button
                onClick={() => {
                  triggerUiTick('select');
                  onOpenAchievements();
                }}
                className="group w-full px-3 sm:px-4 py-3 folio-nav-plate flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0 truncate">
                  <PixelTrophyIcon className="w-4 h-4 shrink-0" unlocked={achievementsUnlockedCount > 0} />
                  <span className="truncate">CONQUISTAS</span>
                </span>
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#c084fc] shrink-0 flex items-center gap-1.5">
                  <span>
                    {achievementsUnlockedCount}/{achievementsTotalCount}
                    {startingBonusShards > 0 ? ` (+${startingBonusShards})` : ''}
                  </span>
                  <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform">▸</span>
                </span>
              </button>

              <button
                onClick={() => {
                  triggerUiTick('select');
                  onOpenEncyclopedia();
                }}
                className="group w-full px-3 sm:px-4 py-3 folio-nav-plate flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0 truncate">
                  <PixelGrimoireIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">ARCANE GRIMOIRE</span>
                </span>
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#7ac78f] shrink-0 flex items-center gap-1.5">
                  <span>CODEX &amp; BAÚS</span>
                  <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform">▸</span>
                </span>
              </button>

              {onOpenSettings && (
                <button
                  onClick={() => {
                    triggerUiTick('select');
                    onOpenSettings();
                  }}
                  className="group w-full px-3 sm:px-4 py-3 folio-nav-plate flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0 truncate">
                    <PixelGearIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">TOME OF OPTIONS</span>
                  </span>
                  <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#c4b59e] shrink-0 flex items-center gap-1.5">
                    <span>ÁUDIO &amp; HUD</span>
                    <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform">▸</span>
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Bound Vessel Registry Dossier */}
        <aside className="w-full lg:w-[410px] grimoire-dossier p-4 sm:p-5 flex flex-col shrink-0">
          <PixelCornerBrackets tone="gold" />

          {/* Dossier Top Classification Bar */}
          <div className="flex items-center justify-between pb-2.5 border-b-2 border-[#33271e] mb-3.5 sm:mb-4 font-pixel-title text-[9px]">
            <span className="text-[#c4b59e] tracking-wider">BOUND VESSEL</span>
            <span className={chosenClass?.isAdminExclusive ? 'text-[#f3d078]' : 'text-[#7ac78f]'}>
              {classStatusBadge}
            </span>
          </div>

          {/* Portrait Pedestal & Lineage */}
          <div className="flex items-center gap-4 mb-3.5 sm:mb-4">
            <div
              className="w-[78px] h-[78px] sm:w-[82px] sm:h-[82px] bg-[#090705] border-[3px] flex items-center justify-center shrink-0 relative"
              style={{
                borderColor: chosenSubject?.color || '#c89d54',
                boxShadow: 'inset 0 0 0 3px #18120e, 0 4px 0 #050403',
              }}
            >
              <PixelCharacterPortrait
                subject={selectedSubject}
                charClass={selectedClass}
                size={62}
                animated={true}
              />
            </div>

            <div className="min-w-0 flex-1">
              <h3
                className="font-pixel-title text-xs sm:text-sm text-[#f3d078] mb-1 truncate"
                style={{ textShadow: '2px 2px 0 #050403' }}
              >
                {chosenClass?.namePt || chosenClass?.name}
              </h3>
              <div className="font-pixel text-xl text-[#e8dcc8] leading-none mb-1 flex items-center gap-2">
                <span
                  className="w-2 h-2 inline-block shrink-0"
                  style={{ backgroundColor: chosenSubject?.color || '#c89d54' }}
                />
                <span className="truncate">{chosenSubject?.namePt || chosenSubject?.name}</span>
              </div>
              <div className="font-pixel text-base text-[#d98a4e] leading-tight truncate">
                Ativa: {chosenClass?.activeSkill?.namePt || 'Habilidade Ativa [ESPAÇO]'}
              </div>
            </div>
          </div>

          {/* Engraved Spell & Racial Affinity Ledger */}
          <div className="grimoire-recess p-3 mb-3.5 sm:mb-4 space-y-2">
            <div className="flex items-center justify-between gap-2 border-b border-[#241b15] pb-1.5">
              <span className="font-pixel-title text-[8px] text-[#c4b59e]">MAGIA INICIAL</span>
              <span className="font-pixel-title text-[9px] text-[#f3d078] uppercase truncate flex items-center gap-1.5">
                <PixelWaxSealDiamond className="w-2.5 h-2.5" color="#f3d078" />
                <span className="truncate">{chosenClass?.startingSpell.replace(/_/g, ' ')}</span>
              </span>
            </div>

            <div>
              <div className="font-pixel text-base sm:text-lg text-[#e8dcc8] leading-snug">
                {chosenClass?.perkTextPt || chosenClass?.perkText}
              </div>
              <div className="font-pixel text-base text-[#7ac78f] leading-snug mt-1">
                {chosenSubject?.bonusTextPt}
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              triggerUiTick('select');
              onOpenCharacterSelect();
            }}
            className="w-full py-2.5 px-3 bg-[#1d1612] border-2 border-[#8c6626] hover:border-[#f3d078] hover:bg-[#271d16] font-pixel-title text-[9px] text-[#e8dcc8] hover:text-[#f3d078] cursor-pointer flex items-center justify-between transition-colors"
            style={{ boxShadow: 'inset 0 2px 0 #2e231b, 0 3px 0 #050403' }}
          >
            <span>ALTERAR RECEPTÁCULO &amp; CLASSE</span>
            <span>▸</span>
          </button>
        </aside>
      </main>

      {/* Bottom Controls Hint Bar */}
      <footer
        className="relative z-10 w-full max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 font-pixel text-lg text-[#c4b59e] pt-2 border-t border-[#261d17] shrink-0"
        style={{ textShadow: '2px 2px 0 #050403' }}
      >
        <span className="text-center sm:text-left">
          [WASD] Mover · [ESPAÇO/Q] Habilidade Ativa · [K] Mercado Negro · [B] Grimório · [ESC] Pausa
        </span>
        <span className="text-[#9e8f7a] hidden sm:inline">
          [ENTER] Iniciar Expedição
        </span>
      </footer>
    </div>
  );
};
