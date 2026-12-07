import {
  BossArchetype,
  ChestTier,
  EliteModifier,
  EnemyArchetype,
  EnemyRace,
  PowerClass,
} from './types';

export const WAVE_DURATION_SECONDS = 35;
export const BOSS_WAVE_INTERVAL = 5;

export interface WaveDifficultyProfile {
  wave: number;
  hpMultiplier: number;
  damageMultiplier: number;
  speedMultiplier: number;
  attackCadenceMultiplier: number; // < 1 means faster enemy cooldowns
  projectileSpeedMultiplier: number;
  enemyArmorBonus: number; // Progressive wave resistance (0..0.32)
  bossHpScale: number;
  spawnInterval: number;
  packSize: number;
  maxConcurrentEnemies: number;
  eliteChance: number;
  maxEliteModifiers: number;
  archetypePool: EnemyArchetype[];
  isBossWave: boolean;
  bossArchetype?: BossArchetype;
  secondaryBossArchetype?: BossArchetype;
  bossMinionThrottle: number;
}

export interface BossDefinition {
  archetype: BossArchetype;
  name: string;
  titlePt: string;
  race: EnemyRace;
  powerClass: PowerClass;
  tierRoman: string;
  ultraHard?: boolean;
  minWave?: number;
  baseHp: number;
  speed: number;
  damage: number;
  dmgMult: number;
  color: string;
  glowColor: string;
  auraColor: string;
  primaryNamePt: string;
  specialNamePt: string;
  descPt: string;
  rewardChestTier: ChestTier;
}

