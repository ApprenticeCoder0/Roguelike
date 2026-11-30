import React from 'react';

export type PixelIconState = 'default' | 'active' | 'disabled';

interface IconProps {
  className?: string;
  color?: string;
  state?: PixelIconState;
}

/**
 * 32x32 Artisanal Abyssal Grimoire Crest Emblem
 * Winged basalt-and-bronze tome housing the awakened crimson eye & crown rune
 */
export const AbyssalCrestEmblem: React.FC<{ className?: string }> = ({
  className = 'w-16 h-16',
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={`pixel-crisp shrink-0 ${className}`}
  >
    {/* Crown spires */}
    <rect x="14" y="1" width="4" height="1" fill="#f3d078" />
    <rect x="12" y="2" width="8" height="2" fill="#c89d54" />
    <rect x="15" y="2" width="2" height="2" fill="#fff5e4" />
    <rect x="10" y="4" width="12" height="1" fill="#8c6626" />

    {/* Swept bronze-iron wings */}
    <rect x="2" y="8" width="5" height="2" fill="#8c6626" />
    <rect x="25" y="8" width="5" height="2" fill="#8c6626" />
    <rect x="1" y="10" width="6" height="2" fill="#c89d54" />
    <rect x="25" y="10" width="6" height="2" fill="#c89d54" />
    <rect x="3" y="12" width="4" height="2" fill="#8c6626" />
    <rect x="25" y="12" width="4" height="2" fill="#8c6626" />
    <rect x="4" y="14" width="3" height="2" fill="#594328" />
    <rect x="25" y="14" width="3" height="2" fill="#594328" />

    {/* Outer iron-and-obsidian tome silhouette */}
    <rect x="7" y="5" width="18" height="21" fill="#090705" />
    <rect x="8" y="6" width="16" height="19" fill="#4d3b2d" />
    <rect x="9" y="7" width="14" height="17" fill="#211914" />

    {/* Open aged parchment pages */}
    <rect x="10" y="8" width="5" height="14" fill="#e8dcc8" />
    <rect x="17" y="8" width="5" height="14" fill="#d4c3aa" />
    <rect x="11" y="10" width="3" height="1" fill="#9e8f7a" />
    <rect x="18" y="10" width="3" height="1" fill="#857460" />
    <rect x="11" y="19" width="3" height="1" fill="#9e8f7a" />
    <rect x="18" y="19" width="3" height="1" fill="#857460" />

    {/* Central bronze spine */}
    <rect x="15" y="6" width="2" height="19" fill="#8c6626" />
    <rect x="15" y="8" width="2" height="15" fill="#c89d54" />

    {/* Crimson Abyssal Eye Seal */}
    <rect x="12" y="12" width="8" height="6" fill="#090705" />
    <rect x="13" y="11" width="6" height="8" fill="#5c1916" />
    <rect x="11" y="13" width="10" height="4" fill="#8f2622" />
    <rect x="13" y="13" width="6" height="4" fill="#c43c35" />
    <rect x="15" y="13" width="2" height="4" fill="#f3d078" />
    <rect x="15" y="14" width="2" height="2" fill="#fff8eb" />

    {/* Riveted gold corner clasps */}
    <rect x="8" y="6" width="3" height="2" fill="#f3d078" />
    <rect x="21" y="6" width="3" height="2" fill="#f3d078" />
    <rect x="8" y="23" width="3" height="2" fill="#c89d54" />
    <rect x="21" y="23" width="3" height="2" fill="#c89d54" />

    {/* Hanging crimson bookmark & pendant */}
    <rect x="15" y="26" width="2" height="3" fill="#c89d54" />
    <rect x="14" y="29" width="4" height="2" fill="#8f2622" />
    <rect x="15" y="29" width="2" height="1" fill="#f3d078" />
  </svg>
);

/**
 * 20x20 Expedition Portal Keyhole Seal for ENTER THE ABYSS
 */
export const PixelGateSigilIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 20 20" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="5" y="2" width="10" height="16" fill="#1f0706" />
    <rect x="6" y="1" width="8" height="1" fill="#c89d54" />
    <rect x="4" y="3" width="2" height="14" fill="#8c6626" />
    <rect x="14" y="3" width="2" height="14" fill="#8c6626" />
    <rect x="6" y="3" width="8" height="14" fill="#4f1412" />
    <rect x="7" y="4" width="6" height="12" fill="#8f2622" />
    <rect x="8" y="6" width="4" height="4" fill="#f3d078" />
    <rect x="9" y="7" width="2" height="2" fill="#fff8eb" />
    <rect x="9" y="10" width="2" height="5" fill="#f3d078" />
    <rect x="3" y="17" width="14" height="2" fill="#c89d54" />
  </svg>
);

