import {
  EnemyArchetype,
  EnemyRace,
  EnemyTier,
  PowerClass,
  SpellDefinition,
} from './types';

export interface RaceDefinition {
  id: EnemyRace;
  name: string;
  namePt: string;
  badgeColor: string;
  descriptionPt: string;
  weakTags: SpellDefinition['tag'][];
  resistTags: SpellDefinition['tag'][];
  freezeImmune?: boolean;
  bonusArmorRatio?: number;
  lifestealRatio?: number;
}

export const RACE_DEFINITIONS: Record<EnemyRace, RaceDefinition> = {
  aberration: {
    id: 'aberration',
    name: 'Aberration',
    namePt: 'Aberração',
    badgeColor: '#6ca375',
    descriptionPt: 'Organismos mutantes do Abismo que se multiplicam em enxame e expelem esporos.',
    weakTags: ['fire', 'wind'],
    resistTags: [],
  },
  voidborn: {
    id: 'voidborn',
    name: 'Voidborn',
    namePt: 'Nascido do Vazio',
    badgeColor: '#c084fc',
    descriptionPt: 'Predadores dimensionais que dobram o espaço e drenam energia vital.',
    weakTags: ['cosmic', 'electric'],
    resistTags: ['arcane'],
  },
  construct: {
    id: 'construct',
    name: 'Construct',
    namePt: 'Constructo',
    badgeColor: '#d9a74a',
    descriptionPt: 'Autômatos de ferro e bronze rúnico com blindagem pesada contra impactos físicos.',
    weakTags: ['electric'],
    resistTags: ['wind', 'fire'],
    bonusArmorRatio: 0.22,
  },
  infernal: {
    id: 'infernal',
    name: 'Infernal',
    namePt: 'Infernal',
    badgeColor: '#f97316',
    descriptionPt: 'Entidades de magma e brasa incandescente que avançam com força sísmica.',
    weakTags: ['frost', 'water'],
    resistTags: ['fire'],
  },
  undead: {
    id: 'undead',
    name: 'Undead',
    namePt: 'Morto-Vivo',
    badgeColor: '#34d399',
    descriptionPt: 'Restos necromânticos e ceifadores espectrais resistentes ao frio mortal.',
    weakTags: ['fire', 'arcane'],
    resistTags: ['frost'],
  },
  arachnid: {
    id: 'arachnid',
    name: 'Abyssal Arachnid',
    namePt: 'Aracnídeo',
    badgeColor: '#6ce856',
    descriptionPt: 'Caçadores ágeis que tecem teias paralisantes e deixam poças ácidas persistentes.',
    weakTags: ['fire', 'wind'],
    resistTags: [],
  },
  frostkin: {
    id: 'frostkin',
    name: 'Frostkin',
    namePt: 'Glacial',
    badgeColor: '#90e0ef',
    descriptionPt: 'Espíritos e colossos de gelo perpétuo imunes a congelamento.',
    weakTags: ['fire'],
    resistTags: ['frost', 'water'],
    freezeImmune: true,
  },
  celestial: {
    id: 'celestial',
    name: 'Fallen Celestial',
    namePt: 'Celestial Caído',
    badgeColor: '#f3d078',
    descriptionPt: 'Serafins e arcontes corrompidos que canalizam cruzes solares e relâmpagos.',
    weakTags: ['cosmic', 'arcane'],
    resistTags: ['electric'],
  },
  vampiric: {
    id: 'vampiric',
    name: 'Vampiric',
    namePt: 'Vampírico',
    badgeColor: '#ff5c6c',
    descriptionPt: 'Criaturas carmesins que drenam a vitalidade do alvo para regenerar suas feridas.',
    weakTags: ['fire', 'arcane'],
    resistTags: [],
    lifestealRatio: 0.25,
  },
  cosmic: {
    id: 'cosmic',
    name: 'Cosmic',
    namePt: 'Cósmico',
    badgeColor: '#d957c8',
    descriptionPt: 'Entidades astrais capazes de distorcer a gravidade e acelerar projéteis estelares.',
    weakTags: ['electric', 'fire'],
    resistTags: ['cosmic'],
  },
};

export interface PowerClassDefinition {
  id: PowerClass;
  numericTier: number;
  roman: string;
  labelPt: string;
  badgeColor: string;
  hpFactor: number;
  damageFactor: number;
}

