import { DUNGEON_ARCHETYPES, CLASS_EVOLUTIONS } from './archetypes';
import { DUNGEON_REGIONS } from './regions';
import { SpriteSheetManager } from '../animation';
import { PlayerSpriteManager } from '../playerSprite';
import { resolveFacingDirection, SkinDirection } from '../playerSkins';
import { EnemyScaleManager } from '../scale';
import type { BossArchetype, ClassId, EnemyTier } from '../types';
import {
  DungeonEnemyState,
  DungeonInteractiveNode,
  DungeonPlayerState,
  DungeonRegionId,
  DungeonRunSnapshot,
} from './types';

let cachedSpriteManager: SpriteSheetManager | null = null;
let cachedPlayerSpriteManager: PlayerSpriteManager | null = null;
const biomeBackdropCache = new Map<string, HTMLCanvasElement>();
const dungeonPlayerFacingDirs = new Map<string, SkinDirection>();

function getSpriteManager(): SpriteSheetManager {
  if (!cachedSpriteManager) {
    cachedSpriteManager = new SpriteSheetManager();
  }
  return cachedSpriteManager;
}

function getPlayerSpriteManager(): PlayerSpriteManager {
  if (!cachedPlayerSpriteManager) {
    cachedPlayerSpriteManager = new PlayerSpriteManager();
  }
  return cachedPlayerSpriteManager;
}

function tileHash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return (h ^ (h >> 16)) >>> 0;
}