/**
 * 18x18 Soul Chalice / Vessel Emblem for VESSEL & CLASS
 */
export const PixelSoulVesselIcon: React.FC<IconProps> = ({
  className = 'w-5 h-5',
  color = '#7ac78f',
}) => (
  <svg viewBox="0 0 18 18" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    {/* Soul flame above vessel */}
    <rect x="8" y="1" width="2" height="2" fill="#fff8eb" />
    <rect x="7" y="3" width="4" height="2" fill={color} />
    <rect x="6" y="4" width="6" height="2" fill={color} />
    {/* Vessel bowl & collar */}
    <rect x="4" y="6" width="10" height="2" fill="#090705" />
    <rect x="5" y="6" width="8" height="1" fill="#f3d078" />
    <rect x="5" y="7" width="8" height="4" fill="#4d3b2d" />
    <rect x="6" y="8" width="6" height="2" fill={color} />
    {/* Stem & pedestal */}
    <rect x="7" y="11" width="4" height="3" fill="#c89d54" />
    <rect x="5" y="14" width="8" height="2" fill="#8c6626" />
    <rect x="6" y="14" width="6" height="1" fill="#f3d078" />
  </svg>
);

export const PixelSwordIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="11" y="2" width="3" height="1" fill="#f3d078" />
    <rect x="12" y="2" width="2" height="3" fill="#e8dcc8" />
    <rect x="10" y="4" width="2" height="2" fill="#e8dcc8" />
    <rect x="8" y="6" width="2" height="2" fill="#c4b59e" />
    <rect x="6" y="8" width="2" height="2" fill="#c4b59e" />
    <rect x="3" y="8" width="2" height="2" fill="#c89d54" />
    <rect x="6" y="11" width="2" height="2" fill="#c89d54" />
    <rect x="4" y="9" width="3" height="3" fill="#f3d078" />
    <rect x="2" y="12" width="2" height="2" fill="#8f2622" />
  </svg>
);

export const PixelTrophyIcon: React.FC<{ className?: string; unlocked?: boolean }> = ({
  className = 'w-5 h-5',
  unlocked = true,
}) => {
  const gold = unlocked ? '#f3d078' : '#a39382';
  const bronze = unlocked ? '#c89d54' : '#6e5644';
  const gem = unlocked ? '#4e9a67' : '#3d2e24';
  return (
    <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
      <rect x="4" y="2" width="8" height="2" fill={gold} />
      <rect x="2" y="3" width="2" height="4" fill={bronze} />
      <rect x="12" y="3" width="2" height="4" fill={bronze} />
      <rect x="4" y="4" width="8" height="4" fill={gold} />
      <rect x="7" y="5" width="2" height="2" fill={gem} />
      <rect x="5" y="8" width="6" height="2" fill={bronze} />
      <rect x="7" y="10" width="2" height="2" fill={gold} />
      <rect x="4" y="12" width="8" height="2" fill={bronze} />
    </svg>
  );
};

export const PixelGrimoireIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="2" y="2" width="12" height="12" fill="#090705" />
    <rect x="3" y="2" width="10" height="12" fill="#4d3b2d" />
    <rect x="5" y="3" width="7" height="10" fill="#1c1510" />
    <rect x="3" y="2" width="2" height="12" fill="#8c6626" />
    <rect x="7" y="5" width="3" height="4" fill="#4e9a67" />
    <rect x="8" y="6" width="1" height="2" fill="#f3d078" />
    <rect x="11" y="3" width="2" height="2" fill="#f3d078" />
    <rect x="11" y="11" width="2" height="2" fill="#f3d078" />
    <rect x="8" y="13" width="2" height="2" fill="#8f2622" />
  </svg>
);

export const PixelGearIcon: React.FC<IconProps> = ({
  className = 'w-5 h-5',
  state = 'default',
}) => {
  const rim = state === 'disabled' ? '#6e5644' : '#c89d54';
  const teeth = state === 'disabled' ? '#4d3b2d' : '#8c6626';
  const core = state === 'disabled' ? '#6e5644' : '#f3d078';
  return (
    <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
      <rect x="7" y="1" width="2" height="2" fill={rim} />
      <rect x="7" y="13" width="2" height="2" fill={rim} />
      <rect x="1" y="7" width="2" height="2" fill={rim} />
      <rect x="13" y="7" width="2" height="2" fill={rim} />
      <rect x="3" y="3" width="2" height="2" fill={teeth} />
      <rect x="11" y="3" width="2" height="2" fill={teeth} />
      <rect x="3" y="11" width="2" height="2" fill={teeth} />
      <rect x="11" y="11" width="2" height="2" fill={teeth} />
      <rect x="4" y="4" width="8" height="8" fill={rim} />
      <rect x="6" y="6" width="4" height="4" fill="#15100d" />
      <rect x="7" y="7" width="2" height="2" fill={core} />
    </svg>
  );
};

