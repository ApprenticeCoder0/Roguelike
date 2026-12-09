import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import {
  ENABLE_CLASS_COSMETICS,
  generateSkinMatrix,
  getSkinPalette,
  resolveFacingDirection,
  SKIN_CLASS_CONFIGS,
  SKIN_GRID,
  SKIN_PIXEL_SCALE,
  SKIN_RACE_CONFIGS,
  type BakedSkinDirection,
} from './playerSkins';
import { PlayerSpriteManager } from './playerSprite';
import { CLASSES, SUBJECTS } from './subjects';
import type { ClassId, SubjectId } from './types';

const HTML_PREVIEW_PATH = path.resolve(
  process.cwd(),
  'public/assets/aistudio/Preview_de_skins___Abyss_of_Magics__1__53931cf4.html'
);

interface PreviewReferenceHarness {
  htmlSha256: string;
  races: string[];
  classes: string[];
  gridNew: (S: number, r: string, c: string, f: number, dir: string) => string[][];
  palOf: (r: string, c: string) => Record<string, string>;
}

function loadPreviewReferenceHarness(): PreviewReferenceHarness {
  const html = fs.readFileSync(HTML_PREVIEW_PATH, 'utf8');
  const htmlSha256 = crypto.createHash('sha256').update(html).digest('hex');

  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'Expected <script> block in Preview HTML');
  const scriptBody = scriptMatch[1];

  // Extract strictly up to `function show(...)` so no DOM calls run in Node
  const cutoffIdx = scriptBody.indexOf('function show(');
  assert.ok(cutoffIdx > 0, 'Expected function show(...) marker in Preview HTML');
  const pureScript = scriptBody.slice(0, cutoffIdx);

  const context: Record<string, unknown> = {};
  vm.createContext(context);
  vm.runInContext(
    `${pureScript}\n;globalThis.__REF__ = { RS: Object.keys(RC), CS: CL.map(x => x[0]), gridNew, palOf };`,
    context
  );
  const ref = context.__REF__ as {
    RS: string[];
    CS: string[];
    gridNew: (S: number, r: string, c: string, f: number, dir: string) => string[][];
    palOf: (r: string, c: string) => Record<string, string>;
  };

  return {
    htmlSha256,
    races: ref.RS,
    classes: ref.CS,
    gridNew: ref.gridNew,
    palOf: ref.palOf,
  };
}

test('PlayerSkins constants & catalog match all 22 races and 29 classes', () => {
  assert.equal(SKIN_GRID, 24);
  assert.equal(SKIN_PIXEL_SCALE, 2);
  assert.equal(ENABLE_CLASS_COSMETICS, true);

  const gameSubjects = Object.keys(SUBJECTS).sort();
  const skinSubjects = Object.keys(SKIN_RACE_CONFIGS).sort();
  assert.deepEqual(skinSubjects, gameSubjects);
  assert.equal(skinSubjects.length, 22);

  const gameClasses = Object.keys(CLASSES).sort();
  const skinClasses = Object.keys(SKIN_CLASS_CONFIGS).sort();
  assert.deepEqual(skinClasses, gameClasses);
  assert.equal(skinClasses.length, 29);
});

test('100% Matrix & Palette Parity against Preview HTML (7,656 baked matrices + 2,552 mirrored right matrices + 638 palettes)', () => {
  const ref = loadPreviewReferenceHarness();
  assert.equal(ref.races.length, 22);
  assert.equal(ref.classes.length, 29);

  const bakedDirs: BakedSkinDirection[] = ['d', 'u', 'l'];
  let totalMatricesChecked = 0;
  let totalRightMirrorChecked = 0;
  let totalPalettesChecked = 0;

  for (const r of ref.races as SubjectId[]) {
    for (const c of ref.classes as ClassId[]) {
      // 1. Exact palette parity (strip non-color metadata key `t` spread from CLS in HTML palOf)
      const { t: _staffType, ...refColorPal } = ref.palOf(r, c);
      const gamePal = getSkinPalette(r, c, false);
      assert.deepEqual(gamePal, refColorPal, `Palette mismatch for ${r} + ${c}`);
      totalPalettesChecked++;

      // 2. Exact matrix parity across 4 frames × 3 baked directions
      for (let f = 0; f < 4; f++) {
        for (const dir of bakedDirs) {
          const expected = ref.gridNew(24, r, c, f, dir).map((row) => row.join(''));
          const actual = generateSkinMatrix(r, c, f, dir);

          assert.equal(actual.length, 24, `Row count != 24 for ${r}/${c}/f${f}/${dir}`);
          for (let y = 0; y < 24; y++) {
            assert.equal(actual[y].length, 24, `Col count != 24 at row ${y} for ${r}/${c}/f${f}/${dir}`);
            assert.equal(
              actual[y],
              expected[y],
              `Matrix parity mismatch at ${r}/${c}/f${f}/${dir} row ${y} (HTML sha256=${ref.htmlSha256.slice(0, 12)})`
            );
            for (const ch of actual[y]) {
              assert.ok(ch === '.' || Boolean(gamePal[ch]), `Undefined palette symbol '${ch}' in ${r}/${c}/f${f}/${dir}`);
            }
          }
          totalMatricesChecked++;
        }

        // 3. Verify right direction ('r') in HTML is strictly horizontal mirror of 'l'
        const expectedRight = Array.from(ref.gridNew(24, r, c, f, 'r'), (row) => Array.from(row).join(''));
        const leftActual = generateSkinMatrix(r, c, f, 'l');
        const mirroredRight = leftActual.map((row) => row.split('').reverse().join(''));
        assert.deepStrictEqual(mirroredRight, expectedRight, `Mirrored 'l' != 'r' for ${r}/${c}/f${f}`);
        totalRightMirrorChecked++;
      }
    }
  }

  assert.equal(totalPalettesChecked, 638);
  assert.equal(totalMatricesChecked, 7656);
  assert.equal(totalRightMirrorChecked, 2552);
});

