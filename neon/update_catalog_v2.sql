-- =============================================================================
-- Magic Survival: Abyss of Magics — Neon Migration v2
-- Expands catalog categories (class_skin, spell_theme, fusion_theme, consumable),
-- adds consumable_inventory table, allows repeat consumable purchases,
-- and seeds all 29 official products (cosmetics + consumables).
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
    'frame',
    'title',
    'staff_tint',
    'portal',
    'consumable'
  ));

ALTER TABLE market_catalog
  ADD COLUMN IF NOT EXISTS max_stack INTEGER NOT NULL DEFAULT 1;

-- Allow repeat purchases of stackable consumables (permanent cosmetics stay
-- unique via cosmetic_inventory PRIMARY KEY (uid, item_id) + purchase check).
ALTER TABLE purchases
  DROP CONSTRAINT IF EXISTS purchases_uid_item_id_key;

CREATE TABLE IF NOT EXISTS consumable_inventory (
  uid                    TEXT NOT NULL REFERENCES wallets(uid) ON DELETE RESTRICT,
  item_id                TEXT NOT NULL REFERENCES market_catalog(item_id) ON DELETE RESTRICT,
  quantity               INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (uid, item_id)
);
CREATE INDEX IF NOT EXISTS idx_consumable_inventory_uid
  ON consumable_inventory (uid);

-- Allow logging consumable usage inside wallet_ledger / audit_logs
ALTER TABLE match_rewards
  ADD COLUMN IF NOT EXISTS shard_bonus_pct INTEGER NOT NULL DEFAULT 0;

