import type { ClassId, SubjectId } from './types';

export const SKIN_GRID = 24;
export const SKIN_PIXEL_SCALE = 2;
export const ENABLE_CLASS_COSMETICS = true;

export type SkinDirection = 'd' | 'u' | 'l' | 'r';
export type BakedSkinDirection = 'd' | 'u' | 'l';

export type StaffTopType =
  | 'orb'
  | 'flame'
  | 'bolt'
  | 'leaf'
  | 'skull'
  | 'crystal'
  | 'star'
  | 'cross'
  | 'gear'
  | 'wing'
  | 'blade';

export interface SkinClassConfig {
  t: StaffTopType;
  D: string;
  B: string;
  T: string;
  A: string;
  S: string;
}

export interface SkinRaceConfig {
  eyeColor: string;
  headSpec: string; // 'h' or 'r:aaaaaa:bbbbbb:cccccc'
  ops: string;
}

export const SKIN_CLASS_CONFIGS: Record<ClassId, SkinClassConfig> = {
  wizard: { t: 'orb', D: '#1c2536', B: '#2f3e59', T: '#c89d54', A: '#6b9ac4', S: '#8fb9de' },
  pyromancer: { t: 'flame', D: '#3d130e', B: '#6b221a', T: '#e69d45', A: '#d96b27', S: '#f3a847' },
  electromancer: { t: 'bolt', D: '#26231c', B: '#423c2f', T: '#f3d078', A: '#e5b94c', S: '#fff5e4' },
  shaman: { t: 'leaf', D: '#17291d', B: '#284733', T: '#b89f6d', A: '#5ca372', S: '#8ec79d' },
  lich: { t: 'skull', D: '#131d21', B: '#21353b', T: '#8ce3c3', A: '#34d399', S: '#c9f7e5' },
  sorcerer: { t: 'crystal', D: '#261729', B: '#422847', T: '#d4af6a', A: '#9c6ba6', S: '#c793d1' },
  astronomer: { t: 'star', D: '#191c2b', B: '#2d3452', T: '#f3d078', A: '#d9a441', S: '#ffe399' },
  bishop: { t: 'cross', D: '#2e261a', B: '#4a3d29', T: '#fff5e4', A: '#e6c26e', S: '#f3d078' },
  summoner: { t: 'orb', D: '#1f1629', B: '#38284a', T: '#a3d9b5', A: '#8c6999', S: '#c8a6d6' },
  magma_mage: { t: 'flame', D: '#290e09', B: '#4d1b12', T: '#c95b1e', A: '#c43c35', S: '#f3d078' },
  elementalist: { t: 'crystal', D: '#36180c', B: '#632c15', T: '#f3d078', A: '#f97316', S: '#ffd285' },
  chronomancer: { t: 'gear', D: '#102430', B: '#1e4259', T: '#67e8f9', A: '#38bdf8', S: '#e0f2fe' },
  angel: { t: 'wing', D: '#383226', B: '#61563f', T: '#fff5e4', A: '#fef08a', S: '#ffffff' },
  demigod: { t: 'star', D: '#3b0e14', B: '#6e1925', T: '#f3d078', A: '#f43f5e', S: '#fde68a' },
  artificer: { t: 'gear', D: '#292218', B: '#4a3d28', T: '#fbbf24', A: '#d97706', S: '#fde68a' },
  riftwalker: { t: 'crystal', D: '#211133', B: '#3c1e5c', T: '#c084fc', A: '#a855f7', S: '#f3e8ff' },
  sky: { t: 'wing', D: '#132a3b', B: '#224b69', T: '#e0f2fe', A: '#7dd3fc', S: '#ffffff' },
  dulahan: { t: 'orb', D: '#1c1017', B: '#451424', T: '#94a3b8', A: '#e11d48', S: '#fda4af' },
  hydromancer: { t: 'orb', D: '#0b2533', B: '#164e63', T: '#67e8f9', A: '#06b6d4', S: '#cffafe' },
  frostweaver: { t: 'crystal', D: '#112236', B: '#1e3a5f', T: '#e0f2fe', A: '#67e8f9', S: '#ffffff' },
  tempest_caller: { t: 'bolt', D: '#142038', B: '#233a66', T: '#fde047', A: '#38bdf8', S: '#bae6fd' },
  inquisitor: { t: 'cross', D: '#2e1d0f', B: '#593617', T: '#fef08a', A: '#f59e0b', S: '#fffbeb' },
  plague_doctor: { t: 'skull', D: '#162411', B: '#29421d', T: '#bef264', A: '#84cc16', S: '#d9f99d' },
  blood_mage: { t: 'skull', D: '#2e0811', B: '#5c1022', T: '#fda4af', A: '#e11d48', S: '#ffe4e6' },
  spellblade: { t: 'blade', D: '#14223b', B: '#264170', T: '#cbd5e1', A: '#60a5fa', S: '#e2e8f0' },
  gravity_lord: { t: 'orb', D: '#1d1030', B: '#3a1f61', T: '#e879f9', A: '#a855f7', S: '#f5d0fe' },
  astral_herald: { t: 'star', D: '#2b122b', B: '#521f52', T: '#fde68a', A: '#f472b6', S: '#fdf2f8' },
  void_emperor: { t: 'crystal', D: '#120821', B: '#29114a', T: '#f3d078', A: '#c084fc', S: '#ffffff' },
  god_of_guardians: { t: 'wing', D: '#3d2d10', B: '#73551c', T: '#fff8eb', A: '#f3d078', S: '#ffffff' },
};