export const POWER_CLASSES: Record<PowerClass, PowerClassDefinition> = {
  tier_1: { id: 'tier_1', numericTier: 1, roman: 'TIER I', labelPt: 'Classe I · Arauto', badgeColor: '#9e8f7a', hpFactor: 1.0, damageFactor: 1.0 },
  tier_2: { id: 'tier_2', numericTier: 2, roman: 'TIER II', labelPt: 'Classe II · Sentinela', badgeColor: '#a3d9b5', hpFactor: 1.15, damageFactor: 1.08 },
  tier_3: { id: 'tier_3', numericTier: 3, roman: 'TIER III', labelPt: 'Classe III · Inquisidor', badgeColor: '#5ce1f2', hpFactor: 1.32, damageFactor: 1.16 },
  tier_4: { id: 'tier_4', numericTier: 4, roman: 'TIER IV', labelPt: 'Classe IV · Colosso', badgeColor: '#f27d24', hpFactor: 1.50, damageFactor: 1.25 },
  tier_5: { id: 'tier_5', numericTier: 5, roman: 'TIER V', labelPt: 'Classe V · Matriarca', badgeColor: '#6ce856', hpFactor: 1.72, damageFactor: 1.35 },
  tier_6: { id: 'tier_6', numericTier: 6, roman: 'TIER VI', labelPt: 'Classe VI · Monarca', badgeColor: '#90e0ef', hpFactor: 1.96, damageFactor: 1.45 },
  tier_7: { id: 'tier_7', numericTier: 7, roman: 'TIER VII', labelPt: 'Classe VII · Arconte', badgeColor: '#ffe64d', hpFactor: 2.25, damageFactor: 1.58 },
  tier_8: { id: 'tier_8', numericTier: 8, roman: 'TIER VIII', labelPt: 'Classe VIII · Soberano', badgeColor: '#ff5c6c', hpFactor: 2.55, damageFactor: 1.72 },
  tier_9: { id: 'tier_9', numericTier: 9, roman: 'TIER IX', labelPt: 'Classe IX · Guardião', badgeColor: '#d9a74a', hpFactor: 2.90, damageFactor: 1.88 },
  tier_10: { id: 'tier_10', numericTier: 10, roman: 'TIER X • APEX', labelPt: 'Classe X · Ápice Cósmico', badgeColor: '#d957c8', hpFactor: 3.35, damageFactor: 2.10 },
};

export const RANK_LABELS_PT: Record<EnemyTier, string> = {
  normal: 'Comum',
  elite: 'Elite',
  miniboss: 'Minichefe',
  boss: 'Chefe',
};

export const ARCHETYPE_DEFAULT_RACE: Record<EnemyArchetype, EnemyRace> = {
  crawler: 'aberration',
  spitter: 'aberration',
  plague_carrier: 'aberration',
  stalker: 'voidborn',
  rift_hunter: 'voidborn',
  soul_drainer: 'voidborn',
  bulwark: 'construct',
  artillery: 'construct',
  chrono_gear: 'construct',
  leaper: 'infernal',
  goliath: 'infernal',
  summoner: 'undead',
  elite: 'voidborn',
  brood_weaver: 'arachnid',
  frost_sentinel: 'frostkin',
  fallen_acolyte: 'celestial',
  blood_thrall: 'vampiric',
  star_wraith: 'cosmic',
};

export function getDefaultPowerClassForEnemy(tier: EnemyTier, wave: number): PowerClass {
  if (tier === 'normal') {
    if (wave >= 18) return 'tier_4';
    if (wave >= 10) return 'tier_3';
    if (wave >= 5) return 'tier_2';
    return 'tier_1';
  }
  if (tier === 'elite') {
    if (wave >= 20) return 'tier_6';
    if (wave >= 12) return 'tier_5';
    if (wave >= 6) return 'tier_4';
    return 'tier_3';
  }
  if (tier === 'miniboss') {
    if (wave >= 20) return 'tier_7';
    if (wave >= 12) return 'tier_6';
    return 'tier_5';
  }
  return 'tier_5';
}

export function getRaceSpellDamageMultiplier(
  race: EnemyRace,
  spellTag?: SpellDefinition['tag']
): number {
  if (!spellTag) return 1.0;
  const def = RACE_DEFINITIONS[race];
  if (!def) return 1.0;
  if (def.weakTags.includes(spellTag)) return 1.25;
  if (def.resistTags.includes(spellTag)) return 0.78;
  return 1.0;
}

export interface EnemyTypeCodexEntry {
  id: EnemyArchetype;
  name: string;
  namePt: string;
  race: EnemyRace;
  defaultTier: EnemyTier;
  swarmRolePt: string;
  swarmBehaviorPt: string;
  combatTipsPt: string;
}

