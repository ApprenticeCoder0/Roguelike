import React from 'react';
import { ChestOpenPayload, InventoryItem } from '../game/types';
import { CHEST_DROP_CONFIG, getItemMaxStacks, getItemStackCount } from '../game/loot';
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
}

export const ChestModal: React.FC<ChestModalProps> = ({ payload, inventory = [], onClaim }) => {
  const tierCfg = CHEST_DROP_CONFIG[payload.chestTier];
  const hasMultipleChoices = payload.items.length > 1;
  const isDivine = payload.chestTier === 'divine';
  const singleItem = payload.items[0];

  const tierTitleColor =
    payload.chestTier === 'divine'
      ? '#fff5e4'
      : payload.chestTier === 'epic'
      ? '#c084fc'
      : payload.chestTier === 'rare'
      ? '#60a5fa'
      : '#f3d078';

  const getItemBadgeLabel = (item: InventoryItem) => {
    if (item.kind === 'divine_artifact') return 'Divino';
    if (item.kind === 'relic') return 'Relíquia';
    return item.rarity;
  };

  const getItemCardBorder = (item: InventoryItem) => {
    if (item.kind === 'divine_artifact') return '#f3d078';
    if (item.kind === 'relic') return '#4e9a67';
    if (item.rarity === 'epic') return '#c084fc';
    if (item.rarity === 'rare') return '#60a5fa';
    return '#c89d54';
  };

  const modalMaxWidth =
    payload.items.length >= 3
      ? 'max-w-4xl'
      : payload.items.length === 2
      ? 'max-w-2xl'
      : 'max-w-md';

  return (
    <GrimoireFolio
      title={`${tierCfg.labelPt} Aberto`}
      subtitle={
        hasMultipleChoices ? (
          <span>
            {isDivine
              ? 'Escolha 1 Artefato Divino Exclusivo'
              : `Escolha 1 de ${payload.items.length} Itens`}{' '}
            · <span className="text-[#c084fc]">+{payload.bonusShards} Fragmentos</span>
          </span>
        ) : (
          singleItem?.name
        )
      }
      icon={
        isDivine ? (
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
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {hasMultipleChoices ? (
          <div
            className={`grid grid-cols-1 ${
              payload.items.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
            } gap-3.5 w-full`}
          >
            {payload.items.map((item) => {
              const accent = getItemCardBorder(item);
              const ownedCount = getItemStackCount(inventory, item.id);
              const maxStacks = item.maxStacks ?? getItemMaxStacks(item.id);
              return (
                <button
                  key={item.uid}
                  onClick={() => {
                    triggerUiTick('toggle');
                    onClaim(item, payload.bonusShards);
                  }}
                  className="soul-pact-plate p-4 flex flex-col justify-between text-left cursor-pointer transition-colors"
                  style={{
                    borderTopWidth: '4px',
                    borderTopColor: accent,
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`px-2 py-0.5 border font-pixel-ui text-[10px] font-bold uppercase ${
                          item.kind === 'divine_artifact'
                            ? 'bg-[#5c1916] border-[#f3d078] text-[#fff5e4]'
                            : item.kind === 'relic'
                            ? 'bg-[#102418] border-[#4e9a67] text-[#7ac78f]'
                            : 'bg-[#1b1510] border-[#4d3b2d] text-[#f3d078]'
                        }`}
                      >
                        {getItemBadgeLabel(item)}
                      </span>
                      <span className="font-pixel text-sm text-[#c89d54] uppercase">
                        Stack {ownedCount}/{maxStacks}
                      </span>
                    </div>
                    <h3 className="font-pixel-ui text-sm font-bold text-[#fff5e4] mb-0.5">
                      {item.namePt}
                    </h3>
                    <span className="font-pixel text-base text-[#9e8f7a] block mb-2.5">{item.name}</span>
                    <p className="font-pixel text-lg text-[#e8dcc8] leading-snug">
                      {item.descriptionPt}
                    </p>
                  </div>

                  <div className="mt-4 pt-2 border-t border-[#241b15] font-pixel-ui text-xs font-bold text-[#f3d078] text-center">
                    {isDivine ? 'Reivindicar Artefato' : 'Escolher Item'}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          singleItem && (
            <div className="space-y-4">
              <div className="instrument-bar p-4 text-left">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-pixel-ui text-sm font-bold text-[#f3d078]">
                    {singleItem.namePt}
                  </h3>
                  <span className="font-pixel text-sm text-[#c89d54]">
                    Stack {getItemStackCount(inventory, singleItem.id)}/{singleItem.maxStacks ?? getItemMaxStacks(singleItem.id)}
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
                  <span className="font-pixel-ui text-xs font-bold text-[#f3d078] uppercase">
                    {getItemBadgeLabel(singleItem)}
                  </span>
                </div>
              </div>

              <SealPrimaryButton onClick={() => onClaim(singleItem, payload.bonusShards)}>
                GUARDAR NO INVENTÁRIO
              </SealPrimaryButton>
            </div>
          )
        )}
      </div>
    </GrimoireFolio>
  );
};
