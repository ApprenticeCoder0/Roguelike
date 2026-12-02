import { SubjectDefinition, ClassDefinition, SubjectId, ClassId } from './types';

export interface SpiritContractSpec {
  id: string;
  element: 'fire' | 'stone' | 'divine';
  tier: 'common' | 'elite' | 'king' | 'god';
  name: string;
  namePt: string;
  shardCost: number;
  minLevel: number;
  requiresSpiritMastery?: number;
  damage: number;
  cooldown: number;
  descriptionPt: string;
  color: string;
}

export const ELEMENTALIST_CONTRACTS: SpiritContractSpec[] = [
  {
    id: 'fire_spirit_common',
    element: 'fire',
    tier: 'common',
    name: 'Lesser Ember Spirit',
    namePt: 'Espírito de Fogo Comum',
    shardCost: 0,
    minLevel: 1,
    damage: 38,
    cooldown: 1.2,
    descriptionPt: 'Dispara faíscas flamejantes contínuas nos inimigos próximos.',
    color: '#f97316',
  },
  {
    id: 'stone_spirit_common',
    element: 'stone',
    tier: 'common',
    name: 'Lesser Basalt Spirit',
    namePt: 'Espírito de Pedra Comum',
    shardCost: 15,
    minLevel: 2,
    damage: 46,
    cooldown: 1.8,
    descriptionPt: 'Arremessa estilhaços rochosos pesados com alto impacto e empurrão.',
    color: '#a8a29e',
  },
  {
    id: 'fire_spirit_elite',
    element: 'fire',
    tier: 'elite',
    name: 'Ignis Vanguard Spirit',
    namePt: 'Espírito de Fogo de Elite',
    shardCost: 35,
    minLevel: 4,
    damage: 92,
    cooldown: 1.4,
    descriptionPt: 'Lança esferas solares explosivas que aplicam Queimadura.',
    color: '#ef4444',
  },
  {
    id: 'stone_spirit_elite',
    element: 'stone',
    tier: 'elite',
    name: 'Monolith Warden Spirit',
    namePt: 'Espírito de Pedra de Elite',
    shardCost: 35,
    minLevel: 4,
    damage: 110,
    cooldown: 2.2,
    descriptionPt: 'Esmaga o solo com ondas sísmicas que atordoam e desaceleram hordas.',
    color: '#d6d3d1',
  },
  {
    id: 'fire_spirit_king',
    element: 'fire',
    tier: 'king',
    name: 'Solaris — Fire Spirit King',
    namePt: 'Rei Espírito do Fogo',
    shardCost: 75,
    minLevel: 7,
    damage: 210,
    cooldown: 1.9,
    descriptionPt: 'Conjura pilares infernais em cascata por toda a arena.',
    color: '#facc15',
  },
  {
    id: 'stone_spirit_king',
    element: 'stone',
    tier: 'king',
    name: 'Terravorn — Stone Spirit King',
    namePt: 'Rei Espírito da Pedra',
    shardCost: 75,
    minLevel: 7,
    damage: 240,
    cooldown: 2.6,
    descriptionPt: 'Invoca meteoros telúricos e fortalece a armadura do Elementalista.',
    color: '#c89d54',
  },
  {
    id: 'god_of_spirits',
    element: 'divine',
    tier: 'god',
    name: 'God of Spirits',
    namePt: 'Deus dos Espíritos',
    shardCost: 140,
    minLevel: 10,
    requiresSpiritMastery: 4, // Requires at least 4 prior spirit contracts active/unlocked
    damage: 420,
    cooldown: 1.35,
    descriptionPt: 'Contrato Lendário Supremo: irradia tempestades elementais combinadas de Fogo, Pedra e Luz.',
    color: '#fff5e4',
  },
];

