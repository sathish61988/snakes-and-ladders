// Web Audio API Sound Synthesizer for Snakes & Ladders: Jungle Quest
// Zero external audio files required; respects mute state in localStorage.
(function (global) {
  'use strict';

  var STORAGE_KEY = 'jungle_quest_muted';

  function JungleAudio() {
    this.ctx = null;
    this.muted = this._loadMuted();
  }

  JungleAudio.prototype._loadMuted = function () {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch (e) {
      return false;
    }
  };

  JungleAudio.prototype._ensureContext = function () {
    if (this.muted) return null;
    if (!this.ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(function () {});
    }
    return this.ctx;
  };

  JungleAudio.prototype.isMuted = function () {
    return this.muted;
  };

  JungleAudio.prototype.toggleMute = function () {
    this.muted = !this.muted;
    try {
      localStorage.setItem(STORAGE_KEY, String(this.muted));
    } catch (e) {
      // Ignore storage errors in restricted contexts
    }
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  };

  JungleAudio.prototype._tone = function (freq, duration, type, gainVal, delay, endFreq) {
    var ctx = this._ensureContext();
    if (!ctx) return;

    type = type || 'sine';
    gainVal = gainVal !== undefined ? gainVal : 0.16;
    delay = delay || 0;
    endFreq = endFreq !== undefined ? endFreq : null;

    var now = ctx.currentTime + delay;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();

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
  };

  JungleAudio.prototype.playClick = function () {
    this._tone(540, 0.06, 'triangle', 0.1, 0, 680);
  };

  JungleAudio.prototype.playDiceRoll = function () {
    var self = this;
    var taps = [0, 0.06, 0.12, 0.19, 0.27, 0.36];
    taps.forEach(function (t, idx) {
      var base = 220 + (idx % 3) * 75 + Math.random() * 40;
      self._tone(base, 0.055, 'triangle', 0.13, t, base * 0.72);
    });
  };

  JungleAudio.prototype.playStepHop = function (stepIndex) {
    var scale = [392, 440, 493.88, 523.25, 587.33, 659.25];
    var freq = scale[(stepIndex || 0) % scale.length];
    this._tone(freq, 0.09, 'sine', 0.14, 0, freq * 1.18);
  };

  JungleAudio.prototype.playLadderClimb = function () {
    var self = this;
    var notes = [392, 493.88, 587.33, 659.25, 783.99, 987.77];
    notes.forEach(function (freq, i) {
      self._tone(freq, 0.13, 'triangle', 0.14, i * 0.075, freq * 1.04);
    });
  };

  JungleAudio.prototype.playSnakeSlide = function () {
    var ctx = this._ensureContext();
    if (!ctx) return;
    this._tone(620, 0.58, 'sawtooth', 0.09, 0, 140);
    this._tone(480, 0.55, 'sine', 0.12, 0.04, 110);
  };

  JungleAudio.prototype.playSnakeHiss = function () {
    var ctx = this._ensureContext();
    if (!ctx) return;
    var bufferSize = Math.floor(ctx.sampleRate * 0.36);
    var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    var noise = ctx.createBufferSource();
    noise.buffer = buffer;

    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, ctx.currentTime);
    filter.Q.setValueAtTime(2.2, ctx.currentTime);

    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  };

  JungleAudio.prototype.playShield = function () {
    this._tone(523.25, 0.12, 'triangle', 0.16, 0);
    this._tone(659.25, 0.14, 'triangle', 0.16, 0.08);
    this._tone(1046.5, 0.25, 'sine', 0.18, 0.16);
  };

  JungleAudio.prototype.playVictory = function () {
    var self = this;
    var fanfare = [
      { f: 523.25, d: 0.14, t: 0 },
      { f: 659.25, d: 0.14, t: 0.12 },
      { f: 783.99, d: 0.14, t: 0.24 },
      { f: 1046.5, d: 0.42, t: 0.38 },
      { f: 783.99, d: 0.15, t: 0.56 },
      { f: 1046.5, d: 0.55, t: 0.72 },
    ];
    fanfare.forEach(function (n) {
      self._tone(n.f, n.d, 'triangle', 0.17, n.t);
    });
  };

  global.JungleQuest = global.JungleQuest || {};
  global.JungleQuest.audio = new JungleAudio();
})(window);
