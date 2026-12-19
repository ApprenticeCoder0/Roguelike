import { getFirebaseProjectId, getSql } from './_lib/db.ts';
import {
  MAP_MILESTONE_DEFS,
  computeSeasonRankReward,
  computeWeeklyRankReward,
  findMapMilestoneById,
  getIsoWeekKey,
  getPreviousIsoWeekKey,
  getPreviousSeasonInfo,
  getSeasonInfo,
  sanitizeIdempotencyKey,
  sanitizeIdentifier,
} from './_lib/economyRules.ts';
import { extractBearerTokenFromHeader, verifyFirebaseIdToken } from './_lib/firebaseJwt.ts';
import { jsonResponse, preflightResponse, readJsonBodySafe } from './_lib/http.ts';

interface ClaimBody {
  kind?: unknown;
  milestoneId?: unknown;
  idempotencyKey?: unknown;
}

async function queryBestWeeklyRank(
  sql: ReturnType<typeof getSql>,
  weekKey: string,
  uid: string
): Promise<number | null> {
  const rows = (await sql`
    WITH ranked AS (
      SELECT
        uid,
        RANK() OVER (PARTITION BY arena_id ORDER BY score DESC, best_wave DESC, best_kills DESC) AS rk
      FROM weekly_rankings
      WHERE week_key = ${weekKey}
    )
    SELECT MIN(rk) AS best_rank
    FROM ranked
    WHERE uid = ${uid}
  `) as Array<{ best_rank: string | number | null }>;
  const raw = rows[0]?.best_rank;
  if (raw === null || raw === undefined) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : null;
}