function getOrBakeBiomeRoomCanvas(
  regionId: DungeonRegionId,
  rw: number,
  rh: number
): HTMLCanvasElement {
  const key = `${regionId}_${rw}_${rh}`;
  const existing = biomeBackdropCache.get(key);
  if (existing) return existing;

  const region = DUNGEON_REGIONS[regionId];
  const canvas = document.createElement('canvas');
  canvas.width = rw;
  canvas.height = rh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;
  const seed =
    regionId === 'buried_catacombs' ? 101 : regionId === 'abyssal_forge' ? 202 : 303;

  // Base dark masonry void
  ctx.fillStyle = region.floorColors.base;
  ctx.fillRect(0, 0, rw, rh);

  const wallPad = 32;
  const tile = 48;

  // Textured pixel-art floor slabs
  for (let gx = wallPad; gx < rw - wallPad; gx += tile) {
    for (let gy = wallPad; gy < rh - wallPad; gy += tile) {
      const tx = Math.floor(gx / tile);
      const ty = Math.floor(gy / tile);
      const h = tileHash(tx, ty, seed);
      const checker = ((tx + ty) & 1) === 0;
      const w = Math.min(tile, rw - wallPad - gx);
      const hTile = Math.min(tile, rh - wallPad - gy);

      // Mortar & stone slab fill
      ctx.fillStyle = '#090708';
      ctx.fillRect(gx, gy, w, hTile);
      ctx.fillStyle = checker ? region.floorColors.tileA : region.floorColors.tileB;
      ctx.fillRect(gx + 1, gy + 1, Math.max(1, w - 2), Math.max(1, hTile - 2));

      // Top/Left subtle pixel bevel highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fillRect(gx + 2, gy + 2, Math.max(1, w - 4), 2);
      ctx.fillRect(gx + 2, gy + 2, 2, Math.max(1, hTile - 4));

      // Bottom/Right shadow edge
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(gx + 2, gy + Math.max(2, hTile - 3), Math.max(1, w - 3), 2);

      // Procedural cracks, moss, magma veins, or spore flecks
      if (h % 5 === 0) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(gx + 8 + (h % 14), gy + 10, 10, 2);
        ctx.fillRect(gx + 14 + (h % 14), gy + 12, 2, 8);
      }
      if (regionId === 'buried_catacombs' && h % 7 === 0) {
        ctx.fillStyle = 'rgba(167, 139, 250, 0.09)';
        ctx.fillRect(gx + 18, gy + 20, 6, 4);
        ctx.fillStyle = '#2d2536';
        ctx.fillRect(gx + 6, gy + 32, 8, 3);
      } else if (regionId === 'abyssal_forge') {
        if (h % 6 === 0) {
          // Iron grating & ember seams
          ctx.fillStyle = '#140b09';
          ctx.fillRect(gx + 8, gy + 8, 28, 28);
          ctx.fillStyle = '#3b211a';
          for (let bar = 10; bar <= 32; bar += 6) {
            ctx.fillRect(gx + bar, gy + 8, 2, 28);
          }
        } else if (h % 9 === 0) {
          ctx.fillStyle = 'rgba(249, 115, 22, 0.24)';
          ctx.fillRect(gx + 10, gy + 24, 14, 2);
          ctx.fillRect(gx + 20, gy + 26, 8, 2);
        }
      } else if (regionId === 'fungal_forest') {
        if (h % 5 === 1) {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
          ctx.fillRect(gx + 12, gy + 14, 6, 6);
          ctx.fillRect(gx + 24, gy + 28, 4, 4);
        } else if (h % 8 === 0) {
          ctx.fillStyle = '#1b3b2c';
          ctx.fillRect(gx + 16, gy + 22, 12, 4);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(gx + 18, gy + 19, 8, 3);
        }
      }
    }
  }

  // Central Ritual / Biome Rune Ring
  const cx = Math.round(rw / 2);
  const cy = Math.round(rh / 2);
  ctx.save();
  ctx.strokeStyle = region.floorColors.accent;
  ctx.globalAlpha = 0.2;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rx = Math.round(cx + Math.cos(a) * 103);
    const ry = Math.round(cy + Math.sin(a) * 103);
    ctx.fillStyle = region.floorColors.accent;
    ctx.fillRect(rx - 3, ry - 3, 6, 6);
  }
  ctx.restore();

  // Layered Stone Perimeter Walls with brick courses
  ctx.fillStyle = region.floorColors.border;
  ctx.fillRect(0, 0, rw, wallPad);
  ctx.fillRect(0, rh - wallPad, rw, wallPad);
  ctx.fillRect(0, 0, wallPad, rh);
  ctx.fillRect(rw - wallPad, 0, wallPad, rh);

  // Brick mortar lines along perimeter
  ctx.fillStyle = '#090705';
  for (let x = 0; x < rw; x += 32) {
    ctx.fillRect(x, 0, 2, wallPad);
    ctx.fillRect(x + 16, rh - wallPad, 2, wallPad);
  }
  for (let y = 0; y < rh; y += 32) {
    ctx.fillRect(0, y, wallPad, 2);
    ctx.fillRect(rw - wallPad, y + 16, wallPad, 2);
  }
  // Inner crisp bevel border
  ctx.strokeStyle = '#090705';
  ctx.lineWidth = 4;
  ctx.strokeRect(wallPad - 2, wallPad - 2, rw - wallPad * 2 + 4, rh - wallPad * 2 + 4);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(wallPad + 1, wallPad + 1, rw - wallPad * 2 - 2, rh - wallPad * 2 - 2);

  // Corner Braziers / Forge Anvils / Spore Clusters
  const props: Array<[number, number]> = [
    [68, 68],
    [rw - 68, 68],
    [68, rh - 68],
    [rw - 68, rh - 68],
    [Math.round(rw * 0.25), 54],
    [Math.round(rw * 0.75), 54],
    [Math.round(rw * 0.25), rh - 54],
    [Math.round(rw * 0.75), rh - 54],
  ];

  for (const [px, py] of props) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(px - 12, py + 4, 24, 8);
    if (regionId === 'buried_catacombs') {
      // Stone Pedestal + Violet Soul Brazier
      ctx.fillStyle = '#2d2638';
      ctx.fillRect(px - 9, py - 6, 18, 14);
      ctx.strokeStyle = '#090705';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 9, py - 6, 18, 14);
      ctx.fillStyle = '#a78bfa';
      ctx.fillRect(px - 5, py - 11, 10, 6);
      ctx.fillStyle = '#ede9fe';
      ctx.fillRect(px - 2, py - 14, 4, 4);
    } else if (regionId === 'abyssal_forge') {
      // Iron Coal Brazier
      ctx.fillStyle = '#36211c';
      ctx.fillRect(px - 10, py - 6, 20, 14);
      ctx.strokeStyle = '#090705';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 10, py - 6, 20, 14);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(px - 6, py - 11, 12, 6);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(px - 3, py - 14, 6, 4);
    } else {
      // Bioluminescent Fungal Cluster
      ctx.fillStyle = '#143325';
      ctx.fillRect(px - 8, py - 2, 16, 10);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(px - 10, py - 10, 12, 7);
      ctx.fillRect(px + 1, py - 7, 9, 6);
      ctx.fillStyle = '#bbf7d0';
      ctx.fillRect(px - 6, py - 9, 4, 3);
      ctx.fillRect(px + 3, py - 6, 3, 2);
    }
  }

  biomeBackdropCache.set(key, canvas);
  return canvas;
}

