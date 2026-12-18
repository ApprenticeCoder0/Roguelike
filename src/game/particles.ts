/**
 * High-performance Object-Pooled Particle System for Magic Survival
 * Pre-allocates memory to eliminate Garbage Collection lag spikes during heavy horde combat.
 */

export type ParticleType =
  | 'spark'
  | 'smoke'
  | 'fire_ember'
  | 'frost_flake'
  | 'electric_arc'
  | 'void_mote'
  | 'ink_splatter'
  | 'shockwave_ring'
  | 'star_glint'
  | 'heal_wisp';

export type SpellImpactElement =
  | 'fire'
  | 'frost'
  | 'arcane'
  | 'electric'
  | 'wind'
  | 'cosmic'
  | 'water';

export interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  startSize: number;
  color: string;
  glowColor?: string;
  alpha: number;
  life: number;
  maxLife: number;
  type: ParticleType;
  rotation: number;
  rotSpeed: number;
}

export class ParticleSystem {
  private poolSize: number;
  private pool: PooledParticle[];
  private nextFreeIdx: number = 0;
  private impactBurstsThisFrame: number = 0;
  private maxImpactBurstsPerFrame: number = 22;
  private trailEmitProbability: number = 1.0;
  private deathBurstScale: number = 1.0;

  public setQualityBudget(budget: {
    maxImpactBurstsPerFrame: number;
    trailEmitProbability: number;
    deathBurstScale: number;
  }): void {
    this.maxImpactBurstsPerFrame = Math.max(4, Math.round(budget.maxImpactBurstsPerFrame));
    this.trailEmitProbability = Math.max(0.1, Math.min(1, budget.trailEmitProbability));
    this.deathBurstScale = Math.max(0.25, Math.min(1, budget.deathBurstScale));
  }

  constructor(poolSize: number = 1600) {
    this.poolSize = poolSize;
    this.pool = new Array(poolSize);
    for (let i = 0; i < poolSize; i++) {
      this.pool[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 2,
        startSize: 2,
        color: '#ffffff',
        alpha: 1,
        life: 0,
        maxLife: 1,
        type: 'spark',
        rotation: 0,
        rotSpeed: 0,
      };
    }
  }

  public clear(): void {
    for (let i = 0; i < this.poolSize; i++) {
      this.pool[i].active = false;
    }
    this.nextFreeIdx = 0;
    this.impactBurstsThisFrame = 0;
  }

  public getActiveCount(): number {
    let count = 0;
    for (let i = 0; i < this.poolSize; i++) {
      if (this.pool[i].active) count++;
    }
    return count;
  }

  public getActiveParticlesByType(): Partial<Record<ParticleType, number>> {
    const counts: Partial<Record<ParticleType, number>> = {};
    for (let i = 0; i < this.poolSize; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      counts[p.type] = (counts[p.type] || 0) + 1;
    }
    return counts;
  }

  private acquire(): PooledParticle {
    for (let i = 0; i < this.poolSize; i++) {
      const idx = (this.nextFreeIdx + i) % this.poolSize;
      if (!this.pool[idx].active) {
        this.nextFreeIdx = (idx + 1) % this.poolSize;
        const p = this.pool[idx];
        p.active = true;
        return p;
      }
    }
    // Recycle oldest if pool is fully saturated
    const p = this.pool[this.nextFreeIdx];
    this.nextFreeIdx = (this.nextFreeIdx + 1) % this.poolSize;
    p.active = true;
    return p;
  }

  public emit(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    life: number,
    type: ParticleType = 'spark',
    glowColor?: string
  ): void {
    const p = this.acquire();
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.startSize = size;
    p.color = color;
    p.glowColor = glowColor;
    p.alpha = 1.0;
    p.life = life;
    p.maxLife = Math.max(0.01, life);
    p.type = type;
    p.rotation = Math.random() * Math.PI * 2;
    p.rotSpeed = (Math.random() - 0.5) * 6;
  }

