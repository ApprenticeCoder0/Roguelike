import {
  BossArchetype,
  ChestTier,
  EliteModifier,
  EnemyArchetype,
  EnemyRace,
  EnemyTier,
  PowerClass,
} from './types';
import {
  ARCHETYPE_DEFAULT_RACE,
  getDefaultPowerClassForEnemy,
  RACE_DEFINITIONS,
} from './bestiary';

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
    primaryNamePt: 'Impacto Sísmico & Bigorna',
    specialNamePt: 'Investida Blindada + Terremoto',
    descPt: 'Colosso de Ferro • Barragem pesada, impacto sísmico telegrafado e investida blindada seguida de onda de choque.',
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
    primaryNamePt: 'Casulos Venenosos & Rajada Ácida',
    specialNamePt: 'Bote + Nova de Esporos Tóxicos',
    descPt: 'Mãe do Enxame • Gera casulos que eclodem, dispara rajadas ácidas e detona anéis de esporos com teias.',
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
    primaryNamePt: 'Prisão de Relâmpagos & Leque Voltaico',
    specialNamePt: 'Tempestade em Cruz + Raios em Vetor',
    descPt: 'Senhor dos Raios • Cercos de relâmpagos telegrafados, raios perseguidores na rota e cruz voltaica.',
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
    primaryNamePt: 'Zona Profana & Leque Necrótico',
    specialNamePt: 'Pilares da Cripta + Colheita de Almas',
    descPt: 'Rei dos Caídos • Ergue sentinelas blindadas, fecha a arena com erupções da cripta e drena almas em anel.',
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
    primaryNamePt: 'Salto Dimensional & Corte em Tesoura',
    specialNamePt: 'F2: Ecos da Fenda & Singularidade',
    descPt: 'Caçador Dimensional (2 Fases) • Emboscadas telegrafadas em tesoura e colapso gravitacional na Fase II.',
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
    primaryNamePt: 'Sopro Cônico & Rastro de Magma',
    specialNamePt: 'F2: Crateras Dracônicas & Mergulho Ígneo',
    descPt: 'Devorador Ígneo (2 Fases) • Sopro em cone, investida com chamas persistentes e chuva de meteoros na Fase II.',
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
    primaryNamePt: 'Feixes Estelares & Mísseis Orbitais',
    specialNamePt: '3 Fases: Buraco Negro & Supernova',
    descPt: 'Entidade Suprema (3 Fases) • Alterna dobras táticas, singularidades gravitacionais e Colapso Cósmico na Fase III.',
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
    specialNamePt: 'Runas de Detonação, Chuva de Monólitos & Eclipse Total (4 Fases)',
    descPt: 'APEX SUPREMO (4 Fases) • Arquimago do 9º Círculo: alterna 9 círculos, Selo Carmesim, Convergência Imperial e Juízo Final.',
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
  rng: () => number = Math.random,
  preferredBosses?: string[]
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

  const biased =
    preferredBosses && preferredBosses.length > 0 && w >= 10
      ? pool.filter((b) => preferredBosses.includes(b))
      : [];
  const activePool = biased.length > 0 && rng() < 0.65 ? biased : pool;
  const nonRecent = activePool.filter((b) => !recentHistory.slice(-2).includes(b));
  const eligible = nonRecent.length > 0 ? nonRecent : activePool;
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
    spawnBoostMult: 1.25,
    aggressionMult: 1.12,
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
    spawnBoostMult: 1.28,
    aggressionMult: 1.12,
    hazardInterval: 3.8,
    rewardChestTier: 'epic',
  },
  high_level_death_wave: {
    id: 'high_level_death_wave',
    name: 'HIGH-LEVEL DEATH WAVE',
    namePt: 'Onda da Morte de Alto Nível',
    descriptionPt: 'Sobreviva ao ataque abissal supremo para invocar um Baú Divino.',
    isHighLevel: true,
    durationSeconds: 32,
    spawnBoostMult: 1.38,
    aggressionMult: 1.16,
    hazardInterval: 2.9,
    rewardChestTier: 'divine',
  },
};

