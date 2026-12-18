import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, FlaskConical, RefreshCw, ShieldCheck, Sparkles, Trophy, Wallet } from 'lucide-react';
import {
  CATEGORY_LABELS_PT,
  buildActiveCosmeticLoadout,
  resolveCosmeticPalette,
  type ActiveCosmeticLoadout,
} from '../game/cosmetics';
import {
  claimNeonReward,
  fetchNeonCatalog,
  fetchNeonInventory,
  fetchNeonRewards,
  fetchNeonWallet,
  purchaseNeonCosmetic,
  setNeonCosmeticEquipped,
  type NeonCatalogItem,
  type NeonConsumableItem,
  type NeonInventoryItem,
  type NeonLedgerEntry,
  type NeonRewardsResponse,
  type NeonWallet,
} from '../services/neonEconomyClient';
import {
  GrimoireFolio,
  GrimoireTabNav,
  PixelChestIcon,
  PixelShardIcon,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface FragmentMarketModalProps {
  authUser: User | null;
  onSignIn: () => void;
  onWalletUpdated?: (balance: number) => void;
  onLoadoutUpdated?: (loadout: ActiveCosmeticLoadout) => void;
  onConsumablesUpdated?: (consumables: NeonConsumableItem[]) => void;
  gameActive?: boolean;
  activeConsumablesUsed?: string[];
  onConsumeItem?: (itemId: string) => Promise<{ ok: boolean; message: string }>;
  onClose: () => void;
}

type CategoryFilter =
  | 'all'
  | 'aura'
  | 'class_skin'
  | 'spell_theme'
  | 'fusion_theme'
  | 'trail'
  | 'spawn_fx'
  | 'death_fx'
  | 'levelup_fx'
  | 'crit_fx'
  | 'profile'
  | 'consumable';

const CATEGORY_FILTERS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'aura', label: 'Auras' },
  { id: 'class_skin', label: 'Classes' },
  { id: 'spell_theme', label: 'Magias' },
  { id: 'fusion_theme', label: 'Fusões' },
  { id: 'trail', label: 'Rastros' },
  { id: 'spawn_fx', label: 'Surgimento' },
  { id: 'death_fx', label: 'Abates' },
  { id: 'levelup_fx', label: 'Nível' },
  { id: 'crit_fx', label: 'Críticos' },
  { id: 'profile', label: 'Perfil' },
  { id: 'consumable', label: 'Consumíveis' },
];

const RARITY_STYLES: Record<string, { border: string; label: string; color: string }> = {
  common: { border: '#6b7280', label: 'Comum', color: '#cbd5e1' },
  rare: { border: '#38bdf8', label: 'Raro', color: '#7dd3fc' },
  epic: { border: '#a855f7', label: 'Épico', color: '#d8b4fe' },
  legendary: { border: '#f59e0b', label: 'Lendário', color: '#fde047' },
  mythic: { border: '#f43f5e', label: 'Mítico', color: '#fda4af' },
};

const LEDGER_LABELS: Record<string, string> = {
  match_reward: 'Recompensa de Partida',
  market_purchase: 'Compra no Mercado',
  weekly_reward: 'Prêmio Semanal',
  season_reward: 'Prêmio de Temporada',
  milestone_reward: 'Marco Pessoal',
  admin_adjustment: 'Ajuste Oficial',
};

