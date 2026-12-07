export type TutorialChapterId = 'basics' | 'unlocks' | 'modes' | 'controls';

export interface TutorialStepCard {
  badgePt: string;
  titlePt: string;
  bodyPt: string;
  tipPt?: string;
}

export interface TutorialChapter {
  id: TutorialChapterId;
  labelPt: string;
  headlinePt: string;
  introPt: string;
  cards: TutorialStepCard[];
}

export const TUTORIAL_CHAPTERS: TutorialChapter[] = [
  {
    id: 'basics',
    labelPt: 'COMEÇAR',
    headlinePt: 'COMO JOGAR E SOBREVIVER NO ABISMO',
    introPt:
      'Suas magias são conjuradas automaticamente em intervalos regulares. Sua missão é se posicionar, coletar Orbes de Mana, evoluir habilidades e sobreviver às Ondas.',
    cards: [
      {
        badgePt: 'PASSO 1 • INÍCIO',
        titlePt: 'Movimentação e Magias Automáticas',
        bodyPt:
          'Mova-se com WASD, Setas, Analógico do Controle ou Joystick Touch. Seus feitiços disparam sozinhos — foque em desviar de projéteis e zonas vermelhas de aviso.',
        tipPt: 'Dica: Colete gemas azuis/douradas no chão para subir de nível e escolher novas magias ou passivas.',
      },
      {
        badgePt: 'PASSO 2 • PODER ATIVO',
        titlePt: 'Use sua Habilidade Ativa [ESPAÇO / Q]',
        bodyPt:
          'Cada classe possui uma Habilidade Ativa exclusiva (ex: Nova Arcana, Sacrifício Necrótico, Enxame Espectral, Sobrecarga de Torres). Use sempre que sair da recarga.',
        tipPt: 'No controle: pressione △ / Y, □ / X ou o gatilho direito R2 / RT.',
      },
      {
        badgePt: 'PASSO 3 • BAÚS & LOJA',
        titlePt: 'Siga as Setas de Baú e Use o Mercado [K]',
        bodyPt:
          'Baús concedem Relíquias e Itens de Suporte permanentes na partida. Pressione [K] para abrir o Mercado Negro e melhorar seus itens (+1 a +5) ou comprar poções com Fragmentos.',
        tipPt: 'Você pode reciclar itens que não combinam com sua build para ganhar Fragmentos extras.',
      },
      {
        badgePt: 'PASSO 4 • FUSÕES',
        titlePt: 'Forje Fusões Lendárias no Grimório [B]',
        bodyPt:
          'Ao evoluir uma magia primária para Nv.7 e sua parceira para Nv.5, uma Fusão Lendária surge ao subir de nível! Pressione [B] para ver receitas e o guia de habilidades das classes.',
        tipPt: 'Dica: Confira as receitas no Grimório [B] para descobrir quais pares liberam cada Fusão.',
      },
    ],
  },
  {
    id: 'unlocks',
    labelPt: 'CLASSES & RAÇAS',
    headlinePt: 'COMO DESBLOQUEAR CLASSES E RAÇAS BLOQUEADAS',
    introPt:
      'Você começa com 6 Raças Iniciais e 10 Classes Iniciais prontas para jogar. As outras 16 Raças Superiores e 18 Classes Avançadas desbloqueiam automaticamente pelo seu progresso!',
    cards: [
      {
        badgePt: 'DESBLOQUEIO AUTOMÁTICO',
        titlePt: 'Avance no Modo Infinito e Conquistas',
        bodyPt:
          'Cada classe e raça bloqueada mostra exatamente seus critérios na tela de Seleção: Melhor Onda atingida, Chefes abatidos, Ondas da Morte sobrevividas e uma Conquista vinculada.',
        tipPt: 'Na tela "Receptáculo & Classe", clique em qualquer card bloqueado para ver o progresso de cada requisito.',
      },
      {
        badgePt: 'PROGRESSO CUMULATIVO',
        titlePt: 'Abates, Baús e Chefes Somam Sempre',
        bodyPt:
          'Mesmo se você morrer no meio de uma partida, todos os monstros abatidos, chefes derrotados, baús abertos e conquistas acumulam permanentemente na sua conta.',
        tipPt: 'Na tela "Receptáculo & Classe", abra o Guia de Habilidades & Ativas para ver o que cada classe faz.',
      },
      {
        badgePt: 'EVOLUÇÃO SECRETA',
        titlePt: 'Conquistas Liberam Marcos e Fragmentos',
        bodyPt:
          'Além de serem requisito para classes poderosas (como Dulahan, Arauto Astral e Imperador do Vazio), as Conquistas concedem Fragmentos Abissais extras no início de toda partida!',
        tipPt: 'Abra a aba Conquistas no menu principal para rastrear quais metas estão quase completas.',
      },
      {
        badgePt: 'ONDE COMEÇAR?',
        titlePt: 'Rota Recomendada para Iniciantes',
        bodyPt:
          '1) Escolha qualquer uma das 10 Classes Iniciais e entre em Ruínas de Basalto. 2) Alcance ondas mais altas (12–20+) para liberar Raças Superiores. 3) Mire na Onda 25+ e 40+ para desbloquear classes Abissais.',
      },
    ],
  },
  {
    id: 'modes',
    labelPt: 'MODOS & CONTA',
    headlinePt: 'MODO INFINITO, MASMORRA SOLO E CONTA GOOGLE',
    introPt:
      'O jogo possui dois modos completos integrados à sua conta. Tudo o que você conquista fica salvo e reaparece quando você entrar novamente.',
    cards: [
      {
        badgePt: 'MODO INFINITO',
        titlePt: 'Sobrevivência por Ondas & Ranking Global',
        bodyPt:
          'Enfrente ondas infinitas, Chefes do Panteão (até o Arquimago do 9º Círculo na Onda 30+), Ondas da Morte e 4 Arenas (incluindo a Arena CHAOS que dobra bônus base).',
        tipPt: 'Ao terminar ou morrer, sua melhor Onda, Dano Total e Abates são registrados no Ranking Global.',
      },
      {
        badgePt: 'MASMORRA SOLO',
        titlePt: 'Salas Ramificadas, Armas & Ascensão',
        bodyPt:
          'Escolha uma região, enfrente câmaras de combate, eventos, mercadores e fogueiras. Após derrotar um Chefe/Minichefe e alcançar Nível 4+, visite o Altar da Ascensão!',
        tipPt: 'Use [E] para abrir baús/portais/altares, [1] e [2] para poções e [Espaço] para a habilidade da classe.',
      },
      {
        badgePt: 'CONTA GOOGLE',
        titlePt: 'Progresso e Preferências Sempre Salvos',
        bodyPt:
          'Faça login com sua conta Google no topo da tela inicial. Conquistas, Classes, Raças, Ranking, Nome de Jogador, Masmorra, Tamanho de Fonte e Som ficam vinculados à sua conta.',
        tipPt: 'Você pode personalizar seu Nome de Jogador no Ranking clicando em "Editar Nome" ao lado da sua conta.',
      },
      {
        badgePt: 'ACESSIBILIDADE',
        titlePt: 'Fonte Maior e Controles Configuráveis',
        bodyPt:
          'Em Opções -> Combate & HUD, escolha entre 4 tamanhos de letra (100% a 145%) e ajuste volumes separados para Ambiente, Natureza, Efeitos e Interface.',
      },
    ],
  },
  {
    id: 'controls',
    labelPt: 'CONTROLES',
    headlinePt: 'TECLADO, MOUSE E GAMEPADS (XBOX / PLAYSTATION / PS5)',
    introPt:
      'Conecte qualquer controle Xbox, PlayStation (DualShock 4 / DualSense PS5), Nintendo Switch ou controle USB/Bluetooth genérico a qualquer momento — a detecção é automática.',
    cards: [
      {
        badgePt: 'MOVIMENTO & MIRA',
        titlePt: 'Mover e Mirar na Masmorra',
        bodyPt:
          'Teclado: WASD ou Setas. Mouse na Masmorra: aponta ataques. Controle: Analógico Esquerdo ou D-Pad move o personagem; Analógico Direito mira na Masmorra e rola janelas nos menus.',
      },
      {
        badgePt: 'COMBATE & ATALHOS',
        titlePt: 'Habilidade Ativa, Mercado e Grimório',
        bodyPt:
          'Teclado: [Espaço]/[Q] Habilidade Ativa · [K] Mercado · [B] Grimório · [E] Interagir (Masmorra) · [P]/[Esc] Pausar.',
        tipPt: 'PlayStation: △/□ ou R2 = Ativa · L1 = Mercado/Interagir · R1 = Grimório/Poção · Options = Pausar.',
      },
      {
        badgePt: 'XBOX / GENERIC',
        titlePt: 'Botões no Controle Xbox',
        bodyPt:
          'Y / X ou RT = Habilidade Ativa · LB = Mercado Negro / Interagir [E] · RB = Grimório / Poção 1 · LT = Poção 2 · A = Confirmar · B = Voltar/Fechar · Menu = Pausar.',
      },
      {
        badgePt: 'MENUS COM CONTROLE',
        titlePt: 'Navegação Completa sem Mouse',
        bodyPt:
          'Nos menus e telas de Level Up/Baú, use D-Pad ou Analógico Esquerdo para mover o destaque dourado, A / ✕ para confirmar, B / ○ para voltar e LB/RB (L1/R1) para trocar de aba.',
      },
    ],
  },
];
