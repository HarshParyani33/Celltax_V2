import { soundFx } from './audio';

export interface VoiceNarrationManifest {
  availableVoiceNarration?: Partial<Record<string, string>>;
}

/**
 * Lightweight manifest-checked voice playback adapter for the hallway narration.
 * Reuses existing audio preferences (mute & volume). Uses real recorded assets
 * if registered in /audio/tracks.json, and avoids 404s or fake TTS when absent.
 */
class HallwayVoicePlayer {
  private manifestChecked = false;
  private availableFiles: Partial<Record<string, string>> = {};
  private activeAudio: HTMLAudioElement | null = null;
  private activeCueId: string | null = null;
  private endedCue = false;
  private unsubscribeAudioPrefs: (() => void) | null = null;

  constructor() {
    this.unsubscribeAudioPrefs = soundFx.subscribe(() => {
      this.syncAudioPrefs();
    });
  }

  public async loadManifest(): Promise<void> {
    if (this.manifestChecked || typeof fetch === 'undefined') return;
    this.manifestChecked = true;
    try {
      const res = await fetch('/audio/tracks.json');
      if (res.ok) {
        const data = (await res.json()) as VoiceNarrationManifest;
        if (data?.availableVoiceNarration) {
          this.availableFiles = data.availableVoiceNarration;
        }
      }
    } catch {
      // Optional voice manifest unavailable; timed subtitle fallback runs cleanly
    }
  }

  private syncAudioPrefs(): void {
    if (!this.activeAudio) return;
    const muted = soundFx.getMuted();
    this.activeAudio.muted = muted;
    this.activeAudio.volume = Math.max(0, Math.min(1, soundFx.getSfxVolume()));
  }

  public getActiveCueId(): string | null {
    return this.activeCueId;
  }

  public hasEnded(cueId: string): boolean {
    return (
      this.activeCueId === cueId &&
      (this.endedCue || Boolean(this.activeAudio?.ended))
    );
  }

  public getCurrentTimeSec(): number | null {
    if (!this.activeAudio) return null;
    if (this.endedCue || this.activeAudio.ended) {
      return Number.isFinite(this.activeAudio.duration)
        ? this.activeAudio.duration
        : this.activeAudio.currentTime || 0;
    }
    if (this.activeAudio.paused) return null;
    return this.activeAudio.currentTime || 0;
  }

  public syncCue(cueId: string | null, isPaused: boolean): void {
    if (isPaused) {
      if (this.activeAudio && !this.activeAudio.paused) {
        this.activeAudio.pause();
      }
      return;
    }

    if (
      this.activeAudio &&
      this.activeAudio.paused &&
      !this.activeAudio.ended &&
      !this.endedCue &&
      this.activeCueId === cueId
    ) {
      this.syncAudioPrefs();
      this.activeAudio.play().catch(() => {
        if (this.activeAudio) {
          this.activeAudio.muted = true;
          this.activeAudio.play().catch(() => {});
        }
      });
      return;
    }

    if (!cueId || cueId === this.activeCueId) return;
    this.stop();
    this.activeCueId = cueId;
    this.endedCue = false;

    const registeredSrc = this.availableFiles[cueId];
    if (!registeredSrc || typeof Audio === 'undefined') return;

    const el = new Audio(registeredSrc);
    el.preload = 'auto';
    el.onended = () => {
      this.endedCue = true;
    };
    this.activeAudio = el;
    this.syncAudioPrefs();
    el.play().catch(() => {
      // If unmuted autoplay is blocked before gesture, retry muted cleanly
      el.muted = true;
      el.play().catch(() => {});
    });
  }

  public stop(): void {
    this.activeCueId = null;
    this.endedCue = false;
    if (this.activeAudio) {
      this.activeAudio.onended = null;
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
  }

  public dispose(): void {
    this.stop();
    this.unsubscribeAudioPrefs?.();
    this.unsubscribeAudioPrefs = null;
  }
}

export const hallwayVoicePlayer = new HallwayVoicePlayer();
