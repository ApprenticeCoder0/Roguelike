import { SubjectId, ClassId } from './types';
import { SpriteBaker } from './spriteBaker';

interface ClassPaletteConfig {
  robeDark: string;
  robeLight: string;
  trim: string;
  accent: string;
  staff: string;
}

interface VesselPaletteConfig {
  headType:
    | 'hood'
    | 'horns'
    | 'crown'
    | 'elf'
    | 'pumpkin'
    | 'hat'
    | 'fangs'
    | 'golem'
    | 'halo'
    | 'void_mask'
    | 'frost_crown'
    | 'gear_helm'
    | 'dragon_horns'
    | 'shadow_elf'
    | 'oni_mask'
    | 'star_crown'
    | 'plague_beak'
    | 'valkyrie_wing'
    | 'necro_crown'
    | 'titan_helm'
    | 'crimson_veil'
    | 'eclipse_halo';
  eyeColor: string;
}

const CLASS_PALETTES: Record<ClassId, ClassPaletteConfig> = {
  wizard: { robeDark: '#1c2536', robeLight: '#2f3e59', trim: '#c89d54', accent: '#6b9ac4', staff: '#8fb9de' },
  pyromancer: { robeDark: '#3d130e', robeLight: '#6b221a', trim: '#e69d45', accent: '#d96b27', staff: '#f3a847' },
  electromancer: { robeDark: '#26231c', robeLight: '#423c2f', trim: '#f3d078', accent: '#e5b94c', staff: '#fff5e4' },
  shaman: { robeDark: '#17291d', robeLight: '#284733', trim: '#b89f6d', accent: '#5ca372', staff: '#8ec79d' },
  lich: { robeDark: '#131d21', robeLight: '#21353b', trim: '#8ce3c3', accent: '#34d399', staff: '#c9f7e5' },
  sorcerer: { robeDark: '#261729', robeLight: '#422847', trim: '#d4af6a', accent: '#9c6ba6', staff: '#c793d1' },
  astronomer: { robeDark: '#191c2b', robeLight: '#2d3452', trim: '#f3d078', accent: '#d9a441', staff: '#ffe399' },
  bishop: { robeDark: '#2e261a', robeLight: '#4a3d29', trim: '#fff5e4', accent: '#e6c26e', staff: '#f3d078' },
  summoner: { robeDark: '#1f1629', robeLight: '#38284a', trim: '#a3d9b5', accent: '#8c6999', staff: '#c8a6d6' },
  magma_mage: { robeDark: '#290e09', robeLight: '#4d1b12', trim: '#c95b1e', accent: '#c43c35', staff: '#f3d078' },
  elementalist: { robeDark: '#36180c', robeLight: '#632c15', trim: '#f3d078', accent: '#f97316', staff: '#ffd285' },
  chronomancer: { robeDark: '#102430', robeLight: '#1e4259', trim: '#67e8f9', accent: '#38bdf8', staff: '#e0f2fe' },
  angel: { robeDark: '#383226', robeLight: '#61563f', trim: '#fff5e4', accent: '#fef08a', staff: '#ffffff' },
  demigod: { robeDark: '#3b0e14', robeLight: '#6e1925', trim: '#f3d078', accent: '#f43f5e', staff: '#fde68a' },
  artificer: { robeDark: '#292218', robeLight: '#4a3d28', trim: '#fbbf24', accent: '#d97706', staff: '#fde68a' },
  riftwalker: { robeDark: '#211133', robeLight: '#3c1e5c', trim: '#c084fc', accent: '#a855f7', staff: '#f3e8ff' },
  sky: { robeDark: '#132a3b', robeLight: '#224b69', trim: '#e0f2fe', accent: '#7dd3fc', staff: '#ffffff' },
  dulahan: { robeDark: '#1c1017', robeLight: '#451424', trim: '#94a3b8', accent: '#e11d48', staff: '#fda4af' },
  // 10 New Expansion Classes
  hydromancer: { robeDark: '#0b2533', robeLight: '#164e63', trim: '#67e8f9', accent: '#06b6d4', staff: '#cffafe' },
  frostweaver: { robeDark: '#112236', robeLight: '#1e3a5f', trim: '#e0f2fe', accent: '#67e8f9', staff: '#ffffff' },
  tempest_caller: { robeDark: '#142038', robeLight: '#233a66', trim: '#fde047', accent: '#38bdf8', staff: '#bae6fd' },
  inquisitor: { robeDark: '#2e1d0f', robeLight: '#593617', trim: '#fef08a', accent: '#f59e0b', staff: '#fffbeb' },
  plague_doctor: { robeDark: '#162411', robeLight: '#29421d', trim: '#bef264', accent: '#84cc16', staff: '#d9f99d' },
  blood_mage: { robeDark: '#2e0811', robeLight: '#5c1022', trim: '#fda4af', accent: '#e11d48', staff: '#ffe4e6' },
  spellblade: { robeDark: '#14223b', robeLight: '#264170', trim: '#cbd5e1', accent: '#60a5fa', staff: '#e2e8f0' },
  gravity_lord: { robeDark: '#1d1030', robeLight: '#3a1f61', trim: '#e879f9', accent: '#a855f7', staff: '#f5d0fe' },
  astral_herald: { robeDark: '#2b122b', robeLight: '#521f52', trim: '#fde68a', accent: '#f472b6', staff: '#fdf2f8' },
  void_emperor: { robeDark: '#120821', robeLight: '#29114a', trim: '#f3d078', accent: '#c084fc', staff: '#ffffff' },
  god_of_guardians: { robeDark: '#3d2d10', robeLight: '#73551c', trim: '#fff8eb', accent: '#f3d078', staff: '#ffffff' },
};

