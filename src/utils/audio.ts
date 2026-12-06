// Zero-dependency Procedural Web Audio System for Sound Effects + Centralized Preferences
// Respects browser autoplay policy: starts MUTED by default, initializes AudioContext
// only after an explicit user interaction (e.g. clicking the sound toggle button).

const AUDIO_PREFS_KEY = 'celltax_audio_prefs_v1';

export interface PersistedAudioPrefs {
  bgmVolume: number;
  sfxVolume: number;
}

function loadAudioPrefs(): PersistedAudioPrefs {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedAudioPrefs>;
        const bgmVolume =
          typeof parsed.bgmVolume === 'number'
            ? Math.max(0, Math.min(1, parsed.bgmVolume))
            : 0.45;
        const sfxVolume =
          typeof parsed.sfxVolume === 'number'
            ? Math.max(0, Math.min(1, parsed.sfxVolume))
            : 0.7;
        return { bgmVolume, sfxVolume };
      }
    }
  } catch {
    // Fallback cleanly in restricted storage contexts
  }
  return { bgmVolume: 0.45, sfxVolume: 0.7 };
}

function saveAudioPrefs(prefs: PersistedAudioPrefs): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
    }
  } catch {
    // Safe no-op when storage unavailable
  }
}

type AudioListener = () => void;

class SoundFX {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = true; // Muted by default for accessibility and policy compliance
  private sfxVolume: number;
  private bgmVolume: number;
  private listeners = new Set<AudioListener>();

  constructor() {
    const prefs = loadAudioPrefs();
    this.sfxVolume = prefs.sfxVolume;
    this.bgmVolume = prefs.bgmVolume;
  }

  public subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitChange() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // Ignore subscriber error
      }
    });
  }

  public ensureContext(): AudioContext | null {
    if (this.isMuted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getContext(): AudioContext | null {
    return this.ensureContext();
  }

  private sfxGain(base: number): number {
    return Math.max(0.0001, base * this.sfxVolume);
  }

  public toggleMute(): boolean {
    return this.setMuted(!this.isMuted);
  }

  public setMuted(muted: boolean): boolean {
    this.isMuted = muted;
    if (this.isMuted && this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    } else if (!this.isMuted) {
      this.ensureContext();
    }
    this.emitChange();
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setSfxVolume(vol: number): number {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    saveAudioPrefs({ bgmVolume: this.bgmVolume, sfxVolume: this.sfxVolume });
    this.emitChange();
    return this.sfxVolume;
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public setBgmVolume(vol: number): number {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    saveAudioPrefs({ bgmVolume: this.bgmVolume, sfxVolume: this.sfxVolume });
    this.emitChange();
    return this.bgmVolume;
  }

  // Mechanical Terminal Key Clack
  public playKeypress() {
    const ctx = this.getContext();
    if (!ctx || this.sfxVolume <= 0) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600 + Math.random() * 300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.04);

      gain.gain.setValueAtTime(this.sfxGain(0.03), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    } catch {
      // Audio fallback silent
    }
  }

  // Access Granted Chime (Low resonance brass chord)
  public playAccessGranted() {
    const ctx = this.getContext();
    if (!ctx || this.sfxVolume <= 0) return;
    try {
      [220, 277.18, 329.63, 440].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.06);

        gain.gain.setValueAtTime(this.sfxGain(0.05), ctx.currentTime + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2 + idx * 0.06);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + idx * 0.06);
        osc.stop(ctx.currentTime + 1.5);
      });
    } catch {}
  }

  // Access Denied Buzzer
  public playAccessDenied() {
    const ctx = this.getContext();
    if (!ctx || this.sfxVolume <= 0) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, ctx.currentTime);
      osc.frequency.setValueAtTime(95, ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(this.sfxGain(0.06), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {}
  }

  // Archival Inspection Chime
  public playInspect() {
    const ctx = this.getContext();
    if (!ctx || this.sfxVolume <= 0) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3);

      gain.gain.setValueAtTime(this.sfxGain(0.04), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {}
  }

  // Crisp page turn rustle for Scrapbook
  public playPageTurn() {
    const ctx = this.getContext();
    if (!ctx || this.sfxVolume <= 0) return;
    try {
      const bufferSize = Math.floor(ctx.sampleRate * 0.14);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, ctx.currentTime);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(this.sfxGain(0.06), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch {}
  }

  // Tactile string-snap / deduction chime for Evidence Board
  public playStringConnect() {
    const ctx = this.getContext();
    if (!ctx || this.sfxVolume <= 0) return;
    try {
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.05);
        gain.gain.setValueAtTime(this.sfxGain(0.05), ctx.currentTime + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35 + idx * 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.05);
        osc.stop(ctx.currentTime + 0.45);
      });
    } catch {}
  }

  // Soft, non-punishing nudge for an incorrect board link
  public playGentleError() {
    const ctx = this.getContext();
    if (!ctx || this.sfxVolume <= 0) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(185, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(this.sfxGain(0.04), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {}
  }

  // Warm celebratory arpeggio when YES is chosen or puzzle completes
  public playCelebration() {
    const ctx = this.getContext();
    if (!ctx || this.sfxVolume <= 0) return;
    try {
      [392.0, 493.88, 587.33, 783.99, 987.77].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);
        gain.gain.setValueAtTime(this.sfxGain(0.055), ctx.currentTime + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.1 + idx * 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.08);
        osc.stop(ctx.currentTime + 1.4);
      });
    } catch {}
  }

  // Camera shutter sound for the Date Scene photograph
  public playCameraShutter() {
    const ctx = this.getContext();
    if (!ctx || this.sfxVolume <= 0) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(950, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.06);
      gain.gain.setValueAtTime(this.sfxGain(0.05), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {}
  }

  // Gentle sunset chord progression chime
  public playSunsetChord() {
    const ctx = this.getContext();
    if (!ctx || this.sfxVolume <= 0) return;
    try {
      [261.63, 329.63, 392.0, 493.88].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(this.sfxGain(0.02), ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + 2.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 2.5);
      });
    } catch {}
  }
}

export const soundFx = new SoundFX();
