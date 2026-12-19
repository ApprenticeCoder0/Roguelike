import { SummonKind } from './types';

export type ElementalistSpiritKind =
  | 'fire_spirit_common'
  | 'stone_spirit_common'
  | 'fire_spirit_elite'
  | 'stone_spirit_elite'
  | 'fire_spirit_king'
  | 'stone_spirit_king'
  | 'god_of_spirits';

export type SpiritTierRank = 1 | 2 | 3 | 4;

export type SpiritAttackPattern =
  | 'ember_twin_bolts'
  | 'basalt_boulder'
  | 'solar_flare_fan'
  | 'seismic_shockwave'
  | 'infernal_pillar_cascade'
  | 'telluric_meteor_bastion'
  | 'sovereign_tri_storm';

export interface SpiritSpriteFrames {
  idleA: string[];
  idleB: string[];
  cast: string[];
  palette: Record<string, string>;
  pixelSize: number;
  outlineColor: string;
}

export interface SpiritBehaviorSpec {
  kind: ElementalistSpiritKind;
  element: 'fire' | 'stone' | 'divine';
  tier: 'common' | 'elite' | 'king' | 'god';
  rank: SpiritTierRank;
  titlePt: string;
  archetypeLabelPt: string;
  attackSummaryPt: string;
  attackPattern: SpiritAttackPattern;
  range: number;
  baseCooldown: number;
  castWindupDuration: number;
  spawnDuration: number;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  auraRadius: number;
  orbitRing: 'inner' | 'mid' | 'flank' | 'crown';
  orbitSpeed: number;
  bobAmplitude: number;
  bobSpeed: number;
  projectileCount: number;
  shockwaveRadius: number;
  pillarCount: number;
  chainTargets: number;
  shieldGrant: number;
  shieldEveryCasts: number;
  sprites: SpiritSpriteFrames;
}

export const ELEMENTALIST_SPIRIT_KINDS: readonly ElementalistSpiritKind[] = [
  'fire_spirit_common',
  'stone_spirit_common',
  'fire_spirit_elite',
  'stone_spirit_elite',
  'fire_spirit_king',
  'stone_spirit_king',
  'god_of_spirits',
] as const;

export function isElementalistSpirit(kind: SummonKind | string): kind is ElementalistSpiritKind {
  return (ELEMENTALIST_SPIRIT_KINDS as readonly string[]).includes(kind);
}

// =============================================================================
// 16-Bit Dark Fantasy Humanoid Spirit Mage Pixel Matrices
// Exact row widths verified by unit tests. No legs (hovering etheric silhouettes),
// no skeletons, no generic orbs — distinct mage hoods/crowns, robes, hands & staves.
// =============================================================================

const FIRE_COMMON_IDLE_A = [
  '......F.......',
  '.....FLF......',
  '....FMMMF.....',
  '....MMMMM.....',
  '...DMKKKMD....',
  '...DKWKWDMD...',
  '...DMKKKMD....',
  '....DLLLD..F..',
  '...DMMMMD.FWF.',
  '..DMMLLMMD.G..',
  '..WM.MM.MD.G..',
  '...DMMMMD..G..',
  '...DMLMMD..G..',
  '....DMMD......',
  '....DMMD......',
  '.....DMD......',
  '....D..M......',
  '........D.....',
];

const FIRE_COMMON_IDLE_B = [
  '.....F........',
  '....FLF.......',
  '....FMMMF.....',
  '....MMMMM.....',
  '...DMKKKMD....',
  '...DKWKWDMD...',
  '...DMKKKMD....',
  '....DLLLD..W..',
  '...DMMMMD.FLF.',
  '..DMMLLMMD.G..',
  '..FM.MM.MD.G..',
  '...DMMMMD..G..',
  '...DMMLMD..G..',
  '....DMMD......',
  '....DMMD......',
  '.....MD.......',
  '.....M..D.....',
  '....D.........',
];

const FIRE_COMMON_CAST = [
  '.....FF.......',
  '....FWLF......',
  '....FMMMF.....',
  '....MMMMM.....',
  '...DMKKKMD.W..',
  '...DKWKWDMWFW.',
  '...DMKKKMD.F..',
  '.W..DLLLD.LGL.',
  'FWFDMMMMD..G..',
  '..DMMLLMMD.G..',
  '...DMMMMD..G..',
  '...DMLMMD.....',
  '...DMMMMD.....',
  '....DMMD......',
  '....DMLD......',
  '.....DMD......',
  '....D..D......',
  '..............',
];

