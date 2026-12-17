import {
  AscensionComparison,
  ClassEvolutionId,
  DungeonArchetypeId,
  DungeonChestOption,
  DungeonPlayerState,
  DungeonRarity,
  DungeonRelicDef,
  DungeonUpgradeChoice,
  GearDef,
  SynergyTag,
  WeaponDef,
} from './types';
import { CLASS_EVOLUTIONS, DUNGEON_ARCHETYPES } from './archetypes';
import {
  CONSUMABLE_CATALOG,
  GEAR_CATALOG,
  RELIC_CATALOG,
  recomputeDungeonPlayerStats,
  WEAPON_CATALOG,
} from './items';
import { evaluatePlayerPower } from './powerEvaluator';

export interface UpgradePoolEntry {
  id: string;
  kind: DungeonUpgradeChoice['kind'];
  titlePt: string;
  descriptionPt: string;
  rarity: DungeonRarity;
  tags: SynergyTag[];
  color: string;
  classes: DungeonArchetypeId[] | 'all';
  evolutions?: ClassEvolutionId[];
  statDeltas: DungeonUpgradeChoice['statDeltas'];
}

export const DUNGEON_UPGRADE_POOL: UpgradePoolEntry[] = [
  {
    id: 'upg_keen_edge',
    kind: 'passive_trait',
    titlePt: 'Golpe Brutal',
    descriptionPt: '+14 Poder de Ataque e +10% Impacto Físico.',
    rarity: 'common',
    tags: ['physical', 'heavy'],
    color: '#fbbf24',
    classes: ['demigod', 'magma_mage', 'artificer', 'riftwalker', 'sky'],
    statDeltas: { attackPower: 14 },
  },
  {
    id: 'upg_rapid_cadence',
    kind: 'passive_trait',
    titlePt: 'Cadência Implacável',
    descriptionPt: '+16% Velocidade de Ataque.',
    rarity: 'common',
    tags: ['rapid'],
    color: '#34d399',
    classes: 'all',
    statDeltas: { attackSpeed: 0.16 },
  },
  {
    id: 'upg_blood_serration',
    kind: 'synergy_boon',
    titlePt: 'Lâminas Serrilhadas',
    descriptionPt: '+25% Dano de Sangramento e +2.5% Roubo de Vida.',
    rarity: 'rare',
    tags: ['bleed', 'physical'],
    color: '#ef4444',
    classes: ['demigod', 'riftwalker', 'lich', 'magma_mage'],
    statDeltas: { bleedBonus: 0.25, lifesteal: 0.025 },
  },
  {
    id: 'upg_toxic_barbs',
    kind: 'synergy_boon',
    titlePt: 'Toxina Corrosiva',
    descriptionPt: '+28% Dano de Veneno e +15% Duração de Efeitos.',
    rarity: 'rare',
    tags: ['poison', 'duration'],
    color: '#84cc16',
    classes: ['summoner', 'riftwalker', 'lich', 'shaman', 'artificer'],
    statDeltas: { poisonBonus: 0.28, durationMultiplier: 0.15 },
  },
  {
    id: 'upg_ember_core',
    kind: 'synergy_boon',
    titlePt: 'Núcleo Incendiário',
    descriptionPt: '+26% Dano de Fogo e +16% Área de Efeito.',
    rarity: 'rare',
    tags: ['fire', 'explosion'],
    color: '#f97316',
    classes: ['pyromancer', 'magma_mage', 'elementalist', 'wizard', 'bishop'],
    statDeltas: { fireBonus: 0.26, areaMultiplier: 0.16 },
  },
  {
    id: 'upg_frost_resonance',
    kind: 'synergy_boon',
    titlePt: 'Ressonância Glacial',
    descriptionPt: '+28% Dano Gélido e +18 Escudo Máximo.',
    rarity: 'rare',
    tags: ['frost', 'shield'],
    color: '#38bdf8',
    classes: ['lich', 'chronomancer', 'shaman', 'elementalist', 'wizard', 'astronomer'],
    statDeltas: { frostBonus: 0.28, maxShield: 18 },
  },
  {
    id: 'upg_split_volley',
    kind: 'mastery',
    titlePt: 'Disparo Múltiplo',
    descriptionPt: '+1 Projétil adicional e +6% Chance Crítica.',
    rarity: 'epic',
    tags: ['multishot', 'crit'],
    color: '#a855f7',
    classes: ['wizard', 'electromancer', 'sorcerer', 'summoner', 'artificer', 'chronomancer', 'sky'],
    statDeltas: { projectileCountBonus: 1, critChance: 0.06 },
  },
  {
    id: 'upg_deadly_precision',
    kind: 'passive_trait',
    titlePt: 'Olho Letal',
    descriptionPt: '+10% Chance Crítica e +30% Multiplicador Crítico.',
    rarity: 'rare',
    tags: ['crit'],
    color: '#facc15',
    classes: 'all',
    statDeltas: { critChance: 0.1, critMultiplier: 0.3 },
  },
  {
    id: 'upg_iron_bastion',
    kind: 'passive_trait',
    titlePt: 'Muralha de Aço',
    descriptionPt: '+55 HP Máximo, +7 Armadura e +14 Espinhos.',
    rarity: 'rare',
    tags: ['heavy', 'counter'],
    color: '#94a3b8',
    classes: ['demigod', 'magma_mage', 'angel', 'bishop', 'artificer', 'sky'],
    statDeltas: { maxHp: 55, armor: 7, thornsDamage: 14 },
  },
  {
    id: 'upg_sanctuary_grace',
    kind: 'synergy_boon',
    titlePt: 'Graça Protetora',
    descriptionPt: '+18% Poder de Cura, +24 Escudo Máximo e +1.4 HP/s.',
    rarity: 'rare',
    tags: ['heal', 'shield'],
    color: '#fde047',
    classes: ['bishop', 'angel', 'shaman', 'astronomer', 'sky', 'elementalist'],
    statDeltas: { healPower: 0.18, maxShield: 24, hpRegen: 1.4 },
  },
  {
    id: 'upg_temporal_flow',
    kind: 'skill_rank',
    titlePt: 'Fluxo Temporal',
    descriptionPt: '+12% Redução de Recarga e +18 Velocidade de Movimento.',
    rarity: 'rare',
    tags: ['duration', 'rapid'],
    color: '#c084fc',
    classes: 'all',
    statDeltas: { cooldownReduction: 0.12, moveSpeed: 18 },
  },
  {
    id: 'upg_evo_bulwark_vow',
    kind: 'mastery',
    titlePt: 'Voto da Égide Suprema',
    descriptionPt: '+45 Escudo Máximo, +20 Espinhos e +14 Ataque.',
    rarity: 'epic',
    tags: ['shield', 'counter', 'heal'],
    color: '#f3d078',
    classes: 'all',
    evolutions: ['arcane_sovereign', 'bone_sovereign', 'celestial_astronomer', 'high_bishop', 'obsidian_smith', 'archangel', 'clockwork_sentinel', 'sky_emperor'],
    statDeltas: { maxShield: 45, thornsDamage: 20, attackPower: 14 },
  },
  {
    id: 'upg_evo_crimson_frenzy',
    kind: 'mastery',
    titlePt: 'Sede Carmesim Ascendida',
    descriptionPt: '+24 Ataque, +22% Vel. Ataque e +35% Sangramento.',
    rarity: 'epic',
    tags: ['bleed', 'rapid'],
    color: '#ef4444',
    classes: 'all',
    evolutions: ['transcendent_demigod', 'crimson_avatar', 'dimension_stalker', 'volcanic_titan', 'dread_necromancer'],
    statDeltas: { attackPower: 24, attackSpeed: 0.22, bleedBonus: 0.35 },
  },
  {
    id: 'upg_evo_astral_nova',
    kind: 'mastery',
    titlePt: 'Convergência Astral',
    descriptionPt: '+22 Poder de Ataque, +25% Área e +1 Projétil.',
    rarity: 'epic',
    tags: ['explosion', 'fire', 'frost'],
    color: '#a855f7',
    classes: 'all',
    evolutions: ['archwizard', 'inferno_lord', 'void_sorcerer', 'primordial_elementalist', 'avatar_of_elements', 'seraphic_warden'],
    statDeltas: { attackPower: 22, areaMultiplier: 0.25, projectileCountBonus: 1 },
  },
  {
    id: 'upg_evo_planar_blight',
    kind: 'mastery',
    titlePt: 'Pacto Pestilento',
    descriptionPt: '+40% Veneno, +30% Duração e +3% Roubo de Vida.',
    rarity: 'epic',
    tags: ['poison', 'duration'],
    color: '#84cc16',
    classes: 'all',
    evolutions: ['planar_summoner', 'abyssal_walker', 'totemic_elder', 'tempest_druid'],
    statDeltas: { poisonBonus: 0.4, durationMultiplier: 0.3, lifesteal: 0.03 },
  },
  {
    id: 'upg_evo_tempest_volley',
    kind: 'mastery',
    titlePt: 'Saraivada Tempestuosa',
    descriptionPt: '+1 Projétil, +25% Vel. Ataque e +25% Gelo.',
    rarity: 'epic',
    tags: ['multishot', 'frost'],
    color: '#06b6d4',
    classes: 'all',
    evolutions: ['storm_archon', 'volt_herald', 'chaos_weaver', 'spirit_commander', 'time_lord', 'paradox_chrono', 'grand_artificer', 'celestial_wind'],
    statDeltas: { projectileCountBonus: 1, attackSpeed: 0.25, frostBonus: 0.25 },
  },
  {
    id: 'upg_evo_solar_mark',
    kind: 'mastery',
    titlePt: 'Calibre Solar',
    descriptionPt: '+26 Ataque, +14% Crítico e +45% Dano Crítico.',
    rarity: 'epic',
    tags: ['crit', 'physical'],
    color: '#f59e0b',
    classes: 'all',
    evolutions: ['solar_pyromancer', 'star_oracle', 'radiant_valkyrie', 'volt_herald', 'void_sorcerer'],
    statDeltas: { attackPower: 26, critChance: 0.14, critMultiplier: 0.45 },
  },
];