export const PixelWaxSealDiamond: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#f3d078',
}) => (
  <svg viewBox="0 0 12 12" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="5" y="1" width="2" height="10" fill={color} />
    <rect x="1" y="5" width="10" height="2" fill={color} />
    <rect x="3" y="3" width="6" height="6" fill={color} />
    <rect x="5" y="5" width="2" height="2" fill="#360b09" />
  </svg>
);

export const PixelChevronIcon: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-3.5 h-3.5',
  color = '#c89d54',
}) => (
  <svg viewBox="0 0 12 12" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="3" y="2" width="2" height="2" fill={color} />
    <rect x="5" y="4" width="2" height="4" fill={color} />
    <rect x="7" y="5" width="2" height="2" fill="#f3d078" />
    <rect x="3" y="8" width="2" height="2" fill={color} />
  </svg>
);

export const PixelLockIcon: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#c43c35',
}) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="5" y="2" width="6" height="2" fill="#9e8f7a" />
    <rect x="4" y="4" width="2" height="3" fill="#9e8f7a" />
    <rect x="10" y="4" width="2" height="3" fill="#9e8f7a" />
    <rect x="3" y="7" width="10" height="7" fill="#090705" />
    <rect x="4" y="8" width="8" height="5" fill={color} />
    <rect x="7" y="9" width="2" height="3" fill="#090705" />
  </svg>
);

export const PixelAudioIcon: React.FC<{ className?: string; muted?: boolean }> = ({
  className = 'w-4 h-4',
  muted = false,
}) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="2" y="6" width="3" height="4" fill={muted ? '#9e8f7a' : '#c89d54'} />
    <rect x="5" y="4" width="2" height="8" fill={muted ? '#9e8f7a' : '#f3d078'} />
    <rect x="7" y="2" width="2" height="12" fill={muted ? '#6e5644' : '#f3d078'} />
    {muted ? (
      <>
        <rect x="10" y="5" width="2" height="2" fill="#c43c35" />
        <rect x="13" y="5" width="2" height="2" fill="#c43c35" />
        <rect x="11" y="7" width="3" height="2" fill="#e05b54" />
        <rect x="10" y="9" width="2" height="2" fill="#c43c35" />
        <rect x="13" y="9" width="2" height="2" fill="#c43c35" />
      </>
    ) : (
      <>
        <rect x="11" y="5" width="1" height="6" fill="#7ac78f" />
        <rect x="13" y="3" width="1" height="10" fill="#7ac78f" />
      </>
    )}
  </svg>
);

export const PixelShardIcon: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#c084fc',
}) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="7" y="1" width="2" height="2" fill="#fff5e4" />
    <rect x="5" y="3" width="6" height="3" fill={color} />
    <rect x="4" y="6" width="8" height="4" fill={color} />
    <rect x="6" y="4" width="2" height="4" fill="#f3e8ff" />
    <rect x="5" y="10" width="6" height="3" fill="#7c4d99" />
    <rect x="7" y="13" width="2" height="2" fill="#581c87" />
  </svg>
);

export const PixelSkullIcon: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#e8dcc8',
}) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="4" y="2" width="8" height="2" fill={color} />
    <rect x="3" y="4" width="10" height="6" fill={color} />
    <rect x="4" y="6" width="3" height="2" fill="#8f2622" />
    <rect x="9" y="6" width="3" height="2" fill="#8f2622" />
    <rect x="7" y="8" width="2" height="2" fill="#090705" />
    <rect x="5" y="10" width="6" height="3" fill="#c4b59e" />
    <rect x="6" y="11" width="1" height="2" fill="#090705" />
    <rect x="9" y="11" width="1" height="2" fill="#090705" />
  </svg>
);

export const PixelChestIcon: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#f3d078',
}) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="2" y="3" width="12" height="10" fill="#090705" />
    <rect x="3" y="4" width="10" height="3" fill="#8c6626" />
    <rect x="3" y="7" width="10" height="1" fill={color} />
    <rect x="3" y="8" width="10" height="4" fill="#593a1e" />
    <rect x="7" y="6" width="2" height="4" fill={color} />
    <rect x="4" y="4" width="2" height="8" fill="#c89d54" />
    <rect x="10" y="4" width="2" height="8" fill="#c89d54" />
  </svg>
);

