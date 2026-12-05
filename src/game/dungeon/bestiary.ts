import {
  DifficultyScaleSnapshot,
  DungeonEnemyState,
  DungeonMonsterRole,
  DungeonRegionId,
  DungeonRoomType,
} from './types';

export interface DungeonEnemyTemplate {
  id: string;
  spriteKey: string;
  namePt: string;
  faction: DungeonRegionId;
  role: DungeonMonsterRole;
  baseHp: number;
  baseDamage: number;
  speed: number;
  radius: number;
  armor: number;
  shieldRatio?: number;
  color: string;
  glowColor: string;
  isBoss?: boolean;
  isMiniboss?: boolean;
}

export const DUNGEON_ENEMIES: Record<string, DungeonEnemyTemplate> = {
  // ===== REGION 1: BURIED CATACOMBS (Mortos do Rei Sepulto) =====
  cat_bone_thrall: {
    id: 'cat_bone_thrall',
    spriteKey: 'stalker',
    namePt: 'Servo Ossuário',
    faction: 'buried_catacombs',
    role: 'chaser',
    baseHp: 58,
    baseDamage: 11,
    speed: 114,
    radius: 13,
    armor: 2,
    color: '#cbd5e1',
    glowColor: '#6366f1',
  },
  cat_crypt_archer: {
    id: 'cat_crypt_archer',
    spriteKey: 'spitter',
    namePt: 'Bestiero da Cripta',
    faction: 'buried_catacombs',
    role: 'ranged',
    baseHp: 48,
    baseDamage: 14,
    speed: 78,
    radius: 13,
    armor: 1,
    color: '#a78bfa',
    glowColor: '#7c3aed',
  },
  cat_tomb_warden: {
    id: 'cat_tomb_warden',
    spriteKey: 'ossuary_sentinel',
    namePt: 'Sentinela de Sarcófago',
    faction: 'buried_catacombs',
    role: 'tank_shield',
    baseHp: 135,
    baseDamage: 16,
    speed: 68,
    radius: 18,
    armor: 8,
    shieldRatio: 0.4,
    color: '#94a3b8',
    glowColor: '#c084fc',
  },
  cat_ossuary_priest: {
    id: 'cat_ossuary_priest',
    spriteKey: 'fallen_acolyte',
    namePt: 'Acólito Sepulcral',
    faction: 'buried_catacombs',
    role: 'support_healer',
    baseHp: 74,
    baseDamage: 10,
    speed: 72,
    radius: 14,
    armor: 2,
    color: '#e879f9',
    glowColor: '#a855f7',
  },
  cat_necromancer: {
    id: 'cat_necromancer',
    spriteKey: 'summoner',
    namePt: 'Evocador de Ossos',
    faction: 'buried_catacombs',
    role: 'summoner',
    baseHp: 88,
    baseDamage: 13,
    speed: 66,
    radius: 15,
    armor: 3,
    color: '#8b5cf6',
    glowColor: '#4c1d95',
  },
  cat_soul_siphon: {
    id: 'cat_soul_siphon',
    spriteKey: 'soul_drainer',
    namePt: 'Drenador de Almas',
    faction: 'buried_catacombs',
    role: 'chaser',
    baseHp: 76,
    baseDamage: 15,
    speed: 102,
    radius: 14,
    armor: 3,
    color: '#67e8f9',
    glowColor: '#818cf8',
  },
  cat_rift_shade: {
    id: 'cat_rift_shade',
    spriteKey: 'rift_hunter',
    namePt: 'Espectro da Fenda',
    faction: 'buried_catacombs',
    role: 'chaser',
    baseHp: 64,
    baseDamage: 16,
    speed: 124,
    radius: 13,
    armor: 2,
    color: '#c084fc',
    glowColor: '#7e22ce',
  },
  cat_frost_knight: {
    id: 'cat_frost_knight',
    spriteKey: 'frost_sentinel',
    namePt: 'Sentinela Glacial da Cripta',
    faction: 'buried_catacombs',
    role: 'ranged',
    baseHp: 96,
    baseDamage: 15,
    speed: 74,
    radius: 15,
    armor: 5,
    shieldRatio: 0.25,
    color: '#90e0ef',
    glowColor: '#4ea8de',
  },
  cat_dread_sentinel: {
    id: 'cat_dread_sentinel',
    spriteKey: 'dread_sentinel',
    namePt: 'Sentinela Sombria da Cripta',
    faction: 'buried_catacombs',
    role: 'ranged',
    baseHp: 112,
    baseDamage: 16,
    speed: 74,
    radius: 15,
    armor: 6,
    shieldRatio: 0.2,
    color: '#34d399',
    glowColor: '#5eead4',
  },
  cat_void_eye: {
    id: 'cat_void_eye',
    spriteKey: 'void_eye',
    namePt: 'Olho do Vazio',
    faction: 'buried_catacombs',
    role: 'ranged',
    baseHp: 78,
    baseDamage: 18,
    speed: 88,
    radius: 14,
    armor: 2,
    color: '#ec4899',
    glowColor: '#c084fc',
  },
  cat_miniboss_jailer: {
    id: 'cat_miniboss_jailer',
    spriteKey: 'ossuary_sentinel',
    namePt: 'Carcereiro Ossuário',
    faction: 'buried_catacombs',
    role: 'elite',
    baseHp: 560,
    baseDamage: 24,
    speed: 88,
    radius: 26,
    armor: 10,
    shieldRatio: 0.3,
    color: '#c4b5fd',
    glowColor: '#7c3aed',
    isMiniboss: true,
  },
  cat_boss_malakor: {
    id: 'cat_boss_malakor',
    spriteKey: 'malakor_buried_king',
    namePt: 'Malakor, o Rei Sepulto',
    faction: 'buried_catacombs',
    role: 'elite',
    baseHp: 1480,
    baseDamage: 30,
    speed: 96,
    radius: 34,
    armor: 12,
    shieldRatio: 0.35,
    color: '#f3d078',
    glowColor: '#7c3aed',
    isBoss: true,
  },

  // ===== REGION 2: ABYSSAL FORGE (Construtos da Forja) =====
  frg_slag_hound: {
    id: 'frg_slag_hound',
    spriteKey: 'leaper',
    namePt: 'Cão de Escória',
    faction: 'abyssal_forge',
    role: 'chaser',
    baseHp: 72,
    baseDamage: 14,
    speed: 128,
    radius: 13,
    armor: 4,
    color: '#fb923c',
    glowColor: '#ea580c',
  },
  frg_cinder_bombardier: {
    id: 'frg_cinder_bombardier',
    spriteKey: 'artillery',
    namePt: 'Artilheiro de Brasa',
    faction: 'abyssal_forge',
    role: 'ranged',
    baseHp: 64,
    baseDamage: 18,
    speed: 74,
    radius: 14,
    armor: 4,
    color: '#f97316',
    glowColor: '#dc2626',
  },
  frg_anvil_juggernaut: {
    id: 'frg_anvil_juggernaut',
    spriteKey: 'slag_automaton',
    namePt: 'Autômato Bigorna',
    faction: 'abyssal_forge',
    role: 'tank_shield',
    baseHp: 180,
    baseDamage: 20,
    speed: 64,
    radius: 20,
    armor: 12,
    shieldRatio: 0.45,
    color: '#9ca3af',
    glowColor: '#f59e0b',
  },
  frg_volatile_core: {
    id: 'frg_volatile_core',
    spriteKey: 'star_wraith',
    namePt: 'Núcleo Instável',
    faction: 'abyssal_forge',
    role: 'exploder',
    baseHp: 56,
    baseDamage: 28,
    speed: 135,
    radius: 13,
    armor: 2,
    color: '#fef08a',
    glowColor: '#ef4444',
  },
  frg_ember_kiln: {
    id: 'frg_ember_kiln',
    spriteKey: 'bulwark',
    namePt: 'Fornalha Andante',
    faction: 'abyssal_forge',
    role: 'area_denial',
    baseHp: 115,
    baseDamage: 16,
    speed: 62,
    radius: 17,
    armor: 7,
    color: '#dc2626',
    glowColor: '#fbbf24',
  },
  frg_clockwork_drudge: {
    id: 'frg_clockwork_drudge',
    spriteKey: 'chrono_gear',
    namePt: 'Engrenagem Cinética',
    faction: 'abyssal_forge',
    role: 'ranged',
    baseHp: 110,
    baseDamage: 18,
    speed: 72,
    radius: 15,
    armor: 6,
    color: '#d9a74a',
    glowColor: '#58c4d6',
  },
  frg_crimson_zealot: {
    id: 'frg_crimson_zealot',
    spriteKey: 'blood_thrall',
    namePt: 'Vassalo da Brasa',
    faction: 'abyssal_forge',
    role: 'chaser',
    baseHp: 68,
    baseDamage: 17,
    speed: 130,
    radius: 13,
    armor: 3,
    color: '#ff5c6c',
    glowColor: '#f97316',
  },
  frg_slag_titan: {
    id: 'frg_slag_titan',
    spriteKey: 'slag_titan',
    namePt: 'Titã de Escória',
    faction: 'abyssal_forge',
    role: 'tank_shield',
    baseHp: 158,
    baseDamage: 19,
    speed: 68,
    radius: 18,
    armor: 10,
    shieldRatio: 0.25,
    color: '#fb923c',
    glowColor: '#f59e0b',
  },
  frg_umbral_reaver: {
    id: 'frg_umbral_reaver',
    spriteKey: 'umbral_reaver',
    namePt: 'Ceifador Umbral da Forja',
    faction: 'abyssal_forge',
    role: 'chaser',
    baseHp: 72,
    baseDamage: 18,
    speed: 132,
    radius: 13,
    armor: 3,
    color: '#6366f1',
    glowColor: '#a5b4fc',
  },
  frg_miniboss_boiler: {
    id: 'frg_miniboss_boiler',
    spriteKey: 'slag_automaton',
    namePt: 'Guardião da Caldeira',
    faction: 'abyssal_forge',
    role: 'elite',
    baseHp: 680,
    baseDamage: 28,
    speed: 82,
    radius: 28,
    armor: 14,
    shieldRatio: 0.35,
    color: '#f97316',
    glowColor: '#facc15',
    isMiniboss: true,
  },
  frg_boss_vulkar: {
    id: 'frg_boss_vulkar',
    spriteKey: 'vulkar_forge_architect',
    namePt: 'Vulkar, Arquiteto da Forja',
    faction: 'abyssal_forge',
    role: 'elite',
    baseHp: 1780,
    baseDamage: 34,
    speed: 88,
    radius: 36,
    armor: 15,
    shieldRatio: 0.4,
    color: '#fb923c',
    glowColor: '#facc15',
    isBoss: true,
  },

  // ===== REGION 3: CORRUPTED FUNGAL FOREST (Aberrações Fúngicas) =====
  fng_spore_stalker: {
    id: 'fng_spore_stalker',
    spriteKey: 'mycelial_stalker',
    namePt: 'Rastejador Micelial',
    faction: 'fungal_forest',
    role: 'chaser',
    baseHp: 76,
    baseDamage: 15,
    speed: 130,
    radius: 13,
    armor: 3,
    color: '#4ade80',
    glowColor: '#16a34a',
  },
  fng_blight_spitter: {
    id: 'fng_blight_spitter',
    spriteKey: 'brood_weaver',
    namePt: 'Cuspidor de Esporos',
    faction: 'fungal_forest',
    role: 'ranged',
    baseHp: 68,
    baseDamage: 17,
    speed: 78,
    radius: 14,
    armor: 2,
    color: '#a3e635',
    glowColor: '#65a30d',
  },
  fng_spore_bomber: {
    id: 'fng_spore_bomber',
    spriteKey: 'plague_carrier',
    namePt: 'Bomba-Fungo Pulsante',
    faction: 'fungal_forest',
    role: 'exploder',
    baseHp: 60,
    baseDamage: 30,
    speed: 136,
    radius: 14,
    armor: 1,
    color: '#bef264',
    glowColor: '#84cc16',
  },
  fng_mycelial_weaver: {
    id: 'fng_mycelial_weaver',
    spriteKey: 'summoner',
    namePt: 'Tecelão Simbiótico',
    faction: 'fungal_forest',
    role: 'summoner',
    baseHp: 105,
    baseDamage: 14,
    speed: 70,
    radius: 16,
    armor: 4,
    color: '#2dd4bf',
    glowColor: '#0d9488',
  },
  fng_bark_colossus: {
    id: 'fng_bark_colossus',
    spriteKey: 'goliath',
    namePt: 'Colosso de Casca Podre',
    faction: 'fungal_forest',
    role: 'tank_shield',
    baseHp: 195,
    baseDamage: 21,
    speed: 65,
    radius: 20,
    armor: 11,
    shieldRatio: 0.35,
    color: '#34d399',
    glowColor: '#065f46',
  },
  fng_swarm_crawler: {
    id: 'fng_swarm_crawler',
    spriteKey: 'crawler',
    namePt: 'Larva Micelial',
    faction: 'fungal_forest',
    role: 'chaser',
    baseHp: 58,
    baseDamage: 13,
    speed: 136,
    radius: 12,
    armor: 2,
    color: '#6ca375',
    glowColor: '#4ade80',
  },
  fng_acid_spitter: {
    id: 'fng_acid_spitter',
    spriteKey: 'spitter',
    namePt: 'Borrifador Ácido',
    faction: 'fungal_forest',
    role: 'ranged',
    baseHp: 70,
    baseDamage: 18,
    speed: 80,
    radius: 14,
    armor: 3,
    color: '#84b86a',
    glowColor: '#a3d9b5',
  },
  fng_blight_hound: {
    id: 'fng_blight_hound',
    spriteKey: 'blight_hound',
    namePt: 'Cão da Peste Micelial',
    faction: 'fungal_forest',
    role: 'chaser',
    baseHp: 62,
    baseDamage: 16,
    speed: 140,
    radius: 13,
    armor: 2,
    color: '#a3e635',
    glowColor: '#bef264',
  },
  fng_thorn_stalker: {
    id: 'fng_thorn_stalker',
    spriteKey: 'thorn_stalker',
    namePt: 'Espreitador Espinhoso',
    faction: 'fungal_forest',
    role: 'ranged',
    baseHp: 78,
    baseDamage: 17,
    speed: 88,
    radius: 14,
    armor: 3,
    color: '#22c55e',
    glowColor: '#a855f7',
  },
  fng_miniboss_bloom: {
    id: 'fng_miniboss_bloom',
    spriteKey: 'mycelial_stalker',
    namePt: 'Colosso Esporado',
    faction: 'fungal_forest',
    role: 'elite',
    baseHp: 740,
    baseDamage: 29,
    speed: 86,
    radius: 28,
    armor: 11,
    shieldRatio: 0.3,
    color: '#86efac',
    glowColor: '#22c55e',
    isMiniboss: true,
  },
  fng_boss_sporath: {
    id: 'fng_boss_sporath',
    spriteKey: 'sporath_mycelia_mother',
    namePt: 'Sporath, Mãe Micélia',
    faction: 'fungal_forest',
    role: 'elite',
    baseHp: 1920,
    baseDamage: 35,
    speed: 90,
    radius: 37,
    armor: 12,
    shieldRatio: 0.35,
    color: '#4ade80',
    glowColor: '#a855f7',
    isBoss: true,
  },
};