export const SKIN_RACE_CONFIGS: Record<SubjectId, SkinRaceConfig> = {
  human: { eyeColor: '#f3d078', headSpec: 'h', ops: '' },
  demon: { eyeColor: '#e0534c', headSpec: 'h', ops: '5,2,2,3,H;4,1,1,1,H;17,2,2,3,H;19,1,1,1,H' },
  spirit: { eyeColor: '#d9b8e6', headSpec: 'h', ops: '8,1,1,2,G;11,0,2,3,G;15,1,1,2,G;8,2,8,1,G' },
  elf: { eyeColor: '#a3d9b5', headSpec: 'h', ops: '4,6,4,2,H;3,5,1,1,H;16,6,4,2,H;20,5,1,1,H;8,2,8,1,V' },
  scholar: { eyeColor: '#e8dcc8', headSpec: 'h', ops: '5,5,14,2,G;8,1,8,5,G;10,0,4,1,G;8,4,8,1,T' },
  shadow_elf: { eyeColor: '#c084fc', headSpec: 'h', ops: '3,6,5,1,P;3,5,1,1,P;16,6,5,1,P;20,5,1,1,P;8,2,8,1,P' },
  seraph_vessel: { eyeColor: '#fff5e4', headSpec: 'h', ops: '8,0,8,1,W;7,1,1,1,W;16,1,1,1,W;8,2,8,1,W' },
  frost_revenant: { eyeColor: '#7dd3fc', headSpec: 'h', ops: '8,1,1,3,I;11,0,2,4,I;15,1,1,3,I;8,3,8,1,I' },
  eclipse_fiend: { eyeColor: '#ff5c6c', headSpec: 'h', ops: '7,2,10,1,G;6,3,1,6,G;17,3,1,6,G;7,9,10,1,G' },
  plague_bearer: { eyeColor: '#bef264', headSpec: 'h', ops: '11,7,2,4,H;11,10,2,1,F;8,6,2,3,V;14,6,2,3,V' },
  necrolord: {
    eyeColor: '#6ee7b7',
    headSpec: 'h',
    ops: '8,1,1,3,V;11,0,2,4,V;15,1,1,3,V;8,3,8,1,V;9,10,6,1,H;10,10,1,1,K;12,10,1,1,K;14,10,1,1,K',
  },
  vampire: {
    eyeColor: '#d62839',
    headSpec: 'h',
    ops: '5,9,2,3,K;6,9,1,3,X;17,9,2,3,K;17,9,1,3,X;10,9,1,1,W;13,9,1,1,W',
  },
  golem: {
    eyeColor: '#f59e0b',
    headSpec: 'r:8a847c:57534e:a8a29a',
    ops: '7,6,10,1,b;8,7,3,2,K;13,7,3,2,K;12,9,1,2,K;11,4,2,1,G;8,4,2,1,V;15,8,1,1,V',
  },
  jack_o_lantern: {
    eyeColor: '#f3d078',
    headSpec: 'r:f08a24:b4530f:ffc15a',
    ops: '11,1,2,2,V;10,5,1,5,b;14,5,1,5,b;10,6,1,1,E;9,7,3,1,E;13,6,1,1,E;12,7,3,1,E;9,9,6,1,E;10,10,1,1,E;13,10,1,1,E',
  },
  void_wraith: {
    eyeColor: '#c084fc',
    headSpec: 'r:7e22ce:4c1d95:c084fc',
    ops: '6,2,2,3,a;16,2,2,3,a;11,4,2,1,c;8,6,3,3,K;13,6,3,3,K;9,7,2,2,E;13,7,2,2,E',
  },
  clockwork_automaton: {
    eyeColor: '#fde047',
    headSpec: 'r:c89d54:8a6a32:f3d078',
    ops: '10,1,4,3,a;11,2,2,1,K;8,4,1,1,c;15,4,1,1,c;8,6,8,3,K;9,7,2,1,E;13,7,2,1,E',
  },
  draconian: {
    eyeColor: '#fde047',
    headSpec: 'r:3d6fa3:234469:7fb0d9',
    ops: '7,4,1,1,H;6,4,1,1,H;6,3,1,1,H;7,3,1,1,H;5,2,1,1,H;6,2,1,1,H;5,1,1,1,H;6,0,1,1,W;16,4,1,1,H;17,4,1,1,H;17,3,1,1,H;16,3,1,1,H;18,2,1,1,H;17,2,1,1,H;18,1,1,1,H;17,0,1,1,W;11,2,2,1,b;11,1,1,1,c;12,0,1,2,b;7,9,2,1,.;8,10,1,1,.;15,9,2,1,.;15,10,1,1,.;7,8,1,1,b;6,9,1,1,b;16,8,1,1,b;17,9,1,1,b;8,5,3,1,b;10,5,1,1,K;13,5,3,1,b;13,5,1,1,K;8,6,3,2,E;9,6,1,2,K;13,6,3,2,E;14,6,1,2,K;10,8,4,2,c;10,8,1,1,K;13,8,1,1,K;10,10,4,1,K;9,10,1,2,W;14,10,1,2,W;10,11,4,1,b;11,12,2,1,c;9,4,1,1,c;14,4,1,1,c',
  },
  abyssal_oni: {
    eyeColor: '#fef08a',
    headSpec: 'r:c92a2a:8b1a1a:ef6a5a',
    ops: '6,1,2,3,H;16,1,2,3,H;8,5,3,1,K;13,5,3,1,K;9,6,2,2,E;13,6,2,2,E;9,9,6,1,K;9,8,1,2,W;14,8,1,2,W',
  },
  starborn: {
    eyeColor: '#ffffff',
    headSpec: 'r:5b21b6:3b0764:a78bfa',
    ops: '7,1,1,1,W;16,1,1,1,W;11,0,2,2,W;9,5,1,1,W;14,5,1,1,W;11,9,1,1,W;9,7,2,2,E;13,7,2,2,E',
  },
  iron_valkyrie: {
    eyeColor: '#38bdf8',
    headSpec: 'r:9ca3af:6b7280:e5e7eb',
    ops: '3,3,4,2,W;2,2,2,2,W;17,3,4,2,W;20,2,2,2,W;7,5,10,1,G;8,6,8,2,K;9,6,2,1,E;13,6,2,1,E;11,5,2,5,c',
  },
  storm_titan: {
    eyeColor: '#38bdf8',
    headSpec: 'r:64748b:334155:94a3b8',
    ops: '8,0,1,3,I;15,0,1,3,I;11,1,2,2,G;11,4,2,1,I;8,6,8,3,K;9,7,2,1,E;13,7,2,1,E;8,10,8,1,G',
  },
  flesh_weaver: {
    eyeColor: '#fff1f2',
    headSpec: 'r:b91c1c:7f1d1d:ef4444',
    ops: '8,6,8,2,K;9,6,2,1,E;13,6,2,1,E;9,9,1,2,K;11,9,1,2,K;13,9,1,2,K;8,11,8,2,a',
  },
};

