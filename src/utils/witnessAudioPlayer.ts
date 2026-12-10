import type { WitnessCaptionSegment, WitnessData } from '../types/game';
import { resolveWitnessCaptionSegment } from '../data/witnessGameData';
import { soundFx } from './audio';

export { resolveWitnessCaptionSegment };

export type WitnessPlaybackMode = 'idle' | 'audio' | 'preview';

export interface WitnessPlaybackSnapshot {
  witnessId: string | null;
  shortName: string;
  assetPath: string;
  mode: WitnessPlaybackMode;
  currentTimeSec: number;
  durationSec: number;
  activeSegment: WitnessCaptionSegment | null;
  isPlaying: boolean;
  isPaused: boolean;
  ended: boolean;
  playCount: number;
  audioLoaded: boolean;
  lastError?: string;
}

interface ManifestResponse {
  availableWitnessAudio?: Partial<Record<string, string>>;
}

class WitnessAudioPlayer {
  private manifestChecked = false;
  private manifestLoading: Promise<void> | null = null;
  private availableFiles: Partial<Record<string, string>> = {};
  private audioEl: HTMLAudioElement | null = null;
  private tickId: number | null = null;
  private previewTimeSec = 0;
  private lastTickMs = 0;
  private currentWitness: WitnessData | null = null;
  private listeners = new Set<(snap: WitnessPlaybackSnapshot) => void>();
  private endedHandlers = new Set<(witnessId: string) => void>();
  private unsubscribeAudioPrefs: (() => void) | null = null;
  private playGeneration = 0;

  private snapshot: WitnessPlaybackSnapshot = {
    witnessId: null,
    shortName: '',
    assetPath: '',
    mode: 'idle',
    currentTimeSec: 0,
    durationSec: 0,
    activeSegment: null,
    isPlaying: false,
    isPaused: false,
    ended: false,
    playCount: 0,
    audioLoaded: false,
  };

  constructor() {
    this.unsubscribeAudioPrefs = soundFx.subscribe(() => {
      this.syncAudioElementPrefs();
    });
  }

  public async loadManifest(): Promise<void> {
    if (this.manifestChecked) return;
    if (this.manifestLoading) return this.manifestLoading;
    if (typeof fetch === 'undefined') {
      this.manifestChecked = true;
      return;
    }

    this.manifestLoading = (async () => {
      try {
        const res = await fetch('/audio/tracks.json');
        if (res.ok) {
          const data = (await res.json()) as ManifestResponse;
          if (data?.availableWitnessAudio) {
            this.availableFiles = data.availableWitnessAudio;
          }
        }
      } catch {
        // Optional manifest fallback
      } finally {
        this.manifestChecked = true;
        this.manifestLoading = null;
      }
    })();

    return this.manifestLoading;
  }

  public subscribe(listener: (snap: WitnessPlaybackSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public onEnded(handler: (witnessId: string) => void): () => void {
    this.endedHandlers.add(handler);
    return () => {
      this.endedHandlers.delete(handler);
    };
  }

  public getSnapshot(): WitnessPlaybackSnapshot {
    return this.snapshot;
  }

  private emit(): void {
    const snap = { ...this.snapshot };
    if (typeof window !== 'undefined') {
      (window as unknown as { __WITNESS_AUDIO_DEBUG__?: unknown }).__WITNESS_AUDIO_DEBUG__ = {
        witnessId: snap.witnessId,
        shortName: snap.shortName,
        mode: snap.mode,
        currentTimeSec: Number(snap.currentTimeSec.toFixed(3)),
        durationSec: snap.durationSec,
        activeSegmentId: snap.activeSegment?.id ?? null,
        activeText: snap.activeSegment?.text ?? null,
        isPlaying: snap.isPlaying,
        isPaused: snap.isPaused,
        ended: snap.ended,
        playCount: snap.playCount,
        audioLoaded: snap.audioLoaded,
        assetPath: snap.assetPath,
        lastError: snap.lastError ?? null,
      };
    }
    this.listeners.forEach((fn) => fn(snap));
  }

  private syncAudioElementPrefs(): void {
    if (!this.audioEl) return;
    this.audioEl.muted = soundFx.getMuted();
    this.audioEl.volume = Math.max(0, Math.min(1, soundFx.getSfxVolume()));
  }

  private clearTicker(): void {
    if (this.tickId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.tickId);
      this.tickId = null;
    }
  }

  private cleanupAudioElement(): void {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.onloadedmetadata = null;
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.removeAttribute('src');
      this.audioEl.load();
      this.audioEl = null;
    }
  }

