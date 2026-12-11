import { soundFx } from './audio';
import {
  MUSIC_TRACK_CATALOG,
  resolveMusicScene,
  type MusicSceneId,
  type MusicTrackDefinition,
  type SceneMusicSelectionContext,
} from '../data/musicCatalog';

export {
  MUSIC_TRACK_CATALOG,
  resolveMusicScene,
  type MusicSceneId,
  type MusicTrackDefinition,
  type SceneMusicSelectionContext,
};

interface ActiveTrackHandle {
  sceneId: MusicSceneId;
  gain: GainNode;
  timerId: number | null;
  audioEl: HTMLAudioElement | null;
  mediaSource: MediaElementAudioSourceNode | null;
  cleanupTimeout: number | null;
}

function customUrlOrDefaultFade(sceneId: MusicSceneId): number {
  return sceneId === 'dinner_date' || sceneId === 'club_disco' ? 0.3 : 1.05;
}

class MusicManager {
  private masterGain: GainNode | null = null;
  private activeHandle: ActiveTrackHandle | null = null;
  private retiringHandles: ActiveTrackHandle[] = [];
  private desiredScene: MusicSceneId = 'menu';
  private manifestChecked = false;
  private availableFiles: Partial<Record<MusicSceneId, string>> = {};
  private preloadedAudio: Partial<Record<MusicSceneId, HTMLAudioElement>> = {};
  private unsubscribeAudioPrefs: (() => void) | null = null;

  constructor() {
    this.unsubscribeAudioPrefs = soundFx.subscribe(() => {
      this.syncMasterGainAndPlayback();
    });
  }

  private async ensureManifest(): Promise<void> {
    if (this.manifestChecked || typeof fetch === 'undefined') return;
    this.manifestChecked = true;
    try {
      const res = await fetch('/audio/tracks.json');
      if (res.ok) {
        const data = (await res.json()) as {
          availableTracks?: Partial<Record<MusicSceneId, string>>;
        };
        if (data?.availableTracks) {
          this.availableFiles = data.availableTracks;
        }
      }
    } catch {
      // Optional external tracks manifest absent; procedural Web Audio synthesis runs seamlessly
    }
  }

