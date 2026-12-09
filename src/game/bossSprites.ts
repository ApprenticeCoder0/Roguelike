/**
 * 32-Bit Boss Pantheon Sprite Generators (Directly ported from mirror HTML reference)
 * Generates 5 crisp animated 48x48 pixel-art frames per Boss via SpriteBaker.
 */

import { SpriteBaker } from './spriteBaker';

export type MirrorBossKey =
  | 'wraith'
  | 'seraph'
  | 'pontiff'
  | 'behemoth'
  | 'arachne'
  | 'glacier'
  | 'tempest'
  | 'bloodlord'
  | 'warden'
  | 'chronos'
  | 'obsidian_monarch'
  | 'void_architect'
  | 'scarlet_seraph'
  | 'abyssal_leviathan'
  | 'entropy_weaver'
  | 'eclipse_sovereign';

export type DungeonSpriteKey =
  | 'ossuary_sentinel'
  | 'malakor_buried_king'
  | 'slag_automaton'
  | 'vulkar_forge_architect'
  | 'mycelial_stalker'
  | 'sporath_mycelia_mother';

function makeHelper(grid: string[][]) {
  const set = (x: number, y: number, ch: string) => {
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (ry >= 0 && ry < 48 && rx >= 0 && rx < 48) {
      grid[ry][rx] = ch;
    }
  };
  const rect = (x: number, y: number, w: number, h: number, ch: string) => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        set(x + dx, y + dy, ch);
      }
    }
  };
  return { set, rect };
}

function bake48Grid(
  grid: string[][],
  palette: Record<string, string>,
  pixelScale: number = 2.2
): HTMLCanvasElement {
  return SpriteBaker.bake(
    grid.map((row) => row.join('')),
    palette,
    pixelScale,
    '#080605'
  );
}

// W1: MALTHAEL (CEIFADOR)
function buildWraithFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#101214',
    D: '#1e2429',
    M: '#323d45',
    L: '#526370',
    G: '#47c98a',
    E: '#a8ffcf',
    T: '#1f6e49',
    B: '#8f7e6a',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const sway = [-1, 0, 1, 0, -1][f];
    const sa = [0, -1, -2, -1, 0][f];
    const by = 6 + (f % 2);
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    rect(20, by + 2, 8, 8, 'D');
    rect(21, by + 1, 6, 2, 'M');
    rect(22, by + 4, 4, 4, 'K');
    set(22, by + 6, 'E');
    set(25, by + 6, 'E');
    for (let r = 0; r < 26; r++) {
      const wave = Math.round(Math.sin(r * 0.3 + f) * 1.5);
      const hw = Math.min(13, 6 + Math.floor(r * 0.32));
      for (let x = 24 - hw + wave; x <= 24 + hw + wave; x++) {
        if (r > 19 && (x + f) % 3 === 0) continue;
        set(
          x,
          by + 10 + r,
          x < 24 - hw + 3 + wave ? 'K' : x > 24 + hw - 3 + wave ? 'M' : 'D'
        );
      }
    }
    for (let rib = 0; rib < 4; rib++) {
      rect(21, by + 13 + rib * 2, 6, 1, 'B');
      set(24, by + 13 + rib * 2, 'K');
    }
    const hx = 13 + sway;
    for (let sy = by + 4; sy < by + 42; sy++) {
      set(hx, sy, 'B');
      set(hx + 1, sy, 'L');
    }
    for (let bx = 0; bx < 22; bx++) {
      const cy = by + 3 + Math.floor(Math.pow(bx / 7, 2)) + sa;
      rect(hx - 2 + bx, cy, 2, 3, 'T');
      rect(hx - 2 + bx, cy, 2, 2, 'G');
      set(hx - 2 + bx, cy, 'E');
    }
    return bake48Grid(grid, pal, 2.2);
  });
}

// W2: CASSIEL (SERAFIM CAÍDO)
function buildSeraphFrames(): HTMLCanvasElement[] {
  const pal = {
    Y: '#fff3b0',
    G: '#d9a74a',
    W: '#f5efe6',
    S: '#b5a898',
    P: '#2a2238',
    V: '#46375e',
    L: '#6f5994',
    R: '#c4312b',
    M: '#751814',
    C: '#ff8c42',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const ws = [0, 2, 4, 2, -1][f];
    const by = 5 + [0, -1, -2, -1, 0][f];
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    for (let w = 0; w < 14; w++) {
      const wyT = by + 10 - Math.floor(w * 0.5) - Math.floor(ws * 0.5);
      const wyB = by + 18 + Math.floor(w * 0.4) + Math.floor(ws * 0.3);
      rect(18 - w, wyT, 2, 6, w % 2 === 0 ? 'V' : 'P');
      set(18 - w, wyT, 'L');
      rect(29 + w, wyT, 2, 6, w % 2 === 0 ? 'V' : 'P');
      set(29 + w, wyT, 'L');
      if (w < 11) {
        rect(19 - w, wyB, 2, 5, 'P');
        rect(28 + w, wyB, 2, 5, 'P');
      }
    }
    rect(19, by, 4, 2, 'G');
    rect(25, by, 4, 2, 'Y');
    rect(21, by + 4, 6, 7, 'W');
    rect(20, by + 7, 8, 2, 'R');
    set(22, by + 8, 'Y');
    set(25, by + 8, 'Y');
    rect(19, by + 12, 10, 11, 'W');
    rect(22, by + 13, 4, 8, 'G');
    rect(23, by + 15, 2, 3, 'R');
    for (let r = 0; r < 14; r++) {
      const hw = 5 + Math.floor(r * 0.35);
      rect(24 - hw, by + 23 + r, hw * 2, 1, r % 3 === 0 ? 'S' : 'W');
      set(24, by + 23 + r, 'M');
    }
    for (let sy = by + 2; sy < by + 40; sy++) {
      set(35, sy, 'G');
      if (sy < by + 10) {
        set(34, sy, 'C');
        set(36, sy, 'C');
        set(35, sy, 'Y');
      }
    }
    return bake48Grid(grid, pal, 2.2);
  });
}

