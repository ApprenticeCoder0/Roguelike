import { SpriteBaker } from './spriteBaker';
import { BossTelegraph, ChestTier, EnemyProjectile, HazardZone, ManaOrb, SpellId, SummonKind } from './types';

/**
 * 16-Bit Dark Fantasy Pixel Spell, Chest Tier, Summon, Hazard & Directional Indicator Renderer
 */
export class SpellPixelRenderer {
  private manaSmall: HTMLCanvasElement;
  private manaMedium: HTMLCanvasElement;
  private manaLarge: HTMLCanvasElement;
  private healthOrb: HTMLCanvasElement;
  private shardSprite: HTMLCanvasElement;
  private chestSprites: Record<ChestTier, HTMLCanvasElement>;
  private runeMagnet: HTMLCanvasElement;
  private runeDestruction: HTMLCanvasElement;
  private enemySpore: HTMLCanvasElement;
  private summonSprites: Record<string, HTMLCanvasElement>;
  private projectileSprites = new Map<string, HTMLCanvasElement>();

  constructor() {
    this.manaSmall = SpriteBaker.bake(
      ['..L..', '.LML.', 'LMMMD', '.DMD.', '..D..'],
      { D: '#2d6140', M: '#4e9a67', L: '#a3d9b5' },
      2.6,
      '#090705'
    );
    this.manaMedium = SpriteBaker.bake(
      ['..L..', '.LML.', 'LMMLD', 'LMMMD', '.DMD.', '..D..'],
      { D: '#274863', M: '#4c80a8', L: '#a6cde8' },
      2.8,
      '#090705'
    );
    this.manaLarge = SpriteBaker.bake(
      ['...L...', '..LML..', '.LMWML.', 'LMMWMMD', '.DMMMD.', '..DMD..', '...D...'],
      { D: '#8c6626', M: '#c89d54', L: '#f3d078', W: '#fff5e4' },
      3.0,
      '#090705'
    );

    this.healthOrb = SpriteBaker.bake(
      ['.RR.RR.', 'RWWWRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'],
      { R: '#c43c35', W: '#fff5e4' },
      2.8,
      '#090705'
    );

    this.shardSprite = SpriteBaker.bake(
      ['..W..', '.WLW.', 'WMMMW', '.DMD.', '..D..'],
      { D: '#581c87', M: '#a855f7', L: '#e9d5ff', W: '#fff5e4' },
      2.6,
      '#090705'
    );

    // 4 Distinct Chest Tiers (Common / Rare / Epic / Divine)
    const chestMatrix = [
      '.GGGGGGGG.',
      'GBBBBBBBBG',
      'GGGGGGGGGG',
      'GBBGGGGGBG',
      'GBBGGWGGGB',
      'GBBBBBBBBG',
      '.GGGGGGGG.',
    ];
    this.chestSprites = {
      common: SpriteBaker.bake(chestMatrix, { G: '#8c8376', B: '#4a3321', W: '#e8dcc8' }, 3.2, '#090705'),
      rare: SpriteBaker.bake(chestMatrix, { G: '#60a5fa', B: '#1e3a8a', W: '#e0f2fe' }, 3.4, '#090705'),
      epic: SpriteBaker.bake(chestMatrix, { G: '#f3d078', B: '#581c87', W: '#fdf4ff' }, 3.6, '#090705'),
      divine: SpriteBaker.bake(chestMatrix, { G: '#fff5e4', B: '#c89d54', W: '#fef08a' }, 4.0, '#090705'),
    };

    const runeMatrix = ['..SSSS..', '.SSSSSS.', 'SS.RR.SS', 'SSRRRRSS', 'SS.RR.SS', '.SSSSSS.', '..SSSS..'];
    this.runeMagnet = SpriteBaker.bake(runeMatrix, { S: '#362920', R: '#6b9ac4' }, 3.2, '#090705');
    this.runeDestruction = SpriteBaker.bake(runeMatrix, { S: '#362920', R: '#c43c35' }, 3.2, '#090705');

    this.enemySpore = SpriteBaker.bake(
      ['.MM.', 'MLLM', 'MLDM', '.DD.'],
      { D: '#234229', M: '#5ca372', L: '#c5e8a6' },
      3.0,
      '#090705'
    );

    // Summoned Ally Pixel Sprites (Spirits, Undead, Turrets, Clones, Guardians)
    const spiritMatrix = ['..LL..', '.LWWL.', 'LMMMMM', '.MMMM.', '..DD..'];
    const skelMatrix = ['..WW..', '.WKKW.', '.WWWW.', 'KWWWWK', '.W..W.', '.K..K.'];
    const turretMatrix = ['.GGGG.', 'GSSSSG', 'GDDDDG', '.GGGG.', 'DD..DD'];
    this.summonSprites = {
      fire_spirit_common: SpriteBaker.bake(spiritMatrix, { D: '#9a3412', M: '#f97316', L: '#fed7aa', W: '#fff5e4' }, 3.0, '#090705'),
      fire_spirit_elite: SpriteBaker.bake(spiritMatrix, { D: '#7f1d1d', M: '#ef4444', L: '#fca5a5', W: '#fef08a' }, 3.6, '#090705'),
      fire_spirit_king: SpriteBaker.bake(spiritMatrix, { D: '#b45309', M: '#facc15', L: '#fef08a', W: '#ffffff' }, 4.2, '#090705'),
      stone_spirit_common: SpriteBaker.bake(spiritMatrix, { D: '#44403c', M: '#78716c', L: '#d6d3d1', W: '#fde68a' }, 3.0, '#090705'),
      stone_spirit_elite: SpriteBaker.bake(spiritMatrix, { D: '#292524', M: '#57534e', L: '#a8a29e', W: '#f59e0b' }, 3.6, '#090705'),
      stone_spirit_king: SpriteBaker.bake(spiritMatrix, { D: '#451a03', M: '#c89d54', L: '#f3d078', W: '#ffffff' }, 4.2, '#090705'),
      god_of_spirits: SpriteBaker.bake(spiritMatrix, { D: '#c89d54', M: '#f3d078', L: '#fff5e4', W: '#ffffff' }, 4.8, '#090705'),
      wisp_familiar: SpriteBaker.bake(spiritMatrix, { D: '#581c87', M: '#a855f7', L: '#e9d5ff', W: '#fff5e4' }, 3.2, '#090705'),
      skeleton_warrior: SpriteBaker.bake(skelMatrix, { W: '#e8dcc8', K: '#090705' }, 3.0, '#090705'),
      skeleton_archer: SpriteBaker.bake(skelMatrix, { W: '#a7f3d0', K: '#090705' }, 3.0, '#090705'),
      bone_knight: SpriteBaker.bake(skelMatrix, { W: '#c89d54', K: '#1e1b18' }, 3.7, '#090705'),
      arcane_turret: SpriteBaker.bake(turretMatrix, { G: '#c89d54', S: '#60a5fa', D: '#292524' }, 3.2, '#090705'),
      chronos_clone: SpriteBaker.bake(skelMatrix, { W: '#67e8f9', K: '#0e7490' }, 3.2, '#090705'),
      guardian_sentinel: SpriteBaker.bake(spiritMatrix, { D: '#b45309', M: '#f3d078', L: '#fff5e4', W: '#ffffff' }, 4.2, '#090705'),
    };

    this.bakeProjectileSprites();
  }

