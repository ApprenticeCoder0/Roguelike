export type CosmeticCategory =
  | 'aura'
  | 'class_skin'
  | 'spell_theme'
  | 'fusion_theme'
  | 'trail'
  | 'spawn_fx'
  | 'death_fx'
  | 'levelup_fx'
  | 'crit_fx'
  | 'frame'
  | 'title'
  | 'portal'
  | 'consumable';

export interface CosmeticVisualPalette {
  visualKey: string;
  category: CosmeticCategory;
  primary: string;
  secondary: string;
  glow: string;
}

export interface ActiveCosmeticLoadout {
  aura?: CosmeticVisualPalette | null;
  classSkin?: CosmeticVisualPalette | null;
  spellTheme?: CosmeticVisualPalette | null;
  fusionTheme?: CosmeticVisualPalette | null;
  trail?: CosmeticVisualPalette | null;
  spawnFx?: CosmeticVisualPalette | null;
  deathFx?: CosmeticVisualPalette | null;
  levelupFx?: CosmeticVisualPalette | null;
  critFx?: CosmeticVisualPalette | null;
  frame?: CosmeticVisualPalette | null;
  title?: { itemId: string; namePt: string; accentColor: string } | null;
  portal?: CosmeticVisualPalette | null;
}

export const COSMETIC_PALETTES: Record<string, CosmeticVisualPalette> = {
  // Auras
  aura_ember: { visualKey: 'aura_ember', category: 'aura', primary: '#f97316', secondary: '#fde047', glow: '#ef4444' },
  aura_lunar: { visualKey: 'aura_lunar', category: 'aura', primary: '#7dd3fc', secondary: '#e0f2fe', glow: '#38bdf8' },
  aura_eclipse: { visualKey: 'aura_eclipse', category: 'aura', primary: '#c084fc', secondary: '#f3d078', glow: '#9333ea' },
  aura_celestial: { visualKey: 'aura_celestial', category: 'aura', primary: '#fef08a', secondary: '#ffffff', glow: '#f59e0b' },

  // Class Skins (visual aura/crest/rim overlay compatible with all 29 classes)
  class_royal: { visualKey: 'class_royal', category: 'class_skin', primary: '#60a5fa', secondary: '#f3d078', glow: '#3b82f6' },
  class_crimson: { visualKey: 'class_crimson', category: 'class_skin', primary: '#e11d48', secondary: '#fda4af', glow: '#9f1239' },
  class_void: { visualKey: 'class_void', category: 'class_skin', primary: '#a855f7', secondary: '#e9d5ff', glow: '#581c87' },
  class_archon: { visualKey: 'class_archon', category: 'class_skin', primary: '#facc15', secondary: '#fffbeb', glow: '#d97706' },

  // Spell Themes (recolor normal spell projectiles & satellites)
  spell_frost: { visualKey: 'spell_frost', category: 'spell_theme', primary: '#7dd3fc', secondary: '#e0f2fe', glow: '#0284c7' },
  spell_crimson: { visualKey: 'spell_crimson', category: 'spell_theme', primary: '#fb7185', secondary: '#ffe4e6', glow: '#be123c' },
  spell_emerald: { visualKey: 'spell_emerald', category: 'spell_theme', primary: '#4ade80', secondary: '#dcfce7', glow: '#15803d' },
  spell_eclipse: { visualKey: 'spell_eclipse', category: 'spell_theme', primary: '#c084fc', secondary: '#f3e8ff', glow: '#7e22ce' },

  // Fusion Themes (recolor & add sparkle halo to fused spells)
  fusion_supernova: { visualKey: 'fusion_supernova', category: 'fusion_theme', primary: '#fbbf24', secondary: '#fef9c3', glow: '#ea580c' },
  fusion_prism: { visualKey: 'fusion_prism', category: 'fusion_theme', primary: '#38bdf8', secondary: '#f0abfc', glow: '#818cf8' },
  fusion_abyssal: { visualKey: 'fusion_abyssal', category: 'fusion_theme', primary: '#f43f5e', secondary: '#f3d078', glow: '#9333ea' },

  // Trails
  trail_ash: { visualKey: 'trail_ash', category: 'trail', primary: '#fb923c', secondary: '#fed7aa', glow: '#9a3412' },
  trail_void: { visualKey: 'trail_void', category: 'trail', primary: '#a855f7', secondary: '#f3e8ff', glow: '#581c87' },
  trail_starlight: { visualKey: 'trail_starlight', category: 'trail', primary: '#fde047', secondary: '#ffffff', glow: '#38bdf8' },

  // Spawn FX (Surgimento na Partida)
  spawn_ember: { visualKey: 'spawn_ember', category: 'spawn_fx', primary: '#f97316', secondary: '#fef08a', glow: '#b91c1c' },
  spawn_storm: { visualKey: 'spawn_storm', category: 'spawn_fx', primary: '#38bdf8', secondary: '#f0f9ff', glow: '#1d4ed8' },
  spawn_void: { visualKey: 'spawn_void', category: 'spawn_fx', primary: '#a855f7', secondary: '#f3e8ff', glow: '#581c87' },
  spawn_solar: { visualKey: 'spawn_solar', category: 'spawn_fx', primary: '#fde047', secondary: '#ffffff', glow: '#d97706' },

  // Death FX (Morte de Monstros)
  death_ember: { visualKey: 'death_ember', category: 'death_fx', primary: '#fb923c', secondary: '#fde047', glow: '#c2410c' },
  death_frost: { visualKey: 'death_frost', category: 'death_fx', primary: '#7dd3fc', secondary: '#f0f9ff', glow: '#0369a1' },
  death_soul: { visualKey: 'death_soul', category: 'death_fx', primary: '#4ade80', secondary: '#dcfce7', glow: '#15803d' },
  death_eclipse: { visualKey: 'death_eclipse', category: 'death_fx', primary: '#c084fc', secondary: '#f3d078', glow: '#6b21a8' },

  // Level-up FX (Subida de Nível)
  levelup_crimson: { visualKey: 'levelup_crimson', category: 'levelup_fx', primary: '#ef4444', secondary: '#fecaca', glow: '#991b1b' },
  levelup_emerald: { visualKey: 'levelup_emerald', category: 'levelup_fx', primary: '#4ade80', secondary: '#dcfce7', glow: '#166534' },
  levelup_astral: { visualKey: 'levelup_astral', category: 'levelup_fx', primary: '#38bdf8', secondary: '#c084fc', glow: '#1e3a8a' },
  levelup_seraphic: { visualKey: 'levelup_seraphic', category: 'levelup_fx', primary: '#fef08a', secondary: '#ffffff', glow: '#d97706' },

  // Crit FX (Golpes Críticos)
  crit_crimson: { visualKey: 'crit_crimson', category: 'crit_fx', primary: '#fb7185', secondary: '#ffe4e6', glow: '#be123c' },
  crit_cyan: { visualKey: 'crit_cyan', category: 'crit_fx', primary: '#67e8f9', secondary: '#ecfeff', glow: '#0e7490' },
  crit_eclipse: { visualKey: 'crit_eclipse', category: 'crit_fx', primary: '#facc15', secondary: '#c084fc', glow: '#6b21a8' },

  // Frames & Portals
  frame_obsidian: { visualKey: 'frame_obsidian', category: 'frame', primary: '#f3d078', secondary: '#1c1917', glow: '#c89d54' },
  frame_crimson: { visualKey: 'frame_crimson', category: 'frame', primary: '#e11d48', secondary: '#4f1412', glow: '#fda4af' },
  portal_blood: { visualKey: 'portal_blood', category: 'portal', primary: '#f43f5e', secondary: '#f3d078', glow: '#881337' },
};