const STONE_COMMON_IDLE_A = [
  '....LLLLLL....',
  '...LMMMMMML...',
  '...MMDDDDMM...',
  '...DKKKKKKD...',
  '...DKWKKWKD...',
  '...DKKKKKKD...',
  '..LDMGGGGMDL..',
  '.LMMDMMMMDMML.',
  '.DMM.MLLD.MMD.',
  '..LM.DMMD.ML..',
  '.....DMMD..F..',
  '...DDMMMMDDW..',
  '...DMMLLMMD...',
  '...DMD..DMD...',
  '....D....D....',
  '....M....D....',
  '.....D..M.....',
  '..............',
];

const STONE_COMMON_IDLE_B = [
  '....LLLLLL....',
  '...LMMMMMML...',
  '...MMDDDDMM...',
  '...DKKKKKKD...',
  '...DKWKKWKD...',
  '...DKKKKKKD...',
  '..LDMGGGGMDL..',
  '.LMMDMMMMDMML.',
  '.DMM.MLLD.MMD.',
  '..LM.DMMD.ML..',
  '..F..DMMD.....',
  '..WDDMMMMDD...',
  '...DMMLLMMD...',
  '...DMD..DMD...',
  '....M....M....',
  '.....D..D.....',
  '....D....M....',
  '..............',
];

const STONE_COMMON_CAST = [
  '....FFLLFF....',
  '...LMMMMMML...',
  '...MMDDDDMM...',
  '...DKKKKKKD...',
  '...DKWKKWKD...',
  '...DKKKKKKD...',
  '.FLLDMGGMDLLF.',
  'FWWMDMMMMDMWWF',
  '.F..MLLDMM..F.',
  '....DMMMMD....',
  '...DDMMMMDD...',
  '...DMMLLMMD...',
  '...DMDMMMD....',
  '....DM..MD....',
  '....D....D....',
  '.....M..M.....',
  '..............',
  '..............',
];

const FIRE_ELITE_IDLE_A = [
  '..F..........F..',
  '..FL..YYYY..LF..',
  '..FM..MMMF..MF..',
  '...FMLLLLMMMF...',
  '...DMKKKKKKMD...',
  '...DKWKKKWKMD...',
  '...DMKKKKKKMD...',
  '..F.DYLLLYD..W..',
  '.FLDDMMMMMDDWFW.',
  '.DMDMMLYLLMD.G..',
  '..D.DMMMMMD..G..',
  '.W..DMLYMMD..G..',
  '.F..DMMMMMD..G..',
  '....DMMLMMD..G..',
  '....DMM.MMD..G..',
  '...DM.M.M.MD....',
  '...L..D.D..L....',
  '..F...M.M...F...',
  '......D.D.......',
  '................',
];

const FIRE_ELITE_IDLE_B = [
  '...F........F...',
  '..FL..YYYY..LF..',
  '..FM..FMMM..MF..',
  '...FMLLLLMMMF...',
  '...DMKKKKKKMD...',
  '...DKWKKKWKMD...',
  '...DMKKKKKKMD...',
  '..F.DYLLLYD.FWF.',
  '.FLDDMMMMMDD.W..',
  '.DMDMMLYLLMD.G..',
  '..D.DMMMMMD..G..',
  '.L..DMMYLMD..G..',
  '.W..DMMMMMD..G..',
  '....DMLMMMD..G..',
  '....DMM.MMD..G..',
  '...D.MM.MM.D....',
  '...F..D.D..F....',
  '.....M...M......',
  '.....D...D......',
  '................',
];

const FIRE_ELITE_CAST = [
  '.F...FYYYYF...F.',
  '.FL..YYWWYY..LF.',
  '..FM.FMMMMF.MF..',
  '...FMLLLLMMMF...',
  '...DMKKKKKKMD.W.',
  '...DKWKKKWKMDWYW',
  '...DMKKKKKKMD.F.',
  'FWF.DYLLLYD..FLF',
  '.L.DDMMMMMDD.G..',
  '...DMMLYLLMD.G..',
  '...DMMMMMMD..G..',
  '....DMLYLMD..G..',
  '....DMMMMMD..G..',
  '...DDMMLMMDD....',
  '...DMM..MMD.....',
  '..FL.D..D.LF....',
  '..F..M..M..F....',
  '.....D..D.......',
  '................',
  '................',
];