const VESSEL_CONFIGS: Record<SubjectId, VesselPaletteConfig> = {
  human: { headType: 'hood', eyeColor: '#f3d078' },
  demon: { headType: 'horns', eyeColor: '#e0534c' },
  spirit: { headType: 'crown', eyeColor: '#d9b8e6' },
  elf: { headType: 'elf', eyeColor: '#a3d9b5' },
  jack_o_lantern: { headType: 'pumpkin', eyeColor: '#f3d078' },
  scholar: { headType: 'hat', eyeColor: '#e8dcc8' },
  vampire: { headType: 'fangs', eyeColor: '#ff4d6d' },
  golem: { headType: 'golem', eyeColor: '#f59e0b' },
  seraph_vessel: { headType: 'halo', eyeColor: '#fff5e4' },
  void_wraith: { headType: 'void_mask', eyeColor: '#c084fc' },
  frost_revenant: { headType: 'frost_crown', eyeColor: '#7dd3fc' },
  clockwork_automaton: { headType: 'gear_helm', eyeColor: '#fde047' },
  // 10 New Expansion Races
  draconian: { headType: 'dragon_horns', eyeColor: '#fde047' },
  shadow_elf: { headType: 'shadow_elf', eyeColor: '#c084fc' },
  abyssal_oni: { headType: 'oni_mask', eyeColor: '#fef08a' },
  starborn: { headType: 'star_crown', eyeColor: '#ffffff' },
  plague_bearer: { headType: 'plague_beak', eyeColor: '#bef264' },
  iron_valkyrie: { headType: 'valkyrie_wing', eyeColor: '#38bdf8' },
  necrolord: { headType: 'necro_crown', eyeColor: '#6ee7b7' },
  storm_titan: { headType: 'titan_helm', eyeColor: '#38bdf8' },
  flesh_weaver: { headType: 'crimson_veil', eyeColor: '#fff1f2' },
  eclipse_fiend: { headType: 'eclipse_halo', eyeColor: '#ff5c6c' },
};