export const BOSS_DEFINITIONS: Record<BossArchetype, BossDefinition> = {
  // --- TIER I..III (Early Guardians & Mirror Pantheon I-III) ---
  wraith: {
    archetype: 'wraith',
    name: 'MALTHAEL, O CEIFADOR DE CINZAS',
    titlePt: 'Malthael — O Ceifador de Cinzas',
    race: 'undead',
    powerClass: 'tier_1',
    tierRoman: 'TIER I',
    baseHp: 2400,
    speed: 68,
    damage: 30,
    dmgMult: 1.0,
    color: '#2c3d3b',
    glowColor: '#47c98a',
    auraColor: 'rgba(71, 201, 138, 0.24)',
    primaryNamePt: 'Foices Boomerang Preditivas',
    specialNamePt: 'Guilhotina em X + Corte Espectral',
    descPt: 'Caçador Furtivo • Foices boomerang que retornam + guilhotina cruzada preditiva.',
    rewardChestTier: 'rare',
  },
  seraph: {
    archetype: 'seraph',
    name: 'CASSIEL, O SERAFIM CAÍDO',
    titlePt: 'Cassiel — O Serafim Caído',
    race: 'celestial',
    powerClass: 'tier_2',
    tierRoman: 'TIER II',
    baseHp: 3100,
    speed: 72,
    damage: 34,
    dmgMult: 1.15,
    color: '#8c6222',
    glowColor: '#d9a74a',
    auraColor: 'rgba(217, 167, 74, 0.25)',
    primaryNamePt: 'Cruz Solar Travada no Alvo',
    specialNamePt: 'Julgamento das Lanças Celestiais',
    descPt: 'Artilheiro Celestial • Cruz solar travada no jogador + salva de lanças douradas.',
    rewardChestTier: 'rare',
  },
  pontiff: {
    archetype: 'pontiff',
    name: 'AURELIUS, O PONTÍFICE OSSUÁRIO',
    titlePt: 'Aurelius — O Pontífice Ossuário',
    race: 'undead',
    powerClass: 'tier_3',
    tierRoman: 'TIER III',
    baseHp: 3700,
    speed: 58,
    damage: 38,
    dmgMult: 1.25,
    color: '#232f4f',
    glowColor: '#5ce1f2',
    auraColor: 'rgba(92, 225, 242, 0.26)',
    primaryNamePt: 'Pilares Rúnicos na Rota de Fuga',
    specialNamePt: 'Catedral Fechada (Corredor Sagrado)',
    descPt: 'Inquisidor Rúnico • Pilares alinhados na rota de fuga + orbes arcanos aceleradores.',
    rewardChestTier: 'epic',
  },
  iron_colossus: {
    archetype: 'iron_colossus',
    name: 'IRON COLOSSUS',
    titlePt: 'Colosso de Ferro — Guardião Ancestral',
    race: 'construct',
    powerClass: 'tier_3',
    tierRoman: 'TIER III',
    baseHp: 4000,
    speed: 50,
    damage: 42,
    dmgMult: 1.3,
    color: '#52525b',
    glowColor: '#d96b27',
    auraColor: 'rgba(217, 107, 39, 0.25)',
    primaryNamePt: 'Impacto Sísmico Telegrafado',
    specialNamePt: 'Investida Blindada',
    descPt: 'Colosso de Ferro • Golpe sísmico em área e investida com janela de vulnerabilidade.',
    rewardChestTier: 'epic',
  },

  // --- TIER IV..VI (Mid Pantheon) ---
  behemoth: {
    archetype: 'behemoth',
    name: 'GORATH, O BEHEMOTH ABISSAL',
    titlePt: 'Gorath — O Behemoth Abissal',
    race: 'infernal',
    powerClass: 'tier_4',
    tierRoman: 'TIER IV',
    baseHp: 4900,
    speed: 56,
    damage: 45,
    dmgMult: 1.45,
    color: '#541d18',
    glowColor: '#f27d24',
    auraColor: 'rgba(242, 125, 36, 0.27)',
    primaryNamePt: 'Investida Brutal + Fissura Frontal',
    specialNamePt: 'Terremoto de Choque & Chuva de Magma',
    descPt: 'Colosso de Investida • Avança sobre o alvo e espalha estilhaços de magma.',
    rewardChestTier: 'epic',
  },
  brood_matriarch: {
    archetype: 'brood_matriarch',
    name: 'BROOD MATRIARCH',
    titlePt: 'Matriarca da Prole — Mãe do Enxame',
    race: 'arachnid',
    powerClass: 'tier_4',
    tierRoman: 'TIER IV',
    baseHp: 4700,
    speed: 56,
    damage: 40,
    dmgMult: 1.35,
    color: '#3f6212',
    glowColor: '#84cc16',
    auraColor: 'rgba(132, 204, 22, 0.25)',
    primaryNamePt: 'Ovos de Prole Venenosa',
    specialNamePt: 'Nova de Esporos Tóxicos',
    descPt: 'Mãe do Enxame • Gera casulos que eclodem saltadores e dispara anéis de esporos.',
    rewardChestTier: 'epic',
  },
  arachne: {
    archetype: 'arachne',
    name: 'NYXARA, A RAINHA ARACNÍDEA',
    titlePt: 'Nyxara — A Rainha Aracnídea',
    race: 'arachnid',
    powerClass: 'tier_5',
    tierRoman: 'TIER V',
    baseHp: 5800,
    speed: 74,
    damage: 46,
    dmgMult: 1.55,
    color: '#3c2154',
    glowColor: '#6ce856',
    auraColor: 'rgba(108, 232, 86, 0.26)',
    primaryNamePt: 'Ninho Ácido na Posição do Alvo',
    specialNamePt: 'Emboscada da Viúva (Teia + Cuspe)',
    descPt: 'Emboscadora Venenosa • Cria poças ácidas persistentes e anéis de teia paralisantes.',
    rewardChestTier: 'epic',
  },
  storm_tyrant: {
    archetype: 'storm_tyrant',
    name: 'STORM TYRANT',
    titlePt: 'Tirano da Tempestade — Senhor dos Raios',
    race: 'celestial',
    powerClass: 'tier_5',
    tierRoman: 'TIER V',
    baseHp: 5600,
    speed: 66,
    damage: 48,
    dmgMult: 1.55,
    color: '#1e3a8a',
    glowColor: '#facc15',
    auraColor: 'rgba(250, 204, 21, 0.26)',
    primaryNamePt: 'Descarga de Relâmpagos',
    specialNamePt: 'Leque Voltaico',
    descPt: 'Senhor dos Raios • Invoca raios telegrafados e rajadas elétricas concentradas.',
    rewardChestTier: 'epic',
  },
  glacier: {
    archetype: 'glacier',
    name: 'BOREAS, O MONARCA GLACIAL',
    titlePt: 'Boreas — O Monarca Glacial',
    race: 'frostkin',
    powerClass: 'tier_6',
    tierRoman: 'TIER VI',
    baseHp: 6800,
    speed: 62,
    damage: 50,
    dmgMult: 1.7,
    color: '#1f4e78',
    glowColor: '#90e0ef',
    auraColor: 'rgba(144, 224, 239, 0.28)',
    primaryNamePt: 'Lanças de Gelo de Alta Velocidade',
    specialNamePt: 'Prisão Glacial (Cerco + Implosão)',
    descPt: 'Controle de Área • Cercos de estalactites e rajadas glaciais imunes a congelamento.',
    rewardChestTier: 'epic',
  },
  grave_sovereign: {
    archetype: 'grave_sovereign',
    name: 'GRAVE SOVEREIGN',
    titlePt: 'Soberano das Tumbas — Rei dos Caídos',
    race: 'undead',
    powerClass: 'tier_6',
    tierRoman: 'TIER VI',
    baseHp: 6600,
    speed: 55,
    damage: 50,
    dmgMult: 1.65,
    color: '#312e81',
    glowColor: '#34d399',
    auraColor: 'rgba(52, 211, 153, 0.26)',
    primaryNamePt: 'Zona Profana + Guarda Ossuária',
    specialNamePt: 'Leque Necrótico',
    descPt: 'Rei dos Caídos • Ergue sentinelas blindadas e amaldiçoa o solo.',
    rewardChestTier: 'divine',
  },

  // --- TIER VII..VIII (High Pantheon) ---
  tempest: {
    archetype: 'tempest',
    name: 'VOLTARIS, ARCONTE DA TEMPESTADE',
    titlePt: 'Voltaris — Arconte da Tempestade',
    race: 'celestial',
    powerClass: 'tier_7',
    tierRoman: 'TIER VII',
    baseHp: 7800,
    speed: 84,
    damage: 54,
    dmgMult: 1.85,
    color: '#34497a',
    glowColor: '#ffe64d',
    auraColor: 'rgba(255, 230, 77, 0.28)',
    primaryNamePt: 'Trovão Preditivo + Cadeia',
    specialNamePt: 'Passo Relâmpago + Flanqueio',
    descPt: 'Velocista Relâmpago • Teleporta para flanquear o alvo e dispara feixes instantâneos.',
    rewardChestTier: 'divine',
  },
  rift_stalker: {
    archetype: 'rift_stalker',
    name: 'RIFT STALKER',
    titlePt: 'Predador da Fenda — Caçador Dimensional',
    race: 'voidborn',
    powerClass: 'tier_7',
    tierRoman: 'TIER VII',
    baseHp: 7600,
    speed: 78,
    damage: 54,
    dmgMult: 1.85,
    color: '#4c1d95',
    glowColor: '#c084fc',
    auraColor: 'rgba(192, 132, 252, 0.28)',
    primaryNamePt: 'Salto Dimensional',
    specialNamePt: 'Nova do Vazio',
    descPt: 'Caçador Dimensional • Dobra o espaço para emboscar e irradia orbes do vazio.',
    rewardChestTier: 'divine',
  },
  bloodlord: {
    archetype: 'bloodlord',
    name: 'MALAKOR, O LORDE CARMESIM',
    titlePt: 'Malakor — O Lorde Carmesim',
    race: 'vampiric',
    powerClass: 'tier_8',
    tierRoman: 'TIER VIII',
    baseHp: 8900,
    speed: 74,
    damage: 58,
    dmgMult: 2.0,
    color: '#6e141e',
    glowColor: '#ff5c6c',
    auraColor: 'rgba(255, 92, 108, 0.28)',
    primaryNamePt: 'Enxame de Orbes Teleguiados',
    specialNamePt: 'Sifão Carmesim (Drena & Cura)',
    descPt: 'Vampiro Sanguinário • Invoca esferas teleguiadas de sangue e drena HP para se curar.',
    rewardChestTier: 'divine',
  },
  ember_wyrm: {
    archetype: 'ember_wyrm',
    name: 'EMBER WYRM',
    titlePt: 'Serpe das Brasas — O Devorador',
    race: 'infernal',
    powerClass: 'tier_8',
    tierRoman: 'TIER VIII',
    baseHp: 9200,
    speed: 72,
    damage: 60,
    dmgMult: 2.05,
    color: '#7f1d1d',
    glowColor: '#f97316',
    auraColor: 'rgba(249, 115, 22, 0.28)',
    primaryNamePt: 'Rastro de Magma',
    specialNamePt: 'Sopro das Brasas',
    descPt: 'Devorador Ígneo • Incendeia a arena deixando zonas em chamas e projéteis vulcânicos.',
    rewardChestTier: 'divine',
  },

  // --- TIER IX..X (Apex Guardians) ---
  warden: {
    archetype: 'warden',
    name: 'KRONOS, GUARDIÃO DO RELÓGIO',
    titlePt: 'Kronos — Guardião do Relógio Mecânico',
    race: 'construct',
    powerClass: 'tier_9',
    tierRoman: 'TIER IX',
    baseHp: 11200,
    speed: 64,
    damage: 64,
    dmgMult: 2.25,
    color: '#8c6222',
    glowColor: '#d9a74a',
    auraColor: 'rgba(217, 167, 74, 0.30)',
    primaryNamePt: 'Ponteiros Giratórios + Precisão',
    specialNamePt: 'Paradoxo Temporal (Zona Lenta)',
    descPt: 'Arquiteto Mecânico • Feixes em cruz de engrenagens e campos que desaceleram o alvo.',
    rewardChestTier: 'divine',
  },
  chronos: {
    archetype: 'chronos',
    name: 'ASTRALIS, O ORÁCULO CÓSMICO',
    titlePt: 'Astralis — O Oráculo Cósmico',
    race: 'cosmic',
    powerClass: 'tier_10',
    tierRoman: 'TIER X • APEX',
    baseHp: 13200,
    speed: 72,
    damage: 70,
    dmgMult: 2.5,
    color: '#312a5c',
    glowColor: '#d957c8',
    auraColor: 'rgba(217, 87, 200, 0.32)',
    primaryNamePt: 'Feixes Estelares Convergentes',
    specialNamePt: 'Buraco Negro Gravitacional',
    descPt: 'Entidade Suprema • Cria singularidades que puxam o jogador antes do colapso cósmico.',
    rewardChestTier: 'divine',
  },

  // --- 6 NEW ULTRA HARD BOSSES (Waves 15..30+) ---
  obsidian_monarch: {
    archetype: 'obsidian_monarch',
    name: 'MALAKAR, MONARCA DE OBSIDIANA',
    titlePt: 'Malakar — O Monarca de Obsidiana',
    race: 'construct',
    powerClass: 'tier_7',
    tierRoman: 'ULTRA HARD • VII',
    ultraHard: true,
    minWave: 15,
    baseHp: 14500,
    speed: 64,
    damage: 66,
    dmgMult: 2.2,
    color: '#1e1b2e',
    glowColor: '#f59e0b',
    auraColor: 'rgba(245, 158, 11, 0.30)',
    primaryNamePt: 'Lanças Tectônicas em Cruz',
    specialNamePt: 'Égide Rúnica + Terremoto Duplo',
    descPt: 'ULTRA HARD • Alterna posturas de armadura sísmica e detona anéis duplos com fissuras diagonais.',
    rewardChestTier: 'divine',
  },
  void_architect: {
    archetype: 'void_architect',
    name: 'ZALVETH, ARQUITETO DO VAZIO',
    titlePt: 'Zalveth — O Arquiteto do Vazio',
    race: 'voidborn',
    powerClass: 'tier_8',
    tierRoman: 'ULTRA HARD • VIII',
    ultraHard: true,
    minWave: 20,
    baseHp: 17500,
    speed: 78,
    damage: 70,
    dmgMult: 2.35,
    color: '#3b0764',
    glowColor: '#a855f7',
    auraColor: 'rgba(168, 85, 247, 0.32)',
    primaryNamePt: 'Grade Dimensional de Fendas',
    specialNamePt: 'Singularidade de Puxão + Raios Cruzados',
    descPt: 'ULTRA HARD • Dobra a arena com fendas em grade que fecham corredores e atraem para o colapso.',
    rewardChestTier: 'divine',
  },
  scarlet_seraph: {
    archetype: 'scarlet_seraph',
    name: 'SERAPHINA, A SERAFIM ESCARLATE',
    titlePt: 'Seraphina — A Serafim Escarlate',
    race: 'vampiric',
    powerClass: 'tier_8',
    tierRoman: 'ULTRA HARD • VIII',
    ultraHard: true,
    minWave: 22,
    baseHp: 19200,
    speed: 86,
    damage: 74,
    dmgMult: 2.45,
    color: '#7f1d1d',
    glowColor: '#fb7185',
    auraColor: 'rgba(251, 113, 133, 0.32)',
    primaryNamePt: 'Voo Rasante & Plumas Sangrentas',
    specialNamePt: 'Coroa Carmesim (Sifão Duplo + Anel)',
    descPt: 'ULTRA HARD • Investidas aéreas rápidas seguidas de anéis de sifão vampírico que punem imobilidade.',
    rewardChestTier: 'divine',
  },
  abyssal_leviathan: {
    archetype: 'abyssal_leviathan',
    name: 'KRAKORAX, O LEVIATÃ ABISSAL',
    titlePt: 'Krakorax — O Leviatã Abissal',
    race: 'frostkin',
    powerClass: 'tier_9',
    tierRoman: 'ULTRA HARD • IX',
    ultraHard: true,
    minWave: 25,
    baseHp: 23500,
    speed: 70,
    damage: 78,
    dmgMult: 2.6,
    color: '#0c4a6e',
    glowColor: '#22d3ee',
    auraColor: 'rgba(34, 211, 238, 0.32)',
    primaryNamePt: 'Maremoto Gélido Preditivo',
    specialNamePt: 'Vórtice Glacial + Espiral de Lanças',
    descPt: 'ULTRA HARD • Imune a congelamento; cria zonas de desaceleração abissal enquanto dispara espirais criogênicas.',
    rewardChestTier: 'divine',
  },
  entropy_weaver: {
    archetype: 'entropy_weaver',
    name: 'NYXIA, A TECELÃ DA ENTROPIA',
    titlePt: 'Nyxia — A Tecelã da Entropia',
    race: 'cosmic',
    powerClass: 'tier_9',
    tierRoman: 'ULTRA HARD • IX',
    ultraHard: true,
    minWave: 27,
    baseHp: 26500,
    speed: 82,
    damage: 82,
    dmgMult: 2.75,
    color: '#4a044e',
    glowColor: '#e879f9',
    auraColor: 'rgba(232, 121, 249, 0.34)',
    primaryNamePt: 'Feixes Paradoxais Acelerados',
    specialNamePt: 'Ruptura Temporal (Campos Lentos + Boomerangs)',
    descPt: 'ULTRA HARD • Combina campos de distorção temporal com foices cósmicas que retornam em ângulo fechado.',
    rewardChestTier: 'divine',
  },
  eclipse_sovereign: {
    archetype: 'eclipse_sovereign',
    name: 'SOLARIS ECLIPSE, ARQUIMAGO DO 9º CÍRCULO',
    titlePt: 'Solaris Eclipse — Arquimago do 9º Círculo',
    race: 'celestial',
    powerClass: 'tier_10',
    tierRoman: 'APEX SUPREMO • 9º CÍRCULO',
    ultraHard: true,
    minWave: 30,
    baseHp: 68000,
    speed: 92,
    damage: 118,
    dmgMult: 3.8,
    color: '#210924',
    glowColor: '#ff387d',
    auraColor: 'rgba(255, 42, 122, 0.38)',
    primaryNamePt: 'Estrela do Juízo & Lâminas do Eclipse',
    specialNamePt: '9º Círculo: Runas de Detonação & Chuva de Monólitos',
    descPt: 'APEX SUPREMO • Arquimago do 9º Círculo: conjura 9 círculos concêntricos, Estrela do Juízo de 8 pontas, Lâminas do Eclipse em leque, Runas de Detonação e Chuva de Monólitos.',
    rewardChestTier: 'divine',
  },
};

