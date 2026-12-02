import { ClassEvolutionId, DungeonPermanentSave, DungeonRegionId, DungeonRunSnapshot } from './types';

const STORAGE_KEY_BASE = 'dark_abyss_dungeon_save_v1';
let currentDungeonSaveScope = 'guest';

export function setDungeonSaveStorageScope(uid: string | null | undefined): void {
  const clean = typeof uid === 'string' ? uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) : '';
  currentDungeonSaveScope = clean ? `uid_${clean}` : 'guest';
}

function getScopedDungeonStorageKey(): string {
  return `${STORAGE_KEY_BASE}_${currentDungeonSaveScope}`;
}

export function createEmptyDungeonSave(): DungeonPermanentSave {
  return {
    version: 1,
    expeditionsCompleted: 0,
    expeditionsAttempted: 0,
    regionsCleared: [],
    discoveredEvolutions: [],
    discoveredRelics: [],
    bossesDefeated: [],
    bestSoloScore: 0,
    bestCoopScore: 0,
  };
}

export function loadDungeonSave(): DungeonPermanentSave {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createEmptyDungeonSave();
    }
    const raw = window.localStorage.getItem(getScopedDungeonStorageKey());
    if (!raw) return createEmptyDungeonSave();
    const parsed = JSON.parse(raw) as Partial<DungeonPermanentSave>;
    return {
      ...createEmptyDungeonSave(),
      ...parsed,
      regionsCleared: Array.isArray(parsed.regionsCleared) ? parsed.regionsCleared : [],
      discoveredEvolutions: Array.isArray(parsed.discoveredEvolutions) ? parsed.discoveredEvolutions : [],
      discoveredRelics: Array.isArray(parsed.discoveredRelics) ? parsed.discoveredRelics : [],
      bossesDefeated: Array.isArray(parsed.bossesDefeated) ? parsed.bossesDefeated : [],
    };
  } catch {
    return createEmptyDungeonSave();
  }
}

export function saveDungeonProgress(save: DungeonPermanentSave): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(getScopedDungeonStorageKey(), JSON.stringify(save));
  } catch {
    // non-fatal storage error
  }
}

export function recordDungeonRunResult(
  prev: DungeonPermanentSave,
  snapshot: DungeonRunSnapshot,
  localPlayerId: string
): DungeonPermanentSave {
  const me = snapshot.players.find((p) => p.id === localPlayerId) || snapshot.players[0];
  const score = me ? me.kills * 15 + Math.round(me.damageDealt * 0.2) + (snapshot.status === 'victory' ? 500 : 0) : 0;

  const regions = new Set<DungeonRegionId>(prev.regionsCleared);
  const evolutions = new Set<ClassEvolutionId>(prev.discoveredEvolutions);
  const relics = new Set<string>(prev.discoveredRelics);
  const bosses = new Set<string>(prev.bossesDefeated);

  if (snapshot.status === 'victory') {
    regions.add(snapshot.regionId);
    bosses.add(snapshot.regionId);
  }
  if (me?.evolutionId) {
    evolutions.add(me.evolutionId);
  }
  for (const r of me?.relics || []) {
    relics.add(r.id);
  }

  const next: DungeonPermanentSave = {
    version: 1,
    expeditionsCompleted: prev.expeditionsCompleted + (snapshot.status === 'victory' ? 1 : 0),
    expeditionsAttempted: prev.expeditionsAttempted + 1,
    regionsCleared: [...regions],
    discoveredEvolutions: [...evolutions],
    discoveredRelics: [...relics],
    bossesDefeated: [...bosses],
    bestSoloScore:
      snapshot.sessionMode === 'solo' ? Math.max(prev.bestSoloScore, score) : prev.bestSoloScore,
    bestCoopScore:
      snapshot.sessionMode === 'coop' ? Math.max(prev.bestCoopScore, score) : prev.bestCoopScore,
  };
  saveDungeonProgress(next);
  return next;
}