const HEAD_MATRICES: Record<VesselPaletteConfig['headType'], string[]> = {
  hood: [
    '....KKKK....',
    '...KDDDDK...',
    '..KDBBBBDK..',
    '..KDKEEKKK..',
  ],
  horns: [
    '..H......H..',
    '.HHKDDDDKHH.',
    '..KDBBBBDK..',
    '..KDKEEKKK..',
  ],
  crown: [
    '...G.GG.G...',
    '...KDDDDK...',
    '..KDBBBBDK..',
    '..KDKEEKKK..',
  ],
  elf: [
    '...VVVVVV...',
    '.KKKDDDDKKK.',
    '..KDBBBBDK..',
    '..KDKEEKKK..',
  ],
  pumpkin: [
    '.....VV.....',
    '...OOOOOO...',
    '..OOOOOOOO..',
    '..OOEOOEOO..',
  ],
  hat: [
    '....GGGG....',
    '..GGGGGGGG..',
    '.GGGGGGGGGG.',
    '..KDKEEKKK..',
  ],
  fangs: [
    '..K.KKKK.K..',
    '..KDDDDDDK..',
    '..KDKEEKKK..',
    '..KWHKKHWK..',
  ],
  golem: [
    '..KRRRRRRK..',
    '.KRRGGGGRRK.',
    '.KRKEEEEKRK.',
    '..KRRRRRRK..',
  ],
  halo: [
    '..WWWWWWWW..',
    '.W..DDDD..W.',
    '..KDBBBBDK..',
    '..KDKEEKKK..',
  ],
  void_mask: [
    '.P..KKKK..P.',
    '..KPPPPPPK..',
    '..KPKEEKPK..',
    '...KPPPPK...',
  ],
  frost_crown: [
    '..I.IIII.I..',
    '..IKIIIIKI..',
    '..KIDDDDIK..',
    '..KDKEEKKK..',
  ],
  gear_helm: [
    '.G..GGGG..G.',
    '.GKDDDDDDKG.',
    '..GKEEEEKG..',
    '..KGGGGGGK..',
  ],
  dragon_horns: [
    '.O........O.',
    'OOKOOOOOOKOO',
    '..KOBBBBOK..',
    '..KOKEEKKK..',
  ],
  shadow_elf: [
    '...PPPPPP...',
    'PKKKDDDDKKKP',
    '..KDBBBBDK..',
    '..KDKEEKKK..',
  ],
  oni_mask: [
    '.H..RRRR..H.',
    '.HKRRRRRRKH.',
    '..KRKEEKPK..',
    '..KHHKKHHK..',
  ],
  star_crown: [
    '..W.W..W.W..',
    '..KPPPPPPK..',
    '..KPKEEKPK..',
    '..KDBBBBDK..',
  ],
  plague_beak: [
    '....KKKK....',
    '...KVVVVKK..',
    '..KVKEEKHH..',
    '...KVKKHH...',
  ],
  valkyrie_wing: [
    '.W........W.',
    'WWKRRRRRRKWW',
    '..KRKEEEKR..',
    '..KRRRRRRK..',
  ],
  necro_crown: [
    '..V.V..V.V..',
    '..KVDDDDVK..',
    '..KDKEEKDK..',
    '..KHHKKHHK..',
  ],
  titan_helm: [
    '..I.GGGG.I..',
    '.IGRRRRRRGI.',
    '..KRKEEEKR..',
    '..KGGGGGGK..',
  ],
  crimson_veil: [
    '....OOOO....',
    '..KOOOOOOK..',
    '..KOKEEKOK..',
    '..KDDDDDDK..',
  ],
  eclipse_halo: [
    '..GGGGGGGG..',
    '.G.KKKKKK.G.',
    '..KKKEEKPK..',
    '...KGGGGK...',
  ],
};

