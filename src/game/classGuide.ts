import { CLASSES, SUBJECTS } from './subjects';
import { BASE_SPELLS, PASSIVE_MAGICS } from './spells';
import {
  ADMIN_EXCLUSIVE_CLASS_IDS,
  STARTER_CLASS_IDS,
  UNLOCKABLE_CLASS_IDS,
} from './raceProgression';
import {
  ClassDefinition,
  ClassId,
  PassiveMagicId,
  SpellId,
  SubjectId,
} from './types';

export type ClassGuideTier = 'starter' | 'expansion' | 'admin';

export interface ClassGuideMetaEntry {
  classId: ClassId;
  tier: ClassGuideTier;
  roleLabelPt: string;
  innateStatSummaryPt: string;
  innateMechanicPt: string;
  activeCooldownBase: number;
  activeSkillScalingPt: string;
  activeSkillDetailsPt: string;
  metaStrategyPt: string;
  recommendedRaces: SubjectId[];
  recommendedPassives: PassiveMagicId[];
  recommendedSpells: SpellId[];
}

export interface ClassGuideViewModel extends ClassGuideMetaEntry {
  classDef: ClassDefinition;
  startingSpellNamePt: string;
  startingSpellTag: string;
  activeSkillNamePt: string;
  recommendedRaceNamesPt: string[];
  recommendedPassiveNamesPt: string[];
  recommendedSpellNamesPt: string[];
}

/**
 * Mirrors GameEngine.recalculateStats:
 * activeSkillMaxCooldown = Math.max(3.5, baseCooldown * (1 - stats.cooldownReduction * 0.5))
 * Note: stats.cooldownReduction is capped at 0.70 by applyStatSoftCapsAndLimits.
 */
export function computeEffectiveActiveCooldown(
  baseCooldown: number,
  cooldownReduction: number
): number {
  const safeBase = Math.max(1, Number.isFinite(baseCooldown) ? baseCooldown : 10);
  const clampedCdr = Math.min(0.7, Math.max(0, Number.isFinite(cooldownReduction) ? cooldownReduction : 0));
  const raw = Math.max(3.5, safeBase * (1 - clampedCdr * 0.5));
  return Number(raw.toFixed(2));
}

export const CLASS_GUIDE_CORE_RULES_PT = [
  {
    titlePt: 'Passiva Inata (Classe + Raça)',
    bodyPt:
      'Toda classe aplica permanentemente seus bônus de atributos e sua mecânica exclusiva desde o Nível 1. Na arena Caos Abissal, todos os bônus numéricos base de Classe e Raça são dobrados (2x).',
  },
  {
    titlePt: 'Escalonamento da Habilidade Ativa [Espaço / Q]',
    bodyPt:
      'O dano base da ativa cresce com o Nível do Jogador (135 + 12 por nível) e multiplica normalmente com Ataque, Amplificação, Crítico e Área. Já a Redução de Recarga (CDR) encurta a recarga da ativa com 50% de eficiência (mínimo de 3,5s).',
  },
  {
    titlePt: 'Como Montar o Meta da Run',
    bodyPt:
      'Combine o atributo mais forte da classe (Área, Crítico, Invocação ou CDR) com uma Raça que potencialize o mesmo eixo, priorize as 2 magias da sua Fusão principal e guarde a Habilidade Ativa para romper cercos ou derreter Chefes.',
  },
] as const;

export const CLASS_GUIDE_PLAYER_ACTIVATION_RULE_PT = {
  titlePt: 'Descoberta & Ativação em Combate',
  bodyPt:
    'Dispare sua Habilidade Ativa com [Espaço] / [Q] (ou △/Y/R2 no controle) sempre que sair da recarga. Explore livremente combinações de Raças, Passivas e Fusões para descobrir seu próprio estilo em cada classe.',
} as const;

export function getClassGuideCoreRules(isAdmin: boolean = false) {
  if (isAdmin) {
    return [...CLASS_GUIDE_CORE_RULES_PT];
  }
  return [
    CLASS_GUIDE_CORE_RULES_PT[0],
    CLASS_GUIDE_CORE_RULES_PT[1],
    CLASS_GUIDE_PLAYER_ACTIVATION_RULE_PT,
  ];
}