export const SKIN_TOP_OPS: Record<StaffTopType, string> = {
  orb: '18,2,3,3,S;19,3,1,1,A',
  flame: '19,0,1,1,A;18,1,3,3,A;19,2,1,2,S',
  bolt: '19,0,2,1,S;18,1,2,2,S;19,3,2,1,S;18,4,1,2,S',
  leaf: '18,1,3,3,A;19,0,1,1,A;19,2,1,1,S',
  skull: '18,1,3,3,W;18,2,1,1,K;20,2,1,1,K;19,4,1,1,W',
  crystal: '19,0,1,1,S;18,1,3,3,S;19,4,1,1,S;19,2,1,1,A',
  star: '19,0,1,5,S;17,2,5,1,S;19,2,1,1,A',
  cross: '19,0,1,6,S;18,2,3,1,S;19,2,1,1,A',
  gear: '18,1,3,3,S;19,2,1,1,K;19,0,1,1,S;19,4,1,1,S;17,2,1,1,S;21,2,1,1,S',
  wing: '17,1,2,2,S;21,1,2,2,S;19,1,1,4,S;16,3,2,1,A;21,3,2,1,A',
  blade: '19,0,1,6,S;18,6,3,1,T',
};

export const SKIN_FIXED_PALETTE: Record<string, string> = {
  F: '#a89a88',
  K: '#090705',
  H: '#d6cbb8',
  G: '#c89d54',
  O: '#c95b1e',
  V: '#4a7a44',
  W: '#fff5e4',
  I: '#7dd3fc',
  R: '#78716c',
  P: '#7e22ce',
  X: '#b91c1c',
  N: '#7a5a38',
};

export const SKIN_BACK_OPS: Record<string, string> = {
  cape: '6,12,12,9,B;6,12,1,9,D;17,12,1,9,D;6,20,12,1,T',
  wingW: '0,10,6,2,W;1,12,5,3,W;2,15,4,2,W;18,10,6,2,W;18,12,5,3,W;18,15,4,2,W',
  wingA: '0,9,6,2,A;1,11,5,3,A;3,14,3,2,A;18,9,6,2,A;18,11,5,3,A;18,14,3,2,A',
};

export const SKIN_SHOULDER_OPS: Record<string, string> = {
  pad: '6,12,3,1,T;15,12,3,1,T',
  spike: '5,10,1,3,T;6,12,3,1,T;18,10,1,3,T;15,12,3,1,T',
  fur: '6,12,3,2,F;15,12,3,2,F;7,14,1,1,W',
  plate: '6,12,3,2,R;15,12,3,2,R;6,12,3,1,T;15,12,3,1,T',
  mantle: '7,12,10,2,T;8,14,8,1,A',
  gem: '6,11,2,2,A;16,11,2,2,A;6,11,1,1,S',
};

