-- =============================================================================
-- Magic Survival: Abyss of Magics — Neon Migration v3
-- Adds 4 new cosmetic categories:
--   • spawn_fx   (Surgimento na Partida)
--   • death_fx   (Morte de Monstros)
--   • levelup_fx (Subida de Nível)
--   • crit_fx    (Golpes Críticos)
-- Seeds 15 new official cosmetic products (catalog total: 29 → 44 items).
--
-- Safe to re-run in Neon Console -> SQL Editor!
-- =============================================================================

ALTER TABLE market_catalog
  DROP CONSTRAINT IF EXISTS market_catalog_category_check;

ALTER TABLE market_catalog
  ADD CONSTRAINT market_catalog_category_check
  CHECK (category IN (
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
  ));

INSERT INTO market_catalog (
  item_id, category, name_pt, description_pt, rarity, price_shards, accent_color, visual_key, max_stack, sort_order
) VALUES
  -- Surgimento na Partida (4)
  ('spawn_ember_pillar',    'spawn_fx',   'Surgimento: Pilar de Brasas',      'Coluna de fogo e cinzas incandescentes ao entrar na arena.',             'rare',      700,  '#f97316', 'spawn_ember',      1, 106),
  ('spawn_storm_descent',   'spawn_fx',   'Surgimento: Descida da Tempestade','Raio celeste e anel elétrico ao materializar seu personagem.',             'epic',      1300, '#38bdf8', 'spawn_storm',      1, 107),
  ('spawn_void_rift',       'spawn_fx',   'Surgimento: Fenda do Vazio',       'Rasgo dimensional violeta com fragmentos astrais giratórios.',           'legendary', 2100, '#a855f7', 'spawn_void',       1, 108),
  ('spawn_solar_ascension', 'spawn_fx',   'Surgimento: Ascensão Solar',       'Pilar sagrado dourado e ondas solares duplas no início da run.',         'mythic',    3300, '#fde047', 'spawn_solar',      1, 109),

  -- Morte de Monstros (4)
  ('death_ember_burst',     'death_fx',   'Morte: Estouro de Brasas',         'Monstros explodem em faíscas laranja e anel de fogo.',                   'common',    400,  '#fb923c', 'death_ember',      1, 111),
  ('death_frost_shatter',   'death_fx',   'Morte: Estilhaços Glaciais',       'Inimigos se desfazem em cristais de gelo azulados.',                     'rare',      850,  '#7dd3fc', 'death_frost',      1, 112),
  ('death_soul_harvest',    'death_fx',   'Morte: Colheita de Almas',         'Espíritos esmeralda e névoa ectoplasmática sobem a cada abate.',         'epic',      1450, '#4ade80', 'death_soul',       1, 113),
  ('death_eclipse_nova',    'death_fx',   'Morte: Nova do Eclipse',           'Explosão violeta e dourada com brilho estelar em cada inimigo abatido.', 'mythic',    3100, '#c084fc', 'death_eclipse',    1, 114),

  -- Subida de Nível (4)
  ('levelup_crimson_surge', 'levelup_fx', 'Nível: Surto Carmesim',            'Ondas rubi e faíscas de sangue ao evoluir de nível.',                    'rare',      750,  '#ef4444', 'levelup_crimson',  1, 116),
  ('levelup_emerald_bloom', 'levelup_fx', 'Nível: Florescer Esmeralda',       'Anel rúnico verde e partículas de vitalidade ao subir de nível.',        'epic',      1250, '#4ade80', 'levelup_emerald',  1, 117),
  ('levelup_astral_storm',  'levelup_fx', 'Nível: Tempestade Astral',         'Explosão dupla ciano e violeta com centelhas astrais.',                  'legendary', 2000, '#38bdf8', 'levelup_astral',   1, 118),
  ('levelup_seraphic_crown','levelup_fx', 'Nível: Coroa Seráfica',            'Glória dourada e branca com brilho celestial ao evoluir.',               'mythic',    3200, '#fef08a', 'levelup_seraphic', 1, 119),

  -- Golpes Críticos (3)
  ('crit_crimson_flash',    'crit_fx',    'Crítico: Lampejo Carmesim',        'Números críticos em rubi intenso com fagulhas de impacto.',              'rare',      650,  '#fb7185', 'crit_crimson',     1, 121),
  ('crit_cyan_bolt',        'crit_fx',    'Crítico: Descarga Celeste',        'Críticos eletrizantes em ciano brilhante e branco.',                     'epic',      1150, '#67e8f9', 'crit_cyan',        1, 122),
  ('crit_eclipse_gold',     'crit_fx',    'Crítico: Selo do Eclipse',         'Críticos em ouro e violeta com explosão rúnica no alvo.',                'legendary', 1950, '#facc15', 'crit_eclipse',     1, 123)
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
