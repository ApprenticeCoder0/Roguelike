import React from 'react';
import { sound, type UiTickKind } from '../../game/audio';
import {
  AbyssalCrestEmblem,
  PixelAudioIcon,
  PixelAuthSigilIcon,
  PixelChevronIcon,
  PixelChestIcon,
  PixelClockIcon,
  PixelCrownIcon,
  PixelGateSigilIcon,
  PixelGearIcon,
  PixelGrimoireIcon,
  PixelHammerIcon,
  PixelLockIcon,
  PixelPadIcon,
  PixelShardIcon,
  PixelSkullIcon,
  PixelSoulVesselIcon,
  PixelSpellGlyph,
  PixelSwordIcon,
  PixelTrophyIcon,
  PixelWaxSealDiamond,
} from './AbyssalIcons';

export {
  AbyssalCrestEmblem,
  PixelAudioIcon,
  PixelAuthSigilIcon,
  PixelChevronIcon,
  PixelChestIcon,
  PixelClockIcon,
  PixelCrownIcon,
  PixelGateSigilIcon,
  PixelGearIcon,
  PixelGrimoireIcon,
  PixelHammerIcon,
  PixelLockIcon,
  PixelPadIcon,
  PixelShardIcon,
  PixelSkullIcon,
  PixelSoulVesselIcon,
  PixelSpellGlyph,
  PixelSwordIcon,
  PixelTrophyIcon,
  PixelWaxSealDiamond,
};

export function triggerUiTick(kind: UiTickKind = 'select') {
  sound.playUiTick(kind);
}

/* ================= ORNAMENTAL DIVIDERS & CORNER BRACKETS ================= */