export function generateDungeonLevelUpChoices(
  player: DungeonPlayerState,
  rng: () => number = Math.random
): DungeonUpgradeChoice[] {
  const arch = DUNGEON_ARCHETYPES[player.archetypeId];
  const preferred = new Set(arch.preferredTags);
  const candidates = DUNGEON_UPGRADE_POOL.filter((entry) => {
    if (entry.classes !== 'all' && !entry.classes.includes(player.archetypeId)) return false;
    if (entry.evolutions && (!player.evolutionId || !entry.evolutions.includes(player.evolutionId))) {
      return false;
    }
    const rank = player.upgradeRanks[entry.id] || 0;
    return rank < 5;
  });

  // Weighted shuffle favoring class-preferred tags & evolution masteries
  const weighted = candidates
    .map((c) => {
      let w = 1.0;
      if (c.evolutions && player.evolutionId && c.evolutions.includes(player.evolutionId)) w += 2.2;
      if (c.tags.some((t) => preferred.has(t))) w += 1.2;
      if (player.weapon && c.tags.some((t) => player.weapon!.tags.includes(t))) w += 0.9;
      return { entry: c, score: w * (0.4 + rng()) };
    })
    .sort((a, b) => b.score - a.score);

  const picked = weighted.slice(0, 3).map((w) => w.entry);
  if (picked.length > 0) {
    return picked.map((entry) => ({
      id: entry.id,
      kind: entry.kind,
      titlePt: entry.titlePt,
      descriptionPt: entry.descriptionPt,
      rarity: entry.rarity,
      tags: entry.tags,
      color: entry.color,
      statDeltas: entry.statDeltas,
    }));
  }

  return DUNGEON_ENDLESS_BOONS.map((entry) => ({
    id: entry.id,
    kind: entry.kind,
    titlePt: entry.titlePt,
    descriptionPt: entry.descriptionPt,
    rarity: entry.rarity,
    tags: entry.tags,
    color: entry.color,
    statDeltas: entry.statDeltas,
  }));
}

