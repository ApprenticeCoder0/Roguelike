import {
  ActiveSynergy,
  ConsumableDef,
  DungeonArchetypeId,
  DungeonRelicDef,
  DungeonStatBlock,
  GearDef,
  SynergyTag,
  WeaponDef,
} from './types';
import { CLASS_EVOLUTIONS, cloneStatBlock, DUNGEON_ARCHETYPES } from './archetypes';
import { SUBJECTS } from '../subjects';
import type { SubjectId } from '../types';

export const WEAPON_CATALOG: Record<string, WeaponDef> = {
  wp_iron_broadsword: {
    id: 'wp_iron_broadsword',
    namePt: 'Espada Larga de Ferro',
    category: 'sword',
    rarity: 'common',
    baseDamage: 14,
    attackRateMult: 1.0,
    rangeBonus: 0,
    critBonus: 0.03,
    extraProjectiles: 0,
    tags: ['physical', 'heavy'],
    compatibleClasses: ['demigod', 'magma_mage', 'riftwalker', 'angel', 'dulahan', 'spellblade', 'inquisitor'],
    descriptionPt: 'Lâmina equilibrada de aço batido para cortes amplos.',
    color: '#cbd5e1',
    level: 1,
  },
  wp_crimson_greataxe: {
    id: 'wp_crimson_greataxe',
    namePt: 'Machado Executor Carmesim',
    category: 'axe',
    rarity: 'rare',
    baseDamage: 28,
    attackRateMult: 0.92,
    rangeBonus: 18,
    critBonus: 0.08,
    extraProjectiles: 0,
    tags: ['bleed', 'heavy', 'physical'],
    compatibleClasses: ['demigod', 'magma_mage', 'dulahan', 'spellblade'],
    descriptionPt: 'Machado pesado que rasga armaduras e aplica Sangramento.',
    color: '#ef4444',
    level: 1,
  },
  wp_aegis_halberd: {
    id: 'wp_aegis_halberd',
    namePt: 'Alabarda da Égide',
    category: 'spear',
    rarity: 'epic',
    baseDamage: 34,
    attackRateMult: 1.08,
    rangeBonus: 32,
    critBonus: 0.06,
    extraProjectiles: 0,
    tags: ['counter', 'shield', 'physical'],
    compatibleClasses: ['demigod', 'angel', 'sky', 'spellblade', 'inquisitor'],
    descriptionPt: 'Lança ceremonial de longo alcance com guarda reforçada.',
    color: '#f3d078',
    level: 1,
  },
  wp_ashen_staff: {
    id: 'wp_ashen_staff',
    namePt: 'Cajado das Cinzas',
    category: 'staff',
    rarity: 'common',
    baseDamage: 15,
    attackRateMult: 1.0,
    rangeBonus: 0,
    critBonus: 0.02,
    extraProjectiles: 0,
    tags: ['fire', 'explosion'],
    compatibleClasses: [
      'wizard',
      'pyromancer',
      'electromancer',
      'lich',
      'sorcerer',
      'elementalist',
      'chronomancer',
      'magma_mage',
      'hydromancer',
      'frostweaver',
      'tempest_caller',
      'plague_doctor',
      'blood_mage',
      'gravity_lord',
      'astral_herald',
      'void_emperor',
    ],
    descriptionPt: 'Cajado rúnico focado em fagulhas ígneas.',
    color: '#f97316',
    level: 1,
  },
  wp_glacier_scepter: {
    id: 'wp_glacier_scepter',
    namePt: 'Cetro Glacial do Abismo',
    category: 'staff',
    rarity: 'rare',
    baseDamage: 25,
    attackRateMult: 1.12,
    rangeBonus: 35,
    critBonus: 0.06,
    extraProjectiles: 1,
    tags: ['frost', 'duration'],
    compatibleClasses: [
      'wizard',
      'lich',
      'shaman',
      'chronomancer',
      'elementalist',
      'astronomer',
      'electromancer',
      'hydromancer',
      'frostweaver',
      'tempest_caller',
      'gravity_lord',
      'astral_herald',
      'void_emperor',
    ],
    descriptionPt: 'Dispara estilhaços gélidos adicionais que desaceleram hordas.',
    color: '#38bdf8',
    level: 1,
  },
  wp_abyssal_grimoire: {
    id: 'wp_abyssal_grimoire',
    namePt: 'Grimório da Chama Sombria',
    category: 'tome',
    rarity: 'epic',
    baseDamage: 35,
    attackRateMult: 1.18,
    rangeBonus: 45,
    critBonus: 0.1,
    extraProjectiles: 1,
    tags: ['fire', 'poison', 'explosion'],
    compatibleClasses: [
      'wizard',
      'pyromancer',
      'lich',
      'sorcerer',
      'summoner',
      'elementalist',
      'chronomancer',
      'bishop',
      'astronomer',
      'hydromancer',
      'frostweaver',
      'tempest_caller',
      'plague_doctor',
      'blood_mage',
      'gravity_lord',
      'astral_herald',
      'void_emperor',
    ],
    descriptionPt: 'Tomo proibido que imbui projéteis com fogo explosivo e veneno.',
    color: '#c084fc',
    level: 1,
  },
  wp_yew_longbow: {
    id: 'wp_yew_longbow',
    namePt: 'Arco Longo de Teixo',
    category: 'bow',
    rarity: 'common',
    baseDamage: 13,
    attackRateMult: 1.05,
    rangeBonus: 0,
    critBonus: 0.05,
    extraProjectiles: 0,
    tags: ['physical', 'crit'],
    compatibleClasses: ['summoner', 'artificer', 'electromancer', 'riftwalker', 'sky', 'tempest_caller'],
    descriptionPt: 'Arco ágil com boa cadência e alcance confiável.',
    color: '#4ade80',
    level: 1,
  },
  wp_hydra_repeatbow: {
    id: 'wp_hydra_repeatbow',
    namePt: 'Arco Repetidor da Hidra',
    category: 'bow',
    rarity: 'epic',
    baseDamage: 26,
    attackRateMult: 1.24,
    rangeBonus: 40,
    critBonus: 0.1,
    extraProjectiles: 2,
    tags: ['multishot', 'rapid', 'poison'],
    compatibleClasses: ['summoner', 'artificer', 'electromancer', 'riftwalker', 'sky', 'tempest_caller'],
    descriptionPt: 'Dispara múltiplas flechas rápidas embebidas em peçonha.',
    color: '#22c55e',
    level: 1,
  },
  wp_obsidian_crossbow: {
    id: 'wp_obsidian_crossbow',
    namePt: 'Besta de Obsidiana',
    category: 'crossbow',
    rarity: 'rare',
    baseDamage: 32,
    attackRateMult: 0.96,
    rangeBonus: 70,
    critBonus: 0.18,
    extraProjectiles: 0,
    tags: ['crit', 'frost', 'physical'],
    compatibleClasses: ['artificer', 'chronomancer', 'sorcerer', 'inquisitor', 'void_emperor'],
    descriptionPt: 'Virotes pesados com perfuração crítica e ponta gélida.',
    color: '#f59e0b',
    level: 1,
  },
  wp_twin_fang_daggers: {
    id: 'wp_twin_fang_daggers',
    namePt: 'Adagas Presas-Gêmeas',
    category: 'dagger',
    rarity: 'common',
    baseDamage: 11,
    attackRateMult: 1.1,
    rangeBonus: 0,
    critBonus: 0.06,
    extraProjectiles: 0,
    tags: ['rapid', 'bleed'],
    compatibleClasses: ['riftwalker', 'lich', 'summoner', 'demigod', 'dulahan', 'plague_doctor', 'blood_mage', 'spellblade'],
    descriptionPt: 'Par de adagas leves que cortam em alta frequência.',
    color: '#f87171',
    level: 1,
  },
  wp_viper_stilettos: {
    id: 'wp_viper_stilettos',
    namePt: 'Estiletes da Víbora',
    category: 'dagger',
    rarity: 'rare',
    baseDamage: 21,
    attackRateMult: 1.28,
    rangeBonus: 20,
    critBonus: 0.12,
    extraProjectiles: 1,
    tags: ['poison', 'rapid', 'bleed'],
    compatibleClasses: ['riftwalker', 'lich', 'summoner', 'plague_doctor', 'spellblade'],
    descriptionPt: 'Lâminas velozes que injetam veneno e sangramento em cada estocada.',
    color: '#a3e635',
    level: 1,
  },
  wp_nightmare_katars: {
    id: 'wp_nightmare_katars',
    namePt: 'Katares do Carrasco',
    category: 'dagger',
    rarity: 'legendary',
    baseDamage: 36,
    attackRateMult: 1.32,
    rangeBonus: 32,
    critBonus: 0.2,
    extraProjectiles: 1,
    tags: ['bleed', 'crit', 'physical'],
    compatibleClasses: ['riftwalker', 'demigod', 'lich', 'dulahan', 'plague_doctor', 'blood_mage', 'spellblade'],
    descriptionPt: 'Armas letais forjadas no abismo para execuções críticas.',
    color: '#dc2626',
    level: 1,
  },
  wp_solaris_censer: {
    id: 'wp_solaris_censer',
    namePt: 'Turíbulo Solaris',
    category: 'holy_artifact',
    rarity: 'common',
    baseDamage: 14,
    attackRateMult: 1.0,
    rangeBonus: 0,
    critBonus: 0.03,
    extraProjectiles: 0,
    tags: ['heal', 'shield'],
    compatibleClasses: ['bishop', 'angel', 'shaman', 'astronomer', 'sky', 'elementalist', 'hydromancer', 'inquisitor', 'astral_herald'],
    descriptionPt: 'Relíquia consagrada que projeta martelos de luz.',
    color: '#fde047',
    level: 1,
  },
  wp_seraphic_mace: {
    id: 'wp_seraphic_mace',
    namePt: 'Cetro do Julgamento Solar',
    category: 'holy_artifact',
    rarity: 'epic',
    baseDamage: 30,
    attackRateMult: 1.15,
    rangeBonus: 35,
    critBonus: 0.09,
    extraProjectiles: 1,
    tags: ['fire', 'heal', 'shield'],
    compatibleClasses: ['bishop', 'angel', 'shaman', 'astronomer', 'sky', 'elementalist', 'hydromancer', 'inquisitor', 'astral_herald'],
    descriptionPt: 'Canaliza chamas purificadoras que reforçam escudos sagrados.',
    color: '#fb923c',
    level: 1,
  },
  wp_sunfire_chronicle: {
    id: 'wp_sunfire_chronicle',
    namePt: 'Crônica do Sol Abissal',
    category: 'tome',
    rarity: 'legendary',
    baseDamage: 42,
    attackRateMult: 1.24,
    rangeBonus: 60,
    critBonus: 0.14,
    extraProjectiles: 2,
    tags: ['explosion', 'fire', 'shield', 'heal'],
    compatibleClasses: [
      'wizard',
      'pyromancer',
      'sorcerer',
      'bishop',
      'astronomer',
      'elementalist',
      'chronomancer',
      'shaman',
      'artificer',
      'hydromancer',
      'frostweaver',
      'inquisitor',
      'blood_mage',
      'gravity_lord',
      'astral_herald',
      'void_emperor',
    ],
    descriptionPt: 'Tomo mítico que conjura projéteis solares explosivos.',
    color: '#facc15',
    level: 1,
  },
};

