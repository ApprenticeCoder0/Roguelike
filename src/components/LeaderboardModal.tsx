import React, { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, RefreshCw, ShieldCheck, Skull, Sword, Trophy, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  fetchGlobalLeaderboard,
  fetchMyPlayerName,
  fetchPlayerMatchDetails,
  flushPendingRankingRuns,
  updateMyPlayerName,
  type PlayerDisplayNameProfile,
  type PublicPlayerMatchProfileDto,
  type RankingEntryDto,
  type RankingSortField,
} from '../firebase';
import { validatePlayerDisplayNameInput } from '../game/firestoreHelpers';
import { INFINITE_ARENA_LIST, type InfiniteArenaId } from '../game/arenas';
import {
  fetchNeonRankings,
  type NeonRankingEntry,
} from '../services/neonEconomyClient';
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
  initialPlayerName?: PlayerDisplayNameProfile | null;
  onPlayerNameUpdated?: (profile: PlayerDisplayNameProfile) => void;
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
  initialPlayerName = null,
  onPlayerNameUpdated,
  onSignIn,
  onClose,
}) => {
  const [boardSource, setBoardSource] = useState<'legacy' | 'neon'>('neon');
  const [neonArenaId, setNeonArenaId] = useState<InfiniteArenaId>('basalt_ruins');
  const [neonScope, setNeonScope] = useState<'all_time' | 'weekly' | 'season'>('all_time');
  const [neonEntries, setNeonEntries] = useState<NeonRankingEntry[]>([]);
  const [neonPeriodLabel, setNeonPeriodLabel] = useState<string>('');
  const [neonLoading, setNeonLoading] = useState<boolean>(false);
  const [neonError, setNeonError] = useState<string | null>(null);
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
  const [legacyError, setLegacyError] = useState<string | null>(null);
  const [legacyFromCache, setLegacyFromCache] = useState<boolean>(false);
  const [selectedProfile, setSelectedProfile] = useState<PublicPlayerMatchProfileDto | null>(null);
  const [loadingTag, setLoadingTag] = useState<string | null>(null);
  const [detailNotice, setDetailNotice] = useState<string | null>(null);

  const [playerNameProfile, setPlayerNameProfile] = useState<PlayerDisplayNameProfile | null>(
    initialPlayerName
  );
  const [editingName, setEditingName] = useState<boolean>(false);
  const [draftName, setDraftName] = useState<string>(initialPlayerName?.displayName || '');
  const [savingName, setSavingName] = useState<boolean>(false);
  const [nameFeedback, setNameFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const isRegistered = Boolean(authUser && !authUser.isAnonymous && authUser.emailVerified);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setLegacyError(null);
    if (authUser && !authUser.isAnonymous && authUser.emailVerified) {
      await flushPendingRankingRuns(authUser).catch(() => undefined);
    }
    const [data, fetchedName] = await Promise.all([
      fetchGlobalLeaderboard(authUser, sortBy),
      authUser && !authUser.isAnonymous && authUser.emailVerified
        ? fetchMyPlayerName(authUser).catch(() => null)
        : Promise.resolve(null),
    ]);
    setEntries(data.entries);
    setTotalPlayers(data.totalPlayers);
    setMe(data.me);
    setLegacyError(data.error || null);
    setLegacyFromCache(Boolean(data.fromCache));
    if (fetchedName) {
      setPlayerNameProfile(fetchedName);
      onPlayerNameUpdated?.(fetchedName);
    }
    setLoading(false);
  }, [authUser, onPlayerNameUpdated, sortBy]);

  const handleStartEditName = () => {
    triggerUiTick('select');
    const currentDisplay =
      playerNameProfile?.displayName || me?.entry?.displayName || 'Sobrevivente';
    setDraftName(currentDisplay);
    setNameFeedback(null);
    setEditingName(true);
  };

  const handleSaveName = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!authUser || savingName) return;
    const localCheck = validatePlayerDisplayNameInput(draftName);
    if (!localCheck.ok) {
      setNameFeedback({ text: localCheck.reason || 'Nome de Jogador inválido.', ok: false });
      return;
    }
    setSavingName(true);
    setNameFeedback(null);
    const res = await updateMyPlayerName(authUser, localCheck.normalized);
    setSavingName(false);
    if (!res.ok || !res.displayName) {
      setNameFeedback({
        text: res.reason || 'Não foi possível salvar o Nome de Jogador.',
        ok: false,
      });
      return;
    }
    const updatedProfile: PlayerDisplayNameProfile = {
      displayName: res.displayName,
      tag: res.tag || playerNameProfile?.tag || me?.entry?.tag || '#0000',
      isCustom: true,
    };
    triggerUiTick('toggle');
    setPlayerNameProfile(updatedProfile);
    onPlayerNameUpdated?.(updatedProfile);
    setEditingName(false);
    setNameFeedback({
      text: `Nome atualizado para "${updatedProfile.displayName} ${updatedProfile.tag}"!`,
      ok: true,
    });
    void loadBoard();
  };

  const handleOpenMatchDetails = useCallback(
    async (row: RankingEntryDto) => {
      triggerUiTick('select');
      setDetailNotice(null);
      setLoadingTag(row.tag);
      const profile = await fetchPlayerMatchDetails(
        row.tag,
        sortBy,
        authUser,
        row.isSelf ? authUser?.uid : undefined
      );
      setLoadingTag(null);
      if (profile) {
        setSelectedProfile(profile);
      } else {
        setDetailNotice(`Não foi possível carregar os detalhes da partida de ${row.displayName} ${row.tag}.`);
      }
    },
    [authUser, sortBy]
  );

  const loadNeonBoard = useCallback(async () => {
    setNeonLoading(true);
    setNeonError(null);
    const res = await fetchNeonRankings({
      arenaId: neonArenaId,
      scope: neonScope,
      limit: 50,
    });
    if (res.ok) {
      setNeonEntries(res.data.entries);
      if (res.data.scope === 'weekly' && res.data.weekKey) {
        setNeonPeriodLabel(`Semana ${res.data.weekKey}`);
      } else if (res.data.scope === 'season' && res.data.seasonId) {
        setNeonPeriodLabel(`Temporada ${res.data.seasonId}`);
      } else {
        setNeonPeriodLabel('Histórico Geral');
      }
    } else {
      setNeonEntries([]);
      setNeonError(res.error);
    }
    setNeonLoading(false);
  }, [neonArenaId, neonScope]);

  useEffect(() => {
    if (boardSource === 'neon') {
      void loadNeonBoard();
    }
  }, [boardSource, loadNeonBoard]);

  useEffect(() => {
    void loadBoard();
  }, [boardSource, loadBoard]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && !selectedProfile) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (editingName) {
          setEditingName(false);
          setNameFeedback(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [editingName, onClose, selectedProfile]);

  const shownDisplayName =
    playerNameProfile?.displayName || me?.entry?.displayName || 'Sobrevivente';
  const shownTag = me?.entry?.tag || playerNameProfile?.tag || '';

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
              if (boardSource === 'neon') void loadNeonBoard();
              else void loadBoard();
            }}
            disabled={boardSource === 'neon' ? neonLoading : loading}
            className="px-2.5 py-1.5 pixel-btn-stone font-pixel-ui text-[10px] font-bold text-[#f3d078] flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${(boardSource === 'neon' ? neonLoading : loading) ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
        }
        onClose={onClose}
        closeLabel="Fechar Ranking Global"
        maxWidthClass="max-w-4xl"
      >
        {/* Account Eligibility, Custom Display Name & Personal Rank Banner */}
        <div className="instrument-bar p-3 mb-3 border-l-4 border-l-[#c89d54] flex flex-col gap-2.5 shrink-0">
          {isRegistered ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 min-w-0">
                  {me?.entry ? (
                    <span className="font-pixel-ui text-xs font-bold text-[#7ac78f] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Sua Posição: #{me.rank}</span>
                    </span>
                  ) : (
                    <span className="font-pixel-ui text-xs font-bold text-[#7ac78f] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Conta Verificada</span>
                    </span>
                  )}

                  <span className="font-pixel text-lg text-[#f3d078] break-words">
                    Nome: <strong>{shownDisplayName}</strong>{' '}
                    {shownTag && <span className="text-[#9e8f7a]">{shownTag}</span>}
                  </span>

                  {authUser?.email && (
                    <span className="font-pixel text-base text-[#9e8f7a] break-all sm:break-normal max-w-full">
                      Gmail: {authUser.email}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!editingName && (
                    <button
                      type="button"
                      data-testid="edit-player-name-btn"
                      onClick={handleStartEditName}
                      className="px-2.5 py-1 pixel-btn-stone border-[#c89d54] font-pixel-ui text-[10px] text-[#f3d078] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Alterar Nome</span>
                    </button>
                  )}
                  {me?.entry && (
                    <button
                      type="button"
                      onClick={() => me.entry && void handleOpenMatchDetails(me.entry)}
                      className="px-2.5 py-1 pixel-btn-stone border-[#7ac78f] font-pixel-ui text-[10px] text-[#7ac78f] cursor-pointer"
                    >
                      Minha Build ▸
                    </button>
                  )}
                </div>
              </div>

              {me?.entry ? (
                <div className="font-pixel text-base text-[#e8dcc8] tabular-nums">
                  Abates: <strong>{formatCompactNumber(me.entry.monstersSlain)}</strong> · Dano:{' '}
                  <strong>{formatCompactNumber(me.entry.totalDamageDealt)}</strong> · Melhor Onda:{' '}
                  <strong>{me.entry.bestWave}</strong> ({me.entry.matchesCount} partidas)
                </div>
              ) : (
                <div className="font-pixel text-base text-[#c4b59e]">
                  Defina seu Nome de Jogador público acima e conclua uma partida no Modo Infinito ou Masmorra Solo para entrar no ranking.
                </div>
              )}

              {editingName && (
                <form
                  onSubmit={(e) => void handleSaveName(e)}
                  className="bg-[#0e0a07] border-2 border-[#4d3b2d] p-2.5 flex flex-col sm:flex-row sm:items-center gap-2"
                >
                  <div className="flex-1 min-w-0">
                    <label
                      htmlFor="player-display-name-input"
                      className="block font-pixel-ui text-[9px] text-[#c89d54] uppercase mb-1"
                    >
                      Nome de Jogador Público (2–18 caracteres · sem @ · tag {shownTag} mantida)
                    </label>
                    <input
                      id="player-display-name-input"
                      data-testid="player-name-input"
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      maxLength={18}
                      autoFocus
                      placeholder="Ex: Arquimago_Kael"
                      className="w-full px-2.5 py-1.5 bg-[#17120e] border-2 border-[#8c6626] focus:border-[#f3d078] outline-none font-pixel text-lg text-[#fff5e4]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 sm:self-end shrink-0">
                    <button
                      type="submit"
                      data-testid="save-player-name-btn"
                      disabled={savingName}
                      className="px-3 py-1.5 seal-btn-crimson font-pixel-ui text-[10px] font-bold text-[#f3d078] flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{savingName ? 'Salvando...' : 'Salvar'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={savingName}
                      onClick={() => {
                        triggerUiTick('select');
                        setEditingName(false);
                        setNameFeedback(null);
                      }}
                      className="px-2.5 py-1.5 pixel-btn-stone font-pixel-ui text-[10px] text-[#e8dcc8] flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </form>
              )}

              {nameFeedback && (
                <div
                  data-testid="player-name-feedback"
                  className={`px-2.5 py-1.5 border-l-4 font-pixel text-base ${
                    nameFeedback.ok
                      ? 'bg-[#132418] border-l-[#7ac78f] text-[#bbf7d0]'
                      : 'bg-[#2a1212] border-l-[#ef4444] text-[#fca5a5]'
                  }`}
                >
                  {nameFeedback.text}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <span className="font-pixel text-lg text-[#e8dcc8]">
                {me?.reason ||
                  'Ranking público aberto a todos! Entre com uma conta Google verificada para escolher seu Nome de Jogador e registrar suas partidas na nuvem.'}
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

        {/* Source Switcher: Neon Map Rankings vs Legacy Global Ranking */}
        <div className="flex flex-wrap items-center gap-1.5 mb-2 shrink-0">
          <button
            type="button"
            data-testid="ranking-source-neon"
            aria-pressed={boardSource === 'neon'}
            onClick={() => {
              triggerUiTick('select');
              setBoardSource('neon');
            }}
            className={`px-3 py-1.5 border-2 font-pixel-ui text-[10px] font-bold cursor-pointer ${
              boardSource === 'neon'
                ? 'bg-[#2b1f13] border-[#f3d078] text-[#f3d078]'
                : 'pixel-btn-stone border-[#33271e] text-[#c4b59e]'
            }`}
          >
            Por Mapa &amp; Temporada
          </button>
          <button
            type="button"
            data-testid="ranking-source-legacy"
            aria-pressed={boardSource === 'legacy'}
            onClick={() => {
              triggerUiTick('select');
              setBoardSource('legacy');
            }}
            className={`px-3 py-1.5 border-2 font-pixel-ui text-[10px] font-bold cursor-pointer ${
              boardSource === 'legacy'
                ? 'bg-[#2b1f13] border-[#f3d078] text-[#f3d078]'
                : 'pixel-btn-stone border-[#33271e] text-[#c4b59e]'
            }`}
          >
            Global (Histórico)
          </button>
        </div>

        {boardSource === 'neon' ? (
          <>
            <div className="instrument-bar p-2.5 mb-2 space-y-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all_time', 'weekly', 'season'] as const).map((sc) => {
                  const active = neonScope === sc;
                  const label =
                    sc === 'all_time'
                      ? 'Geral'
                      : sc === 'weekly'
                      ? 'Semanal'
                      : 'Temporada (28d)';
                  return (
                    <button
                      key={sc}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        triggerUiTick('select');
                        setNeonScope(sc);
                      }}
                      className={`px-2.5 py-1 border font-pixel-ui text-[10px] font-bold cursor-pointer ${
                        active
                          ? 'bg-[#1c1326] border-[#c084fc] text-[#f3e8ff]'
                          : 'pixel-btn-stone border-[#33271e] text-[#c4b59e]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
                {neonPeriodLabel && (
                  <span className="ml-auto font-pixel text-sm text-[#9e8f7a]">
                    {neonPeriodLabel}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1">
                {INFINITE_ARENA_LIST.map((arena) => {
                  const active = neonArenaId === arena.id;
                  return (
                    <button
                      key={arena.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        triggerUiTick('select');
                        setNeonArenaId(arena.id);
                      }}
                      className={`px-2 py-1 border font-pixel-ui text-[9px] font-bold truncate cursor-pointer last:col-span-2 sm:last:col-span-1 ${
                        active
                          ? 'bg-[#2b1f13] border-[#f3d078] text-[#f3d078]'
                          : 'pixel-btn-stone border-[#33271e] text-[#c4b59e]'
                      }`}
                    >
                      {arena.namePt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1">
              {neonError ? (
                <div className="instrument-bar p-6 text-center font-pixel text-lg text-[#fca5a5]">
                  {neonError}
                </div>
              ) : neonLoading && neonEntries.length === 0 ? (
                <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
                  Consultando ranking do mapa...
                </div>
              ) : neonEntries.length === 0 ? (
                <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
                  Nenhum registro neste mapa/período ainda. Conclua uma expedição com conta Google verificada!
                </div>
              ) : (
                <div className="space-y-1.5 min-w-0">
                  <div className="grid grid-cols-12 gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 border-b-2 border-[#33271e] font-pixel-ui text-[9px] sm:text-[10px] text-[#9e8f7a] uppercase min-w-0">
                    <div className="col-span-2 sm:col-span-1">#</div>
                    <div className="col-span-5 sm:col-span-4 truncate">Sobrevivente</div>
                    <div className="col-span-2 text-right truncate">Onda</div>
                    <div className="col-span-3 text-right truncate">Abates</div>
                    <div className="hidden sm:block sm:col-span-2 text-right truncate">Score</div>
                  </div>
                  {neonEntries.map((row) => (
                    <div
                      key={`${row.rank}-${row.publicTag}`}
                      className="grid grid-cols-12 gap-1.5 sm:gap-2 items-center px-2 sm:px-3 py-2 instrument-bar"
                    >
                      <div className="col-span-2 sm:col-span-1 font-pixel-ui text-xs font-bold text-[#f3d078] tabular-nums">
                        #{row.rank}
                      </div>
                      <div className="col-span-5 sm:col-span-4 min-w-0 truncate font-pixel text-base sm:text-lg text-[#e8dcc8]">
                        {row.displayName}{' '}
                        <span className="text-[#9e8f7a]">{row.publicTag}</span>
                      </div>
                      <div className="col-span-2 text-right font-pixel text-sm sm:text-lg text-[#7ac78f] tabular-nums">
                        W{row.bestWave}
                      </div>
                      <div className="col-span-3 text-right font-pixel text-sm sm:text-lg text-[#e8dcc8] tabular-nums">
                        {formatCompactNumber(row.bestKills)}
                      </div>
                      <div className="hidden sm:block sm:col-span-2 text-right font-pixel text-base text-[#f3d078] tabular-nums">
                        {formatCompactNumber(row.score)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
        <>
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
        <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1">
          {legacyFromCache && !legacyError && entries.length > 0 && (
            <div className="instrument-bar p-2 mb-2 border-l-4 border-l-[#f59e0b] font-pixel text-sm text-[#fde68a]">
              Exibindo dados em cache local (sem resposta recente do servidor Firestore). Clique em Atualizar para tentar sincronizar.
            </div>
          )}
          {legacyError ? (
            <div className="instrument-bar p-6 text-center space-y-2 border-l-4 border-l-[#ef4444]">
              <div className="font-pixel-ui text-xs font-bold text-[#fca5a5]">
                Não foi possível carregar o Ranking Histórico do Firestore
              </div>
              <div className="font-pixel text-base text-[#e8dcc8] break-words">
                {legacyError}
              </div>
            </div>
          ) : loading && entries.length === 0 ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              Consultando registros do Abismo...
            </div>
          ) : entries.length === 0 ? (
            <div className="instrument-bar p-8 text-center font-pixel text-xl text-[#9e8f7a]">
              Nenhum sobrevivente registrado ainda. Conclua a primeira expedição com uma conta Google verificada!
            </div>
          ) : (
            <div className="space-y-1.5 min-w-0">
              <div className="grid grid-cols-12 gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 border-b-2 border-[#33271e] font-pixel-ui text-[9px] sm:text-[10px] text-[#9e8f7a] uppercase min-w-0">
                <div className="col-span-2 sm:col-span-1 min-w-0">#</div>
                <div className="col-span-5 sm:col-span-4 min-w-0 truncate">Sobrevivente</div>
                <div className="col-span-2 text-right flex items-center justify-end gap-1 min-w-0">
                  <Skull className="w-3 h-3 text-[#ef4444] hidden sm:inline shrink-0" />
                  <span className="truncate">Abates</span>
                </div>
                <div className="col-span-3 text-right flex items-center justify-end gap-1 min-w-0">
                  <Sword className="w-3 h-3 text-[#f3d078] hidden sm:inline shrink-0" />
                  <span className="truncate">Dano</span>
                </div>
                <div className="hidden sm:flex sm:col-span-2 text-right items-center justify-end gap-1 min-w-0">
                  <Trophy className="w-3 h-3 text-[#7ac78f] shrink-0" />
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
                    className={`w-full text-left grid grid-cols-12 gap-1.5 sm:gap-2 items-center px-2 sm:px-3 py-2.5 border-2 cursor-pointer transition-colors min-w-0 ${
                      row.isSelf
                        ? 'bg-[#1a291e] border-[#7ac78f] hover:border-[#f3d078]'
                        : 'bg-[#140e0b] border-[#2e231b] hover:bg-[#1e1611] hover:border-[#c89d54]'
                    }`}
                  >
                    <div
                      className="col-span-2 sm:col-span-1 font-pixel-ui text-[10px] sm:text-xs font-bold tabular-nums min-w-0 truncate"
                      style={{ color: rankColor }}
                    >
                      #{row.rank}
                    </div>

                    <div className="col-span-5 sm:col-span-4 min-w-0">
                      <div className="font-pixel-ui text-[11px] sm:text-xs font-bold text-[#e8dcc8] truncate">
                        {row.displayName}{' '}
                        <span className="text-[#9e8f7a] font-normal">{row.tag}</span>
                        {row.isSelf && (
                          <span className="ml-1.5 text-[10px] text-[#7ac78f]">(VOCÊ)</span>
                        )}
                      </div>
                      <div className="font-pixel text-sm text-[#9e8f7a] sm:hidden truncate">
                        Onda {row.bestWave} · {isRowLoading ? 'Abrindo...' : 'Toque p/ build ▸'}
                      </div>
                    </div>

                    <div className="col-span-2 text-right font-pixel text-sm sm:text-lg text-[#e8dcc8] tabular-nums min-w-0 truncate">
                      {formatCompactNumber(row.monstersSlain)}
                    </div>

                    <div className="col-span-3 text-right font-pixel text-sm sm:text-lg text-[#f3d078] tabular-nums min-w-0 truncate">
                      {formatCompactNumber(row.totalDamageDealt)}
                    </div>

                    <div className="hidden sm:flex sm:col-span-2 text-right font-pixel text-lg text-[#7ac78f] tabular-nums items-center justify-end gap-1.5 min-w-0">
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
        </>
        )}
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