export interface ConsumableDefinition {
  itemId: string;
  namePt: string;
  shortEffectPt: string;
  accentColor: string;
}

export const CONSUMABLE_DEFS: Record<string, ConsumableDefinition> = {
  cons_crimson_elixir: {
    itemId: 'cons_crimson_elixir',
    namePt: 'Elixir Carmesim',
    shortEffectPt: 'Cura 100% HP +25% HP Máx',
    accentColor: '#ef4444',
  },
  cons_magnet_scroll: {
    itemId: 'cons_magnet_scroll',
    namePt: 'Pergaminho do Ímã',
    shortEffectPt: '+60% Raio de Coleta',
    accentColor: '#38bdf8',
  },
  cons_arcane_surge: {
    itemId: 'cons_arcane_surge',
    namePt: 'Essência do Surto Arcano',
    shortEffectPt: '+18% Dano & -10% Recarga',
    accentColor: '#a855f7',
  },
  cons_aegis_talisman: {
    itemId: 'cons_aegis_talisman',
    namePt: 'Talismã da Égide',
    shortEffectPt: '+80 Escudo & +8 Armadura',
    accentColor: '#7dd3fc',
  },
  cons_swift_feather: {
    itemId: 'cons_swift_feather',
    namePt: 'Pena da Ventania',
    shortEffectPt: '+16% Velocidade & +8% Evasão',
    accentColor: '#4ade80',
  },
  cons_shard_elixir: {
    itemId: 'cons_shard_elixir',
    namePt: 'Tônico de Fragmentos',
    shortEffectPt: '+35% Fragmentos na partida',
    accentColor: '#f3d078',
  },
};