-- Seed all 29 official products (idempotent upsert)
INSERT INTO market_catalog (
  item_id, category, name_pt, description_pt, rarity, price_shards, accent_color, visual_key, max_stack, sort_order
) VALUES
  -- Auras de Classe (4)
  ('aura_ember_sigil',      'aura',         'Aura Selo de Brasa',         'Anel rúnico incandescente que gira sob o personagem.',                    'common',    250,  '#f97316', 'aura_ember',       1,  10),
  ('aura_lunar_mist',       'aura',         'Aura Névoa Lunar',           'Bruma prateada estelar girando ao redor da silhueta.',                    'rare',      600,  '#7dd3fc', 'aura_lunar',       1,  20),
  ('aura_eclipse_crown',    'aura',         'Aura Coroa do Eclipse',      'Halo violeta e dourado inspirado no Soberano do Eclipse.',                 'legendary', 1800, '#c084fc', 'aura_eclipse',     1,  30),
  ('aura_celestial_halo',   'aura',         'Aura Halo Celestial',        'Círculo dourado sagrado com partículas de luz em torno dos pés.',         'mythic',    2600, '#fef08a', 'aura_celestial',   1,  35),

  -- Temas Visuais de Classe (4 - compatível com todas as 29 classes)
  ('class_arcane_royal',    'class_skin',   'Manto Arcano Real',          'Contorno azul-real e runas douradas flutuantes em qualquer classe.',       'rare',      900,  '#60a5fa', 'class_royal',      1,  40),
  ('class_crimson_sovereign','class_skin',  'Traje Soberano Carmesim',    'Aura de sangue e brasão carmesim ao redor da silhueta da classe.',        'epic',      1600, '#e11d48', 'class_crimson',    1,  45),
  ('class_void_emissary',   'class_skin',   'Veste Emissário do Vazio',   'Cristais etéreos violeta orbitando o personagem em combate.',             'legendary', 2400, '#a855f7', 'class_void',       1,  50),
  ('class_golden_archon',   'class_skin',   'Indumentária Arconte Dourado','Halo imperial dourado e faíscas solares exclusivas do Arconte.',         'mythic',    3500, '#facc15', 'class_archon',     1,  55),

  -- Temas de Magias (4 - altera cores dos projéteis comuns & satélites)
  ('spell_azure_frost',     'spell_theme',  'Magias: Gelo Astral',        'Aplica paleta glacial celeste a todos os projéteis de magia.',            'rare',      750,  '#7dd3fc', 'spell_frost',      1,  60),
  ('spell_crimson_blood',   'spell_theme',  'Magias: Chama de Sangue',    'Tinge projéteis arcanos e satélites com brilho carmesim intenso.',        'epic',      1250, '#fb7185', 'spell_crimson',    1,  65),
  ('spell_emerald_plague',  'spell_theme',  'Magias: Esmeralda Tóxica',   'Converte o brilho das magias em energia esmeralda abissal.',              'epic',      1100, '#4ade80', 'spell_emerald',    1,  70),
  ('spell_eclipse_violet',  'spell_theme',  'Magias: Eclipse Violeta',    'Projéteis com núcleo violeta e rastro astral do Eclipse.',                'legendary', 2100, '#c084fc', 'spell_eclipse',    1,  75),

  -- Temas de Fusões (3 - altera cores e adiciona brilho extra em fusões)
  ('fusion_supernova_gold', 'fusion_theme', 'Fusões: Supernova Dourada',  'Fusões brilham em ouro incandescente com halo solar pulsante.',           'epic',      1500, '#fbbf24', 'fusion_supernova', 1,  80),
  ('fusion_astral_prism',   'fusion_theme', 'Fusões: Prisma Astral',      'Fusões emanam energia ciano e magenta prismática em combate.',            'legendary', 2200, '#38bdf8', 'fusion_prism',     1,  85),
  ('fusion_abyssal_nova',   'fusion_theme', 'Fusões: Nova do Abismo',     'Efeito mítico carmesim e dourado exclusivo para magias fundidas.',        'mythic',    3400, '#f43f5e', 'fusion_abyssal',   1,  90),

  -- Rastros (3)
  ('trail_ash_sparks',      'trail',        'Rastro Faíscas de Cinza',    'Centelhas discretas deixadas ao caminhar pela arena.',                    'common',    200,  '#fb923c', 'trail_ash',        1,  95),
  ('trail_void_petals',     'trail',        'Rastro Pétalas do Vazio',    'Fragmentos etéreos violeta que se dissipam no ar.',                       'epic',      1100, '#a855f7', 'trail_void',       1, 100),
  ('trail_starlight',       'trail',        'Rastro Poeira Estelar',      'Partículas douradas e azuis cintilando a cada passo.',                    'legendary', 1900, '#fde047', 'trail_starlight',  1, 105),

  -- Molduras, Títulos & Portais (5)
  ('frame_obsidian_gold',   'frame',        'Moldura Obsidiana & Ouro',   'Borda de grimório para destaque no Ranking Global.',                      'rare',      550,  '#f3d078', 'frame_obsidian',   1, 110),
  ('frame_crimson_seal',    'frame',        'Moldura Selo Carmesim',      'Selo imperial de sangue para seu perfil no ranking.',                     'epic',      1200, '#e11d48', 'frame_crimson',    1, 115),
  ('title_abyss_walker',    'title',        'Título: Errante do Abismo',  'Título exibido ao lado do seu nome nas tabelas de classificação.',        'rare',      450,  '#94a3b8', 'title_walker',     1, 120),
  ('title_eclipse_hunter',  'title',        'Título: Caçador do Eclipse', 'Título lendário reservado aos veteranos do Abismo.',                      'legendary', 2000, '#fde047', 'title_hunter',     1, 125),
  ('portal_blood_moon',     'portal',       'Portal Lua de Sangue',       'Efeito visual carmesim ao iniciar expedições na arena.',                  'mythic',    3200, '#f43f5e', 'portal_blood',     1, 130),

  -- Itens Consumíveis Empilháveis (6 - até 99 cargas)
  ('cons_crimson_elixir',   'consumable',   'Elixir Carmesim',            'Uso em partida: cura 100% da Vida e concede +25% HP Máximo.',             'common',    120,  '#ef4444', 'cons_crimson_elixir', 99, 140),
  ('cons_magnet_scroll',    'consumable',   'Pergaminho do Ímã',          'Uso em partida: +60% alcance de coleta de orbes até o fim da run.',       'common',    100,  '#38bdf8', 'cons_magnet_scroll',  99, 145),
  ('cons_arcane_surge',     'consumable',   'Essência do Surto Arcano',   'Uso em partida: +18% dano arcano e -10% recarga até o fim da run.',       'rare',      180,  '#a855f7', 'cons_arcane_surge',   99, 150),
  ('cons_aegis_talisman',   'consumable',   'Talismã da Égide',           'Uso em partida: +80 Escudo imediato e +8 Armadura na expedição.',         'rare',      150,  '#7dd3fc', 'cons_aegis_talisman', 99, 155),
  ('cons_swift_feather',    'consumable',   'Pena da Ventania',           'Uso em partida: +16% velocidade e +8% evasão até o fim da run.',          'common',    110,  '#4ade80', 'cons_swift_feather',  99, 160),
  ('cons_shard_elixir',     'consumable',   'Tônico de Fragmentos',       'Uso em partida: +35% Fragmentos permanentes ao encerrar a expedição.',    'epic',      220,  '#f3d078', 'cons_shard_elixir',   99, 165)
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
