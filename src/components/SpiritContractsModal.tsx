import React, { useEffect, useState } from 'react';
import { ELEMENTALIST_CONTRACTS } from '../game/subjects';
import {
  GrimoireFolio,
  PixelCrownIcon,
  PixelShardIcon,
  PixelSpellGlyph,
  PixelWaxSealDiamond,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface SpiritContractsModalProps {
  playerLevel: number;
  abyssalShards: number;
  contractedIds: string[];
  onPurchaseContract: (contractId: string) => { success: boolean; reason?: string };
  onClose: () => void;
}

export const SpiritContractsModal: React.FC<SpiritContractsModalProps> = ({
  playerLevel,
  abyssalShards,
  contractedIds,
  onPurchaseContract,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string>('Firmar contratos com Espíritos de Fogo e Pedra até o Deus dos Espíritos.');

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

  const handleBuy = (id: string) => {
    const res = onPurchaseContract(id);
    if (res.success) {
      triggerUiTick('toggle');
      setFeedback('Contrato Espiritual selado e invocado ao seu lado!');
    } else {
      setFeedback(`Falha: ${res.reason || 'Requisitos não atendidos.'}`);
    }
  };

  return (
    <GrimoireFolio
      title="Contratos Espirituais"
      subtitle={`Nível ${playerLevel} · ${contractedIds.length}/${ELEMENTALIST_CONTRACTS.length} Espíritos Ativos`}
      icon={<PixelSpellGlyph kind="fire" className="w-6 h-6" />}
      headerRight={
        <div className="px-3 py-1.5 bg-[#191121] border-2 border-[#7c4d99] flex items-center gap-1.5">
          <PixelShardIcon className="w-4 h-4" />
          <span className="font-pixel-ui text-xs font-bold text-[#e9d5ff] tabular-nums">
            {abyssalShards} Frag.
          </span>
        </div>
      }
      onClose={onClose}
      closeLabel="Fechar Contratos"
      maxWidthClass="max-w-3xl"
      footer={
        <button
          onClick={() => {
            triggerUiTick('select');
            onClose();
          }}
          className="w-full py-2.5 sm:py-3 pixel-btn-stone font-pixel-ui text-xs font-bold text-[#e8dcc8] cursor-pointer"
        >
          Continuar Combate
        </button>
      }
    >
      <div className="instrument-bar p-2.5 border-l-4 border-l-[#f97316] mb-2.5 font-pixel text-base sm:text-lg text-[#f3d078] shrink-0">
        {feedback}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ELEMENTALIST_CONTRACTS.map((spec) => {
          const owned = contractedIds.includes(spec.id);
          const meetsLevel = playerLevel >= spec.minLevel;
          const meetsMastery =
            !spec.requiresSpiritMastery || contractedIds.length >= spec.requiresSpiritMastery;
          const meetsShards = abyssalShards >= spec.shardCost;
          const canBuy = !owned && meetsLevel && meetsMastery && meetsShards;

          return (
            <div
              key={spec.id}
              className={`soul-pact-plate p-3.5 flex flex-col justify-between ${
                owned
                  ? '!bg-[#1a150f] !border-[#4e9a67]'
                  : spec.tier === 'god'
                  ? '!bg-[#1d1410] !border-[#f3d078]'
                  : ''
              }`}
              style={{ borderLeftWidth: '5px', borderLeftColor: spec.color }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-pixel-ui text-xs sm:text-sm font-bold flex items-center gap-1.5" style={{ color: spec.color }}>
                    {spec.tier === 'god' && <PixelCrownIcon className="w-3.5 h-3.5" />}
                    <span>{spec.namePt}</span>
                  </span>
                  <span className="px-1.5 py-0.5 bg-[#0b0806] border border-[#4d3b2d] font-pixel-ui text-[10px] uppercase text-[#f3d078]">
                    {spec.tier}
                  </span>
                </div>
                <p className="font-pixel text-base text-[#e8dcc8] leading-snug mb-2">
                  {spec.descriptionPt}
                </p>
                <div className="font-pixel text-sm text-[#9e8f7a] mb-2 border-t border-[#241b15] pt-1.5">
                  Dano Base: <strong className="text-[#f3d078]">{spec.damage}</strong> · Req. Nível{' '}
                  <strong className={meetsLevel ? 'text-[#7ac78f]' : 'text-[#ef4444]'}>{spec.minLevel}</strong>
                  {spec.requiresSpiritMastery
                    ? ` · ${spec.requiresSpiritMastery} Espíritos prévios`
                    : ''}
                </div>
              </div>

              {owned ? (
                <div className="py-2 bg-[#16271b] border-2 border-[#4e9a67] text-center font-pixel-ui text-xs font-bold text-[#7ac78f] flex items-center justify-center gap-1.5">
                  <PixelWaxSealDiamond className="w-3 h-3" color="#7ac78f" />
                  <span>Contrato Ativo</span>
                </div>
              ) : (
                <button
                  onClick={() => handleBuy(spec.id)}
                  disabled={!canBuy}
                  className={`py-2 border-2 font-pixel-ui text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    canBuy
                      ? 'seal-btn-crimson text-[#fff8eb]'
                      : 'bg-[#0b0806] border-[#241b15] text-[#6e5644] cursor-not-allowed'
                  }`}
                >
                  {spec.tier === 'god' && <PixelCrownIcon className="w-3.5 h-3.5" />}
                  <span>Firmar ({spec.shardCost} Frag.)</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </GrimoireFolio>
  );
};
