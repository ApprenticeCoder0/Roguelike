import React from 'react';
import {
  ListMusic,
  Music,
  Pause,
  Search,
  SkipBack,
  SkipForward,
  VolumeX,
  X,
} from 'lucide-react';
import { sound, type AudioSettingsState, type MusicPlaybackSnapshot } from '../game/audio';
import { filterMusicTracks, resolveMusicIndicatorState } from '../game/musicPlaylist';
import { triggerUiTick } from './grimoire/AbyssalPrimitives';

export function useMusicPlaybackIndicator() {
  const [musicState, setMusicState] = React.useState<MusicPlaybackSnapshot>(() =>
    sound.getMusicState()
  );
  const [audioSettings, setAudioSettings] = React.useState<AudioSettingsState>(() =>
    sound.getSettings()
  );

  React.useEffect(() => {
    setMusicState(sound.getMusicState());
    setAudioSettings(sound.getSettings());
    const unsubMusic = sound.subscribeMusicState(setMusicState);
    const unsubSettings = sound.subscribeSettings(setAudioSettings);
    return () => {
      unsubMusic();
      unsubSettings();
    };
  }, []);

  const view = React.useMemo(
    () =>
      resolveMusicIndicatorState({
        status: musicState.status,
        trackTitle: musicState.currentTrack?.title,
        isMuted: audioSettings.isMuted,
        ambientEnabled: audioSettings.ambientEnabled,
      }),
    [musicState.status, musicState.currentTrack?.title, audioSettings.isMuted, audioSettings.ambientEnabled]
  );

  return {
    musicState,
    audioSettings,
    view,
  };
}

const PixelEqualizerGlyph: React.FC<{ active: boolean; muted: boolean; paused: boolean }> = ({
  active,
  muted,
  paused,
}) => {
  if (muted) {
    return <VolumeX className="w-3.5 h-3.5 text-[#9e8f7a] shrink-0" aria-hidden="true" />;
  }
  if (paused) {
    return <Pause className="w-3 h-3 text-[#d98a4e] shrink-0" aria-hidden="true" />;
  }
  if (!active) {
    return <Music className="w-3.5 h-3.5 text-[#c89d54] shrink-0" aria-hidden="true" />;
  }
  return (
    <span className="inline-flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
      <span className="w-[2px] h-2 bg-[#f3d078] animate-pulse" />
      <span
        className="w-[2px] h-3 bg-[#7ac78f] animate-pulse"
        style={{ animationDelay: '150ms' }}
      />
      <span
        className="w-[2px] h-1.5 bg-[#f3d078] animate-pulse"
        style={{ animationDelay: '300ms' }}
      />
    </span>
  );
};

interface MusicNowPlayingProps {
  variant?: 'compact' | 'panel' | 'hud';
  allowSkip?: boolean;
  className?: string;
  testId?: string;
}

