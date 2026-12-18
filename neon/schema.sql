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
  category               TEXT NOT NULL CHECK (category IN (
                           'aura',
                           'class_skin',
                           'spell_theme',
                           'fusion_theme',
                           'trail',
                           'spawn_fx',
                           'death_fx',
                           'levelup_fx',
                           'crit_fx',
                           'frame',
                           'title',
                           'staff_tint',
                           'portal',
                           'consumable'
                         )),
  name_pt                TEXT NOT NULL,
  description_pt         TEXT NOT NULL,
  rarity                 TEXT NOT NULL CHECK (rarity IN ('common', 'rare', 'epic', 'legendary', 'mythic')),
  price_shards           INTEGER NOT NULL CHECK (price_shards > 0),
  accent_color           TEXT NOT NULL DEFAULT '#c89d54',
  visual_key             TEXT NOT NULL,
  max_stack              INTEGER NOT NULL DEFAULT 1,
  is_active              BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order             INTEGER NOT NULL DEFAULT 0,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Completed purchases (immutable record of price paid at purchase time)
-- Repeat purchases are allowed for stackable consumables; permanent cosmetics
-- remain unique via cosmetic_inventory PRIMARY KEY (uid, item_id) + purchase check.
CREATE TABLE IF NOT EXISTS purchases (
  id                     BIGSERIAL PRIMARY KEY,
  uid                    TEXT NOT NULL REFERENCES wallets(uid) ON DELETE RESTRICT,
  item_id                TEXT NOT NULL REFERENCES market_catalog(item_id) ON DELETE RESTRICT,
  price_paid             INTEGER NOT NULL CHECK (price_paid > 0),
  idempotency_key        TEXT NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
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

-- 5b. Stackable consumable inventory (server-owned charges)
CREATE TABLE IF NOT EXISTS consumable_inventory (
  uid                    TEXT NOT NULL REFERENCES wallets(uid) ON DELETE RESTRICT,
  item_id                TEXT NOT NULL REFERENCES market_catalog(item_id) ON DELETE RESTRICT,
  quantity               INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (uid, item_id)
);
CREATE INDEX IF NOT EXISTS idx_consumable_inventory_uid
  ON consumable_inventory (uid);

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
  shard_bonus_pct        INTEGER NOT NULL DEFAULT 0,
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
-- Official Fragment Market Catalog Seed (29 products — idempotent)
-- =============================================================================
INSERT INTO market_catalog (
  item_id, category, name_pt, description_pt, rarity, price_shards, accent_color, visual_key, max_stack, sort_order
) VALUES
  ('aura_ember_sigil',       'aura',         'Aura Selo de Brasa',          'Anel rúnico incandescente que gira sob o personagem.',                    'common',    250,  '#f97316', 'aura_ember',          1,  10),
  ('aura_lunar_mist',        'aura',         'Aura Névoa Lunar',            'Bruma prateada estelar girando ao redor da silhueta.',                    'rare',      600,  '#7dd3fc', 'aura_lunar',          1,  20),
  ('aura_eclipse_crown',     'aura',         'Aura Coroa do Eclipse',       'Halo violeta e dourado inspirado no Soberano do Eclipse.',                 'legendary', 1800, '#c084fc', 'aura_eclipse',        1,  30),
  ('aura_celestial_halo',    'aura',         'Aura Halo Celestial',         'Círculo dourado sagrado com partículas de luz em torno dos pés.',         'mythic',    2600, '#fef08a', 'aura_celestial',      1,  35),
  ('class_arcane_royal',     'class_skin',   'Manto Arcano Real',           'Contorno azul-real e runas douradas flutuantes em qualquer classe.',       'rare',      900,  '#60a5fa', 'class_royal',         1,  40),
  ('class_crimson_sovereign','class_skin',   'Traje Soberano Carmesim',     'Aura de sangue e brasão carmesim ao redor da silhueta da classe.',        'epic',      1600, '#e11d48', 'class_crimson',       1,  45),
  ('class_void_emissary',    'class_skin',   'Veste Emissário do Vazio',    'Cristais etéreos violeta orbitando o personagem em combate.',             'legendary', 2400, '#a855f7', 'class_void',          1,  50),
  ('class_golden_archon',    'class_skin',   'Indumentária Arconte Dourado','Halo imperial dourado e faíscas solares exclusivas do Arconte.',         'mythic',    3500, '#facc15', 'class_archon',        1,  55),
  ('spell_azure_frost',      'spell_theme',  'Magias: Gelo Astral',         'Aplica paleta glacial celeste a todos os projéteis de magia.',            'rare',      750,  '#7dd3fc', 'spell_frost',         1,  60),
  ('spell_crimson_blood',    'spell_theme',  'Magias: Chama de Sangue',     'Tinge projéteis arcanos e satélites com brilho carmesim intenso.',        'epic',      1250, '#fb7185', 'spell_crimson',       1,  65),
  ('spell_emerald_plague',   'spell_theme',  'Magias: Esmeralda Tóxica',    'Converte o brilho das magias em energia esmeralda abissal.',              'epic',      1100, '#4ade80', 'spell_emerald',       1,  70),
  ('spell_eclipse_violet',   'spell_theme',  'Magias: Eclipse Violeta',     'Projéteis com núcleo violeta e rastro astral do Eclipse.',                'legendary', 2100, '#c084fc', 'spell_eclipse',       1,  75),
  ('fusion_supernova_gold',  'fusion_theme', 'Fusões: Supernova Dourada',   'Fusões brilham em ouro incandescente com halo solar pulsante.',           'epic',      1500, '#fbbf24', 'fusion_supernova',    1,  80),
  ('fusion_astral_prism',    'fusion_theme', 'Fusões: Prisma Astral',       'Fusões emanam energia ciano e magenta prismática em combate.',            'legendary', 2200, '#38bdf8', 'fusion_prism',        1,  85),
  ('fusion_abyssal_nova',    'fusion_theme', 'Fusões: Nova do Abismo',      'Efeito mítico carmesim e dourado exclusivo para magias fundidas.',        'mythic',    3400, '#f43f5e', 'fusion_abyssal',      1,  90),
  ('trail_ash_sparks',       'trail',        'Rastro Faíscas de Cinza',     'Centelhas discretas deixadas ao caminhar pela arena.',                    'common',    200,  '#fb923c', 'trail_ash',           1,  95),
  ('trail_void_petals',      'trail',        'Rastro Pétalas do Vazio',     'Fragmentos etéreos violeta que se dissipam no ar.',                       'epic',      1100, '#a855f7', 'trail_void',          1, 100),
  ('trail_starlight',        'trail',        'Rastro Poeira Estelar',       'Partículas douradas e azuis cintilando a cada passo.',                    'legendary', 1900, '#fde047', 'trail_starlight',     1, 105),
  ('spawn_ember_pillar',     'spawn_fx',     'Surgimento: Pilar de Brasas', 'Coluna de fogo e cinzas incandescentes ao entrar na arena.',              'rare',      700,  '#f97316', 'spawn_ember',         1, 106),
  ('spawn_storm_descent',    'spawn_fx',     'Surgimento: Descida da Tempestade','Raio celeste e anel elétrico ao materializar seu personagem.',         'epic',      1300, '#38bdf8', 'spawn_storm',         1, 107),
  ('spawn_void_rift',        'spawn_fx',     'Surgimento: Fenda do Vazio',  'Rasgo dimensional violeta com fragmentos astrais giratórios.',            'legendary', 2100, '#a855f7', 'spawn_void',          1, 108),
  ('spawn_solar_ascension',  'spawn_fx',     'Surgimento: Ascensão Solar',  'Pilar sagrado dourado e ondas solares duplas no início da run.',          'mythic',    3300, '#fde047', 'spawn_solar',         1, 109),
  ('death_ember_burst',      'death_fx',     'Morte: Estouro de Brasas',    'Monstros explodem em faíscas laranja e anel de fogo.',                    'common',    400,  '#fb923c', 'death_ember',         1, 111),
  ('death_frost_shatter',    'death_fx',     'Morte: Estilhaços Glaciais',  'Inimigos se desfazem em cristais de gelo azulados.',                      'rare',      850,  '#7dd3fc', 'death_frost',         1, 112),
  ('death_soul_harvest',     'death_fx',     'Morte: Colheita de Almas',    'Espíritos esmeralda e névoa ectoplasmática sobem a cada abate.',          'epic',      1450, '#4ade80', 'death_soul',          1, 113),
  ('death_eclipse_nova',     'death_fx',     'Morte: Nova do Eclipse',      'Explosão violeta e dourada com brilho estelar em cada inimigo abatido.',  'mythic',    3100, '#c084fc', 'death_eclipse',       1, 114),
  ('levelup_crimson_surge',  'levelup_fx',   'Nível: Surto Carmesim',       'Ondas rubi e faíscas de sangue ao evoluir de nível.',                     'rare',      750,  '#ef4444', 'levelup_crimson',     1, 116),
  ('levelup_emerald_bloom',  'levelup_fx',   'Nível: Florescer Esmeralda',  'Anel rúnico verde e partículas de vitalidade ao subir de nível.',         'epic',      1250, '#4ade80', 'levelup_emerald',     1, 117),
  ('levelup_astral_storm',   'levelup_fx',   'Nível: Tempestade Astral',    'Explosão dupla ciano e violeta com centelhas astrais.',                   'legendary', 2000, '#38bdf8', 'levelup_astral',      1, 118),
  ('levelup_seraphic_crown', 'levelup_fx',   'Nível: Coroa Seráfica',       'Glória dourada e branca com brilho celestial ao evoluir.',                'mythic',    3200, '#fef08a', 'levelup_seraphic',    1, 119),
  ('crit_crimson_flash',     'crit_fx',      'Crítico: Lampejo Carmesim',   'Números críticos em rubi intenso com fagulhas de impacto.',               'rare',      650,  '#fb7185', 'crit_crimson',        1, 121),
  ('crit_cyan_bolt',         'crit_fx',      'Crítico: Descarga Celeste',   'Críticos eletrizantes em ciano brilhante e branco.',                      'epic',      1150, '#67e8f9', 'crit_cyan',           1, 122),
  ('crit_eclipse_gold',      'crit_fx',      'Crítico: Selo do Eclipse',    'Críticos em ouro e violeta com explosão rúnica no alvo.',                 'legendary', 1950, '#facc15', 'crit_eclipse',        1, 123),
  ('frame_obsidian_gold',    'frame',        'Moldura Obsidiana & Ouro',    'Borda de grimório para destaque no Ranking Global.',                      'rare',      550,  '#f3d078', 'frame_obsidian',      1, 110),
  ('frame_crimson_seal',     'frame',        'Moldura Selo Carmesim',       'Selo imperial de sangue para seu perfil no ranking.',                     'epic',      1200, '#e11d48', 'frame_crimson',       1, 115),
  ('title_abyss_walker',     'title',        'Título: Errante do Abismo',   'Título exibido ao lado do seu nome nas tabelas de classificação.',        'rare',      450,  '#94a3b8', 'title_walker',        1, 120),
  ('title_eclipse_hunter',   'title',        'Título: Caçador do Eclipse',  'Título lendário reservado aos veteranos do Abismo.',                      'legendary', 2000, '#fde047', 'title_hunter',        1, 125),
  ('portal_blood_moon',      'portal',       'Portal Lua de Sangue',        'Efeito visual carmesim ao iniciar expedições na arena.',                  'mythic',    3200, '#f43f5e', 'portal_blood',        1, 130),
  ('cons_crimson_elixir',    'consumable',   'Elixir Carmesim',             'Uso em partida: cura 100% da Vida e concede +25% HP Máximo.',             'common',    120,  '#ef4444', 'cons_crimson_elixir', 99, 140),
  ('cons_magnet_scroll',     'consumable',   'Pergaminho do Ímã',           'Uso em partida: +60% alcance de coleta de orbes até o fim da run.',       'common',    100,  '#38bdf8', 'cons_magnet_scroll',  99, 145),
  ('cons_arcane_surge',      'consumable',   'Essência do Surto Arcano',    'Uso em partida: +18% dano arcano e -10% recarga até o fim da run.',       'rare',      180,  '#a855f7', 'cons_arcane_surge',   99, 150),
  ('cons_aegis_talisman',    'consumable',   'Talismã da Égide',            'Uso em partida: +80 Escudo imediato e +8 Armadura na expedição.',         'rare',      150,  '#7dd3fc', 'cons_aegis_talisman', 99, 155),
  ('cons_swift_feather',     'consumable',   'Pena da Ventania',            'Uso em partida: +16% velocidade e +8% evasão até o fim da run.',          'common',    110,  '#4ade80', 'cons_swift_feather',  99, 160),
  ('cons_shard_elixir',      'consumable',   'Tônico de Fragmentos',        'Uso em partida: +35% Fragmentos permanentes ao encerrar a expedição.',    'epic',      220,  '#f3d078', 'cons_shard_elixir',   99, 165)
ON CONFLICT (item_id) DO UPDATE SET
  category = EXCLUDED.category,
  name_pt = EXCLUDED.name_pt,
  description_pt = EXCLUDED.description_pt,
  rarity = EXCLUDED.rarity,
  price_shards = EXCLUDED.price_shards,
  accent_color = EXCLUDED.accent_color,
  visual_key = EXCLUDED.visual_key,
  max_stack = EXCLUDED.max_stack,
  sort_order = EXCLUDED.sort_order,
  is_active = TRUE,
  updated_at = NOW();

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
