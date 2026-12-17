import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MUSIC_PLAYLIST_TRACKS,
  MusicRotationPlaylist,
  filterMusicTracks,
  resolveMusicIndicatorState,
} from './musicPlaylist';
import { BackgroundMusicPlayer, type AudioElementLike } from './musicPlayer';
import { SoundEngine } from './audio';
import { DEFAULT_AUDIO_SETTINGS } from './audioSettings';

class FakeAudioElement implements AudioElementLike {
  public src: string;
  public volume = 1;
  public muted = false;
  public loop = false;
  public preload = 'auto';
  public currentTime = 0;
  public duration = 120;
  public paused = true;
  public ended = false;

  public playCalls = 0;
  public pauseCalls = 0;
  public disposed = false;
  public listeners = new Map<'ended' | 'error' | 'timeupdate', Set<() => void>>();

  private readonly onPlayBehavior?: (el: FakeAudioElement) => Promise<void> | void;
  private readonly onDispose?: (el: FakeAudioElement) => void;

  constructor(
    url: string,
    opts?: {
      onPlay?: (el: FakeAudioElement) => Promise<void> | void;
      onDispose?: (el: FakeAudioElement) => void;
    }
  ) {
    this.src = url;
    this.onPlayBehavior = opts?.onPlay;
    this.onDispose = opts?.onDispose;
  }

  public addEventListener(type: 'ended' | 'error' | 'timeupdate', listener: () => void): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(listener);
  }

  public removeEventListener(type: 'ended' | 'error' | 'timeupdate', listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  public emit(type: 'ended' | 'error' | 'timeupdate'): void {
    if (type === 'ended') {
      this.ended = true;
      this.paused = true;
    }
    const set = this.listeners.get(type);
    if (!set) return;
    for (const fn of Array.from(set)) {
      fn();
    }
  }

  public play(): Promise<void> | void {
    this.playCalls += 1;
    if (this.onPlayBehavior) {
      const res = this.onPlayBehavior(this);
      if (res && typeof (res as Promise<void>).then === 'function') {
        return (res as Promise<void>).then(() => {
          this.paused = false;
        });
      }
      this.paused = false;
      return res;
    }
    this.paused = false;
    return Promise.resolve();
  }

  public pause(): void {
    this.pauseCalls += 1;
    this.paused = true;
  }

  public removeAttribute(name: string): void {
    if (name === 'src') {
      this.src = '';
    }
  }

  public load(): void {
    if (!this.src) {
      this.disposed = true;
      this.onDispose?.(this);
    }
  }

  public totalListenerCount(): number {
    let count = 0;
    for (const set of this.listeners.values()) {
      count += set.size;
    }
    return count;
  }
}

function createSeededRng(seed = 1337): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('Scenario 1: All 20 uploaded .ogg/.oga files exist on disk and match MUSIC_PLAYLIST_TRACKS without duplicates', () => {
  const dir = path.resolve(process.cwd(), 'public/assets/aistudio');
  const audioFiles = fs
    .readdirSync(dir)
    .filter((name) => {
      const lower = name.toLowerCase();
      return lower.endsWith('.ogg') || lower.endsWith('.oga');
    })
    .sort();

  assert.equal(audioFiles.length, 20);
  assert.equal(MUSIC_PLAYLIST_TRACKS.length, 20);

  const registeredNames = MUSIC_PLAYLIST_TRACKS.map((t) => t.fileName).sort();
  assert.deepEqual(registeredNames, audioFiles);
  assert.equal(new Set(MUSIC_PLAYLIST_TRACKS.map((t) => t.id)).size, 20);
  assert.equal(new Set(MUSIC_PLAYLIST_TRACKS.map((t) => t.url)).size, 20);

  const playlist = new MusicRotationPlaylist(MUSIC_PLAYLIST_TRACKS);
  assert.equal(playlist.getAllTracks().length, 20);

  for (const track of MUSIC_PLAYLIST_TRACKS) {
    assert.ok(track.url.startsWith('/assets/aistudio/'));
    assert.ok(track.url.endsWith('.ogg') || track.url.endsWith('.oga'));
    const diskPath = path.join(dir, track.fileName);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 1024, `Audio file ${track.fileName} should be non-empty`);
  }
});

