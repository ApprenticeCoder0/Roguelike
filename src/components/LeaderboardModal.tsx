import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, Skull, Sword, Trophy } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  fetchGlobalLeaderboard,
  fetchPlayerMatchDetails,
  flushPendingRankingRuns,
  type PublicPlayerMatchProfileDto,
  type RankingEntryDto,
  type RankingSortField,
} from '../firebase';
import { MatchDetailModal } from './MatchDetailModal';
import {
  GrimoireFolio,
  GrimoireTabNav,
  PixelCrownIcon,
  PixelSkullIcon,
  PixelSwordIcon,
  PixelTrophyIcon,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface LeaderboardModalProps {
  authUser: User | null;
  onSignIn: () => void;
  onClose: () => void;
}

function formatCompactNumber(value: number): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.round(value).toLocaleString('pt-BR');
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  authUser,
  onSignIn,
  onClose,
}) => {
  const [sortBy, setSortBy] = useState<RankingSortField>('monstersSlain');
  const [entries, setEntries] = useState<RankingEntryDto[]>([]);
  const [totalPlayers, setTotalPlayers] = useState<number>(0);
  const [me, setMe] = useState<{
    eligible: boolean;
    reason?: string;
    rank: number | null;
    entry: RankingEntryDto | null;
  } | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedProfile, setSelectedProfile] = useState<PublicPlayerMatchProfileDto | null>(null);
  const [loadingTag, setLoadingTag] = useState<string | null>(null);
  const [detailNotice, setDetailNotice] = useState<string | null>(null);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    if (authUser && !authUser.isAnonymous && authUser.emailVerified) {
      await flushPendingRankingRuns(authUser).catch(() => undefined);
    }
    const data = await fetchGlobalLeaderboard(authUser, sortBy);
    setEntries(data.entries);
    setTotalPlayers(data.totalPlayers);
    setMe(data.me);
    setLoading(false);
  }, [authUser, sortBy]);

  const handleOpenMatchDetails = useCallback(
    async (row: RankingEntryDto) => {
      triggerUiTick('select');
      setDetailNotice(null);
      setLoadingTag(row.tag);
      const profile = await fetchPlayerMatchDetails(row.tag, sortBy, authUser);
      setLoadingTag(null);
      if (profile) {
        setSelectedProfile(profile);
      } else {
        setDetailNotice(`Não foi possível carregar os detalhes da partida de ${row.displayName} ${row.tag}.`);
      }
    },
    [authUser, sortBy]
  );

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && !selectedProfile) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, selectedProfile]);

  const isRegistered = Boolean(authUser && !authUser.isAnonymous && authUser.emailVerified);

  return (
    <>
      <GrimoireFolio
        title="Ranking Global do Abismo"
        subtitle={`Clique em qualquer jogador para inspecionar a build e estatísticas da partida (${totalPlayers} sobreviventes)`}
        icon={<PixelTrophyIcon className="w-6 h-6" unlocked={true} />}
        headerRight={
          <button
            type="button"
            onClick={() => {
              triggerUiTick('select');
              void loadBoard();
            }}
            disabled={loading}
            className="px-2.5 py-1.5 pixel-btn-stone font-pixel-ui text-[10px] font-bold text-[#f3d078] flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
        }
        onClose={onClose}
        closeLabel="Fechar Ranking Global"
        maxWidthClass="max-w-4xl"
      >
        {/* Account Eligibility & Personal Rank Banner */}
        <div className="instrument-bar p-3 mb-3 border-l-4 border-l-[#c89d54] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          {isRegistered ? (
            me?.entry ? (
              <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-pixel-ui text-xs font-bold text-[#7ac78f] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Sua Posição: #{me.rank}</span>
                  </span>
                  <span className="font-pixel text-lg text-[#f3d078]">
                    {me.entry.displayName} <span className="text-[#9e8f7a]">{me.entry.tag}</span>
                  </span>
                  <span className="font-pixel text-base text-[#e8dcc8] tabular-nums">
                    Abates: <strong>{formatCompactNumber(me.entry.monstersSlain)}</strong> · Dano:{' '}
                    <strong>{formatCompactNumber(me.entry.totalDamageDealt)}</strong> · Melhor Onda:{' '}
                    <strong>{me.entry.bestWave}</strong> ({me.entry.matchesCount} partidas)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => me.entry && void handleOpenMatchDetails(me.entry)}
                  className="px-2.5 py-1 pixel-btn-stone border-[#7ac78f] font-pixel-ui text-[10px] text-[#7ac78f] cursor-pointer shrink-0"
                >
                  Minha Build ▸
                </button>
              </div>
            ) : (
              <div className="font-pixel text-lg text-[#e8dcc8]">
                Conta verificada pronta! Conclua uma partida no Modo Infinito ou Masmorra Solo para gravar seu registro.
              </div>
            )
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <span className="font-pixel text-lg text-[#e8dcc8]">
                {me?.reason ||
                  'Ranking público aberto a todos! Entre com uma conta Google verificada para registrar suas partidas, conquistas e personagens na nuvem.'}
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

        {detailNotice && (
          <div className="instrument-bar p-2 mb-2 border-l-4 border-l-[#ef4444] font-pixel text-base text-[#fca5a5] shrink-0">
            {detailNotice}
          </div>
        )}

        {/* Ranking Category Selector */}
        <GrimoireTabNav<RankingSortField>
          activeId={sortBy}
          onSelect={setSortBy}
          ariaLabel="Ordenação do Ranking Global"
          items={[
            {
              id: 'monstersSlain',
              label: 'Monstros Abatidos',
              icon: <PixelSkullIcon className="w-4 h-4" color="#ef4444" />,
            },
            {
              id: 'totalDamageDealt',
              label: 'Dano Total',
              icon: <PixelSwordIcon className="w-4 h-4" />,
            },
            {
              id: 'bestWave',
              label: 'Melhor Onda',
              icon: <PixelCrownIcon className="w-4 h-4" />,
            },
          ]}
        />

        {/* Leaderboard Table */}
        <div className="flex-1 min-h-0 overflow-y-auto touch-pan-y overscroll-contain pr-1">
          {loading && entries.length === 0 ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              Consultando registros do Abismo...
            </div>
          ) : entries.length === 0 ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              Nenhum sobrevivente registrado ainda. Conclua a primeira expedição com uma conta Google verificada!
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="grid grid-cols-12 gap-2 px-3 py-1.5 border-b-2 border-[#33271e] font-pixel-ui text-[10px] text-[#9e8f7a] uppercase">
                <div className="col-span-2 sm:col-span-1">#</div>
                <div className="col-span-5 sm:col-span-4">Sobrevivente</div>
                <div className="col-span-2 text-right flex items-center justify-end gap-1">
                  <Skull className="w-3 h-3 text-[#ef4444] hidden sm:inline" />
                  <span>Abates</span>
                </div>
                <div className="col-span-3 text-right flex items-center justify-end gap-1">
                  <Sword className="w-3 h-3 text-[#f3d078] hidden sm:inline" />
                  <span>Dano</span>
                </div>
                <div className="hidden sm:flex sm:col-span-2 text-right items-center justify-end gap-1">
                  <Trophy className="w-3 h-3 text-[#7ac78f]" />
                  <span>Onda</span>
                </div>
              </div>

              {entries.map((row) => {
                const rankColor =
                  row.rank === 1
                    ? '#f3d078'
                    : row.rank === 2
                    ? '#e2e8f0'
                    : row.rank === 3
                    ? '#d98a4e'
                    : '#9e8f7a';
                const isRowLoading = loadingTag === row.tag;
                return (
                  <button
                    key={`${row.rank}_${row.tag}`}
                    type="button"
                    data-testid={`leaderboard-row-${row.rank}`}
                    aria-label={`Ver detalhes da partida de ${row.displayName} ${row.tag}`}
                    onClick={() => void handleOpenMatchDetails(row)}
                    className={`w-full text-left grid grid-cols-12 gap-2 items-center px-3 py-2.5 border-2 cursor-pointer transition-colors ${
                      row.isSelf
                        ? 'bg-[#1a291e] border-[#7ac78f] hover:border-[#f3d078]'
                        : 'bg-[#140e0b] border-[#2e231b] hover:bg-[#1e1611] hover:border-[#c89d54]'
                    }`}
                  >
                    <div
                      className="col-span-2 sm:col-span-1 font-pixel-ui text-xs font-bold tabular-nums"
                      style={{ color: rankColor }}
                    >
                      #{row.rank}
                    </div>

                    <div className="col-span-5 sm:col-span-4 min-w-0">
                      <div className="font-pixel-ui text-xs font-bold text-[#e8dcc8] truncate">
                        {row.displayName}{' '}
                        <span className="text-[#9e8f7a] font-normal">{row.tag}</span>
                        {row.isSelf && (
                          <span className="ml-1.5 text-[10px] text-[#7ac78f]">(VOCÊ)</span>
                        )}
                      </div>
                      <div className="font-pixel text-sm text-[#9e8f7a] sm:hidden">
                        Onda {row.bestWave} · {isRowLoading ? 'Abrindo...' : 'Toque p/ build ▸'}
                      </div>
                    </div>

                    <div className="col-span-2 text-right font-pixel text-lg text-[#e8dcc8] tabular-nums">
                      {formatCompactNumber(row.monstersSlain)}
                    </div>

                    <div className="col-span-3 text-right font-pixel text-lg text-[#f3d078] tabular-nums">
                      {formatCompactNumber(row.totalDamageDealt)}
                    </div>

                    <div className="hidden sm:flex sm:col-span-2 text-right font-pixel text-lg text-[#7ac78f] tabular-nums items-center justify-end gap-1.5">
                      <span>
                        W{row.bestWave} ({row.matchesCount}x)
                      </span>
                      <span className="text-xs text-[#c89d54]">
                        {isRowLoading ? '...' : '▸'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </GrimoireFolio>

      {selectedProfile && (
        <MatchDetailModal
          profile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
        />
      )}
    </>
  );
};