export function renderDungeonSnapshot(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: DungeonRunSnapshot,
  localPlayerId: string,
  cameraZoom: number = 1.3
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#070504';
  ctx.fillRect(0, 0, width, height);

  const localPlayer =
    snapshot.players.find((p) => p.id === localPlayerId) || snapshot.players[0];
  const camCenterX = localPlayer ? localPlayer.x : snapshot.roomWidth * 0.5;
  const camCenterY = localPlayer ? localPlayer.y : snapshot.roomHeight * 0.5;

  const baseScale = Math.max(0.75, Math.min(1.2, Math.min(width / 960, height / 640)));
  const safeZoom = Math.max(0.25, Math.min(1.48, Number.isFinite(cameraZoom) ? cameraZoom : 1.3));
  const scale = Math.max(0.22, Math.min(1.5, baseScale * (safeZoom / 1.3)));
  const viewW = width / scale;
  const viewH = height / scale;

  let camX = camCenterX - viewW / 2;
  let camY = camCenterY - viewH / 2;
  if (viewW >= snapshot.roomWidth) {
    camX = -(viewW - snapshot.roomWidth) / 2;
  } else {
    camX = Math.max(-24, Math.min(snapshot.roomWidth - viewW + 24, camX));
  }
  if (viewH >= snapshot.roomHeight) {
    camY = -(viewH - snapshot.roomHeight) / 2;
  } else {
    camY = Math.max(-24, Math.min(snapshot.roomHeight - viewH + 24, camY));
  }

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-Math.round(camX), -Math.round(camY));

  const region = DUNGEON_REGIONS[snapshot.regionId];
  const rw = snapshot.roomWidth;
  const rh = snapshot.roomHeight;

  // 1) Cached Textured Biome Backdrop
  const roomCanvas = getOrBakeBiomeRoomCanvas(snapshot.regionId, rw, rh);
  ctx.drawImage(roomCanvas, 0, 0);

  // Subtle animated ambient light flickers on corner braziers/flora
  const flicker = 0.08 + Math.sin(snapshot.elapsedTime * 5.2) * 0.03;
  ctx.save();
  ctx.globalAlpha = flicker;
  ctx.fillStyle = region.accentColor;
  for (const [lx, ly] of [
    [68, 64],
    [rw - 68, 64],
    [68, rh - 64],
    [rw - 68, rh - 64],
  ]) {
    ctx.beginPath();
    ctx.arc(lx, ly, 46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2) Hazards & Boss Ground Zones
  for (const hz of snapshot.hazards) {
    ctx.save();
    const warming = hz.warmupTimer > 0;
    ctx.globalAlpha = warming ? 0.34 : 0.46;
    ctx.fillStyle = warming ? '#facc15' : hz.color;
    ctx.beginPath();
    ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = hz.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // 3) Interactive Nodes (Pixel-Art Chests, Portals, Shrines, Merchants)
  for (const node of snapshot.interactives) {
    drawInteractiveNode(ctx, node, snapshot.elapsedTime, localPlayer);
  }

  // 4) Enemies + Telegraphs (Animated 16-bit Pixel Sprites)
  const sprites = getSpriteManager();
  for (const e of snapshot.enemies) {
    if (e.telegraphTimer > 0 && e.telegraphMax > 0) {
      drawEnemyTelegraph(ctx, e);
    }
    drawDungeonEnemy(ctx, e, snapshot.elapsedTime, sprites);
  }

  // 5) Players (16-bit Pixel Sprites + Weapons + Evolution Auras + Nameplates)
  const playerSprites = getPlayerSpriteManager();
  if (snapshot.elapsedTime < 0.25) {
    dungeonPlayerFacingDirs.clear();
  }
  for (const p of snapshot.players) {
    if (p.dead) continue;
    drawDungeonPlayer(ctx, p, p.id === localPlayerId, snapshot.elapsedTime, playerSprites);
  }

  // 6) Projectiles
  for (const pr of snapshot.projectiles) {
    ctx.save();
    ctx.fillStyle = pr.color;
    ctx.strokeStyle = '#090705';
    ctx.lineWidth = 2;
    if (pr.kind === 'slash') {
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius, -1.05, 1.05);
      ctx.lineWidth = 8;
      ctx.strokeStyle = pr.color;
      ctx.stroke();
    } else if (pr.kind === 'arrow' || pr.kind === 'dagger') {
      const ang = Math.atan2(pr.vy, pr.vx);
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      ctx.fillStyle = '#090705';
      ctx.fillRect(-11, -3.5, 22, 7);
      ctx.fillStyle = pr.color;
      ctx.fillRect(-10, -2.5, 18, 5);
      ctx.fillStyle = '#fff5e4';
      ctx.fillRect(6, -1.5, 5, 3);
    } else {
      ctx.fillStyle = '#090705';
      ctx.fillRect(Math.round(pr.x - pr.radius - 1), Math.round(pr.y - pr.radius - 1), Math.round(pr.radius * 2 + 2), Math.round(pr.radius * 2 + 2));
      ctx.fillStyle = pr.color;
      ctx.fillRect(Math.round(pr.x - pr.radius), Math.round(pr.y - pr.radius), Math.round(pr.radius * 2), Math.round(pr.radius * 2));
      ctx.fillStyle = '#fff5e4';
      ctx.fillRect(Math.round(pr.x - pr.radius * 0.4), Math.round(pr.y - pr.radius * 0.4), Math.max(2, Math.round(pr.radius * 0.8)), Math.max(2, Math.round(pr.radius * 0.8)));
    }
    ctx.restore();
  }

  // 7) Floating Damage / Status Texts
  ctx.textAlign = 'center';
  for (const ft of snapshot.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.4));
    ctx.font = ft.isCrit ? 'bold 16px monospace' : 'bold 13px monospace';
    ctx.fillStyle = '#090705';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
}

