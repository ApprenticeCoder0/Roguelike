import { getFirebaseProjectId, getSql } from './_lib/db.ts';
import { sanitizeIdempotencyKey, sanitizeIdentifier } from './_lib/economyRules.ts';
import { extractBearerTokenFromHeader, verifyFirebaseIdToken } from './_lib/firebaseJwt.ts';
import { jsonResponse, preflightResponse, readJsonBodySafe } from './_lib/http.ts';

interface PurchaseBody {
  itemId?: unknown;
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

  const parsedBody = await readJsonBodySafe<PurchaseBody>(req);
  if (!parsedBody.ok) {
    return jsonResponse(req, parsedBody.status, { ok: false, error: parsedBody.error });
  }

  const itemId = sanitizeIdentifier(parsedBody.data.itemId, '', 64);
  if (!itemId) {
    return jsonResponse(req, 400, { ok: false, error: 'itemId inválido ou ausente.' });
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
      WHERE uid = ${uid} AND scope = 'purchase' AND idempotency_key = ${idempotencyKey}
      LIMIT 1
    `) as Array<{ response_status: number; response_body: Record<string, unknown> }>;

    if (priorRows.length > 0) {
      return jsonResponse(req, priorRows[0].response_status, {
        ...priorRows[0].response_body,
        idempotentReplay: true,
      });
    }

    // Ensure wallet row exists
    await sql`
      INSERT INTO wallets (uid)
      VALUES (${uid})
      ON CONFLICT (uid) DO NOTHING
    `;

    // Single-statement atomic PostgreSQL CTE:
    // reads official price from market_catalog, checks ownership & balance,
    // debits wallet, records purchase, grants cosmetic, appends ledger + audit.
    const rows = (await sql`
      WITH item AS (
        SELECT item_id, category, price_shards, name_pt
        FROM market_catalog
        WHERE item_id = ${itemId} AND is_active = TRUE
      ),
      already_owned AS (
        SELECT item_id
        FROM cosmetic_inventory
        WHERE uid = ${uid} AND item_id = ${itemId}
      ),
      debited AS (
        UPDATE wallets w
        SET shard_balance = w.shard_balance - i.price_shards,
            lifetime_spent = w.lifetime_spent + i.price_shards,
            updated_at = NOW()
        FROM item i
        WHERE w.uid = ${uid}
          AND w.shard_balance >= i.price_shards
          AND NOT EXISTS (SELECT 1 FROM already_owned)
        RETURNING w.uid, w.shard_balance, i.item_id, i.category, i.price_shards, i.name_pt
      ),
      ins_purchase AS (
        INSERT INTO purchases (uid, item_id, price_paid, idempotency_key)
        SELECT uid, item_id, price_shards, ${idempotencyKey} FROM debited
        RETURNING id
      ),
      ins_inv AS (
        INSERT INTO cosmetic_inventory (uid, item_id, category, equipped)
        SELECT uid, item_id, category, FALSE FROM debited
        RETURNING item_id
      ),
      ins_ledger AS (
        INSERT INTO wallet_ledger (uid, entry_type, amount, balance_after, reference_id, metadata)
        SELECT uid, 'market_purchase', -price_shards, shard_balance, ${idempotencyKey},
               jsonb_build_object('itemId', item_id, 'namePt', name_pt)
        FROM debited
        RETURNING id
      ),
      ins_audit AS (
        INSERT INTO audit_logs (uid, action, entity_type, entity_id, details)
        SELECT uid, 'market_purchase', 'market_catalog', item_id,
               jsonb_build_object(
                 'pricePaid', price_shards,
                 'balanceAfter', shard_balance,
                 'idempotencyKey', ${idempotencyKey}
               )
        FROM debited
        RETURNING id
      )
      SELECT
        (SELECT price_shards FROM item) AS item_price,
        EXISTS (SELECT 1 FROM already_owned) AS was_already_owned,
        (SELECT shard_balance FROM debited) AS new_balance,
        (SELECT item_id FROM debited) AS purchased_item_id,
        (SELECT name_pt FROM debited) AS purchased_name_pt,
        (SELECT category FROM debited) AS purchased_category,
        (SELECT shard_balance FROM wallets WHERE uid = ${uid}) AS current_balance
    `) as Array<{
      item_price: number | null;
      was_already_owned: boolean;
      new_balance: string | number | null;
      purchased_item_id: string | null;
      purchased_name_pt: string | null;
      purchased_category: string | null;
      current_balance: string | number | null;
    }>;

    const r = rows[0];
    if (!r || r.item_price === null) {
      return jsonResponse(req, 404, {
        ok: false,
        error: 'Item não encontrado ou indisponível no catálogo oficial.',
      });
    }

    if (r.was_already_owned) {
      const body = {
        ok: false,
        error: 'Você já possui este item cosmético.',
        balance: Number(r.current_balance ?? 0),
      };
      await sql`
        INSERT INTO idempotency_keys (uid, scope, idempotency_key, response_status, response_body)
        VALUES (${uid}, 'purchase', ${idempotencyKey}, 409, ${JSON.stringify(body)}::jsonb)
        ON CONFLICT (uid, scope, idempotency_key) DO NOTHING
      `;
      return jsonResponse(req, 409, body);
    }

    if (!r.purchased_item_id) {
      return jsonResponse(req, 402, {
        ok: false,
        error: 'Saldo insuficiente de fragmentos.',
        requiredShards: Number(r.item_price),
        balance: Number(r.current_balance ?? 0),
      });
    }

    const successBody = {
      ok: true,
      itemId: r.purchased_item_id,
      namePt: r.purchased_name_pt,
      category: r.purchased_category,
      pricePaid: Number(r.item_price),
      balance: Number(r.new_balance ?? 0),
    };

    await sql`
      INSERT INTO idempotency_keys (uid, scope, idempotency_key, response_status, response_body)
      VALUES (${uid}, 'purchase', ${idempotencyKey}, 200, ${JSON.stringify(successBody)}::jsonb)
      ON CONFLICT (uid, scope, idempotency_key) DO NOTHING
    `;

    return jsonResponse(req, 200, successBody);
  } catch {
    return jsonResponse(req, 500, {
      ok: false,
      error: 'Erro interno ao processar a compra.',
    });
  }
}