const STONE_ELITE_IDLE_A = [
  '......YYYY......',
  '.....LFFFFL.....',
  '....LMMMMMML....',
  '.LL.MMDDDDMM.LL.',
  'LFFLDKKKKKKDLFFL',
  '.DD.DKWKKWKD.DD.',
  '....DKKKKKKD..W.',
  '..Y.DMYYYYMD.YFY',
  '.LMMDMMMMMMD.LGL',
  '.DMMDMLLYLMD..G.',
  '..L.DMMMMMMD..G.',
  '....DMMLYMMD..G.',
  '....DMMMMMMD..G.',
  '...DDMMLMMMDD.G.',
  '...DMMD..DMMD...',
  '...LMD....DML...',
  '....D..YY..D....',
  '...M...FF...M...',
  '....D......D....',
  '................',
];

const STONE_ELITE_IDLE_B = [
  '......YYYY......',
  '.....LFFFFL.....',
  '.LL.LMMMMMML.LL.',
  'LFFLMMDDDDMMLFFL',
  '.DD.DKKKKKKD.DD.',
  '....DKWKKWKD..W.',
  '....DKKKKKKD.YFY',
  '..Y.DMYYYYMD.LGL',
  '.LMMDMMMMMMD..G.',
  '.DMMDMLLYLMD..G.',
  '..L.DMMMMMMD..G.',
  '....DMMLYMMD..G.',
  '....DMMMMMMD..G.',
  '...DDMMLMMMDD.G.',
  '...DMMD..DMMD...',
  '...LMD....DML...',
  '...D...FF...D...',
  '....M..YY..M....',
  '.....D....D.....',
  '................',
];

const STONE_ELITE_CAST = [
  '.....YFFFFY.....',
  '.FF..LWWWWL..FF.',
  'LYYL.MMMMMM.LYYL',
  '.DD.MMDDDDMM.DD.',
  '....DKKKKKKD..W.',
  '....DKWKKWKD.WYW',
  '.W..DKKKKKKD.LFL',
  'FYF.DMYYYYMD.LGL',
  '.L.DDMMMMMMDD.G.',
  '...DMMLYLLMD..G.',
  '...DMMMMMMD...G.',
  '....DMLYLMD...G.',
  '....DMMMMMD...G.',
  '...DDMMLMMMDD.G.',
  '...DMM.YY.MMD...',
  '..LLMD.FF.DMLL..',
  '..D..D....D..D..',
  '......M..M......',
  '................',
  '................',
];

const FIRE_KING_IDLE_A = [
  '....Y...WW...Y....',
  '...YFY.YFFY.YFY...',
  '..FFYYYYWWYYYYFF..',
  '.FL.MMDDDDDDMM.LF.',
  '.FM.DKKKKKKKKD.MF.',
  '.DD.DKWWKKWWKD.DD.',
  '..F.DKKKKKKKKD..W.',
  '.FLDDYLYWWYLYDDWFW',
  'FLMMDDMMLYMMDDM.G.',
  'DM.DDMMLYYLMMDD.G.',
  '..W.DMMLLLLMMD..G.',
  '.FL.DMMYWWYMMD..G.',
  '....DMMLLLLMMD..G.',
  '...DDMMMLYMMMDD.G.',
  '...DMMMMLYMMMMD.G.',
  '..FDMMLD..DLMMDF..',
  '..FM.MD.FF.DM.MF..',
  '.FF..D..LL..D..FF.',
  '....F...MM...F....',
  '....L...DD...L....',
  '.....D......D.....',
  '..................',
];

const FIRE_KING_IDLE_B = [
  '....Y...WW...Y....',
  '...YFY.YFFY.YFY...',
  '..FFYYYYWWYYYYFF..',
  '.FL.MMDDDDDDMM.LF.',
  '.FM.DKKKKKKKKD.MF.',
  '.DD.DKWWKKWWKD.DD.',
  '.F..DKKKKKKKKD.FWF',
  'FLFDDYLYWWYLYDD.W.',
  'DM.DDMMLYYLMMDD.G.',
  '.L..DMMLYYLMMD..G.',
  '.W..DMMLLLLMMD..G.',
  '.F..DMMYWWYMMD..G.',
  '....DMMLLLLMMD..G.',
  '...DDMMMLYMMMDD.G.',
  '...DMMMMLYMMMMD.G.',
  '..FDMMLD..DLMMDF..',
  '..FM.MD.LL.DM.MF..',
  '..F..D..FF..D..F..',
  '.....F..LL..F.....',
  '.....D..MM..D.....',
  '........DD........',
  '..................',
];

