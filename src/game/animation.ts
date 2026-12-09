/**
 * 16-Bit Dark Fantasy Pixel Art Enemy Animation System
 * Pre-bakes animated pixel-art frames using SpriteBaker for all enemy archetypes and 6 unique bosses.
 */

import { EnemyScaleManager, EnemyType } from './scale';
import { SpriteBaker } from './spriteBaker';
import {
  buildDungeonSpriteFrames,
  buildMirrorBossFrames,
  DungeonSpriteKey,
  MirrorBossKey,
} from './bossSprites';
import { BossArchetype, EnemyTier } from './types';

export type EnemyAnimState = 'walk' | 'hit' | 'death';

export interface EnemyAnimationData {
  walkFrames: number;
  deathFrames: number;
  frameDuration: number;
}

export const ENEMY_ANIM_CONFIG: Record<string, EnemyAnimationData> = {
  crawler: { walkFrames: 4, deathFrames: 4, frameDuration: 0.16 },
  stalker: { walkFrames: 4, deathFrames: 4, frameDuration: 0.14 },
  spitter: { walkFrames: 4, deathFrames: 4, frameDuration: 0.15 },
  elite: { walkFrames: 4, deathFrames: 4, frameDuration: 0.14 },
  goliath: { walkFrames: 4, deathFrames: 4, frameDuration: 0.18 },
  bulwark: { walkFrames: 4, deathFrames: 4, frameDuration: 0.20 },
  artillery: { walkFrames: 4, deathFrames: 4, frameDuration: 0.16 },
  plague_carrier: { walkFrames: 4, deathFrames: 4, frameDuration: 0.15 },
  rift_hunter: { walkFrames: 4, deathFrames: 4, frameDuration: 0.12 },
  summoner: { walkFrames: 4, deathFrames: 4, frameDuration: 0.17 },
  leaper: { walkFrames: 4, deathFrames: 4, frameDuration: 0.13 },
  soul_drainer: { walkFrames: 4, deathFrames: 4, frameDuration: 0.15 },
  // 6 New Race Enemy Archetypes
  brood_weaver: { walkFrames: 4, deathFrames: 4, frameDuration: 0.13 },
  frost_sentinel: { walkFrames: 4, deathFrames: 4, frameDuration: 0.17 },
  fallen_acolyte: { walkFrames: 4, deathFrames: 4, frameDuration: 0.15 },
  blood_thrall: { walkFrames: 4, deathFrames: 4, frameDuration: 0.13 },
  star_wraith: { walkFrames: 4, deathFrames: 4, frameDuration: 0.14 },
  chrono_gear: { walkFrames: 4, deathFrames: 4, frameDuration: 0.16 },
  // 6 New Monster Race Archetypes
  blight_hound: { walkFrames: 4, deathFrames: 4, frameDuration: 0.12 },
  thorn_stalker: { walkFrames: 4, deathFrames: 4, frameDuration: 0.15 },
  umbral_reaver: { walkFrames: 4, deathFrames: 4, frameDuration: 0.12 },
  slag_titan: { walkFrames: 4, deathFrames: 4, frameDuration: 0.19 },
  void_eye: { walkFrames: 4, deathFrames: 4, frameDuration: 0.15 },
  dread_sentinel: { walkFrames: 4, deathFrames: 4, frameDuration: 0.16 },
  // 16 Bosses (6 existing + 10 Mirror HTML 5-frame)
  boss: { walkFrames: 4, deathFrames: 5, frameDuration: 0.18 },
  iron_colossus: { walkFrames: 4, deathFrames: 5, frameDuration: 0.20 },
  brood_matriarch: { walkFrames: 4, deathFrames: 5, frameDuration: 0.17 },
  storm_tyrant: { walkFrames: 4, deathFrames: 5, frameDuration: 0.15 },
  grave_sovereign: { walkFrames: 4, deathFrames: 5, frameDuration: 0.17 },
  rift_stalker: { walkFrames: 4, deathFrames: 5, frameDuration: 0.14 },
  ember_wyrm: { walkFrames: 4, deathFrames: 5, frameDuration: 0.16 },
  wraith: { walkFrames: 5, deathFrames: 5, frameDuration: 0.15 },
  seraph: { walkFrames: 5, deathFrames: 5, frameDuration: 0.15 },
  pontiff: { walkFrames: 5, deathFrames: 5, frameDuration: 0.16 },
  behemoth: { walkFrames: 5, deathFrames: 5, frameDuration: 0.18 },
  arachne: { walkFrames: 5, deathFrames: 5, frameDuration: 0.14 },
  glacier: { walkFrames: 5, deathFrames: 5, frameDuration: 0.16 },
  tempest: { walkFrames: 5, deathFrames: 5, frameDuration: 0.13 },
  bloodlord: { walkFrames: 5, deathFrames: 5, frameDuration: 0.15 },
  warden: { walkFrames: 5, deathFrames: 5, frameDuration: 0.16 },
  chronos: { walkFrames: 5, deathFrames: 5, frameDuration: 0.14 },
  // 6 ULTRA HARD Bosses (5-frame 32-bit sprites)
  obsidian_monarch: { walkFrames: 5, deathFrames: 5, frameDuration: 0.14 },
  void_architect: { walkFrames: 5, deathFrames: 5, frameDuration: 0.14 },
  scarlet_seraph: { walkFrames: 5, deathFrames: 5, frameDuration: 0.13 },
  abyssal_leviathan: { walkFrames: 5, deathFrames: 5, frameDuration: 0.15 },
  entropy_weaver: { walkFrames: 5, deathFrames: 5, frameDuration: 0.13 },
  eclipse_sovereign: { walkFrames: 10, deathFrames: 5, frameDuration: 0.085 },
  // 6 Exclusive Dungeon Sprites (5-frame 48x48)
  ossuary_sentinel: { walkFrames: 5, deathFrames: 5, frameDuration: 0.16 },
  malakor_buried_king: { walkFrames: 5, deathFrames: 5, frameDuration: 0.15 },
  slag_automaton: { walkFrames: 5, deathFrames: 5, frameDuration: 0.17 },
  vulkar_forge_architect: { walkFrames: 5, deathFrames: 5, frameDuration: 0.15 },
  mycelial_stalker: { walkFrames: 5, deathFrames: 5, frameDuration: 0.14 },
  sporath_mycelia_mother: { walkFrames: 5, deathFrames: 5, frameDuration: 0.15 },
};

