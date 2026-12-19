import { getFirebaseProjectId, getSql } from './_lib/db.ts';
import { sanitizeIdempotencyKey, sanitizeIdentifier } from './_lib/economyRules.ts';
import { extractBearerTokenFromHeader, verifyFirebaseIdToken } from './_lib/firebaseJwt.ts';
import { jsonResponse, preflightResponse, readJsonBodySafe } from './_lib/http.ts';

interface ConsumeBody {
  itemId?: unknown;
  matchId?: unknown;
  idempotencyKey?: unknown;
}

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

  const parsedBody = await readJsonBodySafe<ConsumeBody>(req);
  if (!parsedBody.ok) {
    return jsonResponse(req, parsedBody.status, { ok: false, error: parsedBody.error });
  }

  const itemId = sanitizeIdentifier(parsedBody.data.itemId, '', 64);
  if (!itemId) {
    return jsonResponse(req, 400, { ok: false, error: 'itemId inválido ou ausente.' });
  }

  const matchId = parsedBody.data.matchId
    ? sanitizeIdempotencyKey(parsedBody.data.matchId)
    : null;
  if (parsedBody.data.matchId && !matchId) {
    return jsonResponse(req, 400, { ok: false, error: 'matchId inválido.' });
  }

  const idempotencyKey = sanitizeIdempotencyKey(
    req.headers.get('idempotency-key') || parsedBody.data.idempotencyKey
  );
  if (!idempotencyKey) {
    return jsonResponse(req, 400, {
      ok: false,
      error: 'Header Idempotency-Key obrigatório (8–128 caracteres alfanuméricos).',
    });
  }

  const { uid } = auth.identity;

  try {
    const sql = getSql();

    // Check previous idempotent response first
    const priorRows = (await sql`
      SELECT response_status, response_body
      FROM idempotency_keys
      WHERE uid = ${uid} AND scope = 'consume' AND idempotency_key = ${idempotencyKey}
      LIMIT 1
    `) as Array<{ response_status: number; response_body: Record<string, unknown> }>;

    if (priorRows.length > 0) {
      return jsonResponse(req, priorRows[0].response_status, {
        ...priorRows[0].response_body,
        idempotentReplay: true,
      });
    }

    // Atomic decrement + audit log for verified match-bound boost tracking
    const rows = (await sql`
      WITH item AS (
        SELECT item_id, name_pt, category
        FROM market_catalog
        WHERE item_id = ${itemId} AND category = 'consumable' AND is_active = TRUE
      ),
      decremented AS (
        UPDATE consumable_inventory ci
        SET quantity = ci.quantity - 1,
            updated_at = NOW()
        FROM item i
        WHERE ci.uid = ${uid}
          AND ci.item_id = i.item_id
          AND ci.quantity >= 1
        RETURNING ci.item_id, ci.quantity, i.name_pt
      ),
      ins_audit AS (
        INSERT INTO audit_logs (uid, action, entity_type, entity_id, details)
        SELECT ${uid}, 'consumable_use', 'market_catalog', d.item_id,
               ${JSON.stringify({ matchId, idempotencyKey })}::jsonb || jsonb_build_object(
                 'remainingQuantity', d.quantity
               )
        FROM decremented d
        RETURNING id
      )
      SELECT
        (SELECT item_id FROM item) AS valid_item_id,
        (SELECT name_pt FROM item) AS valid_name_pt,
        (SELECT quantity FROM decremented) AS remaining_quantity
    `) as Array<{
      valid_item_id: string | null;
      valid_name_pt: string | null;
      remaining_quantity: number | null;
    }>;

    const r = rows[0];
    if (!r || !r.valid_item_id) {
      return jsonResponse(req, 404, {
        ok: false,
        error: 'Consumível não encontrado no catálogo oficial.',
      });
    }

    if (r.remaining_quantity === null) {
      const emptyBody = {
        ok: false,
        error: 'Você não possui cargas disponíveis deste consumível.',
        itemId: r.valid_item_id,
        remainingQuantity: 0,
      };
      await sql`
        INSERT INTO idempotency_keys (uid, scope, idempotency_key, response_status, response_body)
        VALUES (${uid}, 'consume', ${idempotencyKey}, 409, ${JSON.stringify(emptyBody)}::jsonb)
        ON CONFLICT (uid, scope, idempotency_key) DO NOTHING
      `;
      return jsonResponse(req, 409, emptyBody);
    }

    const successBody = {
      ok: true,
      itemId: r.valid_item_id,
      namePt: r.valid_name_pt,
      remainingQuantity: Number(r.remaining_quantity),
      matchId,
    };

    await sql`
      INSERT INTO idempotency_keys (uid, scope, idempotency_key, response_status, response_body)
      VALUES (${uid}, 'consume', ${idempotencyKey}, 200, ${JSON.stringify(successBody)}::jsonb)
      ON CONFLICT (uid, scope, idempotency_key) DO NOTHING
    `;

    return jsonResponse(req, 200, successBody);
  } catch (err) {
    const pgErr = err as { code?: string; message?: string };
    console.error('[consume] error', {
      code: pgErr?.code || null,
      message: pgErr?.message || String(err),
    });
    return jsonResponse(req, 500, {
      ok: false,
      error: 'Erro interno ao ativar o item consumível.',
    });
  }
}