test('Special skin cases: cosmetics toggle, Dulahan headless lantern, Draconian tail, and Berserk palette', () => {
  // Cosmetics toggle differs for cosmetic-bearing class like god_of_guardians
  const withCos = generateSkinMatrix('human', 'god_of_guardians', 0, 'd', { cosmetics: true });
  const withoutCos = generateSkinMatrix('human', 'god_of_guardians', 0, 'd', { cosmetics: false });
  assert.notDeepEqual(withCos, withoutCos);

  // Determinism across repeated calls
  assert.deepEqual(
    generateSkinMatrix('draconian', 'pyromancer', 2, 'l'),
    generateSkinMatrix('draconian', 'pyromancer', 2, 'l')
  );

  // Dulahan varies across frames (lantern arm swing) and stays distinct from human wizard
  const dul0 = generateSkinMatrix('human', 'dulahan', 0, 'd');
  const dul2 = generateSkinMatrix('human', 'dulahan', 2, 'd');
  assert.notDeepEqual(dul0, dul2);

  // Berserk overrides D, B, T, S, E, A with exact crimson/gold/flash palette
  const berserkPal = getSkinPalette('demon', 'pyromancer', true);
  assert.equal(berserkPal.D, '#4a120f');
  assert.equal(berserkPal.B, '#8f2622');
  assert.equal(berserkPal.T, '#f3d078');
  assert.equal(berserkPal.S, '#fff5e4');
  assert.equal(berserkPal.E, '#fff5e4');
  assert.equal(berserkPal.A, '#ff5a4a');
});

test('resolveFacingDirection follows WK 8-dir rule, 15% dominance margin, and idle persistence', () => {
  // Cardinal directions
  assert.equal(resolveFacingDirection(120, 0, 'd'), 'r');
  assert.equal(resolveFacingDirection(-120, 0, 'd'), 'l');
  assert.equal(resolveFacingDirection(0, 120, 'l'), 'd');
  assert.equal(resolveFacingDirection(0, -120, 'r'), 'u');

  // Exact 45-deg diagonals resolve to front/back ('d' / 'u') per preview WK
  const d45 = 120 * Math.SQRT1_2;
  assert.equal(resolveFacingDirection(d45, d45, 'r'), 'd');
  assert.equal(resolveFacingDirection(-d45, d45, 'l'), 'd');
  assert.equal(resolveFacingDirection(d45, -d45, 'r'), 'u');
  assert.equal(resolveFacingDirection(-d45, -d45, 'l'), 'u');

  // Within 15% horizontal margin near diagonal preserves horizontal if already moving horizontally (anti-jitter)
  assert.equal(resolveFacingDirection(105, 100, 'r'), 'r');
  assert.equal(resolveFacingDirection(105, 100, 'd'), 'd');
  // Beyond 15% dominance flips cleanly to horizontal
  assert.equal(resolveFacingDirection(120, 100, 'd'), 'r');

  // Idle / sub-threshold preserves previous direction
  assert.equal(resolveFacingDirection(0, 0, 'l'), 'l');
  assert.equal(resolveFacingDirection(3, -4, 'u'), 'u');
  assert.equal(resolveFacingDirection(0, 0, 'r'), 'r');
});

