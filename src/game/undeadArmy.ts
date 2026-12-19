import { RACE_DEFINITIONS } from './bestiary';
import { EnemyArchetype, EnemyRace, EnemyTier, SummonKind, UndeadArchetype } from './types';

export type { UndeadArchetype };

export type UndeadTierRank = 1 | 2 | 3;

export interface UndeadSpriteFrames {
  idle: string[];
  walk: string[];
  attack: string[];
  palette: Record<string, string>;
  pixelSize: number;
  outlineColor: string;
}

export interface UndeadArchetypeSpec {
  id: UndeadArchetype;
  defaultKind: 'skeleton_warrior' | 'skeleton_archer' | 'bone_knight';
  rank: UndeadTierRank;
  role: 'melee' | 'ranged_bow' | 'ranged_mage';
  titlePt: string;
  range: number;
  engagementRange: number;
  moveSpeed: number;
  attackWindupDuration: number;
  spawnDuration: number;
  cleaveRadius: number;
  auraRadius: number;
  formationRing: 'vanguard' | 'backline' | 'guard';
  baseGlowColor: string;
  baseAccentColor: string;
  sprites: UndeadSpriteFrames;
}

export const UNDEAD_SUMMON_KINDS: readonly SummonKind[] = [
  'skeleton_warrior',
  'skeleton_archer',
  'bone_knight',
] as const;

export const UNDEAD_ARCHETYPES: readonly UndeadArchetype[] = [
  'soldier',
  'heavy_bruiser',
  'archer',
  'mage',
  'knight',
  'champion',
] as const;

export function isUndeadSummonKind(kind: SummonKind | string): boolean {
  return (UNDEAD_SUMMON_KINDS as readonly string[]).includes(kind);
}

// =============================================================================
// 16-Bit / 32-Bit Dark Fantasy Humanoid Undead Army Pixel Matrices
// Distinct silhouettes, armor plates, tattered cloaks, helms, shields, bows,
// necromantic staves, greatswords & war axes. Zero generic blobs.
// Legend:
//   K = deep eye socket / abyssal dark
//   B = aged bone / skull highlight
//   b = weathered bone mid / shadow
//   D = dark iron / obsidian / deep cloth shadow
//   M = steel / dark armor / grave cloth mid
//   L = rim steel / lit armor / cloak highlight
//   W = wood / leather / aged grip
//   G = brass / rusted gold trim (muted, NOT all-yellow!)
//   C = tattered cape / dark shroud
//   E = spectral necrotic energy (overridden subtly by fallen enemy race soul!)
//   S = bright spectral core highlight
// =============================================================================

// 1. SOLDIER — Skeleton Infantry (Rank I Melee: skull, rusted blade, buckler)
const SOLDIER_IDLE = [
  '......BBBB......',
  '.....BBbbBB.....',
  '.....BKBKBB.....',
  '.....BbbKbB.....',
  '......bBBb...L..',
  '..DD.DMMMMD.LML.',
  '.DMMDMDbbDMD.ML.',
  '.DGLDMDBBDM..W..',
  '.DMMD.DMMD..WW..',
  '..DD..DbbD..W...',
  '......DMMD......',
  '.....DCbbCD.....',
  '.....DC..CD.....',
  '.....bB..Bb.....',
  '.....D....D.....',
  '....DD....DD....',
];

const SOLDIER_WALK = [
  '......BBBB......',
  '.....BBbbBB.....',
  '.....BKBKBB.....',
  '.....BbbKbB.....',
  '......bBBb...L..',
  '..DD.DMMMMD.LML.',
  '.DMMDMDbbDMD.ML.',
  '.DGLDMDBBDM..W..',
  '.DMMD.DMMD..WW..',
  '......DbbD..W...',
  '.....DDMMD......',
  '....DC.bbCD.....',
  '...bB...CD......',
  '...DD....bB.....',
  '.........DD.....',
  '................',
];

const SOLDIER_ATTACK = [
  '......BBBB......',
  '.....BBbbBB.....',
  '.....BKBKBB.....',
  '.....BbbKbB.....',
  '......bBBb......',
  '.DD..DMMMMD.....',
  'DMMD.MDbbDMMW...',
  'DGLD.MDBBD.WWLL.',
  'DMMD..DMMD..LSSL',
  '.DD...DbbD...LLL',
  '......DMMD......',
  '.....DCbbCD.....',
  '....DC...CD.....',
  '....bB....bB....',
  '...DD.....DD....',
  '................',
];

