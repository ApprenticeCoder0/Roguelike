import React, { useEffect, useState } from 'react';
import { InventoryItem } from '../game/types';
import {
  BLACK_MARKET_SERVICES,
  type BlackMarketServiceId,
  getBlackMarketServiceCost,
  getItemMaxStacks,
  getItemStackCount,
  getRecycleValue,
  getUpgradeCost,
} from '../game/loot';
import {
  GrimoireFolio,
  PixelChestIcon,
  PixelHammerIcon,
  PixelShardIcon,
  PixelSpellGlyph,
  SealPrimaryButton,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface BlackMarketModalProps {
  inventory: InventoryItem[];
  abyssalShards: number;
  currentWave?: number;
  serviceUses?: Partial<Record<BlackMarketServiceId, number>>;
  onUpgradeItem: (uid: string) => { success: boolean; shardsSpent: number; reason?: string };
  onRecycleItem: (uid: string) => { success: boolean; shardsGained: number; reason?: string };
  onBuyService: (service: BlackMarketServiceId) => { success: boolean; reason?: string };
  onClose: () => void;
}

const SERVICE_ORDER: BlackMarketServiceId[] = [
  'heal_potion',
  'shield_temper',
  'abyssal_pact',
  'purify_elixir',
];

export const BlackMarketModal: React.FC<BlackMarketModalProps> = ({
  inventory,
  abyssalShards,
  currentWave = 1,
  serviceUses = {},
  onUpgradeItem,
  onRecycleItem,
  onBuyService,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string>(
    `Mercado Negro (Onda ${currentWave}): preços escalam com a onda e serviços têm limite por onda.`
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [onClose]);

  const handleUpgrade = (item: InventoryItem) => {
    const res = onUpgradeItem(item.uid);
    if (res.success) {
      triggerUiTick('coin');
      setFeedback(`${item.namePt} fortalecido por ${res.shardsSpent} Fragmentos!`);
    } else {
      triggerUiTick('cancel');
      setFeedback(`Falha: ${res.reason || 'Não foi possível melhorar.'}`);
    }
  };

  const handleRecycle = (item: InventoryItem) => {
    const res = onRecycleItem(item.uid);
    if (res.success) {
      triggerUiTick('coin');
      setFeedback(`${item.namePt} reciclado por +${res.shardsGained} Fragmentos Abissais.`);
    } else {
      triggerUiTick('cancel');
      setFeedback(`Falha: ${res.reason || 'Não foi possível reciclar.'}`);
    }
  };

  const handleService = (service: BlackMarketServiceId) => {
    const def = BLACK_MARKET_SERVICES[service];
    const res = onBuyService(service);
    if (res.success) {
      triggerUiTick('coin');
      setFeedback(`${def.namePt} ativado!`);
    } else {
      triggerUiTick('cancel');
      setFeedback(`Falha: ${res.reason || 'Indisponível nesta onda.'}`);
    }
  };

  return (
    <GrimoireFolio
      title="Mercador do Mercado Negro"
      subtitle={`Onda ${currentWave} · Apenas recicla e aprimora itens encontrados em baús`}
      icon={<PixelChestIcon className="w-6 h-6" color="#c084fc" />}
      headerRight={
        <div className="px-2.5 py-1 bg-[#191121] border-2 border-[#7c4d99] flex items-center gap-1.5">
          <PixelShardIcon className="w-4 h-4" />
          <span className="font-pixel-ui text-xs font-bold text-[#e9d5ff] tabular-nums">
            {abyssalShards} Frag.
          </span>
        </div>
      }
      onClose={onClose}
      closeLabel="Fechar Mercado Negro"
      maxWidthClass="max-w-4xl"
      footer={
        <SealPrimaryButton onClick={onClose} className="!py-2.5">
          RETORNAR À BATALHA
        </SealPrimaryButton>
      }
    >
      {/* Single Vertical Scroll Body: 2 Columns on Landscape/Desktop, 1 Column on Portrait */}
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1 space-y-2.5">
        {/* Feedback Ledger */}
        <div className="instrument-bar p-2 border-l-4 border-l-[#c89d54] font-pixel text-base sm:text-lg text-[#f3d078]">
          {feedback}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)] gap-3 items-start">
          {/* Left Column: Tactical Field Services */}
          <div className="space-y-2 min-w-0">
            <div className="font-pixel-ui text-[10px] text-[#c89d54] uppercase tracking-wider px-0.5">
              Serviços Táticos ({SERVICE_ORDER.length})
            </div>
            <div className="grid grid-cols-1 gap-2">
              {SERVICE_ORDER.map((srvId) => {
                const def = BLACK_MARKET_SERVICES[srvId];
                const used = serviceUses[srvId] || 0;
                const capReached = used >= def.maxUsesPerWave;
                const cost = getBlackMarketServiceCost(srvId, currentWave, used);
                const canBuy = !capReached && abyssalShards >= cost;
                const iconKind =
                  srvId === 'shield_temper'
                    ? 'shield'
                    : srvId === 'abyssal_pact'
                    ? 'fire'
                    : srvId === 'purify_elixir'
                    ? 'clock'
                    : 'heart';

                return (
                  <button
                    type="button"
                    key={srvId}
                    onClick={() => handleService(srvId)}
                    disabled={!canBuy}
                    className={`soul-pact-plate p-2.5 min-h-[48px] flex items-center justify-between gap-2 transition-colors min-w-0 ${
                      canBuy ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                    }`}
                    style={{ borderColor: canBuy ? def.color : undefined }}
                  >
                    <div className="flex items-center gap-2 text-left min-w-0 flex-1">
                      <PixelSpellGlyph kind={iconKind} color={def.color} className="w-5 h-5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="font-pixel-ui text-xs font-bold text-[#e8dcc8] break-words">
                          {def.namePt}{' '}
                          <span className="text-[10px] text-[#9e8f7a]">
                            ({used}/{def.maxUsesPerWave})
                          </span>
                        </div>
                        <div className="font-pixel text-sm sm:text-base text-[#9e8f7a] leading-tight break-words">
                          {def.descriptionPt}
                        </div>
                      </div>
                    </div>
                    <span className="font-pixel-ui text-xs font-bold text-[#c084fc] shrink-0">
                      {capReached ? 'LIMITE' : `${cost} Frag`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Chest Inventory Trade List */}
          <div className="space-y-2 min-w-0">
            <div className="font-pixel-ui text-[10px] text-[#c89d54] uppercase tracking-wider px-0.5">
              Itens de Baús ({inventory.length})
            </div>

            {inventory.length === 0 ? (
              <div className="instrument-bar p-6 text-center font-pixel text-lg text-[#9e8f7a]">
                Seu inventário está vazio. Abra Baús pelo mapa ou derrote Chefes e Elites para obter itens negociáveis.
              </div>
            ) : (
              <div className="space-y-2">
                {inventory.map((item) => {
                  const upgradeCost = getUpgradeCost(item, currentWave);
                  const isMaxed = item.level >= item.maxLevel;
                  const recycleVal = getRecycleValue(item);
                  const stackCount = getItemStackCount(inventory, item.id);
                  const maxStacks = item.maxStacks ?? getItemMaxStacks(item.id);
                  const isStackCapped = stackCount >= maxStacks;
                  const isOverStacked = stackCount > maxStacks;
                  const rarityColor =
                    item.rarity === 'divine'
                      ? '#fff5e4'
                      : item.rarity === 'legendary'
                      ? '#f3d078'
                      : item.rarity === 'epic'
                      ? '#c084fc'
                      : item.rarity === 'rare'
                      ? '#60a5fa'
                      : '#9e8f7a';

                  return (
                    <div
                      key={item.uid}
                      className="deed-tablet p-2.5 flex flex-col gap-2"
                      style={{ borderLeftWidth: '5px', borderLeftColor: rarityColor }}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-pixel-ui text-xs font-bold" style={{ color: rarityColor }}>
                            {item.namePt}
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#0b0806] border border-[#4d3b2d] font-pixel-ui text-[10px] font-bold text-[#f3d078]">
                            +{item.level}/{item.maxLevel}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 border font-pixel-ui text-[10px] font-bold ${
                              isStackCapped
                                ? 'bg-[#3d110e] border-[#ef4444] text-[#fca5a5]'
                                : 'bg-[#0b0806] border-[#4d3b2d] text-[#c4b59e]'
                            }`}
                          >
                            {stackCount}/{maxStacks}
                            {isStackCapped ? ' MAX' : ''}
                          </span>
                        </div>
                        <p className="font-pixel text-sm sm:text-base text-[#e8dcc8] leading-snug mt-0.5">
                          {item.descriptionPt}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpgrade(item)}
                          disabled={isMaxed || isOverStacked || abyssalShards < upgradeCost}
                          className={`flex-1 min-h-[42px] px-3 py-1.5 border-2 font-pixel-ui text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                            !isMaxed && !isOverStacked && abyssalShards >= upgradeCost
                              ? 'bg-[#213826] border-[#4e9a67] text-[#fff8eb] hover:bg-[#2d4c34]'
                              : 'bg-[#0b0806] border-[#241b15] text-[#6e5644] cursor-not-allowed'
                          }`}
                        >
                          <PixelHammerIcon className="w-3.5 h-3.5" />
                          <span>
                            {isOverStacked
                              ? 'Excesso'
                              : isMaxed
                              ? 'Máx'
                              : `Melhorar (${upgradeCost})`}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRecycle(item)}
                          className="min-h-[42px] px-3 py-1.5 bg-[#3d110e] border-2 border-[#82221e] hover:border-[#c89d54] text-[#fff8eb] font-pixel-ui text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <PixelShardIcon className="w-3.5 h-3.5" />
                          <span>+{recycleVal}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </GrimoireFolio>
  );
};