export interface EnemyArchetypeBaseStats {
  baseHp: number;
  speed: number;
  speedJitter?: number;
  damage: number;
  armorRatio: number;
  color: string;
  glowColor: string;
  role: 'swarmer' | 'flanker' | 'ranged' | 'tank' | 'miniboss' | 'elite';
}

export const ENEMY_ARCHETYPE_BASE_STATS: Record<EnemyArchetype, EnemyArchetypeBaseStats> = {
  // Swarmers: low HP, pack pressure
  crawler: { baseHp: 32, speed: 94, speedJitter: 14, damage: 9, armorRatio: 0, color: '#0f172a', glowColor: '#334155', role: 'swarmer' },
  blood_thrall: { baseHp: 40, speed: 112, damage: 13, armorRatio: 0, color: '#7c1d2e', glowColor: '#ff5c6c', role: 'swarmer' },
  // Flankers / Chargers: fast mobility, moderate HP, distinct threat
  stalker: { baseHp: 48, speed: 114, damage: 13, armorRatio: 0, color: '#1e1b4b', glowColor: '#818cf8', role: 'flanker' },
  leaper: { baseHp: 44, speed: 104, damage: 15, armorRatio: 0, color: '#7f1d1d', glowColor: '#ef4444', role: 'flanker' },
  blight_hound: { baseHp: 40, speed: 118, damage: 13, armorRatio: 0, color: '#3f6212', glowColor: '#a3e635', role: 'flanker' },
  rift_hunter: { baseHp: 54, speed: 106, damage: 17, armorRatio: 0, color: '#4c1d95', glowColor: '#c084fc', role: 'flanker' },
  umbral_reaver: { baseHp: 62, speed: 110, damage: 18, armorRatio: 0, color: '#312e81', glowColor: '#6366f1', role: 'flanker' },
  // Ranged / Casters / Area Control: fragile bodies, clear projectile/hazard roles
  spitter: { baseHp: 38, speed: 74, damage: 14, armorRatio: 0, color: '#3b0764', glowColor: '#d946ef', role: 'ranged' },
  artillery: { baseHp: 46, speed: 66, damage: 16, armorRatio: 0, color: '#7c2d12', glowColor: '#f97316', role: 'ranged' },
  plague_carrier: { baseHp: 58, speed: 80, damage: 13, armorRatio: 0, color: '#365314', glowColor: '#84cc16', role: 'ranged' },
  summoner: { baseHp: 68, speed: 62, damage: 13, armorRatio: 0, color: '#312e81', glowColor: '#a855f7', role: 'ranged' },
  brood_weaver: { baseHp: 50, speed: 82, damage: 14, armorRatio: 0, color: '#1e3528', glowColor: '#6ce856', role: 'ranged' },
  fallen_acolyte: { baseHp: 58, speed: 74, damage: 16, armorRatio: 0, color: '#5c4218', glowColor: '#f3d078', role: 'ranged' },
  star_wraith: { baseHp: 64, speed: 88, damage: 17, armorRatio: 0, color: '#2b1b47', glowColor: '#d957c8', role: 'ranged' },
  thorn_stalker: { baseHp: 56, speed: 82, damage: 14, armorRatio: 0, color: '#15803d', glowColor: '#22c55e', role: 'ranged' },
  void_eye: { baseHp: 64, speed: 84, damage: 18, armorRatio: 0, color: '#3b0764', glowColor: '#ec4899', role: 'ranged' },
  // Bruisers / Tanks: slower pace, sturdy armor/shield without brick-wall caps
  frost_sentinel: { baseHp: 74, speed: 70, damage: 16, armorRatio: 0, color: '#1b3b5c', glowColor: '#90e0ef', role: 'tank' },
  soul_drainer: { baseHp: 62, speed: 84, damage: 17, armorRatio: 0, color: '#064e3b', glowColor: '#34d399', role: 'tank' },
  chrono_gear: { baseHp: 84, speed: 68, damage: 17, armorRatio: 0.16, color: '#524028', glowColor: '#d9a74a', role: 'tank' },
  dread_sentinel: { baseHp: 96, speed: 68, damage: 18, armorRatio: 0.20, color: '#1e293b', glowColor: '#34d399', role: 'tank' },
  bulwark: { baseHp: 108, speed: 60, damage: 19, armorRatio: 0.28, color: '#3f3f46', glowColor: '#c89d54', role: 'tank' },
  slag_titan: { baseHp: 122, speed: 60, damage: 20, armorRatio: 0.22, color: '#7c2d12', glowColor: '#fb923c', role: 'tank' },
  // Miniboss & Elite anchor
  goliath: { baseHp: 255, speed: 54, damage: 26, armorRatio: 0.10, color: '#1c1917', glowColor: '#dc2626', role: 'miniboss' },
  elite: { baseHp: 300, speed: 72, damage: 26, armorRatio: 0, color: '#713f12', glowColor: '#eab308', role: 'elite' },
};

