import {
  DungeonDifficultyId,
  DungeonMapGraph,
  DungeonRegionId,
  DungeonRoomNode,
  DungeonRoomType,
} from './types';
import { DUNGEON_REGIONS } from './regions';

function seededRng(seed: number): () => number {
  let s = seed | 0 || 1234567;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 1000000) / 1000000;
  };
}

const ROOM_META: Record<
  DungeonRoomType,
  { titlePt: string; subtitlePt: string; riskTagPt: string; rewardHintPt: string }
> = {
  start: {
    titlePt: 'Pórtico da Expedição',
    subtitlePt: 'Prepare armas e escolha a primeira rota.',
    riskTagPt: 'SEGURO',
    rewardHintPt: '2 Caminhos iniciais',
  },
  combat: {
    titlePt: 'Câmara de Patrulha',
    subtitlePt: 'Elimine a guarnição da região.',
    riskTagPt: 'MÉDIO',
    rewardHintPt: 'XP · Fragmentos · Chance de Baú',
  },
  advanced_combat: {
    titlePt: 'Salão da Horda Reforçada',
    subtitlePt: 'Ondas coordenadas com invocadores e atiradores.',
    riskTagPt: 'ALTO',
    rewardHintPt: '+XP · Baú Raro garantido',
  },
  elite: {
    titlePt: 'Arena de Campeão Elite',
    subtitlePt: 'Inimigo de elite com escolta tática.',
    riskTagPt: 'PERIGOSO',
    rewardHintPt: 'Baú Épico · Chance de Tributo',
  },
  treasure: {
    titlePt: 'Câmara do Tesouro Selado',
    subtitlePt: 'Relíquias e equipamentos compatíveis com sua classe.',
    riskTagPt: 'BAIXO',
    rewardHintPt: 'Baú Garantido',
  },
  secret: {
    titlePt: 'Santuário Secreto do Tributo',
    subtitlePt: 'Passagem oculta com altar sacrificial e Tributo.',
    riskTagPt: 'OCULTO',
    rewardHintPt: 'Tributo da Ascensão + Baú Épico',
  },
  merchant: {
    titlePt: 'Posto do Mercador Errante',
    subtitlePt: 'Troque Fragmentos por melhorias de arma, poções e relíquias.',
    riskTagPt: 'SEGURO',
    rewardHintPt: 'Loja · Forja de Arma',
  },
  event: {
    titlePt: 'Altar dos Pactos Antigos',
    subtitlePt: 'Um encontro narrativo de risco e recompensa.',
    riskTagPt: 'VARIÁVEL',
    rewardHintPt: 'Escolha Tática · Tributo',
  },
  rest: {
    titlePt: 'Fogueira de Santuário',
    subtitlePt: 'Recupere HP, reviva aliados ou medite no Altar de Ascensão.',
    riskTagPt: 'DESCANSO',
    rewardHintPt: 'Cura + Altar de Ascensão',
  },
  miniboss: {
    titlePt: 'Antecâmara do Guardião',
    subtitlePt: 'Sub-chefe poderoso protegendo o selo do Boss.',
    riskTagPt: 'EXTREMO',
    rewardHintPt: 'Tributo Garantido + Baú Lendário',
  },
  boss: {
    titlePt: 'Trono do Senhor da Região',
    subtitlePt: 'Encontro multifase decisivo com escala congelada.',
    riskTagPt: 'CHEFE',
    rewardHintPt: 'Vitória da Região + Tesouro Supremo',
  },
  final_reward: {
    titlePt: 'Cofre da Vitória',
    subtitlePt: 'Colete o espólio final e registre a conclusão da expedição.',
    riskTagPt: 'TRIUNFO',
    rewardHintPt: 'Recompensa Final',
  },
};

