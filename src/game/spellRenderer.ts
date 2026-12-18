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
    const scytheMatrix = ['.WWWW.', 'WLLLMD', 'WLMM.D', '.DM...', 'D.....'];
    const lanceMatrix = ['....WW', '..WWLL', 'WWLLMD', '.DDMM.', 'DD....'];
    const crystalMatrix = ['..W..', '.WLW.', 'WLMLW', '.DMD.', '..D..'];
    const astralMatrix = ['..LL..', '.LWWL.', 'LMMWML', 'DMMWMD', '.DMMD.', '..DD..'];

    this.projectileSprites.set('energy_bolt', SpriteBaker.bake(orbMatrix, { D: '#385773', M: '#6b9ac4', L: '#c8e0f5', W: '#fff5e4' }, 3, '#090705'));
    this.projectileSprites.set('fireball', SpriteBaker.bake(bigOrbMatrix, { D: '#8f2622', M: '#d96b27', L: '#f3d078', W: '#fff5e4' }, 3.2, '#090705'));
    this.projectileSprites.set('demon_equation', SpriteBaker.bake(bigOrbMatrix, { D: '#5c1916', M: '#c43c35', L: '#f3d078', W: '#fff5e4' }, 4.0, '#090705'));
    this.projectileSprites.set('spirit', SpriteBaker.bake(orbMatrix, { D: '#4a3561', M: '#9c6ba6', L: '#d9b8e6', W: '#fff5e4' }, 2.8, '#090705'));
    this.projectileSprites.set('spirit_blade', SpriteBaker.bake(bladeMatrix, { D: '#4a3561', M: '#c89d54', L: '#e8dcc8', W: '#fff5e4' }, 3.6, '#090705'));
    this.projectileSprites.set('phantom_blades', SpriteBaker.bake(bladeMatrix, { D: '#7f1d1d', M: '#f43f5e', L: '#fecdd3', W: '#fff5e4' }, 3.8, '#090705'));
    this.projectileSprites.set('satellite', SpriteBaker.bake(orbMatrix, { D: '#8c6626', M: '#c89d54', L: '#f3d078', W: '#fff5e4' }, 3.2, '#090705'));
    this.projectileSprites.set('solar_core', SpriteBaker.bake(bigOrbMatrix, { D: '#8f2622', M: '#d96b27', L: '#f3d078', W: '#fff5e4' }, 3.8, '#090705'));

    // New Fusion & Reworked Spell Sprites
    this.projectileSprites.set('railgun', SpriteBaker.bake(lanceMatrix, { D: '#0369a1', M: '#38bdf8', L: '#fde047', W: '#ffffff' }, 3.8, '#090705'));
    this.projectileSprites.set('judgment_blades', SpriteBaker.bake(bladeMatrix, { D: '#9f1239', M: '#fb7185', L: '#fde68a', W: '#ffffff' }, 4.0, '#090705'));
    this.projectileSprites.set('crimson_scythe', SpriteBaker.bake(scytheMatrix, { D: '#7f1d1d', M: '#ef4444', L: '#e879f9', W: '#fff5e4' }, 4.0, '#090705'));
    this.projectileSprites.set('paradox_echo', SpriteBaker.bake(crystalMatrix, { D: '#0e7490', M: '#38bdf8', L: '#67e8f9', W: '#fff5e4' }, 3.8, '#090705'));
    this.projectileSprites.set('astral_orbit', SpriteBaker.bake(astralMatrix, { D: '#581c87', M: '#c084fc', L: '#f3d078', W: '#fff5e4' }, 3.6, '#090705'));
    this.projectileSprites.set('tempest_lance', SpriteBaker.bake(lanceMatrix, { D: '#0284c7', M: '#38bdf8', L: '#fef08a', W: '#ffffff' }, 4.0, '#090705'));
    this.projectileSprites.set('frenzy', SpriteBaker.bake(bladeMatrix, { D: '#0891b2', M: '#67e8f9', L: '#e0f2fe', W: '#ffffff' }, 3.8, '#090705'));
    this.projectileSprites.set('lightning_breath', SpriteBaker.bake(bigOrbMatrix, { D: '#0369a1', M: '#38bdf8', L: '#facc15', W: '#ffffff' }, 3.6, '#090705'));
    this.projectileSprites.set('celestial_ray', SpriteBaker.bake(crystalMatrix, { D: '#b45309', M: '#f59e0b', L: '#fef08a', W: '#ffffff' }, 3.8, '#090705'));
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
    const imminent = progress > 0.75;
    const ix = Math.round(t.x);
    const iy = Math.round(t.y);

    if (t.type === 'CIRCLE') {
      const r = Math.round(t.radius || 48);
      ctx.save();
      ctx.strokeStyle = imminent ? '#fff5e4' : t.color;
      ctx.lineWidth = imminent ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc(ix, iy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = t.color;
      ctx.globalAlpha = imminent ? 0.22 : 0.16;
      ctx.beginPath();
      ctx.arc(ix, iy, Math.max(4, Math.round(r * progress)), 0, Math.PI * 2);
      ctx.fill();

      // Inner target reticle hairline
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ix, iy, Math.max(4, Math.round(r * progress)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (t.type === 'RING') {
      const maxR = Math.round(t.radius || 120);
      const r = Math.round(maxR * progress);
      ctx.save();
      ctx.strokeStyle = t.color;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ix, iy, maxR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = imminent ? '#fff5e4' : t.color;
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = imminent ? 4.5 : 3.5;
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
      ctx.globalAlpha = 0.14 + progress * 0.18;
      ctx.fillRect(0, -Math.round(w / 2), Math.round(len * progress), w);
      ctx.globalAlpha = imminent ? 0.98 : 0.85;
      ctx.strokeStyle = imminent ? '#fff5e4' : '#f3d078';
      ctx.lineWidth = imminent ? 2.5 : 2;
      ctx.strokeRect(0, -Math.round(w / 2), len, w);
      ctx.restore();
    } else if (t.type === 'CONE') {
      const r = Math.round(t.radius || 260);
      const ang = t.angle || 0;
      const spread = t.coneSpread || 0.72;
      ctx.save();
      ctx.translate(ix, iy);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, Math.max(12, Math.round(r * progress)), ang - spread / 2, ang + spread / 2);
      ctx.closePath();
      ctx.fillStyle = t.color;
      ctx.globalAlpha = 0.16 + progress * 0.16;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, ang - spread / 2, ang + spread / 2);
      ctx.closePath();
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = imminent ? '#fff5e4' : t.color;
      ctx.lineWidth = imminent ? 3 : 2;
      ctx.stroke();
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

  private drawFourPointRunicSparkle(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    armLen: number,
    rot: number,
    color: string,
    coreColor: string = '#fff5e4'
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.fillRect(-armLen, -1, armLen * 2, 2);
    ctx.fillRect(-1, -armLen, 2, armLen * 2);
    ctx.fillStyle = coreColor;
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }

  public drawProjectile(
    ctx: CanvasRenderingContext2D,
    spellId: SpellId,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    color: string,
    glowColor: string = color,
    runTime: number = 0
  ): void {
    const spr = this.projectileSprites.get(spellId);
    const ix = Math.round(x);
    const iy = Math.round(y);
    const speed = Math.hypot(vx, vy);

    // Directional glowing afterimage trail opposite velocity vector (zero allocation)
    if (speed > 20) {
      const nx = -vx / speed;
      const ny = -vy / speed;
      for (let t = 1; t <= 4; t++) {
        const dist = t * Math.max(4, radius * 0.65);
        const tx = Math.round(ix + nx * dist);
        const ty = Math.round(iy + ny * dist);
        const ts = Math.max(3, Math.round(radius * (1.25 - t * 0.22)));
        const th = Math.round(ts / 2);
        ctx.globalAlpha = 0.42 - t * 0.085;
        ctx.fillStyle = glowColor;
        ctx.fillRect(tx - th, ty - th, ts, ts);
      }
      ctx.globalAlpha = 1;
    }

    if (spr) {
      const targetDim = Math.max(spr.width, Math.round(radius * 2.15));
      const half = Math.round(targetDim / 2);
      ctx.save();
      ctx.translate(ix, iy);

      // Subtle glowing aura halo for large/fused projectiles
      if (targetDim >= 18) {
        ctx.globalAlpha = 0.28 + Math.sin(runTime * 10 + ix * 0.03) * 0.08;
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.arc(0, 0, Math.round(targetDim * 0.56), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (
        spellId === 'spirit_blade' ||
        spellId === 'phantom_blades' ||
        spellId === 'judgment_blades' ||
        spellId === 'railgun' ||
        spellId === 'tempest_lance' ||
        spellId === 'frenzy'
      ) {
        ctx.rotate(Math.atan2(vy, vx) + Math.PI / 4);
      } else if (spellId === 'crimson_scythe') {
        ctx.rotate(runTime * 15 + ix * 0.02);
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, -half, -half, targetDim, targetDim);
      ctx.restore();
      return;
    }

    const size = Math.max(8, Math.round(radius * 1.6));
    const half = Math.round(size / 2);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = glowColor;
    ctx.fillRect(ix - half - 4, iy - half - 4, size + 8, size + 8);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#090705';
    ctx.fillRect(ix - half - 2, iy - half - 2, size + 4, size + 4);
    ctx.fillStyle = color;
    ctx.fillRect(ix - half, iy - half, size, size);
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(ix - Math.round(half / 2), iy - Math.round(half / 2), Math.max(3, half), Math.max(3, half));
  }

  public drawSatellite(
    ctx: CanvasRenderingContext2D,
    isSolar: boolean,
    x: number,
    y: number,
    radius: number,
    runTime: number = 0,
    spellId?: SpellId,
    cosmeticTint?: { primary: string; secondary: string; glow: string } | null
  ): void {
    const key = spellId === 'astral_orbit' ? 'astral_orbit' : isSolar ? 'solar_core' : 'satellite';
    const spr = this.projectileSprites.get(key);
    const ix = Math.round(x);
    const iy = Math.round(y);
    const dim = spr ? Math.max(spr.width, Math.round(radius * 2.25)) : Math.max(16, Math.round(radius * 2.2));

    // Outer pulsing energy halo + rotating 4-point runic star
    const pulse = 1 + Math.sin(runTime * 8 + x * 0.04) * 0.14;
    const haloColor =
      cosmeticTint?.glow ||
      (spellId === 'astral_orbit' ? '#c084fc' : isSolar ? '#ef4444' : '#f3d078');
    const starColor =
      cosmeticTint?.secondary ||
      (spellId === 'astral_orbit' ? '#f3d078' : isSolar ? '#fef08a' : '#fff5e4');
    ctx.save();
    ctx.globalAlpha = cosmeticTint ? 0.45 : 0.34;
    ctx.fillStyle = haloColor;
    ctx.beginPath();
    ctx.arc(ix, iy, Math.round(dim * 0.68 * pulse), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.92;
    this.drawFourPointRunicSparkle(
      ctx,
      ix,
      iy,
      Math.round(dim * 0.74),
      runTime * (spellId === 'astral_orbit' ? 3.8 : 2.6),
      starColor
    );
    ctx.restore();

    if (spr) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, ix - Math.round(dim / 2), iy - Math.round(dim / 2), dim, dim);
      if (cosmeticTint) {
        ctx.save();
        ctx.strokeStyle = cosmeticTint.primary;
        ctx.lineWidth = 2;
        ctx.strokeRect(ix - Math.round(dim * 0.42), iy - Math.round(dim * 0.42), Math.round(dim * 0.84), Math.round(dim * 0.84));
        ctx.restore();
      }
    } else {
      ctx.fillStyle = cosmeticTint?.primary || (spellId === 'astral_orbit' ? '#c084fc' : isSolar ? '#d96b27' : '#c89d54');
      ctx.fillRect(ix - 8, iy - 8, 16, 16);
      ctx.fillStyle = cosmeticTint?.secondary || '#fff5e4';
      ctx.fillRect(ix - 4, iy - 4, 8, 8);
    }
  }

  public drawMagicCircle(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    runTime: number,
    primaryColor: string = 'rgba(200, 157, 84, 0.72)',
    secondaryColor: string = 'rgba(243, 208, 120, 0.58)',
    spellId?: SpellId
  ): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const rot = runTime * (spellId === 'chrono_overload' ? 0.95 : spellId === 'seraphic_halo' ? 0.65 : 0.4);
    const p = 3;
    const steps = 32;
    const isChrono = spellId === 'chrono_overload';
    const isSeraph = spellId === 'seraphic_halo';
    const outerCol = isChrono ? 'rgba(103, 232, 249, 0.72)' : isSeraph ? 'rgba(255, 245, 228, 0.78)' : primaryColor;
    const innerCol = isChrono ? 'rgba(250, 204, 21, 0.68)' : isSeraph ? 'rgba(245, 158, 11, 0.72)' : secondaryColor;

    // Subtle sacred floor aura
    ctx.save();
    ctx.globalAlpha = 0.14 + Math.sin(runTime * 4) * 0.04;
    ctx.fillStyle = isChrono ? '#06b6d4' : isSeraph ? '#f59e0b' : '#eab308';
    ctx.beginPath();
    ctx.arc(ix, iy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Counter-rotating dual runic pixel rings
    for (let i = 0; i < steps; i++) {
      const a = rot + (i / steps) * Math.PI * 2;
      const rx = Math.round((ix + Math.cos(a) * radius) / p) * p;
      const ry = Math.round((iy + Math.sin(a) * radius) / p) * p;
      ctx.fillStyle = i % 4 === 0 ? innerCol : outerCol;
      ctx.fillRect(rx - 2, ry - 2, i % 4 === 0 ? p * 2 + 2 : p * 2, i % 4 === 0 ? p * 2 + 2 : p * 2);

      if (i % 2 === 0) {
        const irx = Math.round((ix + Math.cos(-a * 1.4) * radius * 0.64) / p) * p;
        const iry = Math.round((iy + Math.sin(-a * 1.4) * radius * 0.64) / p) * p;
        ctx.fillStyle = innerCol;
        ctx.fillRect(irx - 2, iry - 2, p * 2, p * 2);
      }
    }

    // Inscribed sacred polygon (rotating square + diamond)
    ctx.strokeStyle = innerCol;
    ctx.lineWidth = 2;
    for (let k = 0; k < 2; k++) {
      const baseRot = (k === 0 ? rot : -rot) + (k * Math.PI) / 4;
      ctx.beginPath();
      for (let v = 0; v <= 4; v++) {
        const va = baseRot + (v * Math.PI) / 2;
        const vx = ix + Math.cos(va) * radius * 0.78;
        const vy = iy + Math.sin(va) * radius * 0.78;
        if (v === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }

    // Rotating 4-point runic stars at cardinal vertices
    if (isChrono || isSeraph) {
      for (let v = 0; v < 4; v++) {
        const va = rot + (v * Math.PI) / 2;
        this.drawFourPointRunicSparkle(
          ctx,
          Math.round(ix + Math.cos(va) * radius),
          Math.round(iy + Math.sin(va) * radius),
          7,
          runTime * 3,
          isChrono ? '#67e8f9' : '#fff5e4',
          isChrono ? '#facc15' : '#f59e0b'
        );
      }
    }
    ctx.restore();
  }

  public drawVoidZone(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    runTime: number,
    primaryColor: string = '#9c6ba6',
    glowColor: string = '#c89d54',
    spellId?: SpellId
  ): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const pulse = 1 + Math.sin(runTime * 7) * 0.08;
    const core = Math.round(radius * 0.38 * pulse);
    const outer = Math.round(radius * 0.92);

    const isSupernova = spellId === 'supernova';
    const isZero = spellId === 'zero_singularity';
    const isTide = spellId === 'abyssal_tide';

    ctx.save();
    ctx.fillStyle = isSupernova
      ? 'rgba(255, 107, 53, 0.24)'
      : isZero
      ? 'rgba(56, 189, 248, 0.22)'
      : isTide
      ? 'rgba(6, 182, 212, 0.22)'
      : 'rgba(88, 28, 135, 0.34)';
    ctx.beginPath();
    ctx.arc(ix, iy, outer, 0, Math.PI * 2);
    ctx.fill();

    // Outer counter-rotating horizon ring
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ix, iy, Math.round(radius * 0.78), 0, Math.PI * 2);
    ctx.stroke();

    // Central singularity core
    ctx.fillStyle = isSupernova ? '#fff5e4' : '#090705';
    ctx.fillRect(ix - core, iy - core, core * 2, core * 2);
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(ix - core, iy - core, core * 2, core * 2);

    if (isSupernova) {
      ctx.fillStyle = '#ff6b35';
      const innerFlare = Math.max(4, Math.round(core * 0.55));
      ctx.fillRect(ix - innerFlare, iy - innerFlare, innerFlare * 2, innerFlare * 2);
    }

    // Swirling runic debris nodes
    for (let i = 0; i < 12; i++) {
      const a = -runTime * 3.4 + (i / 12) * Math.PI * 2;
      const d = core + ((i % 3) + 1) * (radius * 0.16);
      const dx = Math.round(ix + Math.cos(a) * d);
      const dy = Math.round(iy + Math.sin(a) * d);
      ctx.fillStyle = i % 2 === 0 ? glowColor : primaryColor;
      ctx.fillRect(dx - 3, dy - 3, 6, 6);
    }

    // Rotating 4-point singularity star at center
    this.drawFourPointRunicSparkle(
      ctx,
      ix,
      iy,
      Math.max(8, Math.round(core * 0.8)),
      runTime * 2.5,
      primaryColor,
      isZero ? '#bae6fd' : '#fff5e4'
    );
    ctx.restore();
  }

  public drawFlameCone(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    angle: number,
    coneAngle: number,
    runTime: number,
    isPlasma: boolean = false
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
        const color = isPlasma
          ? r <= 2
            ? '#ffffff'
            : r === 3
            ? '#38bdf8'
            : r === 4
            ? '#fb923c'
            : '#c084fc'
          : r <= 2
          ? '#fff5e4'
          : r === 3
          ? '#f3d078'
          : r === 4
          ? '#d96b27'
          : '#8f2622';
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
    runTime: number,
    primaryColor?: string,
    secondaryColor?: string
  ): void {
    const rot = runTime * (isFrost ? 5.2 : 4.2);
    const p = 4;
    const colA = primaryColor || (isFrost ? '#7dd3fc' : '#e8dcc8');
    const colB = secondaryColor || (isFrost ? '#e0f2fe' : '#9e8f7a');

    // Subtle ground vortex ring
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = colA;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(Math.round(x), Math.round(y), Math.round(radius * 0.92), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    for (let arm = 0; arm < 4; arm++) {
      const armOffset = (arm * Math.PI * 2) / 4 + rot;
      for (let s = 1; s <= 10; s++) {
        const t = s / 10;
        const theta = t * Math.PI * 2.8 + armOffset;
        const r = t * radius;
        const px = Math.round((x + Math.cos(theta) * r) / p) * p;
        const py = Math.round((y + Math.sin(theta) * r) / p) * p;
        ctx.fillStyle = s % 2 === 0 ? colA : colB;
        ctx.fillRect(px, py, p + 1, p + 1);
      }
    }

    this.drawFourPointRunicSparkle(ctx, Math.round(x), Math.round(y), 8, -rot, colA, '#ffffff');
  }

  public drawLightning(
    ctx: CanvasRenderingContext2D,
    segments: { x: number; y: number }[],
    color: string
  ): void {
    if (segments.length < 2) return;
    ctx.save();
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

    // Luminous junction nodes on midpoint and strike endpoint
    const mid = segments[Math.floor(segments.length / 2)];
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(mid.x) - 3, Math.round(mid.y) - 3, 6, 6);

    const last = segments[segments.length - 1];
    const lx = Math.round(last.x);
    const ly = Math.round(last.y);
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(lx - 9, ly - 2, 18, 4);
    ctx.fillRect(lx - 2, ly - 9, 4, 18);
    ctx.restore();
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