function drawInteractiveNode(
  ctx: CanvasRenderingContext2D,
  node: DungeonInteractiveNode,
  time: number,
  localPlayer?: DungeonPlayerState
): void {
  const pulse = 1 + Math.sin(time * 4.2) * 0.08;
  const near = localPlayer ? Math.hypot(localPlayer.x - node.x, localPlayer.y - node.y) <= 72 : false;
  const alreadyUsed = localPlayer ? node.usedByPlayerIds.includes(localPlayer.id) : false;
  const ix = Math.round(node.x);
  const iy = Math.round(node.y);

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(ix - 18, iy + 10, 36, 7);

  if (node.kind === 'exit_portal') {
    // Ornate Stone Archway + Swirling Pixel Vortex
    ctx.fillStyle = '#292233';
    ctx.fillRect(ix - 22, iy - 24, 44, 36);
    ctx.strokeStyle = '#090705';
    ctx.lineWidth = 3;
    ctx.strokeRect(ix - 22, iy - 24, 44, 36);

    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(ix - 15, iy - 17, 30, 29);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(ix - Math.round(10 * pulse), iy - 12, Math.round(20 * pulse), 22);
    ctx.fillStyle = '#f3e8ff';
    ctx.fillRect(ix - 4, iy - 6 + Math.round(Math.sin(time * 6) * 3), 8, 10);

    // Orbiting rune sparks
    for (let i = 0; i < 4; i++) {
      const a = time * 3 + (i * Math.PI) / 2;
      const sx = Math.round(ix + Math.cos(a) * 20);
      const sy = Math.round(iy - 4 + Math.sin(a) * 18);
      ctx.fillStyle = '#e9d5ff';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }
  } else if (node.kind === 'chest' || node.kind === 'secret_cache') {
    const bodyCol = alreadyUsed
      ? '#4d3b2d'
      : node.rarity === 'mythic'
      ? '#f3d078'
      : node.rarity === 'legendary'
      ? '#d97706'
      : '#b47b38';
    const trimCol = alreadyUsed ? '#2e241b' : '#fef3c7';
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = '#090705';
    ctx.lineWidth = 3;
    ctx.fillRect(ix - 17, iy - 12, 34, 24);
    ctx.strokeRect(ix - 17, iy - 12, 34, 24);
    // Lid seam & metallic lock plate
    ctx.fillStyle = '#2b0907';
    ctx.fillRect(ix - 17, iy - 3, 34, 4);
    ctx.fillStyle = trimCol;
    ctx.fillRect(ix - 16, iy - 11, 4, 22);
    ctx.fillRect(ix + 12, iy - 11, 4, 22);
    ctx.fillRect(ix - 4, iy - 4, 8, 7);
    if (!alreadyUsed) {
      ctx.fillStyle = 'rgba(243, 208, 120, 0.25)';
      ctx.fillRect(ix - 20, iy - 15, 40, 2);
    }
  } else if (node.kind === 'ascension_shrine') {
    // Golden Sanctuary Obelisk + Floating Crystal Prism
    ctx.fillStyle = '#4a3519';
    ctx.fillRect(ix - 16, iy + 2, 32, 12);
    ctx.strokeStyle = '#090705';
    ctx.lineWidth = 2;
    ctx.strokeRect(ix - 16, iy + 2, 32, 12);

    const floatY = Math.round(Math.sin(time * 4) * 3);
    ctx.fillStyle = '#f3d078';
    ctx.strokeStyle = '#5c1916';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ix, iy - 24 + floatY);
    ctx.lineTo(ix + 14, iy - 4 + floatY);
    ctx.lineTo(ix, iy + 10 + floatY);
    ctx.lineTo(ix - 14, iy - 4 + floatY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(ix - 3, iy - 9 + floatY, 6, 8);
  } else if (node.kind === 'rest_shrine') {
    // Sanctuary Campfire: Stone Ring + Crossed Logs + Flickering Flame
    ctx.fillStyle = '#44403c';
    ctx.fillRect(ix - 16, iy + 2, 32, 10);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ix - 12, iy + 3, 24, 5);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(ix - 9, iy - 9, 18, 13);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(ix - 5, iy - 14 + Math.round(Math.sin(time * 9) * 2), 10, 11);
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(ix - 2, iy - 10, 4, 6);
  } else if (node.kind === 'merchant') {
    // Grimoire Relic Stall
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(ix - 18, iy - 4, 36, 16);
    ctx.strokeStyle = '#090705';
    ctx.lineWidth = 2;
    ctx.strokeRect(ix - 18, iy - 4, 36, 16);
    // Striped Awning
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(ix - 20, iy - 18, 40, 12);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(ix - 12, iy - 18, 8, 12);
    ctx.fillRect(ix + 4, iy - 18, 8, 12);
    ctx.strokeRect(ix - 20, iy - 18, 40, 12);
    // Hanging lantern
    ctx.fillStyle = '#f3d078';
    ctx.fillRect(ix + 14, iy - 5, 5, 6);
  } else {
    // Event Pact Altar
    ctx.fillStyle = '#2e1065';
    ctx.fillRect(ix - 13, iy - 16, 26, 28);
    ctx.strokeStyle = '#090705';
    ctx.lineWidth = 3;
    ctx.strokeRect(ix - 13, iy - 16, 26, 28);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(ix - 6, iy - 10, 12, 12);
    ctx.fillStyle = '#faf5ff';
    ctx.fillRect(ix - 2, iy - 6, 4, 4);
  }

  ctx.font = near ? 'bold 12px monospace' : '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#090705';
  ctx.fillText(node.labelPt, ix + 1, iy - 29);
  ctx.fillStyle = near ? '#f3d078' : '#e8dcc8';
  ctx.fillText(node.labelPt, ix, iy - 30);
  ctx.restore();
}

