import React, { useState } from 'react';
import { InventoryItem } from '../game/types';
import { getUpgradeCost } from '../game/loot';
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
  onUpgradeItem: (uid: string) => { success: boolean; shardsSpent: number; reason?: string };
  onRecycleItem: (uid: string) => { success: boolean; shardsGained: number; reason?: string };
  onBuyService: (service: 'heal_potion' | 'shield_temper') => { success: boolean; reason?: string };
  onClose: () => void;
}

export const BlackMarketModal: React.FC<BlackMarketModalProps> = ({
  inventory,
  abyssalShards,
  onUpgradeItem,
  onRecycleItem,
  onBuyService,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string>('Negocie Fragmentos Abissais para melhorar ou reciclar itens de baús.');

  const handleUpgrade = (item: InventoryItem) => {
    const res = onUpgradeItem(item.uid);
    if (res.success) {
      triggerUiTick('toggle');
      setFeedback(`${item.namePt} fortalecido por ${res.shardsSpent} Fragmentos!`);
    } else {
      setFeedback(`Falha: ${res.reason || 'Não foi possível melhorar.'}`);
    }
  };

  const handleRecycle = (item: InventoryItem) => {
    const res = onRecycleItem(item.uid);
    if (res.success) {
      triggerUiTick('select');
      setFeedback(`${item.namePt} reciclado por +${res.shardsGained} Fragmentos Abissais.`);
    } else {
      setFeedback(`Falha: ${res.reason || 'Não foi possível reciclar.'}`);
    }
  };

  const handleService = (service: 'heal_potion' | 'shield_temper') => {
    const res = onBuyService(service);
    if (res.success) {
      triggerUiTick('toggle');
      setFeedback(
        service === 'heal_potion'
          ? 'Elixir Sanguíneo aplicado (+35% HP)!'
          : 'Têmpera Arcana aplicada (+80 Escudo)!'
      );
    } else {
      setFeedback(`Falha: ${res.reason || 'Fragmentos insuficientes.'}`);
    }
  };

  return (
    <GrimoireFolio
      title="Mercador do Mercado Negro"
      subtitle="Apenas recicla e aprimora itens encontrados em baús · Nenhum equipamento é vendido aqui"
      icon={<PixelChestIcon className="w-6 h-6" color="#c084fc" />}
      headerRight={
        <div className="px-3 py-1.5 bg-[#191121] border-2 border-[#7c4d99] flex items-center gap-1.5">
          <PixelShardIcon className="w-4 h-4" />
          <span className="font-pixel-ui text-xs font-bold text-[#e9d5ff] tabular-nums">
            {abyssalShards} Frag.
          </span>
        </div>
      }
      onClose={onClose}
      closeLabel="Fechar Mercado Negro"
      maxWidthClass="max-w-3xl"
    >
      {/* Feedback Ledger */}
      <div className="instrument-bar p-2.5 border-l-4 border-l-[#c89d54] mb-3 font-pixel text-lg text-[#f3d078] shrink-0">
        {feedback}
      </div>

      {/* Temporary Field Services */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4 shrink-0">
        <button
          onClick={() => handleService('heal_potion')}
          disabled={abyssalShards < 18}
          className={`soul-pact-plate p-3 flex items-center justify-between cursor-pointer transition-colors ${
            abyssalShards >= 18
              ? '!border-[#4e9a67]'
              : 'opacity-50 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center gap-2.5 text-left">
            <PixelSpellGlyph kind="heart" color="#c43c35" className="w-5 h-5" />
            <div>
              <div className="font-pixel-ui text-xs font-bold text-[#e8dcc8]">Elixir de Sangue</div>
              <div className="font-pixel text-base text-[#9e8f7a]">Restaura +35% HP</div>
            </div>
          </div>
          <span className="font-pixel-ui text-xs font-bold text-[#c084fc]">18 Frag</span>
        </button>

        <button
          onClick={() => handleService('shield_temper')}
          disabled={abyssalShards < 20}
          className={`soul-pact-plate p-3 flex items-center justify-between cursor-pointer transition-colors ${
            abyssalShards >= 20
              ? '!border-[#6b9ac4]'
              : 'opacity-50 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center gap-2.5 text-left">
            <PixelSpellGlyph kind="shield" color="#7dd3fc" className="w-5 h-5" />
            <div>
              <div className="font-pixel-ui text-xs font-bold text-[#e8dcc8]">Têmpera de Barreira</div>
              <div className="font-pixel text-base text-[#9e8f7a]">Concede +80 Escudo</div>
            </div>
          </div>
          <span className="font-pixel-ui text-xs font-bold text-[#c084fc]">20 Frag</span>
        </button>
      </div>

      {/* Chest Inventory Trade List */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2.5 mb-4">
        {inventory.length === 0 ? (
          <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
            Seu inventário está vazio. Abra Baús pelo mapa ou derrote Chefes e Elites para obter itens negociáveis.
          </div>
        ) : (
          inventory.map((item) => {
            const upgradeCost = getUpgradeCost(item);
            const isMaxed = item.level >= item.maxLevel;
            const recycleVal = Math.round(item.recycleValue * (1 + (item.level - 1) * 0.45));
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
                className="deed-tablet p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                style={{ borderLeftWidth: '5px', borderLeftColor: rarityColor }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-pixel-ui text-xs sm:text-sm font-bold" style={{ color: rarityColor }}>
                      {item.namePt}
                    </span>
                    <span className="px-1.5 py-0.5 bg-[#0b0806] border border-[#4d3b2d] font-pixel-ui text-[10px] font-bold text-[#f3d078]">
                      +{item.level}/{item.maxLevel}
                    </span>
                    <span className="font-pixel text-sm uppercase text-[#9e8f7a]">
                      Baú {item.originChestTier}
                    </span>
                  </div>
                  <p className="font-pixel text-base text-[#e8dcc8] leading-snug mt-1">
                    {item.descriptionPt}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleUpgrade(item)}
                    disabled={isMaxed || abyssalShards < upgradeCost}
                    className={`px-3 py-2 border-2 font-pixel-ui text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      !isMaxed && abyssalShards >= upgradeCost
                        ? 'bg-[#213826] border-[#4e9a67] text-[#fff8eb] hover:bg-[#2d4c34]'
                        : 'bg-[#0b0806] border-[#241b15] text-[#6e5644] cursor-not-allowed'
                    }`}
                  >
                    <PixelHammerIcon className="w-3.5 h-3.5" />
                    <span>{isMaxed ? 'Máx' : `Melhorar (${upgradeCost})`}</span>
                  </button>

                  <button
                    onClick={() => handleRecycle(item)}
                    className="px-3 py-2 bg-[#3d110e] border-2 border-[#82221e] hover:border-[#c89d54] text-[#fff8eb] font-pixel-ui text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <PixelShardIcon className="w-3.5 h-3.5" />
                    <span>+{recycleVal}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <SealPrimaryButton onClick={onClose} className="!py-3 shrink-0">
        RETORNAR À BATALHA
      </SealPrimaryButton>
    </GrimoireFolio>
  );
};