export const CLASS_GUIDE_ENTRIES: Record<ClassId, ClassGuideMetaEntry> = {
  wizard: {
    classId: 'wizard',
    tier: 'starter',
    roleLabelPt: 'Versátil · Projéteis Perfurantes',
    innateStatSummaryPt: '+10 Ataque',
    innateMechanicPt:
      'Inicia diretamente com Raio de Energia, garantindo disparo teleguiado confiável desde os primeiros segundos sem depender de sorte inicial.',
    activeCooldownBase: 10,
    activeSkillScalingPt: '1.0x dano base · 12 mísseis · Perfuração 4',
    activeSkillDetailsPt:
      'Dispara um anel de 12 mísseis arcanos em 360° que atravessam até 4 inimigos cada (escalando raio com Área e multiplicando por Crítico).',
    metaStrategyPt:
      'Excelente para aprender fusões rápidas. Evolua Raio de Energia + Bola de Fogo (Equação Demoníaca) ou Choque Fulminante (Frenesi) e use a Salva Arcana quando estiver cercado para abrir rota de fuga.',
    recommendedRaces: ['demon', 'scholar', 'storm_titan'],
    recommendedPassives: ['intelligence', 'fast_casting', 'snipe'],
    recommendedSpells: ['demon_equation', 'frenzy', 'arcane_ray'],
  },
  pyromancer: {
    classId: 'pyromancer',
    tier: 'starter',
    roleLabelPt: 'Explosão em Área · Dano Bruto',
    innateStatSummaryPt: '+15% Amplificação de Ataque',
    innateMechanicPt:
      'A amplificação percentual inata multiplica tanto magias quanto explosões futuras, dando ao Piromante um dos melhores escalonamentos iniciais de dano.',
    activeCooldownBase: 11,
    activeSkillScalingPt: '1.4x dano base · Raio 175 × Área',
    activeSkillDetailsPt:
      'Detona uma erupção ígnea circular centrada no jogador, causando alto dano em área para limpar enxames colados no corpo.',
    metaStrategyPt:
      'Invista cedo em Efusão Arcana para ampliar o raio da Bola de Fogo e da Erupção Infernal. Combine com Satélite (Núcleo Solar) ou Incineração (Golpe Ígneo) para dominar o controle de grupo.',
    recommendedRaces: ['demon', 'elf', 'abyssal_oni'],
    recommendedPassives: ['arcane_effuse', 'intelligence', 'fast_casting'],
    recommendedSpells: ['solar_core', 'flame_strike', 'demon_equation'],
  },
  electromancer: {
    classId: 'electromancer',
    tier: 'starter',
    roleLabelPt: 'Cadência Elétrica · Controle com Choque',
    innateStatSummaryPt: '+8% Redução de Recarga',
    innateMechanicPt:
      'Reduz o intervalo de conjuração já no Nível 1 e abre caminho imediato para builds elétricas de alta frequência.',
    activeCooldownBase: 10,
    activeSkillScalingPt: '1.25x impacto + 0.3x Choque (1.8s) · até 8 alvos',
    activeSkillDetailsPt:
      'Atinge até 8 inimigos dentro de 440px com relâmpagos instantâneos e aplica Choque contínuo por 1,8s.',
    metaStrategyPt:
      'Empilhe Conjuração Rápida e itens de CDR para fazer Tempestade cair sem pausa. A fusão Sobrecarga de Corrente (Zona Elétrica + Tempestade) transforma sua tela em um campo elétrico constante.',
    recommendedRaces: ['spirit', 'storm_titan', 'void_wraith'],
    recommendedPassives: ['fast_casting', 'snipe', 'intelligence'],
    recommendedSpells: ['current_overload', 'lightning_breath', 'chain_arc'],
  },
  shaman: {
    classId: 'shaman',
    tier: 'starter',
    roleLabelPt: 'Controle de Horda · Sustentação',
    innateStatSummaryPt: '+25% Duração das Magias',
    innateMechanicPt:
      'Os +25% de Duração mantêm Ciclones, Zonas e Campos Glaciais ativos por muito mais tempo na arena, multiplicando o valor de cada conjuração.',
    activeCooldownBase: 12,
    activeSkillScalingPt: '0.9x dano · Cura 10% HP Máx · Empurrão extremo (260)',
    activeSkillDetailsPt:
      'Restaura 10% da Vida Máxima imediatamente e dispara uma onda de vento em 230px que arremessa hordas inteiras para longe.',
    metaStrategyPt:
      'Meta focado em sobrevivência e controle de mapa: some Concentração + Efusão Arcana e busque Tempestade de Inverno (Nevasca + Ciclone) ou Vazio Cósmico (Ciclone + Satélite) para triturar ondas lentas.',
    recommendedRaces: ['elf', 'frost_revenant', 'plague_bearer'],
    recommendedPassives: ['concentration', 'arcane_effuse', 'vitality'],
    recommendedSpells: ['void', 'winter_storm', 'frost_storm'],
  },
  lich: {
    classId: 'lich',
    tier: 'starter',
    roleLabelPt: 'Necromante · Exército & Detonação',
    innateStatSummaryPt: '+15% Área · +35% Dano Invocação · +2 Limite Invocação',
    innateMechanicPt:
      'Inicia a Onda 1 com 2 Esqueletos Guerreiros ativos. Ao abater inimigos não-chefes, possui 65% de chance de erguê-los (e 100% de chance de erguer um Cavaleiro Ósseo em Elites/Minichefes abaixo do teto de 5 + Limite de Invocação), com duração de 36s e dano escalado por nível e Ataque.',
    activeCooldownBase: 9,
    activeSkillScalingPt: '4.0× dano escalado por explosão (145 × Área) · Cura 5% HP · Reergue 2 esqueletos',
    activeSkillDetailsPt:
      'Sacrifica até 5 mortos-vivos ativos em detonações necróticas massivas (145 × Área), cura 5% HP Máx cada e invoca imediatamente 2 novos Esqueletos Guerreiros para manter a pressão contínua.',
    metaStrategyPt:
      'Diferente de builds só passivas, o Lich brilha quando você mantém o exército cheio para explodir chefes de perto com Sacrifício Necrótico — agora os 2 novos esqueletos reerguidos garantem DPS sem pausa. Raça Senhor Necrótico ou Autômato Temporal eleva muito o limite e dano dos ossos.',
    recommendedRaces: ['necrolord', 'clockwork_automaton', 'frost_revenant'],
    recommendedPassives: ['arcane_effuse', 'fast_casting', 'concentration'],
    recommendedSpells: ['great_rift', 'frost_storm', 'spirit'],
  },
  sorcerer: {
    classId: 'sorcerer',
    tier: 'starter',
    roleLabelPt: 'Disparo Linear · Alto Ataque',
    innateStatSummaryPt: '+15 Ataque',
    innateMechanicPt:
      'Começa com bônus sólido de Ataque bruto e Raio Arcano, beneficiando todo tipo de feixe contínuo e acertos críticos.',
    activeCooldownBase: 11,
    activeSkillScalingPt: '1.3x dano · 4 feixes perfurantes de 520px',
    activeSkillDetailsPt:
      'Dispara 4 lasers em cruz alinhados ao ângulo de movimento do jogador, varrendo grandes linhas retas de inimigos.',
    metaStrategyPt:
      'Alinhe o deslocamento antes de apertar [Espaço] para atravessar chefes e corredores de enxame com os feixes. Raios Celestiais (Círculo Mágico + Raio Arcano) ou Sopro de Relâmpagos formam o núcleo ideal.',
    recommendedRaces: ['demon', 'storm_titan', 'draconian'],
    recommendedPassives: ['intelligence', 'snipe', 'concentration'],
    recommendedSpells: ['celestial_ray', 'lightning_breath', 'magic_circle'],
  },
  astronomer: {
    classId: 'astronomer',
    tier: 'starter',
    roleLabelPt: 'Órbita Próxima · Explosão Estelar',
    innateStatSummaryPt: '+10% Área · +1 Esfera Orbital em Satélite',
    innateMechanicPt:
      'Concede passivamente +1 esfera permanente à magia Satélite (elevando o teto orbital até 7 esferas antes de bônus extras).',
    activeCooldownBase: 11,
    activeSkillScalingPt: '1.5x dano por impacto · 3 quedas estelares (115 × Área)',
    activeSkillDetailsPt:
      'Faz cair 3 explosões solares em alvos próximos dentro de 460px, rompendo grupos resistentes que sobrevivem às órbitas.',
    metaStrategyPt:
      'Priorize Efusão Arcana e Concentração para maximizar cobertura orbital; faça Núcleo Solar (Satélite + Bola de Fogo) para causar explosões constantes ao circular em torno dos chefes.',
    recommendedRaces: ['elf', 'starborn', 'frost_revenant'],
    recommendedPassives: ['arcane_effuse', 'concentration', 'haste'],
    recommendedSpells: ['solar_core', 'void', 'fireball'],
  },
  bishop: {
    classId: 'bishop',
    tier: 'starter',
    roleLabelPt: 'Barreira Sagrada · Ritmo de Recarga',
    innateStatSummaryPt: '+10% CDR · +30 Escudo Máx',
    innateMechanicPt:
      'Une redução de recarga inicial com barreira regenerativa e Círculo Mágico, que amplifica o ritmo de combate da build.',
    activeCooldownBase: 12,
    activeSkillScalingPt: '+45 Escudo (mín. 60 máx) · 1.0x explosão em 160 × Área',
    activeSkillDetailsPt:
      'Reforça a barreira em +45 de Escudo imediato e emite uma onda purificadora ao redor para afastar pressão corpo a corpo.',
    metaStrategyPt:
      'Build muito segura para ondas longas: combine Égide Arcana e Conjuração Rápida para renovar Escudo quase sem janela vulnerável enquanto fecha Raios Celestiais (Círculo Mágico + Raio Arcano).',
    recommendedRaces: ['seraph_vessel', 'iron_valkyrie', 'golem'],
    recommendedPassives: ['fast_casting', 'arcane_ward', 'concentration'],
    recommendedSpells: ['celestial_ray', 'aegis_ward', 'arcane_ray'],
  },
  summoner: {
    classId: 'summoner',
    tier: 'starter',
    roleLabelPt: 'Familiares Permanentes · Foco Teleguiado',
    innateStatSummaryPt: '+12% Amplificação · +30% Dano Invocação · +1 Limite · 2 Familiares Iniciais',
    innateMechanicPt:
      'Inicia com 2 Familiares Espectrais permanentes que orbitam você e disparam rajadas teleguiadas (recebendo mais familiares automaticamente nos níveis 4 e 8, além do bônus de Limite). Espírito e Lâmina Espiritual também escalam diretamente com Dano de Invocação.',
    activeCooldownBase: 8,
    activeSkillScalingPt: '10 espíritos teleguiados (pierce 2) + 2 Familiares temporários por 12s',
    activeSkillDetailsPt:
      'Libera 10 espíritos espectrais que perseguem alvos até 580px e conjura 2 Familiares Espectrais extras por 12 segundos para dobrar o fogo contínuo em chefes.',
    metaStrategyPt:
      'Recarga curtíssima (8s base) favorece spam constante com Conjuração Rápida. Evolua Espírito + Choque Fulminante para Lâmina Espiritual (que agora escala com Dano de Invocação) e combine com Senhor Necrótico ou Autômato Temporal.',
    recommendedRaces: ['clockwork_automaton', 'necrolord', 'spirit'],
    recommendedPassives: ['fast_casting', 'intelligence', 'snipe'],
    recommendedSpells: ['spirit_blade', 'flash_shock', 'chain_arc'],
  },
  magma_mage: {
    classId: 'magma_mage',
    tier: 'starter',
    roleLabelPt: 'Artilharia Pesada · Macro Área',
    innateStatSummaryPt: '+20% Tamanho / Área das Magias',
    innateMechanicPt:
      'Possui um dos maiores bônus iniciais de Área e começa com Meteoro, ideal para limpar aglomerados densos de elite.',
    activeCooldownBase: 13,
    activeSkillScalingPt: '1.9x dano · 2 meteoros (150 × Área) · Foco em aglomerado',
    activeSkillDetailsPt:
      'Derruba 2 meteoros colossais — o primeiro mira automaticamente o grupo mais denso de monstros em 460px e o segundo cai nas proximidades.',
    metaStrategyPt:
      'Foque Efusão Arcana e Conjuração Rápida para compensar a recarga de 13s. A fusão Clima de Guerra (Meteoro + Nevasca) é o auge da classe para destruir ondas gigantescas.',
    recommendedRaces: ['elf', 'starborn', 'abyssal_oni'],
    recommendedPassives: ['arcane_effuse', 'fast_casting', 'intelligence'],
    recommendedSpells: ['war_climate', 'blizzard', 'fireball'],
  },
  elementalist: {
    classId: 'elementalist',
    tier: 'expansion',
    roleLabelPt: 'Contratos Espirituais · Escalonamento por Fragmentos',
    innateStatSummaryPt: '+45% Dano Invocação · +1 Limite Invocação · Dano Escalonado por Nível',
    innateMechanicPt:
      'Invoca magos espirituais humanoides via Contratos [V]: de Acólitos (Rank I) e Piromantes/Monolitos (Rank II) até os Reis Solaris/Terravorn (Rank III) e o Deus dos Espíritos (Supremo, Nv.10 + 4 contratos). Cada rank libera magias mais complexas, auras rúnicas e formações exclusivas.',
    activeCooldownBase: 8,
    activeSkillScalingPt: '2.0× golpe assinatura do rank · +25% Fúria Invocação (5s)',
    activeSkillDetailsPt:
      'Zera a recarga de todos os espíritos contratados e força uma conjuração sincronizada até 520px (pilares infernais/meteoros nos Reis, Bastião de Escudo em Terravorn e corrente celeste + pilar divino no Deus dos Espíritos), concedendo +25% Dano de Invocação por 5s.',
    metaStrategyPt:
      'Meta único: economize Fragmentos nos primeiros minutos para fechar 4 contratos rápido e ativar o Deus dos Espíritos no Nv.10. Use Convergência Espiritual a cada 8s para empilhar a fúria de +25% nos seus espíritos e magias de invocação.',
    recommendedRaces: ['necrolord', 'clockwork_automaton', 'jack_o_lantern'],
    recommendedPassives: ['fast_casting', 'explorer', 'intelligence'],
    recommendedSpells: ['solar_core', 'flame_strike', 'spirit'],
  },
  chronomancer: {
    classId: 'chronomancer',
    tier: 'expansion',
    roleLabelPt: 'Controle Temporal · Segunda Chance',
    innateStatSummaryPt: '+14% CDR · +16 Velocidade · +20% Duração',
    innateMechanicPt:
      'Reversão Temporal de Emergência (45s de recarga): ao cair a 0 HP, restaura 45% HP Máx, ganha 1,0s de invulnerabilidade e empurra/retarda inimigos em 260px.',
    activeCooldownBase: 14,
    activeSkillScalingPt: 'Lentidão 4.5s em 340px + Clone Temporal por 9s',
    activeSkillDetailsPt:
      'Cria um domo cronoestático que desacelera hordas e projéteis próximos por 4,5s, acelera o jogador e invoca um Clone Temporal auxiliar por 9s.',
    metaStrategyPt:
      'Classe mestra em sobrevivência nas ondas 25+: mantenha Conjuração Rápida e Concentração no máximo para deixar a arena em câmera lenta quase contínua e nunca ser encurralado sem a Reversão pronta.',
    recommendedRaces: ['spirit', 'void_wraith', 'frost_revenant'],
    recommendedPassives: ['fast_casting', 'concentration', 'haste'],
    recommendedSpells: ['great_rift', 'winter_storm', 'gravity_well'],
  },
  angel: {
    classId: 'angel',
    tier: 'expansion',
    roleLabelPt: 'Tanque Celestial · Crítico Garantido',
    innateStatSummaryPt: '+60 Escudo Máx · +2.5 Regen HP/s · +12 Velocidade',
    innateMechanicPt:
      'Sustentação altíssima com regeneração contínua, barreira inicial reforçada e Égide Sagrada protegendo contra colisões.',
    activeCooldownBase: 13,
    activeSkillScalingPt: '+110 Escudo · Cura 18% HP · 6 raios críticos garantidos (1.35x)',
    activeSkillDetailsPt:
      'Ergue o Escudo em +110, restaura 18% do HP Máximo e invoca 6 pilares celestiais com acerto crítico garantido nos alvos em 380px.',
    metaStrategyPt:
      'Como os 6 raios da Barreira Seráfica dão crítico garantido, investir em Mira Letal (Dano Crítico) e Égide Arcana transforma defesa em explosão ofensiva na mesma tecla.',
    recommendedRaces: ['seraph_vessel', 'iron_valkyrie', 'storm_titan'],
    recommendedPassives: ['arcane_ward', 'snipe', 'vitality'],
    recommendedSpells: ['celestial_ray', 'magic_circle', 'phantom_blades'],
  },
  demigod: {
    classId: 'demigod',
    tier: 'expansion',
    roleLabelPt: 'Escalonamento Infinito · Hypercarry',
    innateStatSummaryPt: '+25 ATQ · +50 HP · +8% Crítico · +3% Amp/Onda',
    innateMechanicPt:
      'Linhagem Divina: ganha +3% de Amplificação de Ataque acumulativa para cada onda sobrevivida além da Onda 1 (chegando a +60% de bônus permanente na Onda 21+).',
    activeCooldownBase: 14,
    activeSkillScalingPt: '1.7x explosão (185 × Área) + Buff 5s (+30% Ataque & Velocidade)',
    activeSkillDetailsPt:
      'Libera uma ruptura de lâminas ao redor e ativa 5 segundos de Linhagem Potencializada (+30% de Ataque e Velocidade de Movimento), multiplicando todas as suas magias ativas.',
    metaStrategyPt:
      'Uma das melhores classes para tentar recordes no Ranking Global em ondas altas. Combine com Entidade do Eclipse ou Demônio, acumule Crítico e ative Ascensão Divina assim que o Chefe aparecer para derretê-lo durante os 5s de fúria.',
    recommendedRaces: ['eclipse_fiend', 'demon', 'draconian'],
    recommendedPassives: ['snipe', 'intelligence', 'fast_casting'],
    recommendedSpells: ['frenzy', 'spirit_blade', 'celestial_ray'],
  },
  artificer: {
    classId: 'artificer',
    tier: 'expansion',
    roleLabelPt: 'Engenheiro · Torres Móveis & Sobrecarga',
    innateStatSummaryPt: '+35% Dano Constructo · +1 Limite · +4 Armadura · Torres a cada 8s',
    innateMechanicPt:
      'Implanta automaticamente uma Torre Arcana a cada 8s (duração 22s, limite de 3 + Limite de Invocação) com projéteis perfurantes (pierce 2). Se você correr para longe (>520px), suas torres se teleportam de volta para perto de você!',
    activeCooldownBase: 9,
    activeSkillScalingPt: 'Torre Arcana (24s) · Rechamada imediata · Cadência 2× por 5s',
    activeSkillDetailsPt:
      'Posiciona imediatamente uma Torre Arcana, puxa torres distantes para perto e ativa Sobrecarga por 5s dobrando a cadência de disparo de todas as torres.',
    metaStrategyPt:
      'Você não fica mais preso a um ponto: faça kiting livremente sabendo que as torres se reposicionam sozinhas ao se afastar. Combine com Poço Gravitacional, Vazio e Autômato Temporal para cobertura contínua.',
    recommendedRaces: ['clockwork_automaton', 'necrolord', 'golem'],
    recommendedPassives: ['fast_casting', 'arcane_effuse', 'concentration'],
    recommendedSpells: ['void', 'chain_arc', 'electric_zone'],
  },
  riftwalker: {
    classId: 'riftwalker',
    tier: 'expansion',
    roleLabelPt: 'Mobilidade Extrema · Teleporte',
    innateStatSummaryPt: '+10% Esquiva · +20 Velocidade',
    innateMechanicPt:
      'Combina alta esquiva e deslocamento ágil com Arco em Cadeia para kiting contínuo sem perder DPS.',
    activeCooldownBase: 8,
    activeSkillScalingPt: 'Teleporte 165px · 0.55s Invulnerável · Fenda 1.4x (130 × Área)',
    activeSkillDetailsPt:
      'Menor recarga base do jogo (8s): teleporta 165px na direção em que você olha com 0,55s de invulnerabilidade e deixa uma explosão implosiva atrás de si.',
    metaStrategyPt:
      'Imbatível contra cercos fechados da Morte e investidas de Chefes. Use Salto Dimensional para atravessar paredes de inimigos e aproveite Conjuração Rápida para reduzir ainda mais os 8s de espera.',
    recommendedRaces: ['void_wraith', 'shadow_elf', 'spirit'],
    recommendedPassives: ['fast_casting', 'haste', 'snipe'],
    recommendedSpells: ['lightning_breath', 'current_overload', 'frenzy'],
  },
  sky: {
    classId: 'sky',
    tier: 'expansion',
    roleLabelPt: 'Vanguarda Evolutiva · Vento & Escudo',
    innateStatSummaryPt: '+20 Vel · +45 Escudo Máx · +8% CDR · Predecessora Suprema',
    innateMechanicPt:
      'Alta mobilidade com barreira inicial e única classe elegível para ascender ao Deus dos Guardiões em sessões administrativas autorizadas.',
    activeCooldownBase: 11,
    activeSkillScalingPt: '+65 Escudo · Buff Vento 4s · 8 dardos perfurantes (1.15x)',
    activeSkillDetailsPt:
      'Envolve Sky em ventos protetores por 4s, adiciona +65 de Escudo e dispara 8 lâminas celestes perfurantes em 360°.',
    metaStrategyPt:
      'Construa mobilidade + duração para manter Ciclone e barreiras sempre ativos. Ótima escolha para jogadores que preferem segurança sem abrir mão de limpar ondas rápido.',
    recommendedRaces: ['iron_valkyrie', 'spirit', 'seraph_vessel'],
    recommendedPassives: ['fast_casting', 'concentration', 'arcane_ward'],
    recommendedSpells: ['winter_storm', 'void', 'spirit_blade'],
  },
  dulahan: {
    classId: 'dulahan',
    tier: 'expansion',
    roleLabelPt: 'Executor · Crítico & Finalização',
    innateStatSummaryPt: '+18 ATQ · +35 HP · +10 Vel · +6% Crit · +18% Dano Crítico',
    innateMechanicPt:
      'Presságio da Foice: causa +15% de dano final adicional contra qualquer inimigo que esteja com 35% de HP ou menos.',
    activeCooldownBase: 10,
    activeSkillScalingPt: '1.35x corte local + 8 lâminas (1.15x, metade teleguiadas) + Lentidão 3s',
    activeSkillDetailsPt:
      'Executa uma varredura carmesim ao redor (155 × Área), arremessa 8 foices espectrais (4 delas teleguiadas) e desacelera sobreviventes em 220px por 3s.',
    metaStrategyPt:
      'Projetado para finalizar Elites e Chefes rapidamente. Combine com Draconiano ou Entidade do Eclipse e maximize Mira Letal para fazer o bônus de execução brilhar no fim das lutas de chefe.',
    recommendedRaces: ['draconian', 'shadow_elf', 'eclipse_fiend'],
    recommendedPassives: ['snipe', 'intelligence', 'fast_casting'],
    recommendedSpells: ['spirit_blade', 'frenzy', 'flash_shock'],
  },
  hydromancer: {
    classId: 'hydromancer',
    tier: 'expansion',
    roleLabelPt: 'Controle Hídrico · Regeneração',
    innateStatSummaryPt: '+15% Área · +15% Duração · +1.5 Regen HP/s',
    innateMechanicPt:
      'Sustentação natural com regeneração contínua e bônus duplo de Área + Duração favorecendo magias de maré.',
    activeCooldownBase: 11,
    activeSkillScalingPt: 'Cura 10% HP · 10 ondas perfurantes (1.15x, pierce 5) · Congela 1.8s',
    activeSkillDetailsPt:
      'Cura 10% do HP Máximo, dispara 10 projéteis abissais em 360° e congela inimigos ao redor (190 × Área) por 1,8s.',
    metaStrategyPt:
      'Feche Grande Fenda (Tsunami + Nova Congelante) como prioridade absoluta para varrer ondas inteiras enquanto recupera vida constantemente.',
    recommendedRaces: ['frost_revenant', 'elf', 'flesh_weaver'],
    recommendedPassives: ['arcane_effuse', 'concentration', 'fast_casting'],
    recommendedSpells: ['great_rift', 'winter_storm', 'frost_nova'],
  },
  frostweaver: {
    classId: 'frostweaver',
    tier: 'expansion',
    roleLabelPt: 'Congelamento Total · Barreira Gélida',
    innateStatSummaryPt: '+25% Duração · +10% CDR · +40 Escudo Máx',
    innateMechanicPt:
      'Cria zonas permanentes de geada com Campo Glacial e estende qualquer efeito de congelamento e controle.',
    activeCooldownBase: 11,
    activeSkillScalingPt: '+55 Escudo · Explosão 230 × Área (1.2x) · Congela 2.8s',
    activeSkillDetailsPt:
      'Concede +55 de Escudo e congela por longos 2,8s todos os inimigos suscetíveis dentro de um raio massivo de 230 × Área.',
    metaStrategyPt:
      'Empilhe Efusão Arcana e Concentração para ampliar o congelamento quase à tela inteira. Atenção no Bestiário: inimigos da raça Abissais de Gelo são imunes a congelamento, então leve uma segunda fonte de dano puro.',
    recommendedRaces: ['frost_revenant', 'seraph_vessel', 'elf'],
    recommendedPassives: ['arcane_effuse', 'concentration', 'arcane_ward'],
    recommendedSpells: ['winter_storm', 'great_rift', 'frost_storm'],
  },
  tempest_caller: {
    classId: 'tempest_caller',
    tier: 'expansion',
    roleLabelPt: 'Rajada Elétrica · Alta Velocidade',
    innateStatSummaryPt: '+12% CDR · +14 Velocidade · +8% Crítico',
    innateMechanicPt:
      'Focado em ritmo frenético de conjuração e golpes elétricos em cadeia com Arco em Cadeia.',
    activeCooldownBase: 9,
    activeSkillScalingPt: 'Buff Vento 3.5s · 10 arcos (1.2x) + Choque 2.0s até 460px',
    activeSkillDetailsPt:
      'Ativa velocidade aumentada por 3,5s e descarrega 10 arcos voltaicos automáticos nos inimigos próximos com Choque prolongado.',
    metaStrategyPt:
      'Excelente sinergia com Titã da Tempestade e Sopro de Relâmpagos (Raio Arcano + Tempestade). Use a Sobrecarga em movimento para derreter linhas de artilharia inimiga.',
    recommendedRaces: ['storm_titan', 'void_wraith', 'spirit'],
    recommendedPassives: ['fast_casting', 'snipe', 'haste'],
    recommendedSpells: ['current_overload', 'lightning_breath', 'thunderstorm'],
  },
  inquisitor: {
    classId: 'inquisitor',
    tier: 'expansion',
    roleLabelPt: 'Caçador de Chefes · Crítico Cirúrgico',
    innateStatSummaryPt: '+20 ATQ · +10% Crit · +25% Dano Crítico · +20% Dano Chefe',
    innateMechanicPt:
      'Possui bônus inato direto contra Elites/Chefes e inicia com Choque Fulminante e multiplicador crítico elevado.',
    activeCooldownBase: 10,
    activeSkillScalingPt: '6 golpes críticos garantidos (1.45x) · Prioriza Chefe > Elite',
    activeSkillDetailsPt:
      'Chama 6 punições rúnicas com crítico garantido mirando estritamente Chefes primeiro, depois Minichefes e Elites dentro de 520px.',
    metaStrategyPt:
      'Rei absoluto contra Chefes Ultra Hard. Invista pesado em Mira Letal e Entidade do Eclipse / Draconiano — como o Veredito Radiante sempre críta, cada % de Dano Crítico vira dano garantido no Chefe.',
    recommendedRaces: ['eclipse_fiend', 'draconian', 'seraph_vessel'],
    recommendedPassives: ['snipe', 'intelligence', 'fast_casting'],
    recommendedSpells: ['frenzy', 'spirit_blade', 'celestial_ray'],
  },
  plague_doctor: {
    classId: 'plague_doctor',
    tier: 'expansion',
    roleLabelPt: 'Sustentação Tóxica · Zona Expandida',
    innateStatSummaryPt: '+25% Área · +25% Duração · +0.4 Cura/Abate · +1.5 Regen/s',
    innateMechanicPt:
      'Converte cada enxame abatido em cura contínua enquanto expande e prolonga a Zona Elétrica ao redor do corpo.',
    activeCooldownBase: 10,
    activeSkillScalingPt: 'Cura 12% HP · 3 poças ácidas (125 × Área, 1.3x) + Lentidão 3s',
    activeSkillDetailsPt:
      'Restaura 12% do HP Máximo e arremessa 3 frascos corrosivos (priorizando o maior aglomerado em 420px) que causam dano em área e lentidão de 3s.',
    metaStrategyPt:
      'Build quase imortal contra enxames densos com Portador da Peste ou Tecelão Carmesim. Transforme a Zona Elétrica em Sobrecarga de Corrente para derreter tudo ao redor enquanto regenera vida sem parar.',
    recommendedRaces: ['plague_bearer', 'flesh_weaver', 'elf'],
    recommendedPassives: ['arcane_effuse', 'concentration', 'vitality'],
    recommendedSpells: ['current_overload', 'permafrost_field', 'gravity_well'],
  },
  blood_mage: {
    classId: 'blood_mage',
    tier: 'expansion',
    roleLabelPt: 'Lutador Carmesim · Dreno por Abate',
    innateStatSummaryPt: '+25 ATQ · +18% Amp · +60 HP · +0.5 Cura/Abate',
    innateMechanicPt:
      'Alto HP e dano inicial ligados à cura por abate e Incineração em cone frontal agressivo.',
    activeCooldownBase: 10,
    activeSkillScalingPt: 'Cura 8% HP · Fúria 4s · Nova Sanguínea 1.55x (185 × Área)',
    activeSkillDetailsPt:
      'Concede 4s de Fúria (+30% Ataque e Velocidade), restaura 8% HP Máximo e detona uma onda carmesim poderosa ao redor.',
    metaStrategyPt:
      'Jogue agressivo avançando sobre os enxames durante os 4s de Ritual Carmesim para ativar abates em massa com Vampiro ou Tecelão Carmesim. Golpe Ígneo (Incineração + Bola de Fogo) é o pico ofensivo.',
    recommendedRaces: ['flesh_weaver', 'vampire', 'abyssal_oni'],
    recommendedPassives: ['intelligence', 'arcane_effuse', 'vitality'],
    recommendedSpells: ['flame_strike', 'solar_core', 'demon_equation'],
  },
  spellblade: {
    classId: 'spellblade',
    tier: 'expansion',
    roleLabelPt: 'Duelista Híbrido · Crítico & Defesa',
    innateStatSummaryPt: '+22 ATQ · +12% Crit · +20 Vel · +5 Armadura · +35 Escudo',
    innateMechanicPt:
      'Um dos pacotes base mais equilibrados do jogo: combina defesa física, barreira, velocidade e taxa crítica alta.',
    activeCooldownBase: 9,
    activeSkillScalingPt: '+50 Escudo · Corte 145 × Área (1.25x) + 8 lâminas (1.1x)',
    activeSkillDetailsPt:
      'Recarga rápida de 9s: soma +50 de Escudo, corta inimigos próximos e dispara 8 lâminas perfurantes (pierce 4) em todas as direções.',
    metaStrategyPt:
      'Excelente em qualquer arena. Construa Mira Letal + Conjuração Rápida e combine Lâminas Fantasmas com Égide ou Frenesi para duelar chefes sem sofrer dano fatal.',
    recommendedRaces: ['shadow_elf', 'iron_valkyrie', 'draconian'],
    recommendedPassives: ['snipe', 'fast_casting', 'arcane_ward'],
    recommendedSpells: ['frenzy', 'spirit_blade', 'aegis_ward'],
  },
  gravity_lord: {
    classId: 'gravity_lord',
    tier: 'expansion',
    roleLabelPt: 'Agrupamento Cósmico · Macro Explosão',
    innateStatSummaryPt: '+30% Área · +12% CDR · +22% Amp · +15% Dano Chefe',
    innateMechanicPt:
      'Maior bônus base de Área das classes padrão (+30%), ampliando dramaticamente qualquer poço, meteoro ou explosão.',
    activeCooldownBase: 11,
    activeSkillScalingPt: 'Puxa enxames em 210px + Explosão 190 × Área (1.75x)',
    activeSkillDetailsPt:
      'Localiza o maior aglomerado até 440px, puxa não-chefes em 210px para o centro da singularidade e detona uma implosão massiva de 1,75x.',
    metaStrategyPt:
      'Combo letal de ponto único: deixe suas magias de grande impacto (Meteoro, Clima de Guerra, Núcleo Solar) caírem exatamente no centro que o Colapso Singular acabou de agrupar.',
    recommendedRaces: ['starborn', 'elf', 'eclipse_fiend'],
    recommendedPassives: ['arcane_effuse', 'fast_casting', 'intelligence'],
    recommendedSpells: ['war_climate', 'void', 'meteor'],
  },
  astral_herald: {
    classId: 'astral_herald',
    tier: 'expansion',
    roleLabelPt: 'Endgame Cósmico · Chuva Teleguiada',
    innateStatSummaryPt: '+24 ATQ · +22% Amp · +12% CDR · +10% Crit · +25% Dano Crítico',
    innateMechanicPt:
      'Atributos ofensivos completos de endgame unidos à Nevasca para controle de tela inteira.',
    activeCooldownBase: 11,
    activeSkillScalingPt: '5 meteoros glaciais (1.35x) + 8 projéteis teleguiados (0.95x)',
    activeSkillDetailsPt:
      'Chove 5 explosões estelares em alvos próximos (120 × Área) e libera 8 raios constelares teleguiados (pierce 3) limpando sobras.',
    metaStrategyPt:
      'Escala absurda em ondas 30+: feche Clima de Guerra (Meteoro + Nevasca) e Tempestade de Inverno para cobrir toda a arena com impactos críticos constantes.',
    recommendedRaces: ['starborn', 'eclipse_fiend', 'storm_titan'],
    recommendedPassives: ['snipe', 'arcane_effuse', 'fast_casting'],
    recommendedSpells: ['war_climate', 'winter_storm', 'celestial_ray'],
  },
  void_emperor: {
    classId: 'void_emperor',
    tier: 'expansion',
    roleLabelPt: 'Soberano do Abismo · Endgame Supremo',
    innateStatSummaryPt: '+32 ATQ · +28% Amp · +14% CDR · +10% Esquiva · +80 Escudo · +25% Chefe',
    innateMechanicPt:
      'Topo da cadeia de desbloqueio: une dano amplificado altíssimo, redução de recarga, esquiva, escudo espesso e bônus massivo contra chefes.',
    activeCooldownBase: 11,
    activeSkillScalingPt: '+90 Escudo · Explosão 200 × Área (1.8x) · 6 raios críticos (1.4x) · Lentidão 3s',
    activeSkillDetailsPt:
      'Ergue +90 Escudo, aplica lentidão de 3s em 320px, detona uma fenda gigante de 1,8x e dispara 6 raios do vazio com crítico garantido.',
    metaStrategyPt:
      'Desbloqueada para conquistas extremas e waves infinitas: com Entidade do Eclipse e build de Crítico + CDR + Área, o Imperador do Vazio domina tanto enxames W40+ quanto Chefes Duplos Ultra Hard.',
    recommendedRaces: ['eclipse_fiend', 'void_wraith', 'storm_titan'],
    recommendedPassives: ['snipe', 'fast_casting', 'intelligence'],
    recommendedSpells: ['celestial_ray', 'war_climate', 'great_rift'],
  },
  god_of_guardians: {
    classId: 'god_of_guardians',
    tier: 'admin',
    roleLabelPt: 'Ascensão Administrativa',
    innateStatSummaryPt: '+85 ATQ · +45% Amp · +180 HP · +200 Escudo · +4.5 Regen/s · +28 Vel · +2 Invocação · +60% Dano Invocação · +20% CDR',
    innateMechanicPt:
      'Classe exclusiva de conta administrativa (evolução direta de Sky): concede atributos divinos e é bloqueada de registrar pontuação no Ranking Global.',
    activeCooldownBase: 10,
    activeSkillScalingPt: '+250 Escudo · Sentinelas Guardiões (máx 3) · 10 lanças críticas (2.2x)',
    activeSkillDetailsPt:
      'Soma +250 de Escudo Divino, invoca Sentinelas Guardiões por 25s e descarrega 10 lanças celestiais com crítico garantido (2,2x).',
    metaStrategyPt:
      'Destinada a testes administrativos e validação de endgame. Caso deseje competir no Ranking Global ou validar conquistas legítimas, jogue com Sky ou outra classe desbloqueável.',
    recommendedRaces: ['seraph_vessel', 'eclipse_fiend'],
    recommendedPassives: ['fast_casting', 'snipe', 'intelligence'],
    recommendedSpells: ['celestial_ray', 'war_climate', 'aegis_ward'],
  },
};

