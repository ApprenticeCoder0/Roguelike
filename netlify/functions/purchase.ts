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
    // reads official price & max_stack from market_catalog, checks ownership/stack cap & balance,
    // debits wallet, records purchase, grants cosmetic OR increments consumable stack, appends ledger + audit.
    const rows = (await sql`
      WITH item AS (
        SELECT item_id, category, price_shards, name_pt, GREATEST(1, COALESCE(max_stack, 1)) AS max_stack
        FROM market_catalog
        WHERE item_id = ${itemId} AND is_active = TRUE
      ),
      already_owned AS (
        SELECT ci.item_id
        FROM cosmetic_inventory ci
        INNER JOIN item i ON i.item_id = ci.item_id
        WHERE ci.uid = ${uid} AND i.category <> 'consumable'
      ),
      existing_consumable AS (
        SELECT quantity
        FROM consumable_inventory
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
          AND (
            (i.category <> 'consumable' AND NOT EXISTS (SELECT 1 FROM already_owned))
            OR (i.category = 'consumable' AND COALESCE((SELECT quantity FROM existing_consumable), 0) < i.max_stack)
          )
        RETURNING w.uid, w.shard_balance, i.item_id, i.category, i.price_shards, i.name_pt, i.max_stack
      ),
      ins_purchase AS (
        INSERT INTO purchases (uid, item_id, price_paid, idempotency_key)
        SELECT uid, item_id, price_shards, ${idempotencyKey} FROM debited
        RETURNING id
      ),
      ins_cosmetic_inv AS (
        INSERT INTO cosmetic_inventory (uid, item_id, category, equipped)
        SELECT uid, item_id, category, FALSE
        FROM debited
        WHERE category <> 'consumable'
        RETURNING item_id
      ),
      upsert_consumable_inv AS (
        INSERT INTO consumable_inventory (uid, item_id, quantity, updated_at)
        SELECT uid, item_id, 1, NOW()
        FROM debited
        WHERE category = 'consumable'
        ON CONFLICT (uid, item_id) DO UPDATE SET
          quantity = consumable_inventory.quantity + 1,
          updated_at = NOW()
        RETURNING quantity
      ),
      ins_ledger AS (
        INSERT INTO wallet_ledger (uid, entry_type, amount, balance_after, reference_id, metadata)
        SELECT uid, 'market_purchase', -price_shards, shard_balance, ${idempotencyKey},
               jsonb_build_object('itemId', item_id, 'namePt', name_pt, 'category', category)
        FROM debited
        RETURNING id
      ),
      ins_audit AS (
        INSERT INTO audit_logs (uid, action, entity_type, entity_id, details)
        SELECT uid, 'market_purchase', 'market_catalog', item_id,
               ${JSON.stringify({ idempotencyKey })}::jsonb || jsonb_build_object(
                 'pricePaid', price_shards,
                 'category', category,
                 'balanceAfter', shard_balance
               )
        FROM debited
        RETURNING id
      )
      SELECT
        (SELECT price_shards FROM item) AS item_price,
        (SELECT category FROM item) AS item_category,
        (SELECT max_stack FROM item) AS item_max_stack,
        EXISTS (SELECT 1 FROM already_owned) AS was_already_owned,
        COALESCE((SELECT quantity FROM existing_consumable), 0) AS prev_quantity,
        (SELECT quantity FROM upsert_consumable_inv) AS new_quantity,
        (SELECT shard_balance FROM debited) AS new_balance,
        (SELECT item_id FROM debited) AS purchased_item_id,
        (SELECT name_pt FROM debited) AS purchased_name_pt,
        (SELECT category FROM debited) AS purchased_category,
        (SELECT shard_balance FROM wallets WHERE uid = ${uid}) AS current_balance
    `) as Array<{
      item_price: number | null;
      item_category: string | null;
      item_max_stack: number | null;
      was_already_owned: boolean;
      prev_quantity: number;
      new_quantity: number | null;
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

    const isConsumable = r.item_category === 'consumable';

    if (!isConsumable && r.was_already_owned) {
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

    if (isConsumable && Number(r.prev_quantity) >= Number(r.item_max_stack ?? 99)) {
      const body = {
        ok: false,
        error: `Limite máximo de estoque atingido (${r.item_max_stack}x).`,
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
      isConsumable,
      quantity: isConsumable ? Number(r.new_quantity ?? r.prev_quantity + 1) : 1,
      pricePaid: Number(r.item_price),
      balance: Number(r.new_balance ?? 0),
    };

    await sql`
      INSERT INTO idempotency_keys (uid, scope, idempotency_key, response_status, response_body)
      VALUES (${uid}, 'purchase', ${idempotencyKey}, 200, ${JSON.stringify(successBody)}::jsonb)
      ON CONFLICT (uid, scope, idempotency_key) DO NOTHING
    `;

    return jsonResponse(req, 200, successBody);
  } catch (err) {
    const pgErr = err as { code?: string; message?: string };
    console.error('[purchase] error', {
      code: pgErr?.code || null,
      message: pgErr?.message || String(err),
    });
    return jsonResponse(req, 500, {
      ok: false,
      error: 'Erro interno ao processar a compra.',
    });
  }
}
