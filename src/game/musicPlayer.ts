import {
  MUSIC_PLAYLIST_TRACKS,
  MusicRotationPlaylist,
  type MusicTrackDefinition,
} from './musicPlaylist';

export type MusicPlaybackStatus =
  | 'stopped'
  | 'playing'
  | 'paused'
  | 'awaiting_unlock'
  | 'exhausted_silence';

export interface AudioElementLike {
  src: string;
  volume: number;
  muted: boolean;
  loop: boolean;
  preload: string;
  currentTime: number;
  readonly duration: number;
  readonly paused: boolean;
  readonly ended: boolean;
  play(): Promise<void> | void;
  pause(): void;
  load?(): void;
  removeAttribute?(qualifiedName: string): void;
  addEventListener(type: 'ended' | 'error' | 'timeupdate', listener: () => void): void;
  removeEventListener(type: 'ended' | 'error' | 'timeupdate', listener: () => void): void;
}

export interface MusicPlayerConfig {
  tracks?: readonly MusicTrackDefinition[];
  fadeInMs?: number;
  fadeOutMs?: number;
  fadeTickMs?: number;
  rng?: () => number;
  createAudio?: (url: string) => AudioElementLike | null;
  onStateChange?: (state: MusicPlaybackSnapshot) => void;
}

export interface MusicPlaybackSnapshot {
  status: MusicPlaybackStatus;
  currentTrack: MusicTrackDefinition | null;
  currentTrackIndex: number;
  hasPreviousInHistory: boolean;
  channelGain: number;
  effectiveVolume: number;
  fadeFactor: number;
  availableCount: number;
  totalCount: number;
  failedTrackIds: string[];
  cyclesCompleted: number;
  activeInstanceCount: number;
}

interface ActiveAudioSlot {
  token: number;
  track: MusicTrackDefinition;
  audio: AudioElementLike;
  cleanupListeners: () => void;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function isAutoplayRestrictionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name || '') : '';
  const message =
    'message' in err ? String((err as { message?: unknown }).message || '').toLowerCase() : '';
  if (name === 'NotAllowedError') return true;
  return (
    message.includes('user didn\'t interact') ||
    message.includes('autoplay') ||
    message.includes('not allowed')
  );
}

function isIgnorableAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name || '') : '';
  return name === 'AbortError';
}

function defaultCreateAudio(url: string): AudioElementLike | null {
  if (typeof Audio === 'undefined') return null;
  const el = new Audio(url);
  return el as unknown as AudioElementLike;
}

export class BackgroundMusicPlayer {
  private readonly playlist: MusicRotationPlaylist;
  private readonly createAudio: (url: string) => AudioElementLike | null;
  private readonly onStateChange?: (state: MusicPlaybackSnapshot) => void;

  private fadeInMs: number;
  private fadeOutMs: number;
  private readonly fadeTickMs: number;

  private status: MusicPlaybackStatus = 'stopped';
  private desiredPlaying = false;
  private channelGain = 0.65;
  private fadeFactor = 1;
  private slotCounter = 0;
  private activeSlot: ActiveAudioSlot | null = null;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private abortRetryTimer: ReturnType<typeof setTimeout> | null = null;
  private inFlightPlayToken: number | null = null;
  private listeners = new Set<(state: MusicPlaybackSnapshot) => void>();

  constructor(config: MusicPlayerConfig = {}) {
    this.playlist = new MusicRotationPlaylist(
      config.tracks ?? MUSIC_PLAYLIST_TRACKS,
      config.rng
    );
    this.fadeInMs = Math.max(0, config.fadeInMs ?? 550);
    this.fadeOutMs = Math.max(0, config.fadeOutMs ?? 350);
    this.fadeTickMs = Math.max(10, config.fadeTickMs ?? 25);
    this.createAudio = config.createAudio ?? defaultCreateAudio;
    this.onStateChange = config.onStateChange;
  }

