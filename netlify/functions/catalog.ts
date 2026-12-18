import { getFirebaseProjectId, getSql } from './_lib/db.ts';
import { extractBearerTokenFromHeader, verifyFirebaseIdToken } from './_lib/firebaseJwt.ts';
import { jsonResponse, preflightResponse } from './_lib/http.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return preflightResponse(req, { allowPublicWildcard: true });
  }
  if (req.method !== 'GET') {
    return jsonResponse(req, 405, { ok: false, error: 'Método não permitido.' }, { allowPublicWildcard: true });
  }

  let uid: string | null = null;
  const token = extractBearerTokenFromHeader(req.headers.get('authorization'));
  if (token) {
    const auth = await verifyFirebaseIdToken(token, {
      projectId: getFirebaseProjectId(),
      requireRegisteredAccount: false,
    });
    if (auth.ok && !auth.identity.isAnonymous) {
      uid = auth.identity.uid;
    }
  }

  try {
    const sql = getSql();
    const items = (await sql`
      SELECT item_id, category, name_pt, description_pt, rarity, price_shards, accent_color, visual_key, max_stack, sort_order
      FROM market_catalog
      WHERE is_active = TRUE
      ORDER BY sort_order ASC, price_shards ASC
    `) as Array<{
      item_id: string;
      category: string;
      name_pt: string;
      description_pt: string;
      rarity: string;
      price_shards: number;
      accent_color: string;
      visual_key: string;
      max_stack: number | null;
      sort_order: number;
    }>;

    const ownedSet = new Set<string>();
    const equippedSet = new Set<string>();
    const quantityMap = new Map<string, number>();
    if (uid) {
      const [ownedRows, consumableRows] = (await Promise.all([
        sql`
          SELECT item_id, equipped
          FROM cosmetic_inventory
          WHERE uid = ${uid}
        `,
        sql`
          SELECT item_id, quantity
          FROM consumable_inventory
          WHERE uid = ${uid}
        `,
      ])) as [
        Array<{ item_id: string; equipped: boolean }>,
        Array<{ item_id: string; quantity: number }>,
      ];
      for (const row of ownedRows) {
        ownedSet.add(row.item_id);
        if (row.equipped) equippedSet.add(row.item_id);
      }
      for (const row of consumableRows) {
        quantityMap.set(row.item_id, Math.max(0, Number(row.quantity) || 0));
      }
    }

    return jsonResponse(
      req,
      200,
      {
        ok: true,
        items: items.map((item) => {
          const isConsumable = item.category === 'consumable';
          const quantity = isConsumable ? quantityMap.get(item.item_id) ?? 0 : ownedSet.has(item.item_id) ? 1 : 0;
          return {
            itemId: item.item_id,
            category: item.category,
            namePt: item.name_pt,
            descriptionPt: item.description_pt,
            rarity: item.rarity,
            priceShards: Number(item.price_shards),
            accentColor: item.accent_color,
            visualKey: item.visual_key,
            maxStack: Math.max(1, Number(item.max_stack ?? 1)),
            quantity,
            owned: isConsumable ? quantity > 0 : ownedSet.has(item.item_id),
            equipped: isConsumable ? false : equippedSet.has(item.item_id),
          };
        }),
      },
      { allowPublicWildcard: !uid }
    );
  } catch {
    return jsonResponse(
      req,
      500,
      { ok: false, error: 'Erro interno ao consultar o catálogo do Mercado de Fragmentos.' },
      { allowPublicWildcard: !uid }
    );
  }
}
