import { getFirebaseProjectId, getSql } from './_lib/db.ts';
import {
  MIN_SECONDS_BETWEEN_CLAIMS,
  SHARD_ELIXIR_BONUS_PCT,
  applyShardElixirBonus,
  computeMatchRewardAndValidation,
  derivePublicTag,
  getIsoWeekKey,
  getSeasonInfo,
  type MatchRewardInput,
} from './_lib/economyRules.ts';
import { extractBearerTokenFromHeader, verifyFirebaseIdToken } from './_lib/firebaseJwt.ts';
import { jsonResponse, preflightResponse, readJsonBodySafe } from './_lib/http.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return preflightResponse(req);
  }
  if (req.method !== 'POST') {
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

  const parsedBody = await readJsonBodySafe<MatchRewardInput>(req);
  if (!parsedBody.ok) {
    return jsonResponse(req, parsedBody.status, { ok: false, error: parsedBody.error });
  }

  const validation = computeMatchRewardAndValidation({
    ...parsedBody.data,
    matchId: req.headers.get('idempotency-key') || parsedBody.data.matchId,
    displayName: parsedBody.data.displayName || auth.identity.name || 'Viajante',
  });

  if (!validation.ok) {
    return jsonResponse(req, 400, { ok: false, error: validation.error });
  }

  const d = validation.data;
  const { uid } = auth.identity;
  const publicTag = derivePublicTag(uid);
  const season = getSeasonInfo();
  const weekKey = getIsoWeekKey();

  try {
    const sql = getSql();

    // Check existing match claim first (idempotent replay)
    const existing = (await sql`
      SELECT uid, shards_awarded, arena_id, wave_reached, kills, season_id, week_key
      FROM match_rewards
      WHERE match_id = ${d.matchId}
      LIMIT 1
    `) as Array<{
      uid: string;
      shards_awarded: number;
      arena_id: string;
      wave_reached: number;
      kills: number;
      season_id: string;
      week_key: string;
    }>;

    if (existing.length > 0) {
      if (existing[0].uid !== uid) {
        return jsonResponse(req, 409, {
          ok: false,
          error: 'Identificador de partida já utilizado por outra conta.',
        });
      }
      const wRows = (await sql`
        SELECT shard_balance FROM wallets WHERE uid = ${uid} LIMIT 1
      `) as Array<{ shard_balance: string | number }>;
      return jsonResponse(req, 200, {
        ok: true,
        duplicate: true,
        matchId: d.matchId,
        shardsAwarded: Number(existing[0].shards_awarded),
        balance: Number(wRows[0]?.shard_balance ?? 0),
        seasonId: existing[0].season_id,
        weekKey: existing[0].week_key,
      });
    }

    // Ensure wallet exists
    await sql`
      INSERT INTO wallets (uid)
      VALUES (${uid})
      ON CONFLICT (uid) DO NOTHING
    `;

    // Ensure current season row exists
    await sql`
      INSERT INTO seasons (season_id, season_number, name_pt, starts_at, ends_at, status)
      VALUES (
        ${season.seasonId},
        ${season.seasonNumber},
        ${`Temporada ${season.seasonNumber} — Abismo`},
        ${season.startsAt}::timestamptz,
        ${season.endsAt}::timestamptz,
        'active'
      )
      ON CONFLICT (season_id) DO NOTHING
    `;

    // Server-side verification: grant +35% shard bonus ONLY if this exact matchId
    // has a verified cons_shard_elixir consumption recorded in audit_logs by this uid.
    const boostRows = (await sql`
      SELECT id
      FROM audit_logs
      WHERE uid = ${uid}
        AND action = 'consumable_use'
        AND entity_id = 'cons_shard_elixir'
        AND details->>'matchId' = ${d.matchId}
      LIMIT 1
    `) as Array<{ id: string | number }>;
    const shardBonusPct = boostRows.length > 0 ? SHARD_ELIXIR_BONUS_PCT : 0;
    const finalShardsAwarded = applyShardElixirBonus(d.shardsAwarded, shardBonusPct);

    const ledgerMetadataJson = JSON.stringify({
      arenaId: d.arenaId,
      wave: d.waveReached,
      kills: d.kills,
      shardBonusPct,
    });
    const auditDetailsBaseJson = JSON.stringify({
      arenaId: d.arenaId,
      wave: d.waveReached,
      kills: d.kills,
      durationSeconds: d.durationSeconds,
      shardBonusPct,
      seasonId: season.seasonId,
      weekKey,
    });

    type RewardRow = {
      passed_rate_limit: boolean;
      new_balance: string | number | null;
      awarded: string | number | null;
    };

    const runRewardCte = async (includeShardBonusCol: boolean): Promise<RewardRow[]> => {
      if (includeShardBonusCol) {
        return (await sql`
          WITH gate AS (
            SELECT uid
            FROM wallets
            WHERE uid = ${uid}
              AND (
                last_rewarded_at IS NULL
                OR last_rewarded_at <= NOW() - make_interval(secs => ${MIN_SECONDS_BETWEEN_CLAIMS}::double precision)
              )
          ),
          ins_match AS (
            INSERT INTO match_rewards (
              match_id, uid, arena_id, subject_id, class_id,
              wave_reached, kills, bosses_defeated, duration_seconds, damage_dealt,
              victory, shards_awarded, shard_bonus_pct, season_id, week_key
            )
            SELECT
              ${d.matchId}, ${uid}, ${d.arenaId}, ${d.subjectId}, ${d.classId},
              ${d.waveReached}, ${d.kills}, ${d.bossesDefeated}, ${d.durationSeconds}, ${d.damageDealt},
              ${d.victory}, ${finalShardsAwarded}, ${shardBonusPct}, ${season.seasonId}, ${weekKey}
            FROM gate
            ON CONFLICT (match_id) DO NOTHING
            RETURNING match_id, shards_awarded
          ),
          upd_wallet AS (
            UPDATE wallets w
            SET shard_balance = w.shard_balance + m.shards_awarded,
                lifetime_earned = w.lifetime_earned + m.shards_awarded,
                total_runs_rewarded = w.total_runs_rewarded + 1,
                last_rewarded_at = NOW(),
                updated_at = NOW()
            FROM ins_match m
            WHERE w.uid = ${uid}
            RETURNING w.shard_balance, m.shards_awarded
          ),
          ins_ledger AS (
            INSERT INTO wallet_ledger (uid, entry_type, amount, balance_after, reference_id, metadata)
            SELECT ${uid}, 'match_reward', shards_awarded, shard_balance, ${d.matchId},
                   ${ledgerMetadataJson}::jsonb
            FROM upd_wallet
            RETURNING id
          ),
          ins_audit AS (
            INSERT INTO audit_logs (uid, action, entity_type, entity_id, details)
            SELECT ${uid}, 'match_reward', 'match_rewards', ${d.matchId},
                   ${auditDetailsBaseJson}::jsonb || jsonb_build_object('shardsAwarded', shards_awarded)
            FROM upd_wallet
            RETURNING id
          ),
          upsert_map_rank AS (
            INSERT INTO map_rankings (
              arena_id, uid, display_name, public_tag, subject_id, class_id,
              best_wave, best_kills, best_duration_seconds, best_damage_dealt, score, updated_at
            )
            SELECT
              ${d.arenaId}, ${uid}, ${d.displayName}, ${publicTag}, ${d.subjectId}, ${d.classId},
              ${d.waveReached}, ${d.kills}, ${d.durationSeconds}, ${d.damageDealt}, ${d.score}, NOW()
            FROM ins_match
            ON CONFLICT (arena_id, uid) DO UPDATE SET
              display_name = EXCLUDED.display_name,
              public_tag = EXCLUDED.public_tag,
              subject_id = CASE WHEN EXCLUDED.score >= map_rankings.score THEN EXCLUDED.subject_id ELSE map_rankings.subject_id END,
              class_id = CASE WHEN EXCLUDED.score >= map_rankings.score THEN EXCLUDED.class_id ELSE map_rankings.class_id END,
              best_wave = GREATEST(map_rankings.best_wave, EXCLUDED.best_wave),
              best_kills = GREATEST(map_rankings.best_kills, EXCLUDED.best_kills),
              best_duration_seconds = GREATEST(map_rankings.best_duration_seconds, EXCLUDED.best_duration_seconds),
              best_damage_dealt = GREATEST(map_rankings.best_damage_dealt, EXCLUDED.best_damage_dealt),
              score = GREATEST(map_rankings.score, EXCLUDED.score),
              updated_at = NOW()
            RETURNING uid
          ),
          upsert_week_rank AS (
            INSERT INTO weekly_rankings (
              week_key, arena_id, uid, display_name, public_tag, subject_id, class_id,
              best_wave, best_kills, best_duration_seconds, best_damage_dealt, score, updated_at
            )
            SELECT
              ${weekKey}, ${d.arenaId}, ${uid}, ${d.displayName}, ${publicTag}, ${d.subjectId}, ${d.classId},
              ${d.waveReached}, ${d.kills}, ${d.durationSeconds}, ${d.damageDealt}, ${d.score}, NOW()
            FROM ins_match
            ON CONFLICT (week_key, arena_id, uid) DO UPDATE SET
              display_name = EXCLUDED.display_name,
              public_tag = EXCLUDED.public_tag,
              subject_id = CASE WHEN EXCLUDED.score >= weekly_rankings.score THEN EXCLUDED.subject_id ELSE weekly_rankings.subject_id END,
              class_id = CASE WHEN EXCLUDED.score >= weekly_rankings.score THEN EXCLUDED.class_id ELSE weekly_rankings.class_id END,
              best_wave = GREATEST(weekly_rankings.best_wave, EXCLUDED.best_wave),
              best_kills = GREATEST(weekly_rankings.best_kills, EXCLUDED.best_kills),
              best_duration_seconds = GREATEST(weekly_rankings.best_duration_seconds, EXCLUDED.best_duration_seconds),
              best_damage_dealt = GREATEST(weekly_rankings.best_damage_dealt, EXCLUDED.best_damage_dealt),
              score = GREATEST(weekly_rankings.score, EXCLUDED.score),
              updated_at = NOW()
            RETURNING uid
          ),
          upsert_season_rank AS (
            INSERT INTO season_rankings (
              season_id, arena_id, uid, display_name, public_tag, subject_id, class_id,
              best_wave, best_kills, best_duration_seconds, best_damage_dealt, score, updated_at
            )
            SELECT
              ${season.seasonId}, ${d.arenaId}, ${uid}, ${d.displayName}, ${publicTag}, ${d.subjectId}, ${d.classId},
              ${d.waveReached}, ${d.kills}, ${d.durationSeconds}, ${d.damageDealt}, ${d.score}, NOW()
            FROM ins_match
            ON CONFLICT (season_id, arena_id, uid) DO UPDATE SET
              display_name = EXCLUDED.display_name,
              public_tag = EXCLUDED.public_tag,
              subject_id = CASE WHEN EXCLUDED.score >= season_rankings.score THEN EXCLUDED.subject_id ELSE season_rankings.subject_id END,
              class_id = CASE WHEN EXCLUDED.score >= season_rankings.score THEN EXCLUDED.class_id ELSE season_rankings.class_id END,
              best_wave = GREATEST(season_rankings.best_wave, EXCLUDED.best_wave),
              best_kills = GREATEST(season_rankings.best_kills, EXCLUDED.best_kills),
              best_duration_seconds = GREATEST(season_rankings.best_duration_seconds, EXCLUDED.best_duration_seconds),
              best_damage_dealt = GREATEST(season_rankings.best_damage_dealt, EXCLUDED.best_damage_dealt),
              score = GREATEST(season_rankings.score, EXCLUDED.score),
              updated_at = NOW()
            RETURNING uid
          ),
          upsert_milestone AS (
            INSERT INTO personal_milestones (uid, milestone_key, progress_value, updated_at)
            SELECT ${uid}, ${`best_wave_${d.arenaId}`}, ${d.waveReached}, NOW()
            FROM ins_match
            ON CONFLICT (uid, milestone_key) DO UPDATE SET
              progress_value = GREATEST(personal_milestones.progress_value, EXCLUDED.progress_value),
              updated_at = NOW()
            RETURNING milestone_key
          )
          SELECT
            EXISTS (SELECT 1 FROM gate) AS passed_rate_limit,
            (SELECT shard_balance FROM upd_wallet) AS new_balance,
            (SELECT shards_awarded FROM upd_wallet) AS awarded
        `) as RewardRow[];
      }

      // Legacy fallback for Neon schemas created before neon/update_catalog_v2.sql added shard_bonus_pct
      return (await sql`
        WITH gate AS (
          SELECT uid
          FROM wallets
          WHERE uid = ${uid}
            AND (
              last_rewarded_at IS NULL
              OR last_rewarded_at <= NOW() - make_interval(secs => ${MIN_SECONDS_BETWEEN_CLAIMS}::double precision)
            )
        ),
        ins_match AS (
          INSERT INTO match_rewards (
            match_id, uid, arena_id, subject_id, class_id,
            wave_reached, kills, bosses_defeated, duration_seconds, damage_dealt,
            victory, shards_awarded, season_id, week_key
          )
          SELECT
            ${d.matchId}, ${uid}, ${d.arenaId}, ${d.subjectId}, ${d.classId},
            ${d.waveReached}, ${d.kills}, ${d.bossesDefeated}, ${d.durationSeconds}, ${d.damageDealt},
            ${d.victory}, ${finalShardsAwarded}, ${season.seasonId}, ${weekKey}
          FROM gate
          ON CONFLICT (match_id) DO NOTHING
          RETURNING match_id, shards_awarded
        ),
        upd_wallet AS (
          UPDATE wallets w
          SET shard_balance = w.shard_balance + m.shards_awarded,
              lifetime_earned = w.lifetime_earned + m.shards_awarded,
              total_runs_rewarded = w.total_runs_rewarded + 1,
              last_rewarded_at = NOW(),
              updated_at = NOW()
          FROM ins_match m
          WHERE w.uid = ${uid}
          RETURNING w.shard_balance, m.shards_awarded
        ),
        ins_ledger AS (
          INSERT INTO wallet_ledger (uid, entry_type, amount, balance_after, reference_id, metadata)
          SELECT ${uid}, 'match_reward', shards_awarded, shard_balance, ${d.matchId},
                 ${ledgerMetadataJson}::jsonb
          FROM upd_wallet
          RETURNING id
        ),
        ins_audit AS (
          INSERT INTO audit_logs (uid, action, entity_type, entity_id, details)
          SELECT ${uid}, 'match_reward', 'match_rewards', ${d.matchId},
                 ${auditDetailsBaseJson}::jsonb || jsonb_build_object('shardsAwarded', shards_awarded)
          FROM upd_wallet
          RETURNING id
        ),
        upsert_map_rank AS (
          INSERT INTO map_rankings (
            arena_id, uid, display_name, public_tag, subject_id, class_id,
            best_wave, best_kills, best_duration_seconds, best_damage_dealt, score, updated_at
          )
          SELECT
            ${d.arenaId}, ${uid}, ${d.displayName}, ${publicTag}, ${d.subjectId}, ${d.classId},
            ${d.waveReached}, ${d.kills}, ${d.durationSeconds}, ${d.damageDealt}, ${d.score}, NOW()
          FROM ins_match
          ON CONFLICT (arena_id, uid) DO UPDATE SET
            display_name = EXCLUDED.display_name,
            public_tag = EXCLUDED.public_tag,
            subject_id = CASE WHEN EXCLUDED.score >= map_rankings.score THEN EXCLUDED.subject_id ELSE map_rankings.subject_id END,
            class_id = CASE WHEN EXCLUDED.score >= map_rankings.score THEN EXCLUDED.class_id ELSE map_rankings.class_id END,
            best_wave = GREATEST(map_rankings.best_wave, EXCLUDED.best_wave),
            best_kills = GREATEST(map_rankings.best_kills, EXCLUDED.best_kills),
            best_duration_seconds = GREATEST(map_rankings.best_duration_seconds, EXCLUDED.best_duration_seconds),
            best_damage_dealt = GREATEST(map_rankings.best_damage_dealt, EXCLUDED.best_damage_dealt),
            score = GREATEST(map_rankings.score, EXCLUDED.score),
            updated_at = NOW()
          RETURNING uid
        ),
        upsert_week_rank AS (
          INSERT INTO weekly_rankings (
            week_key, arena_id, uid, display_name, public_tag, subject_id, class_id,
            best_wave, best_kills, best_duration_seconds, best_damage_dealt, score, updated_at
          )
          SELECT
            ${weekKey}, ${d.arenaId}, ${uid}, ${d.displayName}, ${publicTag}, ${d.subjectId}, ${d.classId},
            ${d.waveReached}, ${d.kills}, ${d.durationSeconds}, ${d.damageDealt}, ${d.score}, NOW()
          FROM ins_match
          ON CONFLICT (week_key, arena_id, uid) DO UPDATE SET
            display_name = EXCLUDED.display_name,
            public_tag = EXCLUDED.public_tag,
            subject_id = CASE WHEN EXCLUDED.score >= weekly_rankings.score THEN EXCLUDED.subject_id ELSE weekly_rankings.subject_id END,
            class_id = CASE WHEN EXCLUDED.score >= weekly_rankings.score THEN EXCLUDED.class_id ELSE weekly_rankings.class_id END,
            best_wave = GREATEST(weekly_rankings.best_wave, EXCLUDED.best_wave),
            best_kills = GREATEST(weekly_rankings.best_kills, EXCLUDED.best_kills),
            best_duration_seconds = GREATEST(weekly_rankings.best_duration_seconds, EXCLUDED.best_duration_seconds),
            best_damage_dealt = GREATEST(weekly_rankings.best_damage_dealt, EXCLUDED.best_damage_dealt),
            score = GREATEST(weekly_rankings.score, EXCLUDED.score),
            updated_at = NOW()
          RETURNING uid
        ),
        upsert_season_rank AS (
          INSERT INTO season_rankings (
            season_id, arena_id, uid, display_name, public_tag, subject_id, class_id,
            best_wave, best_kills, best_duration_seconds, best_damage_dealt, score, updated_at
          )
          SELECT
            ${season.seasonId}, ${d.arenaId}, ${uid}, ${d.displayName}, ${publicTag}, ${d.subjectId}, ${d.classId},
            ${d.waveReached}, ${d.kills}, ${d.durationSeconds}, ${d.damageDealt}, ${d.score}, NOW()
          FROM ins_match
          ON CONFLICT (season_id, arena_id, uid) DO UPDATE SET
            display_name = EXCLUDED.display_name,
            public_tag = EXCLUDED.public_tag,
            subject_id = CASE WHEN EXCLUDED.score >= season_rankings.score THEN EXCLUDED.subject_id ELSE season_rankings.subject_id END,
            class_id = CASE WHEN EXCLUDED.score >= season_rankings.score THEN EXCLUDED.class_id ELSE season_rankings.class_id END,
            best_wave = GREATEST(season_rankings.best_wave, EXCLUDED.best_wave),
            best_kills = GREATEST(season_rankings.best_kills, EXCLUDED.best_kills),
            best_duration_seconds = GREATEST(season_rankings.best_duration_seconds, EXCLUDED.best_duration_seconds),
            best_damage_dealt = GREATEST(season_rankings.best_damage_dealt, EXCLUDED.best_damage_dealt),
            score = GREATEST(season_rankings.score, EXCLUDED.score),
            updated_at = NOW()
          RETURNING uid
        ),
        upsert_milestone AS (
          INSERT INTO personal_milestones (uid, milestone_key, progress_value, updated_at)
          SELECT ${uid}, ${`best_wave_${d.arenaId}`}, ${d.waveReached}, NOW()
          FROM ins_match
          ON CONFLICT (uid, milestone_key) DO UPDATE SET
            progress_value = GREATEST(personal_milestones.progress_value, EXCLUDED.progress_value),
            updated_at = NOW()
          RETURNING milestone_key
        )
        SELECT
          EXISTS (SELECT 1 FROM gate) AS passed_rate_limit,
          (SELECT shard_balance FROM upd_wallet) AS new_balance,
          (SELECT shards_awarded FROM upd_wallet) AS awarded
      `) as RewardRow[];
    };

    // Single atomic CTE enforcing rate limit, match uniqueness, wallet credit,
    // ledger append, audit log, rankings, and personal milestones.
    let rows: RewardRow[];
    try {
      rows = await runRewardCte(true);
    } catch (cteErr) {
      const pgErr = cteErr as { code?: string; message?: string };
      if (pgErr?.code === '42703' && (pgErr.message || '').includes('shard_bonus_pct')) {
        console.warn('[match-reward] Falling back without shard_bonus_pct; run neon/update_catalog_v2.sql.');
        rows = await runRewardCte(false);
      } else {
        throw cteErr;
      }
    }

    const r = rows[0];
    if (!r || !r.passed_rate_limit) {
      return jsonResponse(req, 429, {
        ok: false,
        error: `Aguarde pelo menos ${MIN_SECONDS_BETWEEN_CLAIMS}s entre registros de recompensa.`,
      });
    }

    if (r.awarded === null) {
      return jsonResponse(req, 409, {
        ok: false,
        error: 'Esta partida já foi processada.',
      });
    }

    return jsonResponse(req, 200, {
      ok: true,
      duplicate: false,
      matchId: d.matchId,
      arenaId: d.arenaId,
      shardsAwarded: Number(r.awarded),
      shardBonusPct,
      balance: Number(r.new_balance ?? 0),
      score: d.score,
      seasonId: season.seasonId,
      weekKey,
    });
  } catch (err) {
    const pgErr = err as { code?: string; message?: string };
    console.error('[match-reward] error', {
      code: pgErr?.code || null,
      message: pgErr?.message || String(err),
    });
    if (pgErr?.code === '42P01' || pgErr?.code === '42703') {
      return jsonResponse(req, 500, {
        ok: false,
        error:
          'Banco Neon desatualizado: execute neon/schema.sql e neon/update_catalog_v2.sql no SQL Editor.',
      });
    }
    if (pgErr?.message === 'DATABASE_URL_NOT_CONFIGURED') {
      return jsonResponse(req, 503, {
        ok: false,
        error: 'DATABASE_URL não configurada na Netlify.',
      });
    }
    return jsonResponse(req, 500, {
      ok: false,
      error: 'Erro interno ao registrar recompensa e ranking da partida.',
    });
  }
}