  public subscribe(listener: (state: MusicPlaybackSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getPlaylist(): MusicRotationPlaylist {
    return this.playlist;
  }

  public getFadeConfig(): { fadeInMs: number; fadeOutMs: number } {
    return { fadeInMs: this.fadeInMs, fadeOutMs: this.fadeOutMs };
  }

  public setFadeConfig(fadeInMs: number, fadeOutMs: number): void {
    this.fadeInMs = Math.max(0, fadeInMs);
    this.fadeOutMs = Math.max(0, fadeOutMs);
  }

  public getSnapshot(): MusicPlaybackSnapshot {
    const eff = clamp01(this.channelGain * this.fadeFactor);
    const currentTrack = this.activeSlot?.track ?? this.playlist.getCurrentTrack();
    const allTracks = this.playlist.getAllTracks();
    const currentTrackIndex = currentTrack
      ? allTracks.findIndex((t) => t.id === currentTrack.id)
      : -1;
    return {
      status: this.status,
      currentTrack,
      currentTrackIndex,
      hasPreviousInHistory: this.playlist.hasPreviousInHistory(),
      channelGain: this.channelGain,
      effectiveVolume: eff,
      fadeFactor: this.fadeFactor,
      availableCount: this.playlist.getAvailableCount(),
      totalCount: allTracks.length,
      failedTrackIds: this.playlist.getFailedTrackIds(),
      cyclesCompleted: this.playlist.getCyclesCompleted(),
      activeInstanceCount: this.activeSlot ? 1 : 0,
    };
  }

  private emitState(): void {
    const snapshot = this.getSnapshot();
    this.onStateChange?.(snapshot);
    this.listeners.forEach((cb) => {
      try {
        cb(snapshot);
      } catch {}
    });
  }

  private clearFadeTimer(): void {
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private clearAbortRetryTimer(): void {
    if (this.abortRetryTimer !== null) {
      clearTimeout(this.abortRetryTimer);
      this.abortRetryTimer = null;
    }
  }

  private applyVolumeToSlot(slot: ActiveAudioSlot | null = this.activeSlot): void {
    if (!slot) return;
    const effective = clamp01(this.channelGain * this.fadeFactor);
    try {
      slot.audio.volume = effective;
      slot.audio.muted = this.channelGain <= 0.0001;
    } catch {
      // Ignore read-only mock errors
    }
  }

  private startFade(from: number, to: number, durationMs: number, onComplete?: () => void): void {
    this.clearFadeTimer();
    const startVal = clamp01(from);
    const targetVal = clamp01(to);
    this.fadeFactor = startVal;
    this.applyVolumeToSlot();

    if (durationMs <= 0 || Math.abs(targetVal - startVal) < 0.001) {
      this.fadeFactor = targetVal;
      this.applyVolumeToSlot();
      onComplete?.();
      return;
    }

    const startTime = Date.now();
    this.fadeTimer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / durationMs);
      this.fadeFactor = clamp01(startVal + (targetVal - startVal) * t);
      this.applyVolumeToSlot();
      if (t >= 1) {
        this.clearFadeTimer();
        onComplete?.();
      }
    }, this.fadeTickMs);
  }

  private disposeActiveSlot(): void {
    this.clearFadeTimer();
    this.clearAbortRetryTimer();
    const slot = this.activeSlot;
    if (!slot) {
      this.inFlightPlayToken = null;
      return;
    }
    this.activeSlot = null;
    this.inFlightPlayToken = null;
    try {
      slot.cleanupListeners();
    } catch {}
    try {
      slot.audio.pause();
    } catch {}
    try {
      slot.audio.src = '';
      slot.audio.removeAttribute?.('src');
      slot.audio.load?.();
    } catch {}
  }

  public setChannelGain(gain: number): void {
    this.channelGain = clamp01(gain);
    this.applyVolumeToSlot();
    this.emitState();
  }

  /**
   * Starts music rotation if stopped.
   * If a track is already playing or awaiting unlock, preserves it without interruption.
   * If paused, resumes the paused track smoothly from its current position.
   */
  public start(): void {
    if (this.status === 'exhausted_silence' || this.playlist.isExhausted()) {
      this.status = 'exhausted_silence';
      this.emitState();
      return;
    }

    this.desiredPlaying = true;

    if (this.activeSlot) {
      if (this.status === 'playing' || this.status === 'awaiting_unlock') {
        return;
      }
      if (this.status === 'paused') {
        this.resume();
        return;
      }
    }

    this.playNextTrack(this.fadeInMs, 0);
  }

  public pause(): void {
    this.desiredPlaying = false;
    this.clearFadeTimer();
    this.clearAbortRetryTimer();
    this.inFlightPlayToken = null;
    if (!this.activeSlot) {
      if (this.status !== 'exhausted_silence') {
        this.status = 'stopped';
        this.emitState();
      }
      return;
    }

    try {
      this.activeSlot.audio.pause();
    } catch {}
    this.status = 'paused';
    this.emitState();
  }

  public resume(): void {
    if (this.status === 'exhausted_silence' || this.playlist.isExhausted()) {
      this.status = 'exhausted_silence';
      this.emitState();
      return;
    }

    this.desiredPlaying = true;
    this.clearAbortRetryTimer();

    if (!this.activeSlot || this.activeSlot.audio.ended) {
      this.playNextTrack(this.fadeInMs, 0);
      return;
    }

    if (this.status === 'playing' && !this.activeSlot.audio.paused) {
      return;
    }

    const resumeFadeMs = Math.min(this.fadeInMs, 280);
    this.attemptSlotPlayback(this.activeSlot, resumeFadeMs, 0, 0);
  }