test('Scenario 2, 3 & 4: Full-cycle rotation covers all 20 tracks per cycle, reshuffles, and never repeats consecutively', () => {
  const playlist = new MusicRotationPlaylist(MUSIC_PLAYLIST_TRACKS, createSeededRng(42));
  const totalTracks = MUSIC_PLAYLIST_TRACKS.length;
  const cycleOrders: string[][] = [];

  let previousId: string | null = null;
  for (let cycle = 0; cycle < 10; cycle++) {
    const cycleSeen = new Set<string>();
    const order: string[] = [];
    for (let i = 0; i < totalTracks; i++) {
      const next = playlist.nextTrack();
      assert.ok(next, 'Expected valid track');
      assert.notEqual(
        next.id,
        previousId,
        `Track ${next.id} repeated consecutively at cycle ${cycle}, index ${i}`
      );
      assert.equal(cycleSeen.has(next.id), false, `Duplicate ${next.id} inside cycle ${cycle}`);
      cycleSeen.add(next.id);
      order.push(next.id);
      previousId = next.id;
    }
    assert.equal(cycleSeen.size, totalTracks);
    cycleOrders.push(order);
  }

  assert.equal(playlist.getCyclesCompleted(), 9);
  const distinctPermutations = new Set(cycleOrders.map((o) => o.join(',')));
  assert.ok(distinctPermutations.size > 1, 'Expected cycles to reshuffle order');
});

test('Scenario 7: Failed tracks are skipped cleanly and total exhaustion falls back to permanent silence (no procedural fallback)', () => {
  const playlist = new MusicRotationPlaylist(MUSIC_PLAYLIST_TRACKS, createSeededRng(7));
  const first = playlist.nextTrack();
  assert.ok(first);
  playlist.markTrackFailed(first.id);

  assert.equal(playlist.getAvailableCount(), MUSIC_PLAYLIST_TRACKS.length - 1);
  assert.equal(playlist.isExhausted(), false);

  for (const track of MUSIC_PLAYLIST_TRACKS) {
    playlist.markTrackFailed(track.id);
  }

  assert.equal(playlist.getAvailableCount(), 0);
  assert.equal(playlist.isExhausted(), true);
  assert.equal(playlist.nextTrack(), null);
});

test('Scenario 2, 3, 5, 6, 8 & 10: Single active audio instance, fade-in, pause/resume preservation, screen continuity, and zero leaks', async () => {
  const activeInstances = new Set<FakeAudioElement>();
  const createdInstances: FakeAudioElement[] = [];

  const player = new BackgroundMusicPlayer({
    fadeInMs: 40,
    fadeOutMs: 25,
    fadeTickMs: 10,
    rng: createSeededRng(99),
    createAudio: (url) => {
      const el = new FakeAudioElement(url, {
        onDispose: (dead) => {
          activeInstances.delete(dead);
        },
      });
      activeInstances.add(el);
      createdInstances.push(el);
      return el;
    },
  });

  player.setChannelGain(0.8);
  player.start();

  // Wait for async play() resolve + fade-in completion
  await new Promise((r) => setTimeout(r, 75));

  assert.equal(activeInstances.size, 1);
  const firstEl = createdInstances[0];
  const firstTrack = player.getSnapshot().currentTrack;
  assert.ok(firstTrack);
  assert.equal(player.getSnapshot().status, 'playing');
  assert.equal(firstEl.paused, false);
  assert.ok(firstEl.volume > 0.75, `Expected faded-in volume near 0.8, got ${firstEl.volume}`);

  // Screen transition (calling start() again while playing) MUST NOT restart or switch track
  firstEl.currentTime = 42.5;
  player.start();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(createdInstances.length, 1);
  assert.equal(player.getSnapshot().currentTrack?.id, firstTrack.id);
  assert.equal(firstEl.currentTime, 42.5);

  // Pause preserves exact track and currentTime; Resume picks up exact same track
  player.pause();
  assert.equal(player.getSnapshot().status, 'paused');
  assert.equal(firstEl.paused, true);
  assert.equal(firstEl.currentTime, 42.5);

  player.resume();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(player.getSnapshot().status, 'playing');
  assert.equal(createdInstances.length, 1);
  assert.equal(player.getSnapshot().currentTrack?.id, firstTrack.id);
  assert.equal(firstEl.currentTime, 42.5);

  // Natural track ending advances automatically to a DIFFERENT track and disposes previous element
  firstEl.emit('ended');
  await new Promise((r) => setTimeout(r, 75));

  assert.equal(createdInstances.length, 2);
  assert.equal(firstEl.disposed, true);
  assert.equal(firstEl.totalListenerCount(), 0);
  assert.equal(activeInstances.size, 1);
  const secondTrack = player.getSnapshot().currentTrack;
  assert.ok(secondTrack);
  assert.notEqual(secondTrack.id, firstTrack.id);

  // Long stress test: 60 consecutive track endings leave strictly 1 active instance and zero leaked listeners
  for (let i = 0; i < 60; i++) {
    const current = createdInstances[createdInstances.length - 1];
    current.emit('ended');
    await Promise.resolve();
  }
  await new Promise((r) => setTimeout(r, 60));

  assert.equal(activeInstances.size, 1);
  const previousClosed = createdInstances.slice(0, -1);
  assert.ok(previousClosed.every((el) => el.disposed && el.totalListenerCount() === 0));

  player.destroy();
  assert.equal(activeInstances.size, 0);
});