export const MusicNowPlaying: React.FC<MusicNowPlayingProps> = ({
  variant = 'compact',
  allowSkip = true,
  className = '',
  testId = 'music-now-playing',
}) => {
  const { musicState, view } = useMusicPlaybackIndicator();
  const [hudFlashVisible, setHudFlashVisible] = React.useState(false);
  const [isListOpen, setIsListOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const lastTrackIdRef = React.useRef<string | null>(null);

  const allTracks = React.useMemo(() => sound.getMusicPlaylistTracks(), []);
  const filteredTracks = React.useMemo(
    () => filterMusicTracks(allTracks, searchQuery),
    [allTracks, searchQuery]
  );

  React.useEffect(() => {
    if (variant !== 'hud') return;
    const currentId = musicState.currentTrack?.id || null;
    if (currentId && musicState.status === 'playing' && currentId !== lastTrackIdRef.current) {
      lastTrackIdRef.current = currentId;
      setHudFlashVisible(true);
      const timer = window.setTimeout(() => {
        setHudFlashVisible(false);
      }, 4500);
      return () => window.clearTimeout(timer);
    }
    if (!currentId) {
      lastTrackIdRef.current = null;
    }
    return undefined;
  }, [variant, musicState.currentTrack?.id, musicState.status]);

  if (!view.visible) {
    return null;
  }

  const handlePrevious = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.blur();
    triggerUiTick('select');
    sound.previousMusicTrack();
  };

  const handleSkip = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.blur();
    triggerUiTick('select');
    sound.skipMusicTrack();
  };

  const handleSelectTrack = (e: React.MouseEvent<HTMLButtonElement>, trackId: string) => {
    e.stopPropagation();
    e.currentTarget.blur();
    triggerUiTick('select');
    sound.selectMusicTrack(trackId);
  };

  const trackNumberLabel =
    musicState.currentTrackIndex >= 0 && musicState.totalCount > 0
      ? `${String(musicState.currentTrackIndex + 1).padStart(2, '0')}/${musicState.totalCount}`
      : null;

  if (variant === 'panel') {
    return (
      <div
        data-testid={testId}
        className={`instrument-bar border border-[#4d3b2d] bg-[#140f0c]/95 ${className}`}
      >
        <div className="px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-7 h-7 bg-[#1d1510] border border-[#8c6626] flex items-center justify-center shrink-0">
              <PixelEqualizerGlyph
                active={view.isActive}
                muted={view.isMutedOrDisabled}
                paused={view.isPaused}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-pixel-title text-[7px] sm:text-[8px] text-[#9e8f7a] uppercase tracking-wider">
                  TRILHA ATUAL
                </span>
                <span
                  className={`px-1 py-0.5 border font-pixel-title text-[7px] leading-none ${
                    view.isActive
                      ? 'bg-[#1a2e1f] border-[#4e9a67] text-[#7ac78f]'
                      : view.isPaused
                      ? 'bg-[#2a1a10] border-[#d98a4e] text-[#f3d078]'
                      : 'bg-[#1c1612] border-[#4d3b2d] text-[#c7b8a0]'
                  }`}
                >
                  {view.statusLabelPt.toUpperCase()}
                </span>
                {trackNumberLabel && (
                  <span className="font-pixel text-xs text-[#9e8f7a] tabular-nums leading-none">
                    {trackNumberLabel}
                  </span>
                )}
              </div>
              <div
                data-testid={`${testId}-title`}
                className={`font-pixel text-base sm:text-lg leading-tight truncate mt-0.5 ${
                  view.isMutedOrDisabled ? 'text-[#9e8f7a]' : 'text-[#f3d078]'
                }`}
                title={view.trackTitle}
              >
                {view.trackTitle}
              </div>
            </div>
          </div>

          {allowSkip && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handlePrevious}
                title="Voltar para a música anterior"
                aria-label="Voltar para a faixa anterior"
                className="pixel-btn-stone px-2 py-1.5 min-h-[34px] min-w-[34px] text-[#e8dcc8] hover:text-[#f3d078] flex items-center justify-center cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5 shrink-0" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerUiTick('tab');
                  setIsListOpen((prev) => !prev);
                }}
                aria-expanded={isListOpen}
                aria-label="Abrir lista de faixas"
                title="Buscar ou escolher trilha sonora"
                className={`pixel-btn-stone px-2 py-1.5 min-h-[34px] flex items-center gap-1 cursor-pointer font-pixel-title text-[7px] ${
                  isListOpen
                    ? 'border-[#c89d54] text-[#f3d078] bg-[#261c14]'
                    : 'text-[#e8dcc8] hover:text-[#f3d078]'
                }`}
              >
                <ListMusic className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">LISTA</span>
              </button>

              <button
                type="button"
                onClick={handleSkip}
                title="Avançar para a próxima música"
                aria-label="Avançar para a próxima faixa"
                className="pixel-btn-stone px-2 py-1.5 min-h-[34px] min-w-[34px] text-[#e8dcc8] hover:text-[#f3d078] flex items-center justify-center cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          )}
        </div>

        {allowSkip && isListOpen && (
          <div
            data-testid={`${testId}-list`}
            className="border-t border-[#33271e] bg-[#0e0a08] px-2.5 py-2 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-1.5 bg-[#16110d] border border-[#3d2e24] px-2 py-1">
              <Search className="w-3.5 h-3.5 text-[#9e8f7a] shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar trilha (ex: Abyss, Battle)..."
                aria-label="Buscar trilha musical"
                className="w-full bg-transparent text-[#e8dcc8] placeholder-[#6e5644] font-pixel text-sm sm:text-base focus:outline-none min-w-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca de trilha"
                  className="text-[#9e8f7a] hover:text-[#f3d078] p-0.5 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="max-h-[184px] overflow-y-auto touch-scroll-y space-y-1 pr-0.5">
              {filteredTracks.length === 0 ? (
                <div className="py-3 text-center font-pixel text-sm text-[#9e8f7a]">
                  Nenhuma faixa encontrada para &ldquo;{searchQuery.trim()}&rdquo;.
                </div>
              ) : (
                filteredTracks.map((track) => {
                  const catalogIndex = allTracks.findIndex((t) => t.id === track.id);
                  const isCurrent = musicState.currentTrack?.id === track.id;
                  const isFailed = musicState.failedTrackIds.includes(track.id);

                  return (
                    <button
                      key={track.id}
                      type="button"
                      disabled={isFailed}
                      onClick={(e) => handleSelectTrack(e, track.id)}
                      className={`w-full px-2 py-1.5 border text-left flex items-center justify-between gap-2 transition-colors min-h-[34px] ${
                        isFailed
                          ? 'bg-[#120d0a] border-[#261d17] text-[#6e5644] cursor-not-allowed opacity-60'
                          : isCurrent
                          ? 'bg-[#241b12] border-[#c89d54] text-[#f3d078] cursor-pointer'
                          : 'bg-[#15100c] border-[#2d221a] hover:border-[#8c6626] text-[#e8dcc8] hover:text-[#f3d078] cursor-pointer'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="font-pixel text-xs text-[#9e8f7a] tabular-nums shrink-0">
                          {String(catalogIndex + 1).padStart(2, '0')}.
                        </span>
                        <span className="font-pixel text-sm sm:text-base leading-tight truncate">
                          {track.title}
                        </span>
                      </span>
                      {isCurrent ? (
                        <span className="px-1 py-0.5 bg-[#1a2e1f] border border-[#4e9a67] font-pixel-title text-[6px] text-[#7ac78f] shrink-0">
                          ATUAL
                        </span>
                      ) : isFailed ? (
                        <span className="font-pixel-title text-[6px] text-[#c43c35] shrink-0">
                          INDISP.
                        </span>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'hud') {
    return (
      <div
        data-testid={testId}
        className={`items-center gap-1 px-2 py-1 bg-[#140f0c]/88 border border-[#4d3b2d] max-w-[245px] ${
          hudFlashVisible
            ? 'flex pointer-events-none md:pointer-events-auto'
            : 'hidden md:flex pointer-events-auto'
        } ${className}`}
        title={`Música atual: ${view.trackTitle} (${view.statusLabelPt})`}
      >
        {allowSkip && (
          <button
            type="button"
            tabIndex={-1}
            onClick={handlePrevious}
            title="Música anterior"
            aria-label="Voltar para a faixa anterior"
            className="hidden md:inline-flex items-center justify-center p-0.5 text-[#c7b8a0] hover:text-[#f3d078] cursor-pointer shrink-0"
          >
            <SkipBack className="w-3 h-3" />
          </button>
        )}
        <PixelEqualizerGlyph
          active={view.isActive}
          muted={view.isMutedOrDisabled}
          paused={view.isPaused}
        />
        <span
          className={`font-pixel text-xs sm:text-sm leading-none truncate ${
            view.isMutedOrDisabled
              ? 'text-[#9e8f7a]'
              : view.isActive
              ? 'text-[#f3d078]'
              : 'text-[#e8dcc8]'
          }`}
        >
          {view.trackTitle}
        </span>
        {allowSkip && (
          <button
            type="button"
            tabIndex={-1}
            onClick={handleSkip}
            title="Próxima faixa"
            aria-label="Avançar para a próxima faixa"
            className="hidden md:inline-flex items-center justify-center p-0.5 text-[#c7b8a0] hover:text-[#f3d078] cursor-pointer shrink-0"
          >
            <SkipForward className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  }

  // 'compact' variant
  return (
    <div
      data-testid={testId}
      className={`inline-flex items-center gap-2 px-2.5 py-1 bg-[#140f0c]/90 border border-[#4d3b2d] max-w-full min-w-0 ${className}`}
      title={`Música: ${view.trackTitle} · ${view.statusLabelPt}`}
    >
      {allowSkip && (
        <button
          type="button"
          onClick={handlePrevious}
          title="Voltar faixa musical"
          aria-label="Voltar para a faixa anterior"
          className="inline-flex items-center justify-center p-1 border border-[#3d2e24] hover:border-[#c89d54] bg-[#1c1510] text-[#c7b8a0] hover:text-[#f3d078] cursor-pointer shrink-0"
        >
          <SkipBack className="w-3 h-3" />
        </button>
      )}
      <PixelEqualizerGlyph
        active={view.isActive}
        muted={view.isMutedOrDisabled}
        paused={view.isPaused}
      />
      <span className="font-pixel-title text-[7px] text-[#9e8f7a] uppercase shrink-0">
        {view.isMutedOrDisabled
          ? view.statusLabelPt
          : view.isAwaitingUnlock
          ? 'TRILHA'
          : view.statusLabelPt}
      </span>
      <span
        className={`font-pixel text-sm sm:text-base leading-none truncate max-w-[190px] sm:max-w-[260px] ${
          view.isMutedOrDisabled ? 'text-[#9e8f7a]' : 'text-[#f3d078]'
        }`}
      >
        {view.trackTitle}
      </span>
      {allowSkip && (
        <button
          type="button"
          onClick={handleSkip}
          title="Trocar faixa musical"
          aria-label="Avançar para a próxima faixa"
          className="inline-flex items-center justify-center p-1 border border-[#3d2e24] hover:border-[#c89d54] bg-[#1c1510] text-[#c7b8a0] hover:text-[#f3d078] cursor-pointer shrink-0"
        >
          <SkipForward className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};