const FIRE_KING_CAST = [
  '.F..Y..WWWW..Y..F.',
  'FL.YFY.YFFY.YFY.LF',
  '..FFYYYYWWYYYYFF..',
  '...MMMDDDDDDMMM...',
  '..FDDKKKKKKKKDDF..',
  '..FD.KWWKKWWK.DFW.',
  '.WW..DKKKKKKKKDWWW',
  'FWF.DYLYWWYLYD.FWF',
  '.F.DDMMLYYLMMDD.G.',
  '...DDMMLWWLMMDD.G.',
  '....DMMLLLLMMD..G.',
  '....DMMYWWYMMD..G.',
  '...DDMMLYYLMMDD.G.',
  '...DMMMLYYMMMMD.G.',
  '..FDMMLD..DLMMDF..',
  '..FMMMD.FF.DMMMF..',
  '.FF..D..WW..D..FF.',
  '.L...F..FF..F...L.',
  '.....D..LL..D.....',
  '........MM........',
  '..................',
  '..................',
];

const STONE_KING_IDLE_A = [
  '....B...BB...B....',
  '...BYB.YYYY.BYB...',
  '..BBYYYYWWYYYYBB..',
  'LL..MMDDDDDDMM..LL',
  'FFL.DKKKKKKKKD.LFF',
  'LML.DKWWKKWWKD.LML',
  '.D..DKKKKKKKKD..D.',
  '.BY.DMYYWWYYMD.BYB',
  'LMMDDMMMYYMMMDD.W.',
  'DMM.DMMBYYBMMD.BYB',
  '.L..DMMLLLLMMD..G.',
  '....DMMYWWYMMD..G.',
  '....DMMLLLLMMD..G.',
  '...DDMMMYYMMMDD.G.',
  '...DMMMBYYBMMMD.G.',
  '..LDMMLD..DLMMDL..',
  '..DM.MD.YY.DM.MD..',
  '..L..D..FF..D..L..',
  '...D...M..M...D...',
  '...L...D..D...L...',
  '....D........D....',
  '..................',
];

const STONE_KING_IDLE_B = [
  '....B...BB...B....',
  '...BYB.YYYY.BYB...',
  '..BBYYYYWWYYYYBB..',
  'FFL.MMDDDDDDMM.LFF',
  'LML.DKKKKKKKKD.LML',
  '.D..DKWWKKWWKD..D.',
  'LL..DKKKKKKKKD..LL',
  '.BY.DMYYWWYYMD.BWB',
  'LMMDDMMMYYMMMDD.Y.',
  'DMM.DMMBYYBMMD..G.',
  '.L..DMMLLLLMMD..G.',
  '....DMMYWWYMMD..G.',
  '....DMMLLLLMMD..G.',
  '...DDMMMYYMMMDD.G.',
  '...DMMMBYYBMMMD.G.',
  '..LDMMLD..DLMMDL..',
  '..DM.MD.FF.DM.MD..',
  '..L..D..YY..D..L..',
  '...M...D..D...M...',
  '....D..M..M..D....',
  '........DD........',
  '..................',
];

const STONE_KING_CAST = [
  '..BBY...WW...YBB..',
  '.BYYB..YBBY..BYYB.',
  '..BBYYYYWWYYYYBB..',
  'LFF.MMDDDDDDMM.FFL',
  '.DD.DKKKKKKKKD.DD.',
  '.W..DKWWKKWWKD..W.',
  'BWB.DKKKKKKKKD.BWB',
  '.Y.DDMYYWWYYMDD.G.',
  '...DDMMBWWBMMDD.G.',
  '....DMMLLLLMMD..G.',
  '....DMMYWWYMMD..G.',
  '...DDMMBYYBMMDD.G.',
  '...DMMMYYYYMMMD.G.',
  '..LDMMLD..DLMMDL..',
  '..LMMMD.BB.DMMML..',
  '..D..D..WW..D..D..',
  '..L..M..YY..M..L..',
  '.....D..FF..D.....',
  '......M....M......',
  '..................',
  '..................',
  '..................',
];

const GOD_OF_SPIRITS_IDLE_A = [
  '......B....WW....B......',
  '.....BYB..YBBY..BYB.....',
  '....BB.YYYWWWWYYY.BB....',
  '...B.W.BBYYYYYYBB.W.B...',
  '..BW.L.PPDDDDDDPP.L.WB..',
  '.BBL.L.DKKKKKKKKD.L.LBB.',
  '.BYL.L.DKWWKKWWKD.L.LYB.',
  'BWWL.L.DKKKKKKKKD.L.LWWB',
  '.BL.L.MMYLLWWLLYMM.L.LB.',
  'OFO.L.DPMMYYYYMMPD.L.SYS',
  'OWO...DPMMBWWBMMPD...BWB',
  '.O...DDPMMLLLLMMPDD...S.',
  '..B..DDPMLYWWYLMPDD..B..',
  '..L...DPMMLLLLMMPD...L..',
  '..L...DPMMYBBYMMPD...L..',
  '......DPMMLYYLMMPD......',
  '......D.MML..LMM.D......',
  '.......D.ML..LM.D.......',
  '.......D..D..D..D.......',
  '........D..BB..D........',
  '........L..WW..L........',
  '.........Y.FF.Y.........',
  '..........B..B..........',
  '..........YWWY..........',
  '...........BB...........',
  '...........WW...........',
];