// 2. HEAVY BRUISER — Risen Juggernaut (Rank I/II Heavy Melee: pauldrons & cleaver axe)
const BRUISER_IDLE = [
  '.....DDDDDD..LL...',
  '....DMBBBBMD.LML..',
  '...DMBEBBEBM.LMML.',
  '...DMBBBBBMD..MML.',
  '..DDMDDDDMDD..WW..',
  '.DMMMDMMMMDMD.WW..',
  '.DGLDMDbBDMGL.W...',
  '.DMDDMDbbDDMD.W...',
  '..D..DMMMMD..DW...',
  '.....DCCCCD.......',
  '.....DCbbCD.......',
  '....DDCMMCDD......',
  '....DM.DD.MD......',
  '...DMD....DMD.....',
  '...bBB....BBb.....',
  '..DDD......DDD....',
  '..................',
  '..................',
];

const BRUISER_WALK = [
  '.....DDDDDD...LL..',
  '....DMBBBBMD..LML.',
  '...DMBEBBEBM..LMML',
  '...DMBBBBBMD...MML',
  '..DDMDDDDMDD...WW.',
  '.DMMMDMMMMDMD..WW.',
  '.DGLDMDbBDMGL..W..',
  '.DMDDMDbbDDMD..W..',
  '..D..DMMMMD...DW..',
  '.....DCCCCD.......',
  '....DDCbbCD.......',
  '...DMD.MMCDD......',
  '...bBB..D.MD......',
  '..DDD....DMD......',
  '.........bBB......',
  '........DDD.......',
  '..................',
  '..................',
];

const BRUISER_ATTACK = [
  '.....DDDDDD.......',
  '....DMBBBBMD......',
  '...DMBEBBEBM......',
  '...DMBBBBBMD..LLL.',
  '..DDMDDDDMDD.LSSL.',
  '.DMMMDMMMMDWWWMML.',
  '.DGLDMDbBDMWWWLL..',
  '.DMDDMDbbDDMD..LL.',
  '..D..DMMMMD.......',
  '.....DCCCCD.......',
  '....DDCbbCD.......',
  '....DCMMCDD.......',
  '...DMD..DMD.......',
  '..bBB....bBB......',
  '..DDD....DDD......',
  '..................',
  '..................',
  '..................',
];

// 3. ARCHER — Spectral Skeleton Ranger (Rank I Ranged: hooded cloak, quiver, recurve bow)
const ARCHER_IDLE = [
  '..W...MMMM......',
  '..BW.MMCCMM..W..',
  '..BW.MCKKCM..WL.',
  '...DDMKEEKM..EWL',
  '.....MCbbCM..EWL',
  '....DCMMMCD..EWL',
  '...DCCMBBMDD.EWL',
  '...DCMCMMMDW.EWL',
  '....DCMMMD...WL.',
  '....DC.MMCD..W..',
  '....DC.bbCD.....',
  '....bB.CCbB.....',
  '....DD...DD.....',
  '...DD.....DD....',
  '................',
  '................',
];

const ARCHER_WALK = [
  '..W...MMMM......',
  '..BW.MMCCMM..W..',
  '..BW.MCKKCM..WL.',
  '...DDMKEEKM..EWL',
  '.....MCbbCM..EWL',
  '....DCMMMCD..EWL',
  '...DCCMBBMDD.EWL',
  '...DCMCMMMDW.EWL',
  '....DCMMMD...WL.',
  '...DC..MMCD..W..',
  '..bB...bbCD.....',
  '..DD...CCbB.....',
  '.........DD.....',
  '........DD......',
  '................',
  '................',
];

const ARCHER_ATTACK = [
  '..W...MMMM......',
  '..BW.MMCCMM...W.',
  '..BW.MCKKCM...WL',
  '...DDMKEEKM..WWL',
  '.....MCbbCM..SEL',
  '....DCMMMCDSSSSL',
  '...DCCMBBMWWWWEL',
  '...DCMCMMMD..WWL',
  '....DCMMMD....WL',
  '....DC.MMCD...W.',
  '...DC..bbCD.....',
  '...bB...CCbB....',
  '..DD.....DD.....',
  '................',
  '................',
  '................',
];

