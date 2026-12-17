/**
 * 16-Bit Dark Fantasy Procedural Sprite Baker & Floor/Moon Texture Generator
 * Converts ASCII pixel matrices + palettes into cached offscreen canvases with automatic dark outlines.
 * Ensures crisp nearest-neighbor pixel art at 60 FPS with zero runtime polygon overhead.
 */

export class SpriteBaker {
  public static bake(
    matrix: string[],
    palette: Record<string, string>,
    pixelSize: number = 3,
    outlineColor: string = '#090705'
  ): HTMLCanvasElement {
    const rows = matrix.length;
    const cols = matrix[0]?.length || 0;
    const p = Math.max(1, Math.round(pixelSize));
    const width = (cols + 2) * p;
    const height = (rows + 2) * p;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.imageSmoothingEnabled = false;

    if (outlineColor) {
      ctx.fillStyle = outlineColor;
      for (let r = 0; r < rows; r++) {
        const row = matrix[r];
        for (let c = 0; c < cols; c++) {
          const ch = row[c];
          if (ch !== '.' && palette[ch]) {
            const ox = (c + 1) * p;
            const oy = (r + 1) * p;
            ctx.fillRect(ox - p, oy, p, p);
            ctx.fillRect(ox + p, oy, p, p);
            ctx.fillRect(ox, oy - p, p, p);
            ctx.fillRect(ox, oy + p, p, p);
          }
        }
      }
    }

    for (let r = 0; r < rows; r++) {
      const row = matrix[r];
      for (let c = 0; c < cols; c++) {
        const ch = row[c];
        const color = palette[ch];
        if (ch !== '.' && color) {
          ctx.fillStyle = color;
          ctx.fillRect((c + 1) * p, (r + 1) * p, p, p);
        }
      }
    }

    return canvas;
  }