const STARTER_SET = new Set<string>(STARTER_CLASS_IDS);
const EXPANSION_SET = new Set<string>(UNLOCKABLE_CLASS_IDS);
const ADMIN_SET = new Set<string>(ADMIN_EXCLUSIVE_CLASS_IDS);

function resolveClassTier(id: ClassId): ClassGuideTier {
  if (ADMIN_SET.has(id)) return 'admin';
  if (EXPANSION_SET.has(id)) return 'expansion';
  if (STARTER_SET.has(id)) return 'starter';
  return 'expansion';
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getClassGuideList(): ClassGuideViewModel[] {
  const orderedIds: ClassId[] = [
    ...STARTER_CLASS_IDS,
    ...UNLOCKABLE_CLASS_IDS,
    ...ADMIN_EXCLUSIVE_CLASS_IDS,
  ];
  const seen = new Set<ClassId>();
  const allIds: ClassId[] = [];
  for (const id of orderedIds) {
    if (CLASSES[id] && !seen.has(id)) {
      seen.add(id);
      allIds.push(id);
    }
  }
  for (const id of Object.keys(CLASSES) as ClassId[]) {
    if (!seen.has(id)) {
      seen.add(id);
      allIds.push(id);
    }
  }

  return allIds.map((id) => {
    const classDef = CLASSES[id];
    const meta = CLASS_GUIDE_ENTRIES[id];
    const spellDef = BASE_SPELLS[classDef.startingSpell];

    return {
      ...meta,
      tier: resolveClassTier(id),
      classDef,
      startingSpellNamePt: spellDef?.namePt || classDef.startingSpell,
      startingSpellTag: spellDef?.tag || 'arcane',
      activeSkillNamePt: classDef.activeSkill?.namePt || classDef.namePt,
      recommendedRaceNamesPt: meta.recommendedRaces.map(
        (raceId) => SUBJECTS[raceId]?.namePt || raceId
      ),
      recommendedPassiveNamesPt: meta.recommendedPassives.map(
        (pId) => PASSIVE_MAGICS[pId]?.namePt || pId
      ),
      recommendedSpellNamesPt: meta.recommendedSpells.map(
        (sId) => BASE_SPELLS[sId]?.namePt || sId
      ),
    };
  });
}

export interface ClassGuideFilterOptions {
  tier?: ClassGuideTier | 'all';
  query?: string;
  includeMeta?: boolean;
}

export function filterClassGuideEntries(
  entries: ClassGuideViewModel[],
  options: ClassGuideFilterOptions
): ClassGuideViewModel[] {
  const tierFilter = options.tier || 'all';
  const normalizedQuery = normalizeSearch(options.query || '');
  const includeMeta = Boolean(options.includeMeta);

  return entries.filter((entry) => {
    if (tierFilter !== 'all' && entry.tier !== tierFilter) {
      return false;
    }
    if (!normalizedQuery) return true;

    const searchableFields = [
      entry.classDef.namePt,
      entry.classDef.name,
      entry.roleLabelPt,
      entry.startingSpellNamePt,
      entry.activeSkillNamePt,
      entry.innateStatSummaryPt,
      entry.innateMechanicPt,
      entry.activeSkillDetailsPt,
    ];
    if (includeMeta) {
      searchableFields.push(
        entry.metaStrategyPt,
        ...entry.recommendedRaceNamesPt,
        ...entry.recommendedPassiveNamesPt,
        ...entry.recommendedSpellNamesPt
      );
    }

    const haystack = normalizeSearch(searchableFields.join(' '));

    return haystack.includes(normalizedQuery);
  });
}