// 4. MAGE — Necromantic Conjuror (Rank I/II Ranged Caster: horned cowl, tattered grave-robe, skull staff)
const MAGE_IDLE = [
  '......M.........',
  '.....MMM....ESE.',
  '....MMMMM...SBS.',
  '...DMCCCMD..ESE.',
  '...DKEKEKD...W..',
  '...DKbbbKD...W..',
  '..DDMGGGMDD..W..',
  '.DCMCEECMCWD.W..',
  '.DCCMGGGMCD..W..',
  '..DCMCMMMCD..W..',
  '...DCMCMCD...W..',
  '...DCMMMCD...W..',
  '..DDCMMMCDD..D..',
  '..DCM.E.MCD.....',
  '.DC.C.D.C.CD....',
  '.D..D...D..D....',
  '................',
  '................',
];

const MAGE_WALK = [
  '......M......E..',
  '.....MMM....SBS.',
  '....MMMMM...ESE.',
  '...DMCCCMD...W..',
  '...DKEKEKD...W..',
  '...DKbbbKD...W..',
  '..DDMGGGMDD..W..',
  '.DCMCEECMCWD.W..',
  '.DCCMGGGMCD..W..',
  '..DCMCMMMCD..W..',
  '...DCMCMCD...W..',
  '..DDCMMMCD...D..',
  '..DCMCMMMCD.....',
  '.DC.E.M.C.CD....',
  '.D..D...D..D....',
  '................',
  '................',
  '................',
];

const MAGE_ATTACK = [
  '.....MM...E.SSS.',
  '....MMMM.ESESSSE',
  '...DMCCCMDE.SSS.',
  '...DKEKEKD...W..',
  '...DKbbbKD..EWE.',
  '..DDMGGGMDD..W..',
  '.DC.CEECMCD..W..',
  '..D.MGGGMCD..W..',
  '....MCMMMCD..W..',
  '...DCMCMCD...W..',
  '...DCMMMCD...D..',
  '..DDCMMMCDD.....',
  '..DCM.E.MCD.....',
  '.DC.C.S.C.CD....',
  '.D..D...D..D....',
  '................',
  '................',
  '................',
];

// 5. KNIGHT — Dread Undead Knight (Rank II Elite Melee: horned greathelm, plate, kite shield, greatsword)
const KNIGHT_IDLE = [
  '....L..GG..L...S..',
  '....LLMMMMLL...E..',
  '....DMKKKKMD..LML.',
  '....DKEGGEKD..LML.',
  '....DMMMMMMD..LML.',
  '..DDGMGGGGMGDD.ML.',
  '.DMMMDMMMMDMMDWML.',
  '.DGLDMGEEGMD..WW..',
  '.DLLDMGGGGMD..W...',
  '.DGGDDMMMMDD......',
  '..DDCDCMMCDC......',
  '...DCDCMMCDC......',
  '...DCDM..MDC......',
  '...DMD....DMD.....',
  '...LLD....DLL.....',
  '...DMD....DMD.....',
  '..DDDD....DDDD....',
  '..................',
];

const KNIGHT_WALK = [
  '....L..GG..L...S..',
  '....LLMMMMLL...E..',
  '....DMKKKKMD..LML.',
  '....DKEGGEKD..LML.',
  '....DMMMMMMD..LML.',
  '..DDGMGGGGMGDD.ML.',
  '.DMMMDMMMMDMMDWML.',
  '.DGLDMGEEGMD..WW..',
  '.DLLDMGGGGMD..W...',
  '.DGGDDMMMMDD......',
  '..DDCDCMMCDC......',
  '..DCD..MMCDC......',
  '..DMD..C.MDC......',
  '..LLD....DMD......',
  '.DDDD....LLD......',
  '.........DDDD.....',
  '..................',
  '..................',
];

const KNIGHT_ATTACK = [
  '....L..GG..L......',
  '....LLMMMMLL......',
  '....DMKKKKMD......',
  '....DKEGGEKD......',
  '....DMMMMMMD......',
  '.DD.GMGGGGMGD.....',
  'DMMMDMMMMDMMWWLML.',
  'DGLDMGEEGMDWWLSSSL',
  'DLLDMGGGGMD..LLLML',
  'DGGDDMMMMDD....E..',
  '.DDCDCMMCDC.......',
  '..DCDCMMCDC.......',
  '..DCDM..MDC.......',
  '..LLD....LLD......',
  '.DDDD....DDDD.....',
  '..................',
  '..................',
  '..................',
];