const ENEMY_MATRICES: Record<string, string[][]> = {
  crawler: [
    ['....MMMM....', '..MMLLLLMM..', '.MLLMMMMLLM.', '.MLMPEEMPLM.', 'MMMMMMMMMMMM', 'MDMMMMMMMMDM', 'MDDMMMMMMDDM', '.DDDDDDDDDD.'],
    ['............', '...MMMMMM...', '.MMLLLLLLMM.', 'MLLMMMMMMLLM', 'MLMPEEEEMPLM', 'MMMMMMMMMMMM', 'MDDDDDDDDDDM', '.DDDDDDDDDD.'],
    ['....MMMM....', '..MMLLLLMM..', '.MLLMMMMLLM.', '.MLMPEEMPLM.', 'MMMMMMMMMMMM', 'MDMMMMMMMDDM', 'MDDDDDDDDDDM', '.DDDDDDDDDD.'],
    ['............', '...MMMMMM...', '.MMLLLLLLMM.', 'MLLMMMMMMLLM', 'MLMPEEEEMPLM', 'MMMMMMMMMMMM', 'MDDMMMMMMDDM', '.DDDDDDDDDD.'],
  ],
  stalker: [
    ['....DDDD....', '...DLLLLD...', '..DLMMMMMD..', '..DMPEEPDM..', '.DDMMMMMMDD.', 'C.DMMMMMMD.C', 'C..DMMMMD..C', '...DD..DD...', '..DD....DD..'],
    ['....DDDD....', '...DLLLLD...', '..DLMMMMMD..', '..DMPEEPDM..', '.CDMMMMMMDC.', '..DMMMMMMD..', '..CDMMMMDC..', '...DD..DD...', '....DD.DD...'],
    ['....DDDD....', '...DLLLLD...', '..DLMMMMMD..', '..DMPEEPDM..', '.DDMMMMMMDD.', 'C.DMMMMMMD.C', '...DMMMMD...', '..DD....DD..', '..DD....DD..'],
    ['....DDDD....', '...DLLLLD...', '..DLMMMMMD..', '..DMPEEPDM..', '.CDMMMMMMDC.', '..DMMMMMMD..', '...DMMMMD...', '...DD..DD...', '...DD..DD...'],
  ],
  spitter: [
    ['...CC..CC...', '..DLLLLLLD..', '.DLMMMMMMLD.', 'DMLPEEEEPMLD', 'DMMMFFFFMMMD', 'DMMMFFFFMMMD', '.DMMMMMMMMD.', '.DDMMMMMMDD.', '..DD....DD..'],
    ['....CC.CC...', '..DLLLLLLD..', '.DLMMMMMMLD.', 'DMLPEEEEPMLD', 'DMMFFFFFFMMD', 'DMMFFFFFFMMD', '.DMMMMMMMMD.', '..DDMMMMDD..', '...DD..DD...'],
    ['...CC..CC...', '..DLLLLLLD..', '.DLMMMMMMLD.', 'DMLPEEEEPMLD', 'DMMMFFFFMMMD', 'DMMMFFFFMMMD', '.DMMMMMMMMD.', '.DDMMMMMMDD.', '..DD....DD..'],
    ['..CC....CC..', '..DLLLLLLD..', '.DLMMMMMMLD.', 'DMLPEEEEPMLD', 'DMMFFFFFFMMD', 'DMMMFFFFMMMD', '.DMMMMMMMMD.', '.DDMMMMMMDD.', '...DD..DD...'],
  ],
  bulwark: [
    ['..GGGGGGGG..', '.GDDDDDDDDG.', 'GDMLLLLLLMDG', 'GDMPPEEPPMDG', 'GMMMMMMMMMMG', 'GDDDGGGGDDDG', 'GDDMMMMMMDDG', '.DDDDDDDDDD.', '..DDD..DDD..'],
    ['............', '..GGGGGGGG..', '.GDDDDDDDDG.', 'GDMLLLLLLMDG', 'GDMPPEEPPMDG', 'GMMMMMMMMMMG', 'GDDDGGGGDDDG', '.DDDDDDDDDD.', '..DDD..DDD..'],
    ['..GGGGGGGG..', '.GDDDDDDDDG.', 'GDMLLLLLLMDG', 'GDMPPEEPPMDG', 'GMMMMMMMMMMG', 'GDDDGGGGDDDG', 'GDDMMMMMMDDG', '.DDDDDDDDDD.', '...DD..DD...'],
    ['............', '..GGGGGGGG..', '.GDDDDDDDDG.', 'GDMLLLLLLMDG', 'GDMPPEEPPMDG', 'GMMMMMMMMMMG', 'GDDDGGGGDDDG', '.DDDDDDDDDD.', '.DDD....DDD.'],
  ],
  artillery: [
    ['...CCCCCC...', '..DLLLLLLD..', '.DMCCCCCCMD.', '.DMPEEEEPDM.', 'DMMFFFFFFMMD', '..DMMMMMMD..', '.DDMMMMMMDD.', '..DD....DD..'],
    ['....CCCC....', '..DLLLLLLD..', '.DMCCCCCCMD.', '.DMPEEEEPDM.', 'DMMMFFFFMMMD', '..DMMMMMMD..', '.DDMMMMMMDD.', '...DD..DD...'],
    ['...CCCCCC...', '..DLLLLLLD..', '.DMCCCCCCMD.', '.DMPEEEEPDM.', 'DMMFFFFFFMMD', '..DMMMMMMD..', '.DDMMMMMMDD.', '..DD....DD..'],
    ['..CC....CC..', '..DLLLLLLD..', '.DMCCCCCCMD.', '.DMPEEEEPDM.', 'DMMMFFFFMMMD', '..DMMMMMMD..', '.DDMMMMMMDD.', '...DD..DD...'],
  ],
  plague_carrier: [
    ['..FF....FF..', '.DFFLLLLFFD.', 'DMMLLLLLLMMD', 'DMLPEEEEPMLD', 'DMMFFFFFFMMD', 'DDMMMMMMMMDD', '.DDDDDDDDDD.', '..DD....DD..'],
    ['...FF..FF...', '.DFFLLLLFFD.', 'DMMLLLLLLMMD', 'DMLPEEEEPMLD', 'DMMMFFFFMMMD', 'DDMMMMMMMMDD', '.DDDDDDDDDD.', '...DD..DD...'],
    ['..FF....FF..', '.DFFLLLLFFD.', 'DMMLLLLLLMMD', 'DMLPEEEEPMLD', 'DMMFFFFFFMMD', 'DDMMMMMMMMDD', '.DDDDDDDDDD.', '..DD....DD..'],
    ['.FF......FF.', '.DFFLLLLFFD.', 'DMMLLLLLLMMD', 'DMLPEEEEPMLD', 'DMMMFFFFMMMD', 'DDMMMMMMMMDD', '.DDDDDDDDDD.', '...DD..DD...'],
  ],
  rift_hunter: [
    ['..CC....CC..', '..CLLLLLLC..', '.CDMMMMMMDC.', '.DMPEEEEPDM.', '..DMMMMMMD..', '.CCDDDDDDCC.', '...DD..DD...', '..CC....CC..'],
    ['...CC..CC...', '..CLLLLLLC..', '.CDMMMMMMDC.', '.DMPEEEEPDM.', '..DMMMMMMD..', '..CDDDDDDC..', '...DD..DD...', '...CC..CC...'],
    ['..CC....CC..', '..CLLLLLLC..', '.CDMMMMMMDC.', '.DMPEEEEPDM.', '..DMMMMMMD..', '.CCDDDDDDCC.', '..DD....DD..', '..CC....CC..'],
    ['....CCCC....', '..CLLLLLLC..', '.CDMMMMMMDC.', '.DMPEEEEPDM.', '..DMMMMMMD..', '..CDDDDDDC..', '...DD..DD...', '....C..C....'],
  ],
  summoner: [
    ['....CCCC....', '...CGGGGCC..', '..DLLLLLLD..', '..DMPEEPDM..', '.DDMMMMMMDD.', 'C.DMMMMMMD.C', '..DMMMMMMD..', '...DDDDDD...', '..DD....DD..'],
    ['....CCCC....', '...CGGGGCC..', '..DLLLLLLD..', '..DMPEEPDM..', '.CDMMMMMMDC.', '..DMMMMMMD..', '..DMMMMMMD..', '...DDDDDD...', '...DD..DD...'],
    ['...C.CC.C...', '...CGGGGCC..', '..DLLLLLLD..', '..DMPEEPDM..', '.DDMMMMMMDD.', 'C.DMMMMMMD.C', '..DMMMMMMD..', '...DDDDDD...', '..DD....DD..'],
    ['....CCCC....', '...CGGGGCC..', '..DLLLLLLD..', '..DMPEEPDM..', '.CDMMMMMMDC.', '..DMMMMMMD..', '..DMMMMMMD..', '...DDDDDD...', '...DD..DD...'],
  ],
  leaper: [
    ['.CC......CC.', '..DLLLLLLD..', '.DMMMMMMMMD.', '.DMPEEEEPDM.', 'DDMMMMMMMMDD', '.D..DDDD..D.', 'D..........D'],
    ['............', '.CCDDDDDDCC.', '..DLLLLLLD..', '.DMMMMMMMMD.', '.DMPEEEEPDM.', 'DDMMMMMMMMDD', '..DD....DD..'],
    ['.CC......CC.', '..DLLLLLLD..', '.DMMMMMMMMD.', '.DMPEEEEPDM.', 'DDMMMMMMMMDD', '.D..DDDD..D.', 'D..........D'],
    ['............', '..CCDDDDCC..', '..DLLLLLLD..', '.DMMMMMMMMD.', '.DMPEEEEPDM.', 'DDMMMMMMMMDD', '...DD..DD...'],
  ],
  soul_drainer: [
    ['....EEEE....', '...DLLLLD...', '..DLMMMMMD..', '.DMPEEEEPDM.', '.CDMMMMMMDC.', '..CDDDDDDC..', '...CDDDDC...', '....C..C....'],
    ['....EEEE....', '...DLLLLD...', '..DLMMMMMD..', '.DMPEEEEPDM.', '..DMMMMMMD..', '.CCDDDDDDCC.', '...CDDDDC...', '....CC.C....'],
    ['....EEEE....', '...DLLLLD...', '..DLMMMMMD..', '.DMPEEEEPDM.', '.CDMMMMMMDC.', '..CDDDDDDC..', '...CDDDDC...', '.....CC.....'],
    ['....EEEE....', '...DLLLLD...', '..DLMMMMMD..', '.DMPEEEEPDM.', '..DMMMMMMD..', '.CCDDDDDDCC.', '...CDDDDC...', '...C....C...'],
  ],
  elite: [
    ['....CCCC....', '...DDDDDD...', '..DMMMMMMD..', '.DMLLLLLLMD.', '.DML.EE.LMD.', 'DDMMMMMMMMDD', 'D.DMMMMMMD.D', '..DMMMMMMD..', '..DDMMMMDD..', '...D.DD.D...'],
    ['....CCCC....', '...DDDDDD...', '..DMMMMMMD..', '.DMLLLLLLMD.', '.DML.EE.LMD.', '.DMMMMMMMMD.', 'D.DMMMMMMD.D', '..DMMMMMMD..', '...DMMMMD...', '....D..D....'],
    ['...C.CC.C...', '...DDDDDD...', '..DMMMMMMD..', '.DMLLLLLLMD.', '.DML.EE.LMD.', 'DDMMMMMMMMDD', 'D.DMMMMMMD.D', '..DMMMMMMD..', '..DDMMMMDD..', '...D.DD.D...'],
    ['....CCCC....', '...DDDDDD...', '..DMMMMMMD..', '.DMLLLLLLMD.', '.DML.EE.LMD.', '.DMMMMMMMMD.', 'D.DMMMMMMD.D', '..DMMMMMMD..', '...DMMMMD...', '...D....D...'],
  ],
  goliath: [
    ['...DDDDDD...', '..DLLLLLLD..', '.DLMMMMMMLD.', 'DLMMFYYFMMLD', 'DMMMFYYFMMMD', 'DMMMMMMMMMMD', 'DDMMFFFFMMDD', 'D.DMMMMMMD.D', '..DMM..MMD..', '..DDD..DDD..'],
    ['............', '...DDDDDD...', '..DLLLLLLD..', '.DLMMMMMMLD.', 'DLMMFYYFMMLD', 'DMMMFYYFMMMD', 'DMMMMMMMMMMD', 'DDMMFFFFMMDD', 'D.DMMMMMMD.D', '.DDDD..DDDD.'],
    ['...DDDDDD...', '..DLLLLLLD..', '.DLMMMMMMLD.', 'DLMMFYYFMMLD', 'DMMMFYYFMMMD', 'DMMMMMMMMMMD', 'DDMMFFFFMMDD', 'D.DMMMMMMD.D', '..DMM..MMD..', '...DD..DD...'],
    ['............', '...DDDDDD...', '..DLLLLLLD..', '.DLMMMMMMLD.', 'DLMMFYYFMMLD', 'DMMMFYYFMMMD', 'DMMMMMMMMMMD', 'DDMMFFFFMMDD', 'D.DMMMMMMD.D', '.DDD....DDD.'],
  ],
  // 6 New Distinct Race Archetype Sprites
  brood_weaver: [
    ['..P......P..', '.P.DDDDDD.P.', 'P.DMMGGMMD.P', '..DMPEEPDM..', '.PDMMMMMMDP.', 'P.DDGGGGDD.P', 'P..DMMMMD..P', '.P..D..D..P.'],
    ['.P........P.', '..PDDDDDDP..', '.PDMMGGMMDP.', '..DMPEEPDM..', 'P.DMMMMMMD.P', '.PDDGGGGDDP.', '..PDMMMMDP..', '.P..D..D..P.'],
    ['..P......P..', '.P.DDDDDD.P.', 'P.DMMGGMMD.P', '..DMPEEPDM..', '.PDMMMMMMDP.', 'P.DDGGGGDD.P', 'P..DMMMMD..P', '..P.D..D.P..'],
    ['.P........P.', '..PDDDDDDP..', '.PDMMGGMMDP.', '..DMPEEPDM..', 'P.DMMMMMMD.P', '.PDDGGGGDDP.', '..PDMMMMDP..', '...PD..DP...'],
  ],
  frost_sentinel: [
    ['....L..L....', '...LLLLLL...', '..LDDDDDDL..', '..LDPEEPDL..', '.LDDLLLLDDL.', 'CDMMMMMMMMDC', '.CDDDDDDDDC.', '..CDDDDDDC..', '...CC..CC...'],
    ['...L....L...', '...LLLLLL...', '..LDDDDDDL..', '..LDPEEPDL..', 'CLDDLLLLDDLC', '.DMMMMMMMMD.', '.CDDDDDDDDC.', '..CDDDDDDC..', '....CCCC....'],
    ['....L..L....', '...LLLLLL...', '..LDDDDDDL..', '..LDPEEPDL..', '.LDDLLLLDDL.', 'CDMMMMMMMMDC', '.CDDDDDDDDC.', '..CDDDDDDC..', '...CC..CC...'],
    ['....LLLL....', '...LLLLLL...', '..LDDDDDDL..', '..LDPEEPDL..', '.LDDLLLLDDL.', '.DMMMMMMMMD.', 'CCDDDDDDDDCC', '..CDDDDDDC..', '..C......C..'],
  ],
  fallen_acolyte: [
    ['...GGGGGG...', '..G......G..', '.CCDDDDDDCC.', 'CC.DMPEEP.CC', 'C..DMMMMD..C', '...DLLLLD...', '..CCDDDDCC..', '...DD..DD...', '...D....D...'],
    ['...GGGGGG...', '..G......G..', 'CC.DDDDDD.CC', 'C..DMPEEP..C', '...DMMMMD...', '..CDLLLLDC..', '..CCDDDDCC..', '...DD..DD...', '....D..D....'],
    ['...GGGGGG...', '..G......G..', '.CCDDDDDDCC.', 'CC.DMPEEP.CC', 'C..DMMMMD..C', '...DLLLLD...', '..CCDDDDCC..', '...DD..DD...', '..D......D..'],
    ['...GGGGGG...', '..G......G..', 'CC.DDDDDD.CC', 'C..DMPEEP..C', '...DMMMMD...', '..CDLLLLDC..', '..CCDDDDCC..', '...DD..DD...', '....DDDD....'],
  ],
  blood_thrall: [
    ['.CC......CC.', 'CCDDDDDDDDCC', 'C.DMPEEPDM.C', '..DMMMMMMD..', '..DDLLLLDD..', '.CCDDDDDDCC.', '..CDDDDDDC..', '...DD..DD...'],
    ['..C......C..', '.CDDDDDDDDC.', 'CCDMPEEPDMCC', '.CDMMMMMMDC.', '..DDLLLLDD..', '..CDDDDDDC..', '..CDDDDDDC..', '..DD....DD..'],
    ['.CC......CC.', 'CCDDDDDDDDCC', 'C.DMPEEPDM.C', '..DMMMMMMD..', '..DDLLLLDD..', '.CCDDDDDDCC.', '..CDDDDDDC..', '...DD..DD...'],
    ['...C....C...', '.CDDDDDDDDC.', '.CDMPEEPDMC.', 'CCDMMMMMMDCC', '..DDLLLLDD..', '..CDDDDDDC..', '..CDDDDDDC..', '...D....D...'],
  ],
  star_wraith: [
    ['..G......G..', '...GGGGGG...', '..DLLLLLLD..', '..DMPEEPDM..', '.CDMMMMMMDC.', '..DMMMMMMD..', '..CDDDDDDC..', 'G..CDDDDC..G'],
    ['...G....G...', '...GGGGGG...', '..DLLLLLLD..', '..DMPEEPDM..', '..DMMMMMMD..', '.CDMMMMMMDC.', '..CDDDDDDC..', '..G.CDDC.G..'],
    ['..G......G..', '...GGGGGG...', '..DLLLLLLD..', '..DMPEEPDM..', '.CDMMMMMMDC.', '..DMMMMMMD..', '..CDDDDDDC..', 'G..CDDDDC..G'],
    ['.G........G.', '...GGGGGG...', '..DLLLLLLD..', '..DMPEEPDM..', '..DMMMMMMD..', '.CDMMMMMMDC.', '..CDDDDDDC..', '...GCDDCG...'],
  ],
  chrono_gear: [
    ['..G.G..G.G..', '.GDDDDDDDDG.', 'GDMGGGGGGMDG', 'GDMPEEEEPDMG', 'GDMMMMMMMMDG', '.GDDDDDDDDG.', '..GDDDDDDG..', '..DD....DD..'],
    ['.G..G..G..G.', '.GDDDDDDDDG.', 'GDMGGGGGGMDG', 'GDMPEEEEPDMG', 'GDMMMMMMMMDG', '.GDDDDDDDDG.', '..GDDDDDDG..', '...DD..DD...'],
    ['..G.G..G.G..', '.GDDDDDDDDG.', 'GDMGGGGGGMDG', 'GDMPEEEEPDMG', 'GDMMMMMMMMDG', '.GDDDDDDDDG.', '..GDDDDDDG..', '..DD....DD..'],
    ['...GG..GG...', '.GDDDDDDDDG.', 'GDMGGGGGGMDG', 'GDMPEEEEPDMG', 'GDMMMMMMMMDG', '.GDDDDDDDDG.', '..GDDDDDDG..', '.DD......DD.'],
  ],
  blight_hound: [
    ['..D......D..', '.DLLLLLLLLD.', 'DMMPEEEEMMMD', 'DMMFFFFFFMMD', '.DDDDDDDDDD.', '.D.DD..DD.D.', 'D..........D'],
    ['...D....D...', '.DLLLLLLLLD.', 'DMMPEEEEMMMD', 'DMMFFFFFFMMD', '.DDDDDDDDDD.', '..DD....DD..', '..D......D..'],
    ['..D......D..', '.DLLLLLLLLD.', 'DMMPEEEEMMMD', 'DMMFFFFFFMMD', '.DDDDDDDDDD.', '.D.DD..DD.D.', 'D..........D'],
    ['....D..D....', '.DLLLLLLLLD.', 'DMMPEEEEMMMD', 'DMMFFFFFFMMD', '.DDDDDDDDDD.', '..DD....DD..', '...D....D...'],
  ],
  thorn_stalker: [
    ['..C..LL..C..', '.CCDLLLLDCC.', '..DLLLLLLD..', '.CDMPEEPDMC.', '.CDMMMMMMDC.', '..CDDDDDDC..', '...CDDDDC...', '..DD....DD..'],
    ['...C.LL.C...', '.CCDLLLLDCC.', '..DLLLLLLD..', '.CDMPEEPDMC.', '..DMMMMMMD..', '.CCDDDDDDCC.', '...CDDDDC...', '...DD..DD...'],
    ['..C..LL..C..', '.CCDLLLLDCC.', '..DLLLLLLD..', '.CDMPEEPDMC.', '.CDMMMMMMDC.', '..CDDDDDDC..', '...CDDDDC...', '..DD....DD..'],
    ['.C...LL...C.', '.CCDLLLLDCC.', '..DLLLLLLD..', '.CDMPEEPDMC.', '..DMMMMMMD..', '.CCDDDDDDCC.', '...CDDDDC...', '....DDDD....'],
  ],
  umbral_reaver: [
    ['....CCCC....', '...CDDDDC...', '..CDLLLLDC..', '..DMPEEPDM..', '.CCMMMMMMCC.', 'C..DMMMMD..C', 'C..CDDDDC..C', '...DD..DD...'],
    ['....CCCC....', '...CDDDDC...', '..CDLLLLDC..', '..DMPEEPDM..', '..CMMMMMMC..', '.C.DMMMMD.C.', '...CDDDDC...', '....DDDD....'],
    ['....CCCC....', '...CDDDDC...', '..CDLLLLDC..', '..DMPEEPDM..', '.CCMMMMMMCC.', 'C..DMMMMD..C', 'C..CDDDDC..C', '...DD..DD...'],
    ['....CCCC....', '...CDDDDC...', '..CDLLLLDC..', '..DMPEEPDM..', '..CMMMMMMC..', '.C.DMMMMD.C.', '..CCDDDDCC..', '..DD....DD..'],
  ],
  slag_titan: [
    ['..GGGGGGGG..', '.GDDDDDDDDG.', 'GDMMFFFFMMDG', 'GDMPEEEEPDMG', 'GDMMMMMMMMDG', 'GDDFFFFFFDDG', '.DDDDDDDDDD.', '..DDD..DDD..'],
    ['............', '..GGGGGGGG..', '.GDDDDDDDDG.', 'GDMMFFFFMMDG', 'GDMPEEEEPDMG', 'GDMMMMMMMMDG', 'GDDFFFFFFDDG', '.DDDDDDDDDD.'],
    ['..GGGGGGGG..', '.GDDDDDDDDG.', 'GDMMFFFFMMDG', 'GDMPEEEEPDMG', 'GDMMMMMMMMDG', 'GDDFFFFFFDDG', '.DDDDDDDDDD.', '...DD..DD...'],
    ['............', '..GGGGGGGG..', '.GDDDDDDDDG.', 'GDMMFFFFMMDG', 'GDMPEEEEPDMG', 'GDMMMMMMMMDG', 'GDDFFFFFFDDG', '..DDD..DDD..'],
  ],
  void_eye: [
    ['....CCCC....', '..CCDDDDCC..', '.CDLLLLLLDC.', 'CDLLPEEPDLDC', 'CDLLPEEPDLDC', '.CDLLLLLLDC.', '..CCDDDDCC..', '....C..C....'],
    ['...C....C...', '..CCDDDDCC..', '.CDLLLLLLDC.', 'CDLLPEEPDLDC', 'CDLLPEEPDLDC', '.CDLLLLLLDC.', '..CCDDDDCC..', '...C....C...'],
    ['....CCCC....', '..CCDDDDCC..', '.CDLLLLLLDC.', 'CDLLPEEPDLDC', 'CDLLPEEPDLDC', '.CDLLLLLLDC.', '..CCDDDDCC..', '.....CC.....'],
    ['..C......C..', '..CCDDDDCC..', '.CDLLLLLLDC.', 'CDLLPEEPDLDC', 'CDLLPEEPDLDC', '.CDLLLLLLDC.', '..CCDDDDCC..', '...C....C...'],
  ],
  dread_sentinel: [
    ['..GG....GG..', '.GDDDDDDDDG.', 'GDMLLLLLLMDG', 'GDMPPEEPPMDG', 'GDMCCCCCCMDG', 'GDDDDDDDDDDG', '..DMMMMMMD..', '..DDD..DDD..'],
    ['...G....G...', '.GDDDDDDDDG.', 'GDMLLLLLLMDG', 'GDMPPEEPPMDG', 'GDMCCCCCCMDG', 'GDDDDDDDDDDG', '..DMMMMMMD..', '...DD..DD...'],
    ['..GG....GG..', '.GDDDDDDDDG.', 'GDMLLLLLLMDG', 'GDMPPEEPPMDG', 'GDMCCCCCCMDG', 'GDDDDDDDDDDG', '..DMMMMMMD..', '..DDD..DDD..'],
    ['.G........G.', '.GDDDDDDDDG.', 'GDMLLLLLLMDG', 'GDMPPEEPPMDG', 'GDMCCCCCCMDG', 'GDDDDDDDDDDG', '..DMMMMMMD..', '.DDD....DDD.'],
  ],
  boss: [
    ['HH........HH', 'SHH......HHS', '.SHDDDDDDHS.', '..DMMMMMMD..', '.DMLLMMLLMD.', 'DMLFFMMFFLMD', 'DMMFWMMWFMMD', 'DMMMMMMMMMMD', 'DDMMMMMMMMDD', 'D.DMMFFMMD.D', '..DMM..MMD..', '.DDDD..DDDD.'],
    ['HH........HH', '.HH......HH.', '.SHDDDDDDHS.', '..DMMMMMMD..', '.DMLLMMLLMD.', 'DMLFFMMFFLMD', 'DMMFWMMWFMMD', 'DMMMMMMMMMMD', 'DDMMMMMMMMDD', '.DDMMFFMMDD.', '..DMM..MMD..', '..DDD..DDD..'],
    ['HH........HH', 'SHH......HHS', '.SHDDDDDDHS.', '..DMMMMMMD..', '.DMLLMMLLMD.', 'DMLFFMMFFLMD', 'DMMFWMMWFMMD', 'DMMMMMMMMMMD', 'DDMMMMMMMMDD', 'D.DMMFFMMD.D', '..DMM..MMD..', '.DDDD..DDDD.'],
    ['HH........HH', '.HH......HH.', '.SHDDDDDDHS.', '..DMMMMMMD..', '.DMLLMMLLMD.', 'DMLFFMMFFLMD', 'DMMFWMMWFMMD', 'DMMMMMMMMMMD', 'DDMMMMMMMMDD', '.DDMMFFMMDD.', '..DMM..MMD..', '..DDD..DDD..'],
  ],
};