export const FACTION_POOLS: Record<
  DungeonRegionId,
  { standard: string[]; eliteCapable: string[]; miniboss: string; boss: string }
> = {
  buried_catacombs: {
    standard: [
      'cat_bone_thrall',
      'cat_crypt_archer',
      'cat_tomb_warden',
      'cat_ossuary_priest',
      'cat_necromancer',
      'cat_soul_siphon',
      'cat_rift_shade',
      'cat_frost_knight',
      'cat_dread_sentinel',
      'cat_void_eye',
    ],
    eliteCapable: ['cat_tomb_warden', 'cat_necromancer', 'cat_frost_knight', 'cat_dread_sentinel'],
    miniboss: 'cat_miniboss_jailer',
    boss: 'cat_boss_malakor',
  },
  abyssal_forge: {
    standard: [
      'frg_slag_hound',
      'frg_cinder_bombardier',
      'frg_anvil_juggernaut',
      'frg_volatile_core',
      'frg_ember_kiln',
      'frg_clockwork_drudge',
      'frg_crimson_zealot',
      'frg_slag_titan',
      'frg_umbral_reaver',
    ],
    eliteCapable: ['frg_anvil_juggernaut', 'frg_ember_kiln', 'frg_clockwork_drudge', 'frg_slag_titan'],
    miniboss: 'frg_miniboss_boiler',
    boss: 'frg_boss_vulkar',
  },
  fungal_forest: {
    standard: [
      'fng_spore_stalker',
      'fng_blight_spitter',
      'fng_spore_bomber',
      'fng_mycelial_weaver',
      'fng_bark_colossus',
      'fng_swarm_crawler',
      'fng_acid_spitter',
      'fng_blight_hound',
      'fng_thorn_stalker',
    ],
    eliteCapable: ['fng_bark_colossus', 'fng_mycelial_weaver', 'fng_spore_stalker', 'fng_thorn_stalker'],
    miniboss: 'fng_miniboss_bloom',
    boss: 'fng_boss_sporath',
  },
};