export const ENEMY_TYPE_CODEX: EnemyTypeCodexEntry[] = [
  {
    id: 'crawler',
    name: 'Abyssal Crawler',
    namePt: 'Rastejante Abissal',
    race: ARCHETYPE_DEFAULT_RACE.crawler,
    defaultTier: 'normal',
    swarmRolePt: 'Enxame Básico',
    swarmBehaviorPt: 'Avança em bandos densos e circunda o jogador por todos os lados para fechar rotas de fuga.',
    combatTipsPt: 'Frágil individualmente; magias de área ou perfuração limpam grandes grupos.',
  },
  {
    id: 'stalker',
    name: 'Void Stalker',
    namePt: 'Espreitador do Vazio',
    race: ARCHETYPE_DEFAULT_RACE.stalker,
    defaultTier: 'normal',
    swarmRolePt: 'Flanqueador Veloz',
    swarmBehaviorPt: 'Corre mais rápido que a horda comum para interceptar o trajeto do jogador em movimentos diagonais.',
    combatTipsPt: 'Vulnerável a dano Cósmico e Elétrico; evite recuar em linha reta.',
  },
  {
    id: 'spitter',
    name: 'Spore Spitter',
    namePt: 'Cuspideira de Esporos',
    race: ARCHETYPE_DEFAULT_RACE.spitter,
    defaultTier: 'normal',
    swarmRolePt: 'Artilharia Orgânica',
    swarmBehaviorPt: 'Mantém distância média (170–260px), recua se você se aproximar e dispara projéteis de esporos.',
    combatTipsPt: 'Fogo e Vento causam +25% de dano e interrompem sua linha de disparo.',
  },
  {
    id: 'plague_carrier',
    name: 'Plague Carrier',
    namePt: 'Portador da Praga',
    race: ARCHETYPE_DEFAULT_RACE.plague_carrier,
    defaultTier: 'normal',
    swarmRolePt: 'Negação de Área',
    swarmBehaviorPt: 'Marcha junto ao enxame deixando poças tóxicas no caminho e explode em veneno ao morrer.',
    combatTipsPt: 'Não permaneça parado sobre o rastro esverdeado após abatê-lo.',
  },
  {
    id: 'bulwark',
    name: 'Runic Bulwark',
    namePt: 'Baluarte Rúnico',
    race: ARCHETYPE_DEFAULT_RACE.bulwark,
    defaultTier: 'normal',
    swarmRolePt: 'Linha de Frente Blindada',
    swarmBehaviorPt: 'Avança lentamente na vanguarda da horda absorvendo golpes e resistindo a empurrões.',
    combatTipsPt: 'Possui alta blindagem e resiste a Fogo/Vento; use magia Elétrica (+25% dano).',
  },
  {
    id: 'artillery',
    name: 'Siege Automaton',
    namePt: 'Artilharia Rúnica',
    race: ARCHETYPE_DEFAULT_RACE.artillery,
    defaultTier: 'normal',
    swarmRolePt: 'Canhoneiro em Leque',
    swarmBehaviorPt: 'Posiciona-se à distância (220–360px) atrás dos tanques e dispara rajadas triplas em leque.',
    combatTipsPt: 'Quebre sua blindagem com Relâmpagos ou ataques Elétricos encadeados.',
  },
  {
    id: 'chrono_gear',
    name: 'Chrono Gear',
    namePt: 'Engrenagem Temporal',
    race: ARCHETYPE_DEFAULT_RACE.chrono_gear,
    defaultTier: 'normal',
    swarmRolePt: 'Autômato Acelerador',
    swarmBehaviorPt: 'Avança em formação compacta disparando projéteis temporais que ganham velocidade no trajeto.',
    combatTipsPt: 'Combina armadura de Constructo com disparo acelerado; priorize dano Elétrico.',
  },
  {
    id: 'leaper',
    name: 'Infernal Leaper',
    namePt: 'Saltador Infernal',
    race: ARCHETYPE_DEFAULT_RACE.leaper,
    defaultTier: 'normal',
    swarmRolePt: 'Emboscada Aérea',
    swarmBehaviorPt: 'Telegrafa o salto por 0,65s e salta rapidamente até 180px sobre sua posição em meio ao enxame.',
    combatTipsPt: 'Desvie lateralmente ao ver o sinal de salto; fraco contra Gelo e Água.',
  },
  {
    id: 'rift_hunter',
    name: 'Rift Hunter',
    namePt: 'Caçador de Fendas',
    race: ARCHETYPE_DEFAULT_RACE.rift_hunter,
    defaultTier: 'normal',
    swarmRolePt: 'Teletransportador',
    swarmBehaviorPt: 'Telegrafa um portal e surge subitamente atrás ou ao lado do jogador para quebrar o kiting.',
    combatTipsPt: 'Mantenha movimento constante e use ataques Cósmicos ou Elétricos.',
  },
  {
    id: 'summoner',
    name: 'Necrotic Summoner',
    namePt: 'Invocador Necrótico',
    race: ARCHETYPE_DEFAULT_RACE.summoner,
    defaultTier: 'normal',
    swarmRolePt: 'Multiplicador de Horda',
    swarmBehaviorPt: 'Recua na retaguarda do enxame enquanto conjura novos Rastejantes continuamente.',
    combatTipsPt: 'Elimine primeiro para evitar saturação do enxame; fraco contra Fogo e Arcano.',
  },
  {
    id: 'soul_drainer',
    name: 'Soul Drainer',
    namePt: 'Sugador de Almas',
    race: ARCHETYPE_DEFAULT_RACE.soul_drainer,
    defaultTier: 'normal',
    swarmRolePt: 'Dreno de Proximidade',
    swarmBehaviorPt: 'Aproxima-se até 165px e canaliza um feixe contínuo de dreno vital enquanto acompanha o grupo.',
    combatTipsPt: 'Saia do raio do feixe imediatamente ou elimine com magia Cósmica/Elétrica.',
  },
  {
    id: 'brood_weaver',
    name: 'Brood Weaver',
    namePt: 'Tecelã da Ninhada',
    race: ARCHETYPE_DEFAULT_RACE.brood_weaver,
    defaultTier: 'normal',
    swarmRolePt: 'Armadilha de Teia',
    swarmBehaviorPt: 'Ataca à média distância e, ao morrer, pode soltar teias paralisantes que prendem o movimento.',
    combatTipsPt: 'Queime com magias de Fogo ou Vento (+25%) antes que fechem o corredor.',
  },
  {
    id: 'frost_sentinel',
    name: 'Frost Sentinel',
    namePt: 'Sentinela Glacial',
    race: ARCHETYPE_DEFAULT_RACE.frost_sentinel,
    defaultTier: 'normal',
    swarmRolePt: 'Escudo Gélido',
    swarmBehaviorPt: 'Entra no campo com barreira de gelo (+25% HP em escudo) e dispara lanças criogênicas.',
    combatTipsPt: 'Imune a congelamento e resistente a Gelo/Água; derreta com Fogo (+25%).',
  },
  {
    id: 'fallen_acolyte',
    name: 'Fallen Acolyte',
    namePt: 'Acólito Caído',
    race: ARCHETYPE_DEFAULT_RACE.fallen_acolyte,
    defaultTier: 'normal',
    swarmRolePt: 'Disparo Duplo Solar',
    swarmBehaviorPt: 'Mantém distância tática em enxame e dispara feixes solares duplos em ângulo cruzado.',
    combatTipsPt: 'Resiste a Eletricidade; vulnerável a Cósmico e Arcano (+25% dano).',
  },
  {
    id: 'blood_thrall',
    name: 'Blood Thrall',
    namePt: 'Servo Sanguíneo',
    race: ARCHETYPE_DEFAULT_RACE.blood_thrall,
    defaultTier: 'normal',
    swarmRolePt: 'Enxame Vampírico Veloz',
    swarmBehaviorPt: 'Investe com velocidade amplificada (+12%) e regenera 25% do dano causado ao jogador.',
    combatTipsPt: 'Não troque dano corpo a corpo; abata à distância com Fogo ou Arcano.',
  },
  {
    id: 'star_wraith',
    name: 'Star Wraith',
    namePt: 'Espectro Estelar',
    race: ARCHETYPE_DEFAULT_RACE.star_wraith,
    defaultTier: 'normal',
    swarmRolePt: 'Orbital Teleguiado',
    swarmBehaviorPt: 'Orbita o jogador a média distância disparando orbes cósmicos teleguiados persistentes.',
    combatTipsPt: 'Resiste a dano Cósmico; use Eletricidade ou Fogo para abatê-lo rápido.',
  },
  {
    id: 'goliath',
    name: 'Infernal Goliath',
    namePt: 'Golias Infernal',
    race: ARCHETYPE_DEFAULT_RACE.goliath,
    defaultTier: 'miniboss',
    swarmRolePt: 'Minichefe Colossal',
    swarmBehaviorPt: 'Avança como colosso de grande escala (250%), abrindo caminho no centro do enxame com vida elevada.',
    combatTipsPt: 'Concede 7x mais XP; magias de Gelo e Água causam +25% de dano.',
  },
  {
    id: 'elite',
    name: 'Abyssal Elite',
    namePt: 'Elite do Abismo',
    race: ARCHETYPE_DEFAULT_RACE.elite,
    defaultTier: 'elite',
    swarmRolePt: 'Comandante Mutado',
    swarmBehaviorPt: 'Lidera a horda com até 3 modificadores (Pressa, Regeneração, Aura Invocadora, Escudo ou Morte Explosiva).',
    combatTipsPt: 'Concede 14 XP e chance de Baú; observe suas auras antes de se aproximar.',
  },
];