export const SKIN_HEM_OPS: Record<string, string> = {
  flame: '8,21,1,1,A;11,21,2,1,A;15,21,1,1,A;12,22,1,1,S;8,20,8,1,A',
  ragged: '9,20,1,1,.;12,20,1,1,.;14,20,1,1,.;8,21,1,1,D;13,21,1,1,D',
  frost: '8,21,1,1,I;11,21,1,2,I;14,21,1,1,I',
  drips: '9,21,1,2,X;12,21,1,1,X;15,21,1,2,X;8,20,8,1,X',
};

export const SKIN_CHEST_OPS: Record<string, string> = {
  star: '11,13,1,3,A;10,14,3,1,A',
  rune: '10,13,4,1,A;11,14,2,1,A',
  flame: '11,13,1,1,A;10,14,3,2,A;11,14,1,1,S',
  cross: '11,13,1,4,T;10,14,3,1,T',
  skullc: '11,13,2,2,W;11,14,1,1,K;12,14,1,1,K',
  bolt: '12,13,1,1,A;11,14,2,1,A;11,15,1,1,A',
  eye: '10,14,4,1,K;11,14,2,1,A',
  gear: '10,13,3,3,T;11,14,1,1,K',
  heart: '10,13,2,1,A;12,13,2,1,A;10,14,4,1,A;11,15,2,1,A',
  vortex: '10,13,4,1,A;10,14,1,1,A;13,14,1,1,A;11,15,2,1,A',
  leaf: '11,13,2,2,A;12,15,1,1,A',
};

export const SKIN_HIP_OPS: Record<string, string> = {
  book: '3,17,3,4,A;3,17,3,1,T;3,20,3,1,T;4,18,1,2,S',
  potion: '4,17,2,1,F;4,18,2,3,A',
  hourglass: '3,17,3,1,T;4,18,1,1,S;3,19,3,1,T',
  scroll: '3,17,2,3,W;3,17,2,1,T;3,19,2,1,T',
  orb: '2,11,2,2,S;2,11,1,1,A',
  gearh: '3,17,3,3,T;4,18,1,1,K',
};

export const SKIN_KIT: Record<ClassId, string> = {
  wizard: '-,pad,-,star,scroll',
  pyromancer: '-,spike,flame,flame,-',
  electromancer: '-,pad,-,bolt,orb',
  shaman: '-,fur,ragged,leaf,potion',
  lich: 'cape,spike,ragged,skullc,-',
  sorcerer: '-,gem,-,eye,orb',
  astronomer: 'cape,mantle,-,star,orb',
  bishop: '-,mantle,-,cross,book',
  summoner: '-,gem,ragged,rune,book',
  magma_mage: '-,plate,flame,flame,-',
  elementalist: '-,gem,-,rune,orb',
  chronomancer: '-,pad,-,gear,hourglass',
  angel: 'wingW,pad,-,cross,-',
  demigod: 'cape,plate,-,star,-',
  artificer: '-,gem,-,gear,gearh',
  riftwalker: 'cape,gem,ragged,vortex,orb',
  sky: 'wingW,pad,-,rune,-',
  dulahan: 'cape,plate,ragged,-,-',
  hydromancer: '-,pad,frost,rune,potion',
  frostweaver: 'cape,fur,frost,rune,orb',
  tempest_caller: 'cape,spike,-,bolt,orb',
  inquisitor: 'cape,plate,-,cross,book',
  plague_doctor: 'cape,pad,ragged,rune,potion',
  blood_mage: 'cape,spike,drips,heart,potion',
  spellblade: '-,plate,-,rune,-',
  gravity_lord: 'cape,gem,-,vortex,orb',
  astral_herald: 'wingA,pad,-,star,orb',
  void_emperor: 'wingA,spike,ragged,vortex,-',
  god_of_guardians: 'wingW,plate,-,cross,-',
};

export const SKIN_COSMETICS: Partial<Record<ClassId, string>> = {
  pyromancer: 'fire:A',
  electromancer: 'bolts:S',
  lich: 'orbit:A:3 crown:G',
  astronomer: 'ring:T',
  chronomancer: 'clock:T',
  angel: 'halo:S',
  demigod: 'rays:T crown:G',
  artificer: 'gear:T',
  spellblade: 'swords:S',
  sky: 'cloud:W',
  gravity_lord: 'ring:A orbit:R:2',
  void_emperor: 'halo:A orbit:P:3 crown:G',
  god_of_guardians: 'rays:S halo:T crown:G',
  blood_mage: 'orbit:X:3',
  plague_doctor: 'orbit:V:4',
  summoner: 'orbit:A:3',
  frostweaver: 'orbit:I:4',
  magma_mage: 'fire:A',
  riftwalker: 'halo:A',
};

