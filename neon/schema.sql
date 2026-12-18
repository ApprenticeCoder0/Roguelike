-- =============================================================================
-- Magic Survival: Abyss of Magics — Neon PostgreSQL Schema
-- Authority for: Permanent Wallet, Shard Ledger, Market Catalog, Purchases,
-- Cosmetic Inventory, Map/Weekly/Season Rankings, Milestones, Idempotency & Audit
--
-- How to run:
--   1. Open Neon Console -> SQL Editor
--   2. Paste this entire file and click "Run"
--   3. Safe to re-run (all CREATE/INSERT statements are idempotent)
-- =============================================================================

-- 1. Permanent player wallets (keyed by Firebase Auth UID)
CREATE TABLE IF NOT EXISTS wallets (
  uid                    TEXT PRIMARY KEY,
  shard_balance          BIGINT NOT NULL DEFAULT 0 CHECK (shard_balance >= 0),
  lifetime_earned        BIGINT NOT NULL DEFAULT 0 CHECK (lifetime_earned >= 0),
  lifetime_spent         BIGINT NOT NULL DEFAULT 0 CHECK (lifetime_spent >= 0),
  total_runs_rewarded    INTEGER NOT NULL DEFAULT 0 CHECK (total_runs_rewarded >= 0),
  last_rewarded_at       TIMESTAMPTZ,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Immutable append-only ledger of every shard credit/debit
CREATE TABLE IF NOT EXISTS wallet_ledger (
  id                     BIGSERIAL PRIMARY KEY,
  uid                    TEXT NOT NULL REFERENCES wallets(uid) ON DELETE RESTRICT,
  entry_type             TEXT NOT NULL CHECK (entry_type IN (
                           'match_reward',
                           'market_purchase',
                           'weekly_reward',
                           'season_reward',
                           'milestone_reward',
                           'admin_adjustment'
                         )),
  amount                 BIGINT NOT NULL CHECK (amount <> 0),
  balance_after          BIGINT NOT NULL CHECK (balance_after >= 0),
  reference_id           TEXT NOT NULL,
  metadata               JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_wallet_ledger_uid_created
  ON wallet_ledger (uid, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_wallet_ledger_unique_ref
  ON wallet_ledger (uid, entry_type, reference_id);

-- 3. Official server-authoritative Fragment Market catalog
CREATE TABLE IF NOT EXISTS market_catalog (
  item_id                TEXT PRIMARY KEY,
  category               TEXT NOT NULL CHECK (category IN ('aura', 'trail', 'frame', 'title', 'staff_tint', 'portal')),
  name_pt                TEXT NOT NULL,
  description_pt         TEXT NOT NULL,
  rarity                 TEXT NOT NULL CHECK (rarity IN ('common', 'rare', 'epic', 'legendary', 'mythic')),
  price_shards           INTEGER NOT NULL CHECK (price_shards > 0),
  accent_color           TEXT NOT NULL DEFAULT '#c89d54',
  visual_key             TEXT NOT NULL,
  is_active              BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order             INTEGER NOT NULL DEFAULT 0,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Completed purchases (immutable record of price paid at purchase time)
CREATE TABLE IF NOT EXISTS purchases (
  id                     BIGSERIAL PRIMARY KEY,
  uid                    TEXT NOT NULL REFERENCES wallets(uid) ON DELETE RESTRICT,
  item_id                TEXT NOT NULL REFERENCES market_catalog(item_id) ON DELETE RESTRICT,
  price_paid             INTEGER NOT NULL CHECK (price_paid > 0),
  idempotency_key        TEXT NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (uid, item_id),
  UNIQUE (uid, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_purchases_uid_created
  ON purchases (uid, created_at DESC);

-- 5. Player cosmetic inventory (server-owned entitlement)
CREATE TABLE IF NOT EXISTS cosmetic_inventory (
  uid                    TEXT NOT NULL REFERENCES wallets(uid) ON DELETE RESTRICT,
  item_id                TEXT NOT NULL REFERENCES market_catalog(item_id) ON DELETE RESTRICT,
  category               TEXT NOT NULL,
  equipped               BOOLEAN NOT NULL DEFAULT FALSE,
  acquired_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (uid, item_id)
);
CREATE INDEX IF NOT EXISTS idx_cosmetic_inventory_uid
  ON cosmetic_inventory (uid);

-- 6. Match rewards (1 reward claim per match_id, server-validated)
CREATE TABLE IF NOT EXISTS match_rewards (
  match_id               TEXT PRIMARY KEY,
  uid                    TEXT NOT NULL REFERENCES wallets(uid) ON DELETE RESTRICT,
  arena_id               TEXT NOT NULL,
  subject_id             TEXT NOT NULL,
  class_id               TEXT NOT NULL,
  wave_reached           INTEGER NOT NULL CHECK (wave_reached >= 0),
  kills                  INTEGER NOT NULL CHECK (kills >= 0),
  bosses_defeated        INTEGER NOT NULL CHECK (bosses_defeated >= 0),
  duration_seconds       INTEGER NOT NULL CHECK (duration_seconds >= 0),
  damage_dealt           BIGINT NOT NULL DEFAULT 0 CHECK (damage_dealt >= 0),
  victory                BOOLEAN NOT NULL DEFAULT FALSE,
  shards_awarded         INTEGER NOT NULL CHECK (shards_awarded >= 0),
  season_id              TEXT NOT NULL,
  week_key               TEXT NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_match_rewards_uid_created
  ON match_rewards (uid, created_at DESC);

-- 7. 28-day competitive seasons
CREATE TABLE IF NOT EXISTS seasons (
  season_id              TEXT PRIMARY KEY,
  season_number          INTEGER NOT NULL UNIQUE,
  name_pt                TEXT NOT NULL,
  starts_at              TIMESTAMPTZ NOT NULL,
  ends_at                TIMESTAMPTZ NOT NULL,
  status                 TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('upcoming', 'active', 'finalized')),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_at > starts_at)
);

-- 8. All-time rankings separated by map (zero PII)
CREATE TABLE IF NOT EXISTS map_rankings (
  arena_id               TEXT NOT NULL,
  uid                    TEXT NOT NULL,
  display_name           TEXT NOT NULL,
  public_tag             TEXT NOT NULL,
  subject_id             TEXT NOT NULL,
  class_id               TEXT NOT NULL,
  best_wave              INTEGER NOT NULL DEFAULT 0,
  best_kills             INTEGER NOT NULL DEFAULT 0,
  best_duration_seconds  INTEGER NOT NULL DEFAULT 0,
  best_damage_dealt      BIGINT NOT NULL DEFAULT 0,
  score                  BIGINT NOT NULL DEFAULT 0,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (arena_id, uid)
);
CREATE INDEX IF NOT EXISTS idx_map_rankings_arena_score
  ON map_rankings (arena_id, best_wave DESC, best_kills DESC, best_duration_seconds DESC);

-- 9. Weekly rankings separated by map & ISO week (e.g. 2026-W51)
CREATE TABLE IF NOT EXISTS weekly_rankings (
  week_key               TEXT NOT NULL,
  arena_id               TEXT NOT NULL,
  uid                    TEXT NOT NULL,
  display_name           TEXT NOT NULL,
  public_tag             TEXT NOT NULL,
  subject_id             TEXT NOT NULL,
  class_id               TEXT NOT NULL,
  best_wave              INTEGER NOT NULL DEFAULT 0,
  best_kills             INTEGER NOT NULL DEFAULT 0,
  best_duration_seconds  INTEGER NOT NULL DEFAULT 0,
  best_damage_dealt      BIGINT NOT NULL DEFAULT 0,
  score                  BIGINT NOT NULL DEFAULT 0,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (week_key, arena_id, uid)
);
CREATE INDEX IF NOT EXISTS idx_weekly_rankings_lookup
  ON weekly_rankings (week_key, arena_id, best_wave DESC, best_kills DESC);

-- 10. Historical archive of finalized weekly/season podiums
CREATE TABLE IF NOT EXISTS ranking_history (
  id                     BIGSERIAL PRIMARY KEY,
  period_type            TEXT NOT NULL CHECK (period_type IN ('weekly', 'season')),
  period_key             TEXT NOT NULL,
  arena_id               TEXT NOT NULL,
  rank_position          INTEGER NOT NULL CHECK (rank_position >= 1),
  uid                    TEXT NOT NULL,
  display_name           TEXT NOT NULL,
  public_tag             TEXT NOT NULL,
  best_wave              INTEGER NOT NULL,
  best_kills             INTEGER NOT NULL,
  score                  BIGINT NOT NULL,
  archived_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (period_type, period_key, arena_id, uid)
);

-- 11. Season rankings (28-day cycle)
CREATE TABLE IF NOT EXISTS season_rankings (
  season_id              TEXT NOT NULL,
  arena_id               TEXT NOT NULL,
  uid                    TEXT NOT NULL,
  display_name           TEXT NOT NULL,
  public_tag             TEXT NOT NULL,
  subject_id             TEXT NOT NULL,
  class_id               TEXT NOT NULL,
  best_wave              INTEGER NOT NULL DEFAULT 0,
  best_kills             INTEGER NOT NULL DEFAULT 0,
  best_duration_seconds  INTEGER NOT NULL DEFAULT 0,
  best_damage_dealt      BIGINT NOT NULL DEFAULT 0,
  score                  BIGINT NOT NULL DEFAULT 0,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (season_id, arena_id, uid)
);
CREATE INDEX IF NOT EXISTS idx_season_rankings_lookup
  ON season_rankings (season_id, arena_id, best_wave DESC, best_kills DESC);

-- 12. Weekly reward claims (prevents double-claiming)
CREATE TABLE IF NOT EXISTS weekly_reward_claims (
  week_key               TEXT NOT NULL,
  uid                    TEXT NOT NULL REFERENCES wallets(uid) ON DELETE RESTRICT,
  rank_tier              TEXT NOT NULL,
  shards_awarded         INTEGER NOT NULL CHECK (shards_awarded >= 0),
  claimed_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (week_key, uid)
);

-- 13. Season reward claims (prevents double-claiming)
CREATE TABLE IF NOT EXISTS season_reward_claims (
  season_id              TEXT NOT NULL,
  uid                    TEXT NOT NULL REFERENCES wallets(uid) ON DELETE RESTRICT,
  rank_tier              TEXT NOT NULL,
  shards_awarded         INTEGER NOT NULL CHECK (shards_awarded >= 0),
  claimed_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (season_id, uid)
);

-- 14. Personal milestones (best per-map progress & claim tracking)
CREATE TABLE IF NOT EXISTS personal_milestones (
  uid                    TEXT NOT NULL REFERENCES wallets(uid) ON DELETE RESTRICT,
  milestone_key          TEXT NOT NULL,
  progress_value         BIGINT NOT NULL DEFAULT 0 CHECK (progress_value >= 0),
  claimed                BOOLEAN NOT NULL DEFAULT FALSE,
  claimed_at             TIMESTAMPTZ,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (uid, milestone_key)
);

-- 15. General idempotency keys
CREATE TABLE IF NOT EXISTS idempotency_keys (
  uid                    TEXT NOT NULL,
  scope                  TEXT NOT NULL,
  idempotency_key        TEXT NOT NULL,
  response_status        INTEGER NOT NULL,
  response_body          JSONB NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (uid, scope, idempotency_key)
);

-- 16. Append-only audit log
CREATE TABLE IF NOT EXISTS audit_logs (
  id                     BIGSERIAL PRIMARY KEY,
  uid                    TEXT,
  action                 TEXT NOT NULL,
  entity_type            TEXT NOT NULL,
  entity_id              TEXT NOT NULL,
  details                JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_uid_created
  ON audit_logs (uid, created_at DESC);

-- =============================================================================
-- Initial Official Fragment Market Catalog Seed (idempotent)
-- Only cosmetics — zero pay-to-win stats.
-- =============================================================================
INSERT INTO market_catalog (
  item_id, category, name_pt, description_pt, rarity, price_shards, accent_color, visual_key, sort_order
) VALUES
  ('aura_ember_sigil',     'aura',       'Aura Selo de Brasa',       'Anel rúnico incandescente que pulsa sob o personagem.',            'common',    250,  '#f97316', 'aura_ember',     10),
  ('aura_lunar_mist',      'aura',       'Aura Névoa Lunar',         'Bruma prateada estelar girando ao redor da silhueta.',            'rare',      600,  '#7dd3fc', 'aura_lunar',     20),
  ('aura_eclipse_crown',   'aura',       'Aura Coroa do Eclipse',    'Halo violeta e dourado inspirado no Soberano do Eclipse.',         'legendary', 1800, '#c084fc', 'aura_eclipse',   30),
  ('trail_ash_sparks',     'trail',      'Rastro Faíscas de Cinza',  'Centelhas discretas deixadas ao caminhar pela arena.',             'common',    200,  '#fb923c', 'trail_ash',      40),
  ('trail_void_petals',    'trail',      'Rastro Pétalas do Vazio',  'Fragmentos etéreos violeta que se dissipam no ar.',                'epic',      1100, '#a855f7', 'trail_void',     50),
  ('frame_obsidian_gold',  'frame',      'Moldura Obsidiana & Ouro', 'Borda de grimório para destaque no Ranking Global.',               'rare',      550,  '#f3d078', 'frame_obsidian', 60),
  ('frame_crimson_seal',   'frame',      'Moldura Selo Carmesim',    'Selo imperial de sangue para seu perfil no ranking.',              'epic',      1200, '#e11d48', 'frame_crimson',  70),
  ('title_abyss_walker',   'title',      'Título: Errante do Abismo','Título exibido ao lado do seu nome nas tabelas de classificação.', 'rare',      450,  '#94a3b8', 'title_walker',   80),
  ('title_eclipse_hunter', 'title',      'Título: Caçador do Eclipse','Título lendário reservado aos veteranos do Abismo.',              'legendary', 2000, '#fde047', 'title_hunter',   90),
  ('portal_blood_moon',    'portal',     'Portal Lua de Sangue',     'Efeito visual carmesim ao iniciar e encerrar expedições.',         'mythic',    3200, '#f43f5e', 'portal_blood',   100)
ON CONFLICT (item_id) DO NOTHING;

-- Seed Season 1 (28-day cycle anchored cleanly in UTC)
INSERT INTO seasons (season_id, season_number, name_pt, starts_at, ends_at, status)
VALUES (
  'season-1',
  1,
  'Temporada 1 — Despertar do Abismo',
  '2026-12-01T00:00:00Z'::timestamptz,
  '2026-12-29T00:00:00Z'::timestamptz,
  'active'
)
ON CONFLICT (season_id) DO NOTHING;