  private bakeProjectileSprites(): void {
    const orbMatrix = ['.MM.', 'MLLM', 'MLWM', '.DD.'];
    const bigOrbMatrix = ['..MM..', '.MLLM.', 'MLWWLM', 'MLWWLM', '.DLLD.', '..DD..'];
    const bladeMatrix = ['...W..', '..WLL.', '.WLLM.', 'WLLM..', 'DDD...'];

    this.projectileSprites.set('energy_bolt', SpriteBaker.bake(orbMatrix, { D: '#385773', M: '#6b9ac4', L: '#c8e0f5', W: '#fff5e4' }, 3, '#090705'));
    this.projectileSprites.set('fireball', SpriteBaker.bake(bigOrbMatrix, { D: '#8f2622', M: '#d96b27', L: '#f3d078', W: '#fff5e4' }, 3.2, '#090705'));
    this.projectileSprites.set('demon_equation', SpriteBaker.bake(bigOrbMatrix, { D: '#5c1916', M: '#c43c35', L: '#f3d078', W: '#fff5e4' }, 4.0, '#090705'));
    this.projectileSprites.set('spirit', SpriteBaker.bake(orbMatrix, { D: '#4a3561', M: '#9c6ba6', L: '#d9b8e6', W: '#fff5e4' }, 2.8, '#090705'));
    this.projectileSprites.set('spirit_blade', SpriteBaker.bake(bladeMatrix, { D: '#4a3561', M: '#c89d54', L: '#e8dcc8', W: '#fff5e4' }, 3.6, '#090705'));
    this.projectileSprites.set('phantom_blades', SpriteBaker.bake(bladeMatrix, { D: '#7f1d1d', M: '#f43f5e', L: '#fecdd3', W: '#fff5e4' }, 3.8, '#090705'));
    this.projectileSprites.set('satellite', SpriteBaker.bake(orbMatrix, { D: '#8c6626', M: '#c89d54', L: '#f3d078', W: '#fff5e4' }, 3.2, '#090705'));
    this.projectileSprites.set('solar_core', SpriteBaker.bake(bigOrbMatrix, { D: '#8f2622', M: '#d96b27', L: '#f3d078', W: '#fff5e4' }, 3.8, '#090705'));
  }