export const SKIN_CROWN_OPS = '8,2,8,1,G;8,1,1,1,G;10,0,1,2,G;12,0,1,2,G;14,0,1,2,G;15,1,1,1,G;12,1,1,1,A';
export const SKIN_SWORDS_OPS =
  '12,0,1,2,S;6,5,1,1,S;5,6,1,1,S;4,7,1,1,S;3,8,1,1,S;2,9,1,1,S;2,10,2,1,T;18,5,1,1,S;19,6,1,1,S;20,7,1,1,S;21,8,1,1,S;22,9,1,1,S;21,10,2,1,T';
export const SKIN_FIRE_OPS: readonly [string, string] = [
  '10,1,1,2,A;12,0,1,3,A;14,1,1,2,A;11,2,3,1,A;12,1,1,1,S',
  '11,0,1,3,A;13,1,1,2,A;9,1,1,2,A;10,2,5,1,A;12,2,1,1,S',
];
export const SKIN_BOLT_OPS: readonly [string, string, string, string] = [
  '2,8,1,2,S;3,10,1,1,S;2,11,1,2,S;21,6,1,2,S;20,8,1,1,S;21,9,1,2,S',
  '4,5,1,1,S;3,6,1,2,S;4,8,1,1,S;21,12,1,2,S;20,14,1,1,S;21,15,1,2,S',
  '2,13,1,2,S;3,15,1,1,S;2,16,1,2,S;22,8,1,1,S;21,9,1,2,S;22,11,1,1,S',
  '4,10,1,2,S;3,12,1,1,S;4,13,1,2,S;20,4,1,2,S;21,6,1,1,S;20,7,1,2,S',
];

const ARMORED_RACES = new Set<SubjectId>([
  'golem',
  'clockwork_automaton',
  'iron_valkyrie',
  'storm_titan',
]);

export function getSkinPalette(
  subject: SubjectId,
  charClass: ClassId,
  berserk: boolean = false
): Record<string, string> {
  const cls = SKIN_CLASS_CONFIGS[charClass] || SKIN_CLASS_CONFIGS.wizard;
  const race = SKIN_RACE_CONFIGS[subject] || SKIN_RACE_CONFIGS.human;
  const headParts = race.headSpec.split(':');
  const headColors: Record<string, string> =
    headParts[0] === 'r'
      ? {
          a: `#${headParts[1]}`,
          b: `#${headParts[2]}`,
          c: `#${headParts[3]}`,
        }
      : {};

  return {
    ...SKIN_FIXED_PALETTE,
    D: berserk ? '#4a120f' : cls.D,
    B: berserk ? '#8f2622' : cls.B,
    T: berserk ? '#f3d078' : cls.T,
    A: berserk ? '#ff5a4a' : cls.A,
    S: berserk ? '#fff5e4' : cls.S,
    ...headColors,
    E: berserk ? '#fff5e4' : race.eyeColor,
  };
}

/**
 * Resolves 8-direction movement into the 4 available skin directions ('d' | 'u' | 'l' | 'r')
 * following the preview WK rule (45-degree diagonals resolve to 'd'/'u') with a ~15% dominance margin
 * near diagonal boundaries to avoid orientation jitter, and preserving prevDir when velocity <= threshold.
 */
export function resolveFacingDirection(
  vx: number,
  vy: number,
  prevDir: SkinDirection = 'd',
  threshold: number = 5
): SkinDirection {
  const avx = Math.abs(vx);
  const avy = Math.abs(vy);
  if (avx <= threshold && avy <= threshold) {
    return prevDir;
  }
  if (avx > avy * 1.15) {
    return vx > 0 ? 'r' : 'l';
  }
  if (avy >= avx) {
    return vy > 0 ? 'd' : 'u';
  }
  // Narrow ~41-45 deg stability band where horizontal slightly exceeds vertical (< 15%)
  if (prevDir === 'l' && vx < 0) return 'l';
  if (prevDir === 'r' && vx > 0) return 'r';
  return vy > 0 ? 'd' : 'u';
}

export interface GenerateSkinOptions {
  size?: number;
  cosmetics?: boolean;
}