// W3: AURELIUS (PONTÍFICE OSSUÁRIO)
function buildPontiffFrames(): HTMLCanvasElement[] {
  const pal = {
    Y: '#fff3b0',
    G: '#d9a74a',
    O: '#8c6222',
    R: '#d9382e',
    M: '#96221b',
    D: '#52110d',
    W: '#f2eadc',
    I: '#cfc3b0',
    S: '#9c8f7c',
    U: '#695e50',
    K: '#120e0c',
    E: '#4ec978',
    L: '#e0fbff',
    C: '#5ce1f2',
    B: '#228fa6',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const by = 4 + [0, -1, -2, -1, 0][f];
    const ff = [0, 1, -1, 1, 0][f];
    const mo = [0, -1, -2, -1, 1][f];
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    [
      [18, by],
      [21, by - 2],
      [24, by - 3],
      [27, by - 3],
      [30, by - 2],
      [33, by],
    ].forEach(([sx, sy]) => {
      set(sx, sy, 'Y');
      set(sx, sy + 1, 'G');
      set(sx, sy + 2, 'O');
    });
    rect(18, by + 3, 15, 2, 'G');
    rect(20, by + 2, 11, 1, 'Y');
    rect(17, by + 5, 2, 6, 'G');
    rect(32, by + 5, 2, 6, 'G');
    set(25, by + 3, 'R');
    set(26, by + 3, 'R');
    rect(20, by + 5, 11, 7, 'W');
    rect(21, by + 7, 3, 3, 'K');
    rect(27, by + 7, 3, 3, 'K');
    set(22, by + 8, 'C');
    set(28, by + 8, 'C');
    rect(22, by + 12, 7, 3, 'I');
    for (let tx = 22; tx <= 28; tx += 2) set(tx, by + 13, 'K');
    [
      [19, by + 14],
      [21, by + 16],
      [24, by + 17],
      [27, by + 17],
      [30, by + 16],
      [32, by + 14],
    ].forEach(([gx, gy]) => {
      rect(gx, gy, 2, 2, 'G');
      set(gx, gy, 'E');
    });
    for (let row = 0; row < 25; row++) {
      const halfW = Math.min(18, 8 + Math.floor(row * 0.55));
      const left = 25 - halfW;
      const right = 26 + halfW;
      for (let x = left; x <= right; x++) {
        set(
          x,
          by + 15 + row,
          x < left + 1 ? 'U' : x < left + 3 ? 'S' : x > right - 3 ? 'W' : 'I'
        );
      }
    }
    rect(17, by + 14, 17, 2, 'M');
    for (let r = 0; r < 18; r++) {
      const cx = 25 + Math.floor(Math.sin(r * 0.25) * 2);
      rect(cx - 2, by + 18 + r, 5, 1, 'M');
      set(cx - 3, by + 18 + r, 'G');
      set(cx + 3, by + 18 + r, 'G');
    }
    rect(8, by + 13, 6, 7, 'I');
    rect(8, by + 9, 4, 5, 'R');
    const fx = 9 + ff;
    const fy = by + 1;
    rect(fx - 1, fy + 2, 5, 4, 'B');
    rect(fx, fy, 3, 5, 'C');
    rect(fx + 1, fy + 1, 1, 3, 'L');
    rect(36, by + 14, 6, 8, 'W');
    rect(31, by + 22, 5, 4, 'R');
    for (let i = 0; i < 24; i++) {
      const mx = 16 + i;
      const my = by + 17 + Math.floor(i * 0.65) + (i > 15 ? mo : 0);
      set(mx, my, 'O');
      set(mx, my - 1, 'G');
    }
    const hX = 40;
    const hY = by + 33 + mo;
    rect(hX - 2, hY - 2, 5, 5, 'G');
    rect(hX - 1, hY - 1, 3, 3, 'Y');
    set(hX, hY - 4, 'Y');
    set(hX, hY + 4, 'O');
    set(hX - 4, hY, 'Y');
    set(hX + 4, hY, 'Y');
    return bake48Grid(grid, pal, 2.2);
  });
}

// W4: GORATH (BEHEMOTH DE MAGMA)
function buildBehemothFrames(): HTMLCanvasElement[] {
  const pal = {
    D: '#2b1210',
    M: '#541d18',
    R: '#8c2c23',
    H: '#e8dcc8',
    S: '#9e8f7a',
    O: '#b84214',
    F: '#f27d24',
    Y: '#ffe07d',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const by = 4 + [0, -1, 0, 1, 0][f];
    const as = [-1, 0, 1, 0, -1][f];
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { rect } = makeHelper(grid);
    for (let i = 0; i < 10; i++) {
      rect(13 - Math.floor(i * 0.6), by + 10 - i, 3, 2, 'H');
      rect(32 + Math.floor(i * 0.6), by + 10 - i, 3, 2, 'H');
    }
    rect(17, by + 6, 14, 9, 'M');
    rect(19, by + 9, 3, 2, 'Y');
    rect(26, by + 9, 3, 2, 'Y');
    rect(11, by + 15, 26, 17, 'D');
    rect(13, by + 15, 22, 15, 'M');
    rect(19, by + 20, 10, 7, 'O');
    rect(21, by + 21, 6, 5, 'F');
    rect(22, by + 22, 4, 3, 'Y');
    rect(5, by + 17 + as, 6, 16, 'M');
    rect(5, by + 33 + as, 6, 3, 'H');
    rect(37, by + 17 - as, 6, 16, 'M');
    rect(37, by + 33 - as, 6, 3, 'H');
    rect(14, by + 32 + (f === 1 ? -2 : 0), 7, 10, 'D');
    rect(27, by + 32 + (f === 3 ? -2 : 0), 7, 10, 'D');
    return bake48Grid(grid, pal, 2.2);
  });
}