  public drawOrb(ctx: CanvasRenderingContext2D, orb: ManaOrb, runTime: number = 0): void {
    let spr = this.manaSmall;
    if (orb.isChest) {
      const tier = orb.chestTier || 'common';
      spr = this.chestSprites[tier] || this.chestSprites.common;
    } else if (orb.isHealth) spr = this.healthOrb;
    else if (orb.isShard) spr = this.shardSprite;
    else if (orb.isRune) {
      spr = orb.runeType === 'destruction' ? this.runeDestruction : this.runeMagnet;
    } else if (orb.type === 'mana_large') spr = this.manaLarge;
    else if (orb.type === 'mana_medium') spr = this.manaMedium;

    const bob = Math.round(Math.sin(orb.pulseTimer * 4) * 3);
    const ix = Math.round(orb.x - spr.width / 2);
    const iy = Math.round(orb.y - spr.height / 2 + bob);

    if (orb.isChest || orb.isRune) {
      // Tier ring highlight under Rare/Epic/Divine chests
      if (orb.isChest && orb.chestTier && orb.chestTier !== 'common') {
        const ringColor =
          orb.chestTier === 'divine' ? '#fff5e4' : orb.chestTier === 'epic' ? '#c084fc' : '#60a5fa';
        const ringSize = Math.round(spr.width + 8 + Math.sin(runTime * 5) * 2);
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(
          Math.round(orb.x - ringSize / 2),
          Math.round(orb.y - ringSize / 2 + bob),
          ringSize,
          ringSize
        );
      }

      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(
        Math.round(orb.x - spr.width * 0.35),
        Math.round(orb.y + spr.height * 0.35),
        Math.round(spr.width * 0.7),
        4
      );
    }

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, ix, iy);
  }

  public drawSummonedAlly(ctx: CanvasRenderingContext2D, kind: SummonKind, x: number, y: number, runTime: number): void {
    const spr = this.summonSprites[kind] || this.summonSprites.fire_spirit_common;
    const bob = Math.round(Math.sin(runTime * 5 + x * 0.05) * 2);
    const ix = Math.round(x - spr.width / 2);
    const iy = Math.round(y - spr.height / 2 + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(Math.round(x - spr.width * 0.3), Math.round(y + spr.height * 0.35), Math.round(spr.width * 0.6), 4);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, ix, iy);
  }

  public drawBossTelegraph(ctx: CanvasRenderingContext2D, t: BossTelegraph): void {
    const progress = Math.max(0, Math.min(1, 1 - t.timer / (t.maxTimer || 1)));
    const ix = Math.round(t.x);
    const iy = Math.round(t.y);

    if (t.type === 'CIRCLE') {
      const r = Math.round(t.radius || 48);
      ctx.save();
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ix, iy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = t.color;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.arc(ix, iy, Math.max(4, Math.round(r * progress)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (t.type === 'RING') {
      const r = Math.round((t.radius || 120) * progress);
      ctx.save();
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ix, iy, Math.max(6, r), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (t.type === 'LINE') {
      const len = Math.round(t.length || 360);
      const w = Math.round(t.width || 24);
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(t.angle || 0);
      ctx.fillStyle = t.color;
      ctx.globalAlpha = 0.2 + progress * 0.28;
      ctx.fillRect(0, -Math.round(w / 2), Math.round(len * progress), w);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#f3d078';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, -Math.round(w / 2), len, w);
      ctx.restore();
    }
  }

  public drawHazardZone(ctx: CanvasRenderingContext2D, hz: HazardZone, runTime: number): void {
    const ix = Math.round(hz.x);
    const iy = Math.round(hz.y);
    const r = Math.round(hz.radius);
    const isWarning = hz.warmupTimer > 0;
    const ratio = Math.max(0.05, Math.min(1, hz.life / (hz.maxLife || 1)));

    if (hz.kind === 'shockwave') {
      const curR = Math.max(10, Math.round((hz.maxRadius || r + 70) * (1 - ratio)));
      ctx.save();
      ctx.strokeStyle = hz.color || '#90e0ef';
      ctx.lineWidth = Math.max(2, Math.round(10 * ratio));
      ctx.beginPath();
      ctx.arc(ix, iy, curR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (hz.kind === 'eruption') {
      const sz = Math.max(6, Math.round(r * 1.15 * ratio));
      ctx.fillStyle = '#090705';
      ctx.fillRect(ix - sz - 2, iy - sz - 2, (sz + 2) * 2, (sz + 2) * 2);
      ctx.fillStyle = hz.color || '#f27d24';
      ctx.fillRect(ix - sz, iy - sz, sz * 2, sz * 2);
      ctx.fillStyle = '#fff5e4';
      const core = Math.max(3, Math.round(sz * 0.45));
      ctx.fillRect(ix - core, iy - core, core * 2, core * 2);
      return;
    }

    if (hz.kind === 'black_hole') {
      const pullR = Math.round(r);
      const innerR = Math.max(10, Math.round(r * 0.42 * ratio + 8));
      ctx.save();
      ctx.fillStyle = 'rgba(88, 28, 135, 0.34)';
      ctx.beginPath();
      ctx.arc(ix, iy, pullR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d957c8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ix, iy, Math.round(pullR * ratio), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#090705';
      ctx.fillRect(ix - innerR, iy - innerR, innerR * 2, innerR * 2);
      ctx.strokeStyle = '#fff5e4';
      ctx.lineWidth = 2;
      ctx.strokeRect(ix - innerR, iy - innerR, innerR * 2, innerR * 2);
      ctx.restore();
      return;
    }

    if (hz.kind === 'blood_siphon') {
      const w = Math.max(10, Math.round(r * 1.3 * ratio));
      const h = 210;
      ctx.save();
      ctx.fillStyle = 'rgba(184, 37, 53, 0.45)';
      ctx.fillRect(ix - Math.round(w / 2) - 4, iy - h, w + 8, h);
      ctx.fillStyle = '#ff5c6c';
      ctx.fillRect(ix - Math.round(w / 4), iy - h, Math.max(4, Math.round(w / 2)), h);
      ctx.strokeStyle = '#fff5e4';
      ctx.lineWidth = 2;
      ctx.strokeRect(ix - r, iy - 10, r * 2, 20);
      ctx.restore();
      return;
    }

    let fill = 'rgba(132, 204, 22, 0.24)';
    let border = hz.color || '#84cc16';
    if (hz.kind === 'electric_zone' || hz.kind === 'lightning_telegraph') {
      fill = isWarning ? 'rgba(250, 204, 21, 0.16)' : 'rgba(250, 204, 21, 0.32)';
      border = hz.color || '#facc15';
    } else if (hz.kind === 'cursed_zone') {
      fill = 'rgba(52, 211, 153, 0.22)';
      border = hz.color || '#34d399';
    } else if (hz.kind === 'fire_patch' || hz.kind === 'slam_telegraph') {
      fill = isWarning ? 'rgba(239, 68, 68, 0.18)' : 'rgba(249, 115, 22, 0.32)';
      border = hz.color || '#ef4444';
    } else if (hz.kind === 'egg_zone') {
      fill = 'rgba(163, 230, 53, 0.25)';
      border = '#d946ef';
    } else if (hz.kind === 'web_snare') {
      fill = 'rgba(232, 224, 240, 0.16)';
      border = '#6ce856';
    } else if (hz.kind === 'slow_field') {
      fill = 'rgba(88, 196, 214, 0.22)';
      border = '#58c4d6';
    } else if (hz.kind === 'ice_prison') {
      fill = 'rgba(144, 224, 239, 0.25)';
      border = '#90e0ef';
    }

    ctx.fillStyle = fill;
    ctx.fillRect(ix - r, iy - r, r * 2, r * 2);
    ctx.strokeStyle = border;
    ctx.lineWidth = isWarning ? 2 : 3;
    ctx.strokeRect(ix - r, iy - r, r * 2, r * 2);

    if (hz.kind === 'web_snare') {
      ctx.strokeStyle = '#e8e0f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ix - r, iy - r);
      ctx.lineTo(ix + r, iy + r);
      ctx.moveTo(ix + r, iy - r);
      ctx.lineTo(ix - r, iy + r);
      ctx.stroke();
    }

    if (isWarning) {
      const pulse = Math.round(Math.abs(Math.sin(runTime * 12)) * r);
      ctx.strokeStyle = '#fff5e4';
      ctx.lineWidth = 2;
      ctx.strokeRect(ix - pulse, iy - pulse, pulse * 2, pulse * 2);
    }
  }

  public drawEnemyProjectile(ctx: CanvasRenderingContext2D, ep: EnemyProjectile, runTime: number): void {
    const ix = Math.round(ep.x);
    const iy = Math.round(ep.y);
    const col = ep.color || '#d946ef';
    const core = ep.coreColor || '#fff5e4';

    if (ep.kind === 'crescent') {
      const ang = Math.atan2(ep.vy, ep.vx);
      const size = Math.max(12, ep.radius * 1.35);
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, size, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.arc(-size * 0.35, 0, size * 0.85, Math.PI * 0.42, -Math.PI * 0.42, true);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(size * 0.08, 0, size * 0.72, -Math.PI * 0.38, Math.PI * 0.38);
      ctx.arc(-size * 0.18, 0, size * 0.62, Math.PI * 0.35, -Math.PI * 0.35, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    if (ep.behavior === 'boomerang' || ep.kind === 'scythe') {
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(runTime * 14 + ep.life * 6);
      ctx.fillStyle = '#090705';
      ctx.fillRect(-12, -5, 24, 10);
      ctx.fillStyle = col;
      ctx.fillRect(-10, -4, 20, 8);
      ctx.fillStyle = core;
      ctx.fillRect(-8, -4, 16, 3);
      ctx.restore();
      return;
    }

    if (ep.behavior === 'homing') {
      ctx.save();
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(ix, iy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#090705';
      ctx.fillRect(ix - 7, iy - 7, 14, 14);
      ctx.fillStyle = col;
      ctx.fillRect(ix - 5, iy - 5, 10, 10);
      ctx.fillStyle = core;
      ctx.fillRect(ix - 2, iy - 2, 4, 4);
      ctx.restore();
      return;
    }

    if (ep.color) {
      ctx.fillStyle = '#090705';
      ctx.fillRect(ix - 7, iy - 7, 14, 14);
      ctx.fillStyle = col;
      ctx.fillRect(ix - 5, iy - 5, 10, 10);
      ctx.fillStyle = core;
      ctx.fillRect(ix - 2, iy - 2, 4, 4);
      return;
    }

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      this.enemySpore,
      Math.round(ep.x - this.enemySpore.width / 2),
      Math.round(ep.y - this.enemySpore.height / 2)
    );
  }

  public drawEnemySpore(ctx: CanvasRenderingContext2D, x: number, y: number, color?: string): void {
    if (color) {
      const ix = Math.round(x);
      const iy = Math.round(y);
      ctx.fillStyle = '#090705';
      ctx.fillRect(ix - 6, iy - 6, 12, 12);
      ctx.fillStyle = color;
      ctx.fillRect(ix - 4, iy - 4, 8, 8);
      ctx.fillStyle = '#fff5e4';
      ctx.fillRect(ix - 2, iy - 2, 4, 4);
      return;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      this.enemySpore,
      Math.round(x - this.enemySpore.width / 2),
      Math.round(y - this.enemySpore.height / 2)
    );
  }

  public drawProjectile(
    ctx: CanvasRenderingContext2D,
    spellId: SpellId,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    color: string
  ): void {
    const spr = this.projectileSprites.get(spellId);
    const ix = Math.round(x);
    const iy = Math.round(y);

    if (spr) {
      const targetDim = Math.max(spr.width, Math.round(radius * 2.1));
      ctx.save();
      ctx.translate(ix, iy);
      if (spellId === 'spirit_blade' || spellId === 'phantom_blades') {
        ctx.rotate(Math.atan2(vy, vx) + Math.PI / 4);
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, -Math.round(targetDim / 2), -Math.round(targetDim / 2), targetDim, targetDim);
      ctx.restore();
      return;
    }

    const size = Math.max(8, Math.round(radius * 1.6));
    const half = Math.round(size / 2);
    ctx.fillStyle = '#090705';
    ctx.fillRect(ix - half - 2, iy - half - 2, size + 4, size + 4);
    ctx.fillStyle = color;
    ctx.fillRect(ix - half, iy - half, size, size);
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(ix - Math.round(half / 2), iy - Math.round(half / 2), Math.max(3, half), Math.max(3, half));
  }

  public drawSatellite(ctx: CanvasRenderingContext2D, isSolar: boolean, x: number, y: number, radius: number): void {
    const spr = this.projectileSprites.get(isSolar ? 'solar_core' : 'satellite');
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (spr) {
      const dim = Math.max(spr.width, Math.round(radius * 2.2));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, ix - Math.round(dim / 2), iy - Math.round(dim / 2), dim, dim);
    } else {
      ctx.fillStyle = isSolar ? '#d96b27' : '#c89d54';
      ctx.fillRect(ix - 8, iy - 8, 16, 16);
      ctx.fillStyle = '#fff5e4';
      ctx.fillRect(ix - 4, iy - 4, 8, 8);
    }
  }

  public drawMagicCircle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, runTime: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const rot = runTime * 0.3;
    const p = 3;
    const steps = 28;
    ctx.fillStyle = 'rgba(200, 157, 84, 0.55)';
    for (let i = 0; i < steps; i++) {
      const a = rot + (i / steps) * Math.PI * 2;
      const rx = Math.round((ix + Math.cos(a) * radius) / p) * p;
      const ry = Math.round((iy + Math.sin(a) * radius) / p) * p;
      ctx.fillRect(rx, ry, p * 2, p * 2);
      if (i % 2 === 0) {
        const irx = Math.round((ix + Math.cos(-a) * radius * 0.62) / p) * p;
        const iry = Math.round((iy + Math.sin(-a) * radius * 0.62) / p) * p;
        ctx.fillStyle = 'rgba(243, 208, 120, 0.45)';
        ctx.fillRect(irx, iry, p * 2, p * 2);
        ctx.fillStyle = 'rgba(200, 157, 84, 0.55)';
      }
    }
  }

  public drawVoidZone(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, runTime: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const core = Math.round(radius * 0.45);
    const outer = Math.round(radius * 0.82);

    ctx.fillStyle = 'rgba(45, 27, 54, 0.45)';
    ctx.fillRect(ix - outer, iy - outer, outer * 2, outer * 2);
    ctx.fillStyle = '#090705';
    ctx.fillRect(ix - core, iy - core, core * 2, core * 2);
    ctx.strokeStyle = '#9c6ba6';
    ctx.lineWidth = 3;
    ctx.strokeRect(ix - core, iy - core, core * 2, core * 2);

    for (let i = 0; i < 8; i++) {
      const a = -runTime * 3 + (i / 8) * Math.PI * 2;
      const d = core + ((i % 3) + 1) * (radius * 0.16);
      const dx = Math.round(ix + Math.cos(a) * d);
      const dy = Math.round(iy + Math.sin(a) * d);
      ctx.fillStyle = i % 2 === 0 ? '#c89d54' : '#c793d1';
      ctx.fillRect(dx - 3, dy - 3, 6, 6);
    }
  }

  public drawFlameCone(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    angle: number,
    coneAngle: number,
    runTime: number
  ): void {
    const startA = angle - coneAngle / 2;
    const p = 6;
    const rows = 5;
    for (let r = 1; r <= rows; r++) {
      const dist = (r / rows) * radius;
      const count = 3 + r * 2;
      for (let c = 0; c < count; c++) {
        const t = count > 1 ? c / (count - 1) : 0.5;
        const jitter = Math.sin(runTime * 18 + r * 3 + c * 5) * 0.08;
        const a = startA + t * coneAngle + jitter;
        const fx = Math.round((x + Math.cos(a) * dist) / p) * p;
        const fy = Math.round((y + Math.sin(a) * dist) / p) * p;
        const color = r <= 2 ? '#fff5e4' : r === 3 ? '#f3d078' : r === 4 ? '#d96b27' : '#8f2622';
        ctx.fillStyle = '#090705';
        ctx.fillRect(fx - 2, fy - 2, p + 4, p + 4);
        ctx.fillStyle = color;
        ctx.fillRect(fx, fy, p + 1, p + 1);
      }
    }
  }

  public drawCyclone(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    isFrost: boolean,
    runTime: number
  ): void {
    const rot = runTime * (isFrost ? 5.2 : 4.2);
    const p = 4;
    for (let arm = 0; arm < 3; arm++) {
      const armOffset = (arm * Math.PI * 2) / 3 + rot;
      for (let s = 1; s <= 10; s++) {
        const t = s / 10;
        const theta = t * Math.PI * 2.8 + armOffset;
        const r = t * radius;
        const px = Math.round((x + Math.cos(theta) * r) / p) * p;
        const py = Math.round((y + Math.sin(theta) * r) / p) * p;
        ctx.fillStyle = isFrost ? (s % 2 === 0 ? '#a6cde8' : '#e8dcc8') : (s % 2 === 0 ? '#e8dcc8' : '#9e8f7a');
        ctx.fillRect(px, py, p + 1, p + 1);
      }
    }
  }

  public drawLightning(
    ctx: CanvasRenderingContext2D,
    segments: { x: number; y: number }[],
    color: string
  ): void {
    if (segments.length < 2) return;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';

    ctx.strokeStyle = '#090705';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(Math.round(segments[0].x), Math.round(segments[0].y));
    for (let i = 1; i < segments.length; i++) {
      ctx.lineTo(Math.round(segments[i].x), Math.round(segments[i].y));
    }
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = '#fff5e4';
    ctx.lineWidth = 2;
    ctx.stroke();

    const last = segments[segments.length - 1];
    const lx = Math.round(last.x);
    const ly = Math.round(last.y);
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(lx - 8, ly - 2, 16, 4);
    ctx.fillRect(lx - 2, ly - 8, 4, 16);
  }

  /**
   * Renders a crisp pixel-art directional arrow on viewport edges pointing to the nearest off-screen chest.
   */
  public drawChestIndicatorArrow(
    ctx: CanvasRenderingContext2D,
    screenW: number,
    screenH: number,
    angle: number,
    distancePx: number,
    tier: ChestTier,
    totalOffscreenChests: number
  ): void {
    const padX = Math.max(80, Math.min(120, screenW * 0.14));
    const padY = Math.max(96, Math.min(130, screenH * 0.18));
    const cx = screenW / 2;
    const cy = screenH / 2;

    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);

    // Clamp onto inner screen rectangle boundary (safe margin from HUD)
    const maxRx = Math.max(40, cx - padX);
    const maxRy = Math.max(40, cy - padY);
    const tx = dirX !== 0 ? maxRx / Math.abs(dirX) : Infinity;
    const ty = dirY !== 0 ? maxRy / Math.abs(dirY) : Infinity;
    const t = Math.min(tx, ty);

    const ax = Math.round(cx + dirX * t);
    const ay = Math.round(cy + dirY * t);

    const tierColor =
      tier === 'divine'
        ? '#fff5e4'
        : tier === 'epic'
        ? '#c084fc'
        : tier === 'rare'
        ? '#60a5fa'
        : '#f3d078';

    ctx.save();
    ctx.translate(ax, ay);

    // Mini chest plaque badge
    ctx.fillStyle = '#090705';
    ctx.fillRect(-18, -18, 36, 36);
    ctx.strokeStyle = tierColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(-16, -16, 32, 32);

    // Draw scaled mini chest icon centered inside badge
    const miniSpr = this.chestSprites[tier] || this.chestSprites.common;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(miniSpr, -11, -9, 22, 18);

    // Pixel directional triangle pointer rotated toward target chest
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = '#090705';
    ctx.beginPath();
    ctx.moveTo(31, 0);
    ctx.lineTo(18, -9);
    ctx.lineTo(18, 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = tierColor;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(19, -6);
    ctx.lineTo(19, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Distance + count tag below badge
    const distMeters = Math.max(1, Math.round(distancePx / 16));
    const label = totalOffscreenChests > 1 ? `${distMeters}m (+${totalOffscreenChests - 1})` : `${distMeters}m`;
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090705';
    ctx.fillText(label, 1, 29);
    ctx.fillStyle = tierColor;
    ctx.fillText(label, 0, 28);

    ctx.restore();
  }
}
