const MUTED_STORAGE_KEY = 'little-mayor-muted-v1';
const BGM_STORAGE_KEY = 'little-mayor-bgm-v1';

// Gentle C major pentatonic frequencies (C5, D5, E5, G5, A5, C6) for a cheerful Taiwan-town feel
const BGM_MELODY: Array<{ freq: number; dur: number } | null> = [
  { freq: 523.25, dur: 0.32 }, // C5
  { freq: 659.25, dur: 0.32 }, // E5
  { freq: 783.99, dur: 0.36 }, // G5
  { freq: 659.25, dur: 0.32 }, // E5
  { freq: 587.33, dur: 0.32 }, // D5
  { freq: 659.25, dur: 0.32 }, // E5
  { freq: 523.25, dur: 0.48 }, // C5
  null,
  { freq: 783.99, dur: 0.32 }, // G5
  { freq: 880.0, dur: 0.32 },  // A5
  { freq: 1046.5, dur: 0.38 }, // C6
  { freq: 880.0, dur: 0.32 },  // A5
  { freq: 783.99, dur: 0.32 }, // G5
  { freq: 659.25, dur: 0.32 }, // E5
  { freq: 587.33, dur: 0.48 }, // D5
  null,
];

class SoundEffects {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private _bgmEnabled = true;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private bgmStep = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this._muted = window.localStorage.getItem(MUTED_STORAGE_KEY) === 'true';
        const bgmRaw = window.localStorage.getItem(BGM_STORAGE_KEY);
        this._bgmEnabled = bgmRaw === null ? true : bgmRaw !== 'false';
      } catch {
        // Ignore storage errors (e.g. private browsing / SSR)
      }
    }
  }

  get muted(): boolean {
    return this._muted;
  }

  set muted(value: boolean) {
    const next = Boolean(value);
    this._muted = next;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MUTED_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
    }
    if (next) {
      this.stopBgm();
    } else if (this._bgmEnabled && this.ctx) {
      this.startBgm();
    }
  }

  get bgmEnabled(): boolean {
    return this._bgmEnabled;
  }

  set bgmEnabled(value: boolean) {
    const next = Boolean(value);
    this._bgmEnabled = next;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(BGM_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
    }
    if (!next) {
      this.stopBgm();
    } else if (!this._muted && this.ctx) {
      this.startBgm();
    }
  }

  toggleMute(): boolean {
    this.muted = !this._muted;
    return this._muted;
  }

  toggleBgm(): boolean {
    this.bgmEnabled = !this._bgmEnabled;
    if (this._bgmEnabled && !this._muted) {
      this.unlock();
    }
    return this._bgmEnabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getCtx(): AudioContext | null {
    if (this._muted) return null;
    return this.ensureContext();
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this._muted && this._bgmEnabled) {
      this.startBgm();
    }
  }

  private startBgm(): void {
    if (typeof window === 'undefined') return;
    if (this.bgmTimer !== null || this._muted || !this._bgmEnabled) return;
    const ctx = this.getCtx();
    if (!ctx) return;

    this.bgmTimer = window.setInterval(() => {
      if (this._muted || !this._bgmEnabled) {
        this.stopBgm();
        return;
      }
      const note = BGM_MELODY[this.bgmStep % BGM_MELODY.length];
      this.bgmStep = (this.bgmStep + 1) % BGM_MELODY.length;
      if (note) {
        this.playRawTone(note.freq, note.dur, 'sine', 0.022, 0);
      }
    }, 460);
  }

  private stopBgm(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playRawTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // Ignore Web Audio errors
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0
  ): void {
    if (this._muted) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    if (this._bgmEnabled && this.bgmTimer === null) {
      this.startBgm();
    }
    this.playRawTone(freq, duration, type, volume, delay);
  }

  pop(): void {
    this.playTone(520, 0.08, 'sine', 0.12);
    this.playTone(720, 0.08, 'sine', 0.1, 0.04);
  }

  tick(): void {
    this.playTone(880, 0.045, 'triangle', 0.065, 0);
  }

  drumRoll(): void {
    this.playTone(220, 0.055, 'triangle', 0.09, 0);
    this.playTone(290, 0.045, 'sine', 0.06, 0.025);
  }

  modalOpen(): void {
    this.playTone(523.25, 0.1, 'sine', 0.08, 0);
    this.playTone(659.25, 0.14, 'sine', 0.08, 0.055);
  }

  cheer(): void {
    this.playTone(523.25, 0.18, 'triangle', 0.1, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.09, 0.03);
    this.playTone(783.99, 0.22, 'sine', 0.09, 0.06);
  }

  success(): void {
    this.playTone(523.25, 0.12, 'triangle', 0.14, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.14, 0.09);
    this.playTone(783.99, 0.18, 'triangle', 0.15, 0.18);
  }

  error(): void {
    this.playTone(240, 0.15, 'sawtooth', 0.09, 0);
    this.playTone(180, 0.22, 'sawtooth', 0.09, 0.1);
  }

  stamp(): void {
    this.playTone(180, 0.09, 'square', 0.12, 0);
    this.playTone(320, 0.06, 'sine', 0.1, 0.03);
  }

  fanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.15, idx * 0.11);
    });
  }
}

export const sfx = new SoundEffects();