export const ULTRA_HARD_BOSS_IDS: BossArchetype[] = [
  'obsidian_monarch',
  'void_architect',
  'scarlet_seraph',
  'abyssal_leviathan',
  'entropy_weaver',
  'eclipse_sovereign',
];

export const BOSS_ORDER_BY_TIER: BossArchetype[] = [
  'wraith',
  'seraph',
  'pontiff',
  'iron_colossus',
  'behemoth',
  'brood_matriarch',
  'arachne',
  'storm_tyrant',
  'glacier',
  'grave_sovereign',
  'tempest',
  'rift_stalker',
  'bloodlord',
  'ember_wyrm',
  'obsidian_monarch',
  'void_architect',
  'scarlet_seraph',
  'warden',
  'abyssal_leviathan',
  'entropy_weaver',
  'chronos',
  'eclipse_sovereign',
];

export const BOSS_ROTATION = BOSS_ORDER_BY_TIER;

const COMPATIBLE_DUAL_BOSS_PAIRS: Array<[BossArchetype, BossArchetype]> = [
  ['bloodlord', 'pontiff'],
  ['glacier', 'tempest'],
  ['wraith', 'seraph'],
  ['behemoth', 'ember_wyrm'],
  ['arachne', 'rift_stalker'],
  ['storm_tyrant', 'iron_colossus'],
  ['obsidian_monarch', 'scarlet_seraph'],
  ['void_architect', 'seraph'],
  ['abyssal_leviathan', 'tempest'],
  ['entropy_weaver', 'warden'],
  ['chronos', 'eclipse_sovereign'],
];