export const DUNGEON_ENDLESS_BOONS: UpgradePoolEntry[] = [
  {
    id: 'endless_arcane_power',
    kind: 'mastery',
    titlePt: 'Maestria Abissal Infinita',
    descriptionPt: '+12 Poder de Ataque e +10% Velocidade de Ataque.',
    rarity: 'epic',
    tags: ['physical', 'rapid'],
    color: '#f3d078',
    classes: 'all',
    statDeltas: { attackPower: 12, attackSpeed: 0.1 },
  },
  {
    id: 'endless_vital_ward',
    kind: 'mastery',
    titlePt: 'Bastião Eterno',
    descriptionPt: '+40 HP Máximo, +20 Escudo Máximo e +1.5 HP/s.',
    rarity: 'rare',
    tags: ['heal', 'shield'],
    color: '#22c55e',
    classes: 'all',
    statDeltas: { maxHp: 40, maxShield: 20, hpRegen: 1.5 },
  },
  {
    id: 'endless_swift_focus',
    kind: 'mastery',
    titlePt: 'Foco Astral Perpétuo',
    descriptionPt: '+6% Chance Crítica, +15% Dano Crítico e +10 Velocidade.',
    rarity: 'rare',
    tags: ['crit', 'rapid'],
    color: '#38bdf8',
    classes: 'all',
    statDeltas: { critChance: 0.06, critMultiplier: 0.15, moveSpeed: 10 },
  },
];