export const GEAR_CATALOG: Record<string, GearDef> = {
  gr_ironclad_plate: {
    id: 'gr_ironclad_plate',
    namePt: 'Couraça de Basalto',
    slot: 'armor',
    rarity: 'rare',
    tags: ['heavy', 'shield'],
    compatibleClasses: 'all',
    descriptionPt: '+65 HP Máximo, +10 Armadura, +30 Escudo Máximo.',
    color: '#94a3b8',
    statBonuses: { maxHp: 65, armor: 10, maxShield: 30 },
  },
  gr_pyre_vestments: {
    id: 'gr_pyre_vestments',
    namePt: 'Veste da Pira Abissal',
    slot: 'armor',
    rarity: 'epic',
    tags: ['fire', 'explosion'],
    compatibleClasses: ['pyromancer', 'magma_mage', 'elementalist', 'wizard', 'bishop', 'angel', 'demigod', 'blood_mage', 'inquisitor'],
    descriptionPt: '+45 HP, +28% Dano de Fogo, +18% Área.',
    color: '#f97316',
    statBonuses: { maxHp: 45, fireBonus: 0.28, areaMultiplier: 0.18 },
  },
  gr_warden_helm: {
    id: 'gr_warden_helm',
    namePt: 'Elmo do Bastião',
    slot: 'helm',
    rarity: 'rare',
    tags: ['counter', 'shield'],
    compatibleClasses: ['demigod', 'magma_mage', 'angel', 'bishop', 'sky', 'artificer', 'dulahan', 'spellblade', 'inquisitor', 'frostweaver'],
    descriptionPt: '+8 Armadura, +40 Escudo Máximo, +16 Espinhos.',
    color: '#fbbf24',
    statBonuses: { armor: 8, maxShield: 40, thornsDamage: 16 },
  },
  gr_oracle_crown: {
    id: 'gr_oracle_crown',
    namePt: 'Diadema do Oráculo',
    slot: 'helm',
    rarity: 'epic',
    tags: ['duration', 'heal'],
    compatibleClasses: ['wizard', 'shaman', 'bishop', 'astronomer', 'chronomancer', 'summoner', 'elementalist', 'lich', 'hydromancer', 'frostweaver', 'plague_doctor', 'gravity_lord', 'astral_herald', 'void_emperor'],
    descriptionPt: '+14% Redução de Recarga, +25% Duração, +22% Poder de Cura.',
    color: '#c084fc',
    statBonuses: { cooldownReduction: 0.14, durationMultiplier: 0.25, healPower: 0.22 },
  },
  gr_gale_boots: {
    id: 'gr_gale_boots',
    namePt: 'Botas do Vendaval',
    slot: 'boots',
    rarity: 'rare',
    tags: ['rapid', 'crit'],
    compatibleClasses: 'all',
    descriptionPt: '+32 Velocidade de Movimento, +12% Vel. Ataque.',
    color: '#34d399',
    statBonuses: { moveSpeed: 32, attackSpeed: 0.12 },
  },
  gr_frost_greaves: {
    id: 'gr_frost_greaves',
    namePt: 'Grevas da Geada Eterna',
    slot: 'boots',
    rarity: 'epic',
    tags: ['frost', 'physical'],
    compatibleClasses: 'all',
    descriptionPt: '+22 Velocidade, +30% Bônus Gélido, +7 Armadura.',
    color: '#38bdf8',
    statBonuses: { moveSpeed: 22, frostBonus: 0.3, armor: 7 },
  },
  gr_crimson_gauntlets: {
    id: 'gr_crimson_gauntlets',
    namePt: 'Manoplas da Carnificina',
    slot: 'gloves',
    rarity: 'epic',
    tags: ['bleed', 'rapid'],
    compatibleClasses: ['demigod', 'magma_mage', 'riftwalker', 'lich', 'artificer', 'sky', 'dulahan', 'blood_mage', 'spellblade', 'plague_doctor'],
    descriptionPt: '+18 Poder de Ataque, +20% Vel. Ataque, +30% Sangramento.',
    color: '#ef4444',
    statBonuses: { attackPower: 18, attackSpeed: 0.2, bleedBonus: 0.3 },
  },
  gr_deadeye_bracers: {
    id: 'gr_deadeye_bracers',
    namePt: 'Braçadeiras de Mira Letal',
    slot: 'gloves',
    rarity: 'rare',
    tags: ['crit', 'multishot'],
    compatibleClasses: ['sorcerer', 'electromancer', 'artificer', 'summoner', 'riftwalker', 'chronomancer', 'wizard', 'pyromancer', 'tempest_caller', 'inquisitor', 'astral_herald', 'void_emperor'],
    descriptionPt: '+12% Chance Crítica, +35% Dano Crítico.',
    color: '#fbbf24',
    statBonuses: { critChance: 0.12, critMultiplier: 0.35 },
  },
  gr_venom_amulet: {
    id: 'gr_venom_amulet',
    namePt: 'Amuleto da Peçonha',
    slot: 'amulet',
    rarity: 'rare',
    tags: ['poison', 'duration'],
    compatibleClasses: 'all',
    descriptionPt: '+35% Dano de Veneno, +20% Duração de Efeitos.',
    color: '#84cc16',
    statBonuses: { poisonBonus: 0.35, durationMultiplier: 0.2 },
  },
  gr_solaris_medallion: {
    id: 'gr_solaris_medallion',
    namePt: 'Medalhão Solaris',
    slot: 'amulet',
    rarity: 'epic',
    tags: ['heal', 'shield'],
    compatibleClasses: 'all',
    descriptionPt: '+3.0 Regen HP/s, +45 Escudo Máximo, +25% Poder de Cura.',
    color: '#fde047',
    statBonuses: { hpRegen: 3.0, maxShield: 45, healPower: 0.25 },
  },
  gr_ember_ring: {
    id: 'gr_ember_ring',
    namePt: 'Anel da Fornalha',
    slot: 'ring',
    rarity: 'rare',
    tags: ['fire', 'explosion'],
    compatibleClasses: 'all',
    descriptionPt: '+14 Poder de Ataque, +25% Fogo, +15% Área.',
    color: '#fb923c',
    statBonuses: { attackPower: 14, fireBonus: 0.25, areaMultiplier: 0.15 },
  },
  gr_blood_signet: {
    id: 'gr_blood_signet',
    namePt: 'Sinete Sanguíneo',
    slot: 'ring',
    rarity: 'epic',
    tags: ['bleed', 'physical'],
    compatibleClasses: 'all',
    descriptionPt: '+6% Roubo de Vida, +15 Ataque, +25% Sangramento.',
    color: '#dc2626',
    statBonuses: { lifesteal: 0.06, attackPower: 15, bleedBonus: 0.25 },
  },
};