  public stop(fadeOutMs: number = this.fadeOutMs): void {
    this.desiredPlaying = false;
    this.clearAbortRetryTimer();
    if (!this.activeSlot) {
      this.clearFadeTimer();
      if (this.status !== 'exhausted_silence') {
        this.status = 'stopped';
      }
      this.emitState();
      return;
    }

    const slotToken = this.activeSlot.token;
    const shouldFade =
      fadeOutMs > 0 && !this.activeSlot.audio.paused && this.channelGain > 0.0001;

    if (shouldFade) {
      this.startFade(this.fadeFactor, 0, fadeOutMs, () => {
        if (this.activeSlot?.token === slotToken && !this.desiredPlaying) {
          this.disposeActiveSlot();
          if (this.status !== 'exhausted_silence') {
            this.status = 'stopped';
          }
          this.emitState();
        }
      });
      return;
    }

    this.disposeActiveSlot();
    if (this.status !== 'exhausted_silence') {
      this.status = 'stopped';
    }
    this.emitState();
  }

  public skipToNextTrack(fadeInMs: number = this.fadeInMs): boolean {
    if (this.playlist.isExhausted()) {
      this.disposeActiveSlot();
      this.status = 'exhausted_silence';
      this.emitState();
      return false;
    }
    this.desiredPlaying = true;
    return this.playNextTrack(fadeInMs, 0);
  }

  public skipToPreviousTrack(fadeInMs: number = this.fadeInMs): boolean {
    if (this.playlist.isExhausted()) {
      this.disposeActiveSlot();
      this.status = 'exhausted_silence';
      this.emitState();
      return false;
    }
    this.desiredPlaying = true;
    return this.playPickedTrack(() => this.playlist.previousTrack(), fadeInMs, 0);
  }

  public playTrackById(trackId: string, fadeInMs: number = this.fadeInMs): boolean {
    if (this.playlist.isExhausted()) {
      this.disposeActiveSlot();
      this.status = 'exhausted_silence';
      this.emitState();
      return false;
    }
    const picked = this.playlist.selectTrackById(trackId);
    if (!picked) {
      return false;
    }
    this.desiredPlaying = true;
    return this.playResolvedTrack(picked, fadeInMs, 0);
  }

  /**
   * Called on first user gesture (pointerdown/keydown/touchstart) to unlock autoplay.
   */
  public unlockFromUserGesture(): void {
    if (this.status !== 'awaiting_unlock' || !this.desiredPlaying) return;
    if (!this.activeSlot) {
      this.playNextTrack(this.fadeInMs, 0);
      return;
    }
    this.attemptSlotPlayback(this.activeSlot, this.fadeInMs, 0, 0, true);
  }

  private playNextTrack(fadeInMs: number, retryDepth: number): boolean {
    return this.playPickedTrack(() => this.playlist.nextTrack(), fadeInMs, retryDepth);
  }

  private playPickedTrack(
    pickFn: () => MusicTrackDefinition | null,
    fadeInMs: number,
    retryDepth: number
  ): boolean {
    // Strictly tear down previous instance so two tracks never play concurrently or leak
    this.disposeActiveSlot();

    const maxAttempts = Math.max(1, this.playlist.getAllTracks().length);
    if (retryDepth >= maxAttempts || this.playlist.isExhausted()) {
      this.status = 'exhausted_silence';
      this.emitState();
      return false;
    }

    const track = pickFn();
    if (!track) {
      this.status = 'exhausted_silence';
      this.emitState();
      return false;
    }

    return this.startTrackSlot(track, fadeInMs, retryDepth);
  }

  private playResolvedTrack(
    track: MusicTrackDefinition,
    fadeInMs: number,
    retryDepth: number
  ): boolean {
    this.disposeActiveSlot();
    return this.startTrackSlot(track, fadeInMs, retryDepth);
  }

  private startTrackSlot(
    track: MusicTrackDefinition,
    fadeInMs: number,
    retryDepth: number
  ): boolean {

    const audio = this.createAudio(track.url);
    if (!audio) {
      // Non-browser environment without Audio support: silently stop without procedural fallback
      this.status = 'stopped';
      this.emitState();
      return false;
    }

    const token = ++this.slotCounter;
    audio.loop = false;
    audio.preload = 'auto';
    if (audio.src !== track.url && !audio.src.endsWith(track.url)) {
      audio.src = track.url;
    }

    const handleEnded = () => {
      if (this.activeSlot?.token !== token) return;
      if (!this.desiredPlaying) return;
      this.playNextTrack(this.fadeInMs, 0);
    };

    const handleError = () => {
      if (this.activeSlot?.token !== token) return;
      this.handleBrokenSlot(token, track.id, fadeInMs, retryDepth);
    };

    const handleTimeUpdate = () => {
      if (this.activeSlot?.token !== token) return;
      if (!this.desiredPlaying || this.fadeOutMs <= 0) return;
      const dur = audio.duration;
      if (Number.isFinite(dur) && dur > 3) {
        const remainingMs = Math.max(0, (dur - audio.currentTime) * 1000);
        if (remainingMs <= this.fadeOutMs && this.fadeTimer === null) {
          const target = Math.max(0.02, remainingMs / this.fadeOutMs);
          this.fadeFactor = Math.min(this.fadeFactor, target);
          this.applyVolumeToSlot(slot);
        }
      }
    };

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    audio.addEventListener('timeupdate', handleTimeUpdate);

    const slot: ActiveAudioSlot = {
      token,
      track,
      audio,
      cleanupListeners: () => {
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
        audio.removeEventListener('timeupdate', handleTimeUpdate);
      },
    };

    this.activeSlot = slot;
    this.emitState();
    this.attemptSlotPlayback(slot, fadeInMs, retryDepth);
    return true;
  }