const GOD_OF_SPIRITS_IDLE_B = [
  '.....B.....WW.....B.....',
  '....BYB...YBBY...BYB....',
  '...BB..YYYWWWWYYY..BB...',
  '..B.W..BBYYYYYYBB..W.B..',
  '.BW.L..PPDDDDDDPP..L.WB.',
  'BBL.L..DKKKKKKKKD..L.LBB',
  'BYL.L..DKWWKKWWKD..L.LYB',
  '.WWL.L.DKKKKKKKKD.L.LWW.',
  '.BL.L.MMYLLWWLLYMM.L.LB.',
  '.O..L.DPMMYYYYMMPD.L..S.',
  'OFO...DPMMBWWBMMPD...SYS',
  'OWO..DDPMMLLLLMMPDD..BWB',
  '..W..DDPMLYWWYLMPDD..W..',
  '..B...DPMMLLLLMMPD...B..',
  '..L...DPMMYBBYMMPD...L..',
  '......DPMMLYYLMMPD......',
  '......D.MML..LMM.D......',
  '.......D.ML..LM.D.......',
  '.......D..D..D..D.......',
  '........D..WW..D........',
  '........B..BB..B........',
  '.........L.FF.L.........',
  '..........Y..Y..........',
  '..........BWWB..........',
  '...........YY...........',
  '...........WW...........',
];

const GOD_OF_SPIRITS_CAST = [
  '...B..W...WWWW...W..B...',
  '..BYB.BY..YBBY..YB.BYB..',
  '...BB.BYYYWWWWYYYB.BB...',
  '.BW.W..BBYYYYYYBB..W.WB.',
  'BBL.L..PPDDDDDDPP..L.LBB',
  'BYL.L..DKKKKKKKKD..L.LYB',
  '.WL.L..DKWWKKWWKD..L.LW.',
  'OFO.MM.DKKKKKKKKD.MM.SYS',
  'OWO.MMYLLWWWWLLYMM.B.BWB',
  '.O..DDPMMYYYYMMPDD...S..',
  '..W.DDPMMBWWBMMPDD..W...',
  '..B.DDPMLWWWWLMPDD..B...',
  '....DDPMLYWWYLMPDD......',
  '.....DPMMLLLLMMPD.......',
  '.....DPMMYBBYMMPD.......',
  '......DPMMLWWLMPD.......',
  '......D.MML..LMM.D......',
  '.......D.ML..LM.D.......',
  '........D.D..D.D........',
  '........B..WW..B........',
  '.........W.BB.W.........',
  '.........Y.FF.Y.........',
  '..........BWWB..........',
  '...........YY...........',
  '...........WW...........',
  '........................',
];