// 6. CHAMPION — Sepulcher Death-Lord (Rank III Miniboss/Elite Conversion: crown helm, cape, spectral halberd)
const CHAMPION_IDLE = [
  '.....E..GG..E...SES.',
  '....LGGMMMMGGL..ELE.',
  '....DLKKKKKKLD..LML.',
  '....DKEESSKEKD..LML.',
  '..E.DMMGGGGMMD..LML.',
  '.LGGGMDDDDDMGGGL.ML.',
  'DMMLMDMGEGMDMLMM.W..',
  'DGLCDMDMMMMDMDCL.W..',
  '.D.CDMMGGGGMMDCL.W..',
  '...CDDCMMMMCDDC..W..',
  '...CDDCMGGMCDD...W..',
  '..CCDDCMMMMC.CC..W..',
  '..CD.DDM..MDD.C..D..',
  '..CC.DMD..DMD.C.....',
  '.....LLD..DLL.......',
  '.....DMD..DMD.......',
  '....DDDD..DDDD......',
  '....................',
  '....................',
  '....................',
];

const CHAMPION_WALK = [
  '.....E..GG..E...SES.',
  '....LGGMMMMGGL..ELE.',
  '....DLKKKKKKLD..LML.',
  '....DKEESSKEKD..LML.',
  '..E.DMMGGGGMMD..LML.',
  '.LGGGMDDDDDMGGGL.ML.',
  'DMMLMDMGEGMDMLMM.W..',
  'DGLCDMDMMMMDMDCL.W..',
  '.D.CDMMGGGGMMDCL.W..',
  '...CDDCMMMMCDDC..W..',
  '...CDDCMGGMCDD...W..',
  '..CCDD.MMMMC.CC..W..',
  '.CC.DDM..MD..C...D..',
  '.C..DMD..DMD........',
  '....LLD..LLD........',
  '...DDDD..DMD........',
  '.........DDDD.......',
  '....................',
  '....................',
  '....................',
];

const CHAMPION_ATTACK = [
  '.....E..GG..E.......',
  '....LGGMMMMGGL......',
  '....DLKKKKKKLD..EE..',
  '....DKEESSKEKD.LSSL.',
  '..E.DMMGGGGMMD.LMML.',
  '.LGGGMDDDDDMGGWWSSL.',
  'DMMLMDMGEGMDMLWWLML.',
  'DGLCDMDMMMMDMD.E.LL.',
  '.D.CDMMGGGGMMD..EE..',
  '...CDDCMMMMCDDC.....',
  '..CCDDCMGGMCDDC.....',
  '..CDDDCMMMMCD.C.....',
  '..C..DDM..MDD.......',
  '.....LLD..LLD.......',
  '....DDDD..DDDD......',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
];

