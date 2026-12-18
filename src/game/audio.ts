import {
  type AudioBiome,
  type AudioChannel,
  type AudioSettingsState,
  type FootstepSurface,
  DEFAULT_AUDIO_SETTINGS,
  clampVolume,
  computeChannelGain,
  pickWeightedNatureEvent,
  readStoredAudioSettings,
  resolveBiomeSoundProfile,
  toPerceptualGain,
  writeStoredAudioSettings,
} from './audioSettings';

import {
  BackgroundMusicPlayer,
  type MusicPlaybackSnapshot,
} from './musicPlayer';
import type { MusicTrackDefinition } from './musicPlaylist';

export type { AudioBiome, AudioChannel, AudioSettingsState, FootstepSurface };
export type { MusicPlaybackSnapshot, MusicTrackDefinition };

export type UiTickKind =
  | 'select'
  | 'tab'
  | 'toggle'
  | 'confirm'
  | 'cancel'
  | 'coin'
  | 'slider';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private settings: AudioSettingsState = readStoredAudioSettings();
  private listeners = new Set<(settings: AudioSettingsState) => void>();
  private musicPlayer: BackgroundMusicPlayer;
  private gestureUnlockAttached = false;
  private gestureUnlockUnsub: (() => void) | null = null;
  private previewPauseTimer: ReturnType<typeof setTimeout> | null = null;
  private hasUserGesture = false;
  private natureDesired = false;
  private pendingNatureBiome: AudioBiome | null = null;

  // Master & category gain buses
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private ambientGain: GainNode | null = null;
  private natureGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private uiGain: GainNode | null = null;

  // Reusable noise buffers (zero-GC during gameplay)
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;

  // Continuous natural wind bed nodes (nature channel)
  private currentBiome: AudioBiome = 'basalt_ruins';
  private natureRunning = false;

  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private windLfoGain: GainNode | null = null;
  private windBedGain: GainNode | null = null;
  private natureEventTimer: number | null = null;

  // Throttling timestamps (ms)
  private lastManaSoundAt = 0;
  private lastFootstepAt = 0;
  private lastSliderTickAt = 0;
  private lastShieldHitAt = 0;
  private footstepAlternate = false;

  constructor(musicPlayer?: BackgroundMusicPlayer) {
    this.musicPlayer = musicPlayer ?? new BackgroundMusicPlayer();
    this.musicPlayer.setChannelGain(computeChannelGain(this.settings, 'ambient'));
    if (typeof window !== 'undefined') {
      this.ensureGestureUnlockHooks();
    }
  }

  private isGestureUnlocked(): boolean {
    if (this.hasUserGesture) return true;
    if (typeof navigator !== 'undefined' && navigator.userActivation) {
      if (navigator.userActivation.hasBeenActive || navigator.userActivation.isActive) {
        this.hasUserGesture = true;
        return true;
      }
      return false;
    }
    return false;
  }

  private init(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.isGestureUnlocked()) {
      this.ensureGestureUnlockHooks();
      return false;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.setupBusesAndBuffers();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return Boolean(this.ctx);
  }

  private setupBusesAndBuffers() {
    if (!this.ctx) return;
    try {
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.natureGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.uiGain = this.ctx.createGain();

      this.ambientGain.connect(this.masterGain);
      this.natureGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.uiGain.connect(this.masterGain);

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Build reusable 2-second white and brown noise buffers
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      const white = this.ctx.createBuffer(1, len, sr);
      const wData = white.getChannelData(0);
      for (let i = 0; i < len; i++) {
        wData[i] = Math.random() * 2 - 1;
      }
      this.whiteNoiseBuffer = white;

      const brown = this.ctx.createBuffer(1, len, sr);
      const bData = brown.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const rnd = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.025 * rnd) / 1.025;
        bData[i] = lastOut * 3.2;
      }
      // Smooth loop seam across last 256 samples
      const fadeSamples = Math.min(256, Math.floor(len / 8));
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        bData[len - fadeSamples + i] =
          bData[len - fadeSamples + i] * (1 - t) + bData[i] * t;
      }
      this.brownNoiseBuffer = brown;

      this.syncGainBuses(true);
    } catch {
      // Ignore Web Audio setup errors
    }
  }

  private syncGainBuses(immediate = false) {
    this.musicPlayer.setChannelGain(computeChannelGain(this.settings, 'ambient'));

    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const masterTarget = this.settings.isMuted
      ? 0
      : toPerceptualGain(this.settings.masterVolume);
    const ambTarget =
      !this.settings.isMuted && this.settings.ambientEnabled
        ? toPerceptualGain(this.settings.ambientVolume)
        : 0;
    const natTarget =
      !this.settings.isMuted && this.settings.natureEnabled
        ? toPerceptualGain(this.settings.natureVolume)
        : 0;
    const sfxTarget =
      !this.settings.isMuted && this.settings.sfxEnabled
        ? toPerceptualGain(this.settings.sfxVolume)
        : 0;
    const uiTarget =
      !this.settings.isMuted && this.settings.uiEnabled
        ? toPerceptualGain(this.settings.uiVolume)
        : 0;

    const apply = (node: GainNode | null, value: number) => {
      if (!node) return;
      try {
        if (immediate) {
          node.gain.setValueAtTime(value, now);
        } else {
          node.gain.setTargetAtTime(value, now, 0.035);
        }
      } catch {}
    };

    apply(this.masterGain, masterTarget);
    apply(this.ambientGain, ambTarget);
    apply(this.natureGain, natTarget);
    apply(this.sfxGain, sfxTarget);
    apply(this.uiGain, uiTarget);
  }

  private updateSettings(patch: Partial<AudioSettingsState>) {
    this.settings = {
      ...this.settings,
      ...patch,
    };
    writeStoredAudioSettings(this.settings);
    this.syncGainBuses();
    const snapshot = this.getSettings();
    this.listeners.forEach((cb) => {
      try {
        cb(snapshot);
      } catch {}
    });
  }

  public getSettings(): AudioSettingsState {
    return { ...this.settings };
  }

  public subscribeSettings(listener: (settings: AudioSettingsState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public resetSettings(): AudioSettingsState {
    this.updateSettings({ ...DEFAULT_AUDIO_SETTINGS });
    return this.getSettings();
  }

  public applyAccountAudioSettings(next: AudioSettingsState): AudioSettingsState {
    this.updateSettings({ ...next });
    return this.getSettings();
  }

  private canPlayChannel(channel: AudioChannel): boolean {
    return computeChannelGain(this.settings, channel) > 0.001;
  }

  private getChannelDestination(channel: AudioChannel): AudioNode | null {
    if (!this.ctx) return null;
    switch (channel) {
      case 'ambient':
        return this.ambientGain || this.ctx.destination;
      case 'nature':
        return this.natureGain || this.ctx.destination;
      case 'ui':
        return this.uiGain || this.ctx.destination;
      case 'sfx':
      default:
        return this.sfxGain || this.ctx.destination;
    }
  }

  // Backward-compatible getters & toggles
  public isSfxEnabled(): boolean {
    return this.settings.sfxEnabled;
  }

  public setSfxEnabled(enabled: boolean): boolean {
    this.updateSettings({ sfxEnabled: Boolean(enabled) });
    return this.settings.sfxEnabled;
  }

  public toggleSfx(): boolean {
    return this.setSfxEnabled(!this.settings.sfxEnabled);
  }

  public isAmbientEnabled(): boolean {
    return this.settings.ambientEnabled;
  }

  public setAmbientEnabled(enabled: boolean): boolean {
    this.updateSettings({ ambientEnabled: Boolean(enabled) });
    return this.settings.ambientEnabled;
  }

  public toggleAmbient(): boolean {
    return this.setAmbientEnabled(!this.settings.ambientEnabled);
  }

  public isNatureEnabled(): boolean {
    return this.settings.natureEnabled;
  }

  public setNatureEnabled(enabled: boolean): boolean {
    this.updateSettings({ natureEnabled: Boolean(enabled) });
    return this.settings.natureEnabled;
  }

  public toggleNature(): boolean {
    return this.setNatureEnabled(!this.settings.natureEnabled);
  }

  public isUiEnabled(): boolean {
    return this.settings.uiEnabled;
  }

  public setUiEnabled(enabled: boolean): boolean {
    this.updateSettings({ uiEnabled: Boolean(enabled) });
    return this.settings.uiEnabled;
  }

  public toggleUi(): boolean {
    return this.setUiEnabled(!this.settings.uiEnabled);
  }

  public setMasterVolume(volume: number): number {
    const v = clampVolume(volume);
    this.updateSettings({ masterVolume: v });
    return v;
  }

  public setAmbientVolume(volume: number): number {
    const v = clampVolume(volume);
    this.updateSettings({ ambientVolume: v });
    return v;
  }

  public setNatureVolume(volume: number): number {
    const v = clampVolume(volume);
    this.updateSettings({ natureVolume: v });
    return v;
  }

  public setSfxVolume(volume: number): number {
    const v = clampVolume(volume);
    this.updateSettings({ sfxVolume: v });
    return v;
  }

  public setUiVolume(volume: number): number {
    const v = clampVolume(volume);
    this.updateSettings({ uiVolume: v });
    return v;
  }

  public toggleMute(): boolean {
    this.updateSettings({ isMuted: !this.settings.isMuted });
    return this.settings.isMuted;
  }

  public setMuted(muted: boolean): boolean {
    this.updateSettings({ isMuted: Boolean(muted) });
    return this.settings.isMuted;
  }

  public getMuted(): boolean {
    return this.settings.isMuted;
  }

  // ==================== BACKGROUND MUSIC & NATURAL SOUNDSCAPE ====================

  private clearPreviewTimer(): void {
    if (this.previewPauseTimer !== null) {
      clearTimeout(this.previewPauseTimer);
      this.previewPauseTimer = null;
    }
  }

  private ensureGestureUnlockHooks(): void {
    if (typeof window === 'undefined' || this.gestureUnlockAttached) return;
    this.gestureUnlockAttached = true;

    const shouldKeepHooksForAudio = () => {
      const musicStatus = this.musicPlayer.getSnapshot().status;
      const ctxSuspended = Boolean(this.ctx && this.ctx.state === 'suspended');
      const waitingForNature = this.natureDesired && !this.natureRunning;
      return !this.hasUserGesture || musicStatus === 'awaiting_unlock' || ctxSuspended || waitingForNature;
    };

    const detach = () => {
      window.removeEventListener('pointerdown', handleGesture, true);
      window.removeEventListener('keydown', handleGesture, true);
      window.removeEventListener('touchstart', handleGesture, true);
      this.gestureUnlockUnsub?.();
      this.gestureUnlockUnsub = null;
      this.gestureUnlockAttached = false;
    };

    const handleGesture = () => {
      this.hasUserGesture = true;
      let unlockingCtx = false;

      if (this.natureDesired && !this.natureRunning) {
        this.startNatureLayer(this.pendingNatureBiome ?? this.currentBiome);
      }

      if (this.ctx && this.ctx.state === 'suspended') {
        unlockingCtx = true;
        this.ctx
          .resume()
          .then(() => {
            if (!shouldKeepHooksForAudio()) {
              detach();
            }
          })
          .catch(() => {});
      }
      this.musicPlayer.unlockFromUserGesture();
      if (!unlockingCtx && !shouldKeepHooksForAudio()) {
        detach();
      }
    };

    this.gestureUnlockUnsub = this.musicPlayer.subscribe((snap) => {
      if (snap.status === 'playing' || snap.status === 'exhausted_silence') {
        if (!shouldKeepHooksForAudio()) {
          detach();
        }
      }
    });

    window.addEventListener('pointerdown', handleGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', handleGesture, { capture: true, passive: true });
  }

  public startMusic(): void {
    this.clearPreviewTimer();
    this.ensureGestureUnlockHooks();
    this.musicPlayer.setChannelGain(computeChannelGain(this.settings, 'ambient'));
    this.musicPlayer.start();
  }

  public pauseMusic(): void {
    this.clearPreviewTimer();
    this.musicPlayer.pause();
  }

  public resumeMusic(): void {
    this.clearPreviewTimer();
    this.ensureGestureUnlockHooks();
    this.musicPlayer.setChannelGain(computeChannelGain(this.settings, 'ambient'));
    this.musicPlayer.resume();
  }

  public stopMusic(fadeOutMs?: number): void {
    this.clearPreviewTimer();
    this.musicPlayer.stop(fadeOutMs);
  }

  public skipMusicTrack(): boolean {
    this.clearPreviewTimer();
    this.ensureGestureUnlockHooks();
    this.musicPlayer.setChannelGain(computeChannelGain(this.settings, 'ambient'));
    return this.musicPlayer.skipToNextTrack();
  }

  public previousMusicTrack(): boolean {
    this.clearPreviewTimer();
    this.ensureGestureUnlockHooks();
    this.musicPlayer.setChannelGain(computeChannelGain(this.settings, 'ambient'));
    return this.musicPlayer.skipToPreviousTrack();
  }

  public selectMusicTrack(trackId: string): boolean {
    this.clearPreviewTimer();
    this.ensureGestureUnlockHooks();
    this.musicPlayer.setChannelGain(computeChannelGain(this.settings, 'ambient'));
    return this.musicPlayer.playTrackById(trackId);
  }

  public getMusicPlaylistTracks(): readonly MusicTrackDefinition[] {
    return this.musicPlayer.getPlaylist().getAllTracks();
  }

  public getMusicState(): MusicPlaybackSnapshot {
    return this.musicPlayer.getSnapshot();
  }

  public subscribeMusicState(listener: (state: MusicPlaybackSnapshot) => void): () => void {
    return this.musicPlayer.subscribe(listener);
  }

  public setMusicFadeConfig(fadeInMs: number, fadeOutMs: number): void {
    this.musicPlayer.setFadeConfig(fadeInMs, fadeOutMs);
  }

  public startAmbient(biome: AudioBiome = this.currentBiome) {
    this.currentBiome = biome;
    this.startMusic();
    this.startNatureLayer(biome);
  }

  public pauseAmbient() {
    this.pauseMusic();
    this.stopNatureLayer();
  }

  public resumeAmbient(biome: AudioBiome = this.currentBiome) {
    this.currentBiome = biome;
    this.resumeMusic();
    this.startNatureLayer(biome);
  }

  public stopNatureOnly() {
    this.stopNatureLayer();
  }

  private startNatureLayer(biome: AudioBiome) {
    this.currentBiome = biome;
    this.natureDesired = true;
    this.pendingNatureBiome = biome;
    if (!this.init() || !this.ctx) return;
    this.pendingNatureBiome = null;

    if (this.natureRunning) {
      this.applyBiomeToContinuousNodes(biome);
      return;
    }

    try {
      const profile = resolveBiomeSoundProfile(biome);
      const now = this.ctx.currentTime;
      const natDest = this.getChannelDestination('nature');
      if (!natDest) return;

      // Natural Wind / Atmosphere Bed (looping brown noise + slow sweeping bandpass)
      if (this.brownNoiseBuffer) {
        this.windSource = this.ctx.createBufferSource();
        this.windSource.buffer = this.brownNoiseBuffer;
        this.windSource.loop = true;

        this.windFilter = this.ctx.createBiquadFilter();
        this.windFilter.type = 'bandpass';
        this.windFilter.frequency.setValueAtTime(profile.windCenterHz, now);
        this.windFilter.Q.setValueAtTime(profile.windQ, now);

        this.windLfo = this.ctx.createOscillator();
        this.windLfo.type = 'sine';
        this.windLfo.frequency.setValueAtTime(profile.windLfoHz, now);

        this.windLfoGain = this.ctx.createGain();
        this.windLfoGain.gain.setValueAtTime(140, now);

        this.windBedGain = this.ctx.createGain();
        this.windBedGain.gain.setValueAtTime(0.0001, now);
        this.windBedGain.gain.exponentialRampToValueAtTime(profile.windLevel, now + 0.9);

        this.windLfo.connect(this.windLfoGain);
        this.windLfoGain.connect(this.windFilter.frequency);

        this.windSource.connect(this.windFilter);
        this.windFilter.connect(this.windBedGain);
        this.windBedGain.connect(natDest);

        this.windSource.start(now);
        this.windLfo.start(now);
      }

      this.natureRunning = true;
      this.scheduleNextNatureEvent();
    } catch {
      // Ignore nature audio startup error
      this.natureDesired = false;
      this.pendingNatureBiome = null;
    }
  }

  public setAmbientBiome(biome: AudioBiome) {
    this.currentBiome = biome;
    if (this.natureDesired && !this.natureRunning) {
      this.pendingNatureBiome = biome;
    }
    if (this.natureRunning) {
      this.applyBiomeToContinuousNodes(biome);
    }
  }

  private applyBiomeToContinuousNodes(biome: AudioBiome) {
    if (!this.ctx || !this.natureRunning) return;
    try {
      const profile = resolveBiomeSoundProfile(biome);
      const now = this.ctx.currentTime;
      this.windFilter?.frequency.setTargetAtTime(profile.windCenterHz, now, 0.35);
      this.windFilter?.Q.setTargetAtTime(profile.windQ, now, 0.35);
      this.windLfo?.frequency.setTargetAtTime(profile.windLfoHz, now, 0.35);
      this.windBedGain?.gain.setTargetAtTime(profile.windLevel, now, 0.35);
    } catch {}
  }

  private scheduleNextNatureEvent() {
    if (typeof window === 'undefined') return;
    if (this.natureEventTimer !== null) {
      window.clearTimeout(this.natureEventTimer);
      this.natureEventTimer = null;
    }
    if (!this.natureRunning) return;

    const profile = resolveBiomeSoundProfile(this.currentBiome);
    const delay =
      profile.eventIntervalMinMs +
      Math.random() * Math.max(200, profile.eventIntervalMaxMs - profile.eventIntervalMinMs);

    this.natureEventTimer = window.setTimeout(() => {
      this.natureEventTimer = null;
      if (!this.natureRunning) return;
      if (this.canPlayChannel('nature') && this.ctx && this.ctx.state === 'running') {
        const kind = pickWeightedNatureEvent(profile, Math.random());
        this.triggerNatureEvent(kind);
      }
      this.scheduleNextNatureEvent();
    }, delay);
  }

  private triggerNatureEvent(
    kind: 'waterDrop' | 'emberCrackle' | 'leafRustle' | 'cricket' | 'bird' | 'cosmicChime'
  ) {
    switch (kind) {
      case 'waterDrop':
        this.playNatureWaterDrop();
        break;
      case 'emberCrackle':
        this.playNatureEmberCrackle();
        break;
      case 'leafRustle':
        this.playNatureLeafRustle();
        break;
      case 'cricket':
        this.playNatureCricket();
        break;
      case 'bird':
        this.playNatureDistantBird();
        break;
      case 'cosmicChime':
        this.playNatureCosmicWhisper();
        break;
    }
  }

  private stopNatureLayer() {
    this.natureRunning = false;
    this.natureDesired = false;
    this.pendingNatureBiome = null;
    if (typeof window !== 'undefined' && this.natureEventTimer !== null) {
      window.clearTimeout(this.natureEventTimer);
      this.natureEventTimer = null;
    }
    const stopNode = (node: { stop: () => void; disconnect: () => void } | null) => {
      if (!node) return;
      try {
        node.stop();
      } catch {}
      try {
        node.disconnect();
      } catch {}
    };
    const disconnectNode = (node: AudioNode | null) => {
      if (!node) return;
      try {
        node.disconnect();
      } catch {}
    };

    stopNode(this.windSource);
    stopNode(this.windLfo);

    disconnectNode(this.windFilter);
    disconnectNode(this.windLfoGain);
    disconnectNode(this.windBedGain);

    this.windSource = null;
    this.windFilter = null;
    this.windLfo = null;
    this.windLfoGain = null;
    this.windBedGain = null;
  }

  public stopAmbient() {
    this.stopMusic();
    this.stopNatureLayer();
  }

  // ==================== NATURAL ENVIRONMENTAL EVENTS ====================

  public playNatureWaterDrop(channel: AudioChannel = 'nature') {
    if (!this.canPlayChannel(channel)) return;
    this.init();
    const dest = this.getChannelDestination(channel);
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const base = 780 + Math.random() * 440;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.9, now + 0.055);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.1);

      // Soft cavern echo ping
      const echo = this.ctx.createOscillator();
      const echoGain = this.ctx.createGain();
      echo.type = 'sine';
      echo.frequency.setValueAtTime(base * 1.15, now + 0.14);
      echo.frequency.exponentialRampToValueAtTime(base * 1.75, now + 0.19);
      echoGain.gain.setValueAtTime(0.025, now + 0.14);
      echoGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
      echo.connect(echoGain);
      echoGain.connect(dest);
      echo.start(now + 0.14);
      echo.stop(now + 0.25);
    } catch {}
  }

  public playNatureEmberCrackle(channel: AudioChannel = 'nature') {
    if (!this.canPlayChannel(channel)) return;
    this.init();
    const dest = this.getChannelDestination(channel);
    if (!this.ctx || !dest || !this.whiteNoiseBuffer) return;

    try {
      const now = this.ctx.currentTime;
      const pops = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < pops; i++) {
        const offset = i * (0.045 + Math.random() * 0.08);
        const src = this.ctx.createBufferSource();
        src.buffer = this.whiteNoiseBuffer;

        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(2200 + Math.random() * 2400, now + offset);
        hp.Q.setValueAtTime(2.6, now + offset);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.055 + Math.random() * 0.03, now + offset);
        g.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.032);

        src.connect(hp);
        hp.connect(g);
        g.connect(dest);
        src.start(now + offset, Math.random() * 1.2, 0.04);
      }
    } catch {}
  }

  public playNatureLeafRustle(channel: AudioChannel = 'nature') {
    if (!this.canPlayChannel(channel)) return;
    this.init();
    const dest = this.getChannelDestination(channel);
    if (!this.ctx || !dest || !this.brownNoiseBuffer) return;

    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.brownNoiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(850 + Math.random() * 450, now);
      bp.frequency.linearRampToValueAtTime(1350, now + 0.35);
      bp.Q.setValueAtTime(1.8, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(dest);
      src.start(now, Math.random() * 1.1, 0.72);
    } catch {}
  }

  public playNatureCricket(channel: AudioChannel = 'nature') {
    if (!this.canPlayChannel(channel)) return;
    this.init();
    const dest = this.getChannelDestination(channel);
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const baseHz = 3400 + Math.random() * 500;
      for (let i = 0; i < 3; i++) {
        const start = now + i * 0.055;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseHz, start);
        osc.frequency.linearRampToValueAtTime(baseHz + 180, start + 0.025);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.022, start + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0006, start + 0.036);
        osc.connect(g);
        g.connect(dest);
        osc.start(start);
        osc.stop(start + 0.04);
      }
    } catch {}
  }

  public playNatureDistantBird(channel: AudioChannel = 'nature') {
    if (!this.canPlayChannel(channel)) return;
    this.init();
    const dest = this.getChannelDestination(channel);
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      const startHz = 640 + Math.random() * 180;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(startHz, now);
      osc.frequency.exponentialRampToValueAtTime(startHz * 0.72, now + 0.24);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.Q.setValueAtTime(2.5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch {}
  }

  public playNatureCosmicWhisper(channel: AudioChannel = 'nature') {
    if (!this.canPlayChannel(channel)) return;
    this.init();
    const dest = this.getChannelDestination(channel);
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 587.33, 659.25, 783.99, 987.77];
      const freq = notes[Math.floor(Math.random() * notes.length)];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.015, now + 0.6);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.75);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.78);
    } catch {}
  }

  // ==================== UI & INTERFACE CLICKS ====================

  public playUiTick(kind: UiTickKind = 'select') {
    if (!this.canPlayChannel('ui')) return;
    if (kind === 'slider') {
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (nowMs - this.lastSliderTickAt < 55) return;
      this.lastSliderTickAt = nowMs;
    }

    this.init();
    const dest = this.getChannelDestination('ui');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;

      if (kind === 'tab') {
        // Soft parchment folio rustle + gentle chime
        if (this.whiteNoiseBuffer) {
          const n = this.ctx.createBufferSource();
          n.buffer = this.whiteNoiseBuffer;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1400, now);
          bp.Q.setValueAtTime(1.6, now);
          const ng = this.ctx.createGain();
          ng.gain.setValueAtTime(0.045, now);
          ng.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
          n.connect(bp);
          bp.connect(ng);
          ng.connect(dest);
          n.start(now, Math.random() * 0.8, 0.06);
        }
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.045);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.065);
        return;
      }

      if (kind === 'toggle') {
        // Brass mechanical latch double-click
        [720, 960].forEach((freq, idx) => {
          const t = now + idx * 0.022;
          const osc = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.025);
          g.gain.setValueAtTime(0.065, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.042);
        });
        return;
      }

      if (kind === 'confirm') {
        [523.25, 659.25].forEach((freq, idx) => {
          const t = now + idx * 0.035;
          const osc = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.08, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.15);
        });
        return;
      }

      if (kind === 'cancel') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(135, now + 0.085);
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.095);
        return;
      }

      if (kind === 'coin') {
        [1318.5, 1975.5].forEach((freq, idx) => {
          const t = now + idx * 0.03;
          const osc = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.085, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.15);
        });
        return;
      }

      if (kind === 'slider') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(620, now);
        g.gain.setValueAtTime(0.04, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.035);
        return;
      }

      // Default 'select': Crisp carved-stone click
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.exponentialRampToValueAtTime(590, now + 0.04);

      gain.gain.setValueAtTime(0.068, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.058);
    } catch {}
  }

  public playPreviewSample(target: 'master' | AudioChannel) {
    this.init();
    if (!this.ctx) return;

    if (target === 'master') {
      this.playUiTick('confirm');
      return;
    }
    if (target === 'ambient') {
      if (!this.canPlayChannel('ambient')) return;
      const snap = this.musicPlayer.getSnapshot();
      if (snap.status === 'paused') {
        this.clearPreviewTimer();
        this.musicPlayer.setChannelGain(computeChannelGain(this.settings, 'ambient'));
        this.musicPlayer.resume();
        this.previewPauseTimer = setTimeout(() => {
          this.previewPauseTimer = null;
          this.musicPlayer.pause();
        }, 1600);
        return;
      }
      this.startMusic();
      return;
    }
    if (target === 'nature') {
      this.playNatureLeafRustle('nature');
      this.playNatureWaterDrop('nature');
      return;
    }
    if (target === 'ui') {
      this.playUiTick('toggle');
      return;
    }
    // sfx
    this.playPowerup();
  }

  // ==================== FOOTSTEPS, MOVEMENT & COMBAT EVENTS ====================

  public playFootstep(surface?: FootstepSurface) {
    if (!this.canPlayChannel('sfx')) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastFootstepAt < 315) return;
    this.lastFootstepAt = nowMs;
    this.footstepAlternate = !this.footstepAlternate;

    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    const resolvedSurface =
      surface || resolveBiomeSoundProfile(this.currentBiome).footstepSurface;

    try {
      const now = this.ctx.currentTime;
      const pitchStep = this.footstepAlternate ? 1.07 : 0.94;
      const baseFreq =
        resolvedSurface === 'ember'
          ? 125
          : resolvedSurface === 'moss'
          ? 90
          : resolvedSurface === 'void'
          ? 145
          : 108;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq * pitchStep, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.048);

      gain.gain.setValueAtTime(0.036, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.058);

      if (this.whiteNoiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.whiteNoiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(
          resolvedSurface === 'ember'
            ? 1900
            : resolvedSurface === 'moss'
            ? 680
            : resolvedSurface === 'void'
            ? 1450
            : 1150,
          now
        );
        bp.Q.setValueAtTime(1.5, now);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(resolvedSurface === 'moss' ? 0.028 : 0.022, now);
        ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.042);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(dest);
        src.start(now, Math.random() * 1.1, 0.048);
      }
    } catch {}
  }

  public playShieldHit() {
    if (!this.canPlayChannel('sfx')) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastShieldHitAt < 90) return;
    this.lastShieldHitAt = nowMs;

    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.14);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {}
  }

  public playWaveStart() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(146.83, now);
      osc.frequency.linearRampToValueAtTime(220, now + 0.24);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch {}
  }

  public playBossRoar() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      [82.41, 110].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const filter = this.ctx!.createBiquadFilter();
        const gain = this.ctx!.createGain();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.58, now + 0.65);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(420, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.7);
      });
      this.playNoise(0.45, 0.16, 360);
    } catch {}
  }

  public playBossTelegraphCue(isSpecial: boolean = false) {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isSpecial ? 'sawtooth' : 'triangle';
      const startFreq = isSpecial ? 320 : 210;
      const endFreq = isSpecial ? 640 : 340;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + (isSpecial ? 0.22 : 0.14));
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(isSpecial ? 0.11 : 0.06, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isSpecial ? 0.26 : 0.16));
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.28);
    } catch {}
  }

  public playBossDefeated() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      [293.66, 369.99, 440, 587.33].forEach((freq, i) => {
        const t = now + i * 0.075;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    } catch {}
  }

  public playChestOpen(tier: 'common' | 'rare' | 'epic' | 'divine' = 'common') {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const notes =
        tier === 'divine'
          ? [392, 493.88, 587.33, 783.99, 987.77]
          : tier === 'epic'
          ? [329.63, 440, 523.25, 659.25]
          : tier === 'rare'
          ? [293.66, 392, 523.25]
          : [261.63, 329.63, 392];

      notes.forEach((freq, i) => {
        const t = now + i * 0.055;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = tier === 'divine' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    } catch {}
  }

  public playAchievementUnlock() {
    if (!this.canPlayChannel('ui')) return;
    this.init();
    const dest = this.getChannelDestination('ui');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const t = now + i * 0.065;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    } catch {}
  }

  public playGameOver() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      [293.66, 261.63, 220, 164.81].forEach((freq, i) => {
        const t = now + i * 0.14;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.19, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    } catch {}
  }

  public playVictory() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const t = now + i * 0.085;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.52);
      });
    } catch {}
  }

  public playPause(isPaused: boolean) {
    if (!this.canPlayChannel('ui')) return;
    this.init();
    const dest = this.getChannelDestination('ui');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isPaused ? 440 : 310, now);
      osc.frequency.exponentialRampToValueAtTime(isPaused ? 280 : 480, now + 0.11);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {}
  }

  // ==================== EXISTING GAMEPLAY SFX ====================

  public playManaCollect() {
    if (!this.canPlayChannel('sfx')) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastManaSoundAt < 45) return;
    this.lastManaSoundAt = nowMs;

    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      const freq = 620 + Math.random() * 200;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.08);

      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {}
  }

  public playOrbPickup() {
    this.playManaCollect();
  }

  public playSpecialAbility() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const notes = [392, 523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.035);
        gain.gain.setValueAtTime(0.14, now + i * 0.035);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.035 + 0.22);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + i * 0.035);
        osc.stop(now + i * 0.035 + 0.24);
      });
    } catch {}
  }

  public playHealthPickup() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      [440, 554, 659].forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        gain.gain.setValueAtTime(0.15, now + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.15);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.16);
      });
    } catch {}
  }

  public playFireball() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(35, now + 0.35);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.36);

      this.playNoise(0.2, 0.16, 400);
    } catch {}
  }

  public playLightning() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.22);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.23);

      this.playNoise(0.25, 0.18, 1200);
    } catch {}
  }

  public playFlashShock() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.18);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {}
  }

  public playLaser() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(900, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.12);

      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {}
  }

  public playFreeze() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.linearRampToValueAtTime(700, now + 0.25);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.26);
    } catch {}
  }

  public playLevelUp() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const notes = [330, 440, 554, 659, 880];
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.18, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.26);
      });
    } catch {}
  }

  public playFusionChime() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const chords = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
      chords.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.22, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.6);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.65);
      });
    } catch {}
  }

  public playPowerup() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const notes = [440, 554, 659, 880];
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        gain.gain.setValueAtTime(0.16, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.2);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.22);
      });
    } catch {}
  }

  public playHit() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.09);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {}
  }

  public playPlayerHurt() {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.2);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.21);
    } catch {}
  }

  private playNoise(duration: number, volume: number, cutoff: number) {
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest || !this.whiteNoiseBuffer) return;
    try {
      const now = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.whiteNoiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(now, 0, Math.min(duration + 0.02, 1.9));
    } catch {}
  }

  public playNoiseWithSynth(duration: number, freq: number, type: OscillatorType = 'sawtooth') {
    if (!this.canPlayChannel('sfx')) return;
    this.init();
    const dest = this.getChannelDestination('sfx');
    if (!this.ctx || !dest) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * 0.3), now + duration);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + duration);
    } catch {}
  }
}

export const sound = new SoundEngine();