export const SUBJECTS: Record<SubjectId, SubjectDefinition> = {
  human: {
    id: 'human',
    name: 'Human',
    namePt: 'Humano',
    description: 'The resilient mortal survivor of the arcane apocalypse.',
    descriptionPt: 'O mortal resiliente sobrevivente do apocalipse arcano.',
    color: '#c89d54',
    glowColor: '#8c6626',
    bonusText: '+15% Max HP, +5% Movement Speed',
    bonusTextPt: '+15% HP Máximo, +5% Velocidade de Movimento',
    apply: (stats) => {
      stats.maxHp = Math.round(stats.maxHp * 1.15);
      stats.hp = stats.maxHp;
      stats.moveSpeed += 8;
    },
  },
  demon: {
    id: 'demon',
    name: 'Demon',
    namePt: 'Demônio',
    description: 'A creature born from the abyssal rift seeking violent destruction.',
    descriptionPt: 'Criatura nascida da fenda abissal em busca de destruição violenta.',
    color: '#c43c35',
    glowColor: '#8f2622',
    bonusText: '+20% Attack Amplify, +6% Crit Rate',
    bonusTextPt: '+20% Amplificação de Ataque, +6% Taxa Crítica',
    apply: (stats) => {
      stats.attackAmplify += 0.20;
      stats.critRate += 0.06;
      stats.critDamage += 0.25;
    },
  },
  spirit: {
    id: 'spirit',
    name: 'Spirit',
    namePt: 'Espírito',
    description: 'An ethereal phantom wisp that drifts weightlessly through void hordes.',
    descriptionPt: 'Espectro fantasmagórico que flutua sem peso pelas hordas do vazio.',
    color: '#9c6ba6',
    glowColor: '#6b4380',
    bonusText: '+12% Movement Speed, +10% Cooldown Reduction',
    bonusTextPt: '+12% Velocidade de Movimento, +10% Redução de Recarga',
    apply: (stats) => {
      stats.moveSpeed += 18;
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.10);
      stats.evasionRate += 0.05;
    },
  },
  elf: {
    id: 'elf',
    name: 'Elf',
    namePt: 'Elfo',
    description: 'Ancient weaver attuned to nature and celestial ley lines.',
    descriptionPt: 'Antigo tecelão sintonizado com as linhas de força celestiais.',
    color: '#4e9a67',
    glowColor: '#2d6140',
    bonusText: '+25% All Magics Size, +15% Duration',
    bonusTextPt: '+25% Tamanho de Magias, +15% Duração',
    apply: (stats) => {
      stats.sizeMultiplier += 0.25;
      stats.durationMultiplier += 0.15;
    },
  },
  jack_o_lantern: {
    id: 'jack_o_lantern',
    name: "Jack-o'-lantern",
    namePt: 'Cabeça de Abóbora',
    description: 'Mystic spirit of harvest that hungrily devours mana essence.',
    descriptionPt: 'Espírito místico da colheita que devora avidamente a essência da mana.',
    color: '#d96b27',
    glowColor: '#8f3f16',
    bonusText: '+80% Pickup Radius, +25% Mana Gain',
    bonusTextPt: '+80% Raio de Coleta, +25% Ganho de Mana',
    apply: (stats) => {
      stats.itemPickupRange = Math.round(stats.itemPickupRange * 1.8);
      stats.manaGainMultiplier += 0.25;
    },
  },
  scholar: {
    id: 'scholar',
    name: 'Scholar',
    namePt: 'Erudito',
    description: 'Devoted researcher possessing deep forbidden grimoire wisdom.',
    descriptionPt: 'Pesquisador devoto detentor da sabedoria dos grimórios proibidos.',
    color: '#f3d078',
    glowColor: '#b58d43',
    bonusText: '+30% Mana Gain, +10% Attack, +1.0 HP Regen/s',
    bonusTextPt: '+30% Ganho de Mana, +10% Ataque, +1.0 Regen HP/s',
    apply: (stats) => {
      stats.manaGainMultiplier += 0.30;
      stats.attack += 10;
      stats.hpRegen += 1.0;
    },
  },
  vampire: {
    id: 'vampire',
    name: 'Vampire',
    namePt: 'Vampiro',
    description: 'Immortal crimson noble who harvests life essence from slain foes.',
    descriptionPt: 'Nobre imortal das linhagens carmesins que converte abates em vitalidade.',
    color: '#9f1239',
    glowColor: '#5c0a1e',
    bonusText: '+12 Attack, +0.4 Kill Heal, +8% Move Speed',
    bonusTextPt: '+12 Ataque, +0.4 Cura por Abate, +8% Velocidade',
    apply: (stats) => {
      stats.attack += 12;
      stats.killHealAmount += 0.4;
      stats.moveSpeed += 12;
    },
  },
  golem: {
    id: 'golem',
    name: 'Runic Golem',
    namePt: 'Golem Rúnico',
    description: 'Basalt automaton animated by ancient runes, built as a living fortress.',
    descriptionPt: 'Autômato de basalto animado por runas ancestrais, erguido como fortaleza viva.',
    color: '#a8a29e',
    glowColor: '#57534e',
    bonusText: '+35% Max HP, +8 Armor, +40 Shield',
    bonusTextPt: '+35% HP Máximo, +8 Armadura, +40 Escudo',
    apply: (stats) => {
      stats.maxHp = Math.round(stats.maxHp * 1.35);
      stats.hp = stats.maxHp;
      stats.armor += 8;
      stats.maxShield += 40;
      stats.shield = Math.min(stats.maxShield, stats.shield + 40);
    },
  },
  seraph_vessel: {
    id: 'seraph_vessel',
    name: 'Seraphic Vessel',
    namePt: 'Receptáculo Seráfico',
    description: 'Sanctified astral shell sustaining radiant barriers and holy wrath.',
    descriptionPt: 'Casca consagrada por luz astral que sustenta barreiras sagradas contínuas.',
    color: '#fef08a',
    glowColor: '#ca8a04',
    bonusText: '+55 Shield, +2.0 HP Regen/s, +15% Boss/Elite Dmg',
    bonusTextPt: '+55 Escudo, +2.0 Regen HP/s, +15% Dano vs Elites/Chefes',
    apply: (stats) => {
      stats.maxShield += 55;
      stats.shield = Math.min(stats.maxShield, stats.shield + 55);
      stats.hpRegen += 2.0;
      stats.eliteDamageBonus += 0.15;
    },
  },
  void_wraith: {
    id: 'void_wraith',
    name: 'Void Wraith',
    namePt: 'Espectro do Vazio',
    description: 'Dimensional phantom that bends shadow to evade blows and strike vitals.',
    descriptionPt: 'Entidade entre fendas dimensionais que dobra reflexos e golpes letais.',
    color: '#a855f7',
    glowColor: '#581c87',
    bonusText: '+12% Evasion, +10% Crit Rate, +12% CDR',
    bonusTextPt: '+12% Esquiva, +10% Taxa Crítica, +12% Redução de Recarga',
    apply: (stats) => {
      stats.evasionRate = Math.min(0.5, stats.evasionRate + 0.12);
      stats.critRate += 0.10;
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.12);
    },
  },
  frost_revenant: {
    id: 'frost_revenant',
    name: 'Frost Revenant',
    namePt: 'Revenante Glacial',
    description: 'Knight preserved in eternal permafrost expanding arctic dominion.',
    descriptionPt: 'Cavaleiro preservado em gelo eterno cuja presença expande e prolonga magias.',
    color: '#38bdf8',
    glowColor: '#0369a1',
    bonusText: '+25% Duration, +20% Size, +10% Damage Reduction',
    bonusTextPt: '+25% Duração, +20% Área, +10% Redução de Dano',
    apply: (stats) => {
      stats.durationMultiplier += 0.25;
      stats.sizeMultiplier += 0.20;
      stats.damageTakenReduction = Math.min(0.75, stats.damageTakenReduction + 0.10);
    },
  },
  clockwork_automaton: {
    id: 'clockwork_automaton',
    name: 'Clockwork Automaton',
    namePt: 'Autômato Temporal',
    description: 'Precision astral mechanism empowering summoned constructs and cadence.',
    descriptionPt: 'Mecanismo arcano de precisão movido a engrenagens que fortalece invocações.',
    color: '#fbbf24',
    glowColor: '#92400e',
    bonusText: '+1 Summon Cap, +30% Summon Dmg, +10% CDR',
    bonusTextPt: '+1 Limite Invocação, +30% Dano Invocações, +10% Recarga',
    apply: (stats) => {
      stats.bonusSummonCap += 1;
      stats.summonDamageMult += 0.30;
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.10);
    },
  },
};