export function generateDungeonChestChoices(
  player: DungeonPlayerState,
  chestRarity: DungeonRarity,
  includeTributeChance: boolean,
  rng: () => number = Math.random
): DungeonChestOption[] {
  const count = chestRarity === 'common' ? 2 : 3;
  const options: DungeonChestOption[] = [];
  const usedIds = new Set<string>();

  // 1) Compatible Weapon candidate
  const weapons = Object.values(WEAPON_CATALOG).filter(
    (w) =>
      w.compatibleClasses.includes(player.archetypeId) &&
      w.id !== player.weapon?.id &&
      (chestRarity === 'common' ? w.rarity !== 'legendary' : true)
  );
  if (weapons.length > 0) {
    const wp = weapons[Math.floor(rng() * weapons.length)];
    usedIds.add(wp.id);
    options.push({
      optionId: `opt_wp_${wp.id}`,
      kind: 'weapon',
      titlePt: wp.namePt,
      subtitlePt: `Arma · ${wp.category.toUpperCase()}`,
      descriptionPt: wp.descriptionPt,
      rarity: wp.rarity,
      tags: wp.tags,
      color: wp.color,
      weapon: { ...wp, level: Math.max(1, Math.floor(player.level / 2)) },
    });
  }

  // 2) Compatible Gear candidate
  const gears = Object.values(GEAR_CATALOG).filter(
    (g) =>
      (g.compatibleClasses === 'all' || g.compatibleClasses.includes(player.archetypeId)) &&
      player.gear[g.slot]?.id !== g.id
  );
  if (gears.length > 0 && options.length < count) {
    const gr = gears[Math.floor(rng() * gears.length)];
    usedIds.add(gr.id);
    options.push({
      optionId: `opt_gr_${gr.id}`,
      kind: 'gear',
      titlePt: gr.namePt,
      subtitlePt: `Equipamento · ${gr.slot.toUpperCase()}`,
      descriptionPt: gr.descriptionPt,
      rarity: gr.rarity,
      tags: gr.tags,
      color: gr.color,
      gear: { ...gr },
    });
  }

  // 3) Relic or Consumable or Tribute
  const ownedRelics = new Set(player.relics.map((r) => r.id));
  const relics = Object.values(RELIC_CATALOG).filter((r) => !ownedRelics.has(r.id));
  if (options.length < count && relics.length > 0 && (chestRarity !== 'common' || rng() < 0.6)) {
    const rl = relics[Math.floor(rng() * relics.length)];
    options.push({
      optionId: `opt_rl_${rl.id}`,
      kind: 'relic',
      titlePt: rl.namePt,
      subtitlePt: 'Relíquia de Sinergia',
      descriptionPt: rl.descriptionPt,
      rarity: rl.rarity,
      tags: rl.tags,
      color: rl.color,
      relic: { ...rl },
    });
  }

  if (options.length < count && includeTributeChance && !player.evolutionId) {
    options.push({
      optionId: `opt_tribute_${Math.floor(rng() * 9999)}`,
      kind: 'tribute',
      titlePt: 'Tributo da Ascensão',
      subtitlePt: 'Relíquia Sacrificial',
      descriptionPt:
        'Permite ativar uma Evolução de Classe no Altar da Ascensão (exige sacrifício dos itens temporários).',
      rarity: 'legendary',
      tags: ['heavy', 'shield'],
      color: '#f3d078',
    });
  }

  while (options.length < count) {
    const cons = Object.values(CONSUMABLE_CATALOG);
    const picked = cons[Math.floor(rng() * cons.length)];
    const uniqueKey = `opt_con_${picked.id}_${options.length}`;
    options.push({
      optionId: uniqueKey,
      kind: 'consumable',
      titlePt: picked.namePt,
      subtitlePt: `Consumível (${picked.charges} cargas)`,
      descriptionPt: picked.descriptionPt,
      rarity: 'rare',
      tags: ['heal'],
      color: picked.color,
      consumable: { ...picked },
    });
  }

  return options.slice(0, count);
}

