import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { AlertTriangle, ShieldAlert, ShieldCheck, Trophy } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { GameEngine, HudSnapshot } from './game/engine';
import {
  ActivePassiveMagic,
  ActiveSpell,
  Artifact,
  ChestOpenPayload,
  ClassId,
  GameSpeed,
  GameState,
  InventoryItem,
  RunSummary,
  SubjectId,
  UpgradeOption,
} from './game/types';
import { createInitialStats } from './game/rules';
import { sound, type AudioSettingsState } from './game/audio';
import {
  applyFontScaleToDocument,
  DEFAULT_USER_PREFERENCES,
  FONT_SCALE_OPTIONS,
  readStoredUserPreferences,
  sanitizeUserPreferences,
  writeStoredUserPreferences,
  type FontScalePreset,
  type UserAccountPreferences,
} from './game/uiSettings';
import { startGamepadMenuNavigation } from './game/gamepadMenuNav';
import {
  getUnlockedClassIds,
  getUnlockedRaceIds,
  isAdminOnlyClass,
  mergeRaceProgressMax,
  sanitizeRaceProgressSnapshot,
  type RaceProgressSnapshot,
} from './game/raceProgression';
import { CLASSES, SUBJECTS } from './game/subjects';
import {
  auth,
  authorizeMatchStart,
  checkServerAdminStatus,
  createRankingSession,
  fetchMyPlayerName,
  fetchServerStatus,
  flushPendingRankingRuns,
  hydrateAndSyncAllAccountData,
  registerVerifiedUserAccount,
  requestAdminSandboxAuthorization,
  requestGodEvolutionAuthorization,
  setAdminServerStatus,
  signInWithGoogleAccount,
  signOutAccount,
  submitRankingRun,
  syncMyAchievements,
  syncMyDungeonSave,
  syncMyRaceProgression,
  syncMyUserPreferences,
  syncUserProgress,
  type PlayerDisplayNameProfile,
  type RankingSessionDto,
  type ServerProgressionDto,
  type ServerStatusDto,
} from './firebase';
import {
  ACHIEVEMENTS,
  AchievementDefinition,
  getAchievementBonusShards,
  loadAchievementsState,
  PersistentAchievementsState,
  saveAchievementsState,
  setAchievementsStorageScope,
  trackAchievementProgress,
} from './game/achievements';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import type { InfiniteArenaId } from './game/arenas';
import type {
  DungeonArchetypeId,
  DungeonDifficultyId,
  DungeonPermanentSave,
  DungeonRegionId,
  DungeonRunSnapshot,
  GameMode,
} from './game/dungeon/types';
import { DUNGEON_ARCHETYPES } from './game/dungeon/archetypes';
import { DungeonCanvasController } from './game/dungeon/coopClient';
import {
  loadDungeonSave,
  recordDungeonRunResult,
  saveDungeonProgress,
  setDungeonSaveStorageScope,
} from './game/dungeon/save';

import { PauseModal } from './components/PauseModal';
import { LevelUpModal } from './components/LevelUpModal';
import { EncyclopediaModal, type CodexTab } from './components/EncyclopediaModal';
import { ChestModal } from './components/ChestModal';
import { BlackMarketModal } from './components/BlackMarketModal';
import { AchievementsModal } from './components/AchievementsModal';
import { SpiritContractsModal } from './components/SpiritContractsModal';
import { GameOverModal, type GameOverNeonRewardInfo } from './components/GameOverModal';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { SettingsModal } from './components/SettingsModal';
import { TutorialModal } from './components/TutorialModal';
import { AdminTestModal } from './components/AdminTestModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { FragmentMarketModal } from './components/FragmentMarketModal';
import {
  consumeNeonItem,
  fetchNeonInventory,
  fetchNeonWallet,
  submitNeonMatchReward,
  type NeonConsumableItem,
} from './services/neonEconomyClient';
import {
  buildActiveCosmeticLoadout,
  type ActiveCosmeticLoadout,
} from './game/cosmetics';
import { DungeonSetupModal } from './components/dungeon/DungeonSetupModal';
import { DungeonHUD } from './components/dungeon/DungeonHUD';
import {
  AscensionModal,
  DungeonChestModal,
  DungeonEndModal,
  DungeonLevelUpModal,
  DungeonRoomInteractionModal,
} from './components/dungeon/DungeonModals';
import { BossDialogueBanner } from './components/BossDialogueBanner';
import { GodHandCutsceneModal, type BossDialogueLine } from './components/GodHandCutsceneModal';
import { TouchControlsOverlay } from './components/TouchControlsOverlay';
import { OfflineIndicator } from './components/PWAInstallButton';
import { useViewportAndInput } from './hooks/useViewportAndInput';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  isFullscreenActive,
  isFullscreenSupported,
  subscribeFullscreenChange,
  toggleFullscreen,
} from './utils/fullscreen';
import {
  applyUxSettingsToDocument,
  isEffectiveReducedMotion,
  readStoredUxSettings,
  sanitizeCameraZoom,
  sanitizeUxSettings,
  writeStoredUxSettings,
  type UserUxSettings,
} from './game/uxSettings';
import {
  shouldAutoPauseOnVisibilityChange,
  shouldShowVirtualTouchControls,
} from './game/responsiveLayout';

function buildLocalRaceProgress(
  ach: PersistentAchievementsState,
  dSave: DungeonPermanentSave
): RaceProgressSnapshot {
  return sanitizeRaceProgressSnapshot({
    bestWave: ach.metrics.best_wave || 0,
    totalKills: ach.metrics.total_kills || 0,
    bossesSlain: Math.max(ach.metrics.bosses_slain || 0, dSave.bossesDefeated.length),
    bestSurvivalSeconds: ach.metrics.best_survival_seconds || 0,
    fusionsForged: ach.metrics.fusions_forged || 0,
    totalChests: ach.metrics.total_chests || 0,
    deathWavesSurvived: ach.metrics.death_waves_survived || 0,
    achievementsUnlocked: ach.unlockedIds.length,
    dungeonClears: dSave.expeditionsCompleted || 0,
  });
}

function serializeUserPrefsSignature(prefs: UserAccountPreferences): string {
  const clean = sanitizeUserPreferences(prefs);
  return JSON.stringify({
    selectedSubject: clean.selectedSubject,
    selectedClass: clean.selectedClass,
    selectedArenaId: clean.selectedArenaId,
    fontScale: clean.fontScale,
    tutorialCompleted: clean.tutorialCompleted,
    showDamageNumbers: clean.showDamageNumbers,
    screenShakeEnabled: clean.screenShakeEnabled,
    virtualJoystickEnabled: clean.virtualJoystickEnabled,
    audio: clean.audio,
  });
}