export const OFFICIAL_CONSUMABLE_IDS = Object.keys(CONSUMABLE_DEFS);

export function resolveCosmeticPalette(visualKey?: string | null): CosmeticVisualPalette | null {
  if (!visualKey) return null;
  return COSMETIC_PALETTES[visualKey] || null;
}

export interface EquippedInventoryItemInput {
  itemId: string;
  category: string;
  equipped: boolean;
  namePt: string;
  accentColor: string;
  visualKey: string;
}

export function buildActiveCosmeticLoadout(
  items: EquippedInventoryItemInput[]
): ActiveCosmeticLoadout {
  const loadout: ActiveCosmeticLoadout = {};
  for (const item of items) {
    if (!item.equipped) continue;
    const palette = resolveCosmeticPalette(item.visualKey);
    switch (item.category) {
      case 'aura':
        loadout.aura = palette;
        break;
      case 'class_skin':
        loadout.classSkin = palette;
        break;
      case 'spell_theme':
        loadout.spellTheme = palette;
        break;
      case 'fusion_theme':
        loadout.fusionTheme = palette;
        break;
      case 'trail':
        loadout.trail = palette;
        break;
      case 'spawn_fx':
        loadout.spawnFx = palette;
        break;
      case 'death_fx':
        loadout.deathFx = palette;
        break;
      case 'levelup_fx':
        loadout.levelupFx = palette;
        break;
      case 'crit_fx':
        loadout.critFx = palette;
        break;
      case 'frame':
        loadout.frame = palette;
        break;
      case 'portal':
        loadout.portal = palette;
        break;
      case 'title':
        loadout.title = {
          itemId: item.itemId,
          namePt: item.namePt.replace(/^Título:\s*/i, ''),
          accentColor: item.accentColor || '#f3d078',
        };
        break;
      default:
        break;
    }
  }
  return loadout;
}

export const CATEGORY_LABELS_PT: Record<string, string> = {
  aura: 'Aura',
  class_skin: 'Classe',
  spell_theme: 'Magias',
  fusion_theme: 'Fusões',
  trail: 'Rastro',
  spawn_fx: 'Surgimento',
  death_fx: 'Morte',
  levelup_fx: 'Nível',
  crit_fx: 'Críticos',
  frame: 'Moldura',
  title: 'Título',
  portal: 'Portal',
  consumable: 'Consumível',
};
