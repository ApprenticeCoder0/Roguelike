import { EnemyTier, EnemyArchetype } from './types';

export type EnemyType = EnemyArchetype;

/**
 * Global EnemyScaleManager (Magic Survival Pixel Art Roguelite)
 * Enforces strict, non-negotiable scale multipliers relative to Player reference body size (32px),
 * strictly decoupled from physics hitboxes and collision radii to guarantee smooth performance and fair gameplay.
 *
 * User Defined Scale Tiers:
 * - Normal: 95% of player (~30.4px)
 * - Elite: 130% of player (~41.6px)
 * - Miniboss: 250% of player (~80px)
 * - Boss: 400% of player (~128px)
 */
export class EnemyScaleManager {
  public static readonly PLAYER_BODY_REF_SIZE = 32;

  private static readonly SCALE_MULTIPLIERS: Record<EnemyTier, number> = {
    normal: 0.95,
    elite: 1.30,
    miniboss: 2.50,
    boss: 4.00,
  };

  private static readonly COLLISION_RADII: Record<EnemyTier, number> = {
    normal: 11,
    elite: 16,
    miniboss: 24,
    boss: 30,
  };

  public static getScaleMultiplier(tier: EnemyTier = 'normal'): number {
    return this.SCALE_MULTIPLIERS[tier] ?? 0.95;
  }

  public static getVisualDimensions(type: EnemyType, tier: EnemyTier = 'normal'): { width: number; height: number } {
    const mult = this.getScaleMultiplier(tier);
    let width = Math.round(this.PLAYER_BODY_REF_SIZE * mult);
    let height = Math.round(this.PLAYER_BODY_REF_SIZE * mult);

    if (
      type === 'stalker' ||
      type === 'rift_hunter' ||
      type === 'soul_drainer' ||
      type === 'fallen_acolyte' ||
      type === 'star_wraith' ||
      type === 'thorn_stalker' ||
      type === 'umbral_reaver' ||
      type === 'void_eye'
    ) {
      height = Math.round(height * 1.18);
    } else if (
      type === 'bulwark' ||
      type === 'goliath' ||
      type === 'chrono_gear' ||
      type === 'brood_weaver' ||
      type === 'slag_titan' ||
      type === 'dread_sentinel'
    ) {
      width = Math.round(width * 1.08);
    }

    return { width, height };
  }

  public static getCollisionRadius(type: EnemyType, tier: EnemyTier = 'normal'): number {
    if (tier === 'boss') return this.COLLISION_RADII.boss;
    if (tier === 'miniboss' || type === 'goliath') return this.COLLISION_RADII.miniboss;
    if (tier === 'elite' || type === 'elite') return this.COLLISION_RADII.elite;

    if (
      type === 'bulwark' ||
      type === 'frost_sentinel' ||
      type === 'chrono_gear' ||
      type === 'slag_titan' ||
      type === 'dread_sentinel'
    ) {
      return 14;
    }
    if (
      type === 'stalker' ||
      type === 'spitter' ||
      type === 'artillery' ||
      type === 'summoner' ||
      type === 'fallen_acolyte' ||
      type === 'brood_weaver' ||
      type === 'thorn_stalker' ||
      type === 'umbral_reaver' ||
      type === 'void_eye'
    ) {
      return 12;
    }
    return this.COLLISION_RADII.normal;
  }

  public static getAuraRadius(tier: EnemyTier): number {
    const mult = this.getScaleMultiplier(tier);
    const baseW = this.PLAYER_BODY_REF_SIZE * mult;
    if (tier === 'boss') return Math.round(baseW * 0.75);
    if (tier === 'miniboss') return Math.round(baseW * 0.65);
    if (tier === 'elite') return Math.round(baseW * 0.55);
    return 0;
  }

  public static getHealthBarConfig(tier: EnemyTier): { barW: number; barH: number; yOffset: number } {
    switch (tier) {
      case 'boss':
        return { barW: 72, barH: 7, yOffset: 72 };
      case 'miniboss':
        return { barW: 46, barH: 5, yOffset: 48 };
      case 'elite':
        return { barW: 34, barH: 4, yOffset: 28 };
      default:
        return { barW: 24, barH: 3, yOffset: 18 };
    }
  }
}
