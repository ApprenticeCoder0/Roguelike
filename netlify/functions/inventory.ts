import { getFirebaseProjectId, getSql } from './_lib/db.ts';
import { sanitizeIdentifier } from './_lib/economyRules.ts';
import { extractBearerTokenFromHeader, verifyFirebaseIdToken } from './_lib/firebaseJwt.ts';
import { jsonResponse, preflightResponse, readJsonBodySafe } from './_lib/http.ts';

interface EquipBody {
  itemId?: unknown;
  equipped?: unknown;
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

  try {
    const sql = getSql();

    if (req.method === 'POST') {
      const parsed = await readJsonBodySafe<EquipBody>(req);
      if (!parsed.ok) {
        return jsonResponse(req, parsed.status, { ok: false, error: parsed.error });
      }
      const itemId = sanitizeIdentifier(parsed.data.itemId, '', 64);
      const equip = parsed.data.equipped !== false;
      if (!itemId) {
        return jsonResponse(req, 400, { ok: false, error: 'itemId inválido.' });
      }

      const owned = (await sql`
        SELECT category FROM cosmetic_inventory
        WHERE uid = ${uid} AND item_id = ${itemId}
        LIMIT 1
      `) as Array<{ category: string }>;

      if (owned.length === 0) {
        return jsonResponse(req, 404, { ok: false, error: 'Item não encontrado no seu inventário.' });
      }

      const { category } = owned[0];
      if (equip) {
        await sql`
          UPDATE cosmetic_inventory
          SET equipped = (item_id = ${itemId})
          WHERE uid = ${uid} AND category = ${category}
        `;
      } else {
        await sql`
          UPDATE cosmetic_inventory
          SET equipped = FALSE
          WHERE uid = ${uid} AND item_id = ${itemId}
        `;
      }
    }

    const [rows, consumableRows] = (await Promise.all([
      sql`
        SELECT inv.item_id, inv.category, inv.equipped, inv.acquired_at,
               cat.name_pt, cat.rarity, cat.accent_color, cat.visual_key
        FROM cosmetic_inventory inv
        INNER JOIN market_catalog cat ON cat.item_id = inv.item_id
        WHERE inv.uid = ${uid}
        ORDER BY inv.acquired_at DESC
      `,
      sql`
        SELECT ci.item_id, ci.quantity, ci.updated_at,
               cat.name_pt, cat.description_pt, cat.rarity, cat.accent_color, cat.visual_key, cat.max_stack
        FROM consumable_inventory ci
        INNER JOIN market_catalog cat ON cat.item_id = ci.item_id
        WHERE ci.uid = ${uid} AND ci.quantity > 0
        ORDER BY cat.sort_order ASC
      `,
    ])) as [
      Array<{
        item_id: string;
        category: string;
        equipped: boolean;
        acquired_at: string;
        name_pt: string;
        rarity: string;
        accent_color: string;
        visual_key: string;
      }>,
      Array<{
        item_id: string;
        quantity: number;
        updated_at: string;
        name_pt: string;
        description_pt: string;
        rarity: string;
        accent_color: string;
        visual_key: string;
        max_stack: number | null;
      }>,
    ];

    return jsonResponse(req, 200, {
      ok: true,
      items: rows.map((row) => ({
        itemId: row.item_id,
        category: row.category,
        equipped: row.equipped,
        acquiredAt: row.acquired_at,
        namePt: row.name_pt,
        rarity: row.rarity,
        accentColor: row.accent_color,
        visualKey: row.visual_key,
      })),
      consumables: consumableRows.map((row) => ({
        itemId: row.item_id,
        quantity: Math.max(0, Number(row.quantity) || 0),
        updatedAt: row.updated_at,
        namePt: row.name_pt,
        descriptionPt: row.description_pt,
        rarity: row.rarity,
        accentColor: row.accent_color,
        visualKey: row.visual_key,
        maxStack: Math.max(1, Number(row.max_stack ?? 99)),
      })),
    });
  } catch {
    return jsonResponse(req, 500, {
      ok: false,
      error: 'Erro interno ao consultar o inventário cosmético.',
    });
  }
}