// W5: NYXARA (RAINHA ARACNÍDEA ABISSAL)
function buildArachneFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#0e0a12',
    D: '#1f1429',
    P: '#3c2154',
    V: '#64378c',
    G: '#6ce856',
    E: '#c4ff9e',
    W: '#e8e0f0',
    R: '#c4312b',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const by = 7 + (f % 2);
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    for (let leg = 0; leg < 3; leg++) {
      const ly = by + 12 + leg * 5;
      const lift = (leg + f) % 2 === 0 ? -2 : 1;
      for (let s = 0; s < 11; s++) {
        const arc = s < 5 ? -s : s - 8;
        set(16 - s, ly + arc + lift, 'P');
        set(16 - s, ly + arc + lift + 1, 'K');
        set(31 + s, ly + arc - lift, 'P');
        set(31 + s, ly + arc - lift + 1, 'K');
      }
    }
    rect(20, by + 3, 8, 8, 'W');
    rect(19, by + 1, 10, 3, 'D');
    set(21, by + 6, 'G');
    set(26, by + 6, 'G');
    set(22, by + 4, 'R');
    set(25, by + 4, 'R');
    set(20, by + 4, 'G');
    set(27, by + 4, 'G');
    rect(18, by + 11, 12, 10, 'D');
    rect(20, by + 12, 8, 8, 'P');
    rect(16, by + 21, 16, 14, 'D');
    rect(18, by + 22, 12, 12, 'P');
    rect(22, by + 24, 4, 2, 'G');
    rect(23, by + 26, 2, 2, 'E');
    rect(22, by + 28, 4, 2, 'G');
    return bake48Grid(grid, pal, 2.2);
  });
}

// W6: BOREAS (MONARCA GLACIAL)
function buildGlacierFrames(): HTMLCanvasElement[] {
  const pal = {
    D: '#12263a',
    B: '#1f4e78',
    C: '#4ea8de',
    I: '#90e0ef',
    W: '#caf0f8',
    Y: '#ffffff',
    G: '#c89d54',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const floatY = [0, -1, -2, -1, 0][f];
    const shard = [0, 1, 0, -1, 0][f];
    const by = 4 + floatY;
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    [
      [19, by + 2],
      [22, by],
      [24, by - 1],
      [26, by],
      [29, by + 2],
    ].forEach(([cx, cy]) => {
      rect(cx, cy, 2, 4, 'I');
      set(cx, cy, 'Y');
    });
    rect(20, by + 5, 8, 7, 'B');
    rect(21, by + 6, 6, 5, 'D');
    rect(21, by + 8, 2, 2, 'Y');
    rect(25, by + 8, 2, 2, 'Y');
    rect(13, by + 12, 6, 6, 'C');
    rect(14, by + 11, 4, 2, 'W');
    rect(29, by + 12, 6, 6, 'C');
    rect(30, by + 11, 4, 2, 'W');
    for (let r = 0; r < 23; r++) {
      const hw = Math.min(15, 7 + Math.floor(r * 0.4));
      rect(24 - hw, by + 13 + r, hw * 2, 1, r % 4 === 0 ? 'C' : 'B');
      set(24 - hw, by + 13 + r, 'I');
      set(24 + hw - 1, by + 13 + r, 'W');
    }
    rect(10, by + 22 + shard, 3, 6, 'I');
    set(11, by + 21 + shard, 'Y');
    rect(35, by + 20 - shard, 3, 6, 'I');
    set(36, by + 19 - shard, 'Y');
    return bake48Grid(grid, pal, 2.2);
  });
}

// W7: VOLTARIS (ARCONTE DA TEMPESTADE)
function buildTempestFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#14131c',
    D: '#232742',
    B: '#34497a',
    Y: '#ffe64d',
    W: '#fffbe0',
    C: '#4dd2ff',
    G: '#d9a74a',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const spark = f % 2;
    const by = 5 + [0, -1, 0, 1, 0][f];
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    for (let i = 0; i < 6; i++) {
      set(18 - Math.floor(i / 2), by + 6 - i, 'Y');
      set(29 + Math.floor(i / 2), by + 6 - i, 'Y');
    }
    rect(20, by + 5, 8, 7, 'D');
    rect(21, by + 7, 6, 3, 'K');
    rect(21, by + 8, 2, 1, 'W');
    rect(25, by + 8, 2, 1, 'W');
    rect(16, by + 13, 16, 14, 'B');
    rect(18, by + 14, 12, 12, 'D');
    rect(22, by + 17, 4, 5, 'Y');
    rect(23, by + 18, 2, 3, 'W');
    rect(17, by + 27, 14, 6, 'D');
    rect(18, by + 33, 5, 8, 'B');
    rect(25, by + 33, 5, 8, 'B');
    rect(11, by + 15, 4, 10, 'B');
    rect(33, by + 15, 4, 10, 'B');
    if (spark === 0) {
      set(10, by + 13, 'Y');
      set(9, by + 18, 'C');
      set(37, by + 14, 'Y');
      set(38, by + 20, 'C');
    } else {
      set(11, by + 11, 'W');
      set(10, by + 22, 'Y');
      set(36, by + 12, 'W');
      set(37, by + 23, 'Y');
    }
    return bake48Grid(grid, pal, 2.2);
  });
}

// W8: MALAKOR (LORDE CARMESIM DO SANGUE)
function buildBloodlordFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#120709',
    D: '#2e0b10',
    R: '#6e141e',
    B: '#b82535',
    L: '#ff5c6c',
    W: '#f2e6e8',
    G: '#d9a74a',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const cape = [0, 1, 2, 1, 0][f];
    const by = 5 + [0, -1, -2, -1, 0][f];
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    for (let r = 0; r < 28; r++) {
      const hw = Math.min(18, 9 + Math.floor(r * 0.45) + (r > 18 ? cape : 0));
      rect(24 - hw, by + 8 + r, hw * 2, 1, r % 5 === 0 ? 'R' : 'D');
      set(24 - hw, by + 8 + r, 'B');
      set(24 + hw - 1, by + 8 + r, 'B');
    }
    rect(21, by + 4, 6, 7, 'W');
    rect(20, by + 3, 8, 2, 'R');
    set(22, by + 7, 'L');
    set(25, by + 7, 'L');
    rect(19, by + 12, 10, 14, 'R');
    rect(21, by + 13, 6, 10, 'B');
    rect(23, by + 15, 2, 4, 'G');
    rect(12, by + 14 + (f % 2), 4, 4, 'B');
    rect(13, by + 15 + (f % 2), 2, 2, 'L');
    return bake48Grid(grid, pal, 2.2);
  });
}