export const SPIRIT_BEHAVIOR_SPECS: Record<ElementalistSpiritKind, SpiritBehaviorSpec> = {
  fire_spirit_common: {
    kind: 'fire_spirit_common',
    element: 'fire',
    tier: 'common',
    rank: 1,
    titlePt: 'Espírito de Fogo Comum',
    archetypeLabelPt: 'Acólito Ígnis · Rank I',
    attackSummaryPt: '2 Fagulhas Duplas + Queimadura leve',
    attackPattern: 'ember_twin_bolts',
    range: 380,
    baseCooldown: 1.05,
    castWindupDuration: 0.24,
    spawnDuration: 0.65,
    primaryColor: '#f97316',
    secondaryColor: '#fed7aa',
    glowColor: '#ef4444',
    auraRadius: 16,
    orbitRing: 'inner',
    orbitSpeed: 1.75,
    bobAmplitude: 3.5,
    bobSpeed: 3.2,
    projectileCount: 2,
    shockwaveRadius: 0,
    pillarCount: 0,
    chainTargets: 0,
    shieldGrant: 0,
    shieldEveryCasts: 0,
    sprites: {
      idleA: FIRE_COMMON_IDLE_A,
      idleB: FIRE_COMMON_IDLE_B,
      cast: FIRE_COMMON_CAST,
      palette: {
        D: '#7c2d12',
        M: '#c2410c',
        L: '#f97316',
        F: '#fed7aa',
        W: '#fff5e4',
        K: '#1b0e0a',
        G: '#5c3520',
      },
      pixelSize: 2.1,
      outlineColor: '#090705',
    },
  },
  stone_spirit_common: {
    kind: 'stone_spirit_common',
    element: 'stone',
    tier: 'common',
    rank: 1,
    titlePt: 'Espírito de Pedra Comum',
    archetypeLabelPt: 'Acólito Basalto · Rank I',
    attackSummaryPt: 'Estilhaço de Rocha com empurrão e lentidão',
    attackPattern: 'basalt_boulder',
    range: 370,
    baseCooldown: 1.45,
    castWindupDuration: 0.28,
    spawnDuration: 0.65,
    primaryColor: '#a8a29e',
    secondaryColor: '#e7e5e4',
    glowColor: '#c89d54',
    auraRadius: 16,
    orbitRing: 'inner',
    orbitSpeed: 1.45,
    bobAmplitude: 2.6,
    bobSpeed: 2.4,
    projectileCount: 1,
    shockwaveRadius: 48,
    pillarCount: 0,
    chainTargets: 0,
    shieldGrant: 0,
    shieldEveryCasts: 0,
    sprites: {
      idleA: STONE_COMMON_IDLE_A,
      idleB: STONE_COMMON_IDLE_B,
      cast: STONE_COMMON_CAST,
      palette: {
        D: '#292524',
        M: '#57534e',
        L: '#a8a29e',
        F: '#e7e5e4',
        W: '#fde047',
        K: '#141210',
        G: '#92400e',
      },
      pixelSize: 2.1,
      outlineColor: '#090705',
    },
  },
  fire_spirit_elite: {
    kind: 'fire_spirit_elite',
    element: 'fire',
    tier: 'elite',
    rank: 2,
    titlePt: 'Espírito de Fogo de Elite',
    archetypeLabelPt: 'Piromante Ígnis · Rank II',
    attackSummaryPt: 'Leque de 3 Orbes Solares + Detonação Ígnea',
    attackPattern: 'solar_flare_fan',
    range: 420,
    baseCooldown: 1.2,
    castWindupDuration: 0.3,
    spawnDuration: 0.9,
    primaryColor: '#ef4444',
    secondaryColor: '#fb923c',
    glowColor: '#facc15',
    auraRadius: 22,
    orbitRing: 'mid',
    orbitSpeed: 1.5,
    bobAmplitude: 4.5,
    bobSpeed: 3.0,
    projectileCount: 3,
    shockwaveRadius: 68,
    pillarCount: 0,
    chainTargets: 0,
    shieldGrant: 0,
    shieldEveryCasts: 0,
    sprites: {
      idleA: FIRE_ELITE_IDLE_A,
      idleB: FIRE_ELITE_IDLE_B,
      cast: FIRE_ELITE_CAST,
      palette: {
        D: '#5b1212',
        M: '#991b1b',
        L: '#ef4444',
        F: '#fb923c',
        Y: '#facc15',
        W: '#fef9c3',
        K: '#170909',
        G: '#78350f',
      },
      pixelSize: 2.25,
      outlineColor: '#090705',
    },
  },
  stone_spirit_elite: {
    kind: 'stone_spirit_elite',
    element: 'stone',
    tier: 'elite',
    rank: 2,
    titlePt: 'Espírito de Pedra de Elite',
    archetypeLabelPt: 'Guardião Monolito · Rank II',
    attackSummaryPt: 'Onda Sísmica Expansiva + Tremor Secundário',
    attackPattern: 'seismic_shockwave',
    range: 400,
    baseCooldown: 1.65,
    castWindupDuration: 0.32,
    spawnDuration: 0.9,
    primaryColor: '#d6d3d1',
    secondaryColor: '#f59e0b',
    glowColor: '#a8a29e',
    auraRadius: 23,
    orbitRing: 'mid',
    orbitSpeed: 1.25,
    bobAmplitude: 3.2,
    bobSpeed: 2.2,
    projectileCount: 0,
    shockwaveRadius: 96,
    pillarCount: 1,
    chainTargets: 0,
    shieldGrant: 0,
    shieldEveryCasts: 0,
    sprites: {
      idleA: STONE_ELITE_IDLE_A,
      idleB: STONE_ELITE_IDLE_B,
      cast: STONE_ELITE_CAST,
      palette: {
        D: '#1f1c19',
        M: '#44403c',
        L: '#a8a29e',
        F: '#d6d3d1',
        Y: '#f59e0b',
        W: '#fef3c7',
        K: '#0f0e0d',
        G: '#292524',
      },
      pixelSize: 2.25,
      outlineColor: '#090705',
    },
  },
  fire_spirit_king: {
    kind: 'fire_spirit_king',
    element: 'fire',
    tier: 'king',
    rank: 3,
    titlePt: 'Rei Espírito do Fogo',
    archetypeLabelPt: 'Solaris, Monarca das Chamas · Rank III',
    attackSummaryPt: '3 Pilares Infernais em Cascata + Anel Solar',
    attackPattern: 'infernal_pillar_cascade',
    range: 470,
    baseCooldown: 1.48,
    castWindupDuration: 0.36,
    spawnDuration: 1.2,
    primaryColor: '#facc15',
    secondaryColor: '#ea580c',
    glowColor: '#ef4444',
    auraRadius: 29,
    orbitRing: 'flank',
    orbitSpeed: 1.0,
    bobAmplitude: 5.5,
    bobSpeed: 2.6,
    projectileCount: 0,
    shockwaveRadius: 118,
    pillarCount: 3,
    chainTargets: 0,
    shieldGrant: 0,
    shieldEveryCasts: 0,
    sprites: {
      idleA: FIRE_KING_IDLE_A,
      idleB: FIRE_KING_IDLE_B,
      cast: FIRE_KING_CAST,
      palette: {
        D: '#4c140e',
        M: '#9a1c1c',
        L: '#ea580c',
        F: '#facc15',
        Y: '#fde047',
        W: '#fffdf0',
        K: '#140706',
        G: '#78350f',
      },
      pixelSize: 2.4,
      outlineColor: '#090705',
    },
  },
  stone_spirit_king: {
    kind: 'stone_spirit_king',
    element: 'stone',
    tier: 'king',
    rank: 3,
    titlePt: 'Rei Espírito da Pedra',
    archetypeLabelPt: 'Terravorn, Monarca Telúrico · Rank III',
    attackSummaryPt: 'Chuva de 3 Meteoros Telúricos + Bastião de Escudo',
    attackPattern: 'telluric_meteor_bastion',
    range: 460,
    baseCooldown: 1.85,
    castWindupDuration: 0.4,
    spawnDuration: 1.2,
    primaryColor: '#d4a24c',
    secondaryColor: '#f3d078',
    glowColor: '#a8a29e',
    auraRadius: 30,
    orbitRing: 'flank',
    orbitSpeed: 0.88,
    bobAmplitude: 3.8,
    bobSpeed: 2.0,
    projectileCount: 0,
    shockwaveRadius: 126,
    pillarCount: 3,
    chainTargets: 0,
    shieldGrant: 16,
    shieldEveryCasts: 2,
    sprites: {
      idleA: STONE_KING_IDLE_A,
      idleB: STONE_KING_IDLE_B,
      cast: STONE_KING_CAST,
      palette: {
        D: '#1c1917',
        M: '#44403c',
        L: '#78716c',
        F: '#d6d3d1',
        Y: '#d4a24c',
        B: '#f3d078',
        W: '#fffbeb',
        K: '#0d0c0b',
        G: '#78350f',
      },
      pixelSize: 2.4,
      outlineColor: '#090705',
    },
  },
  god_of_spirits: {
    kind: 'god_of_spirits',
    element: 'divine',
    tier: 'god',
    rank: 4,
    titlePt: 'Deus dos Espíritos',
    archetypeLabelPt: 'Soberano Tri-Elemental · Rank IV',
    attackSummaryPt: 'Corrente Celeste (3x) + Pilar Solar + Onda Telúrica + 2 Lâminas Astrais',
    attackPattern: 'sovereign_tri_storm',
    range: 540,
    baseCooldown: 1.0,
    castWindupDuration: 0.42,
    spawnDuration: 1.55,
    primaryColor: '#fff5e4',
    secondaryColor: '#fde047',
    glowColor: '#c084fc',
    auraRadius: 38,
    orbitRing: 'crown',
    orbitSpeed: 0.72,
    bobAmplitude: 6.5,
    bobSpeed: 2.3,
    projectileCount: 2,
    shockwaveRadius: 142,
    pillarCount: 1,
    chainTargets: 3,
    shieldGrant: 10,
    shieldEveryCasts: 3,
    sprites: {
      idleA: GOD_OF_SPIRITS_IDLE_A,
      idleB: GOD_OF_SPIRITS_IDLE_B,
      cast: GOD_OF_SPIRITS_CAST,
      palette: {
        D: '#2d2240',
        M: '#583c75',
        P: '#1e162e',
        L: '#e8dcc8',
        Y: '#d4a24c',
        B: '#fde047',
        W: '#fffdf5',
        O: '#f97316',
        F: '#fed7aa',
        S: '#a8a29e',
        K: '#0d0a12',
      },
      pixelSize: 2.5,
      outlineColor: '#090705',
    },
  },
};