export function createScaledDungeonEnemy(
  id: number,
  templateId: string,
  x: number,
  y: number,
  scale: DifficultyScaleSnapshot,
  promoteElite = false
): DungeonEnemyState {
  const tpl = DUNGEON_ENEMIES[templateId] || DUNGEON_ENEMIES.cat_bone_thrall;
  const eliteMult = promoteElite && !tpl.isBoss && !tpl.isMiniboss ? 1.85 : 1.0;
  const maxHp = Math.round(tpl.baseHp * scale.hpMultiplier * eliteMult);
  const shieldHp = tpl.shieldRatio ? Math.round(maxHp * tpl.shieldRatio) : 0;

  return {
    id,
    defId: tpl.id,
    spriteKey: tpl.spriteKey,
    namePt: promoteElite && !tpl.isBoss && !tpl.isMiniboss ? `${tpl.namePt} (Elite)` : tpl.namePt,
    faction: tpl.faction,
    role: promoteElite && !tpl.isBoss && !tpl.isMiniboss ? 'elite' : tpl.role,
    isBoss: Boolean(tpl.isBoss),
    isMiniboss: Boolean(tpl.isMiniboss),
    x,
    y,
    vx: 0,
    vy: 0,
    radius: promoteElite ? tpl.radius + 4 : tpl.radius,
    hp: maxHp,
    maxHp,
    shieldHp,
    speed: tpl.speed * (promoteElite ? 1.1 : 1.0),
    damage: Math.round(tpl.baseDamage * scale.damageMultiplier * (promoteElite ? 1.2 : 1.0)),
    armor: tpl.armor + (promoteElite ? 4 : 0),
    color: tpl.color,
    glowColor: tpl.glowColor,
    phase: 1,
    aiTimer: 0.4 + Math.random() * 0.6,
    actionCooldown: 1.4 + Math.random() * 1.2,
    telegraphTimer: 0,
    telegraphMax: 0,
    targetX: x,
    targetY: y,
    targetAngle: 0,
    bleedStacks: 0,
    bleedTimer: 0,
    poisonStacks: 0,
    poisonTimer: 0,
    burnTimer: 0,
    frostTimer: 0,
    hitFlashTimer: 0,
  };
}