// W9: KRONOS (GUARDIÃO DO RELÓGIO MECÂNICO)
function buildWardenFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#14110d',
    B: '#4a3520',
    O: '#8c6222',
    G: '#d9a74a',
    Y: '#fff3b0',
    S: '#7a828a',
    C: '#58c4d6',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const gearTick = f % 2;
    const by = 5;
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    for (let a = 0; a < 16; a++) {
      const ang = ((Math.PI * 2) / 16) * a + gearTick * 0.2;
      const gx = 24 + Math.cos(ang) * 13;
      const gy = by + 12 + Math.sin(ang) * 13;
      rect(gx - 1, gy - 1, 2, 2, a % 2 === 0 ? 'G' : 'O');
    }
    rect(20, by + 5, 8, 8, 'G');
    rect(21, by + 6, 6, 6, 'O');
    rect(22, by + 8, 4, 2, 'C');
    set(23, by + 8, 'Y');
    rect(15, by + 14, 18, 16, 'B');
    rect(17, by + 15, 14, 14, 'O');
    rect(21, by + 18, 6, 6, 'Y');
    rect(23, by + 19, 1, 3, 'K');
    rect(24, by + 21, 2, 1, 'K');
    rect(9, by + 15 + gearTick, 5, 14, 'S');
    rect(34, by + 15 - gearTick, 5, 14, 'S');
    rect(17, by + 30, 5, 10, 'B');
    rect(26, by + 30, 5, 10, 'B');
    return bake48Grid(grid, pal, 2.2);
  });
}

// W10: ASTRALIS (ORÁCULO CÓSMICO)
function buildChronosFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#0d0b1a',
    D: '#1c1836',
    M: '#312a5c',
    L: '#534896',
    G: '#d9a74a',
    Y: '#fff3b0',
    C: '#4dd2ff',
    W: '#ffffff',
    P: '#d957c8',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const by = 5 + [0, -1, -2, -1, 0][f];
    const orbRot = ((Math.PI * 2) / 5) * f;
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    for (let a = 0; a < 36; a++) {
      const rad = ((Math.PI * 2) / 36) * a;
      set(
        24 + Math.cos(rad) * 15,
        by + 16 + Math.sin(rad) * 15,
        a % 3 === 0 ? 'Y' : 'G'
      );
    }
    rect(19, by + 4, 10, 7, 'G');
    rect(20, by + 5, 8, 5, 'W');
    rect(22, by + 6, 4, 4, 'C');
    rect(23, by + 7, 2, 2, 'K');
    for (let r = 0; r < 24; r++) {
      const hw = Math.min(13, 6 + Math.floor(r * 0.3));
      for (let x = 24 - hw; x <= 24 + hw; x++) {
        set(
          x,
          by + 13 + r,
          (x * 3 + r * 5) % 17 === 0
            ? 'Y'
            : x < 24 - hw + 2
            ? 'D'
            : x > 24 + hw - 2
            ? 'L'
            : 'M'
        );
      }
    }
    rect(23, by + 14, 2, 20, 'G');
    for (let o = 0; o < 4; o++) {
      const ang = orbRot + (Math.PI / 2) * o;
      const ox = 24 + Math.cos(ang) * 19;
      const oy = by + 20 + Math.sin(ang) * 8;
      rect(ox - 1, oy - 1, 3, 3, o % 2 === 0 ? 'C' : 'P');
      set(ox, oy, 'W');
    }
    return bake48Grid(grid, pal, 2.2);
  });
}

export function buildMirrorBossFrames(
  key: MirrorBossKey,
  crimsonMode: boolean = false
): HTMLCanvasElement[] {
  switch (key) {
    case 'wraith':
      return buildWraithFrames();
    case 'seraph':
      return buildSeraphFrames();
    case 'pontiff':
      return buildPontiffFrames();
    case 'behemoth':
      return buildBehemothFrames();
    case 'arachne':
      return buildArachneFrames();
    case 'glacier':
      return buildGlacierFrames();
    case 'tempest':
      return buildTempestFrames();
    case 'bloodlord':
      return buildBloodlordFrames();
    case 'warden':
      return buildWardenFrames();
    case 'chronos':
      return buildChronosFrames();
    case 'obsidian_monarch':
      return buildObsidianMonarchFrames();
    case 'void_architect':
      return buildVoidArchitectFrames();
    case 'scarlet_seraph':
      return buildScarletSeraphFrames();
    case 'abyssal_leviathan':
      return buildAbyssalLeviathanFrames();
    case 'entropy_weaver':
      return buildEntropyWeaverFrames();
    case 'eclipse_sovereign':
      return buildEclipseSovereignFrames(crimsonMode);
  }
}

// UH1: KALDRIS (MONARCA DE OBSIDIANA)
function buildObsidianMonarchFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#09070a',
    D: '#1b1424',
    M: '#332445',
    L: '#5c4178',
    G: '#d9a74a',
    Y: '#fff3b0',
    R: '#e63946',
    F: '#ff7b54',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const by = 4 + [0, -1, 0, 1, 0][f];
    const spearOff = [-1, 0, 1, 0, -1][f];
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // Obsidian Horned Crown
    for (let i = 0; i < 6; i++) {
      set(16 - Math.floor(i * 0.5), by + 7 - i, 'G');
      set(31 + Math.floor(i * 0.5), by + 7 - i, 'G');
    }
    rect(19, by + 3, 10, 3, 'G');
    rect(21, by + 2, 6, 1, 'Y');
    rect(19, by + 6, 10, 7, 'D');
    rect(21, by + 8, 6, 3, 'K');
    set(22, by + 9, 'R');
    set(25, by + 9, 'R');
    // Armored Mantle & Core
    rect(12, by + 13, 24, 17, 'D');
    rect(14, by + 14, 20, 14, 'M');
    rect(19, by + 17, 10, 8, 'K');
    rect(21, by + 18, 6, 6, 'R');
    rect(23, by + 20, 2, 2, 'Y');
    // Pauldrons
    rect(8, by + 13, 5, 8, 'L');
    rect(35, by + 13, 5, 8, 'L');
    rect(8, by + 13, 5, 2, 'G');
    rect(35, by + 13, 5, 2, 'G');
    // Obsidian Spear
    const sx = 41 + spearOff;
    for (let sy = by + 2; sy < by + 42; sy++) {
      set(sx, sy, sy < by + 11 ? 'F' : 'G');
      set(sx - 1, sy, sy < by + 11 ? 'R' : 'M');
    }
    set(sx, by + 1, 'Y');
    // Greaves
    rect(15, by + 30, 6, 11, 'D');
    rect(27, by + 30, 6, 11, 'D');
    return bake48Grid(grid, pal, 2.3);
  });
}