  private getOrCreateMasterGain(ctx: AudioContext): GainNode {
    if (!this.masterGain || this.masterGain.context !== ctx) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        soundFx.getMuted() ? 0.0001 : Math.max(0.0001, soundFx.getBgmVolume() * 0.34),
        ctx.currentTime
      );
      this.masterGain.connect(ctx.destination);
    }
    return this.masterGain;
  }

  private syncMasterGainAndPlayback() {
    const isMuted = soundFx.getMuted();
    if (isMuted) {
      // Silence master smoothly; pause any active HTMLAudioElements cleanly
      if (this.masterGain) {
        const ctx = this.masterGain.context;
        this.masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      }
      if (this.activeHandle?.audioEl) {
        this.activeHandle.audioEl.pause();
      }
      return;
    }

    const ctx = soundFx.ensureContext();
    if (!ctx) return;
    const master = this.getOrCreateMasterGain(ctx);
    const targetGain = Math.max(0.0001, soundFx.getBgmVolume() * 0.34);
    master.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.1);

    if (!this.activeHandle) {
      this.startTrack(this.desiredScene, ctx);
    } else if (this.activeHandle.sceneId !== this.desiredScene) {
      this.crossfadeToScene(this.desiredScene, ctx);
    } else if (this.activeHandle.audioEl && this.activeHandle.audioEl.paused) {
      this.activeHandle.audioEl.play().catch(() => {});
    }
  }

  public getCurrentScene(): MusicSceneId {
    return this.desiredScene;
  }

  public getCurrentTrackInfo(): MusicTrackDefinition {
    return MUSIC_TRACK_CATALOG[this.desiredScene];
  }

  public setScene(sceneId: MusicSceneId): void {
    if (this.desiredScene === sceneId && this.activeHandle?.sceneId === sceneId) {
      return;
    }
    this.desiredScene = sceneId;

    if (soundFx.getMuted()) {
      // Track choice recorded so unmuting immediately starts the current scene track
      return;
    }

    const ctx = soundFx.ensureContext();
    if (!ctx) return;

    if (!this.activeHandle) {
      this.startTrack(sceneId, ctx);
    } else if (this.activeHandle.sceneId !== sceneId) {
      this.crossfadeToScene(sceneId, ctx);
    }
  }

  private retireHandle(handle: ActiveTrackHandle, ctx: BaseAudioContext, fadeSecs: number) {
    if (handle.timerId !== null) {
      window.clearInterval(handle.timerId);
      handle.timerId = null;
    }

    const now = ctx.currentTime;
    try {
      handle.gain.gain.cancelScheduledValues(now);
      handle.gain.gain.setValueAtTime(handle.gain.gain.value, now);
      handle.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSecs);
    } catch {
      // Ignore audio teardown edge errors
    }

    this.retiringHandles.push(handle);
    handle.cleanupTimeout = window.setTimeout(() => {
      try {
        if (handle.audioEl) {
          handle.audioEl.pause();
          handle.audioEl.src = '';
        }
        handle.mediaSource?.disconnect();
        handle.gain.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.retiringHandles = this.retiringHandles.filter((h) => h !== handle);
    }, Math.round((fadeSecs + 0.12) * 1000));
  }

  private crossfadeToScene(sceneId: MusicSceneId, ctx: AudioContext) {
    if (this.activeHandle) {
      this.retireHandle(this.activeHandle, ctx, 1.0);
      this.activeHandle = null;
    }
    this.startTrack(sceneId, ctx);
  }

  public async preloadScene(sceneId: MusicSceneId): Promise<void> {
    await this.ensureManifest();
    const url = this.availableFiles[sceneId];
    if (!url || typeof Audio === 'undefined' || this.preloadedAudio[sceneId]) return;
    const pre = new Audio(url);
    pre.preload = 'auto';
    pre.loop = true;
    pre.crossOrigin = 'anonymous';
    pre.load();
    this.preloadedAudio[sceneId] = pre;
  }

  private async startTrack(sceneId: MusicSceneId, ctx: AudioContext) {
    await this.ensureManifest();

    // Scene may have changed or muted while manifest fetch resolved
    if (this.desiredScene !== sceneId || soundFx.getMuted()) return;
    if (this.activeHandle?.sceneId === sceneId) return;

    const trackDef = MUSIC_TRACK_CATALOG[sceneId];
    const master = this.getOrCreateMasterGain(ctx);
    const channelGain = ctx.createGain();
    const now = ctx.currentTime;
    const fadeInSec = customUrlOrDefaultFade(sceneId);
    channelGain.gain.setValueAtTime(0.0001, now);
    channelGain.gain.linearRampToValueAtTime(1.0, now + fadeInSec);
    channelGain.connect(master);

    const handle: ActiveTrackHandle = {
      sceneId,
      gain: channelGain,
      timerId: null,
      audioEl: null,
      mediaSource: null,
      cleanupTimeout: null,
    };

    const customUrl = this.availableFiles[sceneId];
    if (customUrl && typeof Audio !== 'undefined') {
      try {
        const pre = this.preloadedAudio[sceneId];
        delete this.preloadedAudio[sceneId];
        const audio = pre ?? new Audio(customUrl);
        audio.loop = true;
        audio.crossOrigin = 'anonymous';
        audio.currentTime = 0;
        const srcNode = ctx.createMediaElementSource(audio);
        srcNode.connect(channelGain);
        handle.audioEl = audio;
        handle.mediaSource = srcNode;
        this.activeHandle = handle;
        audio.play().catch(() => {
          // Graceful silent/procedural fallback if file fails playback
        });
        return;
      } catch {
        // Fall through cleanly to procedural Web Audio music synthesis
      }
    }

    // Procedural Instrumental Synthesizer (felt-piano voice + warm atmospheric pad)
    let stepIdx = 0;
    const triggerPhraseStep = () => {
      if (soundFx.getMuted() || ctx.state !== 'running') return;
      if (this.activeHandle !== handle) return;

      const chordIdx = Math.floor(stepIdx / 4) % trackDef.chords.length;
      const chord = trackDef.chords[chordIdx];
      const beatInBar = stepIdx % 4;
      const noteFreq = trackDef.melodyNotes[stepIdx % trackDef.melodyNotes.length];
      const t0 = ctx.currentTime;

      // On downbeat of each bar, sound warm low chord + soft string pad
      if (beatInBar === 0) {
        chord.forEach((freq, voiceIdx) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const env = ctx.createGain();

          osc.type = trackDef.toneType;
          osc.frequency.setValueAtTime(freq, t0);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(trackDef.padWarmth ? 950 : 750, t0);

          const durationSec = (trackDef.tempoMs * 4) / 1000;
          const peakGain = voiceIdx === 0 ? 0.14 : 0.085;
          env.gain.setValueAtTime(0.0001, t0);
          env.gain.linearRampToValueAtTime(peakGain, t0 + 0.18);
          env.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec * 0.96);

          osc.connect(filter);
          filter.connect(env);
          env.connect(channelGain);

          osc.start(t0);
          osc.stop(t0 + durationSec);
        });
      }

      // Gentle expressive felt-piano lead note
      if (noteFreq) {
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const env = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, t0);

        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(noteFreq * 2, t0);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, t0);
        filter.frequency.exponentialRampToValueAtTime(520, t0 + 0.9);

        const noteDur = (trackDef.tempoMs * 1.8) / 1000;
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(0.11, t0 + 0.035);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + noteDur);

        const overGain = ctx.createGain();
        overGain.gain.setValueAtTime(0.18, t0);

        osc.connect(filter);
        overtone.connect(overGain);
        overGain.connect(filter);
        filter.connect(env);
        env.connect(channelGain);

        osc.start(t0);
        overtone.start(t0);
        osc.stop(t0 + noteDur + 0.05);
        overtone.stop(t0 + noteDur + 0.05);
      }

      stepIdx = (stepIdx + 1) % 32;
    };

    triggerPhraseStep();
    handle.timerId = window.setInterval(triggerPhraseStep, trackDef.tempoMs);
    this.activeHandle = handle;
  }

  public stopAll(): void {
    const ctx = this.masterGain?.context;
    if (this.activeHandle && ctx) {
      this.retireHandle(this.activeHandle, ctx, 0.25);
    } else if (this.activeHandle) {
      if (this.activeHandle.timerId !== null) window.clearInterval(this.activeHandle.timerId);
      this.activeHandle.audioEl?.pause();
    }
    this.activeHandle = null;

    for (const h of this.retiringHandles) {
      if (h.timerId !== null) window.clearInterval(h.timerId);
      if (h.cleanupTimeout !== null) window.clearTimeout(h.cleanupTimeout);
      h.audioEl?.pause();
    }
    this.retiringHandles = [];
  }

  public dispose(): void {
    this.stopAll();
    this.unsubscribeAudioPrefs?.();
    this.unsubscribeAudioPrefs = null;
  }
}

export const bgmManager = new MusicManager();