export function isScheduledBossWave(
  wave: number,
  bossInterval: number = BOSS_WAVE_INTERVAL
): boolean {
  const w = Math.max(1, Math.floor(wave));
  if (w >= bossInterval && w % bossInterval === 0) return true;
  if (w === 3 || w === 7) return true;
  if (w >= 12 && w % bossInterval === 2) return true;
  return false;
}

export function selectBossEncounterForWave(
  wave: number,
  recentHistory: BossArchetype[] = [],
  rng: () => number = Math.random
): { primary: BossArchetype; secondary?: BossArchetype } {
  const w = Math.max(1, Math.floor(wave));

  // Guaranteed signature Ultra Hard milestones
  if (w === 15) return { primary: 'obsidian_monarch' };
  if (w === 20) return { primary: 'void_architect' };
  if (w === 22) return { primary: 'scarlet_seraph', secondary: 'bloodlord' };
  if (w === 25) return { primary: 'abyssal_leviathan', secondary: 'tempest' };
  if (w === 27) return { primary: 'entropy_weaver' };
  if (w === 30) return { primary: 'eclipse_sovereign', secondary: 'chronos' };

  let pool: BossArchetype[];
  if (w <= 4) {
    pool = ['wraith', 'seraph', 'iron_colossus'];
  } else if (w <= 6) {
    pool = ['seraph', 'pontiff', 'iron_colossus', 'behemoth'];
  } else if (w <= 9) {
    pool = ['pontiff', 'behemoth', 'brood_matriarch', 'arachne'];
  } else if (w <= 13) {
    pool = ['arachne', 'storm_tyrant', 'glacier', 'grave_sovereign'];
  } else if (w <= 18) {
    pool = ['glacier', 'grave_sovereign', 'tempest', 'rift_stalker', 'obsidian_monarch'];
  } else if (w <= 24) {
    pool = ['bloodlord', 'ember_wyrm', 'warden', 'obsidian_monarch', 'void_architect', 'scarlet_seraph'];
  } else {
    pool = [
      'warden',
      'chronos',
      'obsidian_monarch',
      'void_architect',
      'scarlet_seraph',
      'abyssal_leviathan',
      'entropy_weaver',
      'eclipse_sovereign',
    ];
  }

  const nonRecent = pool.filter((b) => !recentHistory.slice(-2).includes(b));
  const eligible = nonRecent.length > 0 ? nonRecent : pool;
  const primary = eligible[Math.floor(rng() * eligible.length)] || BOSS_ORDER_BY_TIER[0];

  let secondary: BossArchetype | undefined;
  if (w >= 22 && (w % BOSS_WAVE_INTERVAL === 0 || rng() < 0.65)) {
    const matchingPairs = COMPATIBLE_DUAL_BOSS_PAIRS.filter(
      ([a, b]) => a === primary || b === primary
    );
    if (matchingPairs.length > 0) {
      const pair = matchingPairs[Math.floor(rng() * matchingPairs.length)];
      secondary = pair[0] === primary ? pair[1] : pair[0];
    }
  }

  return { primary, secondary };
}