// Reuse iconic boss silhouettes with distinct palettes per BossArchetype
const ENEMY_PALETTES: Record<string, { palette: Record<string, string>; pixelScale: number; glow: string | null; hpColor: string }> = {
  crawler: { palette: { D: '#234229', M: '#3d6e46', L: '#6ca375', E: '#e8c15a', P: '#0d0a08' }, pixelScale: 2.8, glow: null, hpColor: '#5ca372' },
  stalker: { palette: { D: '#1a1221', M: '#2e1f3b', L: '#4d3561', E: '#c43c35', P: '#090705', C: '#8f2622' }, pixelScale: 3.0, glow: null, hpColor: '#c43c35' },
  spitter: { palette: { D: '#1c2b1a', M: '#37522f', L: '#5f874f', F: '#a3d9b5', E: '#e5b94c', P: '#090705', C: '#8c6999' }, pixelScale: 3.0, glow: null, hpColor: '#84b86a' },
  bulwark: { palette: { G: '#9e8f7a', D: '#292524', M: '#57534e', L: '#78716c', E: '#f59e0b', P: '#090705' }, pixelScale: 3.3, glow: null, hpColor: '#c89d54' },
  artillery: { palette: { D: '#381313', M: '#6e2020', L: '#9e3838', F: '#f97316', E: '#fde047', P: '#090705', C: '#c89d54' }, pixelScale: 3.1, glow: null, hpColor: '#f97316' },
  plague_carrier: { palette: { D: '#192912', M: '#345424', L: '#578c3b', F: '#bef264', E: '#facc15', P: '#090705' }, pixelScale: 3.1, glow: null, hpColor: '#84cc16' },
  rift_hunter: { palette: { D: '#1f0d36', M: '#3b1b63', L: '#6d39ad', E: '#f43f5e', P: '#090705', C: '#c084fc' }, pixelScale: 3.0, glow: null, hpColor: '#c084fc' },
  summoner: { palette: { D: '#162624', M: '#274540', L: '#41736b', E: '#a7f3d0', P: '#090705', C: '#34d399', G: '#c89d54' }, pixelScale: 3.2, glow: null, hpColor: '#34d399' },
  leaper: { palette: { D: '#331c0d', M: '#693b1a', L: '#9c5a27', E: '#fef08a', P: '#090705', C: '#ef4444' }, pixelScale: 3.0, glow: null, hpColor: '#ef4444' },
  soul_drainer: { palette: { D: '#12182b', M: '#232f52', L: '#3f5494', E: '#67e8f9', P: '#090705', C: '#818cf8' }, pixelScale: 3.1, glow: null, hpColor: '#67e8f9' },
  // New Race Archetypes
  brood_weaver: { palette: { D: '#1b1126', M: '#3c2154', P: '#64378c', G: '#6ce856', E: '#c4ff9e', P2: '#090705' }, pixelScale: 3.0, glow: null, hpColor: '#6ce856' },
  frost_sentinel: { palette: { D: '#12263a', M: '#1f4e78', L: '#90e0ef', C: '#4ea8de', E: '#ffffff', P: '#090705' }, pixelScale: 3.2, glow: null, hpColor: '#90e0ef' },
  fallen_acolyte: { palette: { D: '#2a2238', M: '#46375e', L: '#f5efe6', C: '#d9a74a', G: '#fff3b0', E: '#ff8c42', P: '#090705' }, pixelScale: 3.1, glow: null, hpColor: '#f3d078' },
  blood_thrall: { palette: { D: '#2e0b10', M: '#6e141e', L: '#b82535', C: '#ff5c6c', E: '#fff3b0', P: '#090705' }, pixelScale: 3.0, glow: null, hpColor: '#ff5c6c' },
  star_wraith: { palette: { D: '#1c1836', M: '#312a5c', L: '#534896', C: '#4dd2ff', G: '#d957c8', E: '#fff3b0', P: '#090705' }, pixelScale: 3.1, glow: null, hpColor: '#d957c8' },
  chrono_gear: { palette: { D: '#4a3520', M: '#8c6222', G: '#d9a74a', E: '#58c4d6', P: '#090705' }, pixelScale: 3.2, glow: null, hpColor: '#d9a74a' },
  blight_hound: { palette: { D: '#1a2e05', M: '#3f6212', L: '#84cc16', F: '#bef264', E: '#fde047', P: '#090705' }, pixelScale: 3.0, glow: null, hpColor: '#a3e635' },
  thorn_stalker: { palette: { D: '#052e16', M: '#15803d', L: '#4ade80', C: '#a855f7', E: '#fde047', P: '#090705' }, pixelScale: 3.1, glow: null, hpColor: '#22c55e' },
  umbral_reaver: { palette: { D: '#111827', M: '#312e81', L: '#6366f1', C: '#a5b4fc', E: '#f43f5e', P: '#090705' }, pixelScale: 3.1, glow: null, hpColor: '#6366f1' },
  slag_titan: { palette: { G: '#451a03', D: '#292524', M: '#7c2d12', F: '#fb923c', E: '#fef08a', P: '#090705' }, pixelScale: 3.4, glow: null, hpColor: '#fb923c' },
  void_eye: { palette: { D: '#3b0764', L: '#c084fc', C: '#ec4899', E: '#fef08a', P: '#090705' }, pixelScale: 3.1, glow: null, hpColor: '#ec4899' },
  dread_sentinel: { palette: { G: '#cbd5e1', D: '#1e293b', M: '#334155', L: '#64748b', C: '#34d399', E: '#5eead4', P: '#090705' }, pixelScale: 3.3, glow: null, hpColor: '#34d399' },
  elite: { palette: { D: '#2d1b36', M: '#4e315c', L: '#7d5491', E: '#d94e47', C: '#c89d54' }, pixelScale: 4.0, glow: 'rgba(125, 84, 145, 0.22)', hpColor: '#c89d54' },
  goliath: { palette: { D: '#261d17', M: '#45352b', L: '#634d3f', F: '#c95b1e', Y: '#e6b345' }, pixelScale: 5.5, glow: 'rgba(201, 91, 30, 0.25)', hpColor: '#d96b27' },
  boss: { palette: { H: '#e8dcc8', S: '#9e8f7a', D: '#38100e', M: '#6e201c', L: '#9e322c', F: '#e69d45', W: '#fff5e4' }, pixelScale: 7.0, glow: 'rgba(158, 50, 44, 0.30)', hpColor: '#c43c35' },
  iron_colossus: { palette: { H: '#c89d54', S: '#78716c', D: '#1c1917', M: '#44403c', L: '#78716c', F: '#f97316', W: '#fde047' }, pixelScale: 7.0, glow: 'rgba(217, 107, 39, 0.28)', hpColor: '#f97316' },
  brood_matriarch: { palette: { H: '#bef264', S: '#4d7c0f', D: '#1a2e05', M: '#365314', L: '#65a30d', F: '#d946ef', W: '#fef08a' }, pixelScale: 7.0, glow: 'rgba(132, 204, 22, 0.28)', hpColor: '#84cc16' },
  storm_tyrant: { palette: { H: '#fde047', S: '#60a5fa', D: '#172554', M: '#1e3a8a', L: '#3b82f6', F: '#fef08a', W: '#ffffff' }, pixelScale: 7.0, glow: 'rgba(250, 204, 21, 0.30)', hpColor: '#facc15' },
  grave_sovereign: { palette: { H: '#e8dcc8', S: '#9e8f7a', D: '#13211e', M: '#1d3832', L: '#34d399', F: '#6ee7b7', W: '#ffffff' }, pixelScale: 7.0, glow: 'rgba(52, 211, 153, 0.28)', hpColor: '#34d399' },
  rift_stalker: { palette: { H: '#e879f9', S: '#7e22ce', D: '#2e1065', M: '#581c87', L: '#9333ea', F: '#f43f5e', W: '#fdf4ff' }, pixelScale: 7.0, glow: 'rgba(192, 132, 252, 0.32)', hpColor: '#c084fc' },
  ember_wyrm: { palette: { H: '#f3d078', S: '#b45309', D: '#450a0a', M: '#7f1d1d', L: '#dc2626', F: '#fb923c', W: '#fff5e4' }, pixelScale: 7.0, glow: 'rgba(249, 115, 22, 0.35)', hpColor: '#ef4444' },
};