/**
 * Multi-dimensional progressive wave difficulty curve:
 * - Phase 1 (W1-5): smooth adaptation and build startup
 * - Phase 2 (W6-10): rising pressure, NO Wave 9 stat wall
 * - Phase 3 (W11-18): tactical synergy & fusion test, Wave 18 remains fair and survivable
 * - Phase 4 (W19-30+): controlled progressive challenge without runaway exponential HP/damage bloat
 */
export function getWaveDifficultyProfile(
  wave: number,
  bossInterval: number = BOSS_WAVE_INTERVAL
): WaveDifficultyProfile {
  const w = Math.max(1, Math.floor(wave));
  const extraW = Math.max(0, w - 30);

  const hpMultiplier =
    1 +
    Math.min(0.88, (w - 1) * 0.22) +
    Math.min(1.70, Math.max(0, w - 5) * 0.34) +
    Math.min(3.84, Math.max(0, w - 10) * 0.48) +
    Math.pow(Math.max(0, w - 12), 1.12) * 0.08 +
    Math.pow(Math.max(0, w - 18), 1.15) * 0.36 +
    (extraW > 0 ? Math.pow(extraW, 1.38) * 1.45 : 0);

  const damageMultiplier =
    1 +
    Math.min(0.68, (w - 1) * 0.068) +
    Math.min(0.45, Math.max(0, w - 11) * 0.045) +
    Math.pow(Math.max(0, w - 21), 0.85) * 0.045 +
    (extraW > 0 ? Math.pow(extraW, 1.02) * 0.16 : 0);

  const speedMultiplier =
    w <= 30
      ? Math.min(1.42, 1 + (w - 1) * 0.022)
      : Math.min(1.92, 1.42 + extraW * 0.011);
  const attackCadenceMultiplier =
    w <= 30
      ? Math.max(0.62, 1 - (w - 1) * 0.020)
      : Math.max(0.42, 0.62 - extraW * 0.005);
  const projectileSpeedMultiplier =
    w <= 30
      ? Math.min(1.42, 1 + (w - 1) * 0.022)
      : Math.min(1.88, 1.42 + extraW * 0.010);
  const enemyArmorBonus =
    w <= 30
      ? Math.min(0.14, Math.max(0, w - 7) * 0.008)
      : Math.min(0.28, 0.14 + extraW * 0.004);

  // Preserve fair Basalt W1..W30 curve, then ramp hard in endless endgame (W31..W100+)
  const bossHpScale =
    1 +
    Math.max(0, w / bossInterval - 1) * 0.24 +
    Math.pow(Math.max(0, w - 15), 1.05) * 0.02 +
    (extraW > 0 ? Math.pow(extraW, 1.50) * 0.195 : 0);

  const spawnInterval =
    w <= 30
      ? Math.max(
          0.42,
          0.96 - Math.min(0.32, (w - 1) * 0.032) - Math.min(0.22, Math.max(0, w - 11) * 0.018)
        )
      : Math.max(0.25, 0.42 - extraW * 0.004);
  const packSize =
    w <= 30
      ? Math.min(11, 4 + Math.floor(w * 0.36))
      : Math.min(19, 11 + Math.floor(extraW / 5));
  const maxConcurrentEnemies =
    w <= 30
      ? Math.min(165, 48 + w * 5)
      : Math.min(205, 165 + Math.floor(extraW * 0.9));
  const eliteChance =
    w < 2
      ? 0
      : w <= 30
      ? Math.min(0.26, 0.04 + (w - 2) * 0.016)
      : Math.min(0.52, 0.26 + extraW * 0.006);
  const maxEliteModifiers = w >= 45 ? 4 : w >= 14 ? 3 : w >= 6 ? 2 : 1;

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
    maxConcurrentEnemies: isBossWave ? Math.max(30, Math.round(maxConcurrentEnemies * (w >= 45 ? 0.82 : 0.70))) : maxConcurrentEnemies,
    eliteChance,
    maxEliteModifiers,
    archetypePool,
    isBossWave,
    bossArchetype,
    secondaryBossArchetype,
    bossMinionThrottle: isBossWave ? (w >= 45 ? 0.72 : 0.56) : 1.0,
  };
}