// 4-frame walk & cast animation matrices (12x8 body)
const BODY_FRAMES: string[][] = [
  [
    '..KDBBBBDK..',
    '.TKDDDDDDKT.',
    'T.KDBBBBDK.T',
    '..KDDDDDDK..',
    '..KDBBBBDK..',
    '.KDDDDDDDDK.',
    '.KDBBKKBBDK.',
    '.KK..KK..KK.',
  ],
  [
    '..KDBBBBDK..',
    '.TKDDDDDDKT.',
    '..KDBBBBDK.S',
    '.TKDDDDDDKT.',
    '..KDBBBBDK..',
    '.KDDDDDDDDK.',
    'KK.DBBBBD.KK',
    '...KK..KK...',
  ],
  [
    '..KDBBBBDK..',
    '.TKDDDDDDKT.',
    'S.KDBBBBDK.T',
    '..KDDDDDDK..',
    '..KDBBBBDK..',
    '.KDDDDDDDDK.',
    '.KDBBKKBBDK.',
    '..KK....KK..',
  ],
  [
    '..KDBBBBDK..',
    '.TKDDDDDDKT.',
    '..KDBBBBDK..',
    '.TKDDDDDDKTS',
    '..KDBBBBDK..',
    '.KDDDDDDDDK.',
    'KK.DBBBBD.KK',
    '.KK......KK.',
  ],
];

/**
 * 16-Bit Dark Fantasy Pixel Art Player Sprite Manager
 * Uses SpriteBaker to pre-bake crisp outlined sprites for every Vessel + Class combination.
 */
export class PlayerSpriteManager {
  private static sharedFramesMap = new Map<string, HTMLCanvasElement[]>();
  private static sharedFlashMap = new Map<string, HTMLCanvasElement[]>();
  private readonly PIXEL_SCALE = 3;

  constructor() {
    // Only pre-bake the default starter character (< 1ms) so startup never blocks the main thread.
    // All other Vessel + Class + Berserk combinations are baked lazily on demand and cached globally.
    this.ensureSheet('human', 'wizard', false);
  }

  private getKey(subject: SubjectId, charClass: ClassId, berserk: boolean): string {
    return `${subject}_${charClass}_${berserk ? 'berserk' : 'normal'}`;
  }