export const MIRROR_BOSS_AURA: Record<MirrorBossKey, { glow: string; hpColor: string }> = {
  wraith: { glow: 'rgba(71, 201, 138, 0.28)', hpColor: '#47c98a' },
  seraph: { glow: 'rgba(217, 167, 74, 0.28)', hpColor: '#d9a74a' },
  pontiff: { glow: 'rgba(92, 225, 242, 0.28)', hpColor: '#5ce1f2' },
  behemoth: { glow: 'rgba(242, 125, 36, 0.30)', hpColor: '#f27d24' },
  arachne: { glow: 'rgba(108, 232, 86, 0.28)', hpColor: '#6ce856' },
  glacier: { glow: 'rgba(144, 224, 239, 0.28)', hpColor: '#90e0ef' },
  tempest: { glow: 'rgba(255, 230, 77, 0.30)', hpColor: '#ffe64d' },
  bloodlord: { glow: 'rgba(255, 92, 108, 0.30)', hpColor: '#ff5c6c' },
  warden: { glow: 'rgba(217, 167, 74, 0.30)', hpColor: '#d9a74a' },
  chronos: { glow: 'rgba(217, 87, 200, 0.32)', hpColor: '#d957c8' },
  obsidian_monarch: { glow: 'rgba(230, 57, 70, 0.34)', hpColor: '#e63946' },
  void_architect: { glow: 'rgba(123, 63, 228, 0.34)', hpColor: '#7b3fe4' },
  scarlet_seraph: { glow: 'rgba(225, 29, 72, 0.34)', hpColor: '#e11d48' },
  abyssal_leviathan: { glow: 'rgba(6, 182, 212, 0.34)', hpColor: '#06b6d4' },
  entropy_weaver: { glow: 'rgba(244, 63, 94, 0.34)', hpColor: '#f43f5e' },
  eclipse_sovereign: { glow: 'rgba(255, 42, 122, 0.38)', hpColor: '#ff387d' },
};

