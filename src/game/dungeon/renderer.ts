import { DUNGEON_ARCHETYPES, CLASS_EVOLUTIONS } from './archetypes';
import { DUNGEON_REGIONS } from './regions';
import {
  DungeonArchetypeId,
  DungeonEnemyState,
  DungeonInteractiveNode,
  DungeonPlayerState,
  DungeonRunSnapshot,
} from './types';

export function renderDungeonSnapshot(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: DungeonRunSnapshot,
  localPlayerId: string
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#070504';
  ctx.fillRect(0, 0, width, height);

  const localPlayer =
    snapshot.players.find((p) => p.id === localPlayerId) || snapshot.players[0];
  const camCenterX = localPlayer ? localPlayer.x : snapshot.roomWidth * 0.5;
  const camCenterY = localPlayer ? localPlayer.y : snapshot.roomHeight * 0.5;

  // Fit room nicely while following player if viewport is smaller than room
  const scale = Math.max(0.75, Math.min(1.2, Math.min(width / 960, height / 640)));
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

  // 1) Room Floor Tiles & Dungeon Stone Walls
  ctx.fillStyle = region.floorColors.base;
  ctx.fillRect(0, 0, rw, rh);

  const tile = 48;
  for (let gx = 32; gx < rw - 32; gx += tile) {
    for (let gy = 32; gy < rh - 32; gy += tile) {
      const checker = ((gx / tile + gy / tile) & 1) === 0;
      ctx.fillStyle = checker ? region.floorColors.tileA : region.floorColors.tileB;
      ctx.fillRect(gx + 1, gy + 1, tile - 2, tile - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      ctx.fillRect(gx + 2, gy + 2, tile - 4, 2);
    }
  }

  // Stone Perimeter Walls
  ctx.strokeStyle = region.floorColors.border;
  ctx.lineWidth = 12;
  ctx.strokeRect(18, 18, rw - 36, rh - 36);
  ctx.strokeStyle = '#050403';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, rw - 48, rh - 48);

  // Subtle decorative runes in floor center
  ctx.strokeStyle = region.floorColors.accent;
  ctx.globalAlpha = 0.14;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rw / 2, rh / 2, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 2) Hazards & Boss Ground Zones
  for (const hz of snapshot.hazards) {
    ctx.save();
    const warming = hz.warmupTimer > 0;
    ctx.globalAlpha = warming ? 0.32 : 0.45;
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

  // 3) Interactive Nodes (Chests, Portals, Shrines, Merchants)
  for (const node of snapshot.interactives) {
    drawInteractiveNode(ctx, node, snapshot.elapsedTime, localPlayer);
  }

  // 4) Enemies + Telegraphs
  for (const e of snapshot.enemies) {
    if (e.telegraphTimer > 0 && e.telegraphMax > 0) {
      drawEnemyTelegraph(ctx, e);
    }
    drawDungeonEnemy(ctx, e);
  }

  // 5) Players (Archetype Silhouettes + Nameplates + Revive Rings)
  for (const p of snapshot.players) {
    if (p.dead) continue;
    drawDungeonPlayer(ctx, p, p.id === localPlayerId, snapshot.elapsedTime);
  }

  // 6) Projectiles
  for (const pr of snapshot.projectiles) {
    ctx.save();
    ctx.fillStyle = pr.color;
    ctx.strokeStyle = '#090705';
    ctx.lineWidth = 2;
    if (pr.kind === 'slash') {
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius, -1.0, 1.0);
      ctx.lineWidth = 8;
      ctx.strokeStyle = pr.color;
      ctx.stroke();
    } else if (pr.kind === 'arrow' || pr.kind === 'dagger') {
      const ang = Math.atan2(pr.vy, pr.vx);
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      ctx.fillRect(-10, -2.5, 20, 5);
      ctx.fillStyle = '#fff5e4';
      ctx.fillRect(6, -1.5, 5, 3);
    } else {
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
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
  const pulse = 1 + Math.sin(time * 4) * 0.08;
  const near = localPlayer ? Math.hypot(localPlayer.x - node.x, localPlayer.y - node.y) <= 72 : false;
  const alreadyUsed = localPlayer ? node.usedByPlayerIds.includes(localPlayer.id) : false;

  ctx.save();
  if (node.kind === 'exit_portal') {
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(139, 92, 246, 0.25)';
    ctx.beginPath();
    ctx.arc(node.x, node.y, 26 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (node.kind === 'chest' || node.kind === 'secret_cache') {
    ctx.fillStyle = alreadyUsed ? '#4d3b2d' : node.rarity === 'mythic' ? '#f3d078' : '#c89d54';
    ctx.strokeStyle = '#090705';
    ctx.lineWidth = 3;
    ctx.fillRect(node.x - 16, node.y - 12, 32, 24);
    ctx.strokeRect(node.x - 16, node.y - 12, 32, 24);
    ctx.fillStyle = '#2b0907';
    ctx.fillRect(node.x - 16, node.y - 2, 32, 4);
  } else if (node.kind === 'ascension_shrine') {
    ctx.fillStyle = '#f3d078';
    ctx.strokeStyle = '#5c1916';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(node.x, node.y - 22);
    ctx.lineTo(node.x + 18, node.y);
    ctx.lineTo(node.x, node.y + 22);
    ctx.lineTo(node.x - 18, node.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle =
      node.kind === 'merchant'
        ? '#38bdf8'
        : node.kind === 'rest_shrine'
        ? '#f97316'
        : '#a855f7';
    ctx.strokeStyle = '#090705';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(node.x, node.y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.font = near ? 'bold 12px monospace' : '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#090705';
  ctx.fillText(node.labelPt, node.x + 1, node.y - 27);
  ctx.fillStyle = near ? '#f3d078' : '#e8dcc8';
  ctx.fillText(node.labelPt, node.x, node.y - 28);
  ctx.restore();
}

function drawEnemyTelegraph(ctx: CanvasRenderingContext2D, e: DungeonEnemyState): void {
  const pct = 1 - e.telegraphTimer / Math.max(0.01, e.telegraphMax);
  ctx.save();
  ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2;
  if (e.telegraphKind === 'line') {
    ctx.translate(e.x, e.y);
    ctx.rotate(e.targetAngle);
    ctx.fillRect(0, -18, 300 * pct, 36);
    ctx.strokeRect(0, -18, 300, 36);
  } else {
    const r = e.role === 'exploder' ? 95 : 135;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r * pct, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDungeonEnemy(ctx: CanvasRenderingContext2D, e: DungeonEnemyState): void {
  ctx.save();
  ctx.fillStyle = e.hitFlashTimer > 0 ? '#fff5e4' : e.color;
  ctx.strokeStyle = '#090705';
  ctx.lineWidth = 3;

  // Distinct geometric silhouettes by role
  if (e.role === 'tank_shield' || e.isBoss) {
    ctx.fillRect(e.x - e.radius, e.y - e.radius, e.radius * 2, e.radius * 2);
    ctx.strokeRect(e.x - e.radius, e.y - e.radius, e.radius * 2, e.radius * 2);
  } else if (e.role === 'ranged' || e.role === 'summoner') {
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - e.radius);
    ctx.lineTo(e.x + e.radius, e.y);
    ctx.lineTo(e.x, e.y + e.radius);
    ctx.lineTo(e.x - e.radius, e.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Boss/Elite Crown & Shield ring
  if (e.shieldHp > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Mini HP bar above enemy
  const bw = Math.max(26, e.radius * 1.8);
  const hpPct = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));
  ctx.fillStyle = '#090705';
  ctx.fillRect(e.x - bw / 2, e.y - e.radius - 10, bw, 5);
  ctx.fillStyle = e.isBoss ? '#f3d078' : '#dc2626';
  ctx.fillRect(e.x - bw / 2 + 1, e.y - e.radius - 9, (bw - 2) * hpPct, 3);
  ctx.restore();
}

function drawDungeonPlayer(
  ctx: CanvasRenderingContext2D,
  p: DungeonPlayerState,
  isLocal: boolean,
  time: number
): void {
  const arch = DUNGEON_ARCHETYPES[p.archetypeId];
  const evo = p.evolutionId ? CLASS_EVOLUTIONS[p.evolutionId] : null;
  const bodyColor = evo ? evo.color : arch.color;
  const accent = evo ? evo.accentColor : arch.accentColor;

  ctx.save();
  if (p.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
    ctx.globalAlpha = 0.65;
  }

  // Downed revive circle
  if (p.downed) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    if (p.reviveProgress > 0) {
      ctx.strokeStyle = '#7ac78f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.reviveProgress);
      ctx.stroke();
    }
  }

  // Distinct Archetype Silhouette + Weapon indicator
  drawArchetypeBody(ctx, p.archetypeId, p.x, p.y, p.radius, bodyColor, accent, Boolean(evo));

  // Aim weapon pointer
  const wx = p.x + Math.cos(p.facingAngle) * (p.radius + 7);
  const wy = p.y + Math.sin(p.facingAngle) * (p.radius + 7);
  ctx.fillStyle = p.weapon?.color || accent;
  ctx.fillRect(wx - 3, wy - 3, 6, 6);

  // Shield rim
  if (p.stats.shield > 1) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Name & HP above player
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#090705';
  ctx.fillText(p.name, p.x + 1, p.y - 23);
  ctx.fillStyle = isLocal ? '#f3d078' : '#e8dcc8';
  ctx.fillText(p.name, p.x, p.y - 24);
  ctx.restore();
}

function drawArchetypeBody(
  ctx: CanvasRenderingContext2D,
  arch: DungeonArchetypeId,
  x: number,
  y: number,
  r: number,
  color: string,
  accent: string,
  evolved: boolean
): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = evolved ? '#fff5e4' : '#090705';
  ctx.lineWidth = 3;

  if (arch === 'warrior') {
    // Broad armored square + shoulder pauldrons
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = accent;
    ctx.fillRect(x - r - 3, y - 5, 5, 10);
    ctx.fillRect(x + r - 2, y - 5, 5, 10);
  } else if (arch === 'mage') {
    // Robed triangle / wizard hood silhouette
    ctx.beginPath();
    ctx.moveTo(x, y - r - 4);
    ctx.lineTo(x + r, y + r);
    ctx.lineTo(x - r, y + r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (arch === 'archer') {
    // Sleek cloak diamond
    ctx.beginPath();
    ctx.moveTo(x, y - r - 2);
    ctx.lineTo(x + r + 2, y);
    ctx.lineTo(x, y + r + 2);
    ctx.lineTo(x - r - 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (arch === 'assassin') {
    // Sharp crouched crescent
    ctx.beginPath();
    ctx.arc(x, y, r - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(x - 6, y - 4, 12, 3);
  } else {
    // Cleric octagonal halo
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 2, r + 3, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
}