export const RELIC_CATALOG: Record<string, DungeonRelicDef> = {
  rl_bleed_catalyst: {
    id: 'rl_bleed_catalyst',
    namePt: 'Cálice da Ruptura',
    rarity: 'epic',
    tags: ['bleed', 'rapid'],
    compatibleClasses: 'all',
    descriptionPt: 'Ao atingir 5 acúmulos de Sangramento, detona dano físico explosivo.',
    color: '#ef4444',
    statBonuses: { bleedBonus: 0.25, attackSpeed: 0.1 },
    specialHook: 'bleed_detonate',
  },
  rl_counter_bulwark: {
    id: 'rl_counter_bulwark',
    namePt: 'Núcleo do Contra-Golpe',
    rarity: 'epic',
    tags: ['heavy', 'counter'],
    compatibleClasses: 'all',
    descriptionPt: 'Ao receber dano com escudo ou armadura, libera uma onda de choque.',
    color: '#f59e0b',
    statBonuses: { armor: 8, thornsDamage: 24 },
    specialHook: 'counter_nova',
  },
  rl_frost_heart: {
    id: 'rl_frost_heart',
    namePt: 'Coração de Permafrost',
    rarity: 'rare',
    tags: ['frost', 'physical'],
    compatibleClasses: 'all',
    descriptionPt: 'Alvos congelados sofrem +35% de dano físico/impacto e +25 Escudo.',
    color: '#38bdf8',
    statBonuses: { frostBonus: 0.25, maxShield: 25 },
    specialHook: 'frost_armor',
  },
  rl_radiant_thurible: {
    id: 'rl_radiant_thurible',
    namePt: 'Relicário da Aurora',
    rarity: 'epic',
    tags: ['heal', 'shield'],
    compatibleClasses: 'all',
    descriptionPt: 'Toda cura recebida ou lançada restaura 40% do valor em Escudo.',
    color: '#fde047',
    statBonuses: { healPower: 0.25, maxShield: 35 },
    specialHook: 'radiant_aura',
  },
  rl_phoenix_cinder: {
    id: 'rl_phoenix_cinder',
    namePt: 'Brasa da Fênix',
    rarity: 'legendary',
    tags: ['fire', 'explosion'],
    compatibleClasses: 'all',
    descriptionPt: 'Ataques ígneos geram explosões em área e aumentam Área em 20%.',
    color: '#fb923c',
    statBonuses: { fireBonus: 0.35, areaMultiplier: 0.2 },
    specialHook: 'phoenix_ember',
  },
  rl_twin_mirror: {
    id: 'rl_twin_mirror',
    namePt: 'Espelho da Saraivada',
    rarity: 'legendary',
    tags: ['crit', 'multishot'],
    compatibleClasses: 'all',
    descriptionPt: '+1 Projétil adicional e acertos críticos disparam estilhaço extra.',
    color: '#a855f7',
    statBonuses: { projectileCountBonus: 1, critChance: 0.1 },
    specialHook: 'ricochet',
  },
  rl_spore_gland: {
    id: 'rl_spore_gland',
    namePt: 'Glândula Micelial',
    rarity: 'rare',
    tags: ['poison', 'duration'],
    compatibleClasses: 'all',
    descriptionPt: 'Inimigos que morrem envenenados espalham nuvem tóxica duradoura.',
    color: '#84cc16',
    statBonuses: { poisonBonus: 0.3, durationMultiplier: 0.2 },
    specialHook: 'shadow_echo',
  },
  rl_abyssal_hourglass: {
    id: 'rl_abyssal_hourglass',
    namePt: 'Ampulheta Abissal',
    rarity: 'epic',
    tags: ['duration', 'rapid'],
    compatibleClasses: 'all',
    descriptionPt: '+15% Redução de Recarga e +12% Velocidade de Ataque.',
    color: '#c084fc',
    statBonuses: { cooldownReduction: 0.15, attackSpeed: 0.12 },
  },
};

