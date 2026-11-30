import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ShieldAlert, ShieldCheck, Trophy } from 'lucide-react';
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
  auth,
  checkServerAdminStatus,
  requestAdminSandboxAuthorization,
  requestGodEvolutionAuthorization,
  signInWithGoogleAccount,
  signOutAccount,
  syncUserProgress,
} from './firebase';
import {
  ACHIEVEMENTS,
  AchievementDefinition,
  getAchievementBonusShards,
  loadAchievementsState,
  PersistentAchievementsState,
  saveAchievementsState,
  trackAchievementProgress,
} from './game/achievements';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { PauseModal } from './components/PauseModal';
import { LevelUpModal } from './components/LevelUpModal';
import { EncyclopediaModal } from './components/EncyclopediaModal';
import { ChestModal } from './components/ChestModal';
import { BlackMarketModal } from './components/BlackMarketModal';
import { AchievementsModal } from './components/AchievementsModal';
import { SpiritContractsModal } from './components/SpiritContractsModal';
import { GameOverModal } from './components/GameOverModal';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { SettingsModal } from './components/SettingsModal';
import { AdminTestModal } from './components/AdminTestModal';
import type { InfiniteArenaId } from './game/arenas';
import type {
  CoopLobbyRoomState,
  DungeonArchetypeId,
  DungeonDifficultyId,
  DungeonPermanentSave,
  DungeonRegionId,
  DungeonRunSnapshot,
  GameMode,
} from './game/dungeon/types';
import { CoopSocketClient, DungeonCanvasController } from './game/dungeon/coopClient';
import { loadDungeonSave, recordDungeonRunResult } from './game/dungeon/save';
import { DungeonSetupModal } from './components/dungeon/DungeonSetupModal';
import { CoopLobbyModal } from './components/dungeon/CoopLobbyModal';
import { DungeonHUD } from './components/dungeon/DungeonHUD';
import {
  AscensionModal,
  DungeonChestModal,
  DungeonEndModal,
  DungeonLevelUpModal,
  DungeonRoomInteractionModal,
} from './components/dungeon/DungeonModals';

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
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const dungeonCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dungeonCtrlRef = useRef<DungeonCanvasController | null>(null);
  const coopClientRef = useRef<CoopSocketClient | null>(null);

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

  // Dungeon Expedition State
  const [showDungeonSetup, setShowDungeonSetup] = useState<boolean>(false);
  const [coopLobby, setCoopLobby] = useState<CoopLobbyRoomState | null>(null);
  const [coopLocalPlayerId, setCoopLocalPlayerId] = useState<string>('');
  const [dungeonSnapshot, setDungeonSnapshot] = useState<DungeonRunSnapshot | null>(null);
  const [dungeonLocalPlayerId, setDungeonLocalPlayerId] = useState<string>('solo_player');
  const [dungeonSave, setDungeonSave] = useState<DungeonPermanentSave>(() => loadDungeonSave());
  const dungeonResultRecordedRef = useRef<string | null>(null);

  const [showDamageNumbers, setShowDamageNumbers] = useState<boolean>(true);
  const [screenShakeEnabled, setScreenShakeEnabled] = useState<boolean>(true);
  const [virtualJoystickEnabled, setVirtualJoystickEnabled] = useState<boolean>(true);

  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('human');
  const [selectedClass, setSelectedClass] = useState<ClassId>('wizard');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [isAdminAuthorizedForGod, setIsAdminAuthorizedForGod] = useState<boolean>(false);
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
      const chosenSub = subId || selectedSubject;
      const chosenCls = clsId || selectedClass;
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
      engineRef.current.startNewGame(chosenSub, chosenCls, bonusShards);
      setGameState('playing');
      syncEngineCollections();
    },
    [selectedSubject, selectedClass, selectedArenaId, achievementsState, isAdminAuthorizedForGod, syncEngineCollections]
  );

  // Ensure Dungeon canvas controller tracks window size when active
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
            setDungeonSave((prev) => recordDungeonRunResult(prev, snap, localId));
          }
        }
      });
    }
    return dungeonCtrlRef.current;
  }, []);

  const ensureCoopClient = useCallback(async () => {
    if (!coopClientRef.current) {
      coopClientRef.current = new CoopSocketClient({
        onWelcome: (pid) => {
          setCoopLocalPlayerId(pid);
        },
        onLobbyUpdate: (lobby) => {
          setCoopLobby(lobby);
          if (lobby?.started && coopClientRef.current) {
            setShowDungeonSetup(false);
            setActiveMode('dungeon');
            setGameState('playing');
            document.body.dataset.state = 'playing';
            dungeonResultRecordedRef.current = null;
            const ctrl = ensureDungeonController();
            ctrl?.attachCoop(coopClientRef.current);
          }
        },
        onSnapshot: (snap, localId) => {
          setDungeonSnapshot(snap);
          setDungeonLocalPlayerId(localId);
          if (snap.status !== 'playing') {
            document.body.dataset.state = 'gameover';
            if (dungeonResultRecordedRef.current !== snap.runId) {
              dungeonResultRecordedRef.current = snap.runId;
              setDungeonSave((prev) => recordDungeonRunResult(prev, snap, localId));
            }
          }
        },
        onError: (msg) => showNotice(msg, false),
        onNotice: (msg, ok) => showNotice(msg, ok),
      });
    }
    await coopClientRef.current.connect();
    return coopClientRef.current;
  }, [ensureDungeonController, showNotice]);

  const handleStartSoloDungeon = useCallback(
    (config: {
      playerName: string;
      subjectId: SubjectId;
      archetypeId: DungeonArchetypeId;
      regionId: DungeonRegionId;
      difficulty: DungeonDifficultyId;
    }) => {
      setShowDungeonSetup(false);
      setCoopLobby(null);
      setActiveMode('dungeon');
      setGameState('playing');
      document.body.dataset.state = 'playing';
      dungeonResultRecordedRef.current = null;
      const ctrl = ensureDungeonController();
      ctrl?.startSolo(config);
    },
    [ensureDungeonController]
  );

  const handleCreateCoopRoom = useCallback(
    async (config: {
      playerName: string;
      subjectId: SubjectId;
      archetypeId: DungeonArchetypeId;
      regionId: DungeonRegionId;
      difficulty: DungeonDifficultyId;
    }) => {
      try {
        const client = await ensureCoopClient();
        client.createRoom({
          name: config.playerName,
          subjectId: config.subjectId,
          archetypeId: config.archetypeId,
          regionId: config.regionId,
          difficulty: config.difficulty,
        });
      } catch {
        showNotice('Falha ao conectar ao servidor Co-op.', false);
      }
    },
    [ensureCoopClient, showNotice]
  );

  const handleJoinCoopRoom = useCallback(
    async (config: {
      roomCode: string;
      playerName: string;
      subjectId: SubjectId;
      archetypeId: DungeonArchetypeId;
    }) => {
      try {
        const client = await ensureCoopClient();
        client.joinRoom({
          roomCode: config.roomCode,
          name: config.playerName,
          subjectId: config.subjectId,
          archetypeId: config.archetypeId,
        });
      } catch {
        showNotice('Falha ao conectar à sala Co-op.', false);
      }
    },
    [ensureCoopClient, showNotice]
  );

  const handleExitDungeon = useCallback(() => {
    dungeonCtrlRef.current?.destroy();
    dungeonCtrlRef.current = null;
    coopClientRef.current?.leaveRoom();
    setCoopLobby(null);
    setDungeonSnapshot(null);
    setActiveMode('infinite');
    setGameState('title');
    document.body.dataset.state = 'title';
    if (engineRef.current) {
      engineRef.current.gameState = 'title';
    }
  }, []);

  // Firebase Auth & Server-side Admin Verification
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setAuthUser(user);
      if (!user) {
        setIsAdminAuthorizedForGod(false);
        if (engineRef.current) {
          engineRef.current.isAdminAuthorizedForGod = false;
        }
        setSelectedClass((prev) => (prev === 'god_of_guardians' ? 'sky' : prev));
        return;
      }

      const status = await checkServerAdminStatus(user);
      if (!active) return;
      setIsAdminAuthorizedForGod(status.authorized);
      if (engineRef.current) {
        engineRef.current.isAdminAuthorizedForGod = status.authorized;
      }
      if (!status.authorized) {
        setSelectedClass((prev) => (prev === 'god_of_guardians' ? 'sky' : prev));
      }
    });

    return () => {
      active = false;
      unsubscribe();
      if (authNoticeTimerRef.current) {
        window.clearTimeout(authNoticeTimerRef.current);
      }
    };
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthLoading(true);
    try {
      const user = await signInWithGoogleAccount();
      setAuthUser(user);
      const status = await checkServerAdminStatus(user);
      setIsAdminAuthorizedForGod(status.authorized);
      if (engineRef.current) {
        engineRef.current.isAdminAuthorizedForGod = status.authorized;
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
  }, [showNotice]);

  const handleSignOut = useCallback(async () => {
    setAuthLoading(true);
    try {
      await signOutAccount();
      setAuthUser(null);
      setIsAdminAuthorizedForGod(false);
      if (engineRef.current) {
        engineRef.current.isAdminAuthorizedForGod = false;
      }
      setSelectedClass((prev) => (prev === 'god_of_guardians' ? 'sky' : prev));
      showNotice('Sessão encerrada.', true);
    } catch {
      showNotice('Erro ao encerrar sessão.', false);
    } finally {
      setAuthLoading(false);
    }
  }, [showNotice]);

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

  // Pause background canvas redraws while an opaque modal covers the viewport or Dungeon mode is active
  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.pauseBackgroundRender =
      activeMode === 'dungeon' ||
      showDungeonSetup ||
      Boolean(coopLobby) ||
      showCharacterSelect ||
      showEncyclopedia ||
      showSettings ||
      showAchievements ||
      showBlackMarket ||
      showSpiritContracts ||
      showAdminSandbox;
  }, [
    activeMode,
    showDungeonSetup,
    coopLobby,
    showCharacterSelect,
    showEncyclopedia,
    showSettings,
    showAchievements,
    showBlackMarket,
    showSpiritContracts,
    showAdminSandbox,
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
        syncEngineCollections();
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
        }
      },
      onAchievementMetric: handleAchievementUpdates,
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

    // Check ?autostart=1 support
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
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
    Boolean(coopLobby);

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
          onOpenEncyclopedia={() => setShowEncyclopedia(true)}
          onOpenCharacterSelect={() => setShowCharacterSelect(true)}
          onOpenAchievements={() => setShowAchievements(true)}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {/* Dungeon Mode Setup Modal (Solo & Co-op Creation/Join) */}
      {showDungeonSetup && !coopLobby && (
        <DungeonSetupModal
          initialSubject={selectedSubject}
          dungeonSave={dungeonSave}
          onStartSolo={handleStartSoloDungeon}
          onCreateCoopRoom={(cfg) => void handleCreateCoopRoom(cfg)}
          onJoinCoopRoom={(cfg) => void handleJoinCoopRoom(cfg)}
          onClose={() => setShowDungeonSetup(false)}
        />
      )}

      {/* Co-op Online Lobby Modal */}
      {coopLobby && !coopLobby.started && (
        <CoopLobbyModal
          lobby={coopLobby}
          localPlayerId={coopLocalPlayerId}
          onUpdateMember={(patch) => coopClientRef.current?.updateMember(patch)}
          onUpdateRoomConfig={(reg, diff) => coopClientRef.current?.updateRoomConfig(reg, diff)}
          onStartExpedition={() => coopClientRef.current?.startExpedition()}
          onLeave={() => {
            coopClientRef.current?.leaveRoom();
            setCoopLobby(null);
          }}
        />
      )}

      {/* Character & Class Vessel Selection Modal */}
      {showCharacterSelect && (
        <CharacterSelectModal
          currentSubject={selectedSubject}
          currentClass={selectedClass}
          isAdminAuthorizedForGod={isAdminAuthorizedForGod}
          onConfirm={(subId, clsId) => {
            setSelectedSubject(subId);
            setSelectedClass(clsId);
            engineRef.current?.setPreviewConfig(subId, clsId);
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
      {chestPayload && <ChestModal payload={chestPayload} onClaim={handleClaimChest} />}

      {/* Black Market Merchant Modal */}
      {showBlackMarket && (
        <BlackMarketModal
          inventory={inventory}
          abyssalShards={hudSnapshot.abyssalShards}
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

      {/* Dungeon Mode HUD & Individual Per-Player Modals */}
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
    </div>
  );
}