export const PixelCornerBrackets: React.FC<{ tone?: 'gold' | 'crimson' | 'iron' }> = ({
  tone = 'gold',
}) => {
  const outer = tone === 'crimson' ? '#b83630' : tone === 'iron' ? '#6e5644' : '#f3d078';
  const inner = tone === 'crimson' ? '#5c1916' : tone === 'iron' ? '#362920' : '#8c6626';
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 left-1 w-2.5 h-2.5 border-t-2 border-l-2"
        style={{ borderColor: outer, boxShadow: `inset 2px 2px 0 ${inner}` }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 right-1 w-2.5 h-2.5 border-t-2 border-r-2"
        style={{ borderColor: outer, boxShadow: `inset -2px 2px 0 ${inner}` }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 left-1 w-2.5 h-2.5 border-b-2 border-l-2"
        style={{ borderColor: outer, boxShadow: `inset 2px -2px 0 ${inner}` }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 right-1 w-2.5 h-2.5 border-b-2 border-r-2"
        style={{ borderColor: outer, boxShadow: `inset -2px -2px 0 ${inner}` }}
      />
    </>
  );
};

export const OrnamentalDivider: React.FC<{
  label?: string;
  className?: string;
  tone?: 'gold' | 'crimson';
}> = ({ label, className = '', tone = 'gold' }) => {
  const lineBg = tone === 'crimson' ? 'bg-[#5c1916]' : 'bg-[#4d3b2d]';
  const accent = tone === 'crimson' ? '#b83630' : '#c89d54';
  return (
    <div className={`flex items-center gap-2.5 w-full ${className}`} aria-hidden={!label}>
      <span className="w-2 h-1 bg-[#8c6626] shrink-0" />
      <span className="w-1.5 h-1.5 shrink-0" style={{ backgroundColor: accent }} />
      <span className={`h-[2px] flex-1 ${lineBg}`} />
      {label ? (
        <span className="font-pixel-ui text-[11px] sm:text-xs text-[#d9b977] tracking-wider shrink-0">
          {label}
        </span>
      ) : (
        <PixelWaxSealDiamond className="w-3 h-3" color={accent} />
      )}
      <span className={`h-[2px] flex-1 ${lineBg}`} />
      <span className="w-1.5 h-1.5 shrink-0" style={{ backgroundColor: accent }} />
      <span className="w-2 h-1 bg-[#8c6626] shrink-0" />
    </div>
  );
};

/* ================= GRIMOIRE STRUCTURAL CONTAINERS ================= */

interface GrimoireFolioProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  maxWidthClass?: string;
  variant?: 'gold' | 'crimson';
  zIndexClass?: string;
  testId?: string;
  children: React.ReactNode;
}

export const GrimoireFolio: React.FC<GrimoireFolioProps> = ({
  title,
  subtitle,
  icon,
  headerRight,
  footer,
  onClose,
  closeLabel = 'Fechar',
  maxWidthClass = 'max-w-4xl',
  variant = 'gold',
  zIndexClass = 'z-50',
  testId,
  children,
}) => {
  const isCrimson = variant === 'crimson';
  return (
    <div
      data-testid={testId}
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center safe-modal-backdrop sm:p-4 bg-[#070504]/90 select-none overflow-hidden`}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full max-w-full ${maxWidthClass} ${
          isCrimson ? 'grimoire-folio-crimson' : 'grimoire-folio'
        } p-2.5 sm:p-5 flex flex-col max-h-full min-h-0 overflow-x-hidden overflow-y-hidden`}
      >
        <PixelCornerBrackets tone={variant} />

        {/* Engraved Folio Spine Header (Fixed Top Zone) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 sm:pb-2.5 sm:mb-3 shrink-0 border-b-2 border-[#33271e]">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 basis-[180px]">
            {icon && (
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-[#0b0806] border-2 border-[#8c6626] flex items-center justify-center shrink-0 grimoire-chamfer-sm">
                {icon}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h2
                className="font-pixel-display text-[11px] sm:text-sm text-[#f3d078] leading-snug break-words"
                style={{ textShadow: '2px 2px 0 #1f0807' }}
              >
                {title}
              </h2>
              {subtitle && (
                <div className="font-pixel text-sm sm:text-lg text-[#c7b8a0] leading-tight mt-0.5 break-words landscape-compact-hide">
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 shrink-0 ml-auto max-w-full">
            {headerRight}
            {onClose && (
              <button
                type="button"
                onClick={() => {
                  triggerUiTick('cancel');
                  onClose();
                }}
                aria-label={closeLabel}
                className="min-w-[40px] min-h-[40px] sm:w-9 sm:h-9 sm:min-w-0 sm:min-h-0 bg-[#4f1412] border-2 border-[#c89d54] text-[#fff8eb] hover:bg-[#82221e] hover:border-[#f3d078] font-pixel-ui text-sm font-bold flex items-center justify-center cursor-pointer transition-colors shrink-0"
                style={{ boxShadow: 'inset 0 2px 0 #82221e, 0 3px 0 #050403' }}
              >
                X
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Middle Zone supplied by modal */}
        {children}

        {/* Optional Fixed Footer Zone */}
        {footer && (
          <div className="shrink-0 pt-2.5 mt-2 border-t-2 border-[#33271e]">{footer}</div>
        )}
      </div>
    </div>
  );
};

/* ================= BOOKMARK TABS (PHYSICAL GRIMOIRE INDEX TABS) ================= */

export interface GrimoireTabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

interface GrimoireTabNavProps<T extends string> {
  items: GrimoireTabItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function GrimoireTabNav<T extends string>({
  items,
  activeId,
  onSelect,
  ariaLabel = 'Navegação do Grimório',
  className = '',
}: GrimoireTabNavProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex flex-wrap items-end gap-1 sm:gap-2 border-b-2 border-[#6b502a] pb-0 mb-2 sm:mb-3 shrink-0 max-w-full ${className}`}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            type="button"
            key={item.id}
            role="tab"
            aria-selected={active}
            onClick={() => {
              if (!active) triggerUiTick('tab');
              onSelect(item.id);
            }}
            className={`relative max-w-full min-w-0 min-h-[36px] px-2.5 sm:px-3 py-1.5 border-t-2 border-x-2 font-pixel-ui text-[10px] sm:text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
              active
                ? 'bg-[#2a1711] border-[#c89d54] text-[#f3d078] -mb-[2px] pb-2'
                : 'bg-[#120d0a] border-[#3d2e24] text-[#9e8f7a] hover:text-[#e8dcc8] hover:border-[#8c6626]'
            }`}
            style={
              active
                ? { boxShadow: 'inset 0 3px 0 #8f2622' }
                : { boxShadow: 'inset 0 2px 0 #1e1611' }
            }
          >
            {active && (
              <span aria-hidden="true" className="w-1.5 h-1.5 bg-[#f3d078] shrink-0" />
            )}
            {item.icon && <span className="shrink-0">{item.icon}</span>}
            <span className="truncate">{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={`px-1.5 py-0 text-[10px] tabular-nums border shrink-0 ${
                  active
                    ? 'bg-[#4f1412] border-[#c89d54] text-[#fff5e4]'
                    : 'bg-[#0b0806] border-[#33271e] text-[#c7b8a0]'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ================= MECHANICAL BRASS & ASTROLABE INSTRUMENT SWITCH ================= */

interface ArcaneSealSwitchProps {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  activeText?: string;
  inactiveText?: string;
  accent?: 'emerald' | 'gold' | 'crimson';
  ariaLabel?: string;
}

export const ArcaneSealSwitch: React.FC<ArcaneSealSwitchProps> = ({
  label,
  description,
  checked,
  onToggle,
  icon,
  activeText = 'Ativo',
  inactiveText = 'Inativo',
  accent = 'emerald',
  ariaLabel,
}) => {
  const accentColor =
    accent === 'gold' ? '#f3d078' : accent === 'crimson' ? '#c43c35' : '#7ac78f';
  const trackBg =
    checked && accent === 'crimson'
      ? '#4f1412'
      : checked && accent === 'gold'
      ? '#3d2e16'
      : checked
      ? '#143320'
      : '#120d0a';

  return (
    <div className="instrument-bar px-3 sm:px-3.5 py-2.5 sm:py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 basis-[200px]">
        <div
          className="w-9 h-9 bg-[#0a0807] border-2 flex items-center justify-center shrink-0"
          style={{ borderColor: checked ? accentColor : '#3d2e24' }}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-pixel-ui text-xs sm:text-sm text-[#e8dcc8] leading-snug break-words">
            {label}
          </div>
          <div className="font-pixel text-base sm:text-lg text-[#9e8f7a] leading-tight break-words">
            {description}
          </div>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel || label}
        onClick={() => {
          triggerUiTick('toggle');
          onToggle();
        }}
        className="flex items-center gap-2 px-2.5 py-1.5 border-2 cursor-pointer shrink-0 ml-auto sm:ml-0 transition-colors"
        style={{
          backgroundColor: trackBg,
          borderColor: checked ? accentColor : '#4d3b2d',
          boxShadow: 'inset 0 2px 0 rgba(0,0,0,0.45), 0 3px 0 #050403',
        }}
      >
        <span
          aria-hidden="true"
          className="w-8 h-4 bg-[#090705] border border-[#4d3b2d] relative flex items-center px-0.5"
        >
          <span
            className="w-3 h-2.5 transition-transform duration-100"
            style={{
              backgroundColor: checked ? accentColor : '#6e5644',
              transform: checked ? 'translateX(14px)' : 'translateX(0px)',
            }}
          />
        </span>
        <span
          className="font-pixel-ui text-[11px] min-w-[56px] text-center"
          style={{ color: checked ? accentColor : '#9e8f7a' }}
        >
          {checked ? activeText : inactiveText}
        </span>
      </button>
    </div>
  );
};

/* ================= ENGRAVED PROGRESS BAR ================= */

interface EngravedProgressBarProps {
  percent: number;
  tone?: 'gold' | 'emerald' | 'crimson';
  heightClass?: string;
}

export const EngravedProgressBar: React.FC<EngravedProgressBarProps> = ({
  percent,
  tone = 'gold',
  heightClass = 'h-3',
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const fillBg =
    tone === 'emerald' ? '#4e9a67' : tone === 'crimson' ? '#b83630' : '#c89d54';
  const highlight =
    tone === 'emerald' ? '#7ac78f' : tone === 'crimson' ? '#e05b54' : '#f3d078';

  return (
    <div
      className={`w-full ${heightClass} bg-[#090705] border-2 border-[#3d2e24] overflow-hidden relative`}
      style={{ boxShadow: 'inset 0 2px 0 #050403' }}
    >
      <div
        className="h-full transition-all duration-200"
        style={{
          width: `${clamped}%`,
          backgroundColor: fillBg,
          boxShadow: `inset 0 2px 0 ${highlight}`,
        }}
      />
    </div>
  );
};

/* ================= PRIMARY GATE & SEAL BUTTON ================= */

interface SealPrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  rightBadge?: React.ReactNode;
  sublabel?: string;
  children: React.ReactNode;
}

export const SealPrimaryButton: React.FC<SealPrimaryButtonProps> = ({
  rightBadge,
  sublabel,
  children,
  className = '',
  onClick,
  ...rest
}) => (
  <button
    onClick={(e) => {
      if (!rest.disabled) triggerUiTick('select');
      onClick?.(e);
    }}
    className={`w-full max-w-full px-3.5 sm:px-5 py-3 sm:py-3.5 expedition-gate flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3 cursor-pointer text-left relative ${className}`}
    {...rest}
  >
    {/* Masonry corner rivets */}
    <span aria-hidden="true" className="absolute top-1 left-1 w-1.5 h-1.5 bg-[#f3d078]" />
    <span aria-hidden="true" className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#f3d078]" />
    <span aria-hidden="true" className="absolute bottom-1 left-1 w-1.5 h-1.5 bg-[#8c6626]" />
    <span aria-hidden="true" className="absolute bottom-1 right-1 w-1.5 h-1.5 bg-[#8c6626]" />

    <span className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
      <span className="w-9 h-9 sm:w-10 sm:h-10 bg-[#2b0907] border-2 border-[#c89d54] flex items-center justify-center shrink-0 grimoire-chamfer-sm">
        <PixelGateSigilIcon className="w-5 h-5 sm:w-6 sm:h-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-pixel-display text-[11px] sm:text-sm text-[#fff8eb] block break-words">
          {children}
        </span>
        {sublabel && (
          <span className="font-pixel text-base sm:text-lg text-[#f3d078] block leading-none mt-1 truncate">
            {sublabel}
          </span>
        )}
      </span>
    </span>
    {rightBadge && <span className="shrink-0 ml-auto">{rightBadge}</span>}
  </button>
);