test('Scenario 7 & 8: SoundEngine volume/mute/channel separation, autoplay unlock, and broken track recovery without procedural fallback', async () => {
  const created: FakeAudioElement[] = [];
  let blockAutoplay = true;
  const brokenUrls = new Set<string>([
    MUSIC_PLAYLIST_TRACKS[0].url,
    MUSIC_PLAYLIST_TRACKS[1].url,
  ]);

  const player = new BackgroundMusicPlayer({
    fadeInMs: 0,
    fadeOutMs: 0,
    rng: () => 0, // Deterministic first pick
    createAudio: (url) => {
      const el = new FakeAudioElement(url, {
        onPlay: () => {
          if (blockAutoplay) {
            const err = new Error('play() failed because user did not interact');
            (err as { name: string }).name = 'NotAllowedError';
            return Promise.reject(err);
          }
          if (brokenUrls.has(url)) {
            return Promise.reject(new Error('404 Not Found'));
          }
          return Promise.resolve();
        },
      });
      created.push(el);
      return el;
    },
  });

  const engine = new SoundEngine(player);
  engine.applyAccountAudioSettings({ ...DEFAULT_AUDIO_SETTINGS });

  // Autoplay blocked -> awaiting_unlock without marking track failed
  engine.startMusic();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(engine.getMusicState().status, 'awaiting_unlock');
  assert.equal(engine.getMusicState().failedTrackIds.length, 0);

  // First user interaction unlocks -> broken first tracks skipped automatically until valid track plays
  blockAutoplay = false;
  player.unlockFromUserGesture();
  await new Promise((r) => setTimeout(r, 25));

  assert.equal(engine.getMusicState().status, 'playing');
  assert.ok(engine.getMusicState().failedTrackIds.length >= 1);
  assert.equal(brokenUrls.has(engine.getMusicState().currentTrack?.url || ''), false);

  // Music volume = 0 & mute set audio volume = 0 without disabling SFX/UI
  engine.setAmbientVolume(0);
  const currentAudio = created[created.length - 1];
  assert.equal(currentAudio.volume, 0);
  assert.equal(currentAudio.muted, true);
  assert.equal(engine.isSfxEnabled(), true);
  assert.equal(engine.isUiEnabled(), true);

  engine.setAmbientVolume(0.75);
  assert.ok(currentAudio.volume > 0);
  assert.equal(currentAudio.muted, false);

  engine.setMuted(true);
  assert.equal(currentAudio.volume, 0);
  assert.equal(currentAudio.muted, true);

  engine.setMuted(false);
  assert.ok(currentAudio.volume > 0);

  // If ALL tracks emit error -> permanent silence (exhausted_silence), no procedural fallback
  for (let i = 0; i < MUSIC_PLAYLIST_TRACKS.length + 2; i++) {
    if (engine.getMusicState().status === 'exhausted_silence') break;
    created[created.length - 1].emit('error');
    await new Promise((r) => setTimeout(r, 10));
  }
  assert.equal(engine.getMusicState().status, 'exhausted_silence');
  assert.equal(engine.getMusicState().availableCount, 0);
  assert.equal(engine.getMusicState().activeInstanceCount, 0);

  player.destroy();
});