// UH2: VEXOR (ARQUITETO DO VAZIO)
function buildVoidArchitectFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#090612',
    D: '#1c1038',
    M: '#3b1c73',
    L: '#7b3fe4',
    C: '#38bdf8',
    P: '#e879f9',
    W: '#fdf4ff',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const floatY = [0, -1, -2, -1, 0][f];
    const by = 5 + floatY;
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // Geometric floating octahedrons
    for (let q = 0; q < 4; q++) {
      const ang = ((Math.PI * 2) / 4) * q + f * 0.35;
      const qx = 24 + Math.cos(ang) * 18;
      const qy = by + 16 + Math.sin(ang) * 14;
      rect(qx - 1, qy - 1, 3, 3, q % 2 === 0 ? 'C' : 'P');
      set(qx, qy, 'W');
    }
    // Halo Prism
    rect(19, by, 10, 2, 'C');
    rect(22, by + 2, 4, 2, 'P');
    // Head Cube
    rect(20, by + 5, 8, 8, 'M');
    rect(22, by + 7, 4, 4, 'K');
    rect(23, by + 8, 2, 2, 'W');
    // Flowing Architect Robes
    for (let r = 0; r < 25; r++) {
      const hw = Math.min(14, 6 + Math.floor(r * 0.36));
      rect(24 - hw, by + 13 + r, hw * 2, 1, r % 4 === 0 ? 'L' : 'D');
      set(24 - hw, by + 13 + r, 'C');
      set(24 + hw - 1, by + 13 + r, 'P');
    }
    rect(22, by + 16, 4, 16, 'M');
    rect(23, by + 18, 2, 10, 'C');
    return bake48Grid(grid, pal, 2.3);
  });
}

// UH3: LILITH (SERAFIM ESCARLATE)
function buildScarletSeraphFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#120508',
    D: '#380912',
    R: '#8a1426',
    B: '#e11d48',
    L: '#fda4af',
    W: '#fff1f2',
    G: '#f59e0b',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const flap = [0, 2, 4, 2, -1][f];
    const by = 5 + [0, -1, -2, -1, 0][f];
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // Triple Crimson Wings
    for (let w = 0; w < 15; w++) {
      const y1 = by + 9 - Math.floor(w * 0.45) - Math.floor(flap * 0.4);
      const y2 = by + 17 + Math.floor(w * 0.35) + Math.floor(flap * 0.3);
      rect(18 - w, y1, 2, 6, w % 2 === 0 ? 'B' : 'R');
      set(18 - w, y1, 'L');
      rect(29 + w, y1, 2, 6, w % 2 === 0 ? 'B' : 'R');
      set(29 + w, y1, 'L');
      if (w < 12) {
        rect(19 - w, y2, 2, 5, 'D');
        rect(28 + w, y2, 2, 5, 'D');
      }
    }
    // Crown & Visor
    rect(19, by, 10, 2, 'G');
    rect(21, by + 3, 6, 7, 'W');
    rect(20, by + 6, 8, 2, 'B');
    set(22, by + 7, 'W');
    set(25, by + 7, 'W');
    // Armor & Dress
    rect(19, by + 11, 10, 11, 'R');
    rect(22, by + 13, 4, 6, 'G');
    rect(23, by + 15, 2, 2, 'B');
    for (let r = 0; r < 14; r++) {
      const hw = 5 + Math.floor(r * 0.4);
      rect(24 - hw, by + 22 + r, hw * 2, 1, r % 2 === 0 ? 'D' : 'R');
      set(24, by + 22 + r, 'B');
    }
    // Dual Scarlet Rapier Glow
    for (let sy = by + 4; sy < by + 38; sy++) {
      set(10, sy, sy < by + 12 ? 'W' : 'B');
      set(37, sy, sy < by + 12 ? 'W' : 'B');
    }
    return bake48Grid(grid, pal, 2.3);
  });
}

// UH4: LEVIATHAN (LEVIATÃ ABISSAL)
function buildAbyssalLeviathanFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#040e1a',
    D: '#0b2545',
    M: '#134074',
    C: '#06b6d4',
    I: '#67e8f9',
    W: '#ecfeff',
    Y: '#fde047',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const wave = [0, 1, 0, -1, 0][f];
    const by = 5 + [0, -1, 0, 1, 0][f];
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // Leviathan Fins & Crest
    for (let i = 0; i < 8; i++) {
      rect(14 - Math.floor(i * 0.5), by + 10 - i + wave, 3, 3, 'C');
      rect(31 + Math.floor(i * 0.5), by + 10 - i - wave, 3, 3, 'C');
    }
    rect(20, by + 3, 8, 9, 'M');
    rect(22, by + 5, 4, 4, 'D');
    set(21, by + 7, 'Y');
    set(26, by + 7, 'Y');
    // Massive Hydro Carapace
    rect(13, by + 12, 22, 16, 'D');
    rect(15, by + 13, 18, 13, 'M');
    rect(20, by + 16, 8, 7, 'C');
    rect(22, by + 18, 4, 3, 'W');
    // Serpentine Tail
    for (let r = 0; r < 14; r++) {
      const sway = Math.round(Math.sin(r * 0.4 + f * 0.9) * 3);
      const hw = Math.max(2, 9 - Math.floor(r * 0.55));
      rect(24 - hw + sway, by + 28 + r, hw * 2, 1, r % 3 === 0 ? 'I' : 'M');
    }
    return bake48Grid(grid, pal, 2.3);
  });
}