  // --- ELEMENTAL SPELL IMPACT EMITTER ---
  public emitSpellImpact(
    x: number,
    y: number,
    element: SpellImpactElement,
    isCrit: boolean = false,
    accentColor?: string
  ): void {
    if (!isCrit && this.impactBurstsThisFrame >= this.maxImpactBurstsPerFrame) {
      return;
    }
    this.impactBurstsThisFrame += 1;

    switch (element) {
      case 'fire': {
        const emberCount = isCrit ? 7 : 4;
        if (isCrit) {
          this.emit(x, y, 0, 0, 22, '#f97316', 0.24, 'shockwave_ring');
        }
        for (let i = 0; i < emberCount; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 35 + Math.random() * (isCrit ? 85 : 55);
          this.emit(
            x + (Math.random() - 0.5) * 6,
            y + (Math.random() - 0.5) * 6,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 26,
            isCrit ? 3.2 : 2.3,
            i % 2 === 0 ? '#f97316' : i % 3 === 0 ? '#ef4444' : '#fef08a',
            0.22 + Math.random() * 0.14,
            'fire_ember',
            '#ea580c'
          );
        }
        this.emit(
          x + (Math.random() - 0.5) * 6,
          y - 2,
          (Math.random() - 0.5) * 18,
          -22,
          isCrit ? 8 : 5.5,
          'rgba(55, 38, 32, 0.65)',
          0.28,
          'smoke'
        );
        break;
      }

      case 'frost': {
        const shardCount = isCrit ? 7 : 4;
        this.emit(x, y, 0, 0, isCrit ? 24 : 15, '#7dd3fc', 0.22, 'shockwave_ring');
        for (let i = 0; i < shardCount; i++) {
          // Symmetrical crystal shatter angles
          const angle = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
          const speed = 42 + Math.random() * (isCrit ? 70 : 45);
          this.emit(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            isCrit ? 3.4 : 2.5,
            i % 2 === 0 ? '#e0f2fe' : '#38bdf8',
            0.24 + Math.random() * 0.12,
            'frost_flake',
            '#0284c7'
          );
        }
        break;
      }

      case 'arcane': {
        const count = isCrit ? 6 : 4;
        if (isCrit) {
          this.emit(x, y, 0, 0, 24, accentColor || '#d946ef', 0.24, 'shockwave_ring');
        }
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
          const speed = 34 + Math.random() * (isCrit ? 65 : 42);
          const isGlint = i === 0 || (isCrit && i % 2 === 0);
          this.emit(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            isCrit ? 3.1 : 2.3,
            isGlint ? '#f3d078' : accentColor || (i % 2 === 0 ? '#c084fc' : '#ec4899'),
            0.22 + Math.random() * 0.12,
            isGlint ? 'star_glint' : 'void_mote',
            '#a855f7'
          );
        }
        break;
      }

      case 'electric': {
        const arcCount = isCrit ? 6 : 4;
        if (isCrit) {
          this.emit(x, y, 0, 0, 20, '#fef08a', 0.18, 'shockwave_ring');
        }
        for (let i = 0; i < arcCount; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 75 + Math.random() * (isCrit ? 90 : 60);
          this.emit(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            isCrit ? 3.0 : 2.2,
            i % 2 === 0 ? '#fef08a' : '#67e8f9',
            0.14 + Math.random() * 0.08,
            'electric_arc',
            '#facc15'
          );
        }
        break;
      }

      case 'cosmic': {
        const moteCount = isCrit ? 7 : 4;
        this.emit(x, y, 0, 0, isCrit ? 24 : 16, '#c084fc', 0.26, 'shockwave_ring');
        for (let i = 0; i < moteCount; i++) {
          const angle = (i / moteCount) * Math.PI * 2;
          const speed = 28 + Math.random() * 55;
          this.emit(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            isCrit ? 3.0 : 2.2,
            i % 2 === 0 ? '#d946ef' : '#fef08a',
            0.26 + Math.random() * 0.12,
            i % 2 === 0 ? 'void_mote' : 'star_glint',
            '#9333ea'
          );
        }
        break;
      }

      case 'water': {
        const dropCount = isCrit ? 6 : 4;
        this.emit(x, y, 0, 0, isCrit ? 22 : 14, '#38bdf8', 0.22, 'shockwave_ring');
        for (let i = 0; i < dropCount; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 40 + Math.random() * 55;
          this.emit(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 12,
            isCrit ? 2.8 : 2.0,
            i % 2 === 0 ? '#67e8f9' : '#38bdf8',
            0.22 + Math.random() * 0.1,
            'spark',
            '#0284c7'
          );
        }
        break;
      }

      case 'wind':
      default: {
        const gustCount = isCrit ? 6 : 3;
        for (let i = 0; i < gustCount; i++) {
          const angle = (i / gustCount) * Math.PI * 2 + Math.random() * 0.5;
          const speed = 55 + Math.random() * 50;
          this.emit(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            isCrit ? 2.8 : 2.0,
            i % 2 === 0 ? '#86efac' : '#cbd5e1',
            0.2 + Math.random() * 0.1,
            'spark',
            '#4e9a67'
          );
        }
        break;
      }
    }
  }

  // --- PROJECTILE TRAILS EMITTERS ---
  public emitProjectileTrail(
    x: number,
    y: number,
    vx: number,
    vy: number,
    spellId: string,
    color: string,
    glowColor: string,
    radius: number
  ): void {
    if (this.trailEmitProbability < 1 && Math.random() > this.trailEmitProbability) {
      return;
    }
    // Tail offset based on movement direction
    const speed = Math.hypot(vx, vy);
    const nx = speed > 0 ? -vx / speed : 0;
    const ny = speed > 0 ? -vy / speed : 0;
    const spread = (Math.random() - 0.5) * 4;

    switch (spellId) {
      case 'fireball':
      case 'incineration':
      case 'demon_equation':
      case 'flame_strike':
      case 'supernova':
      case 'plasma_inferno': {
        // Fire embers and smoke puffs (plus ionized arc sparks for plasma/supernova)
        this.emit(
          x + nx * radius * 0.7 + spread,
          y + ny * radius * 0.7 + spread,
          nx * 30 + (Math.random() - 0.5) * 20,
          ny * 30 - 20 + (Math.random() - 0.5) * 20,
          2 + Math.random() * (radius * 0.5),
          spellId === 'supernova' && Math.random() < 0.35 ? '#c084fc' : Math.random() < 0.6 ? '#f97316' : '#fef08a',
          0.22 + Math.random() * 0.15,
          spellId === 'plasma_inferno' && Math.random() < 0.4 ? 'electric_arc' : 'fire_ember',
          spellId === 'plasma_inferno' ? '#38bdf8' : '#ea580c'
        );
        if (Math.random() < 0.3) {
          this.emit(
            x + nx * radius,
            y + ny * radius,
            nx * 15,
            ny * 15 - 10,
            radius * 0.6,
            'rgba(80, 80, 90, 0.4)',
            0.35,
            'smoke'
          );
        }
        break;
      }

      case 'thunderstorm':
      case 'electric_zone':
      case 'flash_shock':
      case 'current_overload':
      case 'railgun':
      case 'heavenly_wrath':
      case 'tempest_lance': {
        // Electric arc sparks
        const arcX = (Math.random() - 0.5) * radius * 1.5;
        const arcY = (Math.random() - 0.5) * radius * 1.5;
        const isGolden = spellId === 'heavenly_wrath' || spellId === 'tempest_lance';
        this.emit(
          x + arcX,
          y + arcY,
          (Math.random() - 0.5) * 40,
          (Math.random() - 0.5) * 40,
          1.5 + Math.random() * 2.5,
          isGolden ? (Math.random() < 0.7 ? '#fde047' : '#fff5e4') : Math.random() < 0.7 ? '#67e8f9' : '#ffffff',
          0.12 + Math.random() * 0.1,
          'electric_arc',
          isGolden ? '#f59e0b' : '#06b6d4'
        );
        break;
      }

      case 'cyclone':
      case 'frost_storm':
      case 'winter_storm':
      case 'eternal_glacier':
      case 'meissner_field': {
        // Spiraling wind & frost shards
        const a = Math.random() * Math.PI * 2;
        this.emit(
          x + Math.cos(a) * (radius * 0.8),
          y + Math.sin(a) * (radius * 0.8),
          -Math.sin(a) * 60 + nx * 20,
          Math.cos(a) * 60 + ny * 20,
          2 + Math.random() * 2,
          spellId === 'meissner_field' && Math.random() < 0.35 ? '#a855f7' : Math.random() < 0.5 ? '#e0f2fe' : '#7dd3fc',
          0.25 + Math.random() * 0.15,
          'frost_flake'
        );
        break;
      }

      case 'blizzard':
      case 'frost_nova':
      case 'zero_singularity': {
        // Frost crystals
        this.emit(
          x + (Math.random() - 0.5) * radius,
          y + (Math.random() - 0.5) * radius,
          (Math.random() - 0.5) * 15,
          (Math.random() - 0.5) * 15,
          2 + Math.random() * 2,
          spellId === 'zero_singularity' && Math.random() < 0.4 ? '#c084fc' : '#bae6fd',
          0.3,
          spellId === 'zero_singularity' && Math.random() < 0.3 ? 'void_mote' : 'frost_flake',
          '#38bdf8'
        );
        break;
      }

      case 'abyssal_tide': {
        this.emit(
          x + nx * radius * 0.5 + spread,
          y + ny * radius * 0.5 + spread,
          nx * 25 + (Math.random() - 0.5) * 18,
          ny * 25 + (Math.random() - 0.5) * 18,
          2 + Math.random() * 2.2,
          Math.random() < 0.6 ? '#06b6d4' : '#a855f7',
          0.24,
          Math.random() < 0.5 ? 'spark' : 'void_mote',
          '#6b21a8'
        );
        break;
      }

      case 'arcane_ray':
      case 'void':
      case 'celestial_ray':
      case 'astral_orbit':
      case 'chrono_overload':
      case 'paradox_echo':
      case 'seraphic_halo': {
        // Cosmic void motes and star glints
        const isChrono = spellId === 'chrono_overload' || spellId === 'paradox_echo';
        const isSeraph = spellId === 'seraphic_halo' || spellId === 'celestial_ray';
        this.emit(
          x + (Math.random() - 0.5) * radius * 0.8,
          y + (Math.random() - 0.5) * radius * 0.8,
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 20,
          1.8 + Math.random() * 2.2,
          isChrono
            ? Math.random() < 0.55 ? '#67e8f9' : '#facc15'
            : isSeraph
            ? Math.random() < 0.55 ? '#fff5e4' : '#f59e0b'
            : Math.random() < 0.5 ? '#f472b6' : '#c084fc',
          0.22,
          isChrono || isSeraph ? 'star_glint' : 'void_mote',
          glowColor
        );
        break;
      }

      case 'judgment_blades':
      case 'crimson_scythe': {
        this.emit(
          x + nx * radius * 0.5 + spread,
          y + ny * radius * 0.5 + spread,
          nx * 24 + (Math.random() - 0.5) * 18,
          ny * 24 + (Math.random() - 0.5) * 18,
          2 + Math.random() * 2.4,
          spellId === 'judgment_blades' ? (Math.random() < 0.5 ? '#fb7185' : '#fde68a') : Math.random() < 0.6 ? '#ef4444' : '#e879f9',
          0.22,
          'star_glint',
          glowColor
        );
        break;
      }

      default: {
        // Generic crisp magical trail
        this.emit(
          x + (Math.random() - 0.5) * radius * 0.5,
          y + (Math.random() - 0.5) * radius * 0.5,
          nx * 20 + (Math.random() - 0.5) * 10,
          ny * 20 + (Math.random() - 0.5) * 10,
          1.5 + Math.random() * (radius * 0.4),
          color,
          0.18 + Math.random() * 0.1,
          'spark',
          glowColor
        );
        break;
      }
    }
  }

  // --- DEATH EXPLOSIONS EMITTERS ---
  public emitDeathExplosion(
    x: number,
    y: number,
    enemyType: string,
    color: string,
    cosmeticPalette?: { primary: string; secondary: string; glow: string } | null
  ): void {
    const isElite = enemyType === 'elite' || enemyType === 'goliath';
    const baseCount = isElite ? 22 : 10;
    const count = Math.max(3, Math.round(baseCount * this.deathBurstScale));

    // Expanding shockwave ring
    this.emit(
      x,
      y,
      0,
      0,
      isElite ? 45 : 24,
      cosmeticPalette ? cosmeticPalette.primary : isElite ? '#eab308' : '#71717a',
      0.35,
      'shockwave_ring'
    );

    // Burst particles (tinted by death_fx cosmetic when equipped)
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() * 0.4 - 0.2);
      const speed = 40 + Math.random() * (isElite ? 120 : 70);
      const size = 3 + Math.random() * (isElite ? 5 : 3.5);

      if (cosmeticPalette) {
        const useSec = i % 3 === 0;
        const isRisingSoul = cosmeticPalette.primary === '#4ade80';
        this.emit(
          x,
          y,
          Math.cos(angle) * speed * (isRisingSoul ? 0.55 : 1),
          Math.sin(angle) * speed * (isRisingSoul ? 0.4 : 1) + (isRisingSoul ? -45 : 0),
          size,
          useSec ? cosmeticPalette.secondary : cosmeticPalette.primary,
          (isRisingSoul ? 0.48 : 0.34) + Math.random() * 0.22,
          i % 2 === 0 ? 'star_glint' : 'spark',
          cosmeticPalette.glow
        );
      } else {
        this.emit(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          size,
          Math.random() < 0.75 ? '#09090b' : color,
          0.3 + Math.random() * 0.25,
          'ink_splatter'
        );
      }
    }

    // Dissolving smoke puffs
    const smokeCount = isElite ? 6 : 3;
    for (let s = 0; s < smokeCount; s++) {
      const a = Math.random() * Math.PI * 2;
      this.emit(
        x + Math.cos(a) * 8,
        y + Math.sin(a) * 8,
        Math.cos(a) * 15,
        Math.sin(a) * 15 - 10,
        isElite ? 14 : 9,
        cosmeticPalette ? cosmeticPalette.glow : 'rgba(24, 24, 27, 0.7)',
        0.4 + Math.random() * 0.2,
        'smoke'
      );
    }
  }

  public emitSpawnFx(
    x: number,
    y: number,
    palette: { primary: string; secondary: string; glow: string }
  ): void {
    this.emit(x, y, 0, 0, 96, palette.primary, 0.65, 'shockwave_ring');
    this.emit(x, y, 0, 0, 62, palette.secondary, 0.48, 'shockwave_ring');
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + (Math.random() * 0.18 - 0.09);
      const speed = 55 + Math.random() * 110;
      this.emit(
        x + Math.cos(a) * 10,
        y + Math.sin(a) * 10,
        Math.cos(a) * speed,
        Math.sin(a) * speed - 32,
        3 + Math.random() * 3.5,
        i % 2 === 0 ? palette.primary : palette.secondary,
        0.6 + Math.random() * 0.4,
        i % 3 === 0 ? 'star_glint' : 'spark',
        palette.glow
      );
    }
  }

  public emitCritSpark(
    x: number,
    y: number,
    palette: { primary: string; secondary: string; glow: string }
  ): void {
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 75;
      this.emit(
        x,
        y,
        Math.cos(a) * speed,
        Math.sin(a) * speed - 15,
        2.5 + Math.random() * 2,
        i % 2 === 0 ? palette.primary : palette.secondary,
        0.25 + Math.random() * 0.15,
        'star_glint',
        palette.glow
      );
    }
  }

  // --- BURST & UI EVENT EMITTERS ---
  public emitLevelUp(
    x: number,
    y: number,
    cosmeticPalette?: { primary: string; secondary: string; glow: string } | null
  ): void {
    // Triple expanding shockwave
    this.emit(x, y, 0, 0, 75, cosmeticPalette ? cosmeticPalette.primary : '#38bdf8', 0.5, 'shockwave_ring');
    this.emit(x, y, 0, 0, 110, cosmeticPalette ? cosmeticPalette.secondary : '#facc15', 0.65, 'shockwave_ring');

    // Rising mana motes
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * 60;
      this.emit(
        x + Math.cos(a) * d,
        y + Math.sin(a) * d,
        (Math.random() - 0.5) * 30,
        -60 - Math.random() * 60,
        2.5 + Math.random() * 3,
        cosmeticPalette
          ? i % 2 === 0
            ? cosmeticPalette.primary
            : cosmeticPalette.secondary
          : Math.random() < 0.5
          ? '#fde047'
          : '#67e8f9',
        0.6 + Math.random() * 0.3,
        'star_glint',
        cosmeticPalette ? cosmeticPalette.glow : '#facc15'
      );
    }
  }

  public emitChestSparks(x: number, y: number): void {
    this.emit(x, y, 0, 0, 60, '#f59e0b', 0.45, 'shockwave_ring');
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 80;
      this.emit(
        x,
        y,
        Math.cos(a) * speed,
        Math.sin(a) * speed,
        3 + Math.random() * 3,
        Math.random() < 0.5 ? '#fbbf24' : '#fef08a',
        0.5 + Math.random() * 0.3,
        'star_glint',
        '#d97706'
      );
    }
  }

  public emitRunePickup(x: number, y: number, runeType: 'magnet' | 'destruction' | 'berserk'): void {
    const color = runeType === 'magnet' ? '#38bdf8' : runeType === 'destruction' ? '#ef4444' : '#a855f7';
    this.emit(x, y, 0, 0, 80, color, 0.4, 'shockwave_ring');

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const speed = 70 + Math.random() * 50;
      this.emit(
        x,
        y,
        Math.cos(a) * speed,
        Math.sin(a) * speed,
        3 + Math.random() * 2,
        color,
        0.35 + Math.random() * 0.2,
        'spark',
        color
      );
    }
  }

  public update(dt: number): void {
    this.impactBurstsThisFrame = 0;

    for (let i = 0; i < this.poolSize; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      // Physics update
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.rotSpeed * dt;

      // Type-specific damping & dynamics
      const progress = 1 - p.life / p.maxLife; // 0 to 1
      p.alpha = Math.max(0, 1 - progress);

      if (p.type === 'smoke') {
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.size = p.startSize + progress * 8; // smoke expands
      } else if (p.type === 'shockwave_ring') {
        p.size = p.startSize * (0.3 + progress * 0.7);
        p.alpha = (1 - progress) * 0.9;
      } else if (p.type === 'ink_splatter') {
        p.vx *= 0.88; // rapid ink drag
        p.vy *= 0.88;
        p.size = Math.max(1, p.startSize * (1 - progress * 0.5));
      } else if (p.type === 'fire_ember') {
        p.vy -= 22 * dt; // buoyant heat rise
        p.size = Math.max(0.5, p.startSize * (1 - progress * 0.7));
      } else if (p.type === 'frost_flake') {
        p.vx *= 0.91;
        p.vy *= 0.91;
        p.size = Math.max(1, p.startSize * (1 - progress * 0.35));
      } else if (p.type === 'void_mote') {
        p.vx *= 0.93;
        p.vy *= 0.93;
      } else {
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    viewW: number,
    viewH: number
  ): void {
    const minX = camX - 40;
    const maxX = camX + viewW + 40;
    const minY = camY - 40;
    const maxY = camY + viewH + 40;

    for (let i = 0; i < this.poolSize; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      // Viewport culling
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;

      const ix = Math.round(p.x);
      const iy = Math.round(p.y);
      ctx.globalAlpha = p.alpha;

      if (p.type === 'shockwave_ring') {
        // Stepped pixel ring (16 discrete pixel blocks)
        const steps = 16;
        const block = Math.max(3, Math.round((1 - (1 - p.life / p.maxLife)) * 5));
        ctx.fillStyle = p.color;
        for (let s = 0; s < steps; s++) {
          const a = (s / steps) * Math.PI * 2;
          const rx = Math.round(ix + Math.cos(a) * p.size - block / 2);
          const ry = Math.round(iy + Math.sin(a) * p.size - block / 2);
          ctx.fillRect(rx, ry, block, block);
        }
      } else if (p.type === 'star_glint') {
        const s = Math.max(2, Math.round(p.size));
        ctx.fillStyle = p.color;
        ctx.fillRect(ix - s, iy - 1, s * 2, 2);
        ctx.fillRect(ix - 1, iy - s, 2, s * 2);
      } else if (p.type === 'frost_flake') {
        // Crisp 16-bit ice crystal shard (4-point cross + bright frozen core)
        const s = Math.max(2, Math.round(p.size * 1.4));
        ctx.fillStyle = '#0c192c';
        ctx.fillRect(ix - s - 1, iy - 2, s * 2 + 2, 4);
        ctx.fillRect(ix - 2, iy - s - 1, 4, s * 2 + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(ix - s, iy - 1, s * 2, 2);
        ctx.fillRect(ix - 1, iy - s, 2, s * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ix - 1, iy - 1, 2, 2);
      } else if (p.type === 'electric_arc') {
        // Staggered two-step pixel spark bolt
        const s = Math.max(2, Math.round(p.size));
        ctx.fillStyle = p.color;
        ctx.fillRect(ix - s, iy - 1, s, 2);
        ctx.fillRect(ix, iy, s, 2);
      } else if (p.type === 'void_mote') {
        // Dark-outlined arcane diamond/square with luminous center
        const s = Math.max(3, Math.round(p.size * 1.4));
        const half = Math.round(s / 2);
        ctx.fillStyle = '#090705';
        ctx.fillRect(ix - half - 1, iy - half - 1, s + 2, s + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(ix - half, iy - half, s, s);
        ctx.fillStyle = '#fff5e4';
        ctx.fillRect(ix - 1, iy - 1, 2, 2);
      } else {
        // Crisp 16-bit square pixel particle (ink, ember, smoke, spark)
        const s = Math.max(2, Math.round(p.size * 1.4));
        const half = Math.round(s / 2);
        if (p.type === 'ink_splatter' || p.type === 'fire_ember') {
          ctx.fillStyle = '#090705';
          ctx.fillRect(ix - half - 1, iy - half - 1, s + 2, s + 2);
        }
        ctx.fillStyle = p.color;
        ctx.fillRect(ix - half, iy - half, s, s);
      }
    }
    ctx.globalAlpha = 1;
  }
}