export const PixelCrownIcon: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#f3d078',
}) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="2" y="4" width="2" height="6" fill={color} />
    <rect x="7" y="2" width="2" height="8" fill={color} />
    <rect x="12" y="4" width="2" height="6" fill={color} />
    <rect x="4" y="6" width="3" height="4" fill="#c89d54" />
    <rect x="9" y="6" width="3" height="4" fill="#c89d54" />
    <rect x="2" y="10" width="12" height="3" fill={color} />
    <rect x="7" y="10" width="2" height="2" fill="#8f2622" />
  </svg>
);

export const PixelClockIcon: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#c89d54',
}) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="5" y="1" width="6" height="2" fill={color} />
    <rect x="3" y="3" width="10" height="10" fill={color} />
    <rect x="4" y="4" width="8" height="8" fill="#120d0a" />
    <rect x="7" y="5" width="2" height="4" fill="#f3d078" />
    <rect x="7" y="7" width="4" height="2" fill="#e8dcc8" />
  </svg>
);

export const PixelPadIcon: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#c89d54',
}) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="2" y="4" width="12" height="8" fill="#090705" />
    <rect x="3" y="5" width="10" height="6" fill="#362920" />
    <rect x="4" y="7" width="3" height="2" fill={color} />
    <rect x="5" y="6" width="1" height="4" fill={color} />
    <rect x="10" y="6" width="2" height="2" fill="#7ac78f" />
    <rect x="9" y="8" width="2" height="2" fill="#c43c35" />
  </svg>
);

export const PixelHammerIcon: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#f3d078',
}) => (
  <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
    <rect x="3" y="2" width="8" height="4" fill={color} />
    <rect x="2" y="3" width="2" height="2" fill="#8c6626" />
    <rect x="10" y="3" width="2" height="2" fill="#fff5e4" />
    <rect x="6" y="6" width="2" height="8" fill="#8f2622" />
    <rect x="5" y="13" width="4" height="2" fill="#c89d54" />
  </svg>
);

export const PixelAuthSigilIcon: React.FC<{
  className?: string;
  authorized?: boolean;
  connected?: boolean;
}> = ({ className = 'w-4 h-4', authorized = false, connected = false }) => {
  const rim = authorized ? '#7ac78f' : connected ? '#c89d54' : '#8c6626';
  const core = authorized ? '#f3d078' : connected ? '#e8dcc8' : '#c89d54';
  return (
    <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
      <rect x="3" y="2" width="10" height="8" fill="#090705" />
      <rect x="4" y="3" width="8" height="6" fill={rim} />
      <rect x="5" y="4" width="6" height="5" fill="#17120e" />
      <rect x="7" y="5" width="2" height="3" fill={core} />
      <rect x="5" y="10" width="6" height="3" fill={rim} />
      <rect x="7" y="13" width="2" height="2" fill={core} />
    </svg>
  );
};

/**
 * Unified 16-bit Spell / Stat / Element Glyph Mapper
 * Used in Bound Vessel, LevelUpModal, Encyclopedia, and Admin modals
 */