  public static bakeHitFlash(
    sourceCanvas: HTMLCanvasElement,
    flashColor: string = '#fff5e4'
  ): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = sourceCanvas.width;
    canvas.height = sourceCanvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = flashColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
    return canvas;
  }

  public static bakeTinted(
    sourceCanvas: HTMLCanvasElement,
    tintColor: string,
    alpha: number = 0.5
  ): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = sourceCanvas.width;
    canvas.height = sourceCanvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = alpha;
    ctx.fillStyle = tintColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    return canvas;
  }

  public static createBasaltFloorTile(): HTMLCanvasElement {
    const tile = document.createElement('canvas');
    tile.width = 96;
    tile.height = 96;
    const ctx = tile.getContext('2d');
    if (!ctx) return tile;

    ctx.imageSmoothingEnabled = false;

    // Warm dark basalt base
    ctx.fillStyle = '#120e0b';
    ctx.fillRect(0, 0, 96, 96);

    // Irregular stone slabs in 3x3 pixel blocks
    const p = 3;
    ctx.fillStyle = '#191410';
    ctx.fillRect(p, p, 42, 42);
    ctx.fillRect(48 + p, p, 42, 42);
    ctx.fillRect(p, 48 + p, 42, 42);
    ctx.fillRect(48 + p, 48 + p, 42, 42);

    // Subtle chiseled top bevel on stone slabs
    ctx.fillStyle = '#211a14';
    ctx.fillRect(p, p, 42, p);
    ctx.fillRect(48 + p, 48 + p, 42, p);
    ctx.fillRect(p, p, p, 24);
    ctx.fillRect(48 + p, p, 24, p);

    // Cracks & worn grooves
    ctx.fillStyle = '#0a0806';
    ctx.fillRect(18, 24, p * 2, p);
    ctx.fillRect(21, 27, p, p);
    ctx.fillRect(66, 15, p, p * 2);
    ctx.fillRect(30, 72, p * 2, p);
    ctx.fillRect(60, 78, p * 3, p);

    // Ancient moss & weathered stone flecks
    ctx.fillStyle = '#1c261c';
    ctx.fillRect(72, 69, p * 2, p);
    ctx.fillRect(12, 60, p, p);
    ctx.fillStyle = '#261e17';
    ctx.fillRect(33, 18, p, p);
    ctx.fillRect(78, 36, p, p);

    return tile;
  }

  public static createThemedFloorTile(
    palette: {
      base: string;
      slab: string;
      bevel: string;
      crack: string;
      fleckA: string;
      fleckB: string;
    },
    style: string = 'generic'
  ): HTMLCanvasElement {
    const tile = document.createElement('canvas');
    tile.width = 96;
    tile.height = 96;
    const ctx = tile.getContext('2d');
    if (!ctx) return tile;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = palette.base;
    ctx.fillRect(0, 0, 96, 96);

    const p = 3;

    if (style === 'obsidian_citadel') {
      // Interlocking dark obsidian bastion plates with glowing amber forge seams
      ctx.fillStyle = palette.slab;
      ctx.fillRect(p, p, 42, 42);
      ctx.fillRect(48 + p, p, 42, 42);
      ctx.fillRect(p, 48 + p, 42, 42);
      ctx.fillRect(48 + p, 48 + p, 42, 42);

      // Chamfered corner dark notches
      ctx.fillStyle = palette.base;
      for (const [cx, cy] of [[0, 0], [48, 0], [0, 48], [48, 48]]) {
        ctx.fillRect(cx + p, cy + p, p, p);
        ctx.fillRect(cx + 42, cy + 42, p, p);
      }

      // Chiseled obsidian highlight
      ctx.fillStyle = palette.bevel;
      ctx.fillRect(p * 2, p, 36, p);
      ctx.fillRect(48 + p * 2, 48 + p, 36, p);
      ctx.fillRect(p, p * 2, p, 30);

      // Subtle ember seams & weathered cracks
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = palette.crack;
      ctx.fillRect(21, 24, p * 3, p);
      ctx.fillRect(24, 27, p, p * 2);
      ctx.fillRect(66, 66, p * 3, p);
      ctx.fillRect(45, 24, p, p * 2);

      // Iron rivets & muted amber flecks
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = palette.fleckA;
      ctx.fillRect(12, 12, p, p);
      ctx.fillRect(81, 12, p, p);
      ctx.fillRect(12, 81, p, p);
      ctx.fillStyle = palette.fleckB;
      ctx.fillRect(60, 27, p * 2, p);
      ctx.fillRect(27, 72, p * 2, p);
      ctx.globalAlpha = 1;
      return tile;
    }

    if (style === 'eclipse_cathedral') {
      // Ornate cathedral flagstones with muted astral inlay
      ctx.fillStyle = palette.slab;
      ctx.fillRect(p, p, 90, 90);
      ctx.fillStyle = palette.base;
      ctx.fillRect(45, 0, 6, 96);
      ctx.fillRect(0, 45, 96, 6);

      ctx.fillStyle = palette.bevel;
      ctx.fillRect(p, p, 42, p);
      ctx.fillRect(51, p, 42, p);
      ctx.fillRect(p, 51, 42, p);
      ctx.fillRect(51, 51, 42, p);

      // Subtle center astral medallion & muted corner runes
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = palette.crack;
      ctx.fillRect(42, 39, 12, p);
      ctx.fillRect(42, 54, 12, p);
      ctx.fillRect(39, 42, p, 12);
      ctx.fillRect(54, 42, p, 12);

      ctx.globalAlpha = 0.5;
      ctx.fillStyle = palette.fleckA;
      ctx.fillRect(21, 21, p, p);
      ctx.fillRect(72, 72, p, p);
      ctx.fillStyle = palette.fleckB;
      ctx.fillRect(72, 21, p, p);
      ctx.fillRect(21, 72, p, p);
      ctx.globalAlpha = 1;
      return tile;
    }

    if (style === 'abyssal_throne') {
      // 9th-Circle crimson-onyx ritual flagstones with understated dark cracks
      ctx.fillStyle = palette.slab;
      ctx.fillRect(p, p, 42, 42);
      ctx.fillRect(48 + p, p, 42, 42);
      ctx.fillRect(p, 48 + p, 42, 42);
      ctx.fillRect(48 + p, 48 + p, 42, 42);

      ctx.fillStyle = palette.bevel;
      ctx.fillRect(p, p, 42, p);
      ctx.fillRect(48 + p, 48 + p, 42, p);
      ctx.fillRect(p, p, p, 24);
      ctx.fillRect(48 + p, p, 24, p);

      // Muted ritual fractures & stone wear
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = palette.crack;
      ctx.fillRect(18, 24, p * 2, p);
      ctx.fillRect(21, 27, p, p);
      ctx.fillRect(66, 18, p, p * 2);
      ctx.fillRect(60, 72, p * 3, p);

      ctx.globalAlpha = 0.55;
      ctx.fillStyle = palette.fleckA;
      ctx.fillRect(24, 60, p * 2, p);
      ctx.fillRect(69, 30, p, p);
      ctx.fillStyle = palette.fleckB;
      ctx.fillRect(15, 15, p, p);
      ctx.fillRect(78, 78, p, p);
      ctx.globalAlpha = 1;
      return tile;
    }

    ctx.fillStyle = palette.slab;
    ctx.fillRect(p, p, 42, 42);
    ctx.fillRect(48 + p, p, 42, 42);
    ctx.fillRect(p, 48 + p, 42, 42);
    ctx.fillRect(48 + p, 48 + p, 42, 42);

    ctx.fillStyle = palette.bevel;
    ctx.fillRect(p, p, 42, p);
    ctx.fillRect(48 + p, 48 + p, 42, p);
    ctx.fillRect(p, p, p, 24);
    ctx.fillRect(48 + p, p, 24, p);

    ctx.fillStyle = palette.crack;
    ctx.fillRect(18, 24, p * 2, p);
    ctx.fillRect(21, 27, p, p);
    ctx.fillRect(66, 15, p, p * 2);
    ctx.fillRect(30, 72, p * 2, p);
    ctx.fillRect(60, 78, p * 3, p);

    ctx.fillStyle = palette.fleckA;
    ctx.fillRect(72, 69, p * 2, p);
    ctx.fillRect(12, 60, p, p);
    ctx.fillStyle = palette.fleckB;
    ctx.fillRect(33, 18, p, p);
    ctx.fillRect(78, 36, p, p);

    return tile;
  }

  public static createPixelBloodMoon(): HTMLCanvasElement {
    const moonCanvas = document.createElement('canvas');
    const size = 64;
    const scale = 3;
    moonCanvas.width = size * scale;
    moonCanvas.height = size * scale;
    const mCtx = moonCanvas.getContext('2d');
    if (!mCtx) return moonCanvas;

    mCtx.imageSmoothingEnabled = false;
    const cx = size / 2;
    const cy = size / 2;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d < 28) {
          const dLight = Math.hypot(x - (cx - 7), y - (cy - 7));
          if (d > 24) mCtx.fillStyle = '#5c1916';
          else if (d > 19) mCtx.fillStyle = '#8f2622';
          else if (dLight < 11) mCtx.fillStyle = '#e07a2c';
          else if (dLight < 16) mCtx.fillStyle = '#d96b27';
          else if ((x + y) % 5 === 0 || (x * y) % 13 === 0) mCtx.fillStyle = '#a8322d';
          else mCtx.fillStyle = '#c43c35';

          mCtx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }
    return moonCanvas;
  }
}
