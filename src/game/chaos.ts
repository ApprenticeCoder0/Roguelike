import type { Enemy } from './types';

export const CHAOS_SURGE_WAVE_INTERVAL = 5;
export const CHAOS_SURGE_MIN_FACTOR = 1.12;
export const CHAOS_SURGE_MAX_FACTOR = 1.44;

/**
 * Deterministic Mulberry32 PRNG seeded once per CHAOS match.
 */
export function createMulberry32(seed: number): () => number {
  let state = (seed >>> 0) || 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Rolls a bounded, slightly damped per-milestone enemy HP multiplier for CHAOS waves (W5, W10, W15...).
 * Ensures intense escalation while guaranteeing finite, balanced numbers into late game.
 */
export function rollChaosWaveHpFactor(rng: () => number, surgeStage: number): number {
  const sample = Math.max(0, Math.min(0.999999, Number(rng()) || 0));
  const stage = Math.max(1, Math.floor(surgeStage));
  const rawFactor = 1.18 + sample * 0.26; // [1.18, 1.44)
  const damping = 1 / (1 + Math.max(0, stage - 3) * 0.06);
  const damped = 1 + (rawFactor - 1) * damping;
  const clamped = Math.max(CHAOS_SURGE_MIN_FACTOR, Math.min(CHAOS_SURGE_MAX_FACTOR, damped));
  return Math.round(clamped * 1000) / 1000;
}

/**
 * Applies a CHAOS milestone HP surge proportionally to a living enemy at most once per stage.
 */
export function applyChaosWaveHpScalingToEnemy(
  enemy: Pick<Enemy, 'hp' | 'maxHp' | 'chaosScaledStage'>,
  factor: number,
  stage: number
): boolean {
  if ((enemy.chaosScaledStage ?? 0) >= stage) {
    return false;
  }
  const safeFactor = Math.max(1, factor);
  const oldMaxHp = Math.max(1, enemy.maxHp);
  const ratio = Math.max(0, Math.min(1, enemy.hp / oldMaxHp));
  const nextMaxHp = Math.max(1, Math.round(oldMaxHp * safeFactor));
  const nextHp =
    enemy.hp <= 0
      ? 0
      : Math.max(1, Math.min(nextMaxHp, Math.round(ratio * nextMaxHp)));

  enemy.maxHp = nextMaxHp;
  enemy.hp = nextHp;
  enemy.chaosScaledStage = stage;
  return true;
}