const DUNGEON_SPRITE_AURA: Record<DungeonSpriteKey, { glow: string | null; hpColor: string }> = {
  ossuary_sentinel: { glow: 'rgba(139, 92, 246, 0.22)', hpColor: '#a78bfa' },
  malakor_buried_king: { glow: 'rgba(124, 58, 237, 0.34)', hpColor: '#c084fc' },
  slag_automaton: { glow: 'rgba(249, 115, 22, 0.22)', hpColor: '#fb923c' },
  vulkar_forge_architect: { glow: 'rgba(249, 115, 22, 0.36)', hpColor: '#f97316' },
  mycelial_stalker: { glow: 'rgba(74, 222, 128, 0.20)', hpColor: '#4ade80' },
  sporath_mycelia_mother: { glow: 'rgba(74, 222, 128, 0.34)', hpColor: '#22c55e' },
};

interface BakedEnemySet {
  walk: HTMLCanvasElement[];
  flash: HTMLCanvasElement[];
  frozen: HTMLCanvasElement[];
  burning: HTMLCanvasElement[];
  death: HTMLCanvasElement[];
  glow: string | null;
  hpColor: string;
}

export class SpriteSheetManager {
  private static sharedSets = new Map<string, BakedEnemySet>();
  private static sharedAuraCache = new Map<string, HTMLCanvasElement>();