export function buildRoomEncounter(params: {
  regionId: DungeonRegionId;
  roomType: DungeonRoomType;
  roomWidth: number;
  roomHeight: number;
  scale: DifficultyScaleSnapshot;
  nextEnemyId: () => number;
  rng?: () => number;
}): DungeonEnemyState[] {
  const rng = params.rng || Math.random;
  const pool = FACTION_POOLS[params.regionId];
  const list: DungeonEnemyState[] = [];
  const spawnSpot = (sideBias = false) => {
    const cx = params.roomWidth * 0.5;
    const cy = params.roomHeight * 0.5;
    const x = sideBias
      ? params.roomWidth * (0.62 + rng() * 0.28)
      : cx + (rng() - 0.5) * (params.roomWidth * 0.64);
    const y = cy + (rng() - 0.5) * (params.roomHeight * 0.64);
    return { x, y };
  };

  if (params.roomType === 'boss') {
    list.push(
      createScaledDungeonEnemy(
        params.nextEnemyId(),
        pool.boss,
        params.roomWidth * 0.72,
        params.roomHeight * 0.5,
        params.scale
      )
    );
    const escorts = Math.max(2, Math.round(2 * params.scale.enemyCountMultiplier));
    for (let i = 0; i < escorts; i++) {
      const p = spawnSpot(true);
      const tid = pool.standard[i % 2];
      list.push(createScaledDungeonEnemy(params.nextEnemyId(), tid, p.x, p.y, params.scale));
    }
    return list;
  }

  if (params.roomType === 'miniboss') {
    list.push(
      createScaledDungeonEnemy(
        params.nextEnemyId(),
        pool.miniboss,
        params.roomWidth * 0.68,
        params.roomHeight * 0.5,
        params.scale
      )
    );
    const adds = Math.max(3, Math.round(3 * params.scale.enemyCountMultiplier));
    for (let i = 0; i < adds; i++) {
      const p = spawnSpot(true);
      const tid = pool.standard[Math.floor(rng() * pool.standard.length)];
      list.push(createScaledDungeonEnemy(params.nextEnemyId(), tid, p.x, p.y, params.scale));
    }
    return list;
  }

  if (params.roomType === 'elite') {
    const eliteTpl = pool.eliteCapable[Math.floor(rng() * pool.eliteCapable.length)];
    list.push(
      createScaledDungeonEnemy(
        params.nextEnemyId(),
        eliteTpl,
        params.roomWidth * 0.66,
        params.roomHeight * 0.5,
        params.scale,
        true
      )
    );
    const adds = Math.max(4, Math.round(4 * params.scale.enemyCountMultiplier));
    for (let i = 0; i < adds; i++) {
      const p = spawnSpot(true);
      const tid = pool.standard[Math.floor(rng() * pool.standard.length)];
      list.push(createScaledDungeonEnemy(params.nextEnemyId(), tid, p.x, p.y, params.scale));
    }
    return list;
  }

  if (params.roomType === 'combat' || params.roomType === 'advanced_combat') {
    const baseCount = params.roomType === 'advanced_combat' ? 9 : 6;
    const total = Math.max(4, Math.round(baseCount * params.scale.enemyCountMultiplier));
    for (let i = 0; i < total; i++) {
      const p = spawnSpot(true);
      const tid = pool.standard[Math.floor(rng() * pool.standard.length)];
      const elite = rng() < params.scale.eliteChance * 0.5;
      list.push(createScaledDungeonEnemy(params.nextEnemyId(), tid, p.x, p.y, params.scale, elite));
    }
    return list;
  }

  return list;
}