  private ensureSheet(subject: SubjectId, charClass: ClassId, berserk: boolean): void {
    const key = this.getKey(subject, charClass, berserk);
    if (PlayerSpriteManager.sharedFramesMap.has(key)) return;

    const cls = CLASS_PALETTES[charClass] || CLASS_PALETTES.wizard;
    const vsl = VESSEL_CONFIGS[subject] || VESSEL_CONFIGS.human;

    const palette: Record<string, string> = {
      K: '#090705',
      D: berserk ? '#4a120f' : cls.robeDark,
      B: berserk ? '#8f2622' : cls.robeLight,
      T: berserk ? '#f3d078' : cls.trim,
      S: berserk ? '#fff5e4' : cls.staff,
      E: berserk ? '#fff5e4' : vsl.eyeColor,
      H: '#d6cbb8',
      G: '#c89d54',
      O: '#c95b1e',
      V: '#4a7a44',
      W: '#fff5e4',
      I: '#7dd3fc',
      R: '#78716c',
      P: '#7e22ce',
    };

    const head = HEAD_MATRICES[vsl.headType];
    const bakedFrames = BODY_FRAMES.map((body, idx) => {
      if (charClass === 'dulahan') {
        const flameShift = idx % 2 === 0;
        const headlessTop = flameShift
          ? [
              '............',
              '.....SS.....',
              '....SEES....',
              '...TKKKKT...',
            ]
          : [
              '.....S......',
              '....SEES....',
              '....SSSS....',
              '...TKKKKT...',
            ];
        const lanternArmRow4 = idx % 2 === 0 ? 'K.KDBBBBDK.S' : '..KDBBBBDKSS';
        const lanternArmRow5 = idx % 2 === 0 ? 'E.KDDDDDDK..' : '..KDDDDDDKKE';
        const lanternArmRow6 = idx % 2 === 0 ? 'K.KDBBBBDK..' : '..KDBBBBDKEK';
        const dulahanMatrix = [
          ...headlessTop,
          'TTKDBBBBDKTT',
          lanternArmRow4,
          lanternArmRow5,
          lanternArmRow6,
          '..KDBBBBDK..',
          '.KDDDDDDDDK.',
          body[6],
          body[7],
        ];
        return SpriteBaker.bake(dulahanMatrix, palette, this.PIXEL_SCALE, '#090705');
      }
      const frameMatrix = [...head, ...body].map((r) => r);
      // Celestial wing motifs for Angel, Sky, God of Guardians, or Seraphic Vessel
      if (
        charClass === 'angel' ||
        charClass === 'sky' ||
        charClass === 'god_of_guardians' ||
        charClass === 'astral_herald' ||
        subject === 'seraph_vessel' ||
        subject === 'iron_valkyrie'
      ) {
        const wingChar =
          charClass === 'god_of_guardians' || charClass === 'astral_herald'
            ? 'G'
            : subject === 'iron_valkyrie'
            ? 'R'
            : 'W';
        frameMatrix[4] = wingChar + frameMatrix[4].slice(1, 11) + wingChar;
        frameMatrix[5] = wingChar + frameMatrix[5].slice(1, 11) + wingChar;
        if (charClass === 'god_of_guardians') {
          frameMatrix[0] = '..G.GGGG.G..';
        }
      } else if (subject === 'scholar' && idx % 2 === 1) {
        frameMatrix[4] = frameMatrix[4].slice(0, 11) + 'G';
        frameMatrix[5] = frameMatrix[5].slice(0, 11) + 'S';
      } else if (subject === 'vampire' || subject === 'flesh_weaver') {
        frameMatrix[4] = 'O' + frameMatrix[4].slice(1, 11) + 'O';
      } else if (subject === 'clockwork_automaton' && idx % 2 === 0) {
        frameMatrix[6] = 'G' + frameMatrix[6].slice(1, 11) + 'G';
      } else if (
        (charClass === 'astronomer' ||
          charClass === 'bishop' ||
          charClass === 'void_emperor' ||
          charClass === 'inquisitor') &&
        idx % 2 === 0
      ) {
        frameMatrix[0] = 'G' + frameMatrix[0].slice(1);
      }
      return SpriteBaker.bake(frameMatrix, palette, this.PIXEL_SCALE, '#090705');
    });

    const bakedFlashes = bakedFrames.map((f) => SpriteBaker.bakeHitFlash(f, '#fff5e4'));
    PlayerSpriteManager.sharedFramesMap.set(key, bakedFrames);
    PlayerSpriteManager.sharedFlashMap.set(key, bakedFlashes);
  }

  public getFrameCanvas(
    subject: SubjectId,
    charClass: ClassId,
    berserk: boolean,
    frame: number,
    isHit: boolean = false
  ): HTMLCanvasElement | undefined {
    this.ensureSheet(subject, charClass, berserk);
    const key = this.getKey(subject, charClass, berserk);
    const list = isHit
      ? PlayerSpriteManager.sharedFlashMap.get(key) ||
        PlayerSpriteManager.sharedFlashMap.get(this.getKey('human', 'wizard', false))
      : PlayerSpriteManager.sharedFramesMap.get(key) ||
        PlayerSpriteManager.sharedFramesMap.get(this.getKey('human', 'wizard', false));
    if (!list || list.length === 0) return undefined;
    return list[Math.abs(frame) % list.length];
  }

  public drawPlayer(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    subject: SubjectId,
    charClass: ClassId,
    berserk: boolean,
    frame: number,
    flipX: boolean,
    isHit: boolean = false,
    drawShadow: boolean = true
  ): void {
    const spr = this.getFrameCanvas(subject, charClass, berserk, frame, isHit);
    if (!spr) return;

    const ix = Math.round(x);
    const iy = Math.round(y);

    if (drawShadow) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(ix - 15, iy + Math.round(spr.height * 0.36), 30, 8);
    }

    ctx.save();
    ctx.translate(ix, iy);
    if (flipX) {
      ctx.scale(-1, 1);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
    ctx.restore();
  }
}
