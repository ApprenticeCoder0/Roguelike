import React from 'react';
import {
  Volume2,
  VolumeX,
  ShieldCheck,
  LogIn,
  LogOut,
  Trophy,
  AlertTriangle,
  BookOpen,
  Compass,
  Maximize2,
  Minimize2,
  Gamepad2,
  Smartphone,
  Keyboard,
  Lock,
  FastForward,
} from 'lucide-react';
import { sound } from '../game/audio';
import { GameSpeed, SubjectId, ClassId } from '../game/types';
import { SUBJECTS, CLASSES } from '../game/subjects';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';
import { INFINITE_ARENA_LIST, InfiniteArenaId } from '../game/arenas';
import { FONT_SCALE_OPTIONS, type FontScalePreset } from '../game/uiSettings';
import type { InputMode } from '../game/uxSettings';
import type { GamepadVendor } from '../game/gamepad';
import type { PWAInstallState } from '../hooks/usePWAInstall';
import type { ServerStatusDto } from '../firebase';
import { PWAInstallButton } from './PWAInstallButton';
import { MusicNowPlaying } from './MusicNowPlaying';
import {
  AbyssalCrestEmblem,
  OrnamentalDivider,
  PixelCornerBrackets,
  PixelGearIcon,
  PixelGrimoireIcon,
  PixelShardIcon,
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
  selectedGameSpeed?: GameSpeed;
  onSelectGameSpeed?: (speed: GameSpeed) => void;
  isModalOpen?: boolean;
  achievementsUnlockedCount: number;
  achievementsTotalCount: number;
  startingBonusShards: number;
  dungeonCompletedCount: number;
  authEmail: string | null;
  playerDisplayName?: string | null;
  playerTag?: string | null;
  isAdminAuthorizedForGod: boolean;
  authLoading?: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onStart: () => void;
  onOpenDungeonSetup: () => void;
  onOpenLeaderboard: () => void;
  onOpenFragmentMarket?: () => void;
  neonShardBalance?: number | null;
  onOpenEncyclopedia: () => void;
  onOpenCharacterSelect: () => void;
  onOpenAchievements: () => void;
  onOpenSettings?: () => void;
  onOpenTutorial?: () => void;
  fontScale?: FontScalePreset;
  onCycleFontScale?: () => void;
  inputMode?: InputMode;
  gamepadVendor?: GamepadVendor;
  isShortLandscape?: boolean;
  fullscreenSupported?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  pwa?: PWAInstallState;
  serverStatus?: ServerStatusDto | null;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedSubject,
  selectedClass,
  selectedArenaId,
  onSelectArena,
  selectedGameSpeed = 1,
  onSelectGameSpeed,
  isModalOpen = false,
  achievementsUnlockedCount,
  achievementsTotalCount,
  startingBonusShards,
  dungeonCompletedCount,
  authEmail,
  playerDisplayName = null,
  playerTag = null,
  isAdminAuthorizedForGod,
  authLoading = false,
  onSignIn,
  onSignOut,
  onStart,
  onOpenDungeonSetup,
  onOpenLeaderboard,
  onOpenFragmentMarket,
  neonShardBalance = null,
  onOpenEncyclopedia,
  onOpenCharacterSelect,
  onOpenAchievements,
  onOpenSettings,
  onOpenTutorial,
  fontScale = 'normal',
  onCycleFontScale,
  inputMode = 'keyboard',
  gamepadVendor = 'generic',
  isShortLandscape = false,
  fullscreenSupported = false,
  isFullscreen = false,
  onToggleFullscreen,
  pwa,
  serverStatus,
}) => {
  const [isMuted, setIsMuted] = React.useState(sound.getMuted());
  const chosenSubject = SUBJECTS[selectedSubject];
  const chosenClass = CLASSES[selectedClass];

  React.useEffect(() => {
    return sound.subscribeSettings((settings) => {
      setIsMuted(settings.isMuted);
    });
  }, []);

  React.useEffect(() => {
    sound.setAmbientBiome(selectedArenaId);
  }, [selectedArenaId]);

  const ensureTitleAmbient = React.useCallback(() => {
    const s = sound.getSettings();
    if (!s.isMuted && (s.ambientEnabled || s.natureEnabled)) {
      sound.startAmbient(selectedArenaId);
    }
  }, [selectedArenaId]);

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const muted = sound.toggleMute();
    setIsMuted(muted);
    if (!muted) {
      triggerUiTick('toggle');
      ensureTitleAmbient();
    }
  };

  React.useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (isModalOpen) return;
      if (e.target instanceof HTMLElement) {
        if (
          e.target.tagName === 'INPUT' ||
          e.target.tagName === 'TEXTAREA' ||
          e.target.tagName === 'SELECT' ||
          e.target.isContentEditable
        ) {
          return;
        }
        if (e.target.tagName === 'BUTTON' && e.target.dataset.start !== 'true') {
          return;
        }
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

  const padVendorLabel =
    gamepadVendor === 'playstation'
      ? 'PlayStation'
      : gamepadVendor === 'xbox'
      ? 'Xbox'
      : gamepadVendor === 'nintendo'
      ? 'Switch'
      : 'Controle';

  return (
    <div
      onPointerDownCapture={ensureTitleAmbient}
      className="relative z-10 w-full h-full select-none overflow-y-auto overflow-x-hidden touch-scroll-y bloodmoon-vignette"
    >
      <div
        className={`min-h-full w-full flex flex-col justify-between px-2.5 sm:px-8 ${
          isShortLandscape ? 'gap-2 py-2' : 'gap-2 py-2.5 sm:py-3.5'
        }`}
        style={{
          paddingTop: 'max(0.5rem, var(--safe-top))',
          paddingBottom: 'max(0.5rem, calc(var(--safe-bottom) + var(--netlify-safe-bottom)))',
        }}
      >
        {/* Top Bar: Minimal Engraved Mark + Auth / Audio Clasps */}
        <header className="relative z-10 w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="torch-flame shrink-0" aria-hidden="true" />
            <div className="flex flex-col min-w-0">
              <span
                className="font-pixel-title text-[9px] sm:text-[10px] text-[#f3d078] tracking-wider leading-none truncate"
                style={{ textShadow: '2px 2px 0 #090705' }}
              >
                ABYSS OF MAGICS
              </span>
              <span className="font-pixel text-sm sm:text-base text-[#c4b59e] leading-none mt-0.5 truncate landscape-compact-hide">
                Crônicas do Grimório Arcano
              </span>
            </div>

            {/* Active Input Badge */}
            <span
              data-testid="title-input-badge"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 bg-[#140f0c]/90 border border-[#3d2e24] font-pixel-title text-[7px] text-[#c7b8a0]"
              title="Modo de entrada detectado"
            >
              {inputMode === 'gamepad' ? (
                <>
                  <Gamepad2 className="w-3 h-3 text-[#7ac78f]" />
                  <span className="text-[#7ac78f]">{padVendorLabel.toUpperCase()}</span>
                </>
              ) : inputMode === 'touch' ? (
                <>
                  <Smartphone className="w-3 h-3 text-[#f3d078]" />
                  <span>TOQUE</span>
                </>
              ) : (
                <>
                  <Keyboard className="w-3 h-3 text-[#c4b59e]" />
                  <span>TECLADO</span>
                </>
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 max-w-full ml-auto">
          {authEmail ? (
            <button
              onClick={() => {
                triggerUiTick('select');
                onSignOut();
              }}
              disabled={authLoading}
              title={`Nome: ${playerDisplayName || 'Sobrevivente'} ${playerTag || ''} · Gmail: ${authEmail} — Clique para sair`}
              className={`px-2.5 sm:px-3 py-2 bg-[#17120e] border-2 flex items-center gap-2 cursor-pointer transition-colors max-w-full min-w-0 ${
                isAdminAuthorizedForGod
                  ? 'border-[#7ac78f] hover:border-[#f3d078]'
                  : 'border-[#4d3b2d] hover:border-[#c89d54]'
              }`}
              style={{ boxShadow: 'inset 0 2px 0 #261d17, 0 3px 0 #050403' }}
            >
              {isAdminAuthorizedForGod && (
                <ShieldCheck className="w-3.5 h-3.5 text-[#7ac78f] shrink-0" />
              )}
              <span className="font-pixel-title text-[8px] text-[#e8dcc8] max-w-[120px] sm:max-w-[185px] truncate">
                {isAdminAuthorizedForGod
                  ? `ADMIN · ${playerDisplayName || 'VERIFICADO'}`
                  : playerDisplayName
                  ? `${playerDisplayName}${playerTag ? ` ${playerTag}` : ''}`
                  : authEmail}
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
              className="px-2.5 sm:px-3 py-2 bg-[#17120e] border-2 border-[#4d3b2d] hover:border-[#c89d54] flex items-center gap-1.5 cursor-pointer transition-colors"
              style={{ boxShadow: 'inset 0 2px 0 #261d17, 0 3px 0 #050403' }}
            >
              <LogIn className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />
              <span className="font-pixel-title text-[8px] text-[#e8dcc8]">
                {authLoading ? 'CONECTANDO...' : isShortLandscape ? 'ENTRAR' : 'ENTRAR (GOOGLE)'}
              </span>
            </button>
          )}

          {pwa && <PWAInstallButton pwa={pwa} compact={isShortLandscape} />}

          {fullscreenSupported && onToggleFullscreen && (
            <button
              type="button"
              data-testid="title-fullscreen-btn"
              onClick={() => {
                triggerUiTick('select');
                onToggleFullscreen();
              }}
              title={isFullscreen ? 'Sair da Tela Cheia' : 'Entrar em Tela Cheia'}
              aria-label={isFullscreen ? 'Sair da Tela Cheia' : 'Entrar em Tela Cheia'}
              className="w-10 h-10 bg-[#17120e] border-2 border-[#4d3b2d] hover:border-[#f3d078] flex items-center justify-center cursor-pointer transition-colors"
              style={{ boxShadow: 'inset 0 2px 0 #261d17, 0 3px 0 #050403' }}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-[#f3d078]" />
              ) : (
                <Maximize2 className="w-4 h-4 text-[#c89d54]" />
              )}
            </button>
          )}

          {onCycleFontScale && (
            <button
              type="button"
              data-testid="title-font-scale-btn"
              onClick={() => {
                triggerUiTick('select');
                onCycleFontScale();
              }}
              title={`Tamanho das Letras: ${FONT_SCALE_OPTIONS.find((o) => o.id === fontScale)?.multiplierLabel || '100%'} (clique para alternar)`}
              aria-label="Alternar Tamanho das Letras"
              className="px-2 sm:px-2.5 h-10 bg-[#17120e] border-2 border-[#4d3b2d] hover:border-[#c89d54] flex items-center justify-center gap-1 cursor-pointer transition-colors font-pixel-title text-[9px] text-[#e8dcc8] hover:text-[#f3d078]"
              style={{ boxShadow: 'inset 0 2px 0 #261d17, 0 3px 0 #050403' }}
            >
              <span>Aa</span>
              <span className="text-[8px] text-[#f3d078]">
                {FONT_SCALE_OPTIONS.find((o) => o.id === fontScale)?.multiplierLabel || '100%'}
              </span>
            </button>
          )}

          {onOpenTutorial && (
            <button
              type="button"
              data-testid="header-tutorial-btn"
              onClick={() => {
                triggerUiTick('select');
                onOpenTutorial();
              }}
              title="Abrir Guia & Tutorial para Iniciantes"
              aria-label="Tutorial"
              className="w-10 h-10 bg-[#17120e] border-2 border-[#4d3b2d] hover:border-[#7ac78f] flex items-center justify-center cursor-pointer transition-colors"
              style={{ boxShadow: 'inset 0 2px 0 #261d17, 0 3px 0 #050403' }}
            >
              <BookOpen className="w-4 h-4 text-[#7ac78f]" />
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
          className="relative z-10 w-full max-w-6xl mx-auto mt-1.5 px-3 sm:px-4 py-2 bg-[#36160d]/95 border-2 border-[#f3d078] flex items-center gap-3 shrink-0"
          style={{ boxShadow: '0 4px 0 #050403' }}
        >
          <AlertTriangle className="w-5 h-5 text-[#f3d078] shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="font-pixel-title text-[9px] text-[#f3d078] uppercase mr-2">
              SERVIDOR EM ATUALIZAÇÃO:
            </span>
            <span className="font-pixel text-base sm:text-lg text-[#fff5e4]">
              {serverStatus.message}
            </span>
          </div>
        </div>
      )}

      {/* Main Asymmetrical Composition over Live Pixel Dungeon Viewport */}
      <main
        className={`relative z-10 w-full max-w-6xl mx-auto flex flex-col lg:flex-row items-stretch lg:items-center justify-between min-w-0 ${
          isShortLandscape ? 'gap-3 py-1' : 'gap-4 lg:gap-10 py-1 sm:py-2'
        }`}
      >
        {/* Left Column: Bespoke Crest Title Lockup + Primary Seal + Index Folios */}
        <div className="flex flex-col items-start w-full max-w-xl min-w-0">
          {/* Integrated Emblem & Stacked Display Lockup */}
          <div
            className={`flex items-center gap-3 sm:gap-4 max-w-full min-w-0 ${
              isShortLandscape ? 'mb-1.5' : 'mb-2'
            }`}
          >
            <div
              className={`bg-[#140e0b] border-2 border-[#8c6626] flex items-center justify-center shrink-0 grimoire-chamfer-sm ${
                isShortLandscape ? 'w-12 h-12' : 'w-14 h-14 sm:w-16 sm:h-16'
              }`}
              style={{ boxShadow: 'inset 0 0 0 2px #090705, 0 5px 0 #050403' }}
            >
              <AbyssalCrestEmblem
                className={isShortLandscape ? 'w-8 h-8' : 'w-10 h-10 sm:w-11 sm:h-11'}
              />
            </div>

            <div className="min-w-0 flex-1">
              <h1
                className={`font-pixel-title text-[#f3d078] uppercase leading-[1.12] break-words ${
                  isShortLandscape
                    ? 'text-[1.2rem]'
                    : 'text-[clamp(1.35rem,6.5vw,2.35rem)] sm:text-4xl'
                }`}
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

          <div className={`w-full max-w-lg ${isShortLandscape ? 'mb-2' : 'mb-2.5 sm:mb-3'}`}>
            <OrnamentalDivider label="O GRIMÓRIO DO ABISMO" tone="crimson" />
          </div>

          {/* Primary Action & Bound Folio Index */}
          <div className={`flex flex-col w-full max-w-lg ${isShortLandscape ? 'gap-1.5' : 'gap-2'}`}>
            <SealPrimaryButton
              data-start="true"
              data-autofocus="true"
              onClick={onStart}
              rightBadge={
                <span className="font-pixel-title text-[8px] sm:text-[9px] px-2 py-1 bg-[#2b0907] border-2 border-[#c89d54] text-[#f3d078]">
                  {inputMode === 'gamepad'
                    ? '[A / ✕]'
                    : inputMode === 'touch'
                    ? 'TOCAR'
                    : '[ENTER]'}
                </span>
              }
            >
              ENTER THE ABYSS
            </SealPrimaryButton>

            {/* Survival Arena Selector */}
            <div className="space-y-1.5 w-full min-w-0">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 min-w-0">
                {INFINITE_ARENA_LIST.map((arena, idx) => {
                  const active = arena.id === selectedArenaId;
                  const isChaos = arena.id === 'chaos';
                  const isEndgameApex =
                    arena.id === 'obsidian_citadel' ||
                    arena.id === 'eclipse_cathedral' ||
                    arena.id === 'abyssal_throne';
                  const spanFull = idx === INFINITE_ARENA_LIST.length - 1;
                  return (
                    <button
                      key={arena.id}
                      type="button"
                      data-testid={`arena-option-${arena.id}`}
                      onClick={() => {
                        triggerUiTick('select');
                        sound.setAmbientBiome(arena.id);
                        onSelectArena(arena.id);
                      }}
                      title={arena.descriptionPt}
                      className={`px-2 py-1 border-2 text-left cursor-pointer transition-colors min-w-0 ${
                        spanFull ? 'col-span-2 sm:col-span-3' : ''
                      } ${
                        active
                          ? isChaos
                            ? 'bg-[#281238] border-[#c084fc] text-[#f3e8ff]'
                            : arena.id === 'obsidian_citadel'
                            ? 'bg-[#2d1215] border-[#fb7185] text-[#ffe4e6]'
                            : arena.id === 'eclipse_cathedral'
                            ? 'bg-[#2b1a0c] border-[#f59e0b] text-[#fef3c7]'
                            : arena.id === 'abyssal_throne'
                            ? 'bg-[#2b0b12] border-[#ef4444] text-[#fee2e2]'
                            : 'bg-[#2b1a10] border-[#f3d078] text-[#f3d078]'
                          : isChaos
                          ? 'bg-[#170c21] border-[#5b21b6] text-[#d8b4fe] hover:border-[#c084fc] hover:text-[#f3e8ff]'
                          : isEndgameApex
                          ? 'bg-[#170b0f] border-[#6b2130] text-[#e7b4bd] hover:border-[#ef4444] hover:text-[#fee2e2]'
                          : 'bg-[#120d0a] border-[#3d2e24] text-[#9e8f7a] hover:border-[#8c6626] hover:text-[#e8dcc8]'
                      }`}
                    >
                      <div className="font-pixel-title text-[8px] break-words leading-snug">{arena.namePt}</div>
                      <div className="font-pixel text-xs leading-tight mt-0.5 break-words">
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
                    className={`px-2.5 py-1 border text-xs font-pixel leading-tight break-words landscape-compact-hide ${
                      activeArena.id === 'chaos'
                        ? 'bg-[#1b0d26]/90 border-[#7e22ce] text-[#e9d5ff]'
                        : activeArena.id === 'obsidian_citadel' ||
                          activeArena.id === 'eclipse_cathedral' ||
                          activeArena.id === 'abyssal_throne'
                        ? 'bg-[#1f0c10]/95 border-[#991b1b] text-[#fecaca]'
                        : 'bg-[#120d0a]/90 border-[#362920] text-[#c4b59e]'
                    }`}
                  >
                    {activeArena.descriptionPt}
                  </div>
                );
              })()}
            </div>

            {/* Locked Pre-Run Speed Selector */}
            {onSelectGameSpeed && (
              <div
                data-testid="title-speed-selector"
                className="w-full px-2.5 py-1.5 bg-[#120d0a]/95 border-2 border-[#3d2e24] flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <FastForward className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />
                  <span className="font-pixel-title text-[8px] text-[#e8dcc8] uppercase">
                    VELOCIDADE
                  </span>
                  <span className="font-pixel text-xs text-[#9e8f7a] inline-flex items-center gap-0.5">
                    <Lock className="w-2.5 h-2.5" /> Fixada ao iniciar
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {([1, 2, 3] as GameSpeed[]).map((spd) => {
                    const active = selectedGameSpeed === spd;
                    return (
                      <button
                        key={spd}
                        type="button"
                        data-testid={`speed-option-${spd}x`}
                        aria-pressed={active}
                        onClick={() => {
                          triggerUiTick('select');
                          onSelectGameSpeed(spd);
                        }}
                        className={`px-2.5 py-1 border-2 font-pixel-title text-[8px] cursor-pointer transition-colors ${
                          active
                            ? spd === 3
                              ? 'bg-[#4f1412] border-[#f3d078] text-[#fff5e4]'
                              : spd === 2
                              ? 'bg-[#2b1a10] border-[#f3d078] text-[#f3d078]'
                              : 'bg-[#211914] border-[#c89d54] text-[#f3d078]'
                            : 'bg-[#0e0a08] border-[#33271e] text-[#9e8f7a] hover:border-[#8c6626] hover:text-[#e8dcc8]'
                        }`}
                      >
                        {spd}X
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className={`pt-0.5 flex flex-col w-full min-w-0 ${isShortLandscape ? 'gap-1' : 'gap-1.5'}`}>
              <button
                type="button"
                data-testid="open-dungeon-mode"
                onClick={() => {
                  triggerUiTick('select');
                  onOpenDungeonSetup();
                }}
                className="group w-full px-3 sm:px-3.5 py-1.5 sm:py-2 folio-nav-plate border-[#c89d54] flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 cursor-pointer min-w-0"
              >
                <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <Compass className="w-4 h-4 text-[#f3d078] shrink-0" />
                  <span className="truncate">MASMORRA SOLO</span>
                </span>
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#7ac78f] ml-auto flex items-center gap-1.5 max-w-full min-w-0">
                  <span className="truncate">
                    {`EXPEDIÇÃO SOLO (${dungeonCompletedCount})`}
                  </span>
                  <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform shrink-0">▸</span>
                </span>
              </button>

              <button
                type="button"
                data-testid="open-global-ranking"
                onClick={() => {
                  triggerUiTick('select');
                  onOpenLeaderboard();
                }}
                className="group w-full px-3 sm:px-3.5 py-1.5 sm:py-2 folio-nav-plate flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 cursor-pointer min-w-0"
              >
                <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <Trophy className="w-4 h-4 text-[#f3d078] shrink-0" />
                  <span className="truncate">RANKING GLOBAL</span>
                </span>
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] ml-auto flex items-center gap-1.5 max-w-full min-w-0">
                  <span className="truncate">RANKING PÚBLICO</span>
                  <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform shrink-0">▸</span>
                </span>
              </button>

              {onOpenFragmentMarket && (
                <button
                  type="button"
                  data-testid="open-fragment-market"
                  onClick={() => {
                    triggerUiTick('select');
                    onOpenFragmentMarket();
                  }}
                  className="group w-full px-3 sm:px-3.5 py-1.5 sm:py-2 folio-nav-plate border-[#7c4d99] flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 cursor-pointer min-w-0"
                >
                  <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e9d5ff] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <PixelShardIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">MERCADO DE FRAGMENTOS</span>
                  </span>
                  <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#c084fc] ml-auto flex items-center gap-1.5 max-w-full min-w-0 tabular-nums">
                    <span className="truncate">
                      {neonShardBalance !== null
                        ? `${neonShardBalance.toLocaleString('pt-BR')} FRAG`
                        : 'COSMÉTICOS & CARTEIRA'}
                    </span>
                    <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform shrink-0">▸</span>
                  </span>
                </button>
              )}

              <button
                onClick={() => {
                  triggerUiTick('select');
                  onOpenCharacterSelect();
                }}
                className="group w-full px-3 sm:px-3.5 py-1.5 sm:py-2 folio-nav-plate flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 cursor-pointer min-w-0"
              >
                <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <PixelSwordIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">VESSEL &amp; CLASS</span>
                </span>
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] ml-auto min-w-0 max-w-full flex items-center gap-1.5">
                  <span className="truncate">{chosenClass?.name.toUpperCase()}</span>
                  <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform shrink-0">▸</span>
                </span>
              </button>

              <button
                onClick={() => {
                  triggerUiTick('select');
                  onOpenAchievements();
                }}
                className="group w-full px-3 sm:px-3.5 py-1.5 sm:py-2 folio-nav-plate flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 cursor-pointer min-w-0"
              >
                <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <PixelTrophyIcon className="w-4 h-4 shrink-0" unlocked={achievementsUnlockedCount > 0} />
                  <span className="truncate">CONQUISTAS</span>
                </span>
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#c084fc] ml-auto flex items-center gap-1.5 max-w-full min-w-0">
                  <span className="truncate">
                    {achievementsUnlockedCount}/{achievementsTotalCount}
                    {startingBonusShards > 0 ? ` (+${startingBonusShards})` : ''}
                  </span>
                  <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform shrink-0">▸</span>
                </span>
              </button>

              <button
                onClick={() => {
                  triggerUiTick('select');
                  onOpenEncyclopedia();
                }}
                className="group w-full px-3 sm:px-3.5 py-1.5 sm:py-2 folio-nav-plate flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 cursor-pointer min-w-0"
              >
                <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <PixelGrimoireIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">ARCANE GRIMOIRE</span>
                </span>
                <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#7ac78f] ml-auto flex items-center gap-1.5 max-w-full min-w-0">
                  <span className="truncate">CODEX &amp; BAÚS</span>
                  <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform shrink-0">▸</span>
                </span>
              </button>

              {onOpenTutorial && (
                <button
                  type="button"
                  data-testid="open-tutorial-modal"
                  onClick={() => {
                    triggerUiTick('select');
                    onOpenTutorial();
                  }}
                  className="group w-full px-3 sm:px-3.5 py-1.5 sm:py-2 folio-nav-plate border-[#4e9a67] flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 cursor-pointer min-w-0"
                >
                  <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#7ac78f] flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <BookOpen className="w-4 h-4 text-[#7ac78f] shrink-0" />
                    <span className="truncate">GUIA DO INICIANTE</span>
                  </span>
                  <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#7ac78f] ml-auto flex items-center gap-1.5 max-w-full min-w-0">
                    <span className="truncate">TUTORIAL &amp; DESBLOQUEIOS</span>
                    <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform shrink-0">▸</span>
                  </span>
                </button>
              )}

              {onOpenSettings && (
                <button
                  onClick={() => {
                    triggerUiTick('select');
                    onOpenSettings();
                  }}
                  className="group w-full px-3 sm:px-3.5 py-1.5 sm:py-2 folio-nav-plate flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 cursor-pointer min-w-0"
                >
                  <span className="font-pixel-title text-[10px] sm:text-[11px] text-[#e8dcc8] group-hover:text-[#f3d078] flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <PixelGearIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">TOME OF OPTIONS</span>
                  </span>
                  <span className="font-pixel-title text-[8px] sm:text-[9px] text-[#c4b59e] ml-auto flex items-center gap-1.5 max-w-full min-w-0">
                    <span className="truncate">ÁUDIO, LETRA &amp; CONTROLE</span>
                    <span className="text-[#c89d54] group-hover:translate-x-0.5 transition-transform shrink-0">▸</span>
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Bound Vessel Registry Dossier */}
        <aside className="w-full lg:w-[410px] grimoire-dossier p-3.5 sm:p-5 flex flex-col shrink-0 min-w-0 max-w-full overflow-hidden">
          <PixelCornerBrackets tone="gold" />

          {/* Dossier Top Classification Bar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b-2 border-[#33271e] mb-3 sm:mb-4 font-pixel-title text-[9px]">
            <span className="text-[#c4b59e] tracking-wider">BOUND VESSEL</span>
            <span className={chosenClass?.isAdminExclusive ? 'text-[#f3d078]' : 'text-[#7ac78f]'}>
              {classStatusBadge}
            </span>
          </div>

          {/* Portrait Pedestal & Lineage */}
          <div className="flex items-center gap-3.5 sm:gap-4 mb-3 sm:mb-4">
            <div
              className="w-[74px] h-[74px] sm:w-[82px] sm:h-[82px] bg-[#090705] border-[3px] flex items-center justify-center shrink-0 relative"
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
              <div className="font-pixel text-lg sm:text-xl text-[#e8dcc8] leading-none mb-1 flex items-center gap-2">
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
          <div className="grimoire-recess p-3 mb-3 sm:mb-4 space-y-2">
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

          <MusicNowPlaying
            variant="panel"
            testId="title-music-now-playing"
            className="w-full mt-2.5"
          />
        </aside>
      </main>

      {/* Bottom Controls Hint Bar (Adaptive per Input Mode) */}
      <footer
        className="relative z-10 w-full max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 font-pixel text-sm sm:text-lg text-[#c4b59e] pt-2 border-t border-[#261d17] shrink-0"
        style={{ textShadow: '2px 2px 0 #050403' }}
      >
        {inputMode === 'gamepad' ? (
          <>
            <span className="text-center sm:text-left break-words max-w-full">
              [{padVendorLabel}] D-Pad/LS Mover &amp; Menus · [A/✕] Confirmar · [B/○] Voltar · [Y/△] Habilidade · [Menu] Pausa
            </span>
            <span className="text-[#7ac78f] hidden sm:inline shrink-0">
              Controle Conectado
            </span>
          </>
        ) : inputMode === 'touch' ? (
          <>
            <span className="text-center sm:text-left break-words max-w-full">
              [Toque Esquerdo] Mover · [SKILL] Habilidade Ativa · Barra Superior: Mercado Negro, Grimório &amp; Pausa
            </span>
            <span className="text-[#f3d078] hidden sm:inline shrink-0">
              Modo Tátil Ativo
            </span>
          </>
        ) : (
          <>
            <span className="text-center sm:text-left break-words max-w-full">
              [WASD] Mover · [ESPAÇO/Q] Habilidade Ativa · [K] Mercado Negro · [B] Grimório · [ESC] Pausa
            </span>
            <span className="text-[#9e8f7a] hidden sm:inline shrink-0">
              [ENTER] Iniciar Expedição
            </span>
          </>
        )}
      </footer>
      </div>
    </div>
  );
};