export const UNDEAD_ARCHETYPE_SPECS: Record<UndeadArchetype, UndeadArchetypeSpec> = {
  soldier: {
    id: 'soldier',
    defaultKind: 'skeleton_warrior',
    rank: 1,
    role: 'melee',
    titlePt: 'Guerreiro Morto-Vivo',
    range: 390,
    engagementRange: 30,
    moveSpeed: 214,
    attackWindupDuration: 0.24,
    spawnDuration: 0.65,
    cleaveRadius: 0,
    auraRadius: 12,
    formationRing: 'vanguard',
    baseGlowColor: '#10b981',
    baseAccentColor: '#34d399',
    sprites: {
      idle: SOLDIER_IDLE,
      walk: SOLDIER_WALK,
      attack: SOLDIER_ATTACK,
      palette: {
        K: '#0b0a09',
        B: '#e8dcc8',
        b: '#a89a84',
        D: '#1e1c1a',
        M: '#555d66',
        L: '#b8c0c9',
        W: '#6b4b30',
        G: '#a6854d',
        C: '#2f3a37',
        E: '#34d399',
        S: '#d1fae5',
      },
      pixelSize: 2.15,
      outlineColor: '#090705',
    },
  },
  heavy_bruiser: {
    id: 'heavy_bruiser',
    defaultKind: 'skeleton_warrior',
    rank: 2,
    role: 'melee',
    titlePt: 'Colosso Ressuscitado',
    range: 390,
    engagementRange: 34,
    moveSpeed: 196,
    attackWindupDuration: 0.28,
    spawnDuration: 0.78,
    cleaveRadius: 48,
    auraRadius: 16,
    formationRing: 'vanguard',
    baseGlowColor: '#10b981',
    baseAccentColor: '#34d399',
    sprites: {
      idle: BRUISER_IDLE,
      walk: BRUISER_WALK,
      attack: BRUISER_ATTACK,
      palette: {
        K: '#090807',
        B: '#e3d5be',
        b: '#a1927b',
        D: '#1b1918',
        M: '#4a4540',
        L: '#a69e94',
        W: '#5d3f27',
        G: '#9b773f',
        C: '#293531',
        E: '#34d399',
        S: '#ecfdf5',
      },
      pixelSize: 2.25,
      outlineColor: '#090705',
    },
  },
  archer: {
    id: 'archer',
    defaultKind: 'skeleton_archer',
    rank: 1,
    role: 'ranged_bow',
    titlePt: 'Arqueiro Espectral',
    range: 390,
    engagementRange: 170,
    moveSpeed: 218,
    attackWindupDuration: 0.22,
    spawnDuration: 0.65,
    cleaveRadius: 0,
    auraRadius: 12,
    formationRing: 'backline',
    baseGlowColor: '#059669',
    baseAccentColor: '#6ee7b7',
    sprites: {
      idle: ARCHER_IDLE,
      walk: ARCHER_WALK,
      attack: ARCHER_ATTACK,
      palette: {
        K: '#0a0908',
        B: '#e8dcc8',
        b: '#a89b86',
        D: '#1c2420',
        M: '#364a42',
        L: '#8ba399',
        W: '#6e4c2e',
        G: '#a5844a',
        C: '#273832',
        E: '#34d399',
        S: '#d1fae5',
      },
      pixelSize: 2.15,
      outlineColor: '#090705',
    },
  },
  mage: {
    id: 'mage',
    defaultKind: 'skeleton_archer',
    rank: 2,
    role: 'ranged_mage',
    titlePt: 'Mago Necromântico',
    range: 410,
    engagementRange: 185,
    moveSpeed: 204,
    attackWindupDuration: 0.28,
    spawnDuration: 0.75,
    cleaveRadius: 0,
    auraRadius: 16,
    formationRing: 'backline',
    baseGlowColor: '#10b981',
    baseAccentColor: '#5eead4',
    sprites: {
      idle: MAGE_IDLE,
      walk: MAGE_WALK,
      attack: MAGE_ATTACK,
      palette: {
        K: '#09080c',
        B: '#ece0cb',
        b: '#ab9c86',
        D: '#192029',
        M: '#324754',
        L: '#8ea3b8',
        W: '#634b39',
        G: '#ad8e52',
        C: '#23343d',
        E: '#34d399',
        S: '#ccfbf1',
      },
      pixelSize: 2.2,
      outlineColor: '#090705',
    },
  },
  knight: {
    id: 'knight',
    defaultKind: 'bone_knight',
    rank: 2,
    role: 'melee',
    titlePt: 'Cavaleiro Morto-Vivo',
    range: 400,
    engagementRange: 34,
    moveSpeed: 212,
    attackWindupDuration: 0.26,
    spawnDuration: 0.85,
    cleaveRadius: 68,
    auraRadius: 19,
    formationRing: 'guard',
    baseGlowColor: '#10b981',
    baseAccentColor: '#6ee7b7',
    sprites: {
      idle: KNIGHT_IDLE,
      walk: KNIGHT_WALK,
      attack: KNIGHT_ATTACK,
      palette: {
        K: '#0a0a0c',
        B: '#e5d9c3',
        b: '#9e927f',
        D: '#1a1e24',
        M: '#4a5361',
        L: '#b4c0cf',
        W: '#5e4632',
        G: '#b59252',
        C: '#27363a',
        E: '#34d399',
        S: '#d1fae5',
      },
      pixelSize: 2.38,
      outlineColor: '#090705',
    },
  },
  champion: {
    id: 'champion',
    defaultKind: 'bone_knight',
    rank: 3,
    role: 'melee',
    titlePt: 'Campeão do Sepulcro',
    range: 420,
    engagementRange: 38,
    moveSpeed: 218,
    attackWindupDuration: 0.3,
    spawnDuration: 1.05,
    cleaveRadius: 82,
    auraRadius: 24,
    formationRing: 'guard',
    baseGlowColor: '#10b981',
    baseAccentColor: '#a7f3d0',
    sprites: {
      idle: CHAMPION_IDLE,
      walk: CHAMPION_WALK,
      attack: CHAMPION_ATTACK,
      palette: {
        K: '#09070b',
        B: '#ede3d1',
        b: '#a89a82',
        D: '#15161f',
        M: '#3d4352',
        L: '#dbe4ef',
        W: '#523c2c',
        G: '#cfa85b',
        C: '#233735',
        E: '#34d399',
        S: '#ecfdf5',
      },
      pixelSize: 2.52,
      outlineColor: '#090705',
    },
  },
};