  constructor() {
    this.getOrBakeSet('crawler');
  }

  private getAuraCanvas(glowColor: string, auraR: number): HTMLCanvasElement {
    const key = `${glowColor}_${auraR}`;
    const cached = SpriteSheetManager.sharedAuraCache.get(key);
    if (cached) return cached;
    const size = Math.max(8, auraR * 2);
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    if (octx) {
      const grad = octx.createRadialGradient(auraR, auraR, 4, auraR, auraR, auraR);
      grad.addColorStop(0, glowColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = grad;
      octx.fillRect(0, 0, size, size);
    }
    SpriteSheetManager.sharedAuraCache.set(key, off);
    return off;
  }

  private getOrBakeSet(spriteKey: string): BakedEnemySet | undefined {
    const cached = SpriteSheetManager.sharedSets.get(spriteKey);
    if (cached) return cached;

    if (spriteKey in ENEMY_PALETTES) {
      const matrices =
        ENEMY_MATRICES[spriteKey] ||
        (spriteKey === 'iron_colossus'
          ? ENEMY_MATRICES.bulwark
          : spriteKey === 'brood_matriarch'
          ? ENEMY_MATRICES.spitter
          : spriteKey === 'storm_tyrant'
          ? ENEMY_MATRICES.boss
          : spriteKey === 'grave_sovereign'
          ? ENEMY_MATRICES.summoner
          : spriteKey === 'rift_stalker'
          ? ENEMY_MATRICES.rift_hunter
          : ENEMY_MATRICES.boss);

      const cfg = ENEMY_PALETTES[spriteKey];
      const walk = matrices.map((m) => SpriteBaker.bake(m, cfg.palette, cfg.pixelScale, '#090705'));
      const flash = walk.map((f) => SpriteBaker.bakeHitFlash(f, '#fff5e4'));
      const frozen = walk.map((f) => SpriteBaker.bakeTinted(f, '#7eb4cc', 0.52));
      const burning = walk.map((f) => SpriteBaker.bakeTinted(f, '#e07a2c', 0.45));
      const death = this.bakeDeathFrames(walk[0], spriteKey, cfg.hpColor);

      const set: BakedEnemySet = {
        walk,
        flash,
        frozen,
        burning,
        death,
        glow: cfg.glow,
        hpColor: cfg.hpColor,
      };
      SpriteSheetManager.sharedSets.set(spriteKey, set);
      return set;
    }

    if (spriteKey === 'eclipse_sovereign_p2') {
      const meta = MIRROR_BOSS_AURA.eclipse_sovereign;
      const walk = buildMirrorBossFrames('eclipse_sovereign', true);
      const flash = walk.map((f) => SpriteBaker.bakeHitFlash(f, '#fff5e4'));
      const frozen = walk.map((f) => SpriteBaker.bakeTinted(f, '#7eb4cc', 0.52));
      const burning = walk.map((f) => SpriteBaker.bakeTinted(f, '#e07a2c', 0.45));
      const death = this.bakeDeathFrames(walk[0], 'eclipse_sovereign', '#ff1e4d');

      const set: BakedEnemySet = {
        walk,
        flash,
        frozen,
        burning,
        death,
        glow: 'rgba(255, 30, 77, 0.44)',
        hpColor: '#ff1e4d',
      };
      SpriteSheetManager.sharedSets.set(spriteKey, set);
      return set;
    }

    if (spriteKey in MIRROR_BOSS_AURA) {
      const bossKey = spriteKey as MirrorBossKey;
      const meta = MIRROR_BOSS_AURA[bossKey];
      const walk = buildMirrorBossFrames(bossKey);
      const flash = walk.map((f) => SpriteBaker.bakeHitFlash(f, '#fff5e4'));
      const frozen = walk.map((f) => SpriteBaker.bakeTinted(f, '#7eb4cc', 0.52));
      const burning = walk.map((f) => SpriteBaker.bakeTinted(f, '#e07a2c', 0.45));
      const death = this.bakeDeathFrames(walk[0], bossKey, meta.hpColor);

      const set: BakedEnemySet = {
        walk,
        flash,
        frozen,
        burning,
        death,
        glow: meta.glow,
        hpColor: meta.hpColor,
      };
      SpriteSheetManager.sharedSets.set(bossKey, set);
      return set;
    }

    if (spriteKey in DUNGEON_SPRITE_AURA) {
      const dungeonKey = spriteKey as DungeonSpriteKey;
      const meta = DUNGEON_SPRITE_AURA[dungeonKey];
      const walk = buildDungeonSpriteFrames(dungeonKey);
      const flash = walk.map((f) => SpriteBaker.bakeHitFlash(f, '#fff5e4'));
      const frozen = walk.map((f) => SpriteBaker.bakeTinted(f, '#7eb4cc', 0.52));
      const burning = walk.map((f) => SpriteBaker.bakeTinted(f, '#e07a2c', 0.45));
      const death = this.bakeDeathFrames(walk[0], dungeonKey, meta.hpColor);

      const set: BakedEnemySet = {
        walk,
        flash,
        frozen,
        burning,
        death,
        glow: meta.glow,
        hpColor: meta.hpColor,
      };
      SpriteSheetManager.sharedSets.set(dungeonKey, set);
      return set;
    }

    return SpriteSheetManager.sharedSets.get('crawler');
  }

  private bakeDeathFrames(
    baseSprite: HTMLCanvasElement,
    key: string,
    accentColor: string
  ): HTMLCanvasElement[] {
    const count = ENEMY_ANIM_CONFIG[key]?.deathFrames || 4;
    const frames: HTMLCanvasElement[] = [];
    const w = baseSprite.width;
    const h = baseSprite.height;
    const cx = w / 2;
    const cy = h / 2;
    const blockSize = Math.max(3, Math.round(w / 10));

    for (let f = 0; f < count; f++) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        const progress = (f + 1) / count;
        ctx.globalAlpha = Math.max(0.15, 1 - progress * 0.85);
        const shards = key === 'boss' || key === 'goliath' ? 14 : 8;
        const spread = progress * (w * 0.42);
        for (let i = 0; i < shards; i++) {
          const a = (i / shards) * Math.PI * 2 + f * 0.35;
          const sx = Math.round(cx + Math.cos(a) * spread - blockSize / 2);
          const sy = Math.round(cy + Math.sin(a) * spread - progress * 6 - blockSize / 2);
          ctx.fillStyle = '#090705';
          ctx.fillRect(sx - 1, sy - 1, blockSize + 2, blockSize + 2);
          ctx.fillStyle = i % 2 === 0 ? accentColor : '#362920';
          ctx.fillRect(sx, sy, blockSize, blockSize);
        }
      }
      frames.push(c);
    }
    return frames;
  }

  public drawEnemy(
    ctx: CanvasRenderingContext2D,
    type: string,
    x: number,
    y: number,
    _radius: number,
    state: EnemyAnimState,
    frameIdx: number,
    flipX: boolean,
    isHit: boolean,
    isFrozen: boolean,
    isBurning: boolean,
    tier: EnemyTier = 'normal',
    bossArchetype?: BossArchetype,
    bossPhase?: number
  ): void {
    const spriteKey =
      tier === 'boss'
        ? bossArchetype === 'eclipse_sovereign' && bossPhase === 2
          ? 'eclipse_sovereign_p2'
          : bossArchetype || 'boss'
        : type;
    const set = this.getOrBakeSet(spriteKey) || this.getOrBakeSet('crawler');
    if (!set) return;

    let spr: HTMLCanvasElement;
    if (state === 'death') {
      const idx = Math.min(set.death.length - 1, Math.max(0, frameIdx));
      spr = set.death[idx];
    } else if (isHit || state === 'hit') {
      const idx = Math.abs(frameIdx) % set.flash.length;
      spr = set.flash[idx];
    } else if (isFrozen) {
      const idx = Math.abs(frameIdx) % set.frozen.length;
      spr = set.frozen[idx];
    } else if (isBurning) {
      const idx = Math.abs(frameIdx) % set.burning.length;
      spr = set.burning[idx];
    } else {
      const idx = Math.abs(frameIdx) % set.walk.length;
      spr = set.walk[idx];
    }

    const { width: destW, height: destH } = EnemyScaleManager.getVisualDimensions(type as EnemyType, tier);
    const ix = Math.round(x);
    const iy = Math.round(y);

    if (state !== 'death' && (set.glow || tier === 'elite')) {
      const auraR = Math.round(Math.max(destW, destH) * 0.65);
      const auraCanvas = this.getAuraCanvas(set.glow || 'rgba(200, 157, 84, 0.25)', auraR);
      ctx.drawImage(auraCanvas, ix - auraR, iy - auraR);
    }

    if (state !== 'death') {
      const sw = Math.max(14, Math.round(destW * 0.68));
      const sh = tier === 'boss' ? 8 : tier === 'miniboss' ? 7 : 5;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(ix - Math.round(sw / 2), iy + Math.round(destH * 0.36), sw, sh);
    }

    ctx.save();
    ctx.translate(ix, iy);
    if (flipX) {
      ctx.scale(-1, 1);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, -Math.round(destW / 2), -Math.round(destH / 2), destW, destH);
    ctx.restore();
  }
}

