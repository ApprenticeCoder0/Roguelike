import React, { useEffect, useMemo, useRef } from 'react';
import { ChestOpenPayload, InventoryItem } from '../game/types';
import {
  canAcquireItem,
  CHEST_DROP_CONFIG,
  getItemMaxStacks,
  getItemRarityLabelPt,
  getItemStackCount,
} from '../game/loot';
import {
  GrimoireFolio,
  PixelChestIcon,
  PixelCrownIcon,
  PixelShardIcon,
  SealPrimaryButton,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface ChestModalProps {
  payload: ChestOpenPayload;
  inventory?: InventoryItem[];
  onClaim: (chosenItem: InventoryItem, bonusShards: number) => void;
  onExhaustedFallback?: (payload: ChestOpenPayload) => void;
}

export const ChestModal: React.FC<ChestModalProps> = ({
  payload,
  inventory = [],
  onClaim,
  onExhaustedFallback,
}) => {
  const claimedRef = useRef(false);
  const fallbackTriggeredRef = useRef(false);

  useEffect(() => {
    claimedRef.current = false;
    fallbackTriggeredRef.current = false;
  }, [payload.openingId]);

  const tierCfg = CHEST_DROP_CONFIG[payload.chestTier];
  const eligibleItems = useMemo(
    () => payload.items.filter((item) => canAcquireItem(inventory, item.id)),
    [payload.items, inventory]
  );

  // Layer 3 safety guard: never render an empty modal or let all-capped options soft-lock the run
  useEffect(() => {
    if (
      !fallbackTriggeredRef.current &&
      (payload.items.length === 0 || eligibleItems.length === 0 || payload.isCompensatoryFallback)
    ) {
      fallbackTriggeredRef.current = true;
      onExhaustedFallback?.(payload);
    }
  }, [payload, eligibleItems.length, onExhaustedFallback]);

  if (payload.items.length === 0 || eligibleItems.length === 0 || payload.isCompensatoryFallback) {
    return null;
  }

  const hasMultipleChoices = payload.items.length > 1;
  const effectiveRarity = payload.effectiveRarity || payload.items[0]?.rarity || 'common';
  const effectiveRarityLabel = getItemRarityLabelPt(effectiveRarity);
  const isDivineChest = payload.chestTier === 'divine';
  const isPureDivineDrop = isDivineChest && effectiveRarity === 'divine';
  const singleItem = payload.items[0];

  const tierTitleColor =
    effectiveRarity === 'divine'
      ? '#fff5e4'
      : effectiveRarity === 'legendary'
      ? '#f3d078'
      : effectiveRarity === 'epic'
      ? '#c084fc'
      : effectiveRarity === 'rare'
      ? '#60a5fa'
      : '#f3d078';

  const getItemBadgeLabel = (item: InventoryItem) => {
    const rarityLabel = getItemRarityLabelPt(item.rarity);
    if (item.kind === 'divine_artifact') return 'Artefato Divino';
    if (item.kind === 'relic') return `Relíquia · ${rarityLabel}`;
    return `Suporte · ${rarityLabel}`;
  };

  const getItemCardBorder = (item: InventoryItem) => {
    if (item.rarity === 'divine' || item.kind === 'divine_artifact') return '#fff5e4';
    if (item.rarity === 'legendary') return '#f3d078';
    if (item.rarity === 'epic') return '#c084fc';
    if (item.rarity === 'rare') return '#60a5fa';
    return '#c89d54';
  };

  const getRarityPillClasses = (item: InventoryItem) => {
    if (item.rarity === 'divine' || item.kind === 'divine_artifact') {
      return 'bg-[#5c1916] border-[#f3d078] text-[#fff5e4]';
    }
    if (item.rarity === 'legendary') {
      return 'bg-[#36240c] border-[#f3d078] text-[#fde68a]';
    }
    if (item.rarity === 'epic') {
      return 'bg-[#261436] border-[#c084fc] text-[#e9d5ff]';
    }
    if (item.rarity === 'rare') {
      return 'bg-[#102136] border-[#60a5fa] text-[#bfdbfe]';
    }
    return 'bg-[#1b1510] border-[#4d3b2d] text-[#f3d078]';
  };

  const handleSafeClaim = (item: InventoryItem) => {
    if (claimedRef.current) return;
    if (!canAcquireItem(inventory, item.id)) return;
    claimedRef.current = true;
    onClaim(item, payload.bonusShards);
  };

  const modalMaxWidth =
    payload.items.length >= 3
      ? 'max-w-4xl'
      : payload.items.length === 2
      ? 'max-w-2xl'
      : 'max-w-md';

  const cascadeNotice = payload.cascadedFromTier
    ? `Pool ${CHEST_DROP_CONFIG[payload.cascadedFromTier].labelPt} esgotado · Convertido para ${effectiveRarityLabel}`
    : null;

  return (
    <GrimoireFolio
      testId="chest-modal"
      title={`${tierCfg.labelPt} Aberto`}
        subtitle={
          <div className="flex flex-col gap-0.5">
            {hasMultipleChoices ? (
              <span>
                {isPureDivineDrop
                  ? 'Escolha 1 Artefato Divino Exclusivo'
                  : `Escolha 1 de ${payload.items.length} Itens (${effectiveRarityLabel})`}{' '}
                · <span className="text-[#c084fc]">+{payload.bonusShards} Fragmentos</span>
              </span>
            ) : (
              <span>
                {singleItem?.namePt || singleItem?.name} ·{' '}
                <span className="text-[#f3d078]">{effectiveRarityLabel}</span>
              </span>
            )}
            {cascadeNotice && (
              <span className="font-pixel text-xs sm:text-sm text-[#fde68a]">
                {cascadeNotice}
              </span>
            )}
          </div>
        }
        icon={
          isPureDivineDrop ? (
            <PixelCrownIcon className="w-6 h-6" color="#fff5e4" />
          ) : (
            <PixelChestIcon className="w-6 h-6" color={tierTitleColor} />
          )
        }
        headerRight={
          <div className="px-2.5 py-1 bg-[#191121] border-2 border-[#7c4d99] flex items-center gap-1.5">
            <PixelShardIcon className="w-4 h-4" />
            <span className="font-pixel-ui text-xs font-bold text-[#e9d5ff] tabular-nums">
              +{payload.bonusShards}
            </span>
          </div>
        }
        maxWidthClass={modalMaxWidth}
      >
        <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1">
          {hasMultipleChoices ? (
            <div
              className={`grid grid-cols-1 ${
                payload.items.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              } gap-2 sm:gap-3.5 w-full`}
            >
              {payload.items.map((item) => {
                const accent = getItemCardBorder(item);
                const ownedCount = getItemStackCount(inventory, item.id);
                const maxStacks = item.maxStacks ?? getItemMaxStacks(item.id);
                const isCapped = ownedCount >= maxStacks;
                return (
                  <button
                    key={item.uid}
                    type="button"
                    disabled={isCapped}
                    onClick={() => {
                      if (isCapped) return;
                      triggerUiTick('toggle');
                      handleSafeClaim(item);
                    }}
                    className={`soul-pact-plate p-2.5 sm:p-4 flex flex-col justify-between text-left transition-colors ${
                      isCapped ? 'opacity-50 cursor-not-allowed grayscale' : 'cursor-pointer'
                    }`}
                    style={{
                      borderTopWidth: '4px',
                      borderTopColor: accent,
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1 sm:mb-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 border font-pixel-ui text-[10px] font-bold uppercase ${getRarityPillClasses(
                            item
                          )}`}
                        >
                          {getItemBadgeLabel(item)}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 border font-pixel text-xs sm:text-sm uppercase tabular-nums ${
                            isCapped
                              ? 'bg-[#3d110e] border-[#ef4444] text-[#fca5a5]'
                              : 'bg-[#0b0806] border-[#4d3b2d] text-[#c89d54]'
                          }`}
                        >
                          {isCapped ? `Esgotado ${ownedCount}/${maxStacks}` : `Stack ${ownedCount}/${maxStacks}`}
                        </span>
                      </div>
                      <h3 className="font-pixel-ui text-xs sm:text-sm font-bold text-[#fff5e4] mb-0.5">
                        {item.namePt}
                      </h3>
                      <span className="hidden sm:block font-pixel text-base text-[#9e8f7a] mb-2.5">
                        {item.name}
                      </span>
                      <p className="font-pixel text-[15px] sm:text-lg text-[#e8dcc8] leading-tight sm:leading-snug">
                        {item.descriptionPt}
                      </p>
                    </div>

                    <div className="hidden sm:block mt-4 pt-2 border-t border-[#241b15] font-pixel-ui text-xs font-bold text-center">
                      {isCapped ? (
                        <span className="text-[#fca5a5]">Limite Máximo Atingido</span>
                      ) : (
                        <span className="text-[#f3d078]">
                          {isPureDivineDrop ? 'Reivindicar Artefato' : 'Escolher Item'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            singleItem && (() => {
              const ownedCount = getItemStackCount(inventory, singleItem.id);
              const maxStacks = singleItem.maxStacks ?? getItemMaxStacks(singleItem.id);
              const isCapped = ownedCount >= maxStacks;
              return (
                <div className="space-y-4">
                  <div className="instrument-bar p-4 text-left">
                    <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                      <h3 className="font-pixel-ui text-sm font-bold text-[#f3d078]">
                        {singleItem.namePt}
                      </h3>
                      <span
                        className={`px-1.5 py-0.5 border font-pixel text-sm tabular-nums ${
                          isCapped
                            ? 'bg-[#3d110e] border-[#ef4444] text-[#fca5a5]'
                            : 'bg-[#0b0806] border-[#4d3b2d] text-[#c89d54]'
                        }`}
                      >
                        {isCapped ? `Esgotado ${ownedCount}/${maxStacks}` : `Stack ${ownedCount}/${maxStacks}`}
                      </span>
                    </div>
                    <p className="font-pixel text-xl text-[#e8dcc8] leading-snug mb-1">
                      {singleItem.descriptionPt}
                    </p>
                    <p className="font-pixel text-base text-[#9e8f7a] leading-snug">
                      {singleItem.description}
                    </p>
                    <div className="mt-3 pt-2 border-t border-[#241b15] flex items-center justify-between font-pixel text-lg">
                      <span className="text-[#c084fc]">+{payload.bonusShards} Fragmentos</span>
                      <span
                        className={`px-2 py-0.5 border font-pixel-ui text-xs font-bold uppercase ${getRarityPillClasses(
                          singleItem
                        )}`}
                      >
                        {getItemBadgeLabel(singleItem)}
                      </span>
                    </div>
                  </div>

                  <SealPrimaryButton
                    disabled={isCapped}
                    onClick={() => handleSafeClaim(singleItem)}
                  >
                    {isCapped ? 'LIMITE MÁXIMO ATINGIDO' : 'GUARDAR NO INVENTÁRIO'}
                  </SealPrimaryButton>
                </div>
              );
            })()
          )}
      </div>
    </GrimoireFolio>
  );
};