async function queryBestSeasonRank(
  sql: ReturnType<typeof getSql>,
  seasonId: string,
  uid: string
): Promise<number | null> {
  const rows = (await sql`
    WITH ranked AS (
      SELECT
        uid,
        RANK() OVER (PARTITION BY arena_id ORDER BY score DESC, best_wave DESC, best_kills DESC) AS rk
      FROM season_rankings
      WHERE season_id = ${seasonId}
    )
    SELECT MIN(rk) AS best_rank
    FROM ranked
    WHERE uid = ${uid}
  `) as Array<{ best_rank: string | number | null }>;
  const raw = rows[0]?.best_rank;
  if (raw === null || raw === undefined) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : null;
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return preflightResponse(req);
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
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
  const currentWeekKey = getIsoWeekKey();
  const previousWeekKey = getPreviousIsoWeekKey();
  const currentSeason = getSeasonInfo();
  const previousSeason = getPreviousSeasonInfo();

  try {
    const sql = getSql();

    await sql`
      INSERT INTO wallets (uid)
      VALUES (${uid})
      ON CONFLICT (uid) DO NOTHING
    `;

    if (req.method === 'GET') {
      const [
        currWeekRank,
        prevWeekRank,
        prevWeekClaimRows,
        currSeasonRank,
        prevSeasonRank,
        prevSeasonClaimRows,
        milestoneRows,
      ] = await Promise.all([
        queryBestWeeklyRank(sql, currentWeekKey, uid),
        queryBestWeeklyRank(sql, previousWeekKey, uid),
        sql`
          SELECT rank_tier, shards_awarded, claimed_at
          FROM weekly_reward_claims
          WHERE week_key = ${previousWeekKey} AND uid = ${uid}
          LIMIT 1
        ` as unknown as Promise<Array<{ rank_tier: string; shards_awarded: number; claimed_at: string }>>,
        queryBestSeasonRank(sql, currentSeason.seasonId, uid),
        previousSeason ? queryBestSeasonRank(sql, previousSeason.seasonId, uid) : Promise.resolve(null),
        previousSeason
          ? (sql`
              SELECT rank_tier, shards_awarded, claimed_at
              FROM season_reward_claims
              WHERE season_id = ${previousSeason.seasonId} AND uid = ${uid}
              LIMIT 1
            ` as unknown as Promise<Array<{ rank_tier: string; shards_awarded: number; claimed_at: string }>>)
          : Promise.resolve([]),
        sql`
          SELECT milestone_key, progress_value, claimed
          FROM personal_milestones
          WHERE uid = ${uid}
        ` as unknown as Promise<Array<{ milestone_key: string; progress_value: string | number; claimed: boolean }>>,
      ]);

      const progressMap = new Map<string, number>();
      const claimedSet = new Set<string>();
      for (const row of milestoneRows) {
        progressMap.set(row.milestone_key, Math.max(0, Number(row.progress_value) || 0));
        if (row.claimed) claimedSet.add(row.milestone_key);
      }

      const prevWeekReward = computeWeeklyRankReward(prevWeekRank);
      const prevWeekClaimed = prevWeekClaimRows.length > 0;
      const currWeekReward = computeWeeklyRankReward(currWeekRank);

      const prevSeasonReward = computeSeasonRankReward(prevSeasonRank);
      const prevSeasonClaimed = prevSeasonClaimRows.length > 0;
      const currSeasonReward = computeSeasonRankReward(currSeasonRank);

      const milestones = MAP_MILESTONE_DEFS.map((m) => {
        const progressWave = progressMap.get(m.progressKey) ?? 0;
        const claimed = claimedSet.has(m.claimKey);
        const unlocked = progressWave >= m.targetWave;
        return {
          id: m.id,
          arenaId: m.arenaId,
          arenaNamePt: m.arenaNamePt,
          targetWave: m.targetWave,
          labelPt: m.labelPt,
          shards: m.shards,
          progressWave,
          unlocked,
          claimed,
        };
      });

      const claimableCount =
        (prevWeekReward && !prevWeekClaimed ? 1 : 0) +
        (prevSeasonReward && !prevSeasonClaimed ? 1 : 0) +
        milestones.filter((m) => m.unlocked && !m.claimed).length;

      return jsonResponse(req, 200, {
        ok: true,
        claimableCount,
        weekly: {
          currentWeekKey,
          currentRank: currWeekRank,
          estimatedShards: currWeekReward?.shards ?? 0,
          estimatedTierLabelPt: currWeekReward?.labelPt ?? null,
          previousWeekKey,
          previousRank: prevWeekRank,
          previousShards: prevWeekClaimed
            ? Number(prevWeekClaimRows[0].shards_awarded)
            : prevWeekReward?.shards ?? 0,
          previousTierLabelPt: prevWeekReward?.labelPt ?? null,
          claimed: prevWeekClaimed,
          canClaim: Boolean(prevWeekReward && !prevWeekClaimed),
        },
        season: {
          currentSeasonId: currentSeason.seasonId,
          currentEndsAt: currentSeason.endsAt,
          currentRank: currSeasonRank,
          estimatedShards: currSeasonReward?.shards ?? 0,
          estimatedTierLabelPt: currSeasonReward?.labelPt ?? null,
          previousSeasonId: previousSeason?.seasonId ?? null,
          previousRank: prevSeasonRank,
          previousShards: prevSeasonClaimed
            ? Number(prevSeasonClaimRows[0].shards_awarded)
            : prevSeasonReward?.shards ?? 0,
          previousTierLabelPt: prevSeasonReward?.labelPt ?? null,
          claimed: prevSeasonClaimed,
          canClaim: Boolean(previousSeason && prevSeasonReward && !prevSeasonClaimed),
        },
        milestones,
      });
    }

    // POST — Server-authoritative reward claim
    const parsed = await readJsonBodySafe<ClaimBody>(req);
    if (!parsed.ok) {
      return jsonResponse(req, parsed.status, { ok: false, error: parsed.error });
    }

    const kind = parsed.data.kind;
    if (kind !== 'weekly' && kind !== 'season' && kind !== 'milestone') {
      return jsonResponse(req, 400, { ok: false, error: 'Tipo de recompensa inválido.' });
    }

    const idempotencyKey = sanitizeIdempotencyKey(
      req.headers.get('idempotency-key') || parsed.data.idempotencyKey
    );
    if (idempotencyKey) {
      const prior = (await sql`
        SELECT response_status, response_body
        FROM idempotency_keys
        WHERE uid = ${uid} AND scope = 'reward_claim' AND idempotency_key = ${idempotencyKey}
        LIMIT 1
      `) as Array<{ response_status: number; response_body: Record<string, unknown> }>;
      if (prior.length > 0) {
        return jsonResponse(req, prior[0].response_status, {
          ...prior[0].response_body,
          idempotentReplay: true,
        });
      }
    }

    if (kind === 'weekly') {
      const bestRank = await queryBestWeeklyRank(sql, previousWeekKey, uid);
      const reward = computeWeeklyRankReward(bestRank);
      if (!reward) {
        return jsonResponse(req, 404, {
          ok: false,
          error: `Você não participou do ranking na semana ${previousWeekKey}.`,
        });
      }

      const refId = `weekly_${previousWeekKey}`;
      const rows = (await sql`
        WITH ins_claim AS (
          INSERT INTO weekly_reward_claims (week_key, uid, rank_tier, shards_awarded)
          VALUES (${previousWeekKey}, ${uid}, ${reward.rankTier}, ${reward.shards})
          ON CONFLICT (week_key, uid) DO NOTHING
          RETURNING shards_awarded
        ),
        upd_wallet AS (
          UPDATE wallets w
          SET shard_balance = w.shard_balance + c.shards_awarded,
              lifetime_earned = w.lifetime_earned + c.shards_awarded,
              updated_at = NOW()
          FROM ins_claim c
          WHERE w.uid = ${uid}
          RETURNING w.shard_balance, c.shards_awarded
        ),
        ins_ledger AS (
          INSERT INTO wallet_ledger (uid, entry_type, amount, balance_after, reference_id, metadata)
          SELECT ${uid}, 'weekly_reward', shards_awarded, shard_balance, ${refId},
                 ${JSON.stringify({ weekKey: previousWeekKey, rank: bestRank, tier: reward.rankTier })}::jsonb
          FROM upd_wallet
          RETURNING id
        ),
        ins_audit AS (
          INSERT INTO audit_logs (uid, action, entity_type, entity_id, details)
          SELECT ${uid}, 'weekly_reward_claim', 'weekly_reward_claims', ${refId},
                 ${JSON.stringify({ weekKey: previousWeekKey, rank: bestRank })}::jsonb || jsonb_build_object('shardsAwarded', shards_awarded)
          FROM upd_wallet
          RETURNING id
        )
        SELECT (SELECT shard_balance FROM upd_wallet) AS new_balance,
               (SELECT shards_awarded FROM upd_wallet) AS awarded
      `) as Array<{ new_balance: string | number | null; awarded: string | number | null }>;

      if (!rows[0] || rows[0].awarded === null) {
        return jsonResponse(req, 409, {
          ok: false,
          error: `Recompensa semanal de ${previousWeekKey} já foi resgatada.`,
        });
      }

      const body = {
        ok: true,
        kind: 'weekly',
        labelPt: reward.labelPt,
        shardsAwarded: Number(rows[0].awarded),
        balance: Number(rows[0].new_balance ?? 0),
      };
      if (idempotencyKey) {
        await sql`
          INSERT INTO idempotency_keys (uid, scope, idempotency_key, response_status, response_body)
          VALUES (${uid}, 'reward_claim', ${idempotencyKey}, 200, ${JSON.stringify(body)}::jsonb)
          ON CONFLICT (uid, scope, idempotency_key) DO NOTHING
        `;
      }
      return jsonResponse(req, 200, body);
    }

    if (kind === 'season') {
      if (!previousSeason) {
        return jsonResponse(req, 400, {
          ok: false,
          error: 'Ainda não há temporada anterior encerrada para resgate.',
        });
      }
      const bestRank = await queryBestSeasonRank(sql, previousSeason.seasonId, uid);
      const reward = computeSeasonRankReward(bestRank);
      if (!reward) {
        return jsonResponse(req, 404, {
          ok: false,
          error: `Você não participou do ranking na temporada ${previousSeason.seasonId}.`,
        });
      }

      const refId = `season_${previousSeason.seasonId}`;
      const rows = (await sql`
        WITH ins_claim AS (
          INSERT INTO season_reward_claims (season_id, uid, rank_tier, shards_awarded)
          VALUES (${previousSeason.seasonId}, ${uid}, ${reward.rankTier}, ${reward.shards})
          ON CONFLICT (season_id, uid) DO NOTHING
          RETURNING shards_awarded
        ),
        upd_wallet AS (
          UPDATE wallets w
          SET shard_balance = w.shard_balance + c.shards_awarded,
              lifetime_earned = w.lifetime_earned + c.shards_awarded,
              updated_at = NOW()
          FROM ins_claim c
          WHERE w.uid = ${uid}
          RETURNING w.shard_balance, c.shards_awarded
        ),
        ins_ledger AS (
          INSERT INTO wallet_ledger (uid, entry_type, amount, balance_after, reference_id, metadata)
          SELECT ${uid}, 'season_reward', shards_awarded, shard_balance, ${refId},
                 ${JSON.stringify({ seasonId: previousSeason.seasonId, rank: bestRank, tier: reward.rankTier })}::jsonb
          FROM upd_wallet
          RETURNING id
        ),
        ins_audit AS (
          INSERT INTO audit_logs (uid, action, entity_type, entity_id, details)
          SELECT ${uid}, 'season_reward_claim', 'season_reward_claims', ${refId},
                 ${JSON.stringify({ seasonId: previousSeason.seasonId, rank: bestRank })}::jsonb || jsonb_build_object('shardsAwarded', shards_awarded)
          FROM upd_wallet
          RETURNING id
        )
        SELECT (SELECT shard_balance FROM upd_wallet) AS new_balance,
               (SELECT shards_awarded FROM upd_wallet) AS awarded
      `) as Array<{ new_balance: string | number | null; awarded: string | number | null }>;

      if (!rows[0] || rows[0].awarded === null) {
        return jsonResponse(req, 409, {
          ok: false,
          error: `Recompensa da temporada ${previousSeason.seasonId} já foi resgatada.`,
        });
      }

      const body = {
        ok: true,
        kind: 'season',
        labelPt: reward.labelPt,
        shardsAwarded: Number(rows[0].awarded),
        balance: Number(rows[0].new_balance ?? 0),
      };
      if (idempotencyKey) {
        await sql`
          INSERT INTO idempotency_keys (uid, scope, idempotency_key, response_status, response_body)
          VALUES (${uid}, 'reward_claim', ${idempotencyKey}, 200, ${JSON.stringify(body)}::jsonb)
          ON CONFLICT (uid, scope, idempotency_key) DO NOTHING
        `;
      }
      return jsonResponse(req, 200, body);
    }

    // kind === 'milestone'
    const rawId = sanitizeIdentifier(parsed.data.milestoneId, '', 64);
    const milestone = findMapMilestoneById(rawId);
    if (!milestone) {
      return jsonResponse(req, 400, { ok: false, error: 'Marco de mapa inválido.' });
    }

    const refId = `milestone_${milestone.id}`;
    const rows = (await sql`
      WITH eligibility AS (
        SELECT progress_value
        FROM personal_milestones
        WHERE uid = ${uid}
          AND milestone_key = ${milestone.progressKey}
          AND progress_value >= ${milestone.targetWave}
        LIMIT 1
      ),
      ins_claim AS (
        INSERT INTO personal_milestones (uid, milestone_key, progress_value, claimed, claimed_at, updated_at)
        SELECT ${uid}, ${milestone.claimKey}, ${milestone.targetWave}, TRUE, NOW(), NOW()
        FROM eligibility
        ON CONFLICT (uid, milestone_key) DO NOTHING
        RETURNING milestone_key
      ),
      upd_wallet AS (
        UPDATE wallets w
        SET shard_balance = w.shard_balance + ${milestone.shards},
            lifetime_earned = w.lifetime_earned + ${milestone.shards},
            updated_at = NOW()
        FROM ins_claim c
        WHERE w.uid = ${uid}
        RETURNING w.shard_balance
      ),
      ins_ledger AS (
        INSERT INTO wallet_ledger (uid, entry_type, amount, balance_after, reference_id, metadata)
        SELECT ${uid}, 'milestone_reward', ${milestone.shards}, shard_balance, ${refId},
               ${JSON.stringify({ milestoneId: milestone.id, arenaId: milestone.arenaId, targetWave: milestone.targetWave })}::jsonb
        FROM upd_wallet
        RETURNING id
      ),
      ins_audit AS (
        INSERT INTO audit_logs (uid, action, entity_type, entity_id, details)
        SELECT ${uid}, 'milestone_reward_claim', 'personal_milestones', ${milestone.id},
               ${JSON.stringify({ arenaId: milestone.arenaId, targetWave: milestone.targetWave, shardsAwarded: milestone.shards })}::jsonb
        FROM upd_wallet
        RETURNING id
      )
      SELECT
        EXISTS (SELECT 1 FROM eligibility) AS is_eligible,
        (SELECT shard_balance FROM upd_wallet) AS new_balance
    `) as Array<{ is_eligible: boolean; new_balance: string | number | null }>;

    const r = rows[0];
    if (!r || !r.is_eligible) {
      return jsonResponse(req, 400, {
        ok: false,
        error: `Alcance a onda ${milestone.targetWave} em ${milestone.arenaNamePt} para desbloquear este marco.`,
      });
    }
    if (r.new_balance === null) {
      return jsonResponse(req, 409, {
        ok: false,
        error: 'Este marco de mapa já foi resgatado.',
      });
    }

    const body = {
      ok: true,
      kind: 'milestone',
      milestoneId: milestone.id,
      labelPt: milestone.labelPt,
      shardsAwarded: milestone.shards,
      balance: Number(r.new_balance),
    };
    if (idempotencyKey) {
      await sql`
        INSERT INTO idempotency_keys (uid, scope, idempotency_key, response_status, response_body)
        VALUES (${uid}, 'reward_claim', ${idempotencyKey}, 200, ${JSON.stringify(body)}::jsonb)
        ON CONFLICT (uid, scope, idempotency_key) DO NOTHING
      `;
    }
    return jsonResponse(req, 200, body);
  } catch (err) {
    const pgErr = err as { code?: string; message?: string };
    console.error('[rewards] error', {
      code: pgErr?.code || null,
      message: pgErr?.message || String(err),
    });
    return jsonResponse(req, 500, {
      ok: false,
      error: 'Erro interno ao processar recompensas.',
    });
  }
}
