// Rich Procedural Web Audio API Engine for Snakes & Ladders: Jungle Quest
// Zero external audio URLs; works 100% offline / file:// with independent BGM & SFX controls.
(function (global) {
  'use strict';

  var BGM_KEY = 'jungle_quest_bgm_muted';
  var SFX_KEY = 'jungle_quest_sfx_muted';

  // ~104 BPM eighth-note step (~288.5ms)
  var STEP_SEC = 60 / 104 / 2;

  // Tropical pentatonic/major marimba melody phrases (MIDI notes, 0 = rest)
  var PHRASE_A = [
    72, 0, 76, 79, 0, 76, 74, 0,
    69, 0, 72, 74, 0, 72, 67, 0,
    72, 0, 76, 79, 81, 0, 79, 76,
    74, 0, 76, 74, 72, 0, 0, 0,
  ];
  var PHRASE_B = [
    76, 0, 79, 84, 0, 81, 79, 0,
    74, 0, 76, 79, 0, 74, 72, 0,
    69, 72, 76, 0, 79, 76, 74, 0,
    72, 0, 74, 76, 72, 0, 0, 0,
  ];

  // Warm Jungle Pad chords (4 bars = 32 steps, chord changes every 8 steps)
  var PAD_CHORDS = [
    [48, 55, 60, 64], // Cmaj
    [53, 57, 60, 64], // Fmaj7
    [57, 60, 64, 67], // Am7
    [55, 59, 62, 67], // G6
  ];

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function JungleAudio() {
    this.ctx = null;
    this.masterComp = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.echoIn = null;
    this.noiseBuffer = null;

    this.bgmMuted = this._loadFlag(BGM_KEY);
    this.sfxMuted = this._loadFlag(SFX_KEY);
    this.adPaused = false;
    this.bgmTimer = null;
    this.stepIndex = 0;
    this.nextStepTime = 0;
    this.unlocked = false;

    this._bindLifecycle();
  }

  JungleAudio.prototype._loadFlag = function (key) {
    try {
      return localStorage.getItem(key) === 'true';
    } catch (e) {
      return false;
    }
  };

  JungleAudio.prototype._saveFlag = function (key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (e) {}
  };

  JungleAudio.prototype._bindLifecycle = function () {
    var self = this;

    function onFirstGesture() {
      if (self.unlocked) return;
      self.unlocked = true;
      self._ensureContext();
      if (!self.bgmMuted && !self.adPaused && !document.hidden) {
        self.startBgm();
      }
    }

    ['pointerdown', 'click', 'keydown'].forEach(function (evt) {
      global.addEventListener(evt, onFirstGesture, { passive: true });
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          self._fadeBgmTo(0, 0.12);
        } else if (!self.bgmMuted && !self.adPaused) {
          self._ensureContext();
          self.startBgm();
          self._fadeBgmTo(0.32, 0.25);
        }
      });
    }
  };

  JungleAudio.prototype._ensureContext = function () {
    if (!this.ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterComp = this.ctx.createDynamicsCompressor();
      this.masterComp.threshold.value = -14;
      this.masterComp.ratio.value = 4;
      this.masterComp.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmMuted || this.adPaused ? 0 : 0.32;
      this.bgmGain.connect(this.masterComp);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxMuted ? 0 : 0.85;
      this.sfxGain.connect(this.masterComp);

      // Gentle stereo echo delay for tropical marimba
      var delay = this.ctx.createDelay(1.0);
      delay.delayTime.value = 0.22;
      var fb = this.ctx.createGain();
      fb.gain.value = 0.26;
      var delayWet = this.ctx.createGain();
      delayWet.gain.value = 0.28;
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(delayWet);
      delayWet.connect(this.bgmGain);
      this.echoIn = delay;

      // Shared white-noise buffer for shakers, hiss, and dice rattle
      var len = Math.floor(this.ctx.sampleRate * 0.6);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var data = this.noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(function () {});
    }
    return this.ctx;
  };

  JungleAudio.prototype._fadeBgmTo = function (target, sec) {
    if (!this.ctx || !this.bgmGain) return;
    var now = this.ctx.currentTime;
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
    this.bgmGain.gain.linearRampToValueAtTime(target, now + (sec || 0.15));
  };

  JungleAudio.prototype.isBgmMuted = function () {
    return this.bgmMuted;
  };

  JungleAudio.prototype.isSfxMuted = function () {
    return this.sfxMuted;
  };

  JungleAudio.prototype.isMuted = function () {
    return this.bgmMuted && this.sfxMuted;
  };

  JungleAudio.prototype.toggleBgm = function () {
    this.bgmMuted = !this.bgmMuted;
    this._saveFlag(BGM_KEY, this.bgmMuted);
    this._ensureContext();
    if (this.bgmMuted) {
      this._fadeBgmTo(0, 0.15);
    } else if (!this.adPaused) {
      this.startBgm();
      this._fadeBgmTo(0.32, 0.25);
    }
    return this.bgmMuted;
  };

  JungleAudio.prototype.toggleSfx = function () {
    this.sfxMuted = !this.sfxMuted;
    this._saveFlag(SFX_KEY, this.sfxMuted);
    var ctx = this._ensureContext();
    if (ctx && this.sfxGain) {
      this.sfxGain.gain.setValueAtTime(this.sfxMuted ? 0 : 0.85, ctx.currentTime);
    }
    if (!this.sfxMuted) this.playClick();
    return this.sfxMuted;
  };

  JungleAudio.prototype.toggleMute = function () {
    var nextMute = !this.isMuted();
    this.bgmMuted = nextMute;
    this.sfxMuted = nextMute;
    this._saveFlag(BGM_KEY, this.bgmMuted);
    this._saveFlag(SFX_KEY, this.sfxMuted);
    var ctx = this._ensureContext();
    if (ctx && this.sfxGain) {
      this.sfxGain.gain.setValueAtTime(this.sfxMuted ? 0 : 0.85, ctx.currentTime);
    }
    if (nextMute) {
      this._fadeBgmTo(0, 0.15);
    } else {
      this.startBgm();
      this._fadeBgmTo(0.32, 0.25);
      this.playClick();
    }
    return nextMute;
  };

  JungleAudio.prototype.pauseForAd = function () {
    this.adPaused = true;
    this._fadeBgmTo(0, 0.12);
  };

  JungleAudio.prototype.resumeAfterAd = function () {
    this.adPaused = false;
    if (!this.bgmMuted && !document.hidden) {
      this._ensureContext();
      this.startBgm();
      this._fadeBgmTo(0.32, 0.25);
    }
  };

  /* ---------------- Lush Procedural Royal Jungle BGM ---------------- */

  JungleAudio.prototype.startBgm = function () {
    var ctx = this._ensureContext();
    if (!ctx || this.bgmTimer) return;
    var self = this;
    this.nextStepTime = ctx.currentTime + 0.06;

    this.bgmTimer = setInterval(function () {
      if (!self.ctx || self.bgmMuted || self.adPaused || document.hidden) {
        self.nextStepTime = self.ctx ? self.ctx.currentTime + 0.06 : 0;
        return;
      }
      while (self.nextStepTime < self.ctx.currentTime + 0.22) {
        self._scheduleBgmStep(self.stepIndex, self.nextStepTime);
        self.nextStepTime += STEP_SEC;
        self.stepIndex = (self.stepIndex + 1) % 64;
      }
    }, 65);
  };

  JungleAudio.prototype._scheduleBgmStep = function (step, time) {
    var phraseIdx = step % 32;
    var phrase = step < 32 ? PHRASE_A : PHRASE_B;

    // 1. Tropical Marimba / Kalimba Lead
    var midi = phrase[phraseIdx];
    if (midi > 0) {
      this._playMarimbaNote(midiToFreq(midi), time, (step % 7 - 3) * 0.08);
    }

    // 2. Tribal Hand-Drum & Shaker Groove
    var beatPos = step % 8;
    if (beatPos === 0 || beatPos === 3) {
      this._playDjembe(time, 138, 60, 0.22); // Low djembe thump
    } else if (beatPos === 4 || beatPos === 6) {
      this._playDjembe(time, 225, 145, 0.13); // Higher bongo slap
    }
    if (step % 2 === 1) {
      this._playShaker(time, beatPos === 7 ? 0.06 : 0.035);
    }

    // 3. Warm Ambient Jungle Pad (changes every 8 steps)
    if (phraseIdx % 8 === 0) {
      var chord = PAD_CHORDS[Math.floor(phraseIdx / 8) % PAD_CHORDS.length];
      this._playJunglePad(chord, time, STEP_SEC * 7.8);
    }
  };

  JungleAudio.prototype._playMarimbaNote = function (freq, time, pan) {
    var ctx = this.ctx;
    var osc1 = ctx.createOscillator();
    var osc2 = ctx.createOscillator();
    var g = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);

    var g2 = ctx.createGain();
    g2.gain.value = 0.2;

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.22, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);

    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);

    if (typeof ctx.createStereoPanner === 'function') {
      var panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, time);
      g.connect(panner);
      panner.connect(this.bgmGain);
      if (this.echoIn) panner.connect(this.echoIn);
    } else {
      g.connect(this.bgmGain);
      if (this.echoIn) g.connect(this.echoIn);
    }

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.36);
    osc2.stop(time + 0.36);
  };

  JungleAudio.prototype._playDjembe = function (time, fStart, fEnd, vol) {
    var ctx = this.ctx;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, time);
    osc.frequency.exponentialRampToValueAtTime(fEnd, time + 0.11);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + 0.18);
  };

  JungleAudio.prototype._playShaker = function (time, vol) {
    if (!this.noiseBuffer) return;
    var ctx = this.ctx;
    var src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5800, time);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.bgmGain);
    src.start(time);
    src.stop(time + 0.06);
  };

  JungleAudio.prototype._playJunglePad = function (chord, time, dur) {
    var ctx = this.ctx;
    var self = this;
    chord.forEach(function (m) {
      var osc = ctx.createOscillator();
      var lp = ctx.createBiquadFilter();
      var g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(m), time);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(680, time);

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(0.042, time + 0.45);
      g.gain.linearRampToValueAtTime(0.035, time + dur - 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(lp);
      lp.connect(g);
      g.connect(self.bgmGain);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    });
  };

  /* ---------------- Richer Layered 3D Sound Effects ---------------- */

  JungleAudio.prototype._sfxTone = function (freq, duration, type, gainVal, delay, endFreq) {
    if (this.sfxMuted) return;
    var ctx = this._ensureContext();
    if (!ctx) return;

    var now = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined && endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal || 0.18, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  };

  JungleAudio.prototype.playClick = function () {
    this._sfxTone(580, 0.055, 'triangle', 0.14, 0, 740);
  };

  JungleAudio.prototype.playPoke = function () {
    if (this.sfxMuted) return;
    // Playful cartoon boing + bright sparkle chime
    this._sfxTone(320, 0.14, 'sine', 0.22, 0, 740);
    this._sfxTone(540, 0.12, 'triangle', 0.14, 0.055, 880);
    this._sfxTone(1046.5, 0.22, 'sine', 0.12, 0.11, 1318.5);
  };

  JungleAudio.prototype.playDiceRoll = function () {
    if (this.sfxMuted) return;
    var self = this;
    // Multi-tap wooden rattle
    var taps = [0, 0.055, 0.115, 0.18, 0.255, 0.34, 0.42];
    taps.forEach(function (t, idx) {
      var base = 260 + (idx % 3) * 85 + Math.random() * 35;
      self._sfxTone(base, 0.05, 'triangle', 0.16, t, base * 0.68);
    });
    // Crisp tabletop landing thud
    this._sfxTone(125, 0.13, 'sine', 0.28, 0.5, 48);
    this._sfxTone(240, 0.06, 'triangle', 0.12, 0.5, 95);
  };

  JungleAudio.prototype.playStepHop = function (stepIndex) {
    // Tuned wooden marimba pluck ascending with consecutive steps 1..6
    var scale = [440, 493.88, 523.25, 587.33, 659.25, 783.99];
    var freq = scale[(stepIndex || 0) % scale.length];
    this._sfxTone(freq, 0.11, 'sine', 0.22, 0, freq * 1.08);
    this._sfxTone(freq * 2, 0.05, 'triangle', 0.08, 0, freq * 1.5);
  };

  JungleAudio.prototype.playLadderClimb = function () {
    var self = this;
    // Sparkling ascending harp/chime arpeggio + joyful major chord at top
    var notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    notes.forEach(function (freq, i) {
      self._sfxTone(freq, 0.18, 'triangle', 0.16, i * 0.075, freq * 1.02);
      self._sfxTone(freq * 2, 0.1, 'sine', 0.06, i * 0.075);
    });
    // Joyful C major chord at top
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f) {
      self._sfxTone(f, 0.42, 'triangle', 0.12, 0.48);
    });
  };

  JungleAudio.prototype.playSnakeHiss = function () {
    if (this.sfxMuted) return;
    var ctx = this._ensureContext();
    if (!ctx) return;

    // Dramatic low brassy sting
    this._sfxTone(115, 0.28, 'sawtooth', 0.16, 0, 72);
    this._sfxTone(172, 0.24, 'triangle', 0.14, 0, 95);

    // Filtered-noise cobra hiss
    if (!this.noiseBuffer) return;
    var src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3600, ctx.currentTime);
    bp.Q.setValueAtTime(2.4, ctx.currentTime);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.42);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start();
    src.stop(ctx.currentTime + 0.44);
  };

  JungleAudio.prototype.playSnakeSlide = function () {
    if (this.sfxMuted) return;
    this._sfxTone(640, 0.65, 'sawtooth', 0.11, 0, 120);
    this._sfxTone(500, 0.62, 'sine', 0.18, 0.03, 95);
  };

  JungleAudio.prototype.playShield = function () {
    // Magical shimmering shield / power-up chime
    [587.33, 739.99, 880, 1174.66].forEach(function (f, i) {
      this._sfxTone(f, 0.24, 'triangle', 0.16, i * 0.055);
      this._sfxTone(f * 1.5, 0.16, 'sine', 0.08, i * 0.055 + 0.02);
    }, this);
  };

  JungleAudio.prototype.playVictory = function () {
    var self = this;
    var fanfare = [
      { f: 523.25, d: 0.15, t: 0 },
      { f: 659.25, d: 0.15, t: 0.12 },
      { f: 783.99, d: 0.15, t: 0.24 },
      { f: 1046.5, d: 0.45, t: 0.38 },
      { f: 783.99, d: 0.16, t: 0.56 },
      { f: 1046.5, d: 0.62, t: 0.72 },
    ];
    fanfare.forEach(function (n) {
      self._sfxTone(n.f, n.d, 'triangle', 0.2, n.t);
      self._sfxTone(n.f * 0.5, n.d, 'sawtooth', 0.08, n.t);
    });
    // Royal brass victory chord
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f) {
      self._sfxTone(f, 0.7, 'triangle', 0.12, 0.74);
    });
  };

  global.JungleQuest = global.JungleQuest || {};
  global.JungleQuest.audio = new JungleAudio();
})(window);