test('PlayerSpriteManager bakes 52x52 canvases, caches only d/u/l lazily, mirrors r from l, and supports hit flash & legacy flipX', (t) => {
  const prevDoc = (globalThis as { document?: unknown }).document;

  interface MockCtxCalls {
    scales: Array<[number, number]>;
    translates: Array<[number, number]>;
    draws: Array<{ img: unknown; x: number; y: number }>;
    fills: Array<{ style: string; globalCompositeOperation: string }>;
  }

  const createMockCanvas = () => {
    const calls: MockCtxCalls = { scales: [], translates: [], draws: [], fills: [] };
    const ctx = {
      imageSmoothingEnabled: true,
      fillStyle: '',
      globalCompositeOperation: 'source-over',
      globalAlpha: 1,
      save() {},
      restore() {},
      translate(x: number, y: number) {
        calls.translates.push([x, y]);
      },
      scale(sx: number, sy: number) {
        calls.scales.push([sx, sy]);
      },
      fillRect() {
        calls.fills.push({ style: String(ctx.fillStyle), globalCompositeOperation: String(ctx.globalCompositeOperation) });
      },
      drawImage(img: unknown, x: number, y: number) {
        calls.draws.push({ img, x, y });
      },
    };
    const canvas = {
      width: 0,
      height: 0,
      _calls: calls,
      getContext(kind: string) {
        return kind === '2d' ? ctx : null;
      },
    };
    return canvas;
  };

  let createdCanvases = 0;
  (globalThis as { document?: unknown }).document = {
    createElement(tag: string) {
      assert.equal(tag, 'canvas');
      createdCanvases++;
      return createMockCanvas();
    },
  };

  t.after(() => {
    (globalThis as { document?: unknown }).document = prevDoc;
  });

  // Constructor pre-bakes only ('human', 'wizard', false, 'd') -> 4 normal + 4 hit flash = 8 canvases
  const mgr = new PlayerSpriteManager();
  assert.equal(createdCanvases, 8);

  const frontFrame0 = mgr.getFrameCanvas('human', 'wizard', false, 0, false, 'd');
  assert.ok(frontFrame0);
  assert.equal(frontFrame0.width, 52);
  assert.equal(frontFrame0.height, 52);
  assert.equal(createdCanvases, 8, 'repeated front lookup hits cache');

  // Calling 'l' bakes ('draconian', 'pyromancer', false, 'l') once (+8 canvases)
  const leftFrame = mgr.getFrameCanvas('draconian', 'pyromancer', false, 1, false, 'l');
  assert.ok(leftFrame);
  assert.equal(leftFrame.width, 52);
  assert.equal(leftFrame.height, 52);
  const countAfterLeft = createdCanvases;

  // Requesting 'r' reuses the exact same cached 'l' canvas without baking a 4th direction!
  const rightFrame = mgr.getFrameCanvas('draconian', 'pyromancer', false, 1, false, 'r');
  assert.equal(rightFrame, leftFrame);
  assert.equal(createdCanvases, countAfterLeft);

  // Hit flash returns distinct 52x52 flash canvas
  const flashRight = mgr.getFrameCanvas('draconian', 'pyromancer', false, 1, true, 'r');
  assert.ok(flashRight);
  assert.notEqual(flashRight, rightFrame);
  assert.equal(flashRight.width, 52);
  assert.equal(flashRight.height, 52);

  // drawPlayer with explicit dir='r' mirrors horizontally even if flipX=false
  const drawTarget = createMockCanvas();
  const drawCtx = drawTarget.getContext('2d') as unknown as CanvasRenderingContext2D;
  mgr.drawPlayer(drawCtx, 100, 200, 'draconian', 'pyromancer', false, 1, false, true, true, 'r');
  assert.deepEqual(drawTarget._calls.scales, [[-1, 1]]);
  assert.deepEqual(drawTarget._calls.draws[0], { img: flashRight, x: -26, y: -26 });

  // drawPlayer with explicit dir='l' does NOT mirror even if legacy flipX=true
  const drawLeftTarget = createMockCanvas();
  mgr.drawPlayer(
    drawLeftTarget.getContext('2d') as unknown as CanvasRenderingContext2D,
    100,
    200,
    'draconian',
    'pyromancer',
    false,
    1,
    true,
    false,
    false,
    'l'
  );
  assert.deepEqual(drawLeftTarget._calls.scales, []);
  assert.deepEqual(drawLeftTarget._calls.draws[0], { img: leftFrame, x: -26, y: -26 });

  // Legacy call (dir omitted) uses 'd' and respects flipX
  const legacyTarget = createMockCanvas();
  mgr.drawPlayer(
    legacyTarget.getContext('2d') as unknown as CanvasRenderingContext2D,
    50,
    60,
    'human',
    'wizard',
    false,
    0,
    true,
    false,
    false
  );
  assert.deepEqual(legacyTarget._calls.scales, [[-1, 1]]);
  assert.deepEqual(legacyTarget._calls.draws[0], { img: frontFrame0, x: -26, y: -26 });
});