// UH5: NYXTHOS (TECELÃO DA ENTROPIA)
function buildEntropyWeaverFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#0a070f',
    D: '#241438',
    P: '#581c87',
    V: '#a855f7',
    M: '#f43f5e',
    G: '#d9a74a',
    W: '#fdf2f8',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const by = 6 + (f % 2);
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // 6 Entropy Arms / Threads
    for (let arm = 0; arm < 3; arm++) {
      const ay = by + 10 + arm * 6;
      const shift = (arm + f) % 2 === 0 ? -2 : 2;
      for (let s = 0; s < 12; s++) {
        const arc = s < 6 ? -s : s - 10;
        set(16 - s, ay + arc + shift, 'V');
        set(16 - s, ay + arc + shift + 1, 'D');
        set(31 + s, ay + arc - shift, 'V');
        set(31 + s, ay + arc - shift + 1, 'D');
      }
      set(5, ay + shift, 'M');
      set(42, ay - shift, 'M');
    }
    // Chrono-Mask & Halo
    rect(19, by + 1, 10, 2, 'G');
    rect(20, by + 4, 8, 8, 'D');
    rect(21, by + 6, 6, 4, 'K');
    set(22, by + 7, 'M');
    set(25, by + 7, 'M');
    set(24, by + 5, 'W');
    // Torso Hourglass Core
    rect(17, by + 13, 14, 16, 'P');
    rect(20, by + 15, 8, 12, 'D');
    rect(22, by + 17, 4, 8, 'G');
    rect(23, by + 19, 2, 4, 'W');
    // Lower Drape
    for (let r = 0; r < 11; r++) {
      const hw = 7 - Math.floor(r * 0.4);
      rect(24 - hw, by + 29 + r, hw * 2, 1, r % 2 === 0 ? 'D' : 'P');
    }
    return bake48Grid(grid, pal, 2.3);
  });
}

// UH6: SOLARIUS (ARQUIMAGO DO 9º CÍRCULO — APEX SUPREMO)
function buildEclipseSovereignFrames(crimsonMode: boolean = false): HTMLCanvasElement[] {
  const pal = {
    K: '#210924',
    C: '#59163d',
    M: crimsonMode ? '#b80f2e' : '#9e0e47',
    B: crimsonMode ? '#ff1e4d' : '#d9165f',
    N: crimsonMode ? '#ff7b54' : '#ff387d',
    W: '#ffe8f3',
    P: '#6e3482',
    L: '#9c59b6',
    D: '#3d1547',
    H: '#e8cde8',
    G: crimsonMode ? '#ff387d' : '#ffe46b',
    Y: '#fff9d6',
    O: crimsonMode ? '#8f2622' : '#ff9e2c',
    R: '#4a3d42',
  };
  return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((f) => {
    const by = 4 + [0, -1, -1, -2, -2, -1, 0, 1, 1, 0][f];
    const sleeveLift = [0, -1, -2, -2, -3, -2, -1, 0, 1, 0][f];
    const robeSway = [-1, -1, 0, 1, 1, 1, 0, -1, -1, 0][f];
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);

    // Golden Crescent Behind Body (#ffe46b, #fff9d6, #ff9e2c)
    for (let y = -16; y <= 16; y++) {
      for (let x = -17; x <= 17; x++) {
        const dOut = Math.hypot(x, y);
        const dIn = Math.hypot(x, y + 3);
        if (dOut <= 16.5 && dIn >= 13.0 && y > -12) {
          set(24 + x, by + 17 + y, dOut > 15.2 ? 'O' : dIn < 14.0 ? 'Y' : 'G');
        }
      }
    }

    // 6 Orbiting Stone Fragments (#4a3d42)
    for (let d = 0; d < 6; d++) {
      const ang = ((Math.PI * 2) / 6) * d + f * 0.21;
      const dx = Math.round(24 + Math.cos(ang) * 19);
      const dy = Math.round(by + 19 + Math.sin(ang) * 9);
      set(dx, dy, 'R');
      if (d % 2 === 0) set(dx + 1, dy, 'K');
    }

    // 3-Point Dark Magenta Crown, Front Gem & Glowing Vertical Visor
    rect(23, by + 1, 2, 4, 'C');
    rect(20, by + 3, 2, 3, 'C');
    rect(26, by + 3, 2, 3, 'C');
    rect(21, by + 5, 6, 5, 'C');
    rect(22, by + 6, 4, 4, 'M');
    rect(23, by + 6, 2, 2, 'W');
    rect(23, by + 8, 2, 5, 'N');
    set(24, by + 9, 'W');

    // 3-Lobe Crimson-Magenta Mantle / Pauldrons
    rect(16, by + 9, 16, 4, 'M');
    rect(14, by + 11, 20, 5, 'B');
    rect(15, by + 10, 5, 4, 'B');
    rect(28, by + 10, 5, 4, 'B');
    rect(18, by + 11, 12, 4, 'N');
    set(16, by + 12, 'W');
    set(31, by + 12, 'W');
    rect(15, by + 15, 18, 2, 'K');

    // Wide Purple Sleeves with Dark Cuffs & Pale Hands
    for (let s = 0; s < 6; s++) {
      const lx = 15 - s;
      const rx = 32 + s;
      const sy = by + 16 + Math.floor(s * 0.7) + sleeveLift;
      rect(lx, sy, 2, 4, s > 3 ? 'D' : 'L');
      rect(rx, sy, 2, 4, s > 3 ? 'D' : 'L');
      set(lx, sy + 2, 'P');
      set(rx + 1, sy + 2, 'P');
    }
    rect(8, by + 20 + sleeveLift, 2, 2, 'H');
    set(7, by + 21 + sleeveLift, 'H');
    rect(38, by + 20 + sleeveLift, 2, 2, 'H');
    set(40, by + 21 + sleeveLift, 'H');

    // 4-Fold Floating Tunic Undulating Across 10 Frames
    for (let r = 0; r < 21; r++) {
      const sway = r > 12 ? robeSway : 0;
      const hw = Math.min(11, 4 + Math.floor(r * 0.36));
      for (let x = 24 - hw + sway; x <= 24 + hw + sway; x++) {
        if (r > 17 && (x + f) % 4 === 0) continue;
        const isFold = Math.abs(x - (24 + sway)) <= 1 || Math.abs(x - (24 + sway)) === hw - 2;
        set(x, by + 17 + r, Math.abs(x - (24 + sway)) >= hw - 1 ? 'D' : isFold ? 'L' : 'P');
      }
    }

    return SpriteBaker.bake(
      grid.map((row) => row.join('')),
      pal,
      2.35,
      '#080605'
    );
  });
}

// ============================================================
// EXCLUSIVE DUNGEON SPRITES (6x 48x48 5-frame pixel-art sets)
// ============================================================

