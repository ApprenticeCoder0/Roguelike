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
    damage: 48,
    cooldown: 1.05,
    descriptionPt: 'Acólito Ígnis: dispara 2 fagulhas flamejantes gêmeas com leve queimadura.',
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
    damage: 62,
    cooldown: 1.5,
    descriptionPt: 'Acólito Basalto: lança estilhaço rochoso pesado com empurrão e lentidão.',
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
    damage: 118,
    cooldown: 1.2,
    descriptionPt: 'Piromante Ígnis: conjura leque de 3 orbes solares explosivos com Queimadura.',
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
    damage: 145,
    cooldown: 1.8,
    descriptionPt: 'Guardião Monolito: emite onda sísmica expansiva seguida de tremor secundário.',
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
    damage: 265,
    cooldown: 1.5,
    descriptionPt: 'Solaris: invoca 3 pilares infernais em cascata e libera um anel solar ardente.',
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
    damage: 310,
    cooldown: 2.0,
    descriptionPt: 'Terravorn: convoca chuva de 3 meteoros telúricos e concede Bastião de Escudo.',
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
    damage: 520,
    cooldown: 0.95,
    descriptionPt: 'Soberano Supremo: Corrente Celeste (3x), Pilar Solar, Onda Telúrica e 2 Lâminas Astrais.',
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
    bonusText: '+14% Max HP, +5% Movement Speed, +3 Armor',
    bonusTextPt: '+14% HP Máximo, +5% Velocidade, +3 Armadura',
    apply: (stats) => {
      stats.maxHp = Math.round(stats.maxHp * 1.14);
      stats.hp = stats.maxHp;
      stats.moveSpeed += 8;
      stats.armor += 3;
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
    bonusText: '+12 Attack, +0.25 Kill Heal, +8% Move Speed',
    bonusTextPt: '+12 Ataque, +0.25 Cura por Abate, +8% Velocidade',
    apply: (stats) => {
      stats.attack += 12;
      stats.killHealAmount += 0.25;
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
    bonusText: '+30% Max HP, +8 Armor, +35 Shield',
    bonusTextPt: '+30% HP Máximo, +8 Armadura, +35 Escudo',
    apply: (stats) => {
      stats.maxHp = Math.round(stats.maxHp * 1.30);
      stats.hp = stats.maxHp;
      stats.armor += 8;
      stats.maxShield += 35;
      stats.shield = Math.min(stats.maxShield, stats.shield + 35);
    },
  },
  seraph_vessel: {
    id: 'seraph_vessel',
    name: 'Seraphic Vessel',
    namePt: 'Receptáculo Seráfico',
    description: 'Sanctified astral shell sustaining radiant barriers and holy wrath.',
    descriptionPt: 'Casca consagrada por luz astral que sustenta barreiras sagradas equilibradas.',
    color: '#fef08a',
    glowColor: '#ca8a04',
    bonusText: '+45 Shield, +1.2 HP Regen/s, +12% Boss/Elite Dmg',
    bonusTextPt: '+45 Escudo, +1.2 Regen HP/s, +12% Dano vs Elites/Chefes',
    apply: (stats) => {
      stats.maxShield += 45;
      stats.shield = Math.min(stats.maxShield, stats.shield + 45);
      stats.hpRegen += 1.2;
      stats.eliteDamageBonus += 0.12;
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
    bonusText: '+9% Evasion, +8% Crit Rate, +10% CDR',
    bonusTextPt: '+9% Esquiva, +8% Taxa Crítica, +10% Redução de Recarga',
    apply: (stats) => {
      stats.evasionRate = Math.min(0.36, stats.evasionRate + 0.09);
      stats.critRate += 0.08;
      stats.cooldownReduction = Math.min(0.58, stats.cooldownReduction + 0.10);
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
  // --- 10 NEW EXPANSION RACES ---
  draconian: {
    id: 'draconian',
    name: 'Draconian',
    namePt: 'Draconiano',
    description: 'Ancient dragonkin bearing hardened scales and scorching critical fury.',
    descriptionPt: 'Descendente dracônico de escamas temperadas e fúria crítica ancestral.',
    color: '#ea580c',
    glowColor: '#7c2d12',
    bonusText: '+15 Attack, +15% Crit Damage, +5 Armor',
    bonusTextPt: '+15 Ataque, +15% Dano Crítico, +5 Armadura',
    apply: (stats) => {
      stats.attack += 15;
      stats.critDamage += 0.15;
      stats.armor += 5;
    },
  },
  shadow_elf: {
    id: 'shadow_elf',
    name: 'Shadow Elf',
    namePt: 'Elfo Sombrio',
    description: 'Phantom archer of the umbral canopy striking silently from shadows.',
    descriptionPt: 'Caçador das florestas umbrais que golpeia pontos vitais com reflexos velozes.',
    color: '#6366f1',
    glowColor: '#312e81',
    bonusText: '+10% Evasion, +8% Crit Rate, +10% Move Speed',
    bonusTextPt: '+10% Esquiva, +8% Taxa Crítica, +10% Velocidade',
    apply: (stats) => {
      stats.evasionRate = Math.min(0.5, stats.evasionRate + 0.10);
      stats.critRate += 0.08;
      stats.moveSpeed += 15;
    },
  },
  abyssal_oni: {
    id: 'abyssal_oni',
    name: 'Abyssal Oni',
    namePt: 'Oni Abissal',
    description: 'Horned demon-warrior whose colossal vitality fuels relentless brutality.',
    descriptionPt: 'Guerreiro colossal de chifres abissais cuja vitalidade amplia golpes devastadores.',
    color: '#dc2626',
    glowColor: '#450a0a',
    bonusText: '+28% Max HP, +18% Attack Amplify, +10% Dmg Reduction',
    bonusTextPt: '+28% HP Máximo, +18% Amplificação, +10% Redução de Dano',
    apply: (stats) => {
      stats.maxHp = Math.round(stats.maxHp * 1.28);
      stats.hp = stats.maxHp;
      stats.attackAmplify += 0.18;
      stats.damageTakenReduction = Math.min(0.75, stats.damageTakenReduction + 0.10);
    },
  },
  starborn: {
    id: 'starborn',
    name: 'Starborn',
    namePt: 'Filho das Estrelas',
    description: 'Astral entity born from collapsing nebulae expanding all cosmic weaves.',
    descriptionPt: 'Entidade astral nascida de nebulosas que expande magias e pune chefes.',
    color: '#e879f9',
    glowColor: '#701a75',
    bonusText: '+20% Magic Size, +18% Mana Gain, +15% Elite/Boss Dmg',
    bonusTextPt: '+20% Área das Magias, +18% Ganho Mana, +15% Dano vs Chefes',
    apply: (stats) => {
      stats.sizeMultiplier += 0.20;
      stats.manaGainMultiplier += 0.18;
      stats.eliteDamageBonus += 0.15;
    },
  },
  plague_bearer: {
    id: 'plague_bearer',
    name: 'Plague Bearer',
    namePt: 'Portador da Peste',
    description: 'Symbiotic alchemical vessel thriving amid miasma and prolonged curses.',
    descriptionPt: 'Receptáculo simbiótico que prolonga maldições e converte baixas em vigor.',
    color: '#84cc16',
    glowColor: '#365314',
    bonusText: '+28% Duration, +1.0 HP Regen/s, +0.2 Kill Heal',
    bonusTextPt: '+28% Duração das Magias, +1.0 Regen HP/s, +0.2 Cura/Abate',
    apply: (stats) => {
      stats.durationMultiplier += 0.28;
      stats.hpRegen += 1.0;
      stats.killHealAmount += 0.2;
    },
  },
  iron_valkyrie: {
    id: 'iron_valkyrie',
    name: 'Iron Valkyrie',
    namePt: 'Valquíria Férrea',
    description: 'Forged battle-maiden clad in runic steel plates and kinetic shields.',
    descriptionPt: 'Donzela de batalha forjada em aço rúnico com barreiras móveis reforçadas.',
    color: '#94a3b8',
    glowColor: '#334155',
    bonusText: '+55 Shield, +8 Armor, +12% Move Speed',
    bonusTextPt: '+55 Escudo, +8 Armadura, +12% Velocidade',
    apply: (stats) => {
      stats.maxShield += 55;
      stats.shield = Math.min(stats.maxShield, stats.shield + 55);
      stats.armor += 8;
      stats.moveSpeed += 18;
    },
  },
  necrolord: {
    id: 'necrolord',
    name: 'Necrolord',
    namePt: 'Senhor Necrótico',
    description: 'Sovereign lich vessel amplifying spectral legions and bound constructs.',
    descriptionPt: 'Soberano dos ossos que multiplica o poder e a permanência das invocações.',
    color: '#10b981',
    glowColor: '#064e3b',
    bonusText: '+1 Summon Cap, +35% Summon Dmg, +25% Summon Duration',
    bonusTextPt: '+1 Limite Invocação, +35% Dano Invocações, +25% Duração Invocação',
    apply: (stats) => {
      stats.bonusSummonCap += 1;
      stats.summonDamageMult += 0.35;
      stats.summonDurationMult += 0.25;
    },
  },
  storm_titan: {
    id: 'storm_titan',
    name: 'Storm Titan',
    namePt: 'Titã da Tempestade',
    description: 'Thunder-forged giant accelerating arcane cadence and devastating crits.',
    descriptionPt: 'Colosso forjado em trovões que acelera conjurações e críticos fulminantes.',
    color: '#facc15',
    glowColor: '#713f12',
    bonusText: '+20 Attack, +12% CDR, +25% Crit Damage',
    bonusTextPt: '+20 Ataque, +12% Redução Recarga, +25% Dano Crítico',
    apply: (stats) => {
      stats.attack += 20;
      stats.cooldownReduction = Math.min(0.58, stats.cooldownReduction + 0.12);
      stats.critDamage += 0.25;
    },
  },
  flesh_weaver: {
    id: 'flesh_weaver',
    name: 'Flesh Weaver',
    namePt: 'Tecelão Carmesim',
    description: 'Blood-sculpted immortal continually mending wounds through carnage.',
    descriptionPt: 'Entidade escarlate imortal que reconstrói sua carne com moderação em batalha.',
    color: '#fb7185',
    glowColor: '#881337',
    bonusText: '+24% Max HP, +0.35 Kill Heal, +1.2 HP Regen/s',
    bonusTextPt: '+24% HP Máximo, +0.35 Cura por Abate, +1.2 Regen HP/s',
    apply: (stats) => {
      stats.maxHp = Math.round(stats.maxHp * 1.24);
      stats.hp = stats.maxHp;
      stats.killHealAmount += 0.35;
      stats.hpRegen += 1.2;
    },
  },
  eclipse_fiend: {
    id: 'eclipse_fiend',
    name: 'Eclipse Fiend',
    namePt: 'Entidade do Eclipse',
    description: 'Apex convergence of solar flare and void twilight built to slay gods.',
    descriptionPt: 'Convergência suprema entre eclipse solar e crepúsculo para caçar soberanos.',
    color: '#f59e0b',
    glowColor: '#1c1917',
    bonusText: '+16% Attack Amp, +10% CDR, +16% Boss Dmg, +9% Crit',
    bonusTextPt: '+16% Amplificação, +10% Recarga, +16% Dano Chefe, +9% Crítico',
    apply: (stats) => {
      stats.attackAmplify += 0.16;
      stats.cooldownReduction = Math.min(0.58, stats.cooldownReduction + 0.10);
      stats.eliteDamageBonus += 0.16;
      stats.critRate += 0.09;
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
    perkText: 'Starts with Cyclone · +14% Attack Amp & +25% Duration · Active: Tempest Pulse',
    perkTextPt: 'Inicia com Ciclone · +14% Amp e +25% Duração · Ativa: Pulso da Tempestade',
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
      stats.attack += 10;
      stats.attackAmplify += 0.14;
      stats.durationMultiplier += 0.25;
    },
  },
  lich: {
    id: 'lich',
    name: 'Lich — Master of the Undead',
    namePt: 'Lich — Mestre dos Mortos-Vivos',
    startingSpell: 'frost_nova',
    description: 'True necromancer starting with skeletal guards and raising fallen fiends as skeleton warriors, archers & bone knights.',
    descriptionPt: 'Necromante supremo que inicia com 2 guardas e ergue inimigos caídos em um exército de mortos-vivos.',
    perkText: 'Starts with 2 Skeletons · 65% Raise (100% Elite Bone Knight) · Active: Corpse Sacrifice + Re-raise',
    perkTextPt: 'Inicia com 2 Esqueletos · Ergue 65% dos caídos (100% Cavaleiro em Elites) · Ativa: Sacrifício Necrótico',
    color: '#68a6a6',
    icon: 'skull',
    activeSkill: {
      id: 'undead_sacrifice',
      name: 'Necrotic Sacrifice',
      namePt: 'Sacrifício Necrótico',
      description: 'Sacrifices up to 5 undead minions for massive cursed blasts, heals 5% HP each, and raises 2 fresh warriors.',
      descriptionPt: 'Sacrifica até 5 mortos-vivos em explosões necróticas, cura 5% HP cada e ergue 2 novos guerreiros.',
      cooldown: 9,
      resourceName: 'SOULS',
      resourceCost: 0,
      icon: 'skull',
      color: '#34d399',
    },
    apply: (stats) => {
      stats.sizeMultiplier += 0.15;
      stats.summonDamageMult += 0.35;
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
    perkText: 'Starts with Arcane Ray · +22 Attack & +8% CDR · Active: Prismatic Beam',
    perkTextPt: 'Inicia com Raio Arcano · +22 Ataque e +8% Recarga · Ativa: Feixe Prismático',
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
      stats.attack += 22;
      stats.attackAmplify += 0.10;
      stats.cooldownReduction = Math.min(0.58, stats.cooldownReduction + 0.08);
    },
  },
  astronomer: {
    id: 'astronomer',
    name: 'Astronomer',
    namePt: 'Astrônomo',
    startingSpell: 'satellite',
    description: 'Orchestrates revolving orbital spheres like a celestial shield.',
    descriptionPt: 'Rege esferas orbitais giratórias como um escudo celeste.',
    perkText: 'Starts with Satellite (+1 Sphere) · +14% Size & +12 Attack · Active: Gravity Collapse',
    perkTextPt: 'Inicia com Satélite (+1 Esfera) · +14% Área e +12 Ataque · Ativa: Colapso Gravitacional',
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
      stats.attack += 12;
      stats.sizeMultiplier += 0.14;
      stats.cooldownReduction = Math.min(0.58, stats.cooldownReduction + 0.06);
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
    description: 'Commands persistent spectral familiars and ancestral wisps that relentlessly hunt targets.',
    descriptionPt: 'Comanda familiares espectrais permanentes e espíritos ancestrais que caçam alvos implacavelmente.',
    perkText: '2 Permanent Familiar Wisps (+Lv.4/Lv.8) · +30% Summon Damage · Active: Phantom Swarm',
    perkTextPt: 'Inicia com 2 Familiares Espectrais (+Nv.4/Nv.8) · +30% Dano Invocação · Ativa: Enxame Espectral',
    color: '#8c6999',
    icon: 'ghost',
    activeSkill: {
      id: 'phantom_swarm',
      name: 'Spectral Swarm',
      namePt: 'Enxame Espectral',
      description: 'Releases 10 homing phantom wisps and calls 2 temporary phantom familiars for 12s.',
      descriptionPt: 'Libera 10 espíritos teleguiados e invoca 2 familiares extras por 12s.',
      cooldown: 8,
      icon: 'ghost',
      color: '#c084fc',
    },
    apply: (stats) => {
      stats.attackAmplify += 0.12;
      stats.summonDamageMult += 0.30;
      stats.bonusSummonCap += 1;
    },
  },
  magma_mage: {
    id: 'magma_mage',
    name: 'Magma Mage',
    namePt: 'Mago do Magma',
    startingSpell: 'meteor',
    description: 'Drops colossal molten meteors leaving scorched devastation.',
    descriptionPt: 'Faz cair meteoros de magma colossal deixando destruição calcinada.',
    perkText: 'Starts with Meteor · +22% Size & +16% Attack Amp · Active: Cataclysm',
    perkTextPt: 'Inicia com Meteoro · +22% Área e +16% Amp · Ativa: Cataclismo',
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
      stats.attackAmplify += 0.16;
      stats.sizeMultiplier += 0.22;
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
    perkText: 'Spirit Contracts (Common/Elite/King/God) · +45% Summon Dmg · Active: Convergence (+25% Surge)',
    perkTextPt: 'Contratos Espirituais · +45% Dano Invocação · Ativa: Convergência (+25% Fúria 5s)',
    color: '#f97316',
    icon: 'flame',
    activeSkill: {
      id: 'elemental_convergence',
      name: 'Spirit Convergence',
      namePt: 'Convergência Espiritual',
      description: 'Synchronizes all spirits to strike up to 520px and grants +25% Summon Damage for 5s.',
      descriptionPt: 'Sincroniza todos os espíritos em ataques até 520px e concede +25% Dano de Invocação por 5s.',
      cooldown: 8,
      resourceName: 'SPIRITS',
      icon: 'sparkles',
      color: '#f97316',
    },
    apply: (stats) => {
      stats.summonDamageMult += 0.45;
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
      description: 'Slows nearby enemies & enemy projectiles for 4.5s, accelerates player (+25% speed), and summons a 12s Temporal Clone.',
      descriptionPt: 'Desacelera inimigos e projéteis por 4.5s, acelera o jogador e cria um Clone Temporal por 12s.',
      cooldown: 14,
      icon: 'clock',
      color: '#38bdf8',
    },
    apply: (stats) => {
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.14);
      stats.moveSpeed += 16;
      stats.durationMultiplier += 0.20;
      stats.summonDurationMult += 0.25;
      stats.summonDamageMult += 0.20;
    },
  },
  angel: {
    id: 'angel',
    name: 'Angel',
    namePt: 'Anjo — Guardião Celestial',
    startingSpell: 'aegis_ward',
    description: 'Celestial defender wielding holy projectiles, wings, healing light, and barriers.',
    descriptionPt: 'Guardião celestial com luz sagrada, asas, cura contínua e barreiras divinas.',
    perkText: 'Holy Barrier (+50 Shield) & +1.4 Regen/s · Active: Seraphic Aegis',
    perkTextPt: 'Barreira Sagrada (+50 Escudo) e +1.4 Regen/s · Ativa: Égide Seráfica',
    color: '#fef08a',
    icon: 'shield',
    activeSkill: {
      id: 'seraphic_barrier',
      name: 'Seraphic Barrier',
      namePt: 'Barreira Seráfica',
      description: 'Grants +80 Barrier Shield, heals 12% Max HP, and calls down Celestial Punishment.',
      descriptionPt: 'Concede +80 Escudo, cura 12% HP e invoca Punição Celestial.',
      cooldown: 13,
      icon: 'shield',
      color: '#fef08a',
    },
    apply: (stats) => {
      stats.maxShield += 50;
      stats.shield = Math.min(stats.maxShield, stats.shield + 50);
      stats.hpRegen += 1.4;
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
    description: 'Deploys autonomous arcane turrets (auto-recall & piercing bolts) and gravity traps across the ruins.',
    descriptionPt: 'Implanta torres arcanas autônomas (rechamada rápida e tiros perfurantes) e armadilhas gravitacionais.',
    perkText: 'Auto-deploys Turrets every 8s (Cap 3+) · +35% Construct Dmg · Active: Overclock 2x',
    perkTextPt: 'Torres Arcanas a cada 8s (Máx 3+) · +35% Dano Constructos · Ativa: Sobrecarga 2×',
    color: '#fbbf24',
    icon: 'zap',
    activeSkill: {
      id: 'overclock_turrets',
      name: 'Deploy & Overclock',
      namePt: 'Implantar e Sobrecarregar',
      description: 'Spawns an Arcane Turret, recalls distant turrets, and doubles turret fire rate for 5s.',
      descriptionPt: 'Posiciona uma Torre Arcana, puxa torres distantes e dobra a cadência por 5s.',
      cooldown: 9,
      icon: 'zap',
      color: '#fbbf24',
    },
    apply: (stats) => {
      stats.summonDamageMult += 0.35;
      stats.bonusSummonCap += 1;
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
    perkText: '+10% Evasion, +15% Move Speed & +10% CDR · Active: Phase Blink',
    perkTextPt: '+10% Esquiva, +15% Velocidade e +10% Recarga · Ativa: Salto Dimensional',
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
      stats.attack += 12;
      stats.evasionRate = Math.min(0.36, stats.evasionRate + 0.10);
      stats.moveSpeed += 20;
      stats.cooldownReduction = Math.min(0.58, stats.cooldownReduction + 0.10);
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

  // --- 10 NEW EXPANSION CLASSES ---
  hydromancer: {
    id: 'hydromancer',
    name: 'Hydromancer',
    namePt: 'Hidromante — Maré Abissal',
    startingSpell: 'tsunami',
    description: 'Commands crushing abyssal tides that slow swarms and mend wounds.',
    descriptionPt: 'Comanda marés abissais esmagadoras que desaceleram hordas e regeneram vigor.',
    perkText: 'Starts with Tsunami · +15% Size/Duration · Active: Tidal Surge',
    perkTextPt: 'Inicia com Tsunami · +15% Área/Duração · Ativa: Maremoto Purificador',
    color: '#06b6d4',
    icon: 'waves',
    activeSkill: {
      id: 'tidal_surge',
      name: 'Tidal Surge',
      namePt: 'Maremoto Purificador',
      description: 'Launches 10 sweeping tidal bolts freezing swarms and restores 10% HP.',
      descriptionPt: 'Dispara 10 ondas abissais em 360° que congelam inimigos e curam 10% HP.',
      cooldown: 11,
      icon: 'waves',
      color: '#06b6d4',
    },
    apply: (stats) => {
      stats.sizeMultiplier += 0.15;
      stats.durationMultiplier += 0.15;
      stats.hpRegen += 1.5;
    },
  },
  frostweaver: {
    id: 'frostweaver',
    name: 'Frostweaver',
    namePt: 'Tecelão Glacial',
    startingSpell: 'permafrost_field',
    description: 'Weaves eternal permafrost zones and shattering crystal shields.',
    descriptionPt: 'Tece campos de geada eterna e escudos cristalinos impenetráveis.',
    perkText: 'Starts with Permafrost Field · +25% Duration & +40 Shield · Active: Absolute Zero',
    perkTextPt: 'Inicia com Campo Glacial · +25% Duração e +40 Escudo · Ativa: Zero Absoluto',
    color: '#67e8f9',
    icon: 'snowflake',
    activeSkill: {
      id: 'absolute_zero',
      name: 'Absolute Zero',
      namePt: 'Zero Absoluto',
      description: 'Freezes all nearby enemies for 2.8s, deals frost burst and grants +55 Shield.',
      descriptionPt: 'Congela todos os inimigos ao redor por 2,8s e concede +55 de Escudo.',
      cooldown: 11,
      icon: 'snowflake',
      color: '#67e8f9',
    },
    apply: (stats) => {
      stats.durationMultiplier += 0.25;
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.10);
      stats.maxShield += 40;
      stats.shield = Math.min(stats.maxShield, stats.shield + 40);
    },
  },
  tempest_caller: {
    id: 'tempest_caller',
    name: 'Tempest Caller',
    namePt: 'Arauto da Tormenta',
    startingSpell: 'chain_arc',
    description: 'High-tempo storm conduit channeling rapid chaining lightning arcs.',
    descriptionPt: 'Conduíte da tormenta que dispara arcos elétricos velozes em cadeia.',
    perkText: 'Starts with Chain Arc · +12% CDR & +8% Crit · Active: Storm Overload',
    perkTextPt: 'Inicia com Arco em Cadeia · +12% Recarga e +8% Crítico · Ativa: Sobrecarga',
    color: '#38bdf8',
    icon: 'zap',
    activeSkill: {
      id: 'storm_overload',
      name: 'Storm Overload',
      namePt: 'Sobrecarga da Tempestade',
      description: 'Unleashes 10 chaining shock arcs and grants +20% Move Speed for 3.5s.',
      descriptionPt: 'Descarrega 10 arcos voltaicos em cadeia e concede +20% Velocidade por 3,5s.',
      cooldown: 9,
      icon: 'zap',
      color: '#38bdf8',
    },
    apply: (stats) => {
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.12);
      stats.moveSpeed += 14;
      stats.critRate += 0.08;
    },
  },
  inquisitor: {
    id: 'inquisitor',
    name: 'Runic Inquisitor',
    namePt: 'Inquisidor Rúnico',
    startingSpell: 'flash_shock',
    description: 'Precision zealot executing elites and bosses with surgical light slashes.',
    descriptionPt: 'Zelote de precisão que executa elites e chefes com cortes sagrados cirúrgicos.',
    perkText: 'Starts with Flash Shock · +20% Boss/Elite Dmg & +10% Crit · Active: Radiant Verdict',
    perkTextPt: 'Inicia com Choque Fulminante · +20% Dano Chefe · Ativa: Veredito Radiante',
    color: '#f59e0b',
    icon: 'crosshair',
    activeSkill: {
      id: 'radiant_verdict',
      name: 'Radiant Verdict',
      namePt: 'Veredito Radiante',
      description: 'Calls 6 sacred judgment strikes prioritizing elites and bosses.',
      descriptionPt: 'Invoca 6 golpes de julgamento prioritários contra elites e chefes próximos.',
      cooldown: 10,
      icon: 'crosshair',
      color: '#f59e0b',
    },
    apply: (stats) => {
      stats.attack += 20;
      stats.critRate += 0.10;
      stats.critDamage += 0.25;
      stats.eliteDamageBonus += 0.20;
    },
  },
  plague_doctor: {
    id: 'plague_doctor',
    name: 'Plague Alchemist',
    namePt: 'Alquimista da Praga',
    startingSpell: 'electric_zone',
    description: 'Spreads corrosive miasma auras while converting kills into vitality.',
    descriptionPt: 'Espalha auras corrosivas de miasma convertendo cada abate em vigor vital.',
    perkText: 'Starts with Electric Zone · +25% Size/Duration & Kill Heal · Active: Miasma Flask',
    perkTextPt: 'Inicia com Zona Elétrica · +25% Área/Duração e Cura/Abate · Ativa: Frasco Miasma',
    color: '#84cc16',
    icon: 'flask-conical',
    activeSkill: {
      id: 'miasma_flask',
      name: 'Miasma Flask',
      namePt: 'Frasco de Miasma',
      description: 'Hurls corrosive flasks onto dense swarms and restores 10% Max HP.',
      descriptionPt: 'Arremessa frascos corrosivos nos enxames mais densos e restaura 10% HP.',
      cooldown: 10,
      icon: 'flask-conical',
      color: '#84cc16',
    },
    apply: (stats) => {
      stats.sizeMultiplier += 0.25;
      stats.durationMultiplier += 0.25;
      stats.killHealAmount += 0.25;
      stats.hpRegen += 1.0;
    },
  },
  blood_mage: {
    id: 'blood_mage',
    name: 'Blood Mage',
    namePt: 'Hemomante — Pacto Carmesim',
    startingSpell: 'incineration',
    description: 'Channels boiling vital essence into ferocious crimson incineration.',
    descriptionPt: 'Canaliza essência sanguínea em chamas escarlates vorazes e cura por abate.',
    perkText: 'Starts with Incineration · +55 HP & +0.3 Kill Heal · Active: Crimson Ritual',
    perkTextPt: 'Inicia com Incineração · +55 HP e +0,3 Cura/Abate · Ativa: Ritual Carmesim',
    color: '#e11d48',
    icon: 'flame',
    activeSkill: {
      id: 'crimson_ritual',
      name: 'Crimson Ritual',
      namePt: 'Ritual Carmesim',
      description: 'Detonates a crimson blood nova and empowers Attack & Speed for 4s.',
      descriptionPt: 'Detona uma nova sanguínea massiva e concede fúria de combate por 4s.',
      cooldown: 10,
      icon: 'flame',
      color: '#e11d48',
    },
    apply: (stats) => {
      stats.attack += 25;
      stats.attackAmplify += 0.16;
      stats.maxHp += 55;
      stats.hp += 55;
      stats.killHealAmount += 0.30;
    },
  },
  spellblade: {
    id: 'spellblade',
    name: 'Spellblade',
    namePt: 'Lâmina Arcana',
    startingSpell: 'phantom_blades',
    description: 'Swift battlemage weaving spectral blades, armor, and kinetic barriers.',
    descriptionPt: 'Duelista ágil que combina lâminas espectrais, armadura e barreiras cinéticas.',
    perkText: 'Starts with Phantom Blades · +12% Crit, +5 Armor & +35 Shield · Active: Tempest Slash',
    perkTextPt: 'Inicia com Lâminas Fantasmas · +12% Crit e +35 Escudo · Ativa: Corte Tempestuoso',
    color: '#60a5fa',
    icon: 'swords',
    activeSkill: {
      id: 'arcane_tempest_slash',
      name: 'Tempest Slash',
      namePt: 'Corte Tempestuoso',
      description: 'Slices a wide blade ring, grants +50 Shield, and launches 8 piercing blades.',
      descriptionPt: 'Desfere anel cortante, concede +50 Escudo e lança 8 lâminas perfurantes.',
      cooldown: 9,
      icon: 'swords',
      color: '#60a5fa',
    },
    apply: (stats) => {
      stats.attack += 22;
      stats.critRate += 0.12;
      stats.moveSpeed += 20;
      stats.armor += 5;
      stats.maxShield += 35;
      stats.shield = Math.min(stats.maxShield, stats.shield + 35);
    },
  },
  gravity_lord: {
    id: 'gravity_lord',
    name: 'Gravity Lord',
    namePt: 'Senhor da Gravidade',
    startingSpell: 'gravity_well',
    description: 'Bends cosmic mass to crush enemy clusters under immense gravitational force.',
    descriptionPt: 'Dobra a gravidade cósmica para esmagar enxames em singularidades implosivas.',
    perkText: 'Starts with Gravity Well · +30% Size & +22% Attack Amp · Active: Singularity Collapse',
    perkTextPt: 'Inicia com Poço Gravitacional · +30% Área e +22% Amp · Ativa: Colapso Singular',
    color: '#a855f7',
    icon: 'orbit',
    activeSkill: {
      id: 'singularity_collapse',
      name: 'Singularity Collapse',
      namePt: 'Colapso Singular',
      description: 'Crushes the densest enemy cluster with a massive gravitational implosion.',
      descriptionPt: 'Atrai e esmaga o maior aglomerado próximo em uma implosão gravitacional.',
      cooldown: 11,
      icon: 'orbit',
      color: '#a855f7',
    },
    apply: (stats) => {
      stats.sizeMultiplier += 0.30;
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.12);
      stats.attackAmplify += 0.22;
      stats.eliteDamageBonus += 0.15;
    },
  },
  astral_herald: {
    id: 'astral_herald',
    name: 'Astral Herald',
    namePt: 'Arauto Astral',
    startingSpell: 'blizzard',
    description: 'Endgame star-caller raining celestial frost and constellation bolts.',
    descriptionPt: 'Conjurador estelar supremo que faz chover nevascas astrais e rajadas cósmicas.',
    perkText: 'Starts with Blizzard · +22% Amp, +12% CDR & +10% Crit · Active: Constellation Rain',
    perkTextPt: 'Inicia com Nevasca · +22% Amp, +12% CDR e +10% Crit · Ativa: Chuva Astral',
    color: '#f472b6',
    icon: 'sparkles',
    activeSkill: {
      id: 'constellation_rain',
      name: 'Constellation Rain',
      namePt: 'Chuva das Constelações',
      description: 'Drops 5 astral meteor blasts and fires 8 homing constellation bolts.',
      descriptionPt: 'Faz cair 5 impactos astrais e dispara 8 projéteis estelares teleguiados.',
      cooldown: 11,
      icon: 'sparkles',
      color: '#f472b6',
    },
    apply: (stats) => {
      stats.attack += 24;
      stats.attackAmplify += 0.22;
      stats.cooldownReduction = Math.min(0.65, stats.cooldownReduction + 0.12);
      stats.critRate += 0.10;
      stats.critDamage += 0.25;
    },
  },
  void_emperor: {
    id: 'void_emperor',
    name: 'Void Emperor',
    namePt: 'Imperador do Vazio',
    startingSpell: 'chronos_rift',
    description: 'Apex sovereign of the Abyss wielding temporal rifts, barriers, and void rays.',
    descriptionPt: 'Soberano máximo do Abismo que domina fendas temporais, barreiras e raios do vazio.',
    perkText: '+20% Amp, +65 Shield, +8% Evasion & +18% Boss Dmg · Active: Void Cataclysm',
    perkTextPt: '+20% Amp, +65 Escudo, +8% Esquiva e +18% Chefe · Ativa: Cataclismo do Vazio',
    color: '#c084fc',
    icon: 'crown',
    activeSkill: {
      id: 'void_cataclysm',
      name: 'Void Cataclysm',
      namePt: 'Cataclismo do Vazio',
      description: 'Grants +70 Shield, brief phase invulnerability, slows foes, and fires 10 void bolts.',
      descriptionPt: 'Concede +70 Escudo, fase dimensional, retarda hordas e lança 10 raios do vazio.',
      cooldown: 11,
      icon: 'crown',
      color: '#c084fc',
    },
    apply: (stats) => {
      stats.attack += 26;
      stats.attackAmplify += 0.20;
      stats.cooldownReduction = Math.min(0.58, stats.cooldownReduction + 0.11);
      stats.evasionRate = Math.min(0.36, stats.evasionRate + 0.08);
      stats.maxShield += 65;
      stats.shield = Math.min(stats.maxShield, stats.shield + 65);
      stats.eliteDamageBonus += 0.18;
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