export const ELITE_MODIFIER_META: Record<
  EliteModifier,
  { name: string; namePt: string; badgeColor: string }
> = {
  haste: { name: 'Swift', namePt: 'Veloz', badgeColor: '#38bdf8' },
  explosive_death: { name: 'Volatile', namePt: 'Explosivo', badgeColor: '#f97316' },
  regeneration: { name: 'Regenerating', namePt: 'Regeneração', badgeColor: '#4ade80' },
  elemental_resist: { name: 'Ward-Bound', namePt: 'Resistência Elemental', badgeColor: '#c084fc' },
  reflect_shield: { name: 'Thorn Reflect', namePt: 'Reflexo Arcano', badgeColor: '#facc15' },
  temp_shield: { name: 'Barrier', namePt: 'Escudo Temporário', badgeColor: '#93c5fd' },
  frenzied: { name: 'Frenzied', namePt: 'Frenético', badgeColor: '#ef4444' },
  summoner_aura: { name: 'Swarm Herald', namePt: 'Arauto', badgeColor: '#a3e635' },
};

export interface DeathEventDefinition {
  id: string;
  name: string;
  namePt: string;
  descriptionPt: string;
  isHighLevel: boolean;
  durationSeconds: number;
  spawnBoostMult: number;
  aggressionMult: number;
  hazardInterval: number;
  rewardChestTier: ChestTier;
}

