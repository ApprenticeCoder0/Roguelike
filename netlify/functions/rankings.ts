import { getSql } from './_lib/db.ts';
import {
  getIsoWeekKey,
  getSeasonInfo,
  isValidArenaId,
  sanitizeIdentifier,
} from './_lib/economyRules.ts';
import { jsonResponse, preflightResponse } from './_lib/http.ts';

interface RankingRow {
  display_name: string;
  public_tag: string;
  subject_id: string;
  class_id: string;
  best_wave: number;
  best_kills: number;
  best_duration_seconds: number;
  best_damage_dealt: string | number;
  score: string | number;
  updated_at: string;
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return preflightResponse(req, { allowPublicWildcard: true });
  }
  if (req.method !== 'GET') {
    return jsonResponse(
      req,
      405,
      { ok: false, error: 'Método não permitido.' },
      { allowPublicWildcard: true }
    );
  }

  const url = new URL(req.url);
  const rawArena = url.searchParams.get('arenaId') || 'basalt_ruins';
  const arenaId = isValidArenaId(rawArena) ? rawArena : 'basalt_ruins';
  const scopeRaw = url.searchParams.get('scope') || 'all_time';
  const scope =
    scopeRaw === 'weekly' || scopeRaw === 'season' ? scopeRaw : 'all_time';
  const limitRaw = Number(url.searchParams.get('limit') || '50');
  const limit = Number.isFinite(limitRaw)
    ? Math.max(1, Math.min(100, Math.floor(limitRaw)))
    : 50;

  const season = getSeasonInfo();
  const weekKey = sanitizeIdentifier(
    url.searchParams.get('weekKey'),
    getIsoWeekKey(),
    16
  );
  const seasonId = sanitizeIdentifier(
    url.searchParams.get('seasonId'),
    season.seasonId,
    24
  );

  try {
    const sql = getSql();
    let rows: RankingRow[] = [];

    if (scope === 'weekly') {
      rows = (await sql`
        SELECT display_name, public_tag, subject_id, class_id,
               best_wave, best_kills, best_duration_seconds, best_damage_dealt, score, updated_at
        FROM weekly_rankings
        WHERE week_key = ${weekKey} AND arena_id = ${arenaId}
        ORDER BY best_wave DESC, score DESC, best_kills DESC
        LIMIT ${limit}
      `) as RankingRow[];
    } else if (scope === 'season') {
      rows = (await sql`
        SELECT display_name, public_tag, subject_id, class_id,
               best_wave, best_kills, best_duration_seconds, best_damage_dealt, score, updated_at
        FROM season_rankings
        WHERE season_id = ${seasonId} AND arena_id = ${arenaId}
        ORDER BY best_wave DESC, score DESC, best_kills DESC
        LIMIT ${limit}
      `) as RankingRow[];
    } else {
      rows = (await sql`
        SELECT display_name, public_tag, subject_id, class_id,
               best_wave, best_kills, best_duration_seconds, best_damage_dealt, score, updated_at
        FROM map_rankings
        WHERE arena_id = ${arenaId}
        ORDER BY best_wave DESC, score DESC, best_kills DESC
        LIMIT ${limit}
      `) as RankingRow[];
    }

    return jsonResponse(
      req,
      200,
      {
        ok: true,
        scope,
        arenaId,
        weekKey: scope === 'weekly' ? weekKey : null,
        seasonId: scope === 'season' ? seasonId : null,
        entries: rows.map((row, index) => ({
          rank: index + 1,
          displayName: row.display_name,
          publicTag: row.public_tag,
          subjectId: row.subject_id,
          classId: row.class_id,
          bestWave: Number(row.best_wave),
          bestKills: Number(row.best_kills),
          bestDurationSeconds: Number(row.best_duration_seconds),
          bestDamageDealt: Number(row.best_damage_dealt),
          score: Number(row.score),
          updatedAt: row.updated_at,
        })),
      },
      { allowPublicWildcard: true }
    );
  } catch {
    return jsonResponse(
      req,
      500,
      { ok: false, error: 'Erro interno ao consultar os rankings.' },
      { allowPublicWildcard: true }
    );
  }
}