export function getSpiritBehaviorSpec(kind: SummonKind | string): SpiritBehaviorSpec | null {
  if (!isElementalistSpirit(kind)) return null;
  return SPIRIT_BEHAVIOR_SPECS[kind];
}

export interface SpiritOrbitTarget {
  x: number;
  y: number;
  elevationY: number;
}

/**
 * Computes a well-separated hovering escort formation around the Elementalist:
 * - God of Spirits hovers sovereignly above/behind the hero like a divine patron.
 * - Kings flank widely on opposite sides at elevated height.
 * - Elites patrol a wider outer arc with gentle figure-8 drift.
 * - Common acolytes accompany closer to the hero on opposite flanks.
 */
export function computeSpiritOrbitPosition(
  playerX: number,
  playerY: number,
  spec: SpiritBehaviorSpec,
  slotInRing: number,
  totalInRing: number,
  runTime: number,
  phaseOffset: number
): SpiritOrbitTarget {
  const safeTotal = Math.max(1, totalInRing);
  const bob = Math.sin(runTime * spec.bobSpeed + phaseOffset) * spec.bobAmplitude;
  const swayX = Math.sin(runTime * (spec.bobSpeed * 0.55) + phaseOffset * 1.3) * (6 + spec.rank * 2);

  if (spec.orbitRing === 'crown') {
    const hoverX = Math.sin(runTime * spec.orbitSpeed + phaseOffset) * 26;
    const hoverY = -102 + Math.cos(runTime * spec.orbitSpeed * 0.8 + phaseOffset) * 8;
    return {
      x: playerX + hoverX,
      y: playerY + hoverY,
      elevationY: bob,
    };
  }

  if (spec.orbitRing === 'flank') {
    const side = slotInRing % 2 === 0 ? -1 : 1;
    const baseDistX = 114 + Math.floor(slotInRing / 2) * 34;
    const baseOffsetY = -16 + Math.sin(runTime * spec.orbitSpeed + phaseOffset) * 16;
    return {
      x: playerX + side * baseDistX + swayX * 0.6,
      y: playerY + baseOffsetY,
      elevationY: bob,
    };
  }

  if (spec.orbitRing === 'mid') {
    const baseAngle = Math.PI * 0.35 + (slotInRing / safeTotal) * Math.PI * 2;
    const angle = baseAngle + runTime * 0.55;
    const rx = 88;
    const ry = 68;
    return {
      x: playerX + Math.cos(angle) * rx + swayX * 0.35,
      y: playerY + Math.sin(angle) * ry + 10,
      elevationY: bob,
    };
  }

  // 'inner' common acolytes
  const baseAngle = (slotInRing / safeTotal) * Math.PI * 2 + Math.PI * 0.8;
  const angle = baseAngle + runTime * 0.88;
  const rx = 58;
  const ry = 46;
  return {
    x: playerX + Math.cos(angle) * rx,
    y: playerY + Math.sin(angle) * ry + 2,
    elevationY: bob,
  };
}

/**
 * Computes normalized progress [0..1] for summon entrance and cast animations.
 */
export function computeSpiritSpawnProgress(spawnTimer: number | undefined, spec: SpiritBehaviorSpec): number {
  if (!spawnTimer || spawnTimer <= 0) return 1;
  return Math.max(0, Math.min(1, 1 - spawnTimer / Math.max(0.1, spec.spawnDuration)));
}

export function getSpiritTierBadgePt(tier: SpiritBehaviorSpec['tier']): string {
  switch (tier) {
    case 'common':
      return 'RANK I';
    case 'elite':
      return 'RANK II';
    case 'king':
      return 'RANK III';
    case 'god':
      return 'SUPREMO';
  }
}

/**
 * Generates crisp offscreen PNG data URLs for contract modal previews (browser only).
 */
export function renderSpiritPreviewMatrix(kind: ElementalistSpiritKind): {
  matrix: string[];
  palette: Record<string, string>;
  outlineColor: string;
} {
  const spec = SPIRIT_BEHAVIOR_SPECS[kind];
  return {
    matrix: spec.sprites.idleA,
    palette: spec.sprites.palette,
    outlineColor: spec.sprites.outlineColor,
  };
}
