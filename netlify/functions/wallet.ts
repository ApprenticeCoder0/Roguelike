import { getFirebaseProjectId, getSql } from './_lib/db.ts';
import { extractBearerTokenFromHeader, verifyFirebaseIdToken } from './_lib/firebaseJwt.ts';
import { jsonResponse, preflightResponse } from './_lib/http.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return preflightResponse(req);
  }
  if (req.method !== 'GET') {
    return jsonResponse(req, 405, { ok: false, error: 'Método não permitido.' });
  }

  const token = extractBearerTokenFromHeader(req.headers.get('authorization'));
  const auth = await verifyFirebaseIdToken(token, {
    projectId: getFirebaseProjectId(),
    requireRegisteredAccount: true,
  });
  if (!auth.ok) {
    return jsonResponse(req, auth.status, { ok: false, error: auth.error });
  }

  const { uid } = auth.identity;

  try {
    const sql = getSql();
    await sql`
      INSERT INTO wallets (uid)
      VALUES (${uid})
      ON CONFLICT (uid) DO NOTHING
    `;

    const walletRows = (await sql`
      SELECT shard_balance, lifetime_earned, lifetime_spent, total_runs_rewarded, last_rewarded_at, updated_at
      FROM wallets
      WHERE uid = ${uid}
    `) as Array<{
      shard_balance: string | number;
      lifetime_earned: string | number;
      lifetime_spent: string | number;
      total_runs_rewarded: number;
      last_rewarded_at: string | null;
      updated_at: string;
    }>;

    const ledgerRows = (await sql`
      SELECT id, entry_type, amount, balance_after, reference_id, metadata, created_at
      FROM wallet_ledger
      WHERE uid = ${uid}
      ORDER BY created_at DESC
      LIMIT 30
    `) as Array<{
      id: string | number;
      entry_type: string;
      amount: string | number;
      balance_after: string | number;
      reference_id: string;
      metadata: Record<string, unknown>;
      created_at: string;
    }>;

    const w = walletRows[0];
    return jsonResponse(req, 200, {
      ok: true,
      wallet: {
        uid,
        balance: Number(w?.shard_balance ?? 0),
        lifetimeEarned: Number(w?.lifetime_earned ?? 0),
        lifetimeSpent: Number(w?.lifetime_spent ?? 0),
        totalRunsRewarded: Number(w?.total_runs_rewarded ?? 0),
        lastRewardedAt: w?.last_rewarded_at ?? null,
        updatedAt: w?.updated_at ?? new Date().toISOString(),
      },
      ledger: ledgerRows.map((row) => ({
        id: String(row.id),
        entryType: row.entry_type,
        amount: Number(row.amount),
        balanceAfter: Number(row.balance_after),
        referenceId: row.reference_id,
        metadata: row.metadata || {},
        createdAt: row.created_at,
      })),
    });
  } catch {
    return jsonResponse(req, 500, {
      ok: false,
      error: 'Erro interno ao consultar a carteira permanente.',
    });
  }
}