export const FragmentMarketModal: React.FC<FragmentMarketModalProps> = ({
  authUser,
  onSignIn,
  onWalletUpdated,
  onLoadoutUpdated,
  onConsumablesUpdated,
  gameActive = false,
  activeConsumablesUsed = [],
  onConsumeItem,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'market' | 'inventory' | 'rewards' | 'wallet'>('market');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [catalog, setCatalog] = useState<NeonCatalogItem[]>([]);
  const [inventory, setInventory] = useState<NeonInventoryItem[]>([]);
  const [consumables, setConsumables] = useState<NeonConsumableItem[]>([]);
  const [rewards, setRewards] = useState<NeonRewardsResponse | null>(null);
  const [wallet, setWallet] = useState<NeonWallet | null>(null);
  const [ledger, setLedger] = useState<NeonLedgerEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  const onWalletUpdatedRef = useRef(onWalletUpdated);
  onWalletUpdatedRef.current = onWalletUpdated;
  const onLoadoutUpdatedRef = useRef(onLoadoutUpdated);
  onLoadoutUpdatedRef.current = onLoadoutUpdated;
  const onConsumablesUpdatedRef = useRef(onConsumablesUpdated);
  onConsumablesUpdatedRef.current = onConsumablesUpdated;

  const isRegistered = Boolean(authUser && !authUser.isAnonymous && authUser.emailVerified);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const catRes = await fetchNeonCatalog(isRegistered ? authUser : null);
    if (catRes.ok) {
      setCatalog(catRes.data.items);
    } else {
      setNotice({ text: catRes.error, ok: false });
    }

    if (isRegistered && authUser) {
      const [walletRes, invRes, rewardsRes] = await Promise.all([
        fetchNeonWallet(authUser),
        fetchNeonInventory(authUser),
        fetchNeonRewards(authUser),
      ]);
      if (walletRes.ok) {
        setWallet(walletRes.data.wallet);
        setLedger(walletRes.data.ledger);
        onWalletUpdatedRef.current?.(walletRes.data.wallet.balance);
      } else {
        setNotice({ text: walletRes.error, ok: false });
      }
      if (invRes.ok) {
        const nextItems = invRes.data.items || [];
        const nextCons = invRes.data.consumables || [];
        setInventory(nextItems);
        setConsumables(nextCons);
        onLoadoutUpdatedRef.current?.(buildActiveCosmeticLoadout(nextItems));
        onConsumablesUpdatedRef.current?.(nextCons);
      }
      if (rewardsRes.ok) {
        setRewards(rewardsRes.data);
      }
    } else {
      setWallet(null);
      setLedger([]);
      setInventory([]);
      setConsumables([]);
      setRewards(null);
    }
    setLoading(false);
  }, [authUser, isRegistered]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const filteredCatalog = useMemo(() => {
    if (categoryFilter === 'all') return catalog;
    if (categoryFilter === 'profile') {
      return catalog.filter(
        (item) => item.category === 'frame' || item.category === 'title' || item.category === 'portal'
      );
    }
    return catalog.filter((item) => item.category === categoryFilter);
  }, [catalog, categoryFilter]);

  const handleBuy = async (item: NeonCatalogItem) => {
    if (!isRegistered || !authUser) {
      setNotice({
        text: 'Entre com uma conta Google verificada para comprar itens.',
        ok: false,
      });
      return;
    }
    if (busyItemId) return;
    triggerUiTick('select');
    setBusyItemId(item.itemId);
    setNotice(null);

    const res = await purchaseNeonCosmetic(authUser, item.itemId);
    setBusyItemId(null);

    if (!res.ok) {
      setNotice({ text: res.error, ok: false });
      return;
    }

    triggerUiTick('toggle');
    const qtySuffix = res.data.isConsumable && res.data.quantity ? ` (Estoque: ${res.data.quantity}x)` : '';
    setNotice({
      text: `"${res.data.namePt}" adquirido por ${res.data.pricePaid.toLocaleString('pt-BR')} fragmentos!${qtySuffix}`,
      ok: true,
    });
    onWalletUpdatedRef.current?.(res.data.balance);
    await loadAll();
  };

  const handleToggleEquip = async (itemId: string, nextEquipped: boolean) => {
    if (!isRegistered || !authUser || busyItemId) return;
    triggerUiTick('select');
    setBusyItemId(itemId);
    setNotice(null);

    const res = await setNeonCosmeticEquipped(authUser, itemId, nextEquipped);
    setBusyItemId(null);
    if (!res.ok) {
      setNotice({ text: res.error, ok: false });
      return;
    }
    triggerUiTick('toggle');
    const nextItems = res.data.items || [];
    const nextCons = res.data.consumables || consumables;
    setInventory(nextItems);
    setConsumables(nextCons);
    onLoadoutUpdatedRef.current?.(buildActiveCosmeticLoadout(nextItems));
    onConsumablesUpdatedRef.current?.(nextCons);
    setNotice({
      text: nextEquipped ? 'Cosmético ativado e equipado!' : 'Cosmético desequipado.',
      ok: true,
    });
    await loadAll();
  };

  const handleUseConsumable = async (itemId: string) => {
    if (!onConsumeItem || busyItemId) return;
    triggerUiTick('select');
    setBusyItemId(itemId);
    setNotice(null);
    const result = await onConsumeItem(itemId);
    setBusyItemId(null);
    setNotice({ text: result.message, ok: result.ok });
    if (result.ok) {
      await loadAll();
    }
  };

  const handleClaimReward = async (
    payload: { kind: 'weekly' | 'season' | 'milestone'; milestoneId?: string },
    busyKey: string
  ) => {
    if (!isRegistered || !authUser || busyItemId) return;
    triggerUiTick('select');
    setBusyItemId(busyKey);
    setNotice(null);
    const res = await claimNeonReward(authUser, payload);
    setBusyItemId(null);
    if (!res.ok) {
      setNotice({ text: res.error, ok: false });
      return;
    }
    triggerUiTick('toggle');
    onWalletUpdatedRef.current?.(res.data.balance);
    setNotice({
      text: `Recompensa resgatada: +${res.data.shardsAwarded.toLocaleString('pt-BR')} Fragmentos (${res.data.labelPt})!`,
      ok: true,
    });
    await loadAll();
  };

  const totalOwnedBadge = inventory.length + consumables.length;
  const totalConsumableCharges = consumables.reduce((acc, c) => acc + c.quantity, 0);

  return (
    <GrimoireFolio
      title="Mercado de Fragmentos"
      subtitle="Surgimento, morte de monstros, nível, críticos, magias, fusões e consumíveis"
      icon={<PixelShardIcon className="w-6 h-6" />}
      headerRight={
        <button
          type="button"
          onClick={() => {
            triggerUiTick('select');
            void loadAll();
          }}
          disabled={loading}
          className="px-2.5 py-1.5 pixel-btn-stone font-pixel-ui text-[10px] font-bold text-[#f3d078] flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Atualizar</span>
        </button>
      }
      onClose={onClose}
      closeLabel="Fechar Mercado de Fragmentos"
      maxWidthClass="max-w-4xl"
    >
      {/* Wallet Summary Banner */}
      <div className="instrument-bar p-3 mb-2.5 border-l-4 border-l-[#c084fc] flex flex-wrap items-center justify-between gap-2 shrink-0">
        {isRegistered ? (
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 min-w-0">
              <span className="font-pixel-ui text-xs font-bold text-[#7ac78f] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Carteira Permanente</span>
              </span>
              <span
                data-testid="neon-wallet-balance"
                className="font-pixel text-xl text-[#f3d078] tabular-nums flex items-center gap-1.5"
              >
                <PixelShardIcon className="w-4 h-4 shrink-0" />
                <strong>{(wallet?.balance ?? 0).toLocaleString('pt-BR')}</strong> Fragmentos
              </span>
            </div>
            <span className="font-pixel text-base text-[#9e8f7a]">
              {inventory.length} cosmético(s) · {totalConsumableCharges} consumível(is) · {wallet?.totalRunsRewarded ?? 0} partidas
            </span>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <span className="font-pixel text-lg text-[#e8dcc8]">
              Entre com Google para comprar cosméticos, consumíveis e manter sua carteira permanente.
            </span>
            <button
              type="button"
              onClick={() => {
                triggerUiTick('select');
                onSignIn();
              }}
              className="px-3 py-1.5 seal-btn-crimson font-pixel-ui text-[10px] font-bold text-[#f3d078] cursor-pointer shrink-0"
            >
              ENTRAR COM GOOGLE
            </button>
          </div>
        )}
      </div>

      {notice && (
        <div
          className={`instrument-bar px-3 py-2 mb-2 border-l-4 font-pixel text-base shrink-0 ${
            notice.ok
              ? 'border-l-[#7ac78f] text-[#a7f3d0]'
              : 'border-l-[#ef4444] text-[#fca5a5]'
          }`}
        >
          {notice.text}
        </div>
      )}

      <GrimoireTabNav<'market' | 'inventory' | 'rewards' | 'wallet'>
        activeId={activeTab}
        onSelect={setActiveTab}
        ariaLabel="Seções do Mercado de Fragmentos"
        items={[
          {
            id: 'market',
            label: 'Mercado Oficial',
            icon: <Sparkles className="w-4 h-4 text-[#f3d078]" />,
            badge: catalog.length,
          },
          {
            id: 'inventory',
            label: 'Inventário',
            icon: <PixelChestIcon className="w-4 h-4" />,
            badge: totalOwnedBadge,
          },
          {
            id: 'rewards',
            label: 'Recompensas',
            icon: <Trophy className="w-4 h-4 text-[#7ac78f]" />,
            badge: rewards?.claimableCount || undefined,
          },
          {
            id: 'wallet',
            label: 'Carteira',
            icon: <Wallet className="w-4 h-4 text-[#c084fc]" />,
          },
        ]}
      />

      {activeTab === 'market' && (
        <div
          data-testid="market-category-filters"
          className="flex flex-wrap items-center gap-1.5 mb-2 shrink-0"
        >
          {CATEGORY_FILTERS.map((filter) => {
            const active = categoryFilter === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                data-testid={`market-filter-${filter.id}`}
                aria-pressed={active}
                onClick={() => {
                  triggerUiTick('select');
                  setCategoryFilter(filter.id);
                }}
                className={`min-h-[30px] px-2.5 py-1 border font-pixel-ui text-[10px] font-bold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#2b1f13] border-[#f3d078] text-[#f3d078]'
                    : 'pixel-btn-stone border-[#4a3723] text-[#c4b59e]'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1">
        {activeTab === 'market' && (
          loading && catalog.length === 0 ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              Consultando catálogo oficial...
            </div>
          ) : filteredCatalog.length === 0 ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              Nenhum item disponível nesta categoria ainda.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredCatalog.map((item) => {
                const rarity = RARITY_STYLES[item.rarity] || RARITY_STYLES.common;
                const isBusy = busyItemId === item.itemId;
                const isConsumable = item.category === 'consumable';
                const qty = Math.max(0, Number(item.quantity ?? 0));
                const maxStack = Math.max(1, Number(item.maxStack ?? (isConsumable ? 99 : 1)));
                const stackFull = isConsumable && qty >= maxStack;
                const canAfford = (wallet?.balance ?? 0) >= item.priceShards;
                return (
                  <div
                    key={item.itemId}
                    className="codex-folio-spine p-3 flex flex-col justify-between gap-2.5"
                    style={{ borderLeftWidth: '4px', borderLeftColor: rarity.border }}
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-pixel-ui text-xs font-bold text-[#e8dcc8] break-words">
                            {item.namePt}
                          </div>
                          <div className="font-pixel text-sm uppercase leading-tight mt-0.5 flex flex-wrap items-center gap-x-2">
                            <span style={{ color: rarity.color }}>{rarity.label}</span>
                            <span className="text-[#9e8f7a]">
                              {CATEGORY_LABELS_PT[item.category] || item.category}
                            </span>
                            {isConsumable && qty > 0 && (
                              <span className="text-[#7ac78f] font-bold">
                                Estoque: {qty}x
                              </span>
                            )}
                          </div>
                        </div>
                        {(() => {
                          const palette = !isConsumable ? resolveCosmeticPalette(item.visualKey) : null;
                          return (
                            <span
                              className="w-6 h-6 shrink-0 border border-[#4a3723] flex items-center justify-center"
                              style={
                                palette
                                  ? {
                                      background: `linear-gradient(135deg, ${palette.secondary} 0%, ${palette.primary} 50%, ${palette.glow} 100%)`,
                                    }
                                  : { backgroundColor: item.accentColor }
                              }
                              aria-hidden="true"
                            >
                              {isConsumable ? (
                                <FlaskConical className="w-3.5 h-3.5 text-[#090705]" />
                              ) : (
                                <Sparkles className="w-3 h-3 text-[#090705]/70" />
                              )}
                            </span>
                          );
                        })()}
                      </div>
                      <p className="font-pixel text-base text-[#c4b59e] leading-tight break-words">
                        {item.descriptionPt}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#241b15]">
                      <span className="font-pixel-ui text-xs font-bold text-[#f3d078] flex items-center gap-1 tabular-nums">
                        <PixelShardIcon className="w-3.5 h-3.5 shrink-0" />
                        {item.priceShards.toLocaleString('pt-BR')}
                      </span>

                      {!isConsumable && item.owned ? (
                        <button
                          type="button"
                          onClick={() => handleToggleEquip(item.itemId, !item.equipped)}
                          disabled={isBusy}
                          className={`min-h-[34px] px-3 py-1 border font-pixel-ui text-[10px] font-bold cursor-pointer flex items-center gap-1 ${
                            item.equipped
                              ? 'bg-[#1a2e22] border-[#4e9a67] text-[#a7f3d0]'
                              : 'pixel-btn-stone border-[#4a3723] text-[#e8dcc8]'
                          }`}
                        >
                          {item.equipped && <Check className="w-3 h-3" />}
                          <span>{item.equipped ? 'Equipado' : 'Equipar'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid={`market-buy-${item.itemId}`}
                          onClick={() => handleBuy(item)}
                          disabled={!isRegistered || !canAfford || isBusy || stackFull}
                          className={`min-h-[34px] px-3 py-1 font-pixel-ui text-[10px] font-bold cursor-pointer transition-colors ${
                            !isRegistered
                              ? 'pixel-btn-stone opacity-70 text-[#9e8f7a]'
                              : stackFull
                              ? 'pixel-btn-stone opacity-60 text-[#7ac78f] cursor-not-allowed'
                              : canAfford
                              ? 'seal-btn-crimson text-[#f3d078]'
                              : 'pixel-btn-stone opacity-60 text-[#9e8f7a] cursor-not-allowed'
                          }`}
                        >
                          {isBusy
                            ? 'Processando...'
                            : !isRegistered
                            ? 'Entrar p/ Comprar'
                            : stackFull
                            ? 'Estoque Cheio'
                            : canAfford
                            ? isConsumable && qty > 0
                              ? 'Comprar +1'
                              : 'Comprar'
                            : 'Insuficiente'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {activeTab === 'inventory' && (
          !isRegistered ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              Faça login com uma conta Google verificada para visualizar seu inventário de cosméticos e consumíveis.
            </div>
          ) : inventory.length === 0 && consumables.length === 0 ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              Seu inventário ainda está vazio. Jogue partidas para ganhar fragmentos e equipe cosméticos ou consumíveis na aba Mercado Oficial!
            </div>
          ) : (
            <div className="space-y-4">
              {consumables.length > 0 && (
                <div className="space-y-2">
                  <div className="font-pixel-ui text-[10px] text-[#7ac78f] uppercase px-1 flex items-center gap-1.5">
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Consumíveis em Estoque ({totalConsumableCharges} carga(s))</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {consumables.map((item) => {
                      const rarity = RARITY_STYLES[item.rarity] || RARITY_STYLES.common;
                      const isBusy = busyItemId === item.itemId;
                      const alreadyActive = activeConsumablesUsed.includes(item.itemId);
                      return (
                        <div
                          key={item.itemId}
                          className="codex-folio-spine p-3 flex items-center justify-between gap-2"
                          style={{ borderLeftWidth: '4px', borderLeftColor: rarity.border }}
                        >
                          <div className="min-w-0">
                            <div className="font-pixel-ui text-xs font-bold text-[#e8dcc8] break-words">
                              {item.namePt} <span className="text-[#7ac78f]">x{item.quantity}</span>
                            </div>
                            <div className="font-pixel text-sm text-[#c4b59e] leading-tight">
                              {item.descriptionPt}
                            </div>
                          </div>
                          {gameActive && onConsumeItem ? (
                            <button
                              type="button"
                              disabled={isBusy || alreadyActive}
                              onClick={() => void handleUseConsumable(item.itemId)}
                              className={`min-h-[34px] px-3 py-1 border font-pixel-ui text-[10px] font-bold cursor-pointer shrink-0 ${
                                alreadyActive
                                  ? 'bg-[#1a2e22] border-[#4e9a67] text-[#a7f3d0] cursor-not-allowed'
                                  : 'seal-btn-crimson border-[#c89d54] text-[#f3d078]'
                              }`}
                            >
                              {isBusy ? '...' : alreadyActive ? 'Ativo!' : 'Usar'}
                            </button>
                          ) : (
                            <span className="font-pixel text-xs text-[#9e8f7a] text-right shrink-0">
                              Use na partida
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {inventory.length > 0 && (
                <div className="space-y-2">
                  <div className="font-pixel-ui text-[10px] text-[#f3d078] uppercase px-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Cosméticos Permanentes ({inventory.length})</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {inventory.map((item) => {
                      const rarity = RARITY_STYLES[item.rarity] || RARITY_STYLES.common;
                      const isBusy = busyItemId === item.itemId;
                      return (
                        <div
                          key={item.itemId}
                          className="codex-folio-spine p-3 flex items-center justify-between gap-2"
                          style={{ borderLeftWidth: '4px', borderLeftColor: rarity.border }}
                        >
                          <div className="min-w-0">
                            <div className="font-pixel-ui text-xs font-bold text-[#e8dcc8] break-words">
                              {item.namePt}
                            </div>
                            <div className="font-pixel text-sm text-[#9e8f7a]">
                              {CATEGORY_LABELS_PT[item.category] || item.category} ·{' '}
                              <span style={{ color: rarity.color }}>{rarity.label}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleEquip(item.itemId, !item.equipped)}
                            className={`min-h-[34px] px-3 py-1 border font-pixel-ui text-[10px] font-bold cursor-pointer shrink-0 ${
                              item.equipped
                                ? 'bg-[#1a2e22] border-[#4e9a67] text-[#a7f3d0]'
                                : 'pixel-btn-stone border-[#4a3723] text-[#e8dcc8]'
                            }`}
                          >
                            {isBusy ? '...' : item.equipped ? 'Equipado' : 'Equipar'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        )}

        {activeTab === 'rewards' && (
          !isRegistered ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              Entre com uma conta Google verificada para resgatar prêmios semanais, de temporada e marcos de mapas.
            </div>
          ) : !rewards ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              {loading ? 'Consultando recompensas disponíveis...' : 'Não foi possível carregar as recompensas no momento.'}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Periodic Ranking Rewards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Weekly Card */}
                <div className="codex-folio-spine p-3 flex flex-col justify-between gap-2.5 border-l-4 border-l-[#38bdf8]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel-ui text-xs font-bold text-[#7dd3fc]">
                        Ranking Semanal
                      </span>
                      <span className="font-pixel text-sm text-[#9e8f7a]">
                        {rewards.weekly.currentWeekKey}
                      </span>
                    </div>
                    <p className="font-pixel text-base text-[#e8dcc8]">
                      Semana atual:{' '}
                      {rewards.weekly.currentRank ? (
                        <strong className="text-[#f3d078]">
                          #{rewards.weekly.currentRank} (prev. +{rewards.weekly.estimatedShards.toLocaleString('pt-BR')} frag.)
                        </strong>
                      ) : (
                        <span className="text-[#9e8f7a]">jogue uma partida para entrar</span>
                      )}
                    </p>
                    <p className="font-pixel text-sm text-[#c4b59e]">
                      Semana anterior ({rewards.weekly.previousWeekKey}):{' '}
                      {rewards.weekly.previousRank ? (
                        <>
                          #{rewards.weekly.previousRank} · {rewards.weekly.previousTierLabelPt} (+
                          {rewards.weekly.previousShards.toLocaleString('pt-BR')})
                        </>
                      ) : (
                        'sem participação registrada'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="claim-weekly-reward"
                    disabled={!rewards.weekly.canClaim || busyItemId === 'claim_weekly'}
                    onClick={() => void handleClaimReward({ kind: 'weekly' }, 'claim_weekly')}
                    className={`min-h-[34px] px-3 py-1 font-pixel-ui text-[10px] font-bold border cursor-pointer ${
                      rewards.weekly.canClaim
                        ? 'seal-btn-crimson border-[#f3d078] text-[#f3d078]'
                        : rewards.weekly.claimed
                        ? 'bg-[#1a2e22] border-[#4e9a67] text-[#a7f3d0] cursor-not-allowed'
                        : 'pixel-btn-stone border-[#4a3723] opacity-60 text-[#9e8f7a] cursor-not-allowed'
                    }`}
                  >
                    {busyItemId === 'claim_weekly'
                      ? 'Resgatando...'
                      : rewards.weekly.claimed
                      ? 'Resgatado'
                      : rewards.weekly.canClaim
                      ? `Resgatar +${rewards.weekly.previousShards}`
                      : 'Indisponível'}
                  </button>
                </div>

                {/* Season Card */}
                <div className="codex-folio-spine p-3 flex flex-col justify-between gap-2.5 border-l-4 border-l-[#c084fc]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel-ui text-xs font-bold text-[#d8b4fe]">
                        Temporada (28d)
                      </span>
                      <span className="font-pixel text-sm text-[#9e8f7a]">
                        {rewards.season.currentSeasonId}
                      </span>
                    </div>
                    <p className="font-pixel text-base text-[#e8dcc8]">
                      Temporada atual:{' '}
                      {rewards.season.currentRank ? (
                        <strong className="text-[#f3d078]">
                          #{rewards.season.currentRank} (prev. +{rewards.season.estimatedShards.toLocaleString('pt-BR')} frag.)
                        </strong>
                      ) : (
                        <span className="text-[#9e8f7a]">jogue uma partida para entrar</span>
                      )}
                    </p>
                    <p className="font-pixel text-sm text-[#c4b59e]">
                      {rewards.season.previousSeasonId ? (
                        rewards.season.previousRank ? (
                          <>
                            Anterior ({rewards.season.previousSeasonId}): #{rewards.season.previousRank} ·{' '}
                            {rewards.season.previousTierLabelPt} (+
                            {rewards.season.previousShards.toLocaleString('pt-BR')})
                          </>
                        ) : (
                          `Anterior (${rewards.season.previousSeasonId}): sem participação`
                        )
                      ) : (
                        `Encerra em ${new Date(rewards.season.currentEndsAt).toLocaleDateString('pt-BR')}`
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="claim-season-reward"
                    disabled={!rewards.season.canClaim || busyItemId === 'claim_season'}
                    onClick={() => void handleClaimReward({ kind: 'season' }, 'claim_season')}
                    className={`min-h-[34px] px-3 py-1 font-pixel-ui text-[10px] font-bold border cursor-pointer ${
                      rewards.season.canClaim
                        ? 'seal-btn-crimson border-[#f3d078] text-[#f3d078]'
                        : rewards.season.claimed
                        ? 'bg-[#1a2e22] border-[#4e9a67] text-[#a7f3d0] cursor-not-allowed'
                        : 'pixel-btn-stone border-[#4a3723] opacity-60 text-[#9e8f7a] cursor-not-allowed'
                    }`}
                  >
                    {busyItemId === 'claim_season'
                      ? 'Resgatando...'
                      : rewards.season.claimed
                      ? 'Resgatado'
                      : rewards.season.canClaim
                      ? `Resgatar +${rewards.season.previousShards}`
                      : 'Em andamento'}
                  </button>
                </div>
              </div>

              {/* Map Milestones */}
              <div className="space-y-2">
                <div className="font-pixel-ui text-[10px] text-[#f3d078] uppercase px-1 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Marcos de Conclusão por Mapa ({rewards.milestones.filter((m) => m.claimed).length}/{rewards.milestones.length})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {rewards.milestones.map((m) => {
                    const pct = Math.min(100, Math.round((m.progressWave / Math.max(1, m.targetWave)) * 100));
                    const isBusy = busyItemId === `ms_${m.id}`;
                    return (
                      <div
                        key={m.id}
                        className="instrument-bar p-2.5 flex items-center justify-between gap-2 border-l-4"
                        style={{
                          borderLeftColor: m.claimed ? '#4e9a67' : m.unlocked ? '#f3d078' : '#33271e',
                        }}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-pixel-ui text-[10px] font-bold text-[#e8dcc8] truncate">
                            {m.labelPt}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-[#0e0a07] border border-[#33271e]">
                              <div
                                className="h-full transition-all"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: m.claimed ? '#4e9a67' : m.unlocked ? '#f3d078' : '#7dd3fc',
                                }}
                              />
                            </div>
                            <span className="font-pixel text-xs text-[#9e8f7a] tabular-nums shrink-0">
                              W{Math.min(m.progressWave, m.targetWave)}/{m.targetWave}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid={`claim-milestone-${m.id}`}
                          disabled={!m.unlocked || m.claimed || isBusy}
                          onClick={() =>
                            void handleClaimReward({ kind: 'milestone', milestoneId: m.id }, `ms_${m.id}`)
                          }
                          className={`min-h-[32px] px-2.5 py-1 border font-pixel-ui text-[9px] font-bold shrink-0 cursor-pointer flex items-center gap-1 ${
                            m.claimed
                              ? 'bg-[#1a2e22] border-[#4e9a67] text-[#a7f3d0] cursor-not-allowed'
                              : m.unlocked
                              ? 'seal-btn-crimson border-[#f3d078] text-[#f3d078]'
                              : 'pixel-btn-stone border-[#4a3723] opacity-70 text-[#9e8f7a] cursor-not-allowed'
                          }`}
                        >
                          {m.claimed ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Pago</span>
                            </>
                          ) : isBusy ? (
                            <span>...</span>
                          ) : (
                            <>
                              <PixelShardIcon className="w-3 h-3" />
                              <span>+{m.shards}</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )
        )}

        {activeTab === 'wallet' && (
          !isRegistered ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              Faça login com Google para acessar o saldo e extrato permanente da sua carteira.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="instrument-bar p-2.5 text-center">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a] uppercase">Saldo</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#f3d078] tabular-nums mt-0.5">
                    {(wallet?.balance ?? 0).toLocaleString('pt-BR')}
                  </div>
                </div>
                <div className="instrument-bar p-2.5 text-center">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a] uppercase">Ganhos</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#7ac78f] tabular-nums mt-0.5">
                    {(wallet?.lifetimeEarned ?? 0).toLocaleString('pt-BR')}
                  </div>
                </div>
                <div className="instrument-bar p-2.5 text-center">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a] uppercase">Gastos</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#fca5a5] tabular-nums mt-0.5">
                    {(wallet?.lifetimeSpent ?? 0).toLocaleString('pt-BR')}
                  </div>
                </div>
                <div className="instrument-bar p-2.5 text-center">
                  <div className="font-pixel-ui text-[9px] text-[#9e8f7a] uppercase">Partidas</div>
                  <div className="font-pixel-ui text-sm font-bold text-[#c084fc] tabular-nums mt-0.5">
                    {wallet?.totalRunsRewarded ?? 0}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-pixel-ui text-[10px] text-[#c4b59e] uppercase px-1">
                  Últimas Transações ({ledger.length})
                </div>
                {ledger.length === 0 ? (
                  <div className="instrument-bar p-6 text-center font-pixel text-lg text-[#9e8f7a]">
                    Nenhuma movimentação registrada ainda. Conclua uma expedição no modo Infinito para receber fragmentos!
                  </div>
                ) : (
                  ledger.map((tx) => {
                    const positive = tx.amount > 0;
                    return (
                      <div
                        key={tx.id}
                        className="instrument-bar px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-pixel-ui text-[11px] font-bold text-[#e8dcc8] truncate">
                            {LEDGER_LABELS[tx.entryType] || tx.entryType}
                          </div>
                          <div className="font-pixel text-sm text-[#9e8f7a] truncate">
                            {new Date(tx.createdAt).toLocaleString('pt-BR')} · Saldo após:{' '}
                            {tx.balanceAfter.toLocaleString('pt-BR')}
                          </div>
                        </div>
                        <span
                          className={`font-pixel-ui text-xs font-bold tabular-nums shrink-0 ${
                            positive ? 'text-[#7ac78f]' : 'text-[#fca5a5]'
                          }`}
                        >
                          {positive ? '+' : ''}
                          {tx.amount.toLocaleString('pt-BR')}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )
        )}
      </div>
    </GrimoireFolio>
  );
};