export const DEATH_EVENT_CATALOG: Record<string, DeathEventDefinition> = {
  blood_eclipse: {
    id: 'blood_eclipse',
    name: 'BLOOD ECLIPSE',
    namePt: 'Eclipse Sanguíneo',
    descriptionPt: 'Hordas vampíricas frenéticas surgem sob a lua carmesim.',
    isHighLevel: false,
    durationSeconds: 26,
    spawnBoostMult: 1.45,
    aggressionMult: 1.18,
    hazardInterval: 4.5,
    rewardChestTier: 'rare',
  },
  plague_convergence: {
    id: 'plague_convergence',
    name: 'MIASMA SURGE',
    namePt: 'Surto de Miasma',
    descriptionPt: 'Aracnídeos, portadores de praga e artilharia cercam a arena.',
    isHighLevel: false,
    durationSeconds: 28,
    spawnBoostMult: 1.5,
    aggressionMult: 1.2,
    hazardInterval: 3.5,
    rewardChestTier: 'epic',
  },
  high_level_death_wave: {
    id: 'high_level_death_wave',
    name: 'HIGH-LEVEL DEATH WAVE',
    namePt: 'Onda da Morte de Alto Nível',
    descriptionPt: 'Sobreviva ao ataque abissal supremo para invocar um Baú Divino.',
    isHighLevel: true,
    durationSeconds: 34,
    spawnBoostMult: 1.75,
    aggressionMult: 1.28,
    hazardInterval: 2.6,
    rewardChestTier: 'divine',
  },
};