function drawEnemyTelegraph(ctx: CanvasRenderingContext2D, e: DungeonEnemyState): void {
  const pct = Math.max(0.05, 1 - e.telegraphTimer / Math.max(0.01, e.telegraphMax));
  ctx.save();
  if (e.telegraphKind === 'line' || e.telegraphKind === 'forge_beam') {
    const isBeam = e.telegraphKind === 'forge_beam';
    const len = isBeam ? 360 : 300;
    const halfW = isBeam ? 24 : 18;
    ctx.fillStyle = isBeam ? 'rgba(251, 146, 60, 0.24)' : 'rgba(239, 68, 68, 0.20)';
    ctx.strokeStyle = isBeam ? '#fb923c' : '#ef4444';
    ctx.lineWidth = isBeam ? 2.5 : 2;
    ctx.translate(e.x, e.y);
    ctx.rotate(e.targetAngle);
    ctx.fillRect(0, -halfW, len * pct, halfW * 2);
    ctx.strokeRect(0, -halfW, len, halfW * 2);
  } else if (e.telegraphKind === 'cone') {
    const r = 230;
    const halfSpread = 0.45;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.20)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.arc(e.x, e.y, r * pct, e.targetAngle - halfSpread, e.targetAngle + halfSpread);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.arc(e.x, e.y, r, e.targetAngle - halfSpread, e.targetAngle + halfSpread);
    ctx.closePath();
    ctx.stroke();
  } else if (e.telegraphKind === 'poison_barrage') {
    const r = 72;
    ctx.fillStyle = 'rgba(74, 222, 128, 0.20)';
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.targetX, e.targetY, r * pct, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(e.targetX, e.targetY, r, 0, Math.PI * 2);
    ctx.stroke();
  } else if (e.telegraphKind === 'summon') {
    const r = 92;
    ctx.fillStyle = 'rgba(168, 85, 247, 0.20)';
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r * pct, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const r = e.role === 'exploder' ? 95 : 135;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.20)';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r * pct, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDungeonEnemy(
  ctx: CanvasRenderingContext2D,
  e: DungeonEnemyState,
  time: number,
  sprites: SpriteSheetManager
): void {
  const tier: EnemyTier = e.isBoss
    ? 'boss'
    : e.isMiniboss
    ? 'miniboss'
    : e.role === 'elite'
    ? 'elite'
    : 'normal';

  const flipX =
    Math.abs(e.vx) > 4 ? e.vx < 0 : Math.cos(e.targetAngle || 0) < 0;
  const frameIdx = Math.floor(time * (e.isBoss ? 6 : 7) + e.id * 1.3);

  sprites.drawEnemy(
    ctx,
    e.spriteKey,
    e.x,
    e.y,
    e.radius,
    e.hitFlashTimer > 0 ? 'hit' : 'walk',
    frameIdx,
    flipX,
    e.hitFlashTimer > 0,
    e.frostTimer > 0,
    e.burnTimer > 0,
    tier,
    e.isBoss ? (e.spriteKey as BossArchetype) : undefined
  );

  const dims = EnemyScaleManager.getVisualDimensions(e.spriteKey as never, tier);
  const topY = Math.round(e.y - dims.height * 0.5);

  ctx.save();
  // Shield Aura Ring for Shielded Enemies
  if (e.shieldHp > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, Math.max(e.radius + 5, dims.width * 0.48), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp Pixel HP Bar above Sprite
  const bw = e.isBoss ? 86 : e.isMiniboss ? 58 : Math.max(28, Math.round(dims.width * 0.9));
  const bh = e.isBoss ? 7 : 5;
  const bx = Math.round(e.x - bw / 2);
  const by = topY - (e.isBoss ? 14 : 10);
  const hpPct = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));

  ctx.fillStyle = '#090705';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = e.isBoss ? '#f3d078' : e.isMiniboss ? '#c084fc' : '#dc2626';
  ctx.fillRect(bx + 1, by + 1, Math.round((bw - 2) * hpPct), bh - 2);

  if (e.shieldHp > 0) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(bx + 1, by - 2, bw - 2, 2);
  }

  // Boss / Miniboss Name Tag
  if (e.isBoss || e.isMiniboss) {
    ctx.font = e.isBoss ? 'bold 11px monospace' : '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090705';
    ctx.fillText(e.namePt, Math.round(e.x + 1), by - 5);
    ctx.fillStyle = e.isBoss ? '#f3d078' : '#e9d5ff';
    ctx.fillText(e.namePt, Math.round(e.x), by - 6);
  }
  ctx.restore();
}

