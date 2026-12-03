// Web Audio API Sound Synthesizer for Snakes & Ladders: Jungle Quest
// Zero external audio files required; respects mute state in localStorage.

const STORAGE_KEY = 'jungle_quest_muted';

class JungleAudio {
  constructor() {
    this.ctx = null;
    this.muted = this._loadMuted();
  }

  _loadMuted() {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  _ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(STORAGE_KEY, String(this.muted));
    } catch {
      // Ignore storage errors in restricted contexts
    }
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  _tone(freq, duration, type = 'sine', gainVal = 0.16, delay = 0, endFreq = null) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone(540, 0.06, 'triangle', 0.1, 0, 680);
  }

  playDiceRoll() {
    // Wooden rattle clatter
    const taps = [0, 0.06, 0.12, 0.19, 0.27, 0.36];
    taps.forEach((t, idx) => {
      const base = 220 + (idx % 3) * 75 + Math.random() * 40;
      this._tone(base, 0.055, 'triangle', 0.13, t, base * 0.72);
    });
  }

  playStepHop(stepIndex = 0) {
    const scale = [392, 440, 493.88, 523.25, 587.33, 659.25];
    const freq = scale[stepIndex % scale.length];
    this._tone(freq, 0.09, 'sine', 0.14, 0, freq * 1.18);
  }

  playLadderClimb() {
    const notes = [392, 493.88, 587.33, 659.25, 783.99, 987.77];
    notes.forEach((freq, i) => {
      this._tone(freq, 0.13, 'triangle', 0.14, i * 0.075, freq * 1.04);
    });
  }

  playSnakeSlide() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    this._tone(620, 0.58, 'sawtooth', 0.09, 0, 140);
    this._tone(480, 0.55, 'sine', 0.12, 0.04, 110);
  }

  playShield() {
    this._tone(523.25, 0.12, 'triangle', 0.16, 0);
    this._tone(659.25, 0.14, 'triangle', 0.16, 0.08);
    this._tone(1046.5, 0.25, 'sine', 0.18, 0.16);
  }

  playVictory() {
    const fanfare = [
      { f: 523.25, d: 0.14, t: 0 },
      { f: 659.25, d: 0.14, t: 0.12 },
      { f: 783.99, d: 0.14, t: 0.24 },
      { f: 1046.5, d: 0.42, t: 0.38 },
      { f: 783.99, d: 0.15, t: 0.56 },
      { f: 1046.5, d: 0.55, t: 0.72 },
    ];
    fanfare.forEach((n) => this._tone(n.f, n.d, 'triangle', 0.17, n.t));
  }
}

export const audio = new JungleAudio();