export interface ResolvedEnemySpawnStats {
  hp: number;
  shieldHp: number;
  armorRatio: number;
  damage: number;
  speed: number;
  race: EnemyRace;
  powerClass: PowerClass;
  color: string;
  glowColor: string;
}

/**
 * Pure single source of truth for normal, elite, and miniboss stats used by GameEngine & tests.
 */
export function resolveEnemySpawnStats(params: {
  type: EnemyArchetype;
  tier: EnemyTier;
  wave: number;
  enemyHpMult?: number;
  enemyDamageMult?: number;
  enemySpeedMult?: number;
  chaosEnemyHpMult?: number;
  arenaEndgameRamp?: number;
  deathEventAggressionMult?: number;
  eliteModifiers?: EliteModifier[];
  speedJitterRoll?: number;
}): ResolvedEnemySpawnStats {
  const profile = getWaveDifficultyProfile(params.wave, BOSS_WAVE_INTERVAL);
  const spec = ENEMY_ARCHETYPE_BASE_STATS[params.type] || ENEMY_ARCHETYPE_BASE_STATS.crawler;
  const race: EnemyRace = ARCHETYPE_DEFAULT_RACE[params.type] || 'aberration';
  const powerClass: PowerClass = getDefaultPowerClassForEnemy(params.tier, params.wave);
  const raceDef = RACE_DEFINITIONS[race];

  const arenaHpMult = params.enemyHpMult ?? 1.0;
  const arenaDmgMult = params.enemyDamageMult ?? 1.0;
  const arenaSpdMult = params.enemySpeedMult ?? 1.0;
  const chaosMult = params.chaosEnemyHpMult ?? 1.0;
  const aggMult = params.deathEventAggressionMult ?? 1.0;
  const ramp = params.arenaEndgameRamp ?? 0;
  const arenaRampMult =
    ramp > 0 && params.wave > 15
      ? Math.pow(1 + (params.wave - 15) * 0.024, Math.max(0.7, ramp * 0.65))
      : 1.0;

  // Normalize promoted archetype elites so a promoted crawler isn't 7x weaker than a native elite
  const effectiveBaseHp =
    params.tier === 'elite' ? Math.max(spec.baseHp, 175) : spec.baseHp;
  const tierHpMult = params.tier === 'elite' ? 2.2 : 1.0;
  const hp = Math.round(
    effectiveBaseHp * profile.hpMultiplier * arenaHpMult * arenaRampMult * chaosMult * tierHpMult
  );

  const rawArmor =
    spec.armorRatio +
    (raceDef?.bonusArmorRatio || 0) * 0.75 +
    profile.enemyArmorBonus +
    (ramp > 0 ? Math.min(0.10, ramp * 0.05) : 0);
  const armorCap = params.wave > 30 || ramp > 0 ? 0.58 : 0.48;
  const armorRatio = Math.min(armorCap, Math.max(0, rawArmor));

  let shieldHp =
    race === 'frostkin'
      ? Math.round(hp * 0.18)
      : params.type === 'dread_sentinel'
      ? Math.round(hp * 0.14)
      : 0;
  if (params.tier === 'elite' && params.eliteModifiers?.includes('temp_shield')) {
    shieldHp = Math.max(shieldHp, Math.round(hp * 0.28));
  }

  const tierDmgMult = params.tier === 'elite' ? 1.12 : 1.0;
  const damage = Math.max(
    1,
    Math.round(spec.damage * profile.damageMultiplier * arenaDmgMult * aggMult * tierDmgMult)
  );

  const jitter = spec.speedJitter ? (params.speedJitterRoll ?? 0.5) * spec.speedJitter : 0;
  let speed = (spec.speed + jitter) * profile.speedMultiplier * arenaSpdMult * aggMult;
  if (params.tier === 'elite' && params.eliteModifiers?.includes('haste')) {
    speed *= 1.24;
  }

  return {
    hp,
    shieldHp,
    armorRatio,
    damage,
    speed,
    race,
    powerClass,
    color: spec.color,
    glowColor: spec.glowColor,
  };
}

