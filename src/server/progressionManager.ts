import fs from 'node:fs';
import path from 'node:path';
import type { ClassId, SubjectId } from '../game/types.ts';
import {
  EMPTY_RACE_PROGRESS,
  evaluateAllClasses,
  evaluateAllRaces,
  evaluateClassUnlock,
  evaluateRaceUnlock,
  getUnlockedClassIds,
  getUnlockedRaceIds,
  isAdminOnlyClass,
  isProgressionLockedClass,
  isSuperiorRace,
  mergeRaceProgressMax,
  sanitizeRaceProgressSnapshot,
  type EvaluatedClassStatus,
  type EvaluatedRaceStatus,
  type RaceProgressSnapshot,
} from '../game/raceProgression.ts';

export interface StoredUserProgression {
  uid: string;
  metrics: RaceProgressSnapshot;
  unlockedRaces: SubjectId[];
  unlockedClasses?: ClassId[];
  updatedAt: string;
}

export interface ProgressionSyncResult {
  isAdmin: boolean;
  metrics: RaceProgressSnapshot;
  unlockedRaces: SubjectId[];
  unlockedClasses: ClassId[];
  newlyUnlocked: SubjectId[];
  newlyUnlockedClasses: ClassId[];
  races: Record<SubjectId, EvaluatedRaceStatus>;
  classes: Record<ClassId, EvaluatedClassStatus>;
  updatedAt: string;
}

export function isPlausibleInfiniteWaveDuration(wave: number, survivalSeconds: number): boolean {
  if (!Number.isFinite(wave) || !Number.isFinite(survivalSeconds)) return false;
  if (wave < 10) return true;
  if (survivalSeconds <= 0) return false;
  return survivalSeconds >= (wave - 1) * 18;
}

export class UserProgressionManager {
  private records = new Map<string, StoredUserProgression>();
  private storePath: string | null;