  private attemptSlotPlayback(
    slot: ActiveAudioSlot,
    fadeInMs: number,
    retryDepth: number,
    abortRetryCount: number = 0,
    forceUserGestureAttempt: boolean = false
  ): void {
    const { token, track, audio } = slot;
    if (!forceUserGestureAttempt && this.inFlightPlayToken === token) {
      return;
    }
    if (this.status === 'playing' && !audio.paused) {
      return;
    }

    if (fadeInMs > 0) {
      this.fadeFactor = 0;
    } else {
      this.fadeFactor = 1;
    }
    this.applyVolumeToSlot(slot);

    let playResult: Promise<void> | void;
    this.inFlightPlayToken = token;
    try {
      playResult = audio.play();
    } catch (err) {
      if (this.inFlightPlayToken === token) {
        this.inFlightPlayToken = null;
      }
      this.handlePlayRejection(token, track.id, err, fadeInMs, retryDepth, abortRetryCount);
      return;
    }

    if (playResult && typeof (playResult as Promise<void>).then === 'function') {
      (playResult as Promise<void>)
        .then(() => {
          if (this.inFlightPlayToken === token) {
            this.inFlightPlayToken = null;
          }
          if (this.activeSlot?.token !== token) return;
          if (!this.desiredPlaying) {
            try {
              audio.pause();
            } catch {}
            return;
          }
          this.status = 'playing';
          this.startFade(this.fadeFactor, 1, fadeInMs);
          this.emitState();
        })
        .catch((err) => {
          if (this.inFlightPlayToken === token) {
            this.inFlightPlayToken = null;
          }
          this.handlePlayRejection(token, track.id, err, fadeInMs, retryDepth, abortRetryCount);
        });
    } else {
      if (this.inFlightPlayToken === token) {
        this.inFlightPlayToken = null;
      }
      if (this.activeSlot?.token !== token) return;
      this.status = 'playing';
      this.startFade(this.fadeFactor, 1, fadeInMs);
      this.emitState();
    }
  }

  private handlePlayRejection(
    token: number,
    trackId: string,
    err: unknown,
    fadeInMs: number,
    retryDepth: number,
    abortRetryCount: number = 0
  ): void {
    if (this.activeSlot?.token !== token) return;
    if (isAutoplayRestrictionError(err)) {
      this.clearFadeTimer();
      this.status = 'awaiting_unlock';
      this.emitState();
      return;
    }
    if (!this.desiredPlaying) {
      return;
    }
    if (isIgnorableAbortError(err)) {
      if (this.activeSlot.audio.paused && abortRetryCount < 3) {
        this.clearAbortRetryTimer();
        this.abortRetryTimer = setTimeout(() => {
          this.abortRetryTimer = null;
          if (
            this.activeSlot?.token === token &&
            this.desiredPlaying &&
            this.activeSlot.audio.paused
          ) {
            this.attemptSlotPlayback(this.activeSlot, fadeInMs, retryDepth, abortRetryCount + 1);
          }
        }, 35);
      }
      return;
    }
    this.handleBrokenSlot(token, trackId, fadeInMs, retryDepth);
  }

  private handleBrokenSlot(
    token: number,
    trackId: string,
    fadeInMs: number,
    retryDepth: number
  ): void {
    if (this.activeSlot?.token !== token) return;
    this.playlist.markTrackFailed(trackId);
    this.disposeActiveSlot();

    if (this.playlist.isExhausted()) {
      this.status = 'exhausted_silence';
      this.emitState();
      return;
    }

    if (this.desiredPlaying) {
      this.playNextTrack(fadeInMs, retryDepth + 1);
    } else {
      this.status = 'stopped';
      this.emitState();
    }
  }

  public destroy(): void {
    this.desiredPlaying = false;
    this.disposeActiveSlot();
    this.status = 'stopped';
    this.emitState();
  }
}