export function generateSkinMatrix(
  subject: SubjectId,
  charClass: ClassId,
  frame: number,
  dir: BakedSkinDirection,
  opts?: GenerateSkinOptions
): string[] {
  const S = opts?.size ?? SKIN_GRID;
  const cosmeticsOn = opts?.cosmetics ?? ENABLE_CLASS_COSMETICS;
  const race = SKIN_RACE_CONFIGS[subject] || SKIN_RACE_CONFIGS.human;
  const cls = SKIN_CLASS_CONFIGS[charClass] || SKIN_CLASS_CONFIGS.wizard;

  const bk = dir === 'u';
  const sd = dir === 'l';
  const u = S / 24;
  const g: string[][] = Array.from({ length: S }, () => Array<string>(S).fill('.'));

  const R = (x: number, y: number, w: number, h: number, k: string): void => {
    const x0 = Math.round(x * u);
    const y0 = Math.round(y * u);
    const x1 = Math.max(x0 + 1, Math.round((x + w) * u));
    const y1 = Math.max(y0 + 1, Math.round((y + h) * u));
    for (let j = y0; j < y1; j++) {
      for (let i = x0; i < x1; i++) {
        if (g[j] && i >= 0 && i < S) {
          g[j][i] = k;
        }
      }
    }
  };

  const ops = (s: string | undefined, dy: number): void => {
    if (!s) return;
    s.split(';').forEach((o) => {
      const [a, bVal, w, hVal, k] = o.split(',');
      R(+a, +bVal + dy, +w, +hVal, k);
    });
  };

  /* ciclo: 0 contato, 1 passagem, 2 contato, 3 passagem */
  const F4 = ((Math.trunc(frame) % 4) + 4) % 4;
  const b = [0, -1, 0, -1][F4];
  const la = [1, 0, -1, 0][F4];
  const ra = [-1, 0, 1, 0][F4];
  const lf = F4 === 3 ? 1 : 0;
  const rf = F4 === 1 ? 1 : 0;
  const sp = F4 % 2 === 0 ? 1 : 0;
  const hw2 = sp ? 0.7 : 0;

  const K = (SKIN_KIT[charClass] || '-,-,-,-,-').split(',');
  const E = (cosmeticsOn ? SKIN_COSMETICS[charClass] || '' : '').split(' ').filter(Boolean);

  const PT = (cx: number, cy: number, rx: number, ry: number, n: number, ph = 0): [number, number, number][] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n + ph) * 6.2832;
      return [Math.round(cx + rx * Math.cos(a)), Math.round(cy + ry * Math.sin(a)), Math.sin(a)];
    });

  const dot = (a: [number, number, number], k: string): void => {
    R(a[0], a[1], 1, 1, k);
  };

  const opsx = (s: string, dy: number, cx: number, fScale: number): void => {
    s.split(';').forEach((o) => {
      const [a, y, w, hVal, k] = o.split(',');
      R(cx + Math.round((+a - 12) * fScale), +y + dy, Math.max(1, Math.round(+w * fScale)), +hVal, k);
    });
  };

  const PO = (cx: number, cy: number, rx: number, ry: number, n: number, ph = 0): [number, number, number][] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n + ph) * 6.2832;
      const q = Math.sin(a);
      const w = Math.cos(a);
      return sd
        ? [Math.round(cx + rx * 0.75 * q), Math.round(cy + ry * w), w]
        : bk
        ? [Math.round(cx + rx * w), Math.round(cy - ry * q), -q]
        : [Math.round(cx + rx * w), Math.round(cy + ry * q), q];
    });

  const fx = (L: number): void => {
    E.forEach((t) => {
      const [n, k, m] = t.split(':');
      const dsc = L === (bk ? 1 : 0);
      const cx = sd ? 9 : 12;
      const fh = sd ? 0.3 : 1;
      const rr = (v: number): number => Math.max(1, Math.round(v * fh));
      if (dsc) {
        if (n === 'halo') PT(cx, 7 + b, rr(7), 6, 64).forEach((a) => dot(a, k));
        if (n === 'rays') {
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 6.2832 + F4 * 0.2;
            for (let d = 8; d <= 11; d++) {
              R(
                Math.round(cx + d * Math.cos(a) * (sd ? 0.35 : 1)),
                Math.round(8 + b + d * 0.9 * Math.sin(a)),
                1,
                1,
                k
              );
            }
          }
        }
        if (n === 'clock') {
          PT(cx, 8 + b, rr(7), 7, 64).forEach((a) => dot(a, k));
          const hand = [
            [0, -4],
            [4, 0],
            [0, 4],
            [-4, 0],
          ][F4];
          for (let i = 1; i <= 4; i++) {
            R(cx + (sd ? 0 : (hand[0] * i) / 4), 8 + b + (hand[1] * i) / 4, 1, 1, 'A');
          }
        }
        if (n === 'gear') {
          PT(cx, 8 + b, rr(6), 6, 64).forEach((a) => dot(a, k));
          PT(cx, 8 + b, rr(8), 8, 12, F4 % 2 ? 0.0625 : 0).forEach((a) => dot(a, k));
        }
        if (n === 'swords') opsx(SKIN_SWORDS_OPS, 0, cx, sd ? 0.3 : 1);
      }
      if (L === 0 && n === 'cloud') {
        R(4, 21, 16, 2, k);
        R(3, 22, 18, 1, k);
        R(6, 20, 3, 1, k);
        R(13, 20, 4, 1, k);
      }
      if (n === 'ring') {
        PO(12, 16 + b, 10, 3, 48)
          .filter((a) => (a[2] >= 0) === (L === 1))
          .forEach((a) => dot(a, k));
        const q = PO(12, 16 + b, 10, 3, 4, F4 / 4)[0];
        if ((q[2] >= 0) === (L === 1)) R(q[0], q[1] - 1, 2, 2, 'S');
      }
      if (n === 'orbit') {
        PO(12, 15 + b, 10, 4, +m, F4 / 4)
          .filter((a) => (a[2] >= 0) === (L === 1))
          .forEach((a) => R(a[0] - 1, a[1] - 1, 2, 2, k));
      }
      if (L === 1) {
        if (n === 'fire') opsx(SKIN_FIRE_OPS[F4 % 2], 0, 12, sd ? 0.6 : 1);
        if (n === 'bolts') opsx(SKIN_BOLT_OPS[F4], 0, 12, sd ? 0.8 : 1);
        if (n === 'crown') opsx(SKIN_CROWN_OPS, b, 12, sd ? 0.5 : 1);
      }
    });
  };

  const fxBack = (): void => fx(0);
  const fxFront = (): void => fx(1);

  const side = (): void => {
    const sq = (s: string | undefined, dy: number, half?: number): void => {
      if (!s) return;
      s.split(';').forEach((o) => {
        const parts = o.split(',');
        const a = +parts[0];
        const y = +parts[1];
        const w = +parts[2];
        const hVal = +parts[3];
        const k = parts[4];
        if (half && a >= 12) return;
        R(12 + Math.round((a - 12) * 0.5), y + dy, Math.max(1, Math.round(w * 0.5)), hVal, k);
      });
    };
    const mv = (s: string, dx: number): string =>
      s
        .split(';')
        .map((o) => {
          const p = o.split(',');
          p[0] = String(+p[0] + dx);
          return p.join(',');
        })
        .join(';');

    const m = race.headSpec;
    const hm = m === 'h';
    const hc = hm ? 'D' : 'a';
    const h = b;
    const sw = [3, 0, -3, 0][F4];
    const ft = (fxPos: number, legLift: number): void => {
      for (let y = 19; y <= 21; y++) {
        R(12 + Math.round(((fxPos - 12) * (y - 18)) / 4), y - (y >= 21 ? legLift : 0), 2, 1, 'D');
      }
      R(fxPos - 1, 21 - legLift, 3, 2, 'D');
      R(fxPos + 1, 22 - legLift, 2, 1, 'T');
    };

    sq(SKIN_BACK_OPS[K[0]], b, 1);
    if (subject === 'draconian') {
      for (let i = 0; i < 6; i++) {
        const y = 19 + Math.round(Math.sin(F4 * 1.57 + i * 0.9) * 1.3);
        R(8 - i, y, 1, i < 3 ? 2 : 1, 'a');
        if (i === 5) R(2, y - 1, 1, 2, 'b');
      }
    }
    ft(12 - sw, F4 === 3 ? 1 : 0);
    ft(12 + sw, F4 === 1 ? 1 : 0);

    const sideWidths = [2.6, 2.9, 2.7, 2.3, 2.2, 2.5, 2.9, 3.4];
    for (let y = 11; y <= 18; y++) {
      const hw = sideWidths[y - 11];
      const k = Math.max(0, y - 14) * 0.25;
      R(12 - hw - k, y + b, hw * 2 + k, 1, y === 18 ? 'T' : 'B');
      R(12 - hw - k, y + b, 1, 1, y === 18 ? 'T' : 'D');
    }

    R(10, 14 + b, 4, 1, 'T');
    sq(SKIN_SHOULDER_OPS[K[1]], b);
    if (ARMORED_RACES.has(subject)) {
      R(10, 11 + b, 4, 2, 'a');
      R(10, 11 + b, 4, 1, 'c');
    }
    R(10 + la, 12 + b, 2, 4, 'D');
    R(10 + la, 16 + b, 2, 1, 'H');
    R(12, 12 + b, 2, 2, 'D');
    R(13, 13 + b + ra, 3, 2, 'D');
    R(15, 14 + b + ra, 2, 1, 'H');
    R(16, 5 + b + ra, 1, 17, 'N');
    ops(mv(SKIN_TOP_OPS[cls.t], -3), b + ra);
    ops(SKIN_HEM_OPS[K[2]], b);

    R(10, 3 + h, 5, 1, hc);
    R(9, 4 + h, 7, 1, hc);
    R(8, 5 + h, 8, 4, hc);
    R(9, 9 + h, 6, 1, hc);
    R(9, 4 + h, 3, 1, hm ? 'B' : 'c');
    R(10, 10 + h, 4, 1, hm ? 'T' : 'b');
    if (hm) {
      R(7, 6 + h, 1, 3, 'D');
      R(13, 6 + h, 3, 3, 'K');
      R(13, 9 + h, 1, 1, 'K');
    }
    R(14, 7 + h, 1, 2, 'E');
    if (subject === 'draconian') {
      R(15, 8 + h, 2, 2, 'c');
      R(16, 8 + h, 1, 1, 'K');
      R(16, 10 + h, 1, 1, 'W');
    }
    sq(
      (race.ops || '')
        .split(';')
        .filter((o) => {
          const q = o.split(',');
          return +q[1] <= 6 && !'EK.'.includes(q[4]);
        })
        .join(';'),
      h
    );
    fxFront();
  };

  fxBack();
  if (sd) {
    side();
    return g.map((w) => w.reverse().join(''));
  }

  if (!bk) ops(SKIN_BACK_OPS[K[0]], b);
  R(19, 5 + b + ra, 1, 17, 'N');
  ops(SKIN_TOP_OPS[cls.t], b + ra);
  R(9 + (1 - sp), 21 - lf, 2, 2, 'D');
  R(13 - (1 - sp), 21 - rf, 2, 2, 'D');

  const frontWidths = [3.1, 3.7, 3.3, 2.8, 2.6, 2.7, 3, 3.5, 4, 4.4];
  for (let y = 11; y <= 20; y++) {
    const hw = frontWidths[y - 11] + (y >= 18 ? hw2 * 0.8 : 0);
    R(12 - hw, y + b, hw * 2, 1, y === 20 ? 'T' : 'D');
    if (y <= 15) {
      R(10.5, y + b, 3, 1, 'B');
    } else if (y < 20) {
      R(12 - hw * 0.5, y + b, 1, 1, 'B');
      R(12 + hw * 0.5 - 1, y + b, 1, 1, 'B');
    }
  }

  if (bk) ops(SKIN_BACK_OPS[K[0]], b);
  ops(SKIN_HEM_OPS[K[2]], b);
  if (!bk) {
    R(10, 14 + b, 4, 1, 'T');
    R(11, 14 + b, 2, 1, 'A');
    ops(SKIN_CHEST_OPS[K[3]], b);
  } else {
    R(9, 14 + b, 6, 1, 'T');
  }

  R(7, 12 + b, 2, 4 + la, 'D');
  R(7, 15 + b + la, 2, 1, 'T');
  R(7, 16 + b + la, 2, 1, 'H');
  R(15, 12 + b, 2, 3, 'D');
  R(17, 12 + b + ra, 2, 2, 'D');
  R(17, 13 + b + ra, 2, 1, 'T');
  R(18, 14 + b + ra, 3, 1, 'H');
  R(18, 15 + b + ra, 3, 1, 'F');

  ops(SKIN_SHOULDER_OPS[K[1]], b);
  ops(SKIN_HIP_OPS[K[4]], K[4] === 'orb' ? -b : b);
  if (ARMORED_RACES.has(subject)) {
    R(6, 11 + b, 3, 2, 'a');
    R(6, 11 + b, 3, 1, 'c');
    R(15, 11 + b, 3, 2, 'a');
    R(15, 11 + b, 3, 1, 'c');
  }

  if (charClass === 'dulahan') {
    R(10, 3 + b, 4, 1, 'A');
    R(11, 2 + b, 2, 3, 'A');
    R(11, 4 + b, 2, 2, 'E');
    R(9, 10 + b, 6, 1, 'T');
    R(4, 15 + b + la, 3, 3, 'A');
    R(5, 16 + b + la, 1, 1, 'E');
  } else {
    const h = b;
    const m = race.headSpec;
    const fo = (o: string): string =>
      bk
        ? o
            .split(';')
            .filter((p) => {
              const q = p.split(',');
              return +q[1] <= 5 || +q[0] <= 6 || +q[0] >= 17;
            })
            .join(';')
        : o;

    if (m === 'h') {
      R(8, 3 + h, 8, 2, 'D');
      R(7, 5 + h, 10, 5, 'D');
      R(9, 3 + h, 3, 1, 'B');
      R(8, 4 + h, 1, 2, 'B');
      R(8, 6 + h, 8, 4, bk ? 'D' : 'K');
      R(9, 10 + h, 6, 1, 'T');
      R(7, 9 + h, 1, 1, '.');
      R(16, 9 + h, 1, 1, '.');
      if (bk) R(11, 6 + h, 1, 4, 'B');
      ops(fo(race.ops), h);
      if (!bk) {
        R(9, 7 + h, 2, 2, 'E');
        R(13, 7 + h, 2, 2, 'E');
      }
    } else {
      R(9, 3 + h, 6, 1, 'a');
      R(8, 4 + h, 8, 1, 'a');
      R(7, 5 + h, 10, 5, 'a');
      R(8, 10 + h, 8, 1, 'b');
      R(16, 5 + h, 1, 5, 'b');
      R(9, 3 + h, 3, 1, 'c');
      R(8, 4 + h, 1, 2, 'c');
      R(9, 11 + h, 6, 1, 'T');
      R(7, 9 + h, 1, 1, '.');
      R(16, 9 + h, 1, 1, '.');
      R(8, 10 + h, 1, 1, '.');
      R(15, 10 + h, 1, 1, '.');
      ops(fo(race.ops), h);
    }
  }

  if (subject === 'draconian') {
    for (let i = 0; i < 6; i++) {
      const y = 20 + Math.round(Math.sin(F4 * 1.57 + i * 0.9) * 1.3);
      R(7 - i, y, 1, i < 3 ? 2 : 1, 'a');
      if (i === 5) R(1, y - 1, 1, 2, 'b');
    }
    R(7, 19, 1, 1, 'b');
  }

  fxFront();
  return bk ? g.map((w) => w.reverse().join('')) : g.map((w) => w.join(''));
}