export const PixelSpellGlyph: React.FC<{
  kind?: string;
  color?: string;
  className?: string;
}> = ({ kind = 'arcane', color, className = 'w-6 h-6' }) => {
  const k = (kind || 'arcane').toLowerCase();

  if (k.includes('fire') || k.includes('flame') || k.includes('meteor') || k.includes('inferno')) {
    const c = color || '#f97316';
    return (
      <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
        <rect x="7" y="1" width="2" height="3" fill="#fff5e4" />
        <rect x="5" y="4" width="6" height="3" fill="#f3d078" />
        <rect x="4" y="6" width="8" height="5" fill={c} />
        <rect x="5" y="11" width="6" height="3" fill="#8f2622" />
        <rect x="7" y="8" width="2" height="4" fill="#fff5e4" />
      </svg>
    );
  }

  if (k.includes('frost') || k.includes('snow') || k.includes('ice') || k.includes('glacial')) {
    const c = color || '#7dd3fc';
    return (
      <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
        <rect x="7" y="1" width="2" height="14" fill={c} />
        <rect x="1" y="7" width="14" height="2" fill={c} />
        <rect x="3" y="3" width="2" height="2" fill="#e0f2fe" />
        <rect x="11" y="3" width="2" height="2" fill="#e0f2fe" />
        <rect x="3" y="11" width="2" height="2" fill="#e0f2fe" />
        <rect x="11" y="11" width="2" height="2" fill="#e0f2fe" />
        <rect x="6" y="6" width="4" height="4" fill="#fff8eb" />
      </svg>
    );
  }

  if (k.includes('zap') || k.includes('electric') || k.includes('thunder') || k.includes('chain')) {
    const c = color || '#f3d078';
    return (
      <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
        <rect x="8" y="1" width="4" height="3" fill={c} />
        <rect x="6" y="4" width="4" height="3" fill={c} />
        <rect x="4" y="7" width="8" height="2" fill="#fff8eb" />
        <rect x="7" y="9" width="4" height="3" fill={c} />
        <rect x="5" y="12" width="3" height="3" fill="#d98a4e" />
      </svg>
    );
  }

  if (k.includes('wind') || k.includes('cyclone') || k.includes('tempest')) {
    const c = color || '#7ac78f';
    return (
      <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
        <rect x="3" y="3" width="10" height="2" fill={c} />
        <rect x="2" y="6" width="9" height="2" fill="#e8dcc8" />
        <rect x="5" y="9" width="8" height="2" fill={c} />
        <rect x="6" y="12" width="4" height="2" fill="#4e9a67" />
      </svg>
    );
  }

  if (k.includes('heart') || k.includes('vital')) {
    const c = color || '#4e9a67';
    return (
      <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
        <rect x="3" y="3" width="4" height="3" fill={c} />
        <rect x="9" y="3" width="4" height="3" fill={c} />
        <rect x="2" y="5" width="12" height="4" fill={c} />
        <rect x="4" y="9" width="8" height="2" fill="#7ac78f" />
        <rect x="6" y="11" width="4" height="2" fill="#7ac78f" />
        <rect x="7" y="13" width="2" height="1" fill="#e8dcc8" />
      </svg>
    );
  }

  if (k.includes('shield') || k.includes('aegis') || k.includes('ward')) {
    const c = color || '#7dd3fc';
    return (
      <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
        <rect x="3" y="2" width="10" height="7" fill="#c89d54" />
        <rect x="4" y="3" width="8" height="5" fill={c} />
        <rect x="4" y="9" width="8" height="3" fill="#8c6626" />
        <rect x="6" y="12" width="4" height="2" fill="#c89d54" />
        <rect x="7" y="4" width="2" height="6" fill="#fff8eb" />
      </svg>
    );
  }

  if (k.includes('sword') || k.includes('blade') || k.includes('crosshair') || k.includes('snipe')) {
    return <PixelSwordIcon className={className} />;
  }

  if (k.includes('skull') || k.includes('undead') || k.includes('necrotic')) {
    return <PixelSkullIcon className={className} color={color || '#9ee6d4'} />;
  }

  if (k.includes('clock') || k.includes('chronos')) {
    const c = color || '#38bdf8';
    return (
      <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
        <rect x="4" y="2" width="8" height="12" fill="#c89d54" />
        <rect x="2" y="4" width="12" height="8" fill="#c89d54" />
        <rect x="4" y="4" width="8" height="8" fill="#120d0a" />
        <rect x="7" y="5" width="2" height="4" fill={c} />
        <rect x="7" y="7" width="4" height="2" fill="#f3d078" />
      </svg>
    );
  }

  if (k.includes('orbit') || k.includes('satellite') || k.includes('gravity') || k.includes('disc')) {
    const c = color || '#d9a441';
    return (
      <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
        <rect x="6" y="6" width="4" height="4" fill={c} />
        <rect x="2" y="3" width="3" height="3" fill="#c084fc" />
        <rect x="11" y="10" width="3" height="3" fill="#c084fc" />
        <rect x="5" y="2" width="6" height="1" fill="#4d3b2d" />
        <rect x="5" y="13" width="6" height="1" fill="#4d3b2d" />
      </svg>
    );
  }

  if (k.includes('crown')) {
    return <PixelCrownIcon className={className} color={color || '#f3d078'} />;
  }

  if (k.includes('magnet')) {
    return <PixelShardIcon className={className} color={color || '#34d399'} />;
  }

  // Default Arcane Bolt / Star Rune
  const c = color || '#93c5fd';
  return (
    <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true" className={`pixel-crisp shrink-0 ${className}`}>
      <rect x="7" y="1" width="2" height="14" fill={c} />
      <rect x="1" y="7" width="14" height="2" fill={c} />
      <rect x="4" y="4" width="8" height="8" fill="#38bdf8" />
      <rect x="6" y="6" width="4" height="4" fill="#fff8eb" />
    </svg>
  );
};