export interface ResolvedBossSpawnStats {
  hp: number;
  shieldHp: number;
  armorRatio: number;
  damage: number;
  speed: number;
}

/**
 * Pure single source of truth for Boss stats: preserves Basalt W1..W30 fairness while
 * scaling Chaos W60+ (40M..80M EHP) and apex endgame maps (300M..500M EHP).
 */
export function resolveBossSpawnStats(params: {
  archetype: BossArchetype;
  wave: number;
  bossHpMult?: number;
  bossDamageMult?: number;
  enemySpeedMult?: number;
  chaosEnemyHpMult?: number;
  arenaEndgameRamp?: number;
}): ResolvedBossSpawnStats {
  const def = BOSS_DEFINITIONS[params.archetype];
  const profile = getWaveDifficultyProfile(params.wave, BOSS_WAVE_INTERVAL);
  const raceDef = RACE_DEFINITIONS[def.race];

  const w = Math.max(1, Math.floor(params.wave));
  const extraW = Math.max(0, w - 30);
  const arenaBossHpMult = params.bossHpMult ?? 1.0;
  const arenaBossDmgMult = params.bossDamageMult ?? 1.0;
  const arenaSpdMult = params.enemySpeedMult ?? 1.0;
  const chaosMult = params.chaosEnemyHpMult ?? 1.0;
  const bossChaosMult = chaosMult > 1 ? Math.pow(chaosMult, 0.75) : chaosMult;
  const ramp = params.arenaEndgameRamp ?? 0;

  const effectiveBaseHp =
    extraW > 0 ? Math.max(def.baseHp, 20000 + Math.min(34000, extraW * 1100)) : def.baseHp;
  const arenaRampMult =
    ramp > 0 && w > 15 ? Math.pow(1 + (w - 15) * 0.032, ramp) : 1.0;

  const hp = Math.round(
    effectiveBaseHp * profile.bossHpScale * arenaBossHpMult * arenaRampMult * bossChaosMult
  );

  const armorCap = extraW > 0 || ramp > 0 ? 0.48 : 0.28;
  const post30Armor = extraW > 0 ? Math.min(0.22, extraW * 0.0065) : 0;
  const endgameArmor = ramp > 0 ? Math.min(0.14, ramp * 0.07) : 0;
  const armorRatio = Math.min(
    armorCap,
    (raceDef?.bonusArmorRatio || 0) * 0.65 + (def.ultraHard ? 0.10 : 0.04) + post30Armor + endgameArmor
  );

  const shieldRatio =
    extraW > 0
      ? Math.min(0.45, 0.12 + extraW * 0.010)
      : ramp > 0 && w >= 10
      ? Math.min(0.25, ramp * 0.12)
      : 0;
  const shieldHp = Math.round(hp * shieldRatio);

  const bossDamageWaveScale =
    w <= 30
      ? 1 + Math.max(0, w - 5) * 0.036
      : 1.90 + Math.pow(extraW, 0.92) * 0.065;
  const damage = Math.max(
    12,
    Math.round(def.damage * bossDamageWaveScale * arenaBossDmgMult * (def.ultraHard ? 1.08 : 1.0))
  );

  const speedWaveScale =
    w <= 30
      ? Math.min(1.26, 1 + Math.max(0, w - 5) * 0.01)
      : Math.min(1.52, 1.26 + extraW * 0.005);
  const speed = def.speed * speedWaveScale * arenaSpdMult;

  return {
    hp,
    shieldHp,
    armorRatio,
    damage,
    speed,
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