export const CLASSES: Record<ClassId, ClassDefinition> = {
  wizard: {
    id: 'wizard',
    name: 'Wizard',
    namePt: 'Mago',
    startingSpell: 'energy_bolt',
    description: 'Master of raw concentrated energy missiles.',
    descriptionPt: 'Mestre dos projéteis de energia concentrada.',
    perkText: 'Starts with Energy Bolt · Active: Arcane Nova',
    perkTextPt: 'Inicia com Raio de Energia · Ativa: Nova Arcana',
    color: '#6b9ac4',
    icon: 'sparkles',
    activeSkill: {
      id: 'arcane_nova',
      name: 'Arcane Salvo',
      namePt: 'Salva Arcana',
      description: 'Fires 12 piercing arcane bolts in a 360° ring.',
      descriptionPt: 'Dispara 12 mísseis arcanos perfurantes em 360°.',
      cooldown: 10,
      icon: 'sparkles',
      color: '#6b9ac4',
    },
    apply: (stats) => {
      stats.attack += 10;
    },
  },
  pyromancer: {
    id: 'pyromancer',
    name: 'Pyromancer',
    namePt: 'Piromante',
    startingSpell: 'fireball',
    description: 'Lord of volcanic devastation and hellfire blasts.',
    descriptionPt: 'Senhor da devastação vulcânica e chamas infernais.',
    perkText: 'Starts with Fireball · +15% Attack Amplify · Active: Inferno Ring',
    perkTextPt: 'Inicia com Bola de Fogo · +15% Amplificação · Ativa: Anel Infernal',
    color: '#d96b27',
    icon: 'flame',
    activeSkill: {
      id: 'inferno_ring',
      name: 'Inferno Eruption',
      namePt: 'Erupção Infernal',
      description: 'Detonates fiery blasts around the caster igniting swarms.',
      descriptionPt: 'Detona explosões de magma ao redor incinerando enxames.',
      cooldown: 11,
      icon: 'flame',
      color: '#d96b27',
    },
    apply: (stats) => {
      stats.attackAmplify += 0.15;
    },
  },
  electromancer: {
    id: 'electromancer',
    name: 'Electromancer',
    namePt: 'Eletromante',
    startingSpell: 'thunderstorm',
    description: 'Channels high-voltage celestial lightning storms.',
    descriptionPt: 'Canaliza tempestades de relâmpagos celestiais de alta voltagem.',
    perkText: 'Starts with Thunderstorm · +8% CDR · Active: Thunder Surge',
    perkTextPt: 'Inicia com Tempestade · +8% Recarga · Ativa: Surto Voltaico',
    color: '#e5b94c',
    icon: 'zap',
    activeSkill: {
      id: 'thunder_surge',
      name: 'Voltage Discharge',
      namePt: 'Descarga Voltaica',
      description: 'Strikes up to 8 nearby enemies with chaining thunderbolts.',
      descriptionPt: 'Atinge até 8 inimigos próximos com relâmpagos em cadeia.',
      cooldown: 10,
      icon: 'zap',
      color: '#e5b94c',
    },
    apply: (stats) => {
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.08);
    },
  },
  shaman: {
    id: 'shaman',
    name: 'Shaman',
    namePt: 'Xamã',
    startingSpell: 'cyclone',
    description: 'Conjures wandering tornados that trap and shred enemies.',
    descriptionPt: 'Invoca tornados errantes que prendem e trituram inimigos.',
    perkText: 'Starts with Cyclone · +25% Duration · Active: Tempest Pulse',
    perkTextPt: 'Inicia com Ciclone · +25% Duração · Ativa: Pulso da Tempestade',
    color: '#5ca372',
    icon: 'wind',
    activeSkill: {
      id: 'tempest_pulse',
      name: 'Gale Repulsion',
      namePt: 'Repulsão de Vendaval',
      description: 'Pushes back surrounding fiends and restores 10% HP.',
      descriptionPt: 'Empurra monstros ao redor e restaura 10% de HP.',
      cooldown: 12,
      icon: 'wind',
      color: '#5ca372',
    },
    apply: (stats) => {
      stats.durationMultiplier += 0.25;
    },
  },
  lich: {
    id: 'lich',
    name: 'Lich — Master of the Undead',
    namePt: 'Lich — Mestre dos Mortos-Vivos',
    startingSpell: 'frost_nova',
    description: 'True necromancer raising fallen fiends as skeleton warriors, archers & bone knights.',
    descriptionPt: 'Necromante supremo que ergue inimigos caídos em um exército de mortos-vivos.',
    perkText: 'Raises fallen enemies as Skeleton Warriors/Archers · Active: Corpse Sacrifice',
    perkTextPt: 'Ergue caídos como Esqueletos Guerreiros/Arqueiros · Ativa: Sacrifício Necrótico',
    color: '#68a6a6',
    icon: 'skull',
    activeSkill: {
      id: 'undead_sacrifice',
      name: 'Necrotic Sacrifice',
      namePt: 'Sacrifício Necrótico',
      description: 'Sacrifices up to 4 undead minions to unleash massive cursed detonations.',
      descriptionPt: 'Sacrifica até 4 mortos-vivos para causar detonações necróticas devastadoras.',
      cooldown: 10,
      resourceName: 'SOULS',
      resourceCost: 0,
      icon: 'skull',
      color: '#34d399',
    },
    apply: (stats) => {
      stats.sizeMultiplier += 0.15;
      stats.summonDamageMult += 0.25;
      stats.bonusSummonCap += 2;
    },
  },
  sorcerer: {
    id: 'sorcerer',
    name: 'Sorcerer',
    namePt: 'Feiticeiro',
    startingSpell: 'arcane_ray',
    description: 'Fires intense piercing rays of pure magical radiation.',
    descriptionPt: 'Dispara raios perfurantes intensos de radiação mágica.',
    perkText: 'Starts with Arcane Ray · +15 Attack · Active: Prismatic Beam',
    perkTextPt: 'Inicia com Raio Arcano · +15 Ataque · Ativa: Feixe Prismático',
    color: '#9c6ba6',
    icon: 'activity',
    activeSkill: {
      id: 'prismatic_beam',
      name: 'Prism Burst',
      namePt: 'Ruptura Prismática',
      description: 'Fires 4 sweeping arcane laser beams in a cross.',
      descriptionPt: 'Dispara 4 lasers arcanos cortantes em cruz.',
      cooldown: 11,
      icon: 'activity',
      color: '#9c6ba6',
    },
    apply: (stats) => {
      stats.attack += 15;
    },
  },
  astronomer: {
    id: 'astronomer',
    name: 'Astronomer',
    namePt: 'Astrônomo',
    startingSpell: 'satellite',
    description: 'Orchestrates revolving orbital spheres like a celestial shield.',
    descriptionPt: 'Rege esferas orbitais giratórias como um escudo celeste.',
    perkText: 'Starts with Satellite (+1 Sphere) · Active: Gravity Collapse',
    perkTextPt: 'Inicia com Satélite (+1 Esfera) · Ativa: Colapso Gravitacional',
    color: '#d9a441',
    icon: 'orbit',
    activeSkill: {
      id: 'starfall_pulse',
      name: 'Meteor Starfall',
      namePt: 'Queda Estelar',
      description: 'Drops 3 celestial star blasts onto nearby enemy clusters.',
      descriptionPt: 'Lança 3 impactos estelares sobre aglomerados próximos.',
      cooldown: 11,
      icon: 'orbit',
      color: '#d9a441',
    },
    apply: (stats) => {
      stats.sizeMultiplier += 0.10;
    },
  },
  bishop: {
    id: 'bishop',
    name: 'Bishop',
    namePt: 'Bispo',
    startingSpell: 'magic_circle',
    description: 'Inscribes glowing runic pentagrams that sanctify the caster.',
    descriptionPt: 'Inscreve pentagramas rúnicos que santificam o conjurador.',
    perkText: 'Starts with Magic Circle · +10% CDR · Active: Sanctify',
    perkTextPt: 'Inicia com Círculo Mágico · +10% Recarga · Ativa: Santificar',
    color: '#f3d078',
    icon: 'circle-dot',
    activeSkill: {
      id: 'sanctify_pulse',
      name: 'Holy Benediction',
      namePt: 'Bênção Sagrada',
      description: 'Grants +45 Barrier Shield and burns nearby unholy monsters.',
      descriptionPt: 'Concede +45 de Escudo e purifica inimigos ao redor.',
      cooldown: 12,
      icon: 'circle-dot',
      color: '#f3d078',
    },
    apply: (stats) => {
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.10);
      stats.maxShield += 30;
      stats.shield += 30;
    },
  },
  summoner: {
    id: 'summoner',
    name: 'Summoner',
    namePt: 'Invocador',
    startingSpell: 'spirit',
    description: 'Calls upon ancestral spirit wisps that relentlessly hunt targets.',
    descriptionPt: 'Convoca espíritos ancestrais que perseguem alvos implacavelmente.',
    perkText: 'Starts with Spirit (+1 Wisp) · +20% Summon Damage · Active: Phantom Swarm',
    perkTextPt: 'Inicia com Espírito (+1 Fogo-Fátuo) · Ativa: Enxame Espectral',
    color: '#8c6999',
    icon: 'ghost',
    activeSkill: {
      id: 'phantom_swarm',
      name: 'Spectral Swarm',
      namePt: 'Enxame Espectral',
      description: 'Releases 8 homing phantom wisps seeking priority targets.',
      descriptionPt: 'Libera 8 espíritos teleguiados buscando ameaças prioritárias.',
      cooldown: 9,
      icon: 'ghost',
      color: '#c084fc',
    },
    apply: (stats) => {
      stats.attackAmplify += 0.10;
      stats.summonDamageMult += 0.20;
    },
  },
  magma_mage: {
    id: 'magma_mage',
    name: 'Magma Mage',
    namePt: 'Mago do Magma',
    startingSpell: 'meteor',
    description: 'Drops colossal molten meteors leaving scorched devastation.',
    descriptionPt: 'Faz cair meteoros de magma colossal deixando destruição calcinada.',
    perkText: 'Starts with Meteor · +20% Size · Active: Cataclysm',
    perkTextPt: 'Inicia com Meteoro · +20% Tamanho · Ativa: Cataclismo',
    color: '#c43c35',
    icon: 'flame',
    activeSkill: {
      id: 'magma_cataclysm',
      name: 'Volcanic Cataclysm',
      namePt: 'Cataclismo Vulcânico',
      description: 'Calls down 2 colossal molten meteors around your position.',
      descriptionPt: 'Faz cair 2 meteoros colossais ao redor da sua posição.',
      cooldown: 13,
      icon: 'flame',
      color: '#c43c35',
    },
    apply: (stats) => {
      stats.sizeMultiplier += 0.20;
    },
  },

  // --- STAGE 5 EXPANSION CLASSES ---
  elementalist: {
    id: 'elementalist',
    name: 'Elementalist',
    namePt: 'Elementalista — Conjurador',
    startingSpell: 'fireball',
    description: 'Commands Fire & Stone Spirits via contracts up to the legendary God of Spirits.',
    descriptionPt: 'Comanda Espíritos de Fogo e Pedra por contratos até o lendário Deus dos Espíritos.',
    perkText: 'Spirit Contracts (Common/Elite/King/God) · Active: Elemental Convergence',
    perkTextPt: 'Contratos Espirituais (Comum/Elite/Rei/Deus) · Ativa: Convergência Elemental',
    color: '#f97316',
    icon: 'flame',
    activeSkill: {
      id: 'elemental_convergence',
      name: 'Spirit Convergence',
      namePt: 'Convergência Espiritual',
      description: 'Commands all contracted spirits to unleash synchronized burst attacks (+18% Spirit Fury).',
      descriptionPt: 'Ordena todos os espíritos contratados a realizarem um ataque sincronizado.',
      cooldown: 9,
      resourceName: 'SPIRITS',
      icon: 'sparkles',
      color: '#f97316',
    },
    apply: (stats) => {
      stats.summonDamageMult += 0.35;
      stats.bonusSummonCap += 1;
    },
  },
  chronomancer: {
    id: 'chronomancer',
    name: 'Chronomancer',
    namePt: 'Cronomante — Mestre do Tempo',
    startingSpell: 'chronos_rift',
    description: 'Bends time with slow fields, temporal clones, and a bounded emergency rewind.',
    descriptionPt: 'Dobra o tempo com campos de lentidão, clones temporais e reversão limitada.',
    perkText: 'Chronos Clones + Emergency Time Rewind (no permanent invuln) · Active: Chronostasis',
    perkTextPt: 'Clones Temporais + Reversão Limitada · Ativa: Cronoestase',
    color: '#38bdf8',
    icon: 'clock',
    activeSkill: {
      id: 'chronostasis',
      name: 'Chronostasis Field',
      namePt: 'Domo de Cronoestase',
      description: 'Slows nearby enemies & enemy projectiles for 4.5s, accelerates player (+25% speed), and summons a Temporal Clone.',
      descriptionPt: 'Desacelera inimigos e projéteis por 4.5s, acelera o jogador e cria um Clone Temporal.',
      cooldown: 14,
      icon: 'clock',
      color: '#38bdf8',
    },
    apply: (stats) => {
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.14);
      stats.moveSpeed += 16;
      stats.durationMultiplier += 0.20;
    },
  },
  angel: {
    id: 'angel',
    name: 'Angel',
    namePt: 'Anjo — Guardião Celestial',
    startingSpell: 'aegis_ward',
    description: 'Celestial defender wielding holy projectiles, wings, healing light, and barriers.',
    descriptionPt: 'Guardião celestial com luz sagrada, asas, cura contínua e barreiras divinas.',
    perkText: 'Holy Barrier (+60 Shield) & +2.5 Regen/s · Active: Seraphic Aegis',
    perkTextPt: 'Barreira Sagrada (+60 Escudo) e +2.5 Regen/s · Ativa: Égide Seráfica',
    color: '#fef08a',
    icon: 'shield',
    activeSkill: {
      id: 'seraphic_barrier',
      name: 'Seraphic Barrier',
      namePt: 'Barreira Seráfica',
      description: 'Grants +110 Barrier Shield, heals 18% Max HP, and calls down Celestial Punishment.',
      descriptionPt: 'Concede +110 Escudo, cura 18% HP e invoca Punição Celestial.',
      cooldown: 13,
      icon: 'shield',
      color: '#fef08a',
    },
    apply: (stats) => {
      stats.maxShield += 60;
      stats.shield = Math.min(stats.maxShield, stats.shield + 60);
      stats.hpRegen += 2.5;
      stats.moveSpeed += 12;
    },
  },
  demigod: {
    id: 'demigod',
    name: 'Demigod',
    namePt: 'Semideus — Linhagem Divina',
    startingSpell: 'phantom_blades',
    description: 'Aggressive divine warrior scaling in strength with every wave survived.',
    descriptionPt: 'Guerreiro de sangue divino que ganha força a cada onda sobrevivida.',
    perkText: '+4% Attack per Wave Survived · Unstable Divine Cleave · Active: Deicide Burst',
    perkTextPt: '+4% Ataque por Onda Sobrevivida · Ativa: Ruptura Divina',
    color: '#f43f5e',
    icon: 'swords',
    activeSkill: {
      id: 'deicide_burst',
      name: 'Divine Ascension',
      namePt: 'Ascensão Divina',
      description: 'Unleashes a colossal divine slash and enters 5s Empowered Bloodline (+30% Attack & Speed).',
      descriptionPt: 'Desfere um golpe divino colossal e ganha +30% Ataque e Velocidade por 5s.',
      cooldown: 14,
      icon: 'swords',
      color: '#f43f5e',
    },
    apply: (stats) => {
      stats.attack += 25;
      stats.maxHp += 50;
      stats.hp += 50;
      stats.critRate += 0.08;
    },
  },
  artificer: {
    id: 'artificer',
    name: 'Artificer',
    namePt: 'Artífice — Engenheiro Arcano',
    startingSpell: 'gravity_well',
    description: 'Deploys autonomous arcane turrets and gravity traps across the ruins.',
    descriptionPt: 'Implanta torres arcanas autônomas e armadilhas gravitacionais nas ruínas.',
    perkText: 'Auto-deploys Arcane Turrets · +25% Construct Damage · Active: Overclock',
    perkTextPt: 'Implanta Torres Arcanas · +25% Dano de Constructos · Ativa: Sobrecarga',
    color: '#fbbf24',
    icon: 'zap',
    activeSkill: {
      id: 'overclock_turrets',
      name: 'Deploy & Overclock',
      namePt: 'Implantar e Sobrecarregar',
      description: 'Spawns an Arcane Turret at your position and supercharges all constructs.',
      descriptionPt: 'Posiciona uma Torre Arcana e acelera todos os constructos ativos.',
      cooldown: 10,
      icon: 'zap',
      color: '#fbbf24',
    },
    apply: (stats) => {
      stats.summonDamageMult += 0.25;
      stats.armor += 4;
    },
  },
  riftwalker: {
    id: 'riftwalker',
    name: 'Riftwalker',
    namePt: 'Andarilho da Fenda',
    startingSpell: 'chain_arc',
    description: 'Dimensional nomad manipulating void portals, blinks, and chaining arcs.',
    descriptionPt: 'Nômade dimensional que dobra portais do vazio e arcos em cadeia.',
    perkText: '+10% Evasion & +15% Move Speed · Active: Phase Blink',
    perkTextPt: '+10% Esquiva e +15% Velocidade · Ativa: Salto Dimensional',
    color: '#c084fc',
    icon: 'orbit',
    activeSkill: {
      id: 'phase_blink',
      name: 'Phase Blink',
      namePt: 'Salto Dimensional',
      description: 'Teleports forward leaving an imploding Void Rift that damages & pulls fiends.',
      descriptionPt: 'Teleporta à frente deixando uma Fenda do Vazio implosiva.',
      cooldown: 8,
      icon: 'orbit',
      color: '#c084fc',
    },
    apply: (stats) => {
      stats.evasionRate = Math.min(0.5, stats.evasionRate + 0.10);
      stats.moveSpeed += 20;
    },
  },
  sky: {
    id: 'sky',
    name: 'Sky',
    namePt: 'Sky — Vanguarda Celeste',
    startingSpell: 'cyclone',
    description: 'Sovereign wind & celestial guardian; the sole vessel worthy of evolving into God of Guardians.',
    descriptionPt: 'Soberano dos ventos celestiais; única classe elegível para evoluir a Deus dos Guardiões.',
    perkText: 'Wind Shield + Celestial Bolts · Sole Predecessor of God of Guardians · Active: Gale Sanctuary',
    perkTextPt: 'Escudo de Vento · Única Predecessora de Deus dos Guardiões · Ativa: Santuário Celeste',
    color: '#7dd3fc',
    icon: 'wind',
    evolvesInto: 'god_of_guardians',
    activeSkill: {
      id: 'gale_sanctuary',
      name: 'Gale Sanctuary',
      namePt: 'Santuário dos Ventos',
      description: 'Surrounds Sky with celestial winds (+65 Shield, +20% Move Speed) and hurls wind spears.',
      descriptionPt: 'Cerca Sky com ventos celestiais (+65 Escudo, +20% Velocidade) e lança dardos celestes.',
      cooldown: 11,
      icon: 'wind',
      color: '#7dd3fc',
    },
    apply: (stats) => {
      stats.moveSpeed += 20;
      stats.maxShield += 45;
      stats.shield = Math.min(stats.maxShield, stats.shield + 45);
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.08);
    },
  },
  dulahan: {
    id: 'dulahan',
    name: 'Dulahan',
    namePt: 'Dulahan — Cavaleiro Sem Cabeça',
    startingSpell: 'phantom_blades',
    description: 'Headless abyssal executioner bearing a haunted lantern-skull, reaping weakened foes with spectral scythes.',
    descriptionPt: 'Carrasco abissal sem cabeça que carrega um crânio-lanterna assombrado e ceifa alvos feridos com foices espectrais.',
    perkText: 'Phantom Blades · Execution Omen (+15% dmg vs <35% HP) · Active: Decapitation Omen',
    perkTextPt: 'Lâminas Fantasmas · Presságio da Foice (+15% dano em <35% HP) · Ativa: Sentença Decapitadora',
    color: '#e11d48',
    icon: 'swords',
    activeSkill: {
      id: 'decapitation_omen',
      name: 'Decapitation Omen',
      namePt: 'Sentença Decapitadora',
      description: 'Sweeps a spectral crimson scythe ring, hurls haunting skulls, and weakens survivors for 3s.',
      descriptionPt: 'Varre com foices espectrais carmesim, lança crânios ceifadores e desacelera sobreviventes.',
      cooldown: 10,
      icon: 'swords',
      color: '#e11d48',
    },
    apply: (stats) => {
      stats.attack += 18;
      stats.maxHp += 35;
      stats.hp += 35;
      stats.moveSpeed += 10;
      stats.critRate = Math.min(0.85, stats.critRate + 0.06);
      stats.critDamage += 0.18;
    },
  },
  god_of_guardians: {
    id: 'god_of_guardians',
    name: 'God of Guardians',
    namePt: 'Deus dos Guardiões (Admin)',
    startingSpell: 'celestial_ray',
    description: 'Administrator-exclusive supreme celestial evolution of Sky. Commands Guardian Sentinels & Celestial Judgment.',
    descriptionPt: 'Evolução celestial suprema exclusiva do Administrador a partir de Sky. Comanda Sentinelas Guardiões.',
    perkText: 'ADMIN EVOLUTION (SKY ONLY): Summons Celestial Guardians, Supreme Aegis & Ascended Form',
    perkTextPt: 'EVOLUÇÃO ADMIN (APENAS SKY): Invoca Sentinelas Guardiões, Égide Suprema e Forma Divina',
    color: '#fff5e4',
    icon: 'crown',
    isAdminExclusive: true,
    evolvesFrom: 'sky',
    activeSkill: {
      id: 'celestial_judgment',
      name: 'Celestial Judgment',
      namePt: 'Julgamento Celestial',
      description: 'Summons Guardian Sentinels, grants +250 Divine Shield & unleashes heavenly lightning spears.',
      descriptionPt: 'Invoca Sentinelas Guardiões, concede +250 Escudo Divino e descarrega lanças celestiais.',
      cooldown: 10,
      icon: 'crown',
      color: '#f3d078',
    },
    apply: (stats) => {
      stats.attack += 85;
      stats.attackAmplify += 0.45;
      stats.maxHp += 180;
      stats.hp += 180;
      stats.maxShield += 200;
      stats.shield = stats.maxShield;
      stats.hpRegen += 4.5;
      stats.moveSpeed += 28;
      stats.bonusSummonCap += 2;
      stats.summonDamageMult += 0.6;
      stats.cooldownReduction = Math.min(0.70, stats.cooldownReduction + 0.20);
    },
  },
};