export const CONSUMABLE_CATALOG: Record<string, ConsumableDef> = {
  con_crimson_flask: {
    id: 'con_crimson_flask',
    namePt: 'Elixir Carmesim',
    descriptionPt: 'Restaura imediatamente 30% do HP máximo e limpa queimadura/veneno.',
    color: '#ef4444',
    charges: 2,
    effect: 'heal_burst',
  },
  con_aegis_scroll: {
    id: 'con_aegis_scroll',
    namePt: 'Pergaminho da Muralha',
    descriptionPt: 'Concede +65 Escudo temporário ao herói e aliados próximos.',
    color: '#38bdf8',
    charges: 2,
    effect: 'shield_wall',
  },
  con_frenzy_tonic: {
    id: 'con_frenzy_tonic',
    namePt: 'Tônico de Fúria',
    descriptionPt: 'Reduz recargas ativas pela metade e recupera 50 do Recurso de Classe.',
    color: '#f59e0b',
    charges: 2,
    effect: 'frenzy_tonic',
  },
  con_purify_amber: {
    id: 'con_purify_amber',
    namePt: 'Âmbar Purificador',
    descriptionPt: 'Cura 24% do HP e concede 1.4s de invulnerabilidade.',
    color: '#facc15',
    charges: 1,
    effect: 'purify_amber',
  },
};

