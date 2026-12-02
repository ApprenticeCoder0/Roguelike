import React, { lazy, Suspense, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { AlertTriangle, ShieldAlert, ShieldCheck, Trophy } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { GameEngine, HudSnapshot } from './game/engine';
import {
  ActivePassiveMagic,
  ActiveSpell,
  Artifact,
  ChestOpenPayload,
  ClassId,
  GameState,
  InventoryItem,
  RunSummary,
  SubjectId,
  UpgradeOption,
} from './game/types';
import { createInitialStats } from './game/rules';
import {
  getUnlockedClassIds,
  getUnlockedRaceIds,
  sanitizeRaceProgressSnapshot,
  type RaceProgressSnapshot,
} from './game/raceProgression';
import { CLASSES, SUBJECTS } from './game/subjects';
import {
  auth,
  authorizeMatchStart,
  checkServerAdminStatus,
  createRankingSession,
  fetchMyRaceProgression,
  fetchServerStatus,
  requestAdminSandboxAuthorization,
  requestGodEvolutionAuthorization,
  setAdminServerStatus,
  signInWithGoogleAccount,
  signOutAccount,
  submitRankingRun,
  syncMyRaceProgression,
  syncPublicLeaderboardEntry,
  syncUserProgress,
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
  setDungeonSaveStorageScope,
} from './game/dungeon/save';

const PauseModal = lazy(() => import('./components/PauseModal').then((m) => ({ default: m.PauseModal })));
const LevelUpModal = lazy(() => import('./components/LevelUpModal').then((m) => ({ default: m.LevelUpModal })));
const EncyclopediaModal = lazy(() =>
  import('./components/EncyclopediaModal').then((m) => ({ default: m.EncyclopediaModal }))
);
const ChestModal = lazy(() => import('./components/ChestModal').then((m) => ({ default: m.ChestModal })));
const BlackMarketModal = lazy(() =>
  import('./components/BlackMarketModal').then((m) => ({ default: m.BlackMarketModal }))
);
const AchievementsModal = lazy(() =>
  import('./components/AchievementsModal').then((m) => ({ default: m.AchievementsModal }))
);
const SpiritContractsModal = lazy(() =>
  import('./components/SpiritContractsModal').then((m) => ({ default: m.SpiritContractsModal }))
);
const GameOverModal = lazy(() =>
  import('./components/GameOverModal').then((m) => ({ default: m.GameOverModal }))
);
const CharacterSelectModal = lazy(() =>
  import('./components/CharacterSelectModal').then((m) => ({ default: m.CharacterSelectModal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const AdminTestModal = lazy(() =>
  import('./components/AdminTestModal').then((m) => ({ default: m.AdminTestModal }))
);
const LeaderboardModal = lazy(() =>
  import('./components/LeaderboardModal').then((m) => ({ default: m.LeaderboardModal }))
);
const DungeonSetupModal = lazy(() =>
  import('./components/dungeon/DungeonSetupModal').then((m) => ({ default: m.DungeonSetupModal }))
);
const DungeonHUD = lazy(() =>
  import('./components/dungeon/DungeonHUD').then((m) => ({ default: m.DungeonHUD }))
);
const DungeonLevelUpModal = lazy(() =>
  import('./components/dungeon/DungeonModals').then((m) => ({ default: m.DungeonLevelUpModal }))
);
const DungeonChestModal = lazy(() =>
  import('./components/dungeon/DungeonModals').then((m) => ({ default: m.DungeonChestModal }))
);
const AscensionModal = lazy(() =>
  import('./components/dungeon/DungeonModals').then((m) => ({ default: m.AscensionModal }))
);
const DungeonRoomInteractionModal = lazy(() =>
  import('./components/dungeon/DungeonModals').then((m) => ({
    default: m.DungeonRoomInteractionModal,
  }))
);
const DungeonEndModal = lazy(() =>
  import('./components/dungeon/DungeonModals').then((m) => ({ default: m.DungeonEndModal }))
);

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

  // High-level App State
  const [activeMode, setActiveMode] = useState<GameMode>('infinite');
  const [selectedArenaId, setSelectedArenaId] = useState<InfiniteArenaId>('basalt_ruins');
  const [gameState, setGameState] = useState<GameState>('title');
  const [showEncyclopedia, setShowEncyclopedia] = useState<boolean>(false);
  const [showCharacterSelect, setShowCharacterSelect] = useState<boolean>(false);
  const [showAchievements, setShowAchievements] = useState<boolean>(false);
  const [showBlackMarket, setShowBlackMarket] = useState<boolean>(false);
  const [showSpiritContracts, setShowSpiritContracts] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showAdminSandbox, setShowAdminSandbox] = useState<boolean>(false);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [serverStatus, setServerStatus] = useState<ServerStatusDto | null>(null);
  const activeRankingSessionRef = useRef<RankingSessionDto | null>(null);

  // Solo Dungeon Expedition State
  const [showDungeonSetup, setShowDungeonSetup] = useState<boolean>(false);
  const [dungeonSnapshot, setDungeonSnapshot] = useState<DungeonRunSnapshot | null>(null);
  const [dungeonLocalPlayerId, setDungeonLocalPlayerId] = useState<string>('solo_player');
  const [dungeonSave, setDungeonSave] = useState<DungeonPermanentSave>(() => loadDungeonSave());
  const dungeonResultRecordedRef = useRef<string | null>(null);
  const dungeonUsedAdminBypassRef = useRef<boolean>(false);

  const [showDamageNumbers, setShowDamageNumbers] = useState<boolean>(true);
  const [screenShakeEnabled, setScreenShakeEnabled] = useState<boolean>(true);
  const [virtualJoystickEnabled, setVirtualJoystickEnabled] = useState<boolean>(true);

  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('human');
  const [selectedClass, setSelectedClass] = useState<ClassId>('wizard');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [isAdminAuthorizedForGod, setIsAdminAuthorizedForGod] = useState<boolean>(false);
  const [serverProgression, setServerProgression] = useState<ServerProgressionDto | null>(null);
  const [authNotice, setAuthNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const authNoticeTimerRef = useRef<number | null>(null);

  const [levelUpData, setLevelUpData] = useState<{ level: number; options: UpgradeOption[] } | null>(null);
  const [chestPayload, setChestPayload] = useState<ChestOpenPayload | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

  // Persistent Achievements & Toasts
  const [achievementsState, setAchievementsState] = useState<PersistentAchievementsState>(() =>
    loadAchievementsState()
  );
  const [achievementToast, setAchievementToast] = useState<AchievementDefinition | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const isVerifiedAccount = Boolean(authUser && !authUser.isAnonymous && authUser.emailVerified);
  const localRaceProgress = useMemo(
    () => buildLocalRaceProgress(achievementsState, dungeonSave),
    [achievementsState, dungeonSave]
  );
  const effectiveRaceProgress = useMemo(
    () => (isVerifiedAccount && serverProgression ? serverProgression.metrics : localRaceProgress),
    [isVerifiedAccount, serverProgression, localRaceProgress]
  );
  const publicUnlockedRaces = useMemo(() => {
    if (isVerifiedAccount && serverProgression) {
      return getUnlockedRaceIds(serverProgression.metrics, false);
    }
    return getUnlockedRaceIds(effectiveRaceProgress, false);
  }, [isVerifiedAccount, serverProgression, effectiveRaceProgress]);

  const publicUnlockedClasses = useMemo(() => {
    if (isVerifiedAccount && serverProgression) {
      return getUnlockedClassIds(serverProgression.metrics, false);
    }
    return getUnlockedClassIds(effectiveRaceProgress, false);
  }, [isVerifiedAccount, serverProgression, effectiveRaceProgress]);

  const unlockedRaces = useMemo(() => {
    if (isAdminAuthorizedForGod) {
      return getUnlockedRaceIds(effectiveRaceProgress, true);
    }
    return publicUnlockedRaces;
  }, [isAdminAuthorizedForGod, effectiveRaceProgress, publicUnlockedRaces]);

  const unlockedClasses = useMemo(() => {
    if (isAdminAuthorizedForGod) {
      return getUnlockedClassIds(effectiveRaceProgress, true);
    }
    return publicUnlockedClasses;
  }, [isAdminAuthorizedForGod, effectiveRaceProgress, publicUnlockedClasses]);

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
      setAchievementsState((prev) => {
        const res = trackAchievementProgress(prev, updates);
        saveAchievementsState(res.state);
        if (res.newlyUnlocked.length > 0) {
          setAchievementToast(res.newlyUnlocked[0]);
          if (toastTimerRef.current) {
            window.clearTimeout(toastTimerRef.current);
          }
          toastTimerRef.current = window.setTimeout(() => {
            setAchievementToast(null);
          }, 4200);
        }
        return res.state;
      });
    },
    []
  );

  // Start new run
  const handleStartGame = useCallback(
    (subId?: SubjectId, clsId?: ClassId) => {
      if (!engineRef.current) return;
      const requestedSub = subId || selectedSubject;
      const chosenSub: SubjectId = unlockedRaces.includes(requestedSub) ? requestedSub : 'human';
      const requestedCls = clsId || selectedClass;
      const chosenCls: ClassId = unlockedClasses.includes(requestedCls) ? requestedCls : 'wizard';
      const usedAdminBypass =
        !publicUnlockedRaces.includes(chosenSub) || !publicUnlockedClasses.includes(chosenCls);
      const bonusShards = getAchievementBonusShards(achievementsState);

      setLevelUpData(null);
      setChestPayload(null);
      setRunSummary(null);
      setShowEncyclopedia(false);
      setShowCharacterSelect(false);
      setShowAchievements(false);
      setShowBlackMarket(false);
      setShowSpiritContracts(false);
      setShowAdminSandbox(false);

      setActiveMode('infinite');
      engineRef.current.isAdminAuthorizedForGod = isAdminAuthorizedForGod;
      engineRef.current.setArena(selectedArenaId);
      engineRef.current.startNewGame(chosenSub, chosenCls, bonusShards, { usedAdminBypass });
      setGameState('playing');
      syncEngineCollections();

      activeRankingSessionRef.current = null;
      const currentUser = auth.currentUser;
      void authorizeMatchStart(currentUser, {
        subjectId: chosenSub,
        classId: chosenCls,
        mode: 'infinite',
      }).then((authRes) => {
        if (!authRes.ok && engineRef.current) {
          setIsAdminAuthorizedForGod(false);
          engineRef.current.revokeAdminAccess(publicUnlockedRaces, publicUnlockedClasses);
          setSelectedSubject((prev) => (publicUnlockedRaces.includes(prev) ? prev : 'human'));
          setSelectedClass((prev) => (publicUnlockedClasses.includes(prev) ? prev : 'wizard'));
          showNotice(authRes.reason || 'Acesso administrativo revogado ou seleção não autorizada.', false);
          return;
        }
        if (
          !usedAdminBypass &&
          currentUser &&
          !currentUser.isAnonymous &&
          currentUser.emailVerified
        ) {
          void createRankingSession(currentUser).then((session) => {
            activeRankingSessionRef.current = session;
          });
        }
      });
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
    cvs.width = window.innerWidth;
    cvs.height = window.innerHeight;
    if (!dungeonCtrlRef.current) {
      dungeonCtrlRef.current = new DungeonCanvasController(cvs, (snap, localId) => {
        setDungeonSnapshot(snap);
        setDungeonLocalPlayerId(localId);
        if (snap.status !== 'playing') {
          document.body.dataset.state = 'gameover';
          if (dungeonResultRecordedRef.current !== snap.runId) {
            dungeonResultRecordedRef.current = snap.runId;
            if (!dungeonUsedAdminBypassRef.current) {
              setDungeonSave((prev) => recordDungeonRunResult(prev, snap, localId));
            }

            const currentUser = auth.currentUser;
            const session = activeRankingSessionRef.current;
            const localP = snap.players.find((p) => p.id === localId) || snap.players[0];
            if (
              !dungeonUsedAdminBypassRef.current &&
              currentUser &&
              !currentUser.isAnonymous &&
              currentUser.emailVerified &&
              session &&
              localP
            ) {
              activeRankingSessionRef.current = null;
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
              const bossesDefeatedCount = Object.values(snap.map.rooms).filter(
                (r) => (r.type === 'boss' || r.type === 'miniboss') && r.cleared
              ).length;

              void submitRankingRun(currentUser, {
                runId: session.runId,
                sessionToken: session.signature,
                issuedAt: session.issuedAt,
                monstersSlain: localP.kills,
                totalDamageDealt: Math.round(localP.damageDealt),
                bestWave: Math.max(1, depth),
                durationSeconds: Math.max(1, Math.round(snap.elapsedTime)),
                mode: 'dungeon',
                matchDetails: {
                  characterClass: localP.archetypeId,
                  subject: localP.subjectId,
                  bossesSlain: bossesDefeatedCount,
                  highestHit: 0,
                  levelReached: localP.level,
                  chestsOpened: 0,
                  deathWavesSurvived: 0,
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
              }).then((res) => {
                if (res.ok && res.entry) {
                  void syncPublicLeaderboardEntry(currentUser, res.entry);
                }
                if (res.progression) {
                  setServerProgression(res.progression);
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
                  }
                }
              });
            }
          }
        }
      });
    }
    return dungeonCtrlRef.current;
  }, [showNotice]);

  const handleStartSoloDungeon = useCallback(
    (config: {
      playerName: string;
      subjectId: SubjectId;
      archetypeId: DungeonArchetypeId;
      regionId: DungeonRegionId;
      difficulty: DungeonDifficultyId;
    }) => {
      const safeSubject: SubjectId = unlockedRaces.includes(config.subjectId)
        ? config.subjectId
        : 'human';
      const safeArchetype: DungeonArchetypeId = unlockedClasses.includes(
        config.archetypeId as ClassId
      )
        ? config.archetypeId
        : 'wizard';
      const usedAdminBypass =
        !publicUnlockedRaces.includes(safeSubject) ||
        !publicUnlockedClasses.includes(safeArchetype as ClassId);
      dungeonUsedAdminBypassRef.current = usedAdminBypass;
      setShowDungeonSetup(false);
      setActiveMode('dungeon');
      setGameState('playing');
      document.body.dataset.state = 'playing';
      dungeonResultRecordedRef.current = null;
      activeRankingSessionRef.current = null;
      const currentUser = auth.currentUser;
      const ctrl = ensureDungeonController();
      ctrl?.startSolo({ ...config, subjectId: safeSubject, archetypeId: safeArchetype });
      void authorizeMatchStart(currentUser, {
        subjectId: safeSubject,
        classId: safeArchetype as ClassId,
        mode: 'dungeon',
      }).then((authRes) => {
        if (!authRes.ok) {
          setIsAdminAuthorizedForGod(false);
          setSelectedSubject((prev) => (publicUnlockedRaces.includes(prev) ? prev : 'human'));
          setSelectedClass((prev) => (publicUnlockedClasses.includes(prev) ? prev : 'wizard'));
          showNotice(authRes.reason || 'Acesso administrativo revogado ou seleção não autorizada.', false);
          return;
        }
        if (
          !usedAdminBypass &&
          currentUser &&
          !currentUser.isAnonymous &&
          currentUser.emailVerified
        ) {
          void createRankingSession(currentUser).then((session) => {
            activeRankingSessionRef.current = session;
          });
        }
      });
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
  }, []);

  const applyScopedStorageForUser = useCallback((uid: string | null | undefined) => {
    setAchievementsStorageScope(uid);
    setDungeonSaveStorageScope(uid);
    setAchievementsState(loadAchievementsState());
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
        setServerProgression(null);
        const guestRaces = getUnlockedRaceIds(buildLocalRaceProgress(loadAchievementsState(), loadDungeonSave()), false);
        const guestClasses = getUnlockedClassIds(buildLocalRaceProgress(loadAchievementsState(), loadDungeonSave()), false);
        engineRef.current?.revokeAdminAccess(guestRaces, guestClasses);
        setSelectedSubject((prev) => (guestRaces.includes(prev) ? prev : 'human'));
        setSelectedClass((prev) => (guestClasses.includes(prev) ? prev : 'wizard'));
        return;
      }

      const [status, progression] = await Promise.all([
        checkServerAdminStatus(user, true),
        !user.isAnonymous && user.emailVerified ? fetchMyRaceProgression(user) : Promise.resolve(null),
      ]);
      if (!active) return;
      setIsAdminAuthorizedForGod(status.authorized);
      if (progression) {
        setServerProgression(progression);
      } else {
        setServerProgression(null);
      }
      if (!status.authorized) {
        setShowAdminSandbox(false);
        const allowedRaces = progression
          ? getUnlockedRaceIds(progression.metrics, false)
          : getUnlockedRaceIds(buildLocalRaceProgress(loadAchievementsState(), loadDungeonSave()), false);
        const allowedClasses = progression
          ? getUnlockedClassIds(progression.metrics, false)
          : getUnlockedClassIds(buildLocalRaceProgress(loadAchievementsState(), loadDungeonSave()), false);
        engineRef.current?.revokeAdminAccess(allowedRaces, allowedClasses);
        setSelectedSubject((prev) => (allowedRaces.includes(prev) ? prev : 'human'));
        setSelectedClass((prev) => (allowedClasses.includes(prev) ? prev : 'wizard'));
      } else if (engineRef.current) {
        engineRef.current.isAdminAuthorizedForGod = true;
      }
    });

    return () => {
      active = false;
      unsubscribe();
      if (authNoticeTimerRef.current) {
        window.clearTimeout(authNoticeTimerRef.current);
      }
    };
  }, [applyScopedStorageForUser]);

  // Continuous runtime revocation check: if admin authorization is revoked externally, expire privileges immediately
  useEffect(() => {
    if (!authUser || !isAdminAuthorizedForGod) return;
    let active = true;
    const verifyLiveAdmin = async () => {
      const status = await checkServerAdminStatus(authUser, true);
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
    }, 30_000);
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
      const [status, progression] = await Promise.all([
        checkServerAdminStatus(user, true),
        !user.isAnonymous && user.emailVerified ? fetchMyRaceProgression(user) : Promise.resolve(null),
      ]);
      setIsAdminAuthorizedForGod(status.authorized);
      setServerProgression(progression);
      if (engineRef.current) {
        engineRef.current.isAdminAuthorizedForGod = status.authorized;
      }
      if (!status.authorized) {
        setShowAdminSandbox(false);
        const allowedRaces = progression
          ? getUnlockedRaceIds(progression.metrics, false)
          : getUnlockedRaceIds(buildLocalRaceProgress(loadAchievementsState(), loadDungeonSave()), false);
        const allowedClasses = progression
          ? getUnlockedClassIds(progression.metrics, false)
          : getUnlockedClassIds(buildLocalRaceProgress(loadAchievementsState(), loadDungeonSave()), false);
        engineRef.current?.revokeAdminAccess(allowedRaces, allowedClasses);
      }
      if (status.authorized) {
        showNotice(`Conta administrativa verificada: ${status.email || user.email}`, true);
      } else {
        showNotice(
          status.reason || 'Conta conectada sem privilégio de evolução Deus dos Guardiões.',
          false
        );
      }
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        showNotice('Não foi possível autenticar com o Google neste momento.', false);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [applyScopedStorageForUser, showNotice]);

  const handleSignOut = useCallback(async () => {
    setAuthLoading(true);
    try {
      await signOutAccount();
      setAuthUser(null);
      setIsAdminAuthorizedForGod(false);
      setShowAdminSandbox(false);
      setServerProgression(null);
      applyScopedStorageForUser(null);
      const guestProgress = buildLocalRaceProgress(loadAchievementsState(), loadDungeonSave());
      const guestRaces = getUnlockedRaceIds(guestProgress, false);
      const guestClasses = getUnlockedClassIds(guestProgress, false);
      engineRef.current?.revokeAdminAccess(guestRaces, guestClasses);
      setSelectedSubject('human');
      setSelectedClass('wizard');
      showNotice('Sessão encerrada.', true);
    } catch {
      showNotice('Erro ao encerrar sessão.', false);
    } finally {
      setAuthLoading(false);
    }
  }, [applyScopedStorageForUser, showNotice]);

  // Pause / Resume
  const handlePause = useCallback(() => {
    if (!engineRef.current || gameState !== 'playing') return;
    engineRef.current.pauseGame();
    syncEngineCollections();
    setGameState('paused');
  }, [gameState, syncEngineCollections]);

  const handleResume = useCallback(() => {
    if (!engineRef.current || gameState !== 'paused') return;
    setShowBlackMarket(false);
    setShowSpiritContracts(false);
    setShowEncyclopedia(false);
    engineRef.current.resumeGame();
    setGameState('playing');
  }, [gameState]);

  const handleAbandon = useCallback(() => {
    if (!engineRef.current) return;
    setShowBlackMarket(false);
    setShowSpiritContracts(false);
    setShowEncyclopedia(false);
    setShowAdminSandbox(false);
    setGameState('title');
    document.body.dataset.state = 'title';
    engineRef.current.gameState = 'title';
  }, []);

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
      engineRef.current.claimChestLoot(item, bonusShards, true);
      setChestPayload(null);
      setGameState('playing');
      syncEngineCollections();
    },
    [chestPayload, syncEngineCollections]
  );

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

  // Sync visual/control settings to engine
  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.showDamageNumbers = showDamageNumbers;
    engineRef.current.screenShakeEnabled = screenShakeEnabled;
    engineRef.current.virtualJoystickEnabled = virtualJoystickEnabled;
  }, [showDamageNumbers, screenShakeEnabled, virtualJoystickEnabled]);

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
      showAchievements ||
      showBlackMarket ||
      showSpiritContracts ||
      showAdminSandbox ||
      showLeaderboard;
  }, [
    activeMode,
    showDungeonSetup,
    showCharacterSelect,
    showEncyclopedia,
    showSettings,
    showAchievements,
    showBlackMarket,
    showSpiritContracts,
    showAdminSandbox,
    showLeaderboard,
  ]);

  // Sync live preview hero on Title canvas whenever selection changes
  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.setPreviewConfig(selectedSubject, selectedClass);
  }, [selectedSubject, selectedClass]);

  // Keep latest modal guards accessible to window keydown listener
  const modalBlocksPauseRef = useRef<boolean>(false);
  useEffect(() => {
    modalBlocksPauseRef.current = Boolean(levelUpData || chestPayload);
  }, [levelUpData, chestPayload]);

  // Mount Game Engine Once and never tear down during state changes
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new GameEngine(canvasRef.current);
    engineRef.current = engine;
    (window as unknown as { __engine?: GameEngine }).__engine = engine;

    engine.setCallbacks({
      onHudUpdate: (snapshot) => {
        setHudSnapshot(snapshot);
        if (snapshot.collectionsVersion !== lastCollectionsVersionRef.current) {
          lastCollectionsVersionRef.current = snapshot.collectionsVersion;
          syncEngineCollections();
        }
      },
      onLevelUpTrigger: (lvl, options) => {
        setLevelUpData({ level: lvl, options });
      },
      onOpenChestTrigger: (payload) => {
        setChestPayload(payload);
      },
      onGameOverTrigger: (summary) => {
        setRunSummary(summary);
        setGameState('gameover');
        if (summary.sandboxTainted || engine.isSandboxTainted) {
          activeRankingSessionRef.current = null;
          return;
        }
        const currentUser = auth.currentUser;
        if (currentUser && currentUser.emailVerified) {
          const latestAch = loadAchievementsState();
          void syncUserProgress(currentUser, {
            bestWave: Math.max(latestAch.metrics.best_wave || 0, summary.waveReached),
            totalKills: Math.max(latestAch.metrics.total_kills || 0, summary.enemiesSlain),
            achievementsUnlocked: latestAch.unlockedIds.length,
          }).catch(() => {
            // Non-fatal progression sync failure
          });

          const session = activeRankingSessionRef.current;
          if (!currentUser.isAnonymous && session) {
            activeRankingSessionRef.current = null;
            void submitRankingRun(currentUser, {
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
            }).then((res) => {
              if (res.ok && res.entry) {
                void syncPublicLeaderboardEntry(currentUser, res.entry);
              }
              if (res.progression) {
                setServerProgression(res.progression);
              }
            });
          } else if (!currentUser.isAnonymous) {
            void syncMyRaceProgression(
              currentUser,
              buildLocalRaceProgress(latestAch, loadDungeonSave())
            ).then((prog) => {
              if (prog) setServerProgression(prog);
            });
          }
        }
      },
      onAchievementMetric: (updates) => {
        if (engine.isSandboxTainted) return;
        handleAchievementUpdates(updates);
      },
      onOpenGrimoireTrigger: () => {
        engine.pauseGame();
        setGameState('paused');
        syncEngineCollections();
        setShowEncyclopedia(true);
      },
      onOpenMarketTrigger: () => {
        engine.pauseGame();
        syncEngineCollections();
        setShowBlackMarket(true);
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
      engine.startNewGame('human', 'wizard', initialShards);
      setGameState('playing');
      syncEngineCollections();
    } else {
      document.body.dataset.state = 'title';
    }

    // Keyboard Shortcuts for Pause
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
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
  }, [handleAchievementUpdates, syncEngineCollections]);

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
    showAchievements ||
    showDungeonSetup ||
    showLeaderboard;

  const dungeonLocalPlayer =
    dungeonSnapshot?.players.find((p) => p.id === dungeonLocalPlayerId) ||
    dungeonSnapshot?.players[0] ||
    null;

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
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[70] pixel-box-gold px-4 py-3 flex items-center gap-3 max-w-md pointer-events-none">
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
      )}

      {/* Admin / Auth Notification Toast */}
      {authNotice && (
        <div
          className={`fixed top-6 right-4 sm:right-6 z-[75] pixel-box px-4 py-3 flex items-center gap-2.5 max-w-sm pointer-events-none ${
            authNotice.ok ? 'border-[#7ac78f]' : 'border-[#ef4444]'
          }`}
        >
          {authNotice.ok ? (
            <ShieldCheck className="w-5 h-5 text-[#7ac78f] shrink-0" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-[#fca5a5] shrink-0" />
          )}
          <span className="font-pixel text-base text-[#e8dcc8] leading-snug">
            {authNotice.text}
          </span>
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
          isModalOpen={anyTitleModalOpen}
          achievementsUnlockedCount={achievementsState.unlockedIds.length}
          achievementsTotalCount={ACHIEVEMENTS.length}
          startingBonusShards={getAchievementBonusShards(achievementsState)}
          dungeonCompletedCount={dungeonSave.expeditionsCompleted}
          authEmail={authUser?.email || null}
          isAdminAuthorizedForGod={isAdminAuthorizedForGod}
          authLoading={authLoading}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onStart={() => handleStartGame()}
          onOpenDungeonSetup={() => setShowDungeonSetup(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenEncyclopedia={() => setShowEncyclopedia(true)}
          onOpenCharacterSelect={() => setShowCharacterSelect(true)}
          onOpenAchievements={() => setShowAchievements(true)}
          onOpenSettings={() => setShowSettings(true)}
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

      <Suspense fallback={null}>
        {/* Global Ranking Modal (Registered Verified Accounts Only) */}
        {showLeaderboard && (
          <LeaderboardModal
            authUser={authUser}
            onSignIn={() => void handleSignIn()}
            onClose={() => setShowLeaderboard(false)}
          />
        )}

        {/* Solo Dungeon Mode Setup Modal */}
        {showDungeonSetup && (
          <DungeonSetupModal
            initialSubject={selectedSubject}
            unlockedRaces={unlockedRaces}
            unlockedClasses={unlockedClasses}
            isAdminAuthorized={isAdminAuthorizedForGod}
            dungeonSave={dungeonSave}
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
            onPause={handlePause}
            onOpenEncyclopedia={() => {
              handlePause();
              setShowEncyclopedia(true);
            }}
            onOpenMarket={openMarketModal}
            onOpenSpiritContracts={openSpiritContractsModal}
            onOpenAdminSandbox={() => void openAdminSandboxModal()}
            onTriggerActiveSkill={() => engineRef.current?.triggerActiveSkill()}
            onEvolveGod={async () => {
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
            }}
          />
        )}

        {/* Level Up Modal */}
        {levelUpData && (
          <LevelUpModal
            level={levelUpData.level}
            options={levelUpData.options}
            onSelect={handleSelectUpgrade}
          />
        )}

        {/* Chest Loot & Divine Artifact Choice Modal */}
        {chestPayload && (
          <ChestModal payload={chestPayload} inventory={inventory} onClaim={handleClaimChest} />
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
              onResume={handleResume}
              onAbandon={handleAbandon}
              onOpenEncyclopedia={() => setShowEncyclopedia(true)}
              onOpenMarket={openMarketModal}
              onOpenSettings={() => setShowSettings(true)}
            />
          )}

        {/* Encyclopedia / Grimoire & Spell Lab Modal */}
        {showEncyclopedia && (
          <EncyclopediaModal
            activeSpells={activeSpells}
            activePassives={activePassives}
            runTime={hudSnapshot.time}
            onClose={() => setShowEncyclopedia(false)}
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
          />
        )}

        {/* Game Over Modal (Infinite Survival) */}
        {gameState === 'gameover' && activeMode === 'infinite' && runSummary && (
          <GameOverModal
            summary={runSummary}
            subject={selectedSubject}
            charClass={selectedClass}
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
              onTriggerSkill={() => dungeonCtrlRef.current?.triggerSkill()}
              onInteract={() => dungeonCtrlRef.current?.interact()}
              onUseConsumable={(idx) => dungeonCtrlRef.current?.useConsumable(idx)}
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
      </Suspense>
    </div>
  );
}