function createInitialHudSnapshot(): HudSnapshot {
  return {
    stats: createInitialStats(),
    time: 0,
    kills: 0,
    level: 1,
    mana: 0,
    reqMana: 15,
    wave: 1,
    waveRemaining: 35,
    abyssalShards: 0,
    berserker: {
      owned: false,
      armed: true,
      activeTimer: 0,
      cooldownTimer: 0,
    },
    activeBoss: null,
    deathEvent: null,
    classResource: {
      classId: 'wizard',
      activeSkillName: 'Arcane Nova',
      activeSkillCooldown: 0,
      activeSkillMaxCooldown: 10,
      activeSkillReady: true,
      resourceLabel: 'MAGIAS',
      resourceValue: 1,
      resourceMax: 6,
    },
    isGamepad: false,
    inventoryCount: 0,
    collectionsVersion: 1,
    arenaId: 'basalt_ruins',
    gameSpeed: 1,
    chaos: {
      active: false,
      seed: 1,
      enemyHpMultiplier: 1,
      lastRolledFactor: 1,
      surgeStage: 0,
      nextSurgeWave: 5,
      baseStatsMultiplier: 1,
    },
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const dungeonCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dungeonCtrlRef = useRef<DungeonCanvasController | null>(null);
  const lastCollectionsVersionRef = useRef<number>(0);

  const initialGuestPrefs = useMemo(() => readStoredUserPreferences(null), []);
  const viewportInput = useViewportAndInput();
  const pwa = usePWAInstall();
  const fullscreenSupported = useMemo(() => isFullscreenSupported(), []);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isFullscreenActive());
  const [uxSettings, setUxSettings] = useState<UserUxSettings>(() => {
    const initial = readStoredUxSettings(null);
    applyUxSettingsToDocument(initial);
    return initial;
  });
  const uxSettingsRef = useRef<UserUxSettings>(uxSettings);
  useEffect(() => {
    uxSettingsRef.current = uxSettings;
    applyUxSettingsToDocument(uxSettings);
  }, [uxSettings]);

  useEffect(() => {
    return subscribeFullscreenChange((active) => setIsFullscreen(active));
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    void toggleFullscreen(viewportInput.isMobileViewport);
  }, [viewportInput.isMobileViewport]);

  // High-level App State
  const [activeMode, setActiveMode] = useState<GameMode>('infinite');
  const [selectedArenaId, setSelectedArenaId] = useState<InfiniteArenaId>(
    initialGuestPrefs.selectedArenaId
  );
  const [gameState, setGameState] = useState<GameState>('title');
  const gameStateRef = useRef<GameState>(gameState);
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);
  const [showEncyclopedia, setShowEncyclopedia] = useState<boolean>(false);
  const [encyclopediaTarget, setEncyclopediaTarget] = useState<{
    tab?: CodexTab;
    classId?: ClassId;
  } | null>(null);
  const [showCharacterSelect, setShowCharacterSelect] = useState<boolean>(false);
  const [showAchievements, setShowAchievements] = useState<boolean>(false);
  const [showBlackMarket, setShowBlackMarket] = useState<boolean>(false);
  const [showSpiritContracts, setShowSpiritContracts] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showTutorial, setShowTutorial] = useState<boolean>(false);
  const [showAdminSandbox, setShowAdminSandbox] = useState<boolean>(false);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [showFragmentMarket, setShowFragmentMarket] = useState<boolean>(false);
  const [neonShardBalance, setNeonShardBalance] = useState<number | null>(null);
  const [activeCosmetics, setActiveCosmetics] = useState<ActiveCosmeticLoadout>({});
  const [neonConsumables, setNeonConsumables] = useState<NeonConsumableItem[]>([]);
  const [busyConsumableId, setBusyConsumableId] = useState<string | null>(null);
  const activeCosmeticsRef = useRef<ActiveCosmeticLoadout>({});
  activeCosmeticsRef.current = activeCosmetics;
  const activeMatchIdRef = useRef<string | null>(null);
  const [lastNeonReward, setLastNeonReward] = useState<GameOverNeonRewardInfo | null>(null);
  const [serverStatus, setServerStatus] = useState<ServerStatusDto | null>(null);
  const activeRankingSessionRef = useRef<RankingSessionDto | null>(null);
  const activeRankingSessionPromiseRef = useRef<Promise<RankingSessionDto | null> | null>(null);

  // Solo Dungeon Expedition State
  const [showDungeonSetup, setShowDungeonSetup] = useState<boolean>(false);
  const [dungeonSnapshot, setDungeonSnapshot] = useState<DungeonRunSnapshot | null>(null);
  const [dungeonLocalPlayerId, setDungeonLocalPlayerId] = useState<string>('solo_player');
  const [dungeonSave, setDungeonSave] = useState<DungeonPermanentSave>(() => loadDungeonSave());
  const dungeonResultRecordedRef = useRef<string | null>(null);
  const dungeonUsedAdminBypassRef = useRef<boolean>(false);

  const [showDamageNumbers, setShowDamageNumbers] = useState<boolean>(
    initialGuestPrefs.showDamageNumbers
  );
  const [screenShakeEnabled, setScreenShakeEnabled] = useState<boolean>(
    initialGuestPrefs.screenShakeEnabled
  );
  const [virtualJoystickEnabled, setVirtualJoystickEnabled] = useState<boolean>(
    initialGuestPrefs.virtualJoystickEnabled
  );
  const [fontScale, setFontScale] = useState<FontScalePreset>(initialGuestPrefs.fontScale);
  const [tutorialCompleted, setTutorialCompleted] = useState<boolean>(
    initialGuestPrefs.tutorialCompleted
  );
  const [audioPrefsSnapshot, setAudioPrefsSnapshot] = useState<AudioSettingsState>(() =>
    sound.getSettings()
  );

  const [selectedSubject, setSelectedSubject] = useState<SubjectId>(
    initialGuestPrefs.selectedSubject
  );
  const [selectedClass, setSelectedClass] = useState<ClassId>(initialGuestPrefs.selectedClass);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [isAdminAuthorizedForGod, setIsAdminAuthorizedForGod] = useState<boolean>(false);
  const [playerNameProfile, setPlayerNameProfile] = useState<PlayerDisplayNameProfile | null>(null);
  const [serverProgression, setServerProgression] = useState<ServerProgressionDto | null>(null);
  const [authNotice, setAuthNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const authNoticeTimerRef = useRef<number | null>(null);
  const currentPrefsUidRef = useRef<string | null>(null);
  const prefsCloudSyncTimerRef = useRef<number | null>(null);
  const prefsCloudDirtyRef = useRef<boolean>(false);
  const lastSyncedPrefsSigRef = useRef<string>(serializeUserPrefsSignature(initialGuestPrefs));
  const latestUserPrefsRef = useRef<UserAccountPreferences>(initialGuestPrefs);

  const handleChangeUxSettings = useCallback((next: UserUxSettings) => {
    const clean = sanitizeUxSettings(next);
    uxSettingsRef.current = clean;
    setUxSettings(clean);
    writeStoredUxSettings(clean, currentPrefsUidRef.current);
    applyUxSettingsToDocument(clean);
    if (engineRef.current && gameStateRef.current === 'title') {
      engineRef.current.setGameSpeed(clean.selectedGameSpeed);
    }
  }, []);

  const handleSelectGameSpeed = useCallback(
    (speed: GameSpeed) => {
      if (gameStateRef.current !== 'title') return;
      handleChangeUxSettings({
        ...uxSettingsRef.current,
        selectedGameSpeed: speed,
      });
    },
    [handleChangeUxSettings]
  );

  const [levelUpData, setLevelUpData] = useState<{ level: number; options: UpgradeOption[] } | null>(null);
  const [chestPayload, setChestPayload] = useState<ChestOpenPayload | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [bossDialogue, setBossDialogue] = useState<{
    lines: BossDialogueLine[];
    onComplete?: () => void;
  } | null>(null);
  const [eclipseCutscene, setEclipseCutscene] = useState<{
    onComplete: () => void;
  } | null>(null);

  // Persistent Achievements & Toasts
  const [achievementsState, setAchievementsState] = useState<PersistentAchievementsState>(() =>
    loadAchievementsState()
  );
  const achievementsStateRef = useRef<PersistentAchievementsState>(achievementsState);
  const [achievementToast, setAchievementToast] = useState<AchievementDefinition | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const achievementsCloudDirtyRef = useRef<boolean>(false);

  const isVerifiedAccount = Boolean(authUser && !authUser.isAnonymous && authUser.emailVerified);
  const localRaceProgress = useMemo(
    () => buildLocalRaceProgress(achievementsState, dungeonSave),
    [achievementsState, dungeonSave]
  );
  const effectiveRaceProgress = useMemo(
    () =>
      isVerifiedAccount && serverProgression
        ? mergeRaceProgressMax(serverProgression.metrics, localRaceProgress)
        : localRaceProgress,
    [isVerifiedAccount, serverProgression, localRaceProgress]
  );
  const unlockedAchIds = achievementsState.unlockedIds;
  const publicUnlockedRaces = useMemo(
    () => getUnlockedRaceIds(effectiveRaceProgress, false, unlockedAchIds),
    [effectiveRaceProgress, unlockedAchIds]
  );

  const publicUnlockedClasses = useMemo(
    () => getUnlockedClassIds(effectiveRaceProgress, false, unlockedAchIds),
    [effectiveRaceProgress, unlockedAchIds]
  );

  const unlockedRaces = useMemo(() => {
    if (isAdminAuthorizedForGod) {
      return getUnlockedRaceIds(effectiveRaceProgress, true, unlockedAchIds);
    }
    return publicUnlockedRaces;
  }, [isAdminAuthorizedForGod, effectiveRaceProgress, unlockedAchIds, publicUnlockedRaces]);

  const unlockedClasses = useMemo(() => {
    if (isAdminAuthorizedForGod) {
      return getUnlockedClassIds(effectiveRaceProgress, true, unlockedAchIds);
    }
    return publicUnlockedClasses;
  }, [isAdminAuthorizedForGod, effectiveRaceProgress, unlockedAchIds, publicUnlockedClasses]);

  useEffect(() => {
    if (!unlockedRaces.includes(selectedSubject)) {
      setSelectedSubject('human');
    }
  }, [unlockedRaces, selectedSubject]);

  useEffect(() => {
    if (!unlockedClasses.includes(selectedClass)) {
      setSelectedClass('wizard');
    }
  }, [unlockedClasses, selectedClass]);

  const showNotice = useCallback((text: string, ok: boolean) => {
    setAuthNotice({ text, ok });
    if (authNoticeTimerRef.current) {
      window.clearTimeout(authNoticeTimerRef.current);
    }
    authNoticeTimerRef.current = window.setTimeout(() => {
      setAuthNotice(null);
    }, 4500);
  }, []);

  const handleCycleFontScale = useCallback(() => {
    setFontScale((prev) => {
      const idx = FONT_SCALE_OPTIONS.findIndex((o) => o.id === prev);
      const next = FONT_SCALE_OPTIONS[(idx + 1) % FONT_SCALE_OPTIONS.length];
      return next.id;
    });
  }, []);

  const applyHydratedUserPreferences = useCallback(
    (
      rawPrefs: UserAccountPreferences,
      uid: string | null,
      allowedRaces: SubjectId[],
      allowedClasses: ClassId[]
    ) => {
      const clean = sanitizeUserPreferences(rawPrefs);
      const safeSub: SubjectId = allowedRaces.includes(clean.selectedSubject)
        ? clean.selectedSubject
        : 'human';
      const safeCls: ClassId = allowedClasses.includes(clean.selectedClass)
        ? clean.selectedClass
        : 'wizard';
      const normalized: UserAccountPreferences = {
        ...clean,
        selectedSubject: safeSub,
        selectedClass: safeCls,
      };

      if (prefsCloudSyncTimerRef.current) {
        window.clearTimeout(prefsCloudSyncTimerRef.current);
        prefsCloudSyncTimerRef.current = null;
      }
      prefsCloudDirtyRef.current = false;
      currentPrefsUidRef.current = uid;
      latestUserPrefsRef.current = normalized;
      lastSyncedPrefsSigRef.current = serializeUserPrefsSignature(normalized);
      writeStoredUserPreferences(normalized, uid);

      setFontScale(normalized.fontScale);
      applyFontScaleToDocument(normalized.fontScale);
      setTutorialCompleted(normalized.tutorialCompleted);
      setShowDamageNumbers(normalized.showDamageNumbers);
      setScreenShakeEnabled(normalized.screenShakeEnabled);
      setVirtualJoystickEnabled(normalized.virtualJoystickEnabled);
      setSelectedArenaId(normalized.selectedArenaId);

      const isAutostart =
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('autostart') === '1';
      if (!isAutostart) {
        setSelectedSubject(safeSub);
        setSelectedClass(safeCls);
        if (engineRef.current && engineRef.current.gameState === 'title') {
          engineRef.current.setArena(normalized.selectedArenaId);
          engineRef.current.setPreviewConfig(safeSub, safeCls);
        }
      }

      sound.applyAccountAudioSettings(normalized.audio);
      setAudioPrefsSnapshot(sound.getSettings());

      const scopedUx = readStoredUxSettings(uid);
      uxSettingsRef.current = scopedUx;
      setUxSettings(scopedUx);
      applyUxSettingsToDocument(scopedUx);
    },
    []
  );

  // Sync audio changes into preference state
  useEffect(() => {
    return sound.subscribeSettings((next) => {
      setAudioPrefsSnapshot(next);
    });
  }, []);

  // Apply font scale immediately to <html> CSS var + dataset
  useEffect(() => {
    applyFontScaleToDocument(fontScale);
  }, [fontScale]);

  // Persist user preferences per UID locally and debounce sync to verified Google account
  useEffect(() => {
    const candidate = sanitizeUserPreferences({
      selectedSubject,
      selectedClass,
      selectedArenaId,
      fontScale,
      tutorialCompleted,
      showDamageNumbers,
      screenShakeEnabled,
      virtualJoystickEnabled,
      audio: audioPrefsSnapshot,
      updatedAtMs: latestUserPrefsRef.current.updatedAtMs,
    });
    const nextSig = serializeUserPrefsSignature(candidate);
    if (nextSig === lastSyncedPrefsSigRef.current) return;

    lastSyncedPrefsSigRef.current = nextSig;
    const nextPrefs: UserAccountPreferences = {
      ...candidate,
      updatedAtMs: Date.now(),
    };
    latestUserPrefsRef.current = nextPrefs;
    writeStoredUserPreferences(nextPrefs, currentPrefsUidRef.current);

    const currentUser = auth.currentUser;
    if (currentUser && !currentUser.isAnonymous && currentUser.emailVerified) {
      prefsCloudDirtyRef.current = true;
      if (prefsCloudSyncTimerRef.current) {
        window.clearTimeout(prefsCloudSyncTimerRef.current);
      }
      prefsCloudSyncTimerRef.current = window.setTimeout(() => {
        prefsCloudDirtyRef.current = false;
        void syncMyUserPreferences(currentUser, nextPrefs);
      }, 650);
    }
  }, [
    selectedSubject,
    selectedClass,
    selectedArenaId,
    fontScale,
    tutorialCompleted,
    showDamageNumbers,
    screenShakeEnabled,
    virtualJoystickEnabled,
    audioPrefsSnapshot,
  ]);

  // Throttled HUD Snapshot & Run State
  const [hudSnapshot, setHudSnapshot] = useState<HudSnapshot>(createInitialHudSnapshot);
  const [activeSpells, setActiveSpells] = useState<ActiveSpell[]>([]);
  const [activePassives, setActivePassives] = useState<ActivePassiveMagic[]>([]);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [contractedSpiritIds, setContractedSpiritIds] = useState<string[]>([]);

  const syncEngineCollections = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    setActiveSpells([...eng.activeSpells]);
    setActivePassives([...eng.activePassives]);
    setArtifacts([...eng.artifacts]);
    setInventory([...eng.inventory]);
    setContractedSpiritIds([...eng.contractedSpiritIds]);
  }, []);

  const handleAchievementUpdates = useCallback(
    (
      updates: Partial<
        Record<import('./game/achievements').AchievementMetric, { add?: number; max?: number }>
      >
    ) => {
      const res = trackAchievementProgress(achievementsStateRef.current, updates);
      achievementsStateRef.current = res.state;
      saveAchievementsState(res.state);
      setAchievementsState(res.state);
      achievementsCloudDirtyRef.current = true;
      if (res.newlyUnlocked.length > 0) {
        sound.playAchievementUnlock();
        setAchievementToast(res.newlyUnlocked[0]);
        if (toastTimerRef.current) {
          window.clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = window.setTimeout(() => {
          setAchievementToast(null);
        }, 4200);
        const currentUser = auth.currentUser;
        if (
          currentUser &&
          !currentUser.isAnonymous &&
          currentUser.emailVerified &&
          !engineRef.current?.isSandboxTainted
        ) {
          achievementsCloudDirtyRef.current = false;
          void syncMyAchievements(currentUser, res.state).then((synced) => {
            achievementsStateRef.current = synced;
            saveAchievementsState(synced);
            setAchievementsState(synced);
          });
        }
      }
    },
    []
  );

  const submitInfiniteRunSummary = useCallback(
    async (summary: RunSummary) => {
      const capturedMatchId = activeMatchIdRef.current;
      activeMatchIdRef.current = null;

      if (summary.sandboxTainted || engineRef.current?.isSandboxTainted) {
        activeRankingSessionRef.current = null;
        activeRankingSessionPromiseRef.current = null;
        setLastNeonReward({
          status: 'note',
          message: 'Partida em Modo Sandbox QA / Deus dos Guardiões não concede Fragmentos Permanentes.',
        });
        showNotice(
          'Partida em Modo Sandbox QA / Deus dos Guardiões não entra no Ranking Global nem concede Fragmentos.',
          false
        );
        return;
      }
      const currentUser = auth.currentUser;
      if (!currentUser || currentUser.isAnonymous || !currentUser.emailVerified) {
        setLastNeonReward({
          status: 'note',
          message: 'Entre com uma conta Google verificada para acumular Fragmentos Permanentes.',
        });
        return;
      }

      const fallbackMatchId =
        capturedMatchId ||
        activeRankingSessionRef.current?.runId ||
        `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

      // Start Neon permanent shard reward & map/weekly/season ranking in parallel
      // so fast restarts or slow Firestore calls cannot drop or collide matchId.
      const neonRewardPromise = submitNeonMatchReward(currentUser, {
        matchId: fallbackMatchId,
        arenaId: selectedArenaId,
        subjectId: summary.subject,
        classId: summary.characterClass,
        waveReached: Math.max(1, summary.waveReached),
        kills: Math.max(0, summary.enemiesSlain),
        bossesDefeated: Math.max(0, summary.bossesSlain),
        durationSeconds: Math.max(0, Math.round(summary.survivedTime)),
        damageDealt: Math.max(0, Math.round(summary.totalDamage)),
        victory: false,
        displayName: playerNameProfile?.displayName || currentUser.displayName || 'Viajante',
      }).then((neonRes) => {
        if (neonRes.ok) {
          setNeonShardBalance(neonRes.data.balance);
          const bonusTag =
            neonRes.data.shardBonusPct && neonRes.data.shardBonusPct > 0
              ? ` (+${neonRes.data.shardBonusPct}% Tônico)`
              : '';
          const msg = `+${neonRes.data.shardsAwarded.toLocaleString('pt-BR')} Fragmentos Permanentes${bonusTag} · Saldo: ${neonRes.data.balance.toLocaleString('pt-BR')}`;
          setLastNeonReward({
            status: 'awarded',
            shardsAwarded: neonRes.data.shardsAwarded,
            balance: neonRes.data.balance,
            message: msg,
          });
          if (!neonRes.data.duplicate && neonRes.data.shardsAwarded > 0) {
            showNotice(
              `+${neonRes.data.shardsAwarded.toLocaleString('pt-BR')} Fragmentos Permanentes${bonusTag}!`,
              true
            );
          }
        } else {
          setLastNeonReward({
            status: 'note',
            message: `Fragmentos não registrados: ${neonRes.error}`,
          });
          showNotice(`Fragmentos não registrados: ${neonRes.error}`, false);
        }
      });

      const latestAch = achievementsStateRef.current;
      achievementsCloudDirtyRef.current = false;
      let syncedAchSnapshot = latestAch;
      await Promise.all([
        syncUserProgress(currentUser, {
          bestWave: Math.max(latestAch.metrics.best_wave || 0, summary.waveReached),
          totalKills: Math.max(latestAch.metrics.total_kills || 0, summary.enemiesSlain),
          achievementsUnlocked: latestAch.unlockedIds.length,
        }).catch(() => undefined),
        syncMyAchievements(currentUser, latestAch)
          .then((syncedAch) => {
            syncedAchSnapshot = syncedAch;
            achievementsStateRef.current = syncedAch;
            saveAchievementsState(syncedAch);
            setAchievementsState(syncedAch);
          })
          .catch(() => undefined),
      ]);

      let session =
        activeRankingSessionRef.current ||
        (await activeRankingSessionPromiseRef.current?.catch(() => null)) ||
        null;
      activeRankingSessionRef.current = null;
      activeRankingSessionPromiseRef.current = null;

      let progressionSynced = false;
      if (!session) {
        session = await createRankingSession(currentUser);
      }
      if (session) {
        const res = await submitRankingRun(currentUser, {
          runId: session.runId,
          sessionToken: session.signature,
          issuedAt: session.issuedAt,
          monstersSlain: summary.enemiesSlain,
          totalDamageDealt: Math.round(summary.totalDamage),
          bestWave: Math.max(1, summary.waveReached),
          durationSeconds: Math.max(1, Math.round(summary.survivedTime)),
          mode: 'infinite',
          matchDetails: {
            characterClass: summary.characterClass,
            subject: summary.subject,
            bossesSlain: summary.bossesSlain,
            highestHit: Math.round(summary.highestSingleHit || 0),
            levelReached: summary.levelReached,
            chestsOpened: summary.chestsOpened,
            deathWavesSurvived: summary.deathWavesSurvived,
            achievementsUnlocked: syncedAchSnapshot.unlockedIds.length,
            gameSpeed: summary.gameSpeed,
            activeSpells: summary.activeSpells.map((s) => ({
              id: s.id,
              level: s.level,
              infusions: s.infusions,
              totalDamageDealt: Math.round(s.totalDamageDealt || 0),
            })),
            fusedSpells: summary.fusedSpells,
            items: summary.inventory.map((it) => ({
              id: it.id,
              namePt: it.namePt,
              level: it.level,
              rarity: it.rarity,
              kind: it.kind,
            })),
            activePassives: (summary.activePassives || []).map((p) => ({
              id: p.id,
              level: p.level,
            })),
            activeSkill: summary.activeSkill,
          },
        });
        if (res.progression) {
          setServerProgression(res.progression);
          progressionSynced = true;
        }
        if (res.ok) {
          showNotice('Partida registrada no Ranking Global!', true);
        } else if (res.offlineQueued) {
          showNotice(
            res.reason || 'Offline: partida salva localmente e será enviada ao Ranking.',
            false
          );
        } else if (res.reason) {
          showNotice(res.reason, false);
        }
      }

      if (!progressionSynced) {
        const prog = await syncMyRaceProgression(
          currentUser,
          buildLocalRaceProgress(syncedAchSnapshot, loadDungeonSave())
        );
        if (prog) setServerProgression(prog);
      }

      await neonRewardPromise;
    },
    [playerNameProfile, selectedArenaId, showNotice]
  );

  const handleConsumeNeonItem = useCallback(
    async (itemId: string): Promise<{ ok: boolean; message: string }> => {
      const currentUser = auth.currentUser;
      const eng = engineRef.current;
      if (!currentUser || currentUser.isAnonymous || !currentUser.emailVerified) {
        return { ok: false, message: 'Entre com Google para usar consumíveis.' };
      }
      if (!eng || (eng.gameState !== 'playing' && eng.gameState !== 'paused')) {
        return { ok: false, message: 'Inicie uma partida antes de usar um consumível.' };
      }
      if (eng.activeConsumablesUsed.includes(itemId)) {
        return { ok: false, message: 'Este consumível já está ativo nesta partida.' };
      }
      if (busyConsumableId) {
        return { ok: false, message: 'Aguarde o uso anterior concluir.' };
      }

      setBusyConsumableId(itemId);
      const matchId = activeMatchIdRef.current || eng.currentMatchId;
      const res = await consumeNeonItem(currentUser, itemId, matchId);
      setBusyConsumableId(null);

      if (!res.ok) {
        showNotice(res.error, false);
        return { ok: false, message: res.error };
      }

      const applied = eng.applyConsumableEffect(itemId);
      setNeonConsumables((prev) =>
        prev
          .map((c) => (c.itemId === itemId ? { ...c, quantity: res.data.remainingQuantity } : c))
          .filter((c) => c.quantity > 0)
      );
      const msg = applied.ok
        ? `${res.data.namePt} ativado! (${applied.label})`
        : `${res.data.namePt} consumido.`;
      showNotice(msg, true);
      return { ok: true, message: msg };
    },
    [busyConsumableId, showNotice]
  );

  // Start new run
  const handleStartGame = useCallback(
    (subId?: SubjectId, clsId?: ClassId) => {
      if (!engineRef.current) return;
      const requestedSub = subId || selectedSubject;
      const chosenSub: SubjectId = unlockedRaces.includes(requestedSub) ? requestedSub : 'human';
      const requestedCls = clsId || selectedClass;
      const chosenCls: ClassId = unlockedClasses.includes(requestedCls) ? requestedCls : 'wizard';
      const usedAdminBypass = isAdminOnlyClass(chosenCls);
      const bonusShards = getAchievementBonusShards(achievementsState);

      setLevelUpData(null);
      setChestPayload(null);
      setRunSummary(null);
      setLastNeonReward(null);
      setBossDialogue(null);
      setEclipseCutscene(null);
      setShowEncyclopedia(false);
      setShowCharacterSelect(false);
      setShowAchievements(false);
      setShowBlackMarket(false);
      setShowSpiritContracts(false);
      setShowAdminSandbox(false);

      setActiveMode('infinite');
      const runMatchId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `run-${crypto.randomUUID()}`
          : `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      activeMatchIdRef.current = runMatchId;
      engineRef.current.currentMatchId = runMatchId;
      engineRef.current.setActiveCosmetics(activeCosmeticsRef.current);
      engineRef.current.isAdminAuthorizedForGod = isAdminAuthorizedForGod;
      engineRef.current.setArena(selectedArenaId);
      const chosenSpeed = uxSettingsRef.current.selectedGameSpeed;
      engineRef.current.setGameSpeed(chosenSpeed);
      engineRef.current.startNewGame(chosenSub, chosenCls, bonusShards, {
        usedAdminBypass,
        gameSpeed: chosenSpeed,
      });
      setGameState('playing');
      syncEngineCollections();

      activeRankingSessionRef.current = null;
      const currentUser = auth.currentUser;
      const sessionPromise = authorizeMatchStart(currentUser, {
        subjectId: chosenSub,
        classId: chosenCls,
        mode: 'infinite',
      }).then(async (authRes) => {
        if (!authRes.ok && engineRef.current) {
          setIsAdminAuthorizedForGod(false);
          engineRef.current.revokeAdminAccess(publicUnlockedRaces, publicUnlockedClasses);
          setSelectedSubject((prev) => (publicUnlockedRaces.includes(prev) ? prev : 'human'));
          setSelectedClass((prev) => (publicUnlockedClasses.includes(prev) ? prev : 'wizard'));
          showNotice(authRes.reason || 'Acesso administrativo revogado ou seleção não autorizada.', false);
          return null;
        }
        if (
          !usedAdminBypass &&
          currentUser &&
          !currentUser.isAnonymous &&
          currentUser.emailVerified
        ) {
          const session = await createRankingSession(currentUser);
          activeRankingSessionRef.current = session;
          return session;
        }
        return null;
      });
      activeRankingSessionPromiseRef.current = sessionPromise;
    },
    [
      selectedSubject,
      selectedClass,
      selectedArenaId,
      unlockedRaces,
      unlockedClasses,
      publicUnlockedRaces,
      publicUnlockedClasses,
      achievementsState,
      isAdminAuthorizedForGod,
      showNotice,
      syncEngineCollections,
    ]
  );

  // Ensure Dungeon canvas controller tracks window size when active (Solo Expedition only)
  const ensureDungeonController = useCallback(() => {
    const cvs = dungeonCanvasRef.current;
    if (!cvs) return null;
    if (!dungeonCtrlRef.current) {
      const ctrl = new DungeonCanvasController(cvs, (snap, localId) => {
        setDungeonSnapshot(snap);
        setDungeonLocalPlayerId(localId);
        if (snap.status !== 'playing') {
          document.body.dataset.state = 'gameover';
          if (dungeonResultRecordedRef.current !== snap.runId) {
            dungeonResultRecordedRef.current = snap.runId;
            let nextDungeonSave: DungeonPermanentSave | null = null;
            const localP = snap.players.find((p) => p.id === localId) || snap.players[0];
            const bossesDefeatedCount = Object.values(snap.map.rooms).filter(
              (r) => (r.type === 'boss' || r.type === 'miniboss') && r.cleared
            ).length;

            if (!dungeonUsedAdminBypassRef.current) {
              nextDungeonSave = recordDungeonRunResult(loadDungeonSave(), snap, localId);
              setDungeonSave(nextDungeonSave);
              if (localP) {
                handleAchievementUpdates({
                  total_kills: { add: Math.max(0, localP.kills) },
                  ...(bossesDefeatedCount > 0 ? { bosses_slain: { add: bossesDefeatedCount } } : {}),
                });
              }
            }

            const currentUser = auth.currentUser;
            if (
              !dungeonUsedAdminBypassRef.current &&
              currentUser &&
              !currentUser.isAnonymous &&
              currentUser.emailVerified
            ) {
              void (async () => {
                const [syncedDungeonSave, syncedAch] = await Promise.all([
                  nextDungeonSave
                    ? syncMyDungeonSave(currentUser, nextDungeonSave)
                        .then((synced) => {
                          saveDungeonProgress(synced);
                          setDungeonSave(synced);
                          return synced;
                        })
                        .catch(() => nextDungeonSave)
                    : Promise.resolve(null),
                  syncMyAchievements(currentUser, achievementsStateRef.current)
                    .then((synced) => {
                      achievementsStateRef.current = synced;
                      saveAchievementsState(synced);
                      setAchievementsState(synced);
                      return synced;
                    })
                    .catch(() => achievementsStateRef.current),
                ]);

                let session =
                  activeRankingSessionRef.current ||
                  (await activeRankingSessionPromiseRef.current?.catch(() => null)) ||
                  null;
                activeRankingSessionRef.current = null;
                activeRankingSessionPromiseRef.current = null;
                if (!session) {
                  session = await createRankingSession(currentUser);
                }

                let progressionSynced = false;
                if (session && localP) {
                  const depth = (snap.map.rooms[snap.currentRoomId]?.depth || 0) + 1;
                  const gearItems = Object.values(localP.gear || {})
                    .filter((g): g is NonNullable<typeof g> => Boolean(g))
                    .map((g) => ({
                      id: g.id,
                      namePt: g.namePt,
                      level: 1,
                      rarity: g.rarity,
                      kind: g.slot,
                    }));
                  const dungeonItems = [
                    ...(localP.weapon
                      ? [
                          {
                            id: localP.weapon.id,
                            namePt: localP.weapon.namePt,
                            level: localP.weapon.level || 1,
                            rarity: localP.weapon.rarity,
                            kind: 'weapon',
                          },
                        ]
                      : []),
                    ...gearItems,
                    ...localP.relics.map((r) => ({
                      id: r.id,
                      namePt: r.namePt,
                      level: 1,
                      rarity: r.rarity,
                      kind: 'relic',
                    })),
                  ];
                  const archDef = DUNGEON_ARCHETYPES[localP.archetypeId];

                  const res = await submitRankingRun(currentUser, {
                    runId: session.runId,
                    sessionToken: session.signature,
                    issuedAt: session.issuedAt,
                    monstersSlain: localP.kills,
                    totalDamageDealt: Math.round(localP.damageDealt),
                    bestWave: Math.max(1, depth),
                    durationSeconds: Math.max(1, Math.round(snap.elapsedTime)),
                    mode: 'dungeon',
                    dungeonVictory: snap.status === 'victory',
                    matchDetails: {
                      characterClass: localP.archetypeId,
                      subject: localP.subjectId,
                      bossesSlain: bossesDefeatedCount,
                      highestHit: 0,
                      levelReached: localP.level,
                      chestsOpened: 0,
                      deathWavesSurvived: 0,
                      achievementsUnlocked: syncedAch.unlockedIds.length,
                      gameSpeed: snap.sessionMode === 'coop' ? 1 : snap.gameSpeed,
                      activeSpells: [],
                      fusedSpells: [],
                      items: dungeonItems,
                      activePassives: [],
                      activeSkill: archDef?.activeSkill
                        ? {
                            id: archDef.activeSkill.id,
                            namePt: archDef.activeSkill.namePt,
                            cooldown: archDef.activeSkill.cooldown,
                          }
                        : undefined,
                    },
                  });
                  if (res.progression) {
                    setServerProgression(res.progression);
                    progressionSynced = true;
                    if (res.progression.newlyUnlocked && res.progression.newlyUnlocked.length > 0) {
                      const first = SUBJECTS[res.progression.newlyUnlocked[0]];
                      showNotice(
                        `Raça Superior Desbloqueada: ${first?.namePt || res.progression.newlyUnlocked[0]}!`,
                        true
                      );
                    } else if (
                      res.progression.newlyUnlockedClasses &&
                      res.progression.newlyUnlockedClasses.length > 0
                    ) {
                      const firstCls = CLASSES[res.progression.newlyUnlockedClasses[0]];
                      showNotice(
                        `Nova Classe Desbloqueada: ${firstCls?.namePt || res.progression.newlyUnlockedClasses[0]}!`,
                        true
                      );
                    } else if (res.ok) {
                      showNotice('Expedição registrada no Ranking Global!', true);
                    }
                  } else if (res.offlineQueued) {
                    showNotice(
                      res.reason || 'Offline: expedição salva localmente para envio ao Ranking.',
                      false
                    );
                  } else if (!res.ok && res.reason) {
                    showNotice(res.reason, false);
                  } else if (res.ok) {
                    showNotice('Expedição registrada no Ranking Global!', true);
                  }
                }

                if (!progressionSynced) {
                  const prog = await syncMyRaceProgression(
                    currentUser,
                    buildLocalRaceProgress(syncedAch, syncedDungeonSave || loadDungeonSave())
                  );
                  if (prog) setServerProgression(prog);
                }
              })();
            }
          }
        }
      });
      ctrl.onTogglePause = () => {
        setShowSettings((prev) => !prev);
      };
      ctrl.setGraphicsQuality(uxSettingsRef.current.graphicsQuality);
      ctrl.setCameraZoom(uxSettingsRef.current.cameraZoom);
      ctrl.setGamepadTuning(
        uxSettingsRef.current.gamepadSettings.deadzone,
        uxSettingsRef.current.gamepadSettings.stickSensitivity
      );
      dungeonCtrlRef.current = ctrl;
    }
    return dungeonCtrlRef.current;
  }, [handleAchievementUpdates, showNotice]);

  const handleStartSoloDungeon = useCallback(
    (config: {
      playerName: string;
      subjectId: SubjectId;
      archetypeId: DungeonArchetypeId;
      regionId: DungeonRegionId;
      difficulty: DungeonDifficultyId;
      gameSpeed?: GameSpeed;
    }) => {
      const safeSubject: SubjectId = unlockedRaces.includes(config.subjectId)
        ? config.subjectId
        : 'human';
      const safeArchetype: DungeonArchetypeId = unlockedClasses.includes(
        config.archetypeId as ClassId
      )
        ? config.archetypeId
        : 'wizard';
      const usedAdminBypass = isAdminOnlyClass(safeArchetype as ClassId);
      dungeonUsedAdminBypassRef.current = usedAdminBypass;
      setShowDungeonSetup(false);
      setActiveMode('dungeon');
      setGameState('playing');
      document.body.dataset.state = 'playing';
      dungeonResultRecordedRef.current = null;
      activeRankingSessionRef.current = null;
      const currentUser = auth.currentUser;
      const ctrl = ensureDungeonController();
      ctrl?.startSolo({
        ...config,
        subjectId: safeSubject,
        archetypeId: safeArchetype,
        gameSpeed: config.gameSpeed ?? uxSettingsRef.current.selectedGameSpeed,
      });
      const sessionPromise = authorizeMatchStart(currentUser, {
        subjectId: safeSubject,
        classId: safeArchetype as ClassId,
        mode: 'dungeon',
      }).then(async (authRes) => {
        if (!authRes.ok) {
          setIsAdminAuthorizedForGod(false);
          setSelectedSubject((prev) => (publicUnlockedRaces.includes(prev) ? prev : 'human'));
          setSelectedClass((prev) => (publicUnlockedClasses.includes(prev) ? prev : 'wizard'));
          showNotice(authRes.reason || 'Acesso administrativo revogado ou seleção não autorizada.', false);
          return null;
        }
        if (
          !usedAdminBypass &&
          currentUser &&
          !currentUser.isAnonymous &&
          currentUser.emailVerified
        ) {
          const session = await createRankingSession(currentUser);
          activeRankingSessionRef.current = session;
          return session;
        }
        return null;
      });
      activeRankingSessionPromiseRef.current = sessionPromise;
    },
    [
      ensureDungeonController,
      unlockedRaces,
      unlockedClasses,
      publicUnlockedRaces,
      publicUnlockedClasses,
      showNotice,
    ]
  );

  const handleExitDungeon = useCallback(() => {
    dungeonCtrlRef.current?.destroy();
    dungeonCtrlRef.current = null;
    setDungeonSnapshot(null);
    setActiveMode('infinite');
    setGameState('title');
    document.body.dataset.state = 'title';
    if (engineRef.current) {
      engineRef.current.gameState = 'title';
    }
    sound.startMusic();
  }, []);

  const applyScopedStorageForUser = useCallback((uid: string | null | undefined) => {
    setAchievementsStorageScope(uid);
    setDungeonSaveStorageScope(uid);
    const scopedAch = loadAchievementsState();
    achievementsStateRef.current = scopedAch;
    setAchievementsState(scopedAch);
    setDungeonSave(loadDungeonSave());
  }, []);

  // Firebase Auth, Server-side Admin Verification & Account Race Progression
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setAuthUser(user);
      const verifiedUid = user && !user.isAnonymous && user.emailVerified ? user.uid : null;
      applyScopedStorageForUser(verifiedUid);

      if (!user) {
        setIsAdminAuthorizedForGod(false);
        setShowAdminSandbox(false);
        setPlayerNameProfile(null);
        setServerProgression(null);
        const guestRaces = getUnlockedRaceIds(buildLocalRaceProgress(loadAchievementsState(), loadDungeonSave()), false);
        const guestClasses = getUnlockedClassIds(buildLocalRaceProgress(loadAchievementsState(), loadDungeonSave()), false);
        engineRef.current?.revokeAdminAccess(guestRaces, guestClasses);
        applyHydratedUserPreferences(readStoredUserPreferences(null), null, guestRaces, guestClasses);
        return;
      }

      const [syncResult, nameProfile] = await Promise.all([
        hydrateAndSyncAllAccountData(user, achievementsStateRef.current, loadDungeonSave()),
        fetchMyPlayerName(user).catch(() => null),
      ]);
      if (!active) return;

      setPlayerNameProfile(nameProfile);
      achievementsStateRef.current = syncResult.achievements;
      saveAchievementsState(syncResult.achievements);
      saveDungeonProgress(syncResult.dungeonSave);
      setAchievementsState(syncResult.achievements);
      setDungeonSave(syncResult.dungeonSave);
      achievementsCloudDirtyRef.current = false;

      const { adminStatus: status, progression } = syncResult;
      setIsAdminAuthorizedForGod(status.authorized);
      if (progression) {
        setServerProgression(progression);
      } else {
        setServerProgression(null);
      }
      const achIds = syncResult.achievements.unlockedIds;
      const allowedRaces = status.authorized
        ? getUnlockedRaceIds(
            progression?.metrics ||
              buildLocalRaceProgress(syncResult.achievements, syncResult.dungeonSave),
            true,
            achIds
          )
        : progression
        ? getUnlockedRaceIds(progression.metrics, false, achIds)
        : getUnlockedRaceIds(
            buildLocalRaceProgress(syncResult.achievements, syncResult.dungeonSave),
            false,
            achIds
          );
      const allowedClasses = status.authorized
        ? getUnlockedClassIds(
            progression?.metrics ||
              buildLocalRaceProgress(syncResult.achievements, syncResult.dungeonSave),
            true,
            achIds
          )
        : progression
        ? getUnlockedClassIds(progression.metrics, false, achIds)
        : getUnlockedClassIds(
            buildLocalRaceProgress(syncResult.achievements, syncResult.dungeonSave),
            false,
            achIds
          );

      if (!status.authorized) {
        setShowAdminSandbox(false);
        engineRef.current?.revokeAdminAccess(allowedRaces, allowedClasses);
      } else if (engineRef.current) {
        engineRef.current.isAdminAuthorizedForGod = true;
      }

      applyHydratedUserPreferences(
        syncResult.preferences || readStoredUserPreferences(verifiedUid),
        verifiedUid,
        allowedRaces,
        allowedClasses
      );
    });

    const flushPendingAccountState = () => {
      const currentUser = auth.currentUser;
      if (!currentUser || currentUser.isAnonymous || !currentUser.emailVerified) return;
      if (achievementsCloudDirtyRef.current && !engineRef.current?.isSandboxTainted) {
        achievementsCloudDirtyRef.current = false;
        void syncMyAchievements(currentUser, achievementsStateRef.current);
      }
      if (prefsCloudDirtyRef.current) {
        prefsCloudDirtyRef.current = false;
        void syncMyUserPreferences(currentUser, latestUserPrefsRef.current);
      }
    };
    const flushAchievementsOnHide = () => {
      if (document.visibilityState !== 'hidden') return;
      flushPendingAccountState();
    };
    const handleOnlineFlush = () => {
      const currentUser = auth.currentUser;
      if (!currentUser || currentUser.isAnonymous || !currentUser.emailVerified) return;
      const ach = achievementsStateRef.current;
      const dSave = loadDungeonSave();
      void registerVerifiedUserAccount(currentUser, ach, buildLocalRaceProgress(ach, dSave));
      if (!engineRef.current?.isSandboxTainted) {
        achievementsCloudDirtyRef.current = false;
        void syncMyAchievements(currentUser, ach).then((synced) => {
          achievementsStateRef.current = synced;
          saveAchievementsState(synced);
          setAchievementsState(synced);
        });
      }
      prefsCloudDirtyRef.current = false;
      void syncMyUserPreferences(currentUser, latestUserPrefsRef.current);
      void flushPendingRankingRuns(currentUser).then((res) => {
        if (res.flushed > 0) {
          showNotice(`${res.flushed} partida(s) pendente(s) sincronizada(s) no Ranking Global!`, true);
        }
      });
    };
    document.addEventListener('visibilitychange', flushAchievementsOnHide);
    window.addEventListener('pagehide', flushPendingAccountState);
    window.addEventListener('online', handleOnlineFlush);

    return () => {
      active = false;
      unsubscribe();
      document.removeEventListener('visibilitychange', flushAchievementsOnHide);
      window.removeEventListener('pagehide', flushPendingAccountState);
      window.removeEventListener('online', handleOnlineFlush);
      if (authNoticeTimerRef.current) {
        window.clearTimeout(authNoticeTimerRef.current);
      }
      if (prefsCloudSyncTimerRef.current) {
        window.clearTimeout(prefsCloudSyncTimerRef.current);
      }
    };
  }, [applyHydratedUserPreferences, applyScopedStorageForUser, showNotice]);

  // Continuous runtime revocation check: if admin authorization is revoked externally, expire privileges immediately
  useEffect(() => {
    if (!authUser || !isAdminAuthorizedForGod) return;
    let active = true;
    const verifyLiveAdmin = async () => {
      const status = await checkServerAdminStatus(authUser, false);
      if (!active) return;
      if (!status.authorized) {
        setIsAdminAuthorizedForGod(false);
        setShowAdminSandbox(false);
        const allowedRaces = publicUnlockedRaces;
        const allowedClasses = publicUnlockedClasses;
        engineRef.current?.revokeAdminAccess(allowedRaces, allowedClasses);
        setSelectedSubject((prev) => (allowedRaces.includes(prev) ? prev : 'human'));
        setSelectedClass((prev) => (allowedClasses.includes(prev) ? prev : 'wizard'));
        showNotice('Autorização administrativa revogada. Privilégios removidos imediatamente.', false);
      }
    };
    const onFocus = () => {
      void verifyLiveAdmin();
    };
    const timer = window.setInterval(() => {
      void verifyLiveAdmin();
    }, 60_000);
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [authUser, isAdminAuthorizedForGod, publicUnlockedRaces, publicUnlockedClasses, showNotice]);

  const handleSignIn = useCallback(async () => {
    setAuthLoading(true);
    try {
      const user = await signInWithGoogleAccount();
      setAuthUser(user);
      const verifiedUid = !user.isAnonymous && user.emailVerified ? user.uid : null;
      applyScopedStorageForUser(verifiedUid);
      const [syncResult, nameProfile] = await Promise.all([
        hydrateAndSyncAllAccountData(user, achievementsStateRef.current, loadDungeonSave()),
        fetchMyPlayerName(user).catch(() => null),
      ]);
      setPlayerNameProfile(nameProfile);
      achievementsStateRef.current = syncResult.achievements;
      saveAchievementsState(syncResult.achievements);
      saveDungeonProgress(syncResult.dungeonSave);
      setAchievementsState(syncResult.achievements);
      setDungeonSave(syncResult.dungeonSave);
      achievementsCloudDirtyRef.current = false;

      const { adminStatus: status, progression } = syncResult;
      setIsAdminAuthorizedForGod(status.authorized);
      setServerProgression(progression);
      if (engineRef.current) {
        engineRef.current.isAdminAuthorizedForGod = status.authorized;
      }
      const achIds = syncResult.achievements.unlockedIds;
      const allowedRaces = status.authorized
        ? getUnlockedRaceIds(
            progression?.metrics ||
              buildLocalRaceProgress(syncResult.achievements, syncResult.dungeonSave),
            true,
            achIds
          )
        : progression
        ? getUnlockedRaceIds(progression.metrics, false, achIds)
        : getUnlockedRaceIds(
            buildLocalRaceProgress(syncResult.achievements, syncResult.dungeonSave),
            false,
            achIds
          );
      const allowedClasses = status.authorized
        ? getUnlockedClassIds(
            progression?.metrics ||
              buildLocalRaceProgress(syncResult.achievements, syncResult.dungeonSave),
            true,
            achIds
          )
        : progression
        ? getUnlockedClassIds(progression.metrics, false, achIds)
        : getUnlockedClassIds(
            buildLocalRaceProgress(syncResult.achievements, syncResult.dungeonSave),
            false,
            achIds
          );
      if (!status.authorized) {
        setShowAdminSandbox(false);
        engineRef.current?.revokeAdminAccess(allowedRaces, allowedClasses);
      }
      applyHydratedUserPreferences(
        syncResult.preferences || readStoredUserPreferences(verifiedUid),
        verifiedUid,
        allowedRaces,
        allowedClasses
      );
      if (status.authorized) {
        showNotice(`Conta administrativa verificada: ${status.email || user.email}`, true);
      } else if (user.emailVerified && !user.isAnonymous) {
        const achCount = syncResult.achievements.unlockedIds.length;
        const shards = getAchievementBonusShards(syncResult.achievements);
        const clsCount = progression?.unlockedClasses?.length || 1;
        showNotice(
          `Conta Google sincronizada! ${clsCount} classes · ${achCount} conquistas · +${shards} fragmentos iniciais.`,
          true
        );
      } else {
        showNotice(
          status.reason || 'Conta conectada. Verifique seu e-mail para sincronizar na nuvem.',
          false
        );
      }
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-blocked') {
        showNotice('O navegador bloqueou a janela do Google. Permita pop-ups e tente novamente.', false);
      } else if (code === 'auth/unauthorized-domain') {
        showNotice('Domínio ainda não autorizado no Firebase Authentication.', false);
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        showNotice('Não foi possível autenticar com o Google neste momento.', false);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [applyHydratedUserPreferences, applyScopedStorageForUser, showNotice]);

  const handleSignOut = useCallback(async () => {
    setAuthLoading(true);
    try {
      await signOutAccount();
      setAuthUser(null);
      setIsAdminAuthorizedForGod(false);
      setShowAdminSandbox(false);
      setPlayerNameProfile(null);
      setServerProgression(null);
      applyScopedStorageForUser(null);
      const guestProgress = buildLocalRaceProgress(loadAchievementsState(), loadDungeonSave());
      const guestRaces = getUnlockedRaceIds(guestProgress, false);
      const guestClasses = getUnlockedClassIds(guestProgress, false);
      engineRef.current?.revokeAdminAccess(guestRaces, guestClasses);
      applyHydratedUserPreferences(readStoredUserPreferences(null), null, guestRaces, guestClasses);
      showNotice('Sessão encerrada.', true);
    } catch {
      showNotice('Erro ao encerrar sessão.', false);
    } finally {
      setAuthLoading(false);
    }
  }, [applyHydratedUserPreferences, applyScopedStorageForUser, showNotice]);

  // Pause / Resume
  const handlePause = useCallback(() => {
    if (!engineRef.current || gameState !== 'playing') return;
    sound.playPause(true);
    engineRef.current.pauseGame();
    syncEngineCollections();
    setGameState('paused');
  }, [gameState, syncEngineCollections]);

  const handleResume = useCallback(() => {
    if (!engineRef.current || gameState !== 'paused') return;
    setShowBlackMarket(false);
    setShowSpiritContracts(false);
    setShowEncyclopedia(false);
    sound.playPause(false);
    engineRef.current.resumeGame();
    setGameState('playing');
  }, [gameState]);

  const handleAbandon = useCallback(() => {
    if (!engineRef.current) return;
    sound.stopNatureOnly();
    const wasGameOver = engineRef.current.gameState === 'gameover';
    const activeSummary = wasGameOver ? null : engineRef.current.extractActiveRunSummary();
    setShowBlackMarket(false);
    setShowSpiritContracts(false);
    setShowEncyclopedia(false);
    setShowSettings(false);
    setShowAdminSandbox(false);
    setLevelUpData(null);
    setChestPayload(null);
    setRunSummary(null);
    setBossDialogue(null);
    setEclipseCutscene(null);
    setGameState('title');
    document.body.dataset.state = 'title';
    engineRef.current.gameState = 'title';
    sound.startMusic();

    if (
      activeSummary &&
      !activeSummary.sandboxTainted &&
      !engineRef.current.isSandboxTainted &&
      (activeSummary.enemiesSlain > 0 || activeSummary.totalDamage > 0 || activeSummary.survivedTime >= 15)
    ) {
      const updated = trackAchievementProgress(achievementsStateRef.current, {
        best_wave: { max: activeSummary.waveReached },
        best_survival_seconds: { max: Math.floor(activeSummary.survivedTime) },
      });
      achievementsStateRef.current = updated.state;
      saveAchievementsState(updated.state);
      setAchievementsState(updated.state);
      void submitInfiniteRunSummary(activeSummary);
    } else {
      const currentUser = auth.currentUser;
      if (
        achievementsCloudDirtyRef.current &&
        currentUser &&
        !currentUser.isAnonymous &&
        currentUser.emailVerified &&
        !engineRef.current.isSandboxTainted
      ) {
        achievementsCloudDirtyRef.current = false;
        void syncMyAchievements(currentUser, achievementsStateRef.current).then((synced) => {
          achievementsStateRef.current = synced;
          saveAchievementsState(synced);
          setAchievementsState(synced);
        });
      }
      if (
        activeSummary &&
        (activeSummary.sandboxTainted || engineRef.current.isSandboxTainted) &&
        (activeSummary.enemiesSlain > 0 || activeSummary.totalDamage > 0 || activeSummary.survivedTime >= 15)
      ) {
        showNotice(
          'Partida em Modo Sandbox QA / Deus dos Guardiões não entra no Ranking Global.',
          false
        );
      }
      activeRankingSessionRef.current = null;
      activeRankingSessionPromiseRef.current = null;
    }
  }, [showNotice, submitInfiniteRunSummary]);

  // Level Up Choice
  const handleSelectUpgrade = useCallback(
    (opt: UpgradeOption) => {
      if (!engineRef.current) return;
      engineRef.current.selectUpgrade(opt);
      setLevelUpData(null);
      setGameState('playing');
      syncEngineCollections();
    },
    [syncEngineCollections]
  );

  // Chest Loot Claim (Common/Rare/Epic or Divine 3-choice)
  const handleClaimChest = useCallback(
    (item: InventoryItem, bonusShards: number) => {
      if (!engineRef.current || !chestPayload) return;
      const openingId = chestPayload.openingId;
      engineRef.current.claimChestLoot(item, bonusShards, true, openingId);
      setChestPayload(null);
      setGameState('playing');
      syncEngineCollections();
    },
    [chestPayload, syncEngineCollections]
  );

  const handleExhaustedChestFallback = useCallback(
    (payload: ChestOpenPayload) => {
      if (!engineRef.current) {
        setChestPayload(null);
        return;
      }
      engineRef.current.applyCompensatoryChestReward(payload, true);
      setChestPayload(null);
      setGameState('playing');
      syncEngineCollections();
    },
    [syncEngineCollections]
  );

  const handleEmptyLevelUpFallback = useCallback(() => {
    setLevelUpData(null);
    if (engineRef.current) {
      engineRef.current.abyssalShards += 20;
      engineRef.current.stats.hp = Math.min(
        engineRef.current.stats.maxHp,
        engineRef.current.stats.hp + Math.round(engineRef.current.stats.maxHp * 0.2)
      );
      engineRef.current.resumeGame();
      syncEngineCollections();
    }
    setGameState('playing');
  }, [syncEngineCollections]);

  const openMarketModal = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (eng.gameState === 'playing') {
      eng.pauseGame();
    }
    syncEngineCollections();
    setShowBlackMarket(true);
  }, [syncEngineCollections]);

  const closeMarketModal = useCallback(() => {
    setShowBlackMarket(false);
    const eng = engineRef.current;
    if (eng && gameState === 'playing') {
      eng.resumeGame();
    }
  }, [gameState]);

  const openSpiritContractsModal = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (eng.gameState === 'playing') {
      eng.pauseGame();
    }
    syncEngineCollections();
    setShowSpiritContracts(true);
  }, [syncEngineCollections]);

  const closeSpiritContractsModal = useCallback(() => {
    setShowSpiritContracts(false);
    const eng = engineRef.current;
    if (eng && gameState === 'playing') {
      eng.resumeGame();
    }
  }, [gameState]);

  const openEncyclopediaModal = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (eng.gameState === 'playing') {
      eng.pauseGame();
    }
    syncEngineCollections();
    setEncyclopediaTarget(null);
    setShowEncyclopedia(true);
  }, [syncEngineCollections]);

  const closeEncyclopediaModal = useCallback(() => {
    setShowEncyclopedia(false);
    setEncyclopediaTarget(null);
    const eng = engineRef.current;
    if (eng && gameState === 'playing') {
      eng.resumeGame();
    }
  }, [gameState]);

  const openAdminSandboxModal = useCallback(async () => {
    if (!authUser || !isAdminAuthorizedForGod) return;
    const authRes = await requestAdminSandboxAuthorization(authUser);
    if (!authRes.canUseAdminSandbox) {
      setIsAdminAuthorizedForGod(false);
      if (engineRef.current) {
        engineRef.current.isAdminAuthorizedForGod = false;
      }
      showNotice(
        authRes.reason || 'Acesso negado ao Console Administrativo.',
        false
      );
      return;
    }
    const eng = engineRef.current;
    if (!eng) return;
    eng.isAdminAuthorizedForGod = true;
    if (eng.gameState === 'playing') {
      eng.pauseGame();
    }
    syncEngineCollections();
    setShowAdminSandbox(true);
  }, [authUser, isAdminAuthorizedForGod, showNotice, syncEngineCollections]);

  const closeAdminSandboxModal = useCallback(
    (shouldResume: boolean = true) => {
      setShowAdminSandbox(false);
      const eng = engineRef.current;
      if (shouldResume && eng && gameState === 'playing') {
        eng.resumeGame();
      }
      syncEngineCollections();
    },
    [gameState, syncEngineCollections]
  );

  const dungeonLocalPlayer =
    dungeonSnapshot?.players.find((p) => p.id === dungeonLocalPlayerId) ||
    dungeonSnapshot?.players[0] ||
    null;

  const hasDungeonBlockingModal = Boolean(
    activeMode === 'dungeon' &&
      (showSettings ||
        (dungeonSnapshot && dungeonSnapshot.status !== 'playing') ||
        (dungeonLocalPlayer &&
          (dungeonLocalPlayer.pendingLevelUps.length > 0 ||
            Boolean(dungeonLocalPlayer.pendingChestModal) ||
            (dungeonLocalPlayer.pendingAscensionModal &&
              dungeonLocalPlayer.pendingAscensionModal.length > 0) ||
            Boolean(dungeonLocalPlayer.pendingRoomModal))))
  );

  const hasBlockingModal = Boolean(
    levelUpData ||
      chestPayload ||
      showSettings ||
      showTutorial ||
      showEncyclopedia ||
      showBlackMarket ||
      showSpiritContracts ||
      showAdminSandbox ||
      showLeaderboard ||
      showFragmentMarket ||
      showAchievements ||
      showCharacterSelect ||
      showDungeonSetup ||
      bossDialogue ||
      eclipseCutscene ||
      hasDungeonBlockingModal
  );

  const touchOverlayActive = shouldShowVirtualTouchControls({
    virtualJoystickEnabled,
    forceVisible: uxSettings.touchControls.forceVisible,
    hasTouchCapability: viewportInput.hasTouchCapability,
    gamepadConnected: viewportInput.gamepadConnected,
    autoHideWithGamepad: uxSettings.touchControls.autoHideWithGamepad,
    gameState,
    hasBlockingModal,
  });

  // Sync visual/control settings to Infinite & Dungeon engines
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.showDamageNumbers = showDamageNumbers;
      engineRef.current.screenShakeEnabled = screenShakeEnabled;
      engineRef.current.virtualJoystickEnabled = virtualJoystickEnabled;
      engineRef.current.externalTouchEnabled = touchOverlayActive;
      engineRef.current.setGraphicsQuality(uxSettings.graphicsQuality);
      engineRef.current.setCameraZoom(uxSettings.cameraZoom);
      engineRef.current.setReducedMotion(isEffectiveReducedMotion(uxSettings.reducedMotion));
      engineRef.current.setGamepadTuning(
        uxSettings.gamepadSettings.deadzone,
        uxSettings.gamepadSettings.stickSensitivity
      );
    }
    if (dungeonCtrlRef.current) {
      dungeonCtrlRef.current.setGraphicsQuality(uxSettings.graphicsQuality);
      dungeonCtrlRef.current.setCameraZoom(uxSettings.cameraZoom);
      dungeonCtrlRef.current.setGamepadTuning(
        uxSettings.gamepadSettings.deadzone,
        uxSettings.gamepadSettings.stickSensitivity
      );
    }
  }, [
    showDamageNumbers,
    screenShakeEnabled,
    virtualJoystickEnabled,
    touchOverlayActive,
    uxSettings,
  ]);

  useEffect(() => {
    if (activeMode === 'dungeon' && dungeonCtrlRef.current) {
      dungeonCtrlRef.current.paused = showSettings;
    }
  }, [activeMode, showSettings]);

  // Fetch initial server status & poll periodically for live maintenance notice
  useEffect(() => {
    let active = true;
    const syncStatus = async () => {
      const st = await fetchServerStatus();
      if (active) setServerStatus(st);
    };
    void syncStatus();
    const timer = window.setInterval(() => {
      void syncStatus();
    }, 60_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  // Pause background canvas redraws while an opaque modal covers the viewport or Dungeon mode is active
  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.pauseBackgroundRender =
      activeMode === 'dungeon' ||
      showDungeonSetup ||
      showCharacterSelect ||
      showEncyclopedia ||
      showSettings ||
      showTutorial ||
      showAchievements ||
      showBlackMarket ||
      showSpiritContracts ||
      showAdminSandbox ||
      showLeaderboard ||
      showFragmentMarket ||
      Boolean(eclipseCutscene);
  }, [
    activeMode,
    showDungeonSetup,
    showCharacterSelect,
    showEncyclopedia,
    showSettings,
    showTutorial,
    showAchievements,
    showBlackMarket,
    showSpiritContracts,
    showAdminSandbox,
    showLeaderboard,
    showFragmentMarket,
    eclipseCutscene,
  ]);

  // Hydrate permanent Neon wallet balance, equipped cosmetics & consumable stock
  useEffect(() => {
    if (!authUser || authUser.isAnonymous || !authUser.emailVerified) {
      setNeonShardBalance(null);
      setActiveCosmetics({});
      setNeonConsumables([]);
      engineRef.current?.setActiveCosmetics({});
      return;
    }
    let cancelled = false;
    void Promise.all([fetchNeonWallet(authUser), fetchNeonInventory(authUser)]).then(
      ([walletRes, invRes]) => {
        if (cancelled) return;
        if (walletRes.ok) {
          setNeonShardBalance(walletRes.data.wallet.balance);
        }
        if (invRes.ok) {
          const loadout = buildActiveCosmeticLoadout(invRes.data.items || []);
          setActiveCosmetics(loadout);
          setNeonConsumables(invRes.data.consumables || []);
          engineRef.current?.setActiveCosmetics(loadout);
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  // Global DOM Gamepad Navigation for Xbox, PlayStation (PS4/PS5), Switch & Generic Controllers
  useEffect(() => {
    return startGamepadMenuNavigation({
      getTuning: () => uxSettingsRef.current.gamepadSettings,
      onResumePaused: () => {
        if (activeModeRef.current === 'infinite' && engineRef.current?.gameState === 'paused') {
          setShowBlackMarket(false);
          setShowSpiritContracts(false);
          setShowEncyclopedia(false);
          setShowSettings(false);
          setShowTutorial(false);
          setShowAdminSandbox(false);
          sound.playPause(false);
          engineRef.current.resumeGame();
          setGameState('playing');
        }
      },
    });
  }, []);

  // Keep latest modal guards and mode accessible to window keydown & visibility listeners
  const activeModeRef = useRef<'infinite' | 'dungeon'>(activeMode);
  useEffect(() => {
    activeModeRef.current = activeMode;
  }, [activeMode]);

  const modalBlocksPauseRef = useRef<boolean>(false);
  useEffect(() => {
    modalBlocksPauseRef.current = hasBlockingModal;
  }, [hasBlockingModal]);

  const handlePauseRef = useRef<() => void>(handlePause);
  useEffect(() => {
    handlePauseRef.current = handlePause;
  }, [handlePause]);

  // Safe auto-pause ONLY when tab/app becomes hidden during unblocked active gameplay
  useEffect(() => {
    const onVisibilityChange = () => {
      if (
        !shouldAutoPauseOnVisibilityChange({
          hidden: document.hidden,
          gameState: gameStateRef.current,
          hasBlockingModal: modalBlocksPauseRef.current,
        })
      ) {
        return;
      }
      if (activeModeRef.current === 'dungeon') {
        setShowSettings(true);
      } else {
        handlePauseRef.current();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const handleTouchMoveVector = useCallback((active: boolean, vx: number, vy: number) => {
    if (activeModeRef.current === 'dungeon') {
      dungeonCtrlRef.current?.setExternalTouchMove(active, vx, vy);
    } else {
      engineRef.current?.setExternalTouchMove(active, vx, vy);
    }
  }, []);

  const handleTouchTriggerSkill = useCallback(() => {
    if (activeModeRef.current === 'dungeon') {
      dungeonCtrlRef.current?.triggerSkill();
    } else {
      engineRef.current?.triggerActiveSkill();
    }
  }, []);

  const handleTouchInteract = useCallback(() => {
    dungeonCtrlRef.current?.interact();
  }, []);

  const handleTouchUseConsumable = useCallback((idx: number) => {
    dungeonCtrlRef.current?.useConsumable(idx);
  }, []);

  // Sync live preview hero on Title canvas whenever selection changes
  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.setPreviewConfig(selectedSubject, selectedClass);
  }, [selectedSubject, selectedClass]);

  // Mount Game Engine Once and never tear down during state changes
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new GameEngine(canvasRef.current);
    engine.setCameraZoom(uxSettingsRef.current.cameraZoom);
    engine.setActiveCosmetics(activeCosmeticsRef.current);
    engineRef.current = engine;
    (window as unknown as { __engine?: GameEngine; __sound?: typeof sound }).__engine = engine;
    (window as unknown as { __sound?: typeof sound }).__sound = sound;

    engine.setCallbacks({
      onHudUpdate: (snapshot) => {
        setHudSnapshot(snapshot);
        if (snapshot.collectionsVersion !== lastCollectionsVersionRef.current) {
          lastCollectionsVersionRef.current = snapshot.collectionsVersion;
          syncEngineCollections();
        }
      },
      onLevelUpTrigger: (lvl, options) => {
        if (!options || options.length === 0) {
          engine.abyssalShards += 20;
          engine.stats.hp = Math.min(
            engine.stats.maxHp,
            engine.stats.hp + Math.round(engine.stats.maxHp * 0.2)
          );
          engine.resumeGame();
          setLevelUpData(null);
          setGameState('playing');
          syncEngineCollections();
          return;
        }
        setLevelUpData({ level: lvl, options });
      },
      onOpenChestTrigger: (payload) => {
        if (!payload || !payload.items || payload.items.length === 0 || payload.isCompensatoryFallback) {
          if (payload) {
            engine.applyCompensatoryChestReward(payload, true);
          } else {
            engine.resumeGame();
          }
          setChestPayload(null);
          setGameState('playing');
          syncEngineCollections();
          return;
        }
        syncEngineCollections();
        setChestPayload(payload);
      },
      onHudNotice: (message, ok) => {
        showNotice(message, ok ?? true);
      },
      onGameOverTrigger: (summary) => {
        setLevelUpData(null);
        setChestPayload(null);
        setShowBlackMarket(false);
        setShowSpiritContracts(false);
        setShowEncyclopedia(false);
        setShowSettings(false);
        setShowAdminSandbox(false);
        setBossDialogue(null);
        setEclipseCutscene(null);
        setRunSummary(summary);
        setGameState('gameover');
        void submitInfiniteRunSummary(summary);
      },
      onAchievementMetric: (updates) => {
        if (engine.isSandboxTainted) return;
        handleAchievementUpdates(updates);
      },
      onOpenGrimoireTrigger: () => {
        engine.pauseGame();
        syncEngineCollections();
        setShowEncyclopedia(true);
      },
      onOpenMarketTrigger: () => {
        engine.pauseGame();
        syncEngineCollections();
        setShowBlackMarket(true);
      },
      onOpenSpiritContractsTrigger: () => {
        engine.pauseGame();
        syncEngineCollections();
        setShowSpiritContracts(true);
      },
      onPauseTrigger: () => {
        if (engine.gameState === 'playing') {
          sound.playPause(true);
          engine.pauseGame();
          syncEngineCollections();
          setGameState('paused');
        }
      },
      onBossDialogueTrigger: (lines, onComplete) => {
        setBossDialogue({ lines, onComplete });
      },
      onEclipseCutsceneTrigger: (onComplete) => {
        setBossDialogue(null);
        setEclipseCutscene({ onComplete });
      },
    });

    // Block legacy Co-op query/hash deep links gracefully & check ?autostart=1 support
    const currentUrl = new URL(window.location.href);
    let urlChanged = false;
    if (currentUrl.searchParams.has('coop')) {
      currentUrl.searchParams.delete('coop');
      urlChanged = true;
    }
    if (currentUrl.searchParams.has('room')) {
      currentUrl.searchParams.delete('room');
      urlChanged = true;
    }
    if (currentUrl.hash.toLowerCase().includes('coop')) {
      currentUrl.hash = '';
      urlChanged = true;
    }
    if (urlChanged) {
      window.history.replaceState({}, '', `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`);
    }

    if (currentUrl.searchParams.get('autostart') === '1') {
      const initialShards = getAchievementBonusShards(loadAchievementsState());
      const urlSpeed = Number(currentUrl.searchParams.get('speed'));
      const autoSpeed: GameSpeed =
        urlSpeed === 2 || urlSpeed === 3 ? urlSpeed : uxSettingsRef.current.selectedGameSpeed;
      engine.setGameSpeed(autoSpeed);
      engine.startNewGame('human', 'wizard', initialShards, { gameSpeed: autoSpeed });
      setGameState('playing');
      syncEngineCollections();
    } else {
      engine.setGameSpeed(uxSettingsRef.current.selectedGameSpeed);
      document.body.dataset.state = 'title';
      sound.startMusic();
    }

    // Keyboard Shortcuts for Pause
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeModeRef.current !== 'infinite') return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (
          e.code === 'KeyP' &&
          (e.target instanceof HTMLInputElement ||
            e.target instanceof HTMLTextAreaElement ||
            e.target instanceof HTMLSelectElement)
        ) {
          return;
        }
        if (modalBlocksPauseRef.current) return;
        const eng = engineRef.current;
        if (!eng) return;
        if (eng.gameState === 'playing') {
          eng.pauseGame();
          syncEngineCollections();
          setGameState('paused');
        } else if (eng.gameState === 'paused') {
          setShowBlackMarket(false);
          setShowSpiritContracts(false);
          setShowEncyclopedia(false);
          setShowSettings(false);
          setShowAdminSandbox(false);
          eng.resumeGame();
          setGameState('playing');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      engine.destroy();
    };
  }, [handleAchievementUpdates, submitInfiniteRunSummary, syncEngineCollections]);

  // Keep latest admin sandbox opener accessible to window keydown listener
  const openAdminSandboxRef = useRef<(() => Promise<void>) | null>(null);
  useEffect(() => {
    openAdminSandboxRef.current = openAdminSandboxModal;
  }, [openAdminSandboxModal]);

  // Keyboard Shortcuts for Pause & Admin QA [F9]
  useEffect(() => {
    const handleF9 = (e: KeyboardEvent) => {
      if (e.code === 'F9') {
        e.preventDefault();
        if (modalBlocksPauseRef.current) return;
        if (showAdminSandbox) {
          closeAdminSandboxModal(true);
        } else if (gameState === 'playing' && isAdminAuthorizedForGod) {
          void openAdminSandboxRef.current?.();
        }
      }
    };
    window.addEventListener('keydown', handleF9);
    return () => window.removeEventListener('keydown', handleF9);
  }, [gameState, isAdminAuthorizedForGod, showAdminSandbox, closeAdminSandboxModal]);

  const anyTitleModalOpen =
    showCharacterSelect ||
    showEncyclopedia ||
    showSettings ||
    showTutorial ||
    showAchievements ||
    showDungeonSetup ||
    showLeaderboard ||
    showFragmentMarket;

  const triggerGodAscension = useCallback(async () => {
    const authRes = await requestGodEvolutionAuthorization(authUser);
    if (!authRes.authorized) {
      setIsAdminAuthorizedForGod(false);
      if (engineRef.current) {
        engineRef.current.isAdminAuthorizedForGod = false;
      }
      showNotice(
        authRes.reason || 'Acesso negado: evolução exclusiva para conta administrativa autorizada.',
        false
      );
      return;
    }
    setIsAdminAuthorizedForGod(true);
    if (engineRef.current) {
      engineRef.current.isAdminAuthorizedForGod = true;
      const evolved = engineRef.current.evolveSkyToGodOfGuardians();
      if (evolved) {
        syncEngineCollections();
        showNotice('Ascensão autorizada pelo servidor: Deus dos Guardiões!', true);
      }
    }
  }, [authUser, showNotice, syncEngineCollections]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0d0a08] select-none">
      {/* 2D Simulation & Live Title Demo Canvas Viewport (Infinite Mode) */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full block cursor-crosshair touch-none select-none ${
          activeMode === 'dungeon' ? 'hidden' : ''
        }`}
        style={{ touchAction: 'none' }}
      />

      {/* Dedicated 2D Dungeon Expedition Canvas Viewport (Mode 2) */}
      <canvas
        ref={dungeonCanvasRef}
        className={`absolute inset-0 w-full h-full block cursor-crosshair touch-none select-none ${
          activeMode === 'dungeon' ? '' : 'hidden'
        }`}
        style={{ touchAction: 'none' }}
      />

      {/* Achievement Unlocked Notification Toast */}
      {achievementToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[70] w-max max-w-[calc(100vw-1.5rem)] pointer-events-none">
          <div className="pixel-box-gold px-4 py-3 flex items-center gap-3 max-w-md">
            <Trophy className="w-6 h-6 text-[#f3d078] shrink-0" />
            <div>
              <div className="font-pixel-title text-[9px] text-[#7ac78f]">
                CONQUISTA DESBLOQUEADA!
              </div>
              <div className="font-pixel-title text-[11px] text-[#f3d078]">
                {achievementToast.namePt}
              </div>
              <div className="font-pixel text-base text-[#c084fc]">
                +{achievementToast.rewardStartingShards} Fragmentos Iniciais · {achievementToast.rewardTitlePt}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin / Auth / Compensatory Reward Notification Toast */}
      {authNotice && (
        <div
          data-testid="hud-notice-toast"
          className="fixed top-20 sm:top-24 left-1/2 -translate-x-1/2 z-[75] w-max max-w-[calc(100vw-1.5rem)] pointer-events-none"
        >
          <div
            className={`pixel-box px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center gap-2.5 max-w-md ${
              authNotice.ok ? 'border-[#7ac78f]' : 'border-[#ef4444]'
            }`}
          >
            {authNotice.ok ? (
              <ShieldCheck className="w-5 h-5 text-[#7ac78f] shrink-0" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-[#fca5a5] shrink-0" />
            )}
            <span className="font-pixel text-sm sm:text-base text-[#e8dcc8] leading-snug">
              {authNotice.text}
            </span>
          </div>
        </div>
      )}

      {/* Title Screen Overlay */}
      {gameState === 'title' && activeMode === 'infinite' && (
        <TitleScreen
          selectedSubject={selectedSubject}
          selectedClass={selectedClass}
          selectedArenaId={selectedArenaId}
          onSelectArena={(arenaId) => {
            setSelectedArenaId(arenaId);
            engineRef.current?.setArena(arenaId);
          }}
          selectedGameSpeed={uxSettings.selectedGameSpeed}
          onSelectGameSpeed={handleSelectGameSpeed}
          isModalOpen={anyTitleModalOpen}
          achievementsUnlockedCount={achievementsState.unlockedIds.length}
          achievementsTotalCount={ACHIEVEMENTS.length}
          startingBonusShards={getAchievementBonusShards(achievementsState)}
          dungeonCompletedCount={dungeonSave.expeditionsCompleted}
          authEmail={authUser?.email || null}
          playerDisplayName={playerNameProfile?.displayName || null}
          playerTag={playerNameProfile?.tag || null}
          isAdminAuthorizedForGod={isAdminAuthorizedForGod}
          authLoading={authLoading}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onStart={() => handleStartGame()}
          onOpenDungeonSetup={() => setShowDungeonSetup(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenFragmentMarket={() => setShowFragmentMarket(true)}
          neonShardBalance={neonShardBalance}
          onOpenEncyclopedia={() => {
            setEncyclopediaTarget(null);
            setShowEncyclopedia(true);
          }}
          onOpenCharacterSelect={() => setShowCharacterSelect(true)}
          onOpenAchievements={() => setShowAchievements(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenTutorial={() => setShowTutorial(true)}
          fontScale={fontScale}
          onCycleFontScale={handleCycleFontScale}
          inputMode={viewportInput.inputMode}
          gamepadVendor={viewportInput.gamepadVendor}
          isShortLandscape={viewportInput.isShortLandscape}
          fullscreenSupported={fullscreenSupported}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          pwa={pwa}
          serverStatus={serverStatus}
        />
      )}

      {/* Subtle Server Maintenance Banner during gameplay/dungeon when active */}
      {serverStatus?.updating && gameState !== 'title' && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-[60] px-3 py-1 bg-[#36160d]/95 border border-[#f3d078] flex items-center gap-2 pointer-events-none">
          <AlertTriangle className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />
          <span className="font-pixel text-sm text-[#fff5e4]">
            Servidor em Atualização
          </span>
        </div>
      )}

      {/* Global Ranking Modal (Registered Verified Accounts Only) */}
        {showLeaderboard && (
          <LeaderboardModal
            authUser={authUser}
            initialPlayerName={playerNameProfile}
            onPlayerNameUpdated={(profile) => setPlayerNameProfile(profile)}
            onSignIn={() => void handleSignIn()}
            onClose={() => setShowLeaderboard(false)}
          />
        )}

        {/* Fragment Market, Cosmetic Inventory & Permanent Wallet Modal (Neon) */}
        {showFragmentMarket && (
          <FragmentMarketModal
            authUser={authUser}
            onSignIn={() => void handleSignIn()}
            onWalletUpdated={(bal) => setNeonShardBalance(bal)}
            onLoadoutUpdated={(loadout) => {
              setActiveCosmetics(loadout);
              engineRef.current?.setActiveCosmetics(loadout);
            }}
            onConsumablesUpdated={(nextCons) => setNeonConsumables(nextCons)}
            gameActive={gameState === 'playing' || gameState === 'paused'}
            activeConsumablesUsed={engineRef.current?.activeConsumablesUsed || []}
            onConsumeItem={handleConsumeNeonItem}
            onClose={() => setShowFragmentMarket(false)}
          />
        )}

        {/* Solo Dungeon Mode Setup Modal */}
        {showDungeonSetup && (
          <DungeonSetupModal
            initialSubject={selectedSubject}
            unlockedRaces={unlockedRaces}
            unlockedClasses={unlockedClasses}
            raceProgress={effectiveRaceProgress}
            unlockedAchievementIds={achievementsState.unlockedIds}
            isAdminAuthorized={isAdminAuthorizedForGod}
            dungeonSave={dungeonSave}
            sessionMode="solo"
            selectedGameSpeed={uxSettings.selectedGameSpeed}
            onSelectGameSpeed={handleSelectGameSpeed}
            onStartSolo={handleStartSoloDungeon}
            onClose={() => setShowDungeonSetup(false)}
          />
        )}

        {/* Character & Class Vessel Selection Modal */}
        {showCharacterSelect && (
          <CharacterSelectModal
            currentSubject={selectedSubject}
            currentClass={selectedClass}
            isAdminAuthorizedForGod={isAdminAuthorizedForGod}
            raceProgress={effectiveRaceProgress}
            unlockedRaces={unlockedRaces}
            unlockedClasses={unlockedClasses}
            unlockedAchievementIds={achievementsState.unlockedIds}
            onOpenClassGuide={(clsId) => {
              setShowCharacterSelect(false);
              setEncyclopediaTarget({ tab: 'classes', classId: clsId });
              setShowEncyclopedia(true);
            }}
            onConfirm={(subId, clsId) => {
              const safeSub = unlockedRaces.includes(subId) ? subId : 'human';
              const safeCls = unlockedClasses.includes(clsId) ? clsId : 'wizard';
              setSelectedSubject(safeSub);
              setSelectedClass(safeCls);
              engineRef.current?.setPreviewConfig(safeSub, safeCls);
              setShowCharacterSelect(false);
            }}
            onClose={() => setShowCharacterSelect(false)}
          />
        )}

        {/* Live Gameplay HUD (Infinite Mode vs Dungeon Mode) */}
        {gameState === 'playing' && activeMode === 'infinite' && (
          <GameHUD
            snapshot={hudSnapshot}
            activeSpells={activeSpells}
            artifacts={artifacts}
            isAdminAuthorizedForGod={isAdminAuthorizedForGod}
            compactHud={uxSettings.compactHud}
            isShortLandscape={viewportInput.isShortLandscape}
            touchOverlayActive={touchOverlayActive}
            fullscreenSupported={fullscreenSupported}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            onPause={handlePause}
            onOpenEncyclopedia={openEncyclopediaModal}
            onOpenMarket={openMarketModal}
            onOpenSpiritContracts={openSpiritContractsModal}
            onOpenAdminSandbox={() => void openAdminSandboxModal()}
            onTriggerActiveSkill={() => engineRef.current?.triggerActiveSkill()}
            onEvolveGod={() => void triggerGodAscension()}
          />
        )}

        {/* Level Up Modal */}
        {levelUpData && levelUpData.options.length > 0 && (
          <LevelUpModal
            level={levelUpData.level}
            options={levelUpData.options}
            inputMode={viewportInput.inputMode}
            onSelect={handleSelectUpgrade}
            onEmptyFallback={handleEmptyLevelUpFallback}
          />
        )}

        {/* Chest Loot & Divine Artifact Choice Modal */}
        {chestPayload && chestPayload.items.length > 0 && (
          <ChestModal
            key={chestPayload.openingId || chestPayload.items.map((i) => i.uid).join('_')}
            payload={chestPayload}
            inventory={inventory}
            onClaim={handleClaimChest}
            onExhaustedFallback={handleExhaustedChestFallback}
          />
        )}

        {/* Black Market Merchant Modal */}
        {showBlackMarket && (
          <BlackMarketModal
            inventory={inventory}
            abyssalShards={hudSnapshot.abyssalShards}
            currentWave={hudSnapshot.wave}
            serviceUses={hudSnapshot.marketServiceUses}
            onUpgradeItem={(uid) => {
              const res = engineRef.current?.marketUpgrade(uid) || {
                success: false,
                shardsSpent: 0,
                reason: 'Indisponível.',
              };
              syncEngineCollections();
              return res;
            }}
            onRecycleItem={(uid) => {
              const res = engineRef.current?.marketRecycle(uid) || {
                success: false,
                shardsGained: 0,
                reason: 'Indisponível.',
              };
              syncEngineCollections();
              return res;
            }}
            onBuyService={(service) => {
              const res = engineRef.current?.marketBuyFieldService(service) || {
                success: false,
                reason: 'Indisponível.',
              };
              syncEngineCollections();
              return res;
            }}
            onClose={closeMarketModal}
          />
        )}

        {/* Elementalist Spirit Contracts Modal */}
        {showSpiritContracts && (
          <SpiritContractsModal
            playerLevel={hudSnapshot.level}
            abyssalShards={hudSnapshot.abyssalShards}
            contractedIds={contractedSpiritIds}
            onPurchaseContract={(contractId) => {
              const res = engineRef.current?.purchaseSpiritContract(contractId) || {
                success: false,
                reason: 'Indisponível.',
              };
              syncEngineCollections();
              return res;
            }}
            onClose={closeSpiritContractsModal}
          />
        )}

        {/* Server-Gated Admin QA Sandbox Modal */}
        {showAdminSandbox && isAdminAuthorizedForGod && engineRef.current && (
          <AdminTestModal
            engine={engineRef.current}
            adminEmail={authUser?.email || null}
            serverUpdating={Boolean(serverStatus?.updating)}
            onToggleServerUpdating={async (nextUpdating) => {
              const res = await setAdminServerStatus(authUser, nextUpdating);
              if (res.ok && res.status) {
                setServerStatus(res.status);
                showNotice(
                  res.status.updating
                    ? 'Modo Servidor em Atualização ativado.'
                    : 'Servidor em Atualização desativado.',
                  true
                );
              } else {
                showNotice(res.reason || 'Falha ao atualizar status do servidor.', false);
              }
            }}
            onSyncCollections={syncEngineCollections}
            onClose={(shouldResume) => closeAdminSandboxModal(shouldResume)}
          />
        )}

        {/* Persistent Achievements Modal */}
        {showAchievements && (
          <AchievementsModal state={achievementsState} onClose={() => setShowAchievements(false)} />
        )}

        {/* Pause Modal */}
        {gameState === 'paused' &&
          !levelUpData &&
          !chestPayload &&
          !showBlackMarket &&
          !showSpiritContracts &&
          !showAdminSandbox && (
            <PauseModal
              stats={hudSnapshot.stats}
              runTime={hudSnapshot.time}
              kills={hudSnapshot.kills}
              level={hudSnapshot.level}
              wave={hudSnapshot.wave}
              abyssalShards={hudSnapshot.abyssalShards}
              activeSpells={activeSpells}
              inventory={inventory}
              cameraZoom={uxSettings.cameraZoom}
              onChangeCameraZoom={(nextZoom) =>
                handleChangeUxSettings({
                  ...uxSettings,
                  cameraZoom: sanitizeCameraZoom(nextZoom),
                })
              }
              consumables={neonConsumables}
              activeConsumablesUsed={engineRef.current?.activeConsumablesUsed || []}
              busyConsumableId={busyConsumableId}
              onConsumeItem={(itemId) => void handleConsumeNeonItem(itemId)}
              onResume={handleResume}
              onAbandon={handleAbandon}
              onOpenEncyclopedia={() => {
                setEncyclopediaTarget(null);
                setShowEncyclopedia(true);
              }}
              onOpenMarket={openMarketModal}
              onOpenSettings={() => setShowSettings(true)}
              onOpenTutorial={() => setShowTutorial(true)}
            />
          )}

        {/* Encyclopedia / Grimoire & Spell Lab Modal */}
        {showEncyclopedia && (
          <EncyclopediaModal
            activeSpells={activeSpells}
            activePassives={activePassives}
            runTime={hudSnapshot.time}
            initialTab={encyclopediaTarget?.tab}
            highlightClassId={encyclopediaTarget?.classId}
            isAdmin={isAdminAuthorizedForGod}
            onClose={closeEncyclopediaModal}
          />
        )}

        {/* Options & Settings Modal */}
        {showSettings && (
          <SettingsModal
            onClose={() => setShowSettings(false)}
            showDamageNumbers={showDamageNumbers}
            onToggleDamageNumbers={() => setShowDamageNumbers(!showDamageNumbers)}
            screenShakeEnabled={screenShakeEnabled}
            onToggleScreenShake={() => setScreenShakeEnabled(!screenShakeEnabled)}
            virtualJoystickEnabled={virtualJoystickEnabled}
            onToggleVirtualJoystick={() => setVirtualJoystickEnabled(!virtualJoystickEnabled)}
            fontScale={fontScale}
            onChangeFontScale={(next) => setFontScale(next)}
            uxSettings={uxSettings}
            onChangeUxSettings={handleChangeUxSettings}
            fullscreenSupported={fullscreenSupported}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            pwa={pwa}
            onOpenTutorial={() => {
              setShowSettings(false);
              setShowTutorial(true);
            }}
          />
        )}

        {/* Interactive Tutorial & Guide Modal */}
        {showTutorial && (
          <TutorialModal
            tutorialCompleted={tutorialCompleted}
            onMarkCompleted={() => setTutorialCompleted(true)}
            onOpenCharacterSelect={
              gameState === 'title'
                ? () => {
                    setShowTutorial(false);
                    setShowCharacterSelect(true);
                  }
                : undefined
            }
            onOpenAchievements={() => {
              setShowTutorial(false);
              setShowAchievements(true);
            }}
            onOpenSettings={() => {
              setShowTutorial(false);
              setShowSettings(true);
            }}
            onClose={() => setShowTutorial(false)}
          />
        )}

        {/* Game Over Modal (Infinite Survival) */}
        {gameState === 'gameover' && activeMode === 'infinite' && runSummary && (
          <GameOverModal
            summary={runSummary}
            subject={selectedSubject}
            charClass={selectedClass}
            neonReward={lastNeonReward}
            onRestart={() => handleStartGame()}
            onHome={handleAbandon}
          />
        )}

        {/* Solo Dungeon Mode HUD & Modals */}
        {activeMode === 'dungeon' && dungeonSnapshot && (
          <>
            <DungeonHUD
              snapshot={dungeonSnapshot}
              localPlayerId={dungeonLocalPlayerId}
              compactHud={uxSettings.compactHud}
              isShortLandscape={viewportInput.isShortLandscape}
              touchOverlayActive={touchOverlayActive}
              fullscreenSupported={fullscreenSupported}
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
              onTriggerSkill={() => dungeonCtrlRef.current?.triggerSkill()}
              onInteract={() => dungeonCtrlRef.current?.interact()}
              onUseConsumable={(idx) => dungeonCtrlRef.current?.useConsumable(idx)}
              onOpenSettings={() => setShowSettings(true)}
              onLeave={handleExitDungeon}
            />

            {dungeonLocalPlayer && dungeonLocalPlayer.pendingLevelUps.length > 0 && (
              <DungeonLevelUpModal
                level={dungeonLocalPlayer.level}
                choices={dungeonLocalPlayer.pendingLevelUps[0]}
                onSelect={(id) => dungeonCtrlRef.current?.chooseLevelUp(id)}
              />
            )}

            {dungeonLocalPlayer?.pendingChestModal && (
              <DungeonChestModal
                modal={dungeonLocalPlayer.pendingChestModal}
                onSelect={(id) => dungeonCtrlRef.current?.chooseChest(id)}
              />
            )}

            {dungeonLocalPlayer?.pendingAscensionModal &&
              dungeonLocalPlayer.pendingAscensionModal.length > 0 && (
                <AscensionModal
                  comparisons={dungeonLocalPlayer.pendingAscensionModal}
                  onConfirm={(evoId) => dungeonCtrlRef.current?.confirmAscension(evoId)}
                  onClose={() => dungeonCtrlRef.current?.dismissModal('ascension')}
                />
              )}

            {dungeonLocalPlayer?.pendingRoomModal && (
              <DungeonRoomInteractionModal
                mode={dungeonLocalPlayer.pendingRoomModal}
                player={dungeonLocalPlayer}
                onAction={(action) => {
                  const res = dungeonCtrlRef.current?.performRoomAction(action);
                  if (res) showNotice(res.messagePt, res.ok);
                }}
                onClose={() => dungeonCtrlRef.current?.dismissModal('room')}
              />
            )}

            {dungeonSnapshot.status !== 'playing' && (
              <DungeonEndModal
                snapshot={dungeonSnapshot}
                localPlayerId={dungeonLocalPlayerId}
                onReturnHome={handleExitDungeon}
              />
            )}
          </>
        )}

        {/* Dedicated Multi-Touch Controls Overlay (Infinite & Dungeon) */}
        <TouchControlsOverlay
          visible={touchOverlayActive}
          settings={uxSettings.touchControls}
          mode={activeMode}
          activeSkillName={
            activeMode === 'dungeon' && dungeonLocalPlayer
              ? DUNGEON_ARCHETYPES[dungeonLocalPlayer.archetypeId]?.activeSkill?.namePt || 'Habilidade'
              : hudSnapshot.classResource.activeSkillName
          }
          activeSkillCooldown={
            activeMode === 'dungeon' && dungeonLocalPlayer
              ? dungeonLocalPlayer.activeSkillCooldown
              : hudSnapshot.classResource.activeSkillCooldown
          }
          onMoveVector={handleTouchMoveVector}
          onTriggerSkill={handleTouchTriggerSkill}
          onInteract={activeMode === 'dungeon' ? handleTouchInteract : undefined}
          canInteractHint={Boolean(
            activeMode === 'dungeon' &&
              dungeonSnapshot &&
              dungeonSnapshot.map.rooms[dungeonSnapshot.currentRoomId]?.cleared
          )}
          consumables={
            activeMode === 'dungeon' && dungeonLocalPlayer
              ? dungeonLocalPlayer.consumables
              : undefined
          }
          onUseConsumable={activeMode === 'dungeon' ? handleTouchUseConsumable : undefined}
          showContractsButton={
            activeMode === 'infinite' && hudSnapshot.classResource.classId === 'elementalist'
          }
          onOpenContracts={openSpiritContractsModal}
          showGodAscensionButton={
            activeMode === 'infinite' && Boolean(hudSnapshot.classResource.canEvolveToGod)
          }
          onTriggerGodAscension={() => void triggerGodAscension()}
        />

        {/* Boss Dialogue Typewriter Banner (Solaris Intro & Phase II) */}
        {bossDialogue && !eclipseCutscene && (
          <BossDialogueBanner
            lines={bossDialogue.lines}
            onComplete={() => {
              const cb = bossDialogue.onComplete;
              setBossDialogue(null);
              cb?.();
            }}
          />
        )}

        {/* Three.js 3D Cutscene: A Mão de God & Porta da Verdade */}
        {eclipseCutscene && (
          <GodHandCutsceneModal
            onComplete={() => {
              const cb = eclipseCutscene.onComplete;
              setEclipseCutscene(null);
              cb();
            }}
          />
        )}

        <OfflineIndicator isOffline={pwa.isOffline} />
    </div>
  );
}