/**
 * Multi-dimensional progressive wave difficulty curve:
 * - Escalates smoothly through waves 1-10, then steps up with controlled armor/HP/damage curves
 *   so late waves (15-30+) remain genuinely tense without sudden unplayable jumps.
 */
export function getWaveDifficultyProfile(
  wave: number,
  bossInterval: number = BOSS_WAVE_INTERVAL
): WaveDifficultyProfile {
  const w = Math.max(1, Math.floor(wave));
  const tierBlock = Math.floor((w - 1) / 3);

  const hpMultiplier =
    1 +
    (w - 1) * 0.28 +
    Math.pow(Math.max(0, w - 3), 1.42) * 0.16 +
    Math.pow(Math.max(0, w - 15), 1.35) * 0.22;
  const damageMultiplier =
    1 + (w - 1) * 0.11 + tierBlock * 0.09 + Math.max(0, w - 16) * 0.04;
  const speedMultiplier = Math.min(1.92, 1 + (w - 1) * 0.045);
  const attackCadenceMultiplier = Math.max(0.40, 1 - (w - 1) * 0.038);
  const projectileSpeedMultiplier = Math.min(1.85, 1 + (w - 1) * 0.048);
  const enemyArmorBonus = Math.min(0.32, Math.max(0, w - 6) * 0.015);
  const bossHpScale =
    1 + Math.max(0, w / bossInterval - 1) * 0.52 + Math.pow(Math.max(0, w - 12), 1.22) * 0.14;
  const spawnInterval = Math.max(0.17, 0.90 - (w - 1) * 0.045);
  const packSize = Math.min(16, 4 + Math.floor(w * 0.72));
  const maxConcurrentEnemies = Math.min(240, 55 + w * 11);
  const eliteChance = w < 2 ? 0 : Math.min(0.32, 0.04 + (w - 2) * 0.02);
  const maxEliteModifiers = w >= 12 ? 3 : w >= 6 ? 2 : 1;

  const archetypePool: EnemyArchetype[] = ['crawler', 'stalker'];
  if (w >= 2) archetypePool.push('spitter', 'leaper', 'blood_thrall');
  if (w >= 3) archetypePool.push('bulwark', 'artillery', 'brood_weaver', 'blight_hound');
  if (w >= 4) archetypePool.push('plague_carrier', 'frost_sentinel');
  if (w >= 5) archetypePool.push('thorn_stalker');
  if (w >= 6) archetypePool.push('rift_hunter', 'summoner', 'fallen_acolyte');
  if (w >= 7) archetypePool.push('soul_drainer', 'goliath', 'chrono_gear');
  if (w >= 8) archetypePool.push('dread_sentinel');
  if (w >= 9) archetypePool.push('star_wraith');
  if (w >= 10) archetypePool.push('umbral_reaver');
  if (w >= 12) archetypePool.push('slag_titan');
  if (w >= 14) archetypePool.push('void_eye');

  const isBossWave = isScheduledBossWave(w, bossInterval);
  let bossArchetype: BossArchetype | undefined;
  let secondaryBossArchetype: BossArchetype | undefined;

  if (isBossWave) {
    const selected = selectBossEncounterForWave(w, [], () => 0.25);
    bossArchetype = selected.primary;
    secondaryBossArchetype = selected.secondary;
  }

  return {
    wave: w,
    hpMultiplier,
    damageMultiplier,
    speedMultiplier,
    attackCadenceMultiplier,
    projectileSpeedMultiplier,
    enemyArmorBonus,
    bossHpScale,
    spawnInterval,
    packSize,
    maxConcurrentEnemies: isBossWave ? Math.max(30, Math.round(maxConcurrentEnemies * 0.72)) : maxConcurrentEnemies,
    eliteChance,
    maxEliteModifiers,
    archetypePool,
    isBossWave,
    bossArchetype,
    secondaryBossArchetype,
    bossMinionThrottle: isBossWave ? 0.58 : 1.0,
  };
}