export interface SynergyDefinition {
  id: string;
  namePt: string;
  descriptionPt: string;
  tags: [SynergyTag, SynergyTag];
  color: string;
}

export const SYNERGY_DEFINITIONS: SynergyDefinition[] = [
  {
    id: 'syn_arterial_frenzy',
    namePt: 'Hemorragia Veloz',
    descriptionPt: 'Sangramento + Ataque Rápido: golpes velozes multiplicam acúmulos de Sangramento e causam +20% DPS.',
    tags: ['bleed', 'rapid'],
    color: '#ef4444',
  },
  {
    id: 'syn_rot_miasma',
    namePt: 'Praga Persistente',
    descriptionPt: 'Veneno + Duração: toxinas duram mais tempo e causam +28% de dano contínuo.',
    tags: ['poison', 'duration'],
    color: '#84cc16',
  },
  {
    id: 'syn_pyre_detonation',
    namePt: 'Detonação Ígnea',
    descriptionPt: 'Fogo + Explosão: ataques de fogo detonam ondas explosivas em área.',
    tags: ['fire', 'explosion'],
    color: '#f97316',
  },
  {
    id: 'syn_shatter_impact',
    namePt: 'Estilhaço Glacial',
    descriptionPt: 'Gelo + Físico: alvos congelados sofrem +30% de dano físico e impacto.',
    tags: ['frost', 'physical'],
    color: '#38bdf8',
  },
  {
    id: 'syn_critical_hail',
    namePt: 'Granizo Crítico',
    descriptionPt: 'Crítico + Multi-Disparo: acertos críticos lançam projétil perfurante bônus.',
    tags: ['crit', 'multishot'],
    color: '#facc15',
  },
  {
    id: 'syn_sacred_bulwark',
    namePt: 'Égide Consagrada',
    descriptionPt: 'Cura + Escudo: toda cura converte 35% em Escudo protetor.',
    tags: ['heal', 'shield'],
    color: '#fde047',
  },
  {
    id: 'syn_iron_retaliation',
    namePt: 'Retaliação Sísmica',
    descriptionPt: 'Pesado + Contra-Ataque: ser atingido dispara choque ao redor com dano baseado na Armadura.',
    tags: ['heavy', 'counter'],
    color: '#d97706',
  },
];

