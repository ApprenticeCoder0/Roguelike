import { getDatabaseUrl, getFirebaseProjectId, getSql } from './_lib/db.ts';
import { getIsoWeekKey, getSeasonInfo } from './_lib/economyRules.ts';
import { jsonResponse, preflightResponse } from './_lib/http.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return preflightResponse(req, { allowPublicWildcard: true });
  }
  if (req.method !== 'GET') {
    return jsonResponse(req, 405, { ok: false, error: 'Método não permitido.' }, { allowPublicWildcard: true });
  }

  const dbConfigured = Boolean(getDatabaseUrl());
  const firebaseProjectConfigured = Boolean(getFirebaseProjectId());
  const season = getSeasonInfo();
  const weekKey = getIsoWeekKey();

  if (!dbConfigured) {
    return jsonResponse(
      req,
      503,
      {
        ok: false,
        dbConfigured: false,
        firebaseProjectConfigured,
        dbConnected: false,
        seasonId: season.seasonId,
        weekKey,
        error: 'DATABASE_URL não configurada nas variáveis de ambiente do Netlify.',
      },
      { allowPublicWildcard: true }
    );
  }

  try {
    const sql = getSql();
    const rows = (await sql`SELECT 1 AS ok, EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'wallets'
    ) AS schema_ready`) as Array<{ ok: number; schema_ready: boolean }>;

    const schemaReady = rows[0]?.schema_ready === true;
    return jsonResponse(
      req,
      200,
      {
        ok: true,
        dbConfigured: true,
        firebaseProjectConfigured,
        dbConnected: true,
        schemaReady,
        seasonId: season.seasonId,
        weekKey,
      },
      { allowPublicWildcard: true }
    );
  } catch {
    return jsonResponse(
      req,
      503,
      {
        ok: false,
        dbConfigured: true,
        firebaseProjectConfigured,
        dbConnected: false,
        schemaReady: false,
        seasonId: season.seasonId,
        weekKey,
        error: 'Não foi possível conectar ao Neon PostgreSQL.',
      },
      { allowPublicWildcard: true }
    );
  }
}