// D1: SENTINELA OSSUÁRIO (Catacumbas do Rei Sepulto)
function buildOssuarySentinelFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#0a080d',
    D: '#241f2e',
    M: '#423954',
    B: '#cfc6b8',
    W: '#efe8da',
    P: '#8b5cf6',
    L: '#ddd6fe',
    C: '#38bdf8',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const step = [0, -1, 0, 1, 0][f];
    const shieldBob = [0, 1, 0, -1, 0][f];
    const by = 6 + Math.abs(step % 2);
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // Bone Crest Helm
    rect(20, by + 3, 8, 8, 'W');
    rect(21, by + 1, 6, 3, 'M');
    rect(21, by + 6, 6, 3, 'K');
    set(22, by + 7, 'P');
    set(25, by + 7, 'P');
    // Armored Ribbed Torso & Core
    rect(15, by + 11, 18, 16, 'D');
    rect(17, by + 12, 14, 13, 'M');
    for (let rib = 0; rib < 3; rib++) {
      rect(19, by + 13 + rib * 3, 10, 1, 'B');
    }
    rect(22, by + 16, 4, 4, 'P');
    rect(23, by + 17, 2, 2, 'L');
    // Tower Crypt Shield (Left)
    rect(8, by + 10 + shieldBob, 7, 21, 'D');
    rect(9, by + 11 + shieldBob, 5, 19, 'M');
    rect(11, by + 13 + shieldBob, 1, 14, 'B');
    rect(10, by + 18 + shieldBob, 3, 3, 'P');
    // Halberd Bone Blade (Right)
    for (let sy = by + 4; sy < by + 39; sy++) {
      set(36, sy, sy < by + 12 ? 'W' : 'B');
      if (sy < by + 12) set(37, sy, 'C');
    }
    // Greaves
    rect(17, by + 27 + (f === 1 ? -1 : 0), 5, 11, 'D');
    rect(26, by + 27 + (f === 3 ? -1 : 0), 5, 11, 'D');
    return bake48Grid(grid, pal, 2.0);
  });
}

// D2: MALAKOR, O REI SEPULTO (Boss Catacumbas)
function buildMalakorBuriedKingFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#08060b',
    D: '#1c1429',
    M: '#3b245e',
    L: '#7c3aed',
    G: '#d9a74a',
    Y: '#fef08a',
    W: '#f4ede1',
    B: '#bfb3a2',
    C: '#c084fc',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const floatY = [0, -1, -2, -1, 0][f];
    const orbShift = [0, 1, 0, -1, 0][f];
    const by = 4 + floatY;
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // Tall Jagged Burial Crown
    [18, 21, 24, 27, 30].forEach((cx, idx) => {
      const h = idx === 2 ? 5 : idx % 2 === 1 ? 4 : 3;
      rect(cx, by + 5 - h, 2, h, idx === 2 ? 'Y' : 'G');
    });
    rect(18, by + 5, 14, 2, 'G');
    // Skeletal Monarch Skull
    rect(20, by + 7, 10, 8, 'W');
    rect(21, by + 9, 3, 3, 'K');
    rect(26, by + 9, 3, 3, 'K');
    set(22, by + 10, 'C');
    set(27, by + 10, 'C');
    rect(22, by + 14, 6, 2, 'B');
    // Royal Sarcophagus Robes & Pauldrons
    rect(13, by + 15, 6, 6, 'G');
    rect(31, by + 15, 6, 6, 'G');
    for (let r = 0; r < 24; r++) {
      const hw = Math.min(16, 8 + Math.floor(r * 0.35));
      rect(25 - hw, by + 16 + r, hw * 2, 1, r % 4 === 0 ? 'M' : 'D');
      set(25 - hw, by + 16 + r, 'L');
      set(25 + hw - 1, by + 16 + r, 'G');
    }
    rect(23, by + 17, 4, 16, 'G');
    rect(24, by + 19, 2, 10, 'C');
    // Floating Necrotic Soul Scepter (Left)
    for (let sy = by + 10; sy < by + 40; sy++) {
      set(9, sy, 'B');
    }
    rect(7, by + 6 + orbShift, 5, 5, 'L');
    rect(8, by + 7 + orbShift, 3, 3, 'C');
    set(9, by + 8 + orbShift, 'Y');
    return bake48Grid(grid, pal, 2.3);
  });
}

// D3: AUTÔMATO DE ESCÓRIA (Forja Abissal)
function buildSlagAutomatonFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#0d0908',
    D: '#292220',
    M: '#4f4440',
    L: '#7d6e68',
    O: '#c2410c',
    F: '#f97316',
    Y: '#fde047',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const step = [0, -1, 0, 1, 0][f];
    const by = 6 + (f % 2);
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // Iron Furnace Dome Head
    rect(19, by + 3, 10, 7, 'M');
    rect(20, by + 2, 8, 2, 'L');
    rect(21, by + 6, 6, 2, 'F');
    set(23, by + 6, 'Y');
    set(24, by + 6, 'Y');
    // Heavy Boiler Chassis
    rect(13, by + 10, 22, 18, 'D');
    rect(15, by + 11, 18, 15, 'M');
    // Glowing Furnace Grate
    rect(19, by + 14, 10, 8, 'K');
    rect(20, by + 15, 8, 6, 'O');
    rect(22, by + 16, 4, 4, 'F');
    rect(23, by + 17, 2, 2, 'Y');
    // Piston Hammer Arms
    rect(6, by + 12 + step, 6, 15, 'L');
    rect(6, by + 23 + step, 7, 5, 'O');
    rect(36, by + 12 - step, 6, 15, 'L');
    rect(35, by + 23 - step, 7, 5, 'O');
    // Stomping Legs
    rect(15, by + 28 + (f === 1 ? -2 : 0), 6, 10, 'D');
    rect(27, by + 28 + (f === 3 ? -2 : 0), 6, 10, 'D');
    return bake48Grid(grid, pal, 2.0);
  });
}