export function collectPlayerTags(
  archetypeId: DungeonArchetypeId,
  evolutionId: string | null,
  weapon: WeaponDef | null,
  gear: Partial<Record<string, GearDef>>,
  relics: DungeonRelicDef[],
  extraUpgradeTags: SynergyTag[] = []
): Record<SynergyTag, number> {
  const counts: Record<SynergyTag, number> = {
    bleed: 0,
    rapid: 0,
    poison: 0,
    duration: 0,
    fire: 0,
    explosion: 0,
    frost: 0,
    physical: 0,
    crit: 0,
    multishot: 0,
    heal: 0,
    shield: 0,
    heavy: 0,
    counter: 0,
  };

  const arch = DUNGEON_ARCHETYPES[archetypeId];
  for (const t of arch.preferredTags.slice(0, 2)) counts[t] += 1;

  if (evolutionId && evolutionId in CLASS_EVOLUTIONS) {
    const evo = CLASS_EVOLUTIONS[evolutionId as keyof typeof CLASS_EVOLUTIONS];
    for (const t of evo.bonusTags) counts[t] += 1;
  }

  if (weapon) {
    for (const t of weapon.tags) counts[t] += 1;
  }
  for (const piece of Object.values(gear)) {
    if (!piece) continue;
    for (const t of piece.tags) counts[t] += 1;
  }
  for (const r of relics) {
    for (const t of r.tags) counts[t] += 1;
  }
  for (const t of extraUpgradeTags) {
    counts[t] += 1;
  }

  return counts;
}