export class EnemyAnimationController {
  public currentState: EnemyAnimState = 'walk';
  public currentFrame: number = 0;
  public frameTimer: number = 0;
  public flipX: boolean = false;
  private config: EnemyAnimationData;

  constructor(type: string) {
    this.config = ENEMY_ANIM_CONFIG[type] || ENEMY_ANIM_CONFIG.crawler;
    this.currentFrame = Math.floor(Math.random() * this.config.walkFrames);
    this.frameTimer = Math.random() * this.config.frameDuration;
  }

  public update(dt: number, vx: number, isHit: boolean, isDying: boolean): void {
    if (vx < -5) this.flipX = true;
    else if (vx > 5) this.flipX = false;

    if (isDying) {
      this.currentState = 'death';
    } else if (isHit) {
      this.currentState = 'hit';
    } else {
      this.currentState = 'walk';
    }

    this.frameTimer += dt;
    if (this.frameTimer >= this.config.frameDuration) {
      this.frameTimer -= this.config.frameDuration;
      if (this.currentState === 'walk') {
        this.currentFrame = (this.currentFrame + 1) % this.config.walkFrames;
      } else if (this.currentState === 'death') {
        this.currentFrame = Math.min(this.config.deathFrames - 1, this.currentFrame + 1);
      } else if (this.currentState === 'hit') {
        this.currentFrame = 0;
      }
    }
  }
}