  private startTicker(gen: number): void {
    this.clearTicker();
    if (typeof window === 'undefined') return;
    this.lastTickMs = performance.now();

    this.tickId = window.setInterval(() => {
      if (gen !== this.playGeneration || !this.currentWitness) return;
      const now = performance.now();
      const dt = Math.min(0.25, Math.max(0, (now - this.lastTickMs) / 1000));
      this.lastTickMs = now;

      if (this.snapshot.isPaused || this.snapshot.ended || !this.snapshot.isPlaying) {
        return;
      }

      if (this.snapshot.mode === 'audio' && this.audioEl) {
        const cur = this.audioEl.currentTime || 0;
        const dur =
          Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
            ? this.audioEl.duration
            : this.currentWitness.voiceRecording.durationSec;

        const seg = resolveWitnessCaptionSegment(cur, this.currentWitness.captionSegments);
        this.snapshot = {
          ...this.snapshot,
          currentTimeSec: cur,
          durationSec: dur,
          activeSegment: seg,
        };
        this.emit();
        return;
      }

      // Development preview clock fallback strictly honoring exact timestamps
      if (this.snapshot.mode === 'preview') {
        this.previewTimeSec += dt;
        const dur = this.currentWitness.voiceRecording.durationSec;
        if (this.previewTimeSec >= dur) {
          this.handlePlaybackCompleted(dur);
          return;
        }
        const seg = resolveWitnessCaptionSegment(
          this.previewTimeSec,
          this.currentWitness.captionSegments
        );
        this.snapshot = {
          ...this.snapshot,
          currentTimeSec: this.previewTimeSec,
          activeSegment: seg,
        };
        this.emit();
      }
    }, 50);
  }

  private handlePlaybackCompleted(finalTimeSec: number): void {
    const completedId = this.currentWitness?.id ?? null;
    this.clearTicker();
    this.snapshot = {
      ...this.snapshot,
      currentTimeSec: finalTimeSec,
      activeSegment: null,
      isPlaying: false,
      isPaused: false,
      ended: true,
    };
    this.emit();
    if (completedId) {
      this.endedHandlers.forEach((fn) => fn(completedId));
    }
  }