  constructor(options?: { storePath?: string | null }) {
    this.storePath =
      options?.storePath === undefined
        ? path.resolve(process.cwd(), '.data', 'progression-store.json')
        : options.storePath;
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!this.storePath) return;
    try {
      if (!fs.existsSync(this.storePath)) return;
      const raw = fs.readFileSync(this.storePath, 'utf8');
      const parsed = JSON.parse(raw) as StoredUserProgression[];
      if (!Array.isArray(parsed)) return;
      let sanitizedOnDisk = false;
      for (const row of parsed) {
        if (!row || typeof row.uid !== 'string' || !row.uid.trim()) continue;
        const metrics = sanitizeRaceProgressSnapshot(row.metrics);
        if (metrics.bestWave >= 10 && !isPlausibleInfiniteWaveDuration(metrics.bestWave, metrics.bestSurvivalSeconds)) {
          metrics.bestWave = Math.max(1, Math.floor(metrics.bestSurvivalSeconds / 25) + 1);
          sanitizedOnDisk = true;
        }
        const unlockedRaces = getUnlockedRaceIds(metrics, false);
        const unlockedClasses = getUnlockedClassIds(metrics, false);
        this.records.set(row.uid, {
          uid: row.uid,
          metrics,
          unlockedRaces,
          unlockedClasses,
          updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : new Date().toISOString(),
        });
      }
      if (sanitizedOnDisk) {
        this.saveToDisk();
      }
    } catch {
      // Ignore corrupt progression store file
    }
  }

  private saveToDisk(): void {
    if (!this.storePath) return;
    try {
      const dir = path.dirname(this.storePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data = JSON.stringify(Array.from(this.records.values()), null, 2);
      const tmpPath = `${this.storePath}.tmp`;
      fs.writeFileSync(tmpPath, data, 'utf8');
      fs.renameSync(tmpPath, this.storePath);
    } catch {
      // Non-fatal persistence warning
    }
  }

  public getUserProgression(
    uid: string,
    isAdmin: boolean = false,
    unlockedAchievementIds?: readonly string[]
  ): ProgressionSyncResult {
    const existing = this.records.get(uid);
    const metrics = existing ? existing.metrics : { ...EMPTY_RACE_PROGRESS };
    const unlockedRaces = getUnlockedRaceIds(metrics, isAdmin, unlockedAchievementIds);
    const unlockedClasses = getUnlockedClassIds(metrics, isAdmin, unlockedAchievementIds);
    return {
      isAdmin,
      metrics,
      unlockedRaces,
      unlockedClasses,
      newlyUnlocked: [],
      newlyUnlockedClasses: [],
      races: evaluateAllRaces(metrics, unlockedAchievementIds),
      classes: evaluateAllClasses(metrics, isAdmin, unlockedAchievementIds),
      updatedAt: existing?.updatedAt || new Date().toISOString(),
    };
  }

  public isRaceAllowedForUser(
    uid: string | null | undefined,
    subjectId: SubjectId,
    isAdmin: boolean = false,
    unlockedAchievementIds?: readonly string[]
  ): boolean {
    if (isAdmin) return true;
    if (!isSuperiorRace(subjectId)) return true;
    if (!uid) return false;
    const existing = this.records.get(uid);
    const metrics = existing ? existing.metrics : EMPTY_RACE_PROGRESS;
    return evaluateRaceUnlock(subjectId, metrics, unlockedAchievementIds).unlocked;
  }

  public isClassAllowedForUser(
    uid: string | null | undefined,
    classId: ClassId,
    isAdmin: boolean = false,
    unlockedAchievementIds?: readonly string[]
  ): boolean {
    if (isAdmin) return true;
    if (isAdminOnlyClass(classId)) return false;
    if (!isProgressionLockedClass(classId)) return true;
    if (!uid) return false;
    const existing = this.records.get(uid);
    const metrics = existing ? existing.metrics : EMPTY_RACE_PROGRESS;
    return evaluateClassUnlock(classId, metrics, false, unlockedAchievementIds).unlocked;
  }

  /**
   * Merges incoming verified account metrics monotonically (max per milestone metric),
   * and derives unlocked Superior Races & Classes strictly server-side from those verified metrics.
   * Client-claimed unlock booleans are never accepted.
   */
  public syncVerifiedMetrics(
    uid: string,
    incoming: Partial<RaceProgressSnapshot>,
    isAdmin: boolean = false,
    unlockedAchievementIds?: readonly string[]
  ): ProgressionSyncResult {
    const prev = this.records.get(uid);
    const prevUnlockedRaces = new Set<SubjectId>(
      prev ? prev.unlockedRaces : getUnlockedRaceIds(EMPTY_RACE_PROGRESS, false, unlockedAchievementIds)
    );
    const prevUnlockedClasses = new Set<ClassId>(
      prev?.unlockedClasses
        ? prev.unlockedClasses
        : getUnlockedClassIds(EMPTY_RACE_PROGRESS, false, unlockedAchievementIds)
    );
    const prevMetrics = prev ? prev.metrics : EMPTY_RACE_PROGRESS;
    const incomingSanitized = sanitizeRaceProgressSnapshot(incoming);
    if (
      incomingSanitized.bestWave >= 10 &&
      incomingSanitized.bestSurvivalSeconds > 0 &&
      !isPlausibleInfiniteWaveDuration(incomingSanitized.bestWave, incomingSanitized.bestSurvivalSeconds)
    ) {
      incomingSanitized.bestWave = Math.max(
        prevMetrics.bestWave,
        Math.floor(incomingSanitized.bestSurvivalSeconds / 25) + 1
      );
    }
    const nextMetrics = mergeRaceProgressMax(prevMetrics, incomingSanitized);

    const persistedRaces = getUnlockedRaceIds(nextMetrics, false, unlockedAchievementIds);
    const persistedClasses = getUnlockedClassIds(nextMetrics, false, unlockedAchievementIds);
    const newlyUnlocked = persistedRaces.filter((id) => !prevUnlockedRaces.has(id));
    const newlyUnlockedClasses = persistedClasses.filter((id) => !prevUnlockedClasses.has(id));
    const nowIso = new Date().toISOString();

    this.records.set(uid, {
      uid,
      metrics: nextMetrics,
      unlockedRaces: persistedRaces,
      unlockedClasses: persistedClasses,
      updatedAt: nowIso,
    });
    this.saveToDisk();

    return {
      isAdmin,
      metrics: nextMetrics,
      unlockedRaces: getUnlockedRaceIds(nextMetrics, isAdmin, unlockedAchievementIds),
      unlockedClasses: getUnlockedClassIds(nextMetrics, isAdmin, unlockedAchievementIds),
      newlyUnlocked,
      newlyUnlockedClasses,
      races: evaluateAllRaces(nextMetrics, unlockedAchievementIds),
      classes: evaluateAllClasses(nextMetrics, isAdmin, unlockedAchievementIds),
      updatedAt: nowIso,
    };
  }

  /**
   * Applies authoritative increments & peaks from a verified match submission.
   */
  public recordMatchOutcome(
    uid: string,
    outcome: {
      waveReached: number;
      monstersSlainAdd: number;
      bossesSlainAdd: number;
      durationSeconds: number;
      fusionsForgedAdd: number;
      chestsOpenedAdd: number;
      deathWavesSurvivedAdd: number;
      dungeonClearsAdd?: number;
      achievementsUnlocked?: number;
    },
    isAdmin: boolean = false,
    unlockedAchievementIds?: readonly string[]
  ): ProgressionSyncResult {
    const prev = this.records.get(uid);
    const prevUnlockedRaces = new Set<SubjectId>(
      prev ? prev.unlockedRaces : getUnlockedRaceIds(EMPTY_RACE_PROGRESS, false, unlockedAchievementIds)
    );
    const prevUnlockedClasses = new Set<ClassId>(
      prev?.unlockedClasses
        ? prev.unlockedClasses
        : getUnlockedClassIds(EMPTY_RACE_PROGRESS, false, unlockedAchievementIds)
    );
    const base = prev ? prev.metrics : EMPTY_RACE_PROGRESS;

    const merged = mergeRaceProgressMax(base, {
      bestWave: Math.max(base.bestWave, Math.floor(outcome.waveReached || 0)),
      totalKills: base.totalKills + Math.max(0, Math.floor(outcome.monstersSlainAdd || 0)),
      bossesSlain: base.bossesSlain + Math.max(0, Math.floor(outcome.bossesSlainAdd || 0)),
      bestSurvivalSeconds: Math.max(
        base.bestSurvivalSeconds,
        Math.floor(outcome.durationSeconds || 0)
      ),
      fusionsForged: base.fusionsForged + Math.max(0, Math.floor(outcome.fusionsForgedAdd || 0)),
      totalChests: base.totalChests + Math.max(0, Math.floor(outcome.chestsOpenedAdd || 0)),
      deathWavesSurvived:
        base.deathWavesSurvived + Math.max(0, Math.floor(outcome.deathWavesSurvivedAdd || 0)),
      dungeonClears: base.dungeonClears + Math.max(0, Math.floor(outcome.dungeonClearsAdd || 0)),
      achievementsUnlocked: Math.max(
        base.achievementsUnlocked,
        Math.floor(outcome.achievementsUnlocked || 0)
      ),
    });

    const persistedRaces = getUnlockedRaceIds(merged, false, unlockedAchievementIds);
    const persistedClasses = getUnlockedClassIds(merged, false, unlockedAchievementIds);
    const newlyUnlocked = persistedRaces.filter((id) => !prevUnlockedRaces.has(id));
    const newlyUnlockedClasses = persistedClasses.filter((id) => !prevUnlockedClasses.has(id));
    const nowIso = new Date().toISOString();

    this.records.set(uid, {
      uid,
      metrics: merged,
      unlockedRaces: persistedRaces,
      unlockedClasses: persistedClasses,
      updatedAt: nowIso,
    });
    this.saveToDisk();

    return {
      isAdmin,
      metrics: merged,
      unlockedRaces: getUnlockedRaceIds(merged, isAdmin, unlockedAchievementIds),
      unlockedClasses: getUnlockedClassIds(merged, isAdmin, unlockedAchievementIds),
      newlyUnlocked,
      newlyUnlockedClasses,
      races: evaluateAllRaces(merged, unlockedAchievementIds),
      classes: evaluateAllClasses(merged, isAdmin, unlockedAchievementIds),
      updatedAt: nowIso,
    };
  }
}