const MAGE_SOURCE_TYPES: ReadonlySet<EnemyArchetype> = new Set([
  'summoner',
  'soul_drainer',
  'star_wraith',
  'void_eye',
  'fallen_acolyte',
  'frost_sentinel',
  'artillery',
  'chrono_gear',
  'dread_sentinel',
]);

const ARCHER_SOURCE_TYPES: ReadonlySet<EnemyArchetype> = new Set([
  'spitter',
  'brood_weaver',
  'thorn_stalker',
  'stalker',
  'rift_hunter',
  'blood_thrall',
  'umbral_reaver',
]);

const HEAVY_SOURCE_TYPES: ReadonlySet<EnemyArchetype> = new Set([
  'bulwark',
  'slag_titan',
  'plague_carrier',
  'goliath',
]);

export interface UndeadConversionSource {
  enemyType: EnemyArchetype;
  enemyRace: EnemyRace;
  enemyTier: EnemyTier;
}

export interface UndeadConversionResult {
  kind: 'skeleton_warrior' | 'skeleton_archer' | 'bone_knight';
  archetype: UndeadArchetype;
  rank: UndeadTierRank;
  accentColor: string;
  label: string;
}

/**
 * Pure helper mapping a defeated enemy's identity (archetype, race, tier)
 * to its undead servant form WITHOUT altering Lich spawn probabilities, caps,
 * or combat damage scaling.
 */
export function resolveUndeadConversion(
  kind: 'skeleton_warrior' | 'skeleton_archer' | 'bone_knight',
  source?: UndeadConversionSource
): UndeadConversionResult {
  const raceDef = source ? RACE_DEFINITIONS[source.enemyRace] : undefined;
  const raceColor =
    source && source.enemyRace !== 'undead' && source.enemyRace !== 'aberration'
      ? raceDef?.badgeColor || '#34d399'
      : '#34d399';

  let archetype: UndeadArchetype;
  if (!source) {
    archetype =
      kind === 'bone_knight'
        ? 'knight'
        : kind === 'skeleton_archer'
        ? 'archer'
        : 'soldier';
  } else if (kind === 'bone_knight') {
    if (source.enemyTier === 'elite' || source.enemyTier === 'miniboss' || source.enemyType === 'goliath') {
      archetype = 'champion';
    } else if (MAGE_SOURCE_TYPES.has(source.enemyType)) {
      archetype = 'knight';
    } else {
      archetype = 'knight';
    }
  } else if (kind === 'skeleton_archer') {
    archetype = MAGE_SOURCE_TYPES.has(source.enemyType) ? 'mage' : 'archer';
  } else {
    archetype = HEAVY_SOURCE_TYPES.has(source.enemyType) ? 'heavy_bruiser' : 'soldier';
  }

  const spec = UNDEAD_ARCHETYPE_SPECS[archetype];
  const shortPrefix =
    archetype === 'champion'
      ? 'Campeão'
      : archetype === 'knight'
      ? 'Cavaleiro'
      : archetype === 'mage'
      ? 'Mago'
      : archetype === 'archer'
      ? 'Arqueiro'
      : archetype === 'heavy_bruiser'
      ? 'Colosso'
      : 'Guerreiro';

  const raceSuffix =
    source && source.enemyRace !== 'undead' && source.enemyRace !== 'aberration' && raceDef
      ? ` ${raceDef.namePt}`
      : ' Morto-Vivo';

  return {
    kind,
    archetype,
    rank: spec.rank,
    accentColor: raceColor,
    label: `${shortPrefix}${raceSuffix}`,
  };
}

export function getUndeadArchetypeSpec(
  kind: SummonKind | string,
  archetype?: UndeadArchetype
): UndeadArchetypeSpec {
  if (archetype && UNDEAD_ARCHETYPE_SPECS[archetype]) {
    return UNDEAD_ARCHETYPE_SPECS[archetype];
  }
  if (kind === 'bone_knight') return UNDEAD_ARCHETYPE_SPECS.knight;
  if (kind === 'skeleton_archer') return UNDEAD_ARCHETYPE_SPECS.archer;
  return UNDEAD_ARCHETYPE_SPECS.soldier;
}