test('Now-playing indicator state resolves playing, paused, awaiting_unlock, muted, and exhausted cleanly', () => {
  const playing = resolveMusicIndicatorState({
    status: 'playing',
    trackTitle: 'Encounter an Enemy',
    isMuted: false,
    ambientEnabled: true,
  });
  assert.equal(playing.visible, true);
  assert.equal(playing.isActive, true);
  assert.equal(playing.statusLabelPt, 'Tocando');
  assert.equal(playing.trackTitle, 'Encounter an Enemy');

  const paused = resolveMusicIndicatorState({
    status: 'paused',
    trackTitle: 'Evil Forces',
    isMuted: false,
    ambientEnabled: true,
  });
  assert.equal(paused.visible, true);
  assert.equal(paused.isActive, false);
  assert.equal(paused.isPaused, true);
  assert.equal(paused.statusLabelPt, 'Em pausa');

  const muted = resolveMusicIndicatorState({
    status: 'playing',
    trackTitle: 'Evil Forces',
    isMuted: true,
    ambientEnabled: true,
  });
  assert.equal(muted.visible, true);
  assert.equal(muted.isActive, false);
  assert.equal(muted.isMutedOrDisabled, true);
  assert.equal(muted.statusLabelPt, 'Silenciada');

  const exhausted = resolveMusicIndicatorState({
    status: 'exhausted_silence',
    trackTitle: null,
    isMuted: false,
    ambientEnabled: true,
  });
  assert.equal(exhausted.visible, false);
});

test('BackgroundMusicPlayer recovers from AbortError on rapid pause/resume, advances if ended while paused, and notifies subscribers', async () => {
  const created: FakeAudioElement[] = [];
  let injectAbortOnce = false;

  const player = new BackgroundMusicPlayer({
    fadeInMs: 0,
    fadeOutMs: 0,
    rng: createSeededRng(12),
    createAudio: (url) => {
      const el = new FakeAudioElement(url, {
        onPlay: () => {
          if (injectAbortOnce) {
            injectAbortOnce = false;
            const err = new Error('The play() request was interrupted by a call to pause()');
            (err as { name: string }).name = 'AbortError';
            return Promise.reject(err);
          }
          return Promise.resolve();
        },
      });
      created.push(el);
      return el;
    },
  });

  const engine = new SoundEngine(player);
  const statuses: string[] = [];
  const unsub = engine.subscribeMusicState((snap) => {
    statuses.push(snap.status);
  });

  engine.startMusic();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(engine.getMusicState().status, 'playing');
  const firstTrackId = engine.getMusicState().currentTrack?.id;
  assert.ok(firstTrackId);

  // Simulate Level-Up pause -> selectUpgrade resume with transient AbortError
  engine.pauseMusic();
  assert.equal(engine.getMusicState().status, 'paused');
  assert.equal(created[0].paused, true);

  injectAbortOnce = true;
  engine.resumeMusic();
  await new Promise((r) => setTimeout(r, 65));
  assert.equal(engine.getMusicState().status, 'playing');
  assert.equal(created[0].paused, false);
  assert.equal(engine.getMusicState().currentTrack?.id, firstTrackId);

  // If track finished while paused, resume advances cleanly to next track
  engine.pauseMusic();
  created[0].ended = true;
  engine.resumeMusic();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(engine.getMusicState().status, 'playing');
  assert.notEqual(engine.getMusicState().currentTrack?.id, firstTrackId);
  assert.equal(created.length, 2);

  assert.ok(statuses.includes('paused'));
  assert.ok(statuses.includes('playing'));
  unsub();
  player.destroy();
});

