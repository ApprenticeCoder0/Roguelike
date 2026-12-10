export interface MusicTrackDefinition {
  id: string;
  title: string;
  fileName: string;
  url: string;
}

const SUPPORTED_AUDIO_EXTENSIONS = ['.ogg', '.oga', '.mp3', '.wav', '.m4a', '.aac', '.opus', '.webm'];

export function isSupportedAudioFileName(fileName: string): boolean {
  const lower = fileName.trim().toLowerCase();
  return SUPPORTED_AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export const MUSIC_PLAYLIST_TRACKS: readonly MusicTrackDefinition[] = [
  {
    id: 'amateur_tournament_battle',
    title: 'Amateur Tournament Battle',
    fileName: 'Amateur_tournament_battle_75073e08.ogg',
    url: '/assets/aistudio/Amateur_tournament_battle_75073e08.ogg',
  },
  {
    id: 'began_to_the_battle',
    title: 'Began to the Battle',
    fileName: 'Began_to_the_battle_c4389df4.ogg',
    url: '/assets/aistudio/Began_to_the_battle_c4389df4.ogg',
  },
  {
    id: 'believe_in_victory',
    title: 'Believe in Victory',
    fileName: 'Believe_in_victory_4bdc729d.ogg',
    url: '/assets/aistudio/Believe_in_victory_4bdc729d.ogg',
  },
  {
    id: 'conflict',
    title: 'Conflict',
    fileName: 'Conflict_680ab789.ogg',
    url: '/assets/aistudio/Conflict_680ab789.ogg',
  },
  {
    id: 'fighting_for_moments_of_peace',
    title: 'Fighting for Moments of Peace',
    fileName: 'Fighting_for_moments_of_peace_e9a054bf.ogg',
    url: '/assets/aistudio/Fighting_for_moments_of_peace_e9a054bf.ogg',
  },
  {
    id: 'grand_tournament_battle',
    title: 'Grand Tournament Battle',
    fileName: 'Grand_tournament_battle_4d79a4f4.ogg',
    url: '/assets/aistudio/Grand_tournament_battle_4d79a4f4.ogg',
  },
  {
    id: 'intense_headwind',
    title: 'Intense Headwind',
    fileName: 'Intense_Headwind_d286dd1b.ogg',
    url: '/assets/aistudio/Intense_Headwind_d286dd1b.ogg',
  },
  {
    id: 'middle_level_tournament_battle',
    title: 'Middle-Level Tournament Battle',
    fileName: 'Middle-level_tournament_battle_4096d957.ogg',
    url: '/assets/aistudio/Middle-level_tournament_battle_4096d957.ogg',
  },
  {
    id: 'opening_of_mass_combat',
    title: 'Opening of Mass Combat',
    fileName: 'Opening_of_mass_combat_02a11c4d.ogg',
    url: '/assets/aistudio/Opening_of_mass_combat_02a11c4d.ogg',
  },
  {
    id: 'pursuing_the_past',
    title: 'Pursuing the Past',
    fileName: 'Pursuing_the_past_632921d3.ogg',
    url: '/assets/aistudio/Pursuing_the_past_632921d3.ogg',
  },
  {
    id: 'servant_of_abyss_lord',
    title: 'Servant of Abyss Lord',
    fileName: 'Servant_of_Abyss_Lord_026f3c52.ogg',
    url: '/assets/aistudio/Servant_of_Abyss_Lord_026f3c52.ogg',
  },
  {
    id: 'surprising_from_strangers',
    title: 'Surprising from Strangers',
    fileName: 'Surprising_from_strangers_767b0b65.ogg',
    url: '/assets/aistudio/Surprising_from_strangers_767b0b65.ogg',
  },
  {
    id: 'encounter_an_enemy',
    title: 'Encounter an Enemy',
    fileName: 'Encounter_an_enemy_9ecfaad1.oga',
    url: '/assets/aistudio/Encounter_an_enemy_9ecfaad1.oga',
  },
  {
    id: 'evil_forces',
    title: 'Evil Forces',
    fileName: 'Evil_forces_95087d19.oga',
    url: '/assets/aistudio/Evil_forces_95087d19.oga',
  },
  {
    id: 'fateful_showdown',
    title: 'Fateful Showdown',
    fileName: 'Fateful_showdown__1__242ede7e.oga',
    url: '/assets/aistudio/Fateful_showdown__1__242ede7e.oga',
  },
  {
    id: 'fighting_a_wanted_man',
    title: 'Fighting a Wanted Man',
    fileName: 'Fighting_a_wanted_man_f4dfcd57.oga',
    url: '/assets/aistudio/Fighting_a_wanted_man_f4dfcd57.oga',
  },
  {
    id: 'finals_game_of_a_tournament',
    title: 'Finals Game of a Tournament',
    fileName: 'Finals_game_of_a_tournament_678b451f.oga',
    url: '/assets/aistudio/Finals_game_of_a_tournament_678b451f.oga',
  },
  {
    id: 'foreign_foe',
    title: 'Foreign Foe',
    fileName: 'Foreign_foe_ec891f7c.oga',
    url: '/assets/aistudio/Foreign_foe_ec891f7c.oga',
  },
  {
    id: 'jewel_keeper',
    title: 'Jewel Keeper',
    fileName: 'Jewel_keeper_5fabaa46.oga',
    url: '/assets/aistudio/Jewel_keeper_5fabaa46.oga',
  },
  {
    id: 'the_awakened_outer_ones',
    title: 'The Awakened Outer Ones',
    fileName: 'The_awakened_outer_ones_36255460.oga',
    url: '/assets/aistudio/The_awakened_outer_ones_36255460.oga',
  },
];

export type MusicIndicatorPlaybackStatus =
  | 'stopped'
  | 'playing'
  | 'paused'
  | 'awaiting_unlock'
  | 'exhausted_silence';

export interface MusicIndicatorInput {
  status: MusicIndicatorPlaybackStatus;
  trackTitle: string | null | undefined;
  isMuted: boolean;
  ambientEnabled: boolean;
}

export interface MusicIndicatorView {
  visible: boolean;
  isActive: boolean;
  isPaused: boolean;
  isMutedOrDisabled: boolean;
  isAwaitingUnlock: boolean;
  statusLabelPt: string;
  trackTitle: string;
}

export function resolveMusicIndicatorState(input: MusicIndicatorInput): MusicIndicatorView {
  const title = (input.trackTitle || '').trim();
  if (input.status === 'exhausted_silence' || (input.status === 'stopped' && !title)) {
    return {
      visible: false,
      isActive: false,
      isPaused: false,
      isMutedOrDisabled: input.isMuted || !input.ambientEnabled,
      isAwaitingUnlock: false,
      statusLabelPt: 'Sem trilha',
      trackTitle: '',
    };
  }

  if (input.isMuted || !input.ambientEnabled) {
    return {
      visible: Boolean(title),
      isActive: false,
      isPaused: input.status === 'paused',
      isMutedOrDisabled: true,
      isAwaitingUnlock: false,
      statusLabelPt: !input.ambientEnabled ? 'Desativada' : 'Silenciada',
      trackTitle: title,
    };
  }

  if (input.status === 'awaiting_unlock') {
    return {
      visible: Boolean(title),
      isActive: false,
      isPaused: false,
      isMutedOrDisabled: false,
      isAwaitingUnlock: true,
      statusLabelPt: 'Toque p/ iniciar',
      trackTitle: title,
    };
  }

  if (input.status === 'paused') {
    return {
      visible: Boolean(title),
      isActive: false,
      isPaused: true,
      isMutedOrDisabled: false,
      isAwaitingUnlock: false,
      statusLabelPt: 'Em pausa',
      trackTitle: title,
    };
  }

  return {
    visible: Boolean(title),
    isActive: input.status === 'playing',
    isPaused: false,
    isMutedOrDisabled: false,
    isAwaitingUnlock: false,
    statusLabelPt: 'Tocando',
    trackTitle: title,
  };
}

export function shuffleTracks<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const raw = rng();
    const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999999, raw)) : 0;
    const j = Math.floor(clamped * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

export function filterMusicTracks(
  tracks: readonly MusicTrackDefinition[],
  query: string
): MusicTrackDefinition[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return tracks.slice();
  return tracks.filter(
    (t) =>
      t.title.toLowerCase().includes(normalized) ||
      t.fileName.toLowerCase().includes(normalized)
  );
}

/**
 * Pure, deterministic-capable background music rotation queue:
 * - Includes all valid tracks in a single general pool
 * - Randomizes cycle order without repeating tracks until every valid track has played
 * - Never repeats the same track consecutively across cycle boundaries when >= 2 tracks exist
 * - Preserves back/forward history and supports direct track selection
 * - Skips failed/unavailable tracks cleanly and yields null when none remain
 */
export class MusicRotationPlaylist {
  private static readonly MAX_HISTORY = 100;
  private readonly allTracks: MusicTrackDefinition[];
  private readonly rng: () => number;
  private failedIds = new Set<string>();
  private queue: MusicTrackDefinition[] = [];
  private backStack: MusicTrackDefinition[] = [];
  private forwardStack: MusicTrackDefinition[] = [];
  private currentTrack: MusicTrackDefinition | null = null;
  private lastPlayedId: string | null = null;
  private cyclesCompleted = 0;
  private hasStartedAnyCycle = false;

  constructor(
    tracks: readonly MusicTrackDefinition[] = MUSIC_PLAYLIST_TRACKS,
    rng: () => number = Math.random
  ) {
    this.rng = rng;
    const seenIds = new Set<string>();
    this.allTracks = tracks.filter((t) => {
      if (!t || !t.id || !t.url || !isSupportedAudioFileName(t.fileName || t.url)) {
        return false;
      }
      if (seenIds.has(t.id)) return false;
      seenIds.add(t.id);
      return true;
    });
  }

  public getAllTracks(): readonly MusicTrackDefinition[] {
    return this.allTracks;
  }

  public getAvailableTracks(): MusicTrackDefinition[] {
    return this.allTracks.filter((t) => !this.failedIds.has(t.id));
  }

  public getAvailableCount(): number {
    let count = 0;
    for (const track of this.allTracks) {
      if (!this.failedIds.has(track.id)) count++;
    }
    return count;
  }

  public getFailedTrackIds(): string[] {
    return Array.from(this.failedIds);
  }

  public isExhausted(): boolean {
    return this.getAvailableCount() === 0;
  }

  public getCurrentTrack(): MusicTrackDefinition | null {
    return this.currentTrack;
  }

  public getCurrentTrackIndex(): number {
    if (!this.currentTrack) return -1;
    return this.allTracks.findIndex((t) => t.id === this.currentTrack?.id);
  }

  public hasPreviousInHistory(): boolean {
    return this.backStack.some((t) => !this.failedIds.has(t.id));
  }

  public getLastPlayedId(): string | null {
    return this.lastPlayedId;
  }

  public getQueueSnapshot(): readonly MusicTrackDefinition[] {
    return this.queue.slice();
  }

  public getCyclesCompleted(): number {
    return this.cyclesCompleted;
  }

  private pushBackHistory(track: MusicTrackDefinition | null): void {
    if (!track || this.failedIds.has(track.id)) return;
    if (this.backStack[this.backStack.length - 1]?.id === track.id) return;
    this.backStack.push(track);
    if (this.backStack.length > MusicRotationPlaylist.MAX_HISTORY) {
      this.backStack.shift();
    }
  }

  private pushForwardHistory(track: MusicTrackDefinition | null): void {
    if (!track || this.failedIds.has(track.id)) return;
    if (this.forwardStack[this.forwardStack.length - 1]?.id === track.id) return;
    this.forwardStack.push(track);
    if (this.forwardStack.length > MusicRotationPlaylist.MAX_HISTORY) {
      this.forwardStack.shift();
    }
  }

  private refillQueue(): void {
    const available = this.getAvailableTracks();
    if (available.length === 0) {
      this.queue = [];
      return;
    }

    const shuffled = shuffleTracks(available, this.rng);
    // Guarantee the first track of the new cycle differs from the last played track when >= 2 remain
    if (shuffled.length > 1 && this.lastPlayedId && shuffled[0].id === this.lastPlayedId) {
      const raw = this.rng();
      const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999999, raw)) : 0;
      const swapIndex = 1 + Math.floor(clamped * (shuffled.length - 1));
      const tmp = shuffled[0];
      shuffled[0] = shuffled[swapIndex];
      shuffled[swapIndex] = tmp;
    }

    this.queue = shuffled;
  }

  public nextTrack(): MusicTrackDefinition | null {
    this.forwardStack = this.forwardStack.filter((t) => !this.failedIds.has(t.id));
    if (this.forwardStack.length > 0) {
      const forwardTrack = this.forwardStack.pop() || null;
      if (forwardTrack) {
        if (this.currentTrack && this.currentTrack.id !== forwardTrack.id) {
          this.pushBackHistory(this.currentTrack);
        }
        this.hasStartedAnyCycle = true;
        this.currentTrack = forwardTrack;
        this.lastPlayedId = forwardTrack.id;
        return forwardTrack;
      }
    }

    this.queue = this.queue.filter((t) => !this.failedIds.has(t.id));

    if (this.queue.length === 0) {
      if (this.hasStartedAnyCycle && this.getAvailableCount() > 0) {
        this.cyclesCompleted += 1;
      }
      this.refillQueue();
    }

    if (this.queue.length === 0) {
      this.currentTrack = null;
      return null;
    }

    // Defensive check in case mid-cycle failures left the previous track first
    if (
      this.queue.length > 1 &&
      this.lastPlayedId &&
      this.queue[0].id === this.lastPlayedId
    ) {
      const swapIdx = this.queue.findIndex((t) => t.id !== this.lastPlayedId);
      if (swapIdx > 0) {
        const tmp = this.queue[0];
        this.queue[0] = this.queue[swapIdx];
        this.queue[swapIdx] = tmp;
      }
    }

    const picked = this.queue.shift() || null;
    if (!picked) {
      this.currentTrack = null;
      return null;
    }

    if (this.currentTrack && this.currentTrack.id !== picked.id) {
      this.pushBackHistory(this.currentTrack);
    }

    this.hasStartedAnyCycle = true;
    this.currentTrack = picked;
    this.lastPlayedId = picked.id;
    return picked;
  }

  public previousTrack(): MusicTrackDefinition | null {
    this.backStack = this.backStack.filter((t) => !this.failedIds.has(t.id));
    let picked: MusicTrackDefinition | null = null;

    while (this.backStack.length > 0) {
      const candidate = this.backStack.pop() || null;
      if (candidate && candidate.id !== this.currentTrack?.id) {
        picked = candidate;
        break;
      }
    }

    if (!picked) {
      const available = this.getAvailableTracks();
      if (available.length === 0) {
        this.currentTrack = null;
        return null;
      }
      if (available.length === 1) {
        picked = available[0];
      } else {
        const currentIdx = this.currentTrack
          ? available.findIndex((t) => t.id === this.currentTrack?.id)
          : 0;
        const baseIdx = currentIdx >= 0 ? currentIdx : 0;
        const prevIdx = (baseIdx - 1 + available.length) % available.length;
        picked = available[prevIdx];
      }
    }

    if (this.currentTrack && picked && this.currentTrack.id !== picked.id) {
      this.pushForwardHistory(this.currentTrack);
    }

    if (picked) {
      this.queue = this.queue.filter((t) => t.id !== picked!.id);
      this.hasStartedAnyCycle = true;
      this.currentTrack = picked;
      this.lastPlayedId = picked.id;
    }
    return picked;
  }

  public selectTrackById(trackId: string): MusicTrackDefinition | null {
    if (!trackId || this.failedIds.has(trackId)) return null;
    const picked = this.allTracks.find((t) => t.id === trackId) || null;
    if (!picked) return null;

    if (this.currentTrack && this.currentTrack.id !== picked.id) {
      this.pushBackHistory(this.currentTrack);
    }
    this.forwardStack = [];
    this.queue = this.queue.filter((t) => t.id !== picked.id);
    this.hasStartedAnyCycle = true;
    this.currentTrack = picked;
    this.lastPlayedId = picked.id;
    return picked;
  }

  public markTrackFailed(trackId: string): void {
    if (!trackId) return;
    this.failedIds.add(trackId);
    this.queue = this.queue.filter((t) => t.id !== trackId);
    this.backStack = this.backStack.filter((t) => t.id !== trackId);
    this.forwardStack = this.forwardStack.filter((t) => t.id !== trackId);
    if (this.currentTrack?.id === trackId) {
      this.currentTrack = null;
    }
  }

  public resetFailures(): void {
    this.failedIds.clear();
  }

  public reset(): void {
    this.failedIds.clear();
    this.queue = [];
    this.backStack = [];
    this.forwardStack = [];
    this.currentTrack = null;
    this.lastPlayedId = null;
    this.cyclesCompleted = 0;
    this.hasStartedAnyCycle = false;
  }
}