// D4: VULKAR, ARQUITETO DA FORJA (Boss Forja Abissal)
function buildVulkarForgeArchitectFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#0a0706',
    D: '#241410',
    M: '#4d281c',
    B: '#85583a',
    G: '#d9a74a',
    O: '#ea580c',
    F: '#fb923c',
    Y: '#fef08a',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const hammerSwing = [-1, 0, 1, 0, -1][f];
    const by = 4 + [0, -1, 0, 1, 0][f];
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // Anvil Horns & Brass Visor
    for (let i = 0; i < 6; i++) {
      rect(14 - Math.floor(i * 0.4), by + 7 - i, 3, 2, 'G');
      rect(31 + Math.floor(i * 0.4), by + 7 - i, 3, 2, 'G');
    }
    rect(18, by + 4, 12, 9, 'M');
    rect(20, by + 7, 8, 3, 'K');
    rect(21, by + 8, 2, 1, 'Y');
    rect(25, by + 8, 2, 1, 'Y');
    // Titan Molten Core Mantle
    rect(10, by + 13, 28, 18, 'D');
    rect(12, by + 14, 24, 16, 'M');
    rect(19, by + 17, 10, 9, 'O');
    rect(21, by + 18, 6, 7, 'F');
    rect(22, by + 20, 4, 3, 'Y');
    // Foundry Pauldrons with Chimney Vents
    rect(6, by + 12, 6, 8, 'G');
    rect(36, by + 12, 6, 8, 'G');
    set(8, by + 10 - (f % 2), 'F');
    set(39, by + 10 - ((f + 1) % 2), 'F');
    // Great Forge Hammer (Right)
    for (let sy = by + 8 + hammerSwing; sy < by + 39; sy++) {
      set(41, sy, 'B');
    }
    rect(37, by + 6 + hammerSwing, 9, 6, 'G');
    rect(38, by + 7 + hammerSwing, 7, 4, 'O');
    // Heavy Sabatons
    rect(14, by + 31 + (f === 1 ? -1 : 0), 7, 11, 'D');
    rect(27, by + 31 + (f === 3 ? -1 : 0), 7, 11, 'D');
    return bake48Grid(grid, pal, 2.35);
  });
}

// D5: RASTEJADOR MICELIAL (Floresta Fúngica Corrompida)
function buildMycelialStalkerFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#070f0b',
    D: '#10291c',
    M: '#1d4d34',
    L: '#4ade80',
    E: '#bef264',
    P: '#7e22ce',
    C: '#c084fc',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const bob = [0, -1, 0, 1, 0][f];
    const tendril = [-1, 0, 1, 0, -1][f];
    const by = 6 + bob;
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // Spotted Bioluminescent Mushroom Cap
    rect(15, by + 3, 18, 4, 'P');
    rect(13, by + 6, 22, 5, 'M');
    rect(17, by + 4, 3, 2, 'C');
    rect(27, by + 4, 3, 2, 'E');
    rect(22, by + 7, 4, 2, 'L');
    // Stalk Face & Glowing Eyes
    rect(18, by + 11, 12, 8, 'D');
    rect(20, by + 14, 2, 2, 'E');
    rect(26, by + 14, 2, 2, 'E');
    // Mycelial Core Body & Spore Sacs
    rect(16, by + 19, 16, 12, 'M');
    rect(21, by + 21, 6, 6, 'L');
    rect(23, by + 23, 2, 2, 'E');
    // Spreading Tendrils / Claws
    for (let t = 0; t < 7; t++) {
      set(15 - t, by + 20 + Math.floor(t * 0.8) + tendril, 'L');
      set(32 + t, by + 20 + Math.floor(t * 0.8) - tendril, 'L');
    }
    rect(17, by + 31 + (f % 2), 4, 8, 'D');
    rect(27, by + 31 + ((f + 1) % 2), 4, 8, 'D');
    return bake48Grid(grid, pal, 2.0);
  });
}

// D6: SPORATH, MÃE MICÉLIA (Boss Floresta Fúngica)
function buildSporathMyceliaMotherFrames(): HTMLCanvasElement[] {
  const pal = {
    K: '#060d0a',
    D: '#0f2b22',
    M: '#1b5e46',
    L: '#4ade80',
    E: '#d9f99d',
    P: '#581c87',
    V: '#a855f7',
    C: '#e879f9',
  };
  return [0, 1, 2, 3, 4].map((f) => {
    const floatY = [0, -1, -2, -1, 0][f];
    const sporeWave = [0, 1, 2, 1, 0][f];
    const by = 4 + floatY;
    const grid = Array.from({ length: 48 }, () => Array(48).fill('.'));
    const { set, rect } = makeHelper(grid);
    // Towering Dual Mushroom Crown
    rect(14, by + 2, 20, 5, 'P');
    rect(11, by + 6, 26, 5, 'V');
    rect(17, by + 3, 3, 2, 'C');
    rect(27, by + 3, 3, 2, 'E');
    rect(14, by + 8, 4, 2, 'L');
    rect(30, by + 8, 4, 2, 'L');
    // Matriarch Visage
    rect(19, by + 11, 10, 7, 'D');
    rect(21, by + 13, 2, 2, 'E');
    rect(25, by + 13, 2, 2, 'E');
    set(24, by + 12, 'C');
    // Symbiotic Living Root Mantle
    for (let r = 0; r < 23; r++) {
      const hw = Math.min(17, 7 + Math.floor(r * 0.45));
      rect(24 - hw, by + 18 + r, hw * 2, 1, r % 4 === 0 ? 'M' : 'D');
      set(24 - hw, by + 18 + r, 'L');
      set(24 + hw - 1, by + 18 + r, 'V');
    }
    rect(21, by + 21, 6, 8, 'L');
    rect(22, by + 23, 4, 4, 'E');
    // Orbiting Bioluminescent Spore Pods
    rect(6, by + 16 + sporeWave, 4, 4, 'V');
    set(7, by + 17 + sporeWave, 'E');
    rect(38, by + 18 - sporeWave, 4, 4, 'L');
    set(39, by + 19 - sporeWave, 'C');
    return bake48Grid(grid, pal, 2.35);
  });
}

export function buildDungeonSpriteFrames(key: DungeonSpriteKey): HTMLCanvasElement[] {
  switch (key) {
    case 'ossuary_sentinel':
      return buildOssuarySentinelFrames();
    case 'malakor_buried_king':
      return buildMalakorBuriedKingFrames();
    case 'slag_automaton':
      return buildSlagAutomatonFrames();
    case 'vulkar_forge_architect':
      return buildVulkarForgeArchitectFrames();
    case 'mycelial_stalker':
      return buildMycelialStalkerFrames();
    case 'sporath_mycelia_mother':
      return buildSporathMyceliaMotherFrames();
  }
}