/**
 * Evaluates whether a player can currently ascend and builds the exact Before/After sacrifice preview.
 */
export function buildAscensionComparisons(player: DungeonPlayerState): AscensionComparison[] {
  if (player.evolutionId) return [];
  const arch = DUNGEON_ARCHETYPES[player.archetypeId];
  if (player.tributeCount < 1) return [];

  const beforePower = evaluatePlayerPower(player).totalScore;
  const comparisons: AscensionComparison[] = [];

  for (const evoId of arch.evolutions) {
    const evo = CLASS_EVOLUTIONS[evoId];
    if (player.level < evo.minLevel) continue;

    // Simulate post-sacrifice build: weapon, gear & relics are sacrificed!
    const upgradeDeltas = collectUpgradeDeltas(player.upgradeRanks);
    const simulated = recomputeDungeonPlayerStats({
      archetypeId: player.archetypeId,
      evolutionId: evo.id,
      subjectId: player.subjectId,
      level: player.level,
      weapon: null,
      gear: {},
      relics: [],
      upgradeDeltas,
    });

    const simPlayer: DungeonPlayerState = {
      ...player,
      evolutionId: evo.id,
      weapon: null,
      gear: {},
      relics: [],
      stats: simulated.stats,
      activeSynergies: simulated.activeSynergies,
    };
    const afterPower = evaluatePlayerPower(simPlayer).totalScore;

    comparisons.push({
      evolution: evo,
      tributeNamePt: 'Tributo da Ascensão (1x consumido)',
      sacrificedWeaponName: player.weapon?.namePt || null,
      sacrificedGearNames: Object.values(player.gear)
        .filter((g): g is GearDef => Boolean(g))
        .map((g) => g.namePt),
      sacrificedRelicNames: player.relics.map((r: DungeonRelicDef) => r.namePt),
      sacrificedSynergiesCount: player.activeSynergies.length,
      beforePowerScore: beforePower,
      afterEstimatedPowerScore: afterPower,
      beforeStats: {
        maxHp: player.stats.maxHp,
        attackPower: player.stats.attackPower,
        attackSpeed: Number(player.stats.attackSpeed.toFixed(2)),
        armor: player.stats.armor,
        critChance: Number(player.stats.critChance.toFixed(2)),
        moveSpeed: Math.round(player.stats.moveSpeed),
      },
      afterStats: {
        maxHp: simulated.stats.maxHp,
        attackPower: simulated.stats.attackPower,
        attackSpeed: Number(simulated.stats.attackSpeed.toFixed(2)),
        armor: simulated.stats.armor,
        critChance: Number(simulated.stats.critChance.toFixed(2)),
        moveSpeed: Math.round(simulated.stats.moveSpeed),
      },
      gainedBenefitsPt: [
        `Nova Ativa: ${evo.newActiveSkill.namePt} — ${evo.newActiveSkill.descriptionPt}`,
        `Novo Pool de Evolução exclusivo de ${evo.namePt}`,
        `Preserva Nível ${player.level}, Fragmentos e progresso permanente da conta`,
      ],
    });
  }

  return comparisons;
}