/**
 * Coordinates Death Events so they NEVER overlap a Boss Wave or active Boss encounter.
 */
export function getScheduledDeathEventForWave(
  wave: number,
  bossActive: boolean,
  bossInterval: number = BOSS_WAVE_INTERVAL
): DeathEventDefinition | null {
  if (bossActive || isScheduledBossWave(wave, bossInterval)) return null;

  // High-Level Death Wave triggers on waves 8, 14, 19, 24... (strictly non-boss waves)
  if (wave === 8 || (wave >= 14 && wave % 5 === 4)) {
    return DEATH_EVENT_CATALOG.high_level_death_wave;
  }
  if (wave === 4 || wave === 16) {
    return DEATH_EVENT_CATALOG.blood_eclipse;
  }
  if (wave === 11 || wave === 18) {
    return DEATH_EVENT_CATALOG.plague_convergence;
  }
  return null;
}

export function rollEliteModifiers(maxModifiers: number, rng: () => number = Math.random): EliteModifier[] {
  const all: EliteModifier[] = [
    'haste',
    'explosive_death',
    'regeneration',
    'elemental_resist',
    'reflect_shield',
    'temp_shield',
    'frenzied',
    'summoner_aura',
  ];
  const count = Math.max(1, Math.min(maxModifiers, 1 + Math.floor(rng() * maxModifiers)));
  return [...all].sort(() => rng() - 0.5).slice(0, count);
}