export function computeActiveSynergies(tagCounts: Record<SynergyTag, number>): ActiveSynergy[] {
  const active: ActiveSynergy[] = [];
  for (const syn of SYNERGY_DEFINITIONS) {
    const [a, b] = syn.tags;
    const ca = tagCounts[a] || 0;
    const cb = tagCounts[b] || 0;
    if (ca >= 1 && cb >= 1 && ca + cb >= 3) {
      const tier: 1 | 2 = ca >= 2 && cb >= 2 ? 2 : 1;
      active.push({
        id: syn.id,
        namePt: syn.namePt,
        descriptionPt: syn.descriptionPt,
        tags: syn.tags,
        tier,
        color: syn.color,
      });
    }
  }
  return active;
}

export function recomputeDungeonPlayerStats(params: {
  archetypeId: DungeonArchetypeId;
  evolutionId: string | null;
  subjectId: SubjectId;
  level: number;
  weapon: WeaponDef | null;
  gear: Partial<Record<string, GearDef>>;
  relics: DungeonRelicDef[];
  upgradeDeltas: Partial<Omit<DungeonStatBlock, 'hp' | 'shield'>>[];
  previousHpRatio?: number;
  previousShield?: number;
}): { stats: DungeonStatBlock; activeSynergies: ActiveSynergy[]; extraTags: SynergyTag[] } {
  const arch = DUNGEON_ARCHETYPES[params.archetypeId];
  const stats = cloneStatBlock(arch.baseStats);

  // Subtle Vessel / Race flavor bonus from Subject
  const subj = SUBJECTS[params.subjectId];
  if (subj) {
    if (params.subjectId === 'human') stats.maxHp = Math.round(stats.maxHp * 1.08);
    if (params.subjectId === 'demon') stats.attackPower = Math.round(stats.attackPower * 1.08);
    if (params.subjectId === 'spirit') stats.cooldownReduction += 0.06;
    if (params.subjectId === 'elf') stats.areaMultiplier += 0.1;
    if (params.subjectId === 'vampire') stats.lifesteal += 0.03;
    if (params.subjectId === 'golem') stats.armor += 5;
    if (params.subjectId === 'frost_revenant') stats.frostBonus += 0.15;
    if (params.subjectId === 'seraph_vessel') stats.healPower += 0.15;
    if (params.subjectId === 'void_wraith') stats.critChance += 0.05;
    if (params.subjectId === 'clockwork_automaton') stats.attackSpeed += 0.08;
    if (params.subjectId === 'scholar') stats.durationMultiplier += 0.12;
    if (params.subjectId === 'jack_o_lantern') stats.fireBonus += 0.15;
  }

  // Natural level scaling
  const lvlOffset = Math.max(0, params.level - 1);
  stats.maxHp += lvlOffset * 14;
  stats.attackPower += lvlOffset * 3.5;

  // Evolution scaling (permanently elevates base form)
  if (params.evolutionId && params.evolutionId in CLASS_EVOLUTIONS) {
    const evo = CLASS_EVOLUTIONS[params.evolutionId as keyof typeof CLASS_EVOLUTIONS];
    applyStatDelta(stats, evo.baseStatsBonus);
  }

  // Weapon contribution
  if (params.weapon) {
    const lvlMult = 1 + (params.weapon.level - 1) * 0.18;
    stats.attackPower += Math.round(params.weapon.baseDamage * lvlMult);
    stats.attackSpeed *= params.weapon.attackRateMult;
    stats.critChance += params.weapon.critBonus;
    stats.projectileCountBonus += params.weapon.extraProjectiles;
  }

  // Gear & Relics
  for (const g of Object.values(params.gear)) {
    if (g) applyStatDelta(stats, g.statBonuses);
  }
  for (const r of params.relics) {
    applyStatDelta(stats, r.statBonuses);
  }

  // Level-up trait deltas
  for (const d of params.upgradeDeltas) {
    applyStatDelta(stats, d);
  }

  // Clamp sensible bounds
  stats.cooldownReduction = Math.min(0.52, Math.max(0, stats.cooldownReduction));
  stats.critChance = Math.min(0.85, Math.max(0.02, stats.critChance));
  stats.lifesteal = Math.min(0.18, Math.max(0, stats.lifesteal));
  stats.attackSpeed = Math.min(3.5, Math.max(0.5, stats.attackSpeed));
  stats.moveSpeed = Math.min(360, Math.max(120, stats.moveSpeed));

  const tagCounts = collectPlayerTags(
    params.archetypeId,
    params.evolutionId,
    params.weapon,
    params.gear,
    params.relics
  );
  const activeSynergies = computeActiveSynergies(tagCounts);

  // Real stat bonuses from active synergies
  for (const syn of activeSynergies) {
    const mult = syn.tier === 2 ? 1.5 : 1.0;
    if (syn.id === 'syn_arterial_frenzy') {
      stats.bleedBonus += 0.25 * mult;
      stats.attackSpeed += 0.1 * mult;
    } else if (syn.id === 'syn_rot_miasma') {
      stats.poisonBonus += 0.28 * mult;
      stats.durationMultiplier += 0.15 * mult;
    } else if (syn.id === 'syn_pyre_detonation') {
      stats.fireBonus += 0.25 * mult;
      stats.areaMultiplier += 0.15 * mult;
    } else if (syn.id === 'syn_shatter_impact') {
      stats.frostBonus += 0.22 * mult;
      stats.attackPower += Math.round(10 * mult);
    } else if (syn.id === 'syn_critical_hail') {
      stats.critChance += 0.08 * mult;
      stats.critMultiplier += 0.2 * mult;
    } else if (syn.id === 'syn_sacred_bulwark') {
      stats.healPower += 0.2 * mult;
      stats.maxShield += Math.round(25 * mult);
    } else if (syn.id === 'syn_iron_retaliation') {
      stats.armor += Math.round(5 * mult);
      stats.thornsDamage += Math.round(14 * mult);
    }
  }

  const ratio = params.previousHpRatio ?? 1;
  stats.hp = Math.max(1, Math.min(stats.maxHp, Math.round(stats.maxHp * ratio)));
  stats.shield = Math.min(stats.maxShield, params.previousShield ?? stats.maxShield);

  return { stats, activeSynergies, extraTags: [] };
}