  public async playWitness(witness: WitnessData, opts?: { countAsReplay?: boolean }): Promise<void> {
    const gen = ++this.playGeneration;
    this.clearTicker();
    this.cleanupAudioElement();
    this.previewTimeSec = 0;

    const prevCount = this.snapshot.witnessId === witness.id ? this.snapshot.playCount : 0;
    const nextCount = opts?.countAsReplay ? Math.max(2, prevCount + 1) : Math.max(1, prevCount);

    if (!this.manifestChecked) {
      await this.loadManifest();
      if (gen !== this.playGeneration) return;
    }

    this.currentWitness = witness;
    const resolvedSrc =
      this.availableFiles[witness.id] ?? witness.voiceRecording.assetPath ?? '';
    const hasRegisteredAudio = Boolean(
      this.availableFiles[witness.id] || witness.voiceRecording.assetPath
    );

    const initialSeg = resolveWitnessCaptionSegment(0, witness.captionSegments);
    this.snapshot = {
      witnessId: witness.id,
      shortName: witness.shortName,
      assetPath: resolvedSrc,
      mode: hasRegisteredAudio && typeof Audio !== 'undefined' ? 'audio' : 'preview',
      currentTimeSec: 0,
      durationSec: witness.voiceRecording.durationSec,
      activeSegment: initialSeg,
      isPlaying: true,
      isPaused: false,
      ended: false,
      playCount: nextCount,
      audioLoaded: false,
    };
    this.emit();

    if (!hasRegisteredAudio || typeof Audio === 'undefined') {
      this.snapshot = { ...this.snapshot, mode: 'preview' };
      this.emit();
      this.startTicker(gen);
      return;
    }

    const el = new Audio(resolvedSrc);
    el.preload = 'auto';
    this.audioEl = el;
    this.syncAudioElementPrefs();

    el.onloadedmetadata = () => {
      if (gen !== this.playGeneration) return;
      const actualDuration =
        Number.isFinite(el.duration) && el.duration > 0
          ? el.duration
          : witness.voiceRecording.durationSec;
      this.snapshot = {
        ...this.snapshot,
        audioLoaded: true,
        durationSec: actualDuration,
      };
      this.emit();
    };

    el.onended = () => {
      if (gen !== this.playGeneration) return;
      this.handlePlaybackCompleted(this.snapshot.durationSec);
    };

    el.onerror = () => {
      if (gen !== this.playGeneration) return;
      const errCode = el.error ? `MEDIA_ERR_${el.error.code}: ${el.error.message}` : 'onerror';
      // Asset failed or unsupported in current environment: switch cleanly to preview fallback
      this.cleanupAudioElement();
      this.snapshot = {
        ...this.snapshot,
        mode: 'preview',
        audioLoaded: false,
        lastError: errCode,
      };
      this.emit();
    };

    this.startTicker(gen);

    try {
      await el.play();
      if (gen === this.playGeneration) {
        this.snapshot = {
          ...this.snapshot,
          audioLoaded: el.readyState >= 1 || this.snapshot.audioLoaded,
        };
        this.emit();
      }
    } catch {
      // If unmuted autoplay was blocked by browser gesture policy, retry muted so real audio currentTime still drives captions
      try {
        el.muted = true;
        await el.play();
        if (gen === this.playGeneration) {
          this.snapshot = {
            ...this.snapshot,
            audioLoaded: el.readyState >= 1 || this.snapshot.audioLoaded,
          };
          this.emit();
        }
      } catch (err2) {
        if (gen === this.playGeneration) {
          const msg = err2 instanceof Error ? `${err2.name}: ${err2.message}` : String(err2);
          this.cleanupAudioElement();
          this.snapshot = {
            ...this.snapshot,
            mode: 'preview',
            audioLoaded: false,
            lastError: msg,
          };
          this.emit();
        }
      }
    }
  }

  public pause(): void {
    if (!this.currentWitness || this.snapshot.isPaused || !this.snapshot.isPlaying) return;
    if (this.snapshot.mode === 'audio' && this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.snapshot = {
      ...this.snapshot,
      isPlaying: false,
      isPaused: true,
    };
    this.emit();
  }

  public resume(): void {
    if (!this.currentWitness || !this.snapshot.isPaused || this.snapshot.ended) return;
    this.lastTickMs = typeof performance !== 'undefined' ? performance.now() : 0;
    if (this.snapshot.mode === 'audio' && this.audioEl) {
      this.syncAudioElementPrefs();
      this.audioEl.play().catch(() => {});
    }
    this.snapshot = {
      ...this.snapshot,
      isPlaying: true,
      isPaused: false,
    };
    this.emit();
  }

  public replay(): void {
    if (!this.currentWitness) return;
    if (this.snapshot.mode === 'audio' && this.audioEl) {
      const target = this.currentWitness;
      this.previewTimeSec = 0;
      this.audioEl.currentTime = 0;
      this.snapshot = {
        ...this.snapshot,
        currentTimeSec: 0,
        activeSegment: resolveWitnessCaptionSegment(0, target.captionSegments),
        isPlaying: true,
        isPaused: false,
        ended: false,
        playCount: this.snapshot.playCount + 1,
      };
      this.emit();
      this.syncAudioElementPrefs();
      this.startTicker(this.playGeneration);
      this.audioEl.play().catch(() => {});
      return;
    }

    void this.playWitness(this.currentWitness, { countAsReplay: true });
  }

  public stop(): void {
    this.playGeneration += 1;
    this.clearTicker();
    this.cleanupAudioElement();
    this.previewTimeSec = 0;
    this.currentWitness = null;
    this.snapshot = {
      witnessId: null,
      shortName: '',
      assetPath: '',
      mode: 'idle',
      currentTimeSec: 0,
      durationSec: 0,
      activeSegment: null,
      isPlaying: false,
      isPaused: false,
      ended: false,
      playCount: 0,
      audioLoaded: false,
    };
    this.emit();
  }

  public dispose(): void {
    this.stop();
    this.unsubscribeAudioPrefs?.();
    this.unsubscribeAudioPrefs = null;
  }
}

export const witnessAudioPlayer = new WitnessAudioPlayer();