export function generateDungeonMap(
  regionId: DungeonRegionId,
  difficulty: DungeonDifficultyId,
  seed: number = Date.now()
): DungeonMapGraph {
  const rng = seededRng(seed);
  const reg = DUNGEON_REGIONS[regionId];
  const rooms: Record<string, DungeonRoomNode> = {};

  const makeRoom = (
    id: string,
    depth: number,
    lane: number,
    type: DungeonRoomType,
    isSecret = false
  ): DungeonRoomNode => {
    const meta = ROOM_META[type];
    let titlePt = meta.titlePt;
    if (type === 'miniboss') titlePt = `Covil: ${reg.minibossNamePt}`;
    if (type === 'boss') titlePt = `Trono: ${reg.bossNamePt}`;
    return {
      id,
      depth,
      lane,
      type,
      titlePt,
      subtitlePt: meta.subtitlePt,
      nextRoomIds: [],
      visited: depth === 0,
      cleared: depth === 0,
      isSecret,
      secretRevealed: !isSecret,
      riskTagPt: meta.riskTagPt,
      rewardHintPt: meta.rewardHintPt,
    };
  };

  // Controlled DAG layout (7 depths: 0 Start -> 1 Branch -> 2 Branch -> 3 Mid/Miniboss -> 4 Branch -> 5 Boss -> 6 Final Vault)
  const start = makeRoom('r_0_1', 0, 1, 'start');
  rooms[start.id] = start;

  // Depth 1: 2 choices (Combat vs Event/Treasure)
  const d1A = makeRoom('r_1_0', 1, 0, 'combat');
  const d1B = makeRoom('r_1_2', 1, 2, rng() < 0.5 ? 'combat' : 'event');
  rooms[d1A.id] = d1A;
  rooms[d1B.id] = d1B;
  start.nextRoomIds = [d1A.id, d1B.id];

  // Depth 2: 3 branches (Advanced Combat, Treasure/Merchant, Elite)
  const d2A = makeRoom('r_2_0', 2, 0, 'advanced_combat');
  const d2B = makeRoom('r_2_1', 2, 1, rng() < 0.55 ? 'treasure' : 'merchant');
  const d2C = makeRoom('r_2_2', 2, 2, 'elite');
  rooms[d2A.id] = d2A;
  rooms[d2B.id] = d2B;
  rooms[d2C.id] = d2C;
  d1A.nextRoomIds = [d2A.id, d2B.id];
  d1B.nextRoomIds = [d2B.id, d2C.id];

  // Depth 3: Miniboss + Secret optional branch
  const d3Mini = makeRoom('r_3_1', 3, 1, 'miniboss');
  const d3Secret = makeRoom('r_3_2', 3, 2, 'secret', true);
  rooms[d3Mini.id] = d3Mini;
  rooms[d3Secret.id] = d3Secret;
  d2A.nextRoomIds = [d3Mini.id];
  d2B.nextRoomIds = [d3Mini.id, d3Secret.id];
  d2C.nextRoomIds = [d3Mini.id, d3Secret.id];

  // Depth 4: Pre-boss preparation (Rest/Ascension vs Merchant vs High-Risk Elite)
  const d4Rest = makeRoom('r_4_0', 4, 0, 'rest');
  const d4Merch = makeRoom('r_4_1', 4, 1, 'merchant');
  const d4Elite = makeRoom('r_4_2', 4, 2, 'elite');
  rooms[d4Rest.id] = d4Rest;
  rooms[d4Merch.id] = d4Merch;
  rooms[d4Elite.id] = d4Elite;

  d3Mini.nextRoomIds = [d4Rest.id, d4Merch.id, d4Elite.id];
  d3Secret.nextRoomIds = [d4Rest.id, d4Elite.id];

  // Depth 5: Main Region Boss
  const boss = makeRoom('r_5_1', 5, 1, 'boss');
  rooms[boss.id] = boss;
  d4Rest.nextRoomIds = [boss.id];
  d4Merch.nextRoomIds = [boss.id];
  d4Elite.nextRoomIds = [boss.id];

  // Depth 6: Final Victory Vault
  const finalRoom = makeRoom('r_6_1', 6, 1, 'final_reward');
  rooms[finalRoom.id] = finalRoom;
  boss.nextRoomIds = [finalRoom.id];

  return {
    regionId,
    difficulty,
    seed,
    startRoomId: start.id,
    bossRoomId: boss.id,
    finalRoomId: finalRoom.id,
    rooms,
  };
}

/**
 * BFS reachability check verifying that startRoomId reaches bossRoomId and finalRoomId
 * with zero orphan nodes or broken edges.
 */
export function validateDungeonMap(map: DungeonMapGraph): { valid: boolean; reachableCount: number } {
  const visited = new Set<string>();
  const queue: string[] = [map.startRoomId];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    const node = map.rooms[id];
    if (!node) return { valid: false, reachableCount: visited.size };
    visited.add(id);
    for (const nextId of node.nextRoomIds) {
      if (!map.rooms[nextId]) return { valid: false, reachableCount: visited.size };
      if (!visited.has(nextId)) queue.push(nextId);
    }
  }
  const allReachable = Object.keys(map.rooms).every((id) => visited.has(id));
  const reachesBoss = visited.has(map.bossRoomId) && visited.has(map.finalRoomId);
  return { valid: allReachable && reachesBoss, reachableCount: visited.size };
}