test('Playlist back/forward history, direct track selection, and search filtering work deterministically', async () => {
  const playlist = new MusicRotationPlaylist(MUSIC_PLAYLIST_TRACKS, createSeededRng(77));

  const t1 = playlist.nextTrack();
  const t2 = playlist.nextTrack();
  const t3 = playlist.nextTrack();
  assert.ok(t1 && t2 && t3);
  assert.notEqual(t1.id, t2.id);
  assert.notEqual(t2.id, t3.id);
  assert.equal(playlist.hasPreviousInHistory(), true);

  // Step back twice: t3 -> t2 -> t1
  const back1 = playlist.previousTrack();
  assert.equal(back1?.id, t2.id);
  const back2 = playlist.previousTrack();
  assert.equal(back2?.id, t1.id);

  // Step forward again restores t2 -> t3 before drawing a new track
  const fwd1 = playlist.nextTrack();
  assert.equal(fwd1?.id, t2.id);
  const fwd2 = playlist.nextTrack();
  assert.equal(fwd2?.id, t3.id);

  // Search filter locates specific tracks regardless of case
  const abyssMatches = filterMusicTracks(MUSIC_PLAYLIST_TRACKS, 'abyss');
  assert.equal(abyssMatches.length, 1);
  assert.equal(abyssMatches[0].id, 'servant_of_abyss_lord');
  assert.equal(filterMusicTracks(MUSIC_PLAYLIST_TRACKS, '').length, 20);

  // Direct track jump via SoundEngine switches cleanly with 1 active audio instance
  const active = new Set<FakeAudioElement>();
  const created: FakeAudioElement[] = [];
  const player = new BackgroundMusicPlayer({
    fadeInMs: 0,
    fadeOutMs: 0,
    rng: createSeededRng(21),
    createAudio: (url) => {
      const el = new FakeAudioElement(url, {
        onDispose: (dead) => active.delete(dead),
      });
      active.add(el);
      created.push(el);
      return el;
    },
  });
  const engine = new SoundEngine(player);
  assert.equal(engine.getMusicPlaylistTracks().length, 20);

  engine.startMusic();
  await new Promise((r) => setTimeout(r, 10));
  const initialId = engine.getMusicState().currentTrack?.id;
  assert.ok(initialId);

  engine.skipMusicTrack();
  await new Promise((r) => setTimeout(r, 10));
  const skippedId = engine.getMusicState().currentTrack?.id;
  assert.ok(skippedId && skippedId !== initialId);

  // Previous goes right back to initial track
  assert.equal(engine.previousMusicTrack(), true);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(engine.getMusicState().currentTrack?.id, initialId);
  assert.equal(active.size, 1);

  // Direct select jumps straight to requested track
  assert.equal(engine.selectMusicTrack('servant_of_abyss_lord'), true);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(engine.getMusicState().currentTrack?.id, 'servant_of_abyss_lord');
  assert.equal(active.size, 1);
  assert.equal(engine.getMusicState().hasPreviousInHistory, true);
  assert.ok(engine.getMusicState().currentTrackIndex >= 0);

  // Going back from selected track returns to initialId
  assert.equal(engine.previousMusicTrack(), true);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(engine.getMusicState().currentTrack?.id, initialId);

  player.destroy();
  assert.equal(active.size, 0);
});

test('SoundEngine detaches gesture-unlock hooks asynchronously after autoplay unlock resolves and prevents double play() fade reset', async () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const listeners = new Map<string, Set<() => void>>();
  let addCalls = 0;
  let removeCalls = 0;

  (globalThis as { window?: unknown }).window = {
    addEventListener(type: string, fn: () => void) {
      addCalls += 1;
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(fn);
    },
    removeEventListener(type: string, fn: () => void) {
      if (listeners.get(type)?.delete(fn)) {
        removeCalls += 1;
      }
    },
  };

  let blocked = true;
  let playInvocationCount = 0;
  let pendingResolve: (() => void) | null = null;
  const created: FakeAudioElement[] = [];

  try {
    const player = new BackgroundMusicPlayer({
      fadeInMs: 40,
      fadeOutMs: 0,
      fadeTickMs: 10,
      rng: createSeededRng(15),
      createAudio: (url) => {
        const el = new FakeAudioElement(url, {
          onPlay: () => {
            playInvocationCount += 1;
            if (blocked) {
              const err = new Error('Autoplay blocked');
              (err as { name: string }).name = 'NotAllowedError';
              return Promise.reject(err);
            }
            return new Promise<void>((resolve) => {
              pendingResolve = resolve;
            });
          },
        });
        created.push(el);
        return el;
      },
    });

    const engine = new SoundEngine(player);
    engine.startMusic();
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(engine.getMusicState().status, 'awaiting_unlock');
    assert.equal(addCalls, 3);
    assert.equal(removeCalls, 0);

    // Trigger unlock via simulated pointerdown -> play() is async pending
    blocked = false;
    for (const fn of Array.from(listeners.get('pointerdown') || [])) fn();
    const resolveUnlock = pendingResolve as (() => void) | null;
    assert.ok(resolveUnlock, 'Expected async play() promise in flight');
    const playsAfterUnlock = playInvocationCount;

    // Resolve async play() -> gesture hooks must detach automatically via subscription
    resolveUnlock();
    await new Promise((r) => setTimeout(r, 65));
    assert.equal(engine.getMusicState().status, 'playing');
    assert.equal(removeCalls, 3);
    assert.equal(listeners.get('pointerdown')?.size || 0, 0);

    // Extra startMusic() while already playing does not trigger extra play() or fade reset
    engine.startMusic();
    assert.equal(playInvocationCount, playsAfterUnlock);

    player.destroy();
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});