export function applyAscensionSacrifice(
  player: DungeonPlayerState,
  evolutionId: ClassEvolutionId
): { ok: boolean; reasonPt?: string } {
  if (player.evolutionId) {
    return { ok: false, reasonPt: 'Este personagem já concluiu sua Ascensão nesta expedição.' };
  }
  const evo = CLASS_EVOLUTIONS[evolutionId];
  if (!evo || evo.baseClass !== player.archetypeId) {
    return { ok: false, reasonPt: 'Evolução incompatível com a classe atual.' };
  }
  if (player.level < evo.minLevel) {
    return { ok: false, reasonPt: `Requer Nível mínimo ${evo.minLevel}.` };
  }
  if (player.tributeCount < 1) {
    return { ok: false, reasonPt: 'Requer 1 Tributo da Ascensão no inventário da expedição.' };
  }

  // Voluntary Sacrifice of temporary run items
  player.tributeCount -= 1;
  player.weapon = null;
  player.gear = {};
  player.relics = [];
  player.evolutionId = evolutionId;
  player.activeSkillCooldown = 0;
  player.activeSkillMaxCooldown = evo.newActiveSkill.cooldown;

  const upgradeDeltas = collectUpgradeDeltas(player.upgradeRanks);
  const recomputed = recomputeDungeonPlayerStats({
    archetypeId: player.archetypeId,
    evolutionId,
    subjectId: player.subjectId,
    level: player.level,
    weapon: null,
    gear: {},
    relics: [],
    upgradeDeltas,
    previousHpRatio: 1.0,
  });
  player.stats = recomputed.stats;
  player.activeSynergies = recomputed.activeSynergies;
  player.pendingAscensionModal = null;
  return { ok: true };
}

export function collectUpgradeDeltas(
  upgradeRanks: Record<string, number>
): DungeonUpgradeChoice['statDeltas'][] {
  const deltas: DungeonUpgradeChoice['statDeltas'][] = [];
  for (const [id, rank] of Object.entries(upgradeRanks)) {
    const entry =
      DUNGEON_UPGRADE_POOL.find((u) => u.id === id) ||
      DUNGEON_ENDLESS_BOONS.find((u) => u.id === id);
    if (!entry) continue;
    for (let i = 0; i < rank; i++) {
      deltas.push(entry.statDeltas);
    }
  }
  return deltas;
}

export function equipWeapon(player: DungeonPlayerState, weapon: WeaponDef): boolean {
  if (!weapon.compatibleClasses.includes(player.archetypeId)) return false;
  player.weapon = weapon;
  refreshPlayerStats(player);
  return true;
}

export function equipGear(player: DungeonPlayerState, gear: GearDef): boolean {
  if (gear.compatibleClasses !== 'all' && !gear.compatibleClasses.includes(player.archetypeId)) {
    return false;
  }
  player.gear[gear.slot] = gear;
  refreshPlayerStats(player);
  return true;
}

export function addRelic(player: DungeonPlayerState, relic: DungeonRelicDef): void {
  if (!player.relics.some((r) => r.id === relic.id)) {
    player.relics.push(relic);
    refreshPlayerStats(player);
  }
}

export function refreshPlayerStats(player: DungeonPlayerState): void {
  const hpRatio = player.stats.maxHp > 0 ? player.stats.hp / player.stats.maxHp : 1;
  const recomputed = recomputeDungeonPlayerStats({
    archetypeId: player.archetypeId,
    evolutionId: player.evolutionId,
    subjectId: player.subjectId,
    level: player.level,
    weapon: player.weapon,
    gear: player.gear,
    relics: player.relics,
    upgradeDeltas: collectUpgradeDeltas(player.upgradeRanks),
    previousHpRatio: hpRatio,
    previousShield: player.stats.shield,
  });
  player.stats = recomputed.stats;
  player.activeSynergies = recomputed.activeSynergies;
}
