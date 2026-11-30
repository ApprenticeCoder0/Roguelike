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
  | 'chronos';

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

export function buildMirrorBossFrames(key: MirrorBossKey): HTMLCanvasElement[] {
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
  }
}