function applyStatDelta(
  stats: DungeonStatBlock,
  delta: Partial<Omit<DungeonStatBlock, 'hp' | 'shield'>>
): void {
  if (delta.maxHp) stats.maxHp += delta.maxHp;
  if (delta.maxShield) stats.maxShield += delta.maxShield;
  if (delta.attackPower) stats.attackPower += delta.attackPower;
  if (delta.attackSpeed) stats.attackSpeed += delta.attackSpeed;
  if (delta.moveSpeed) stats.moveSpeed += delta.moveSpeed;
  if (delta.armor) stats.armor += delta.armor;
  if (delta.critChance) stats.critChance += delta.critChance;
  if (delta.critMultiplier) stats.critMultiplier += delta.critMultiplier;
  if (delta.cooldownReduction) stats.cooldownReduction += delta.cooldownReduction;
  if (delta.areaMultiplier) stats.areaMultiplier += delta.areaMultiplier;
  if (delta.durationMultiplier) stats.durationMultiplier += delta.durationMultiplier;
  if (delta.projectileCountBonus) stats.projectileCountBonus += delta.projectileCountBonus;
  if (delta.lifesteal) stats.lifesteal += delta.lifesteal;
  if (delta.healPower) stats.healPower += delta.healPower;
  if (delta.hpRegen) stats.hpRegen += delta.hpRegen;
  if (delta.thornsDamage) stats.thornsDamage += delta.thornsDamage;
  if (delta.bleedBonus) stats.bleedBonus += delta.bleedBonus;
  if (delta.poisonBonus) stats.poisonBonus += delta.poisonBonus;
  if (delta.fireBonus) stats.fireBonus += delta.fireBonus;
  if (delta.frostBonus) stats.frostBonus += delta.frostBonus;
}