/**
 * Returns the visual default role classification for any enemy archetype
 * (useful for tests & codex preview).
 */
export function classifyEnemyUndeadArchetype(
  enemyType: EnemyArchetype,
  enemyTier: EnemyTier = 'normal'
): UndeadArchetype {
  if (enemyTier === 'elite' || enemyTier === 'miniboss' || enemyType === 'goliath') {
    return 'champion';
  }
  if (MAGE_SOURCE_TYPES.has(enemyType)) return 'mage';
  if (ARCHER_SOURCE_TYPES.has(enemyType)) return 'archer';
  if (HEAVY_SOURCE_TYPES.has(enemyType)) return 'heavy_bruiser';
  return 'soldier';
}

export function computeUndeadSpawnProgress(
  spawnTimer: number | undefined,
  spec: UndeadArchetypeSpec
): number {
  if (!spawnTimer || spawnTimer <= 0) return 1;
  return Math.max(0, Math.min(1, 1 - spawnTimer / Math.max(0.1, spec.spawnDuration)));
}

/**
 * Escort formation around the Lich Commander when no enemy is in chase range:
 * - Vanguard (soldiers/bruisers) holds an outer front/flank arc.
 * - Guard (knights/champions) flanks tightly at the Lich's shoulders.
 * - Backline (archers/mages) marches behind/inner-arc cleanly spaced.
 */
export function computeUndeadFormationPosition(
  playerX: number,
  playerY: number,
  playerFacingAngle: number,
  spec: UndeadArchetypeSpec,
  slotInRing: number,
  totalInRing: number
): { x: number; y: number } {
  const safeTotal = Math.max(1, totalInRing);

  if (spec.formationRing === 'guard') {
    const spread = safeTotal === 1 ? 0 : (slotInRing / (safeTotal - 1) - 0.5) * 2;
    const baseAngle = playerFacingAngle + Math.PI * 0.5 * (slotInRing % 2 === 0 ? 1 : -1) + spread * 0.35;
    const dist = 56 + Math.floor(slotInRing / 2) * 18;
    return {
      x: playerX + Math.cos(baseAngle) * dist,
      y: playerY + Math.sin(baseAngle) * dist,
    };
  }

  if (spec.formationRing === 'vanguard') {
    const arc = Math.min(Math.PI * 0.9, 0.55 * (safeTotal - 1));
    const offset = safeTotal === 1 ? 0 : (slotInRing / (safeTotal - 1) - 0.5) * arc;
    const angle = playerFacingAngle + offset;
    const dist = 76 + (slotInRing % 2) * 14;
    return {
      x: playerX + Math.cos(angle) * dist,
      y: playerY + Math.sin(angle) * dist,
    };
  }

  // backline (archers & mages)
  const rearArc = Math.min(Math.PI * 0.78, 0.52 * (safeTotal - 1));
  const offset = safeTotal === 1 ? 0 : (slotInRing / (safeTotal - 1) - 0.5) * rearArc;
  const angle = playerFacingAngle + Math.PI + offset;
  const dist = 50 + (slotInRing % 2) * 10;
  return {
    x: playerX + Math.cos(angle) * dist,
    y: playerY + Math.sin(angle) * dist,
  };
}

/**
 * Generates a palette copy where ONLY the necrotic energy slots (E & S)
 * are subtly tinted by the defeated enemy's race, keeping dark bone/iron/shroud
 * materials cohesive across the entire undead army.
 */
export function buildUndeadPaletteForAccent(
  spec: UndeadArchetypeSpec,
  accentHex?: string
): Record<string, string> {
  const base = { ...spec.sprites.palette };
  if (!accentHex || accentHex.toLowerCase() === spec.baseAccentColor.toLowerCase()) {
    return base;
  }
  base.E = accentHex;
  // Blend bright core 55% toward warm bone-white so it reads sharply against dark arenas
  const m = accentHex.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (m) {
    const r = Math.min(255, Math.round(parseInt(m[1], 16) * 0.45 + 245 * 0.55));
    const g = Math.min(255, Math.round(parseInt(m[2], 16) * 0.45 + 248 * 0.55));
    const b = Math.min(255, Math.round(parseInt(m[3], 16) * 0.45 + 242 * 0.55));
    base.S = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
  return base;
}