function drawDungeonPlayer(
  ctx: CanvasRenderingContext2D,
  p: DungeonPlayerState,
  isLocal: boolean,
  time: number,
  playerSprites: PlayerSpriteManager
): void {
  const arch = DUNGEON_ARCHETYPES[p.archetypeId];
  const evo = p.evolutionId ? CLASS_EVOLUTIONS[p.evolutionId] : null;
  const accent = evo ? evo.accentColor : arch.accentColor;

  const moving = Math.hypot(p.vx, p.vy) > 6;
  const frameIdx = moving ? Math.floor(time * 8) % 4 : 0;
  const prevDir = dungeonPlayerFacingDirs.get(p.id) || 'd';
  const dir = resolveFacingDirection(p.vx, p.vy, prevDir, 5);
  dungeonPlayerFacingDirs.set(p.id, dir);
  const berserk = p.stats.hp < p.stats.maxHp * 0.3;
  const invulnBlink = p.invulnTimer > 0 && Math.floor(time * 14) % 2 === 0;

  ctx.save();
  // Evolution Ascended Halo behind player (sized for 52x52 sprites)
  if (evo) {
    const auraR = 29 + Math.sin(time * 5) * 2;
    ctx.strokeStyle = evo.color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Downed revive progress ring
  if (p.downed) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 32, 0, Math.PI * 2);
    ctx.stroke();
    if (p.reviveProgress > 0) {
      ctx.strokeStyle = '#7ac78f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.reviveProgress);
      ctx.stroke();
    }
  }

  // 16-bit Pixel-Art Class & Race Player Sprite (retro alpha pulse when invulnerable)
  if (invulnBlink) {
    ctx.globalAlpha = 0.58;
  }
  playerSprites.drawPlayer(
    ctx,
    p.x,
    p.y,
    p.subjectId,
    p.archetypeId as ClassId,
    berserk,
    frameIdx,
    false,
    false,
    true,
    dir
  );
  ctx.globalAlpha = 1;

  // Equipped Weapon Aim Indicator along facingAngle
  const weaponDist = 26;
  const wx = p.x + Math.cos(p.facingAngle) * weaponDist;
  const wy = p.y + Math.sin(p.facingAngle) * weaponDist;
  ctx.save();
  ctx.translate(Math.round(wx), Math.round(wy));
  ctx.rotate(p.facingAngle);
  ctx.fillStyle = '#090705';
  ctx.fillRect(-5, -3, 11, 6);
  ctx.fillStyle = p.weapon?.color || accent;
  ctx.fillRect(-4, -2, 8, 4);
  ctx.fillStyle = '#fff5e4';
  ctx.fillRect(3, -1, 3, 2);
  ctx.restore();

  // Shield rim
  if (p.stats.shield > 1) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 28, 0, Math.PI * 2);
    ctx.stroke();
  }

  // HP Mini Bar & Nameplate above 52x52 sprite
  const hpPct = Math.max(0, Math.min(1, p.stats.hp / Math.max(1, p.stats.maxHp)));
  ctx.fillStyle = '#090705';
  ctx.fillRect(Math.round(p.x - 16), Math.round(p.y - 32), 32, 4);
  ctx.fillStyle = isLocal ? '#4ade80' : '#38bdf8';
  ctx.fillRect(Math.round(p.x - 15), Math.round(p.y - 31), Math.round(30 * hpPct), 2);

  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#090705';
  ctx.fillText(p.name, Math.round(p.x + 1), Math.round(p.y - 37));
  ctx.fillStyle = isLocal ? '#f3d078' : '#e8dcc8';
  ctx.fillText(p.name, Math.round(p.x), Math.round(p.y - 38));
  ctx.restore();
}
