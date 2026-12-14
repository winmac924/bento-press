// Studio-grade Hybrid Audio Engine:
// 18 Real Recorded CC0 Foley & Instrument Samples (/sfx/*.mp3, loudness-normalized)
// + Dynamic Japanese Stage BGM (Web Audio API) + Clean Master Limiter

const SFX_KEYS = [
  'wood_knock',
  'lacquer_knock',
  'soft_thud',
  'crispy_crunch',
  'bouncy_plop',
  'rotate_click',
  'lid_creak_1',
  'lid_creak_2',
  'lid_snap',
  'win_fanfare',
  'burst_boom',
  'fail_slide',
  'cat_meow',
  'oil_pour',
  'mom_pop',
  'taiko_slam',
  'balance_chime',
  'boing_jump'
];

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.sfxBus = null;
    this.bgmBus = null;
    this.reverbNode = null;
    this.noiseBuffer = null;

    this.samples = {};
    this.samplesLoading = false;

    // Dynamic stage BGM sequencer state
    this.bgmTimer = null;
    this.bgmStageId = 0;
    this.bgmStep = 0;
    this.bgmRunning = false;
    this.bgmHighTension = false;
    this.bgmDucked = false;

    // Throttles for clean, non-muddy audio playback
    this.lastKnockAt = 0;
    this.lastCreakAt = 0;
    this.rotateStep = 0;
    this.creakToggle = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this._initBuses();
      this._preloadSamples();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _initBuses() {
    const ctx = this.ctx;

    // Clean transparent master limiter (zero clipping!)
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-10, ctx.currentTime);
    comp.knee.setValueAtTime(16, ctx.currentTime);
    comp.ratio.setValueAtTime(6.0, ctx.currentTime);
    comp.attack.setValueAtTime(0.003, ctx.currentTime);
    comp.release.setValueAtTime(0.14, ctx.currentTime);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.88, ctx.currentTime);
    this.masterGain.connect(comp);
    comp.connect(ctx.destination);

    // Real SFX Bus (clear, front-and-center)
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.setValueAtTime(1.0, ctx.currentTime);
    this.sfxBus.connect(this.masterGain);

    // BGM Bus (warm supportive groove underneath real SFX)
    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.setValueAtTime(0.16, ctx.currentTime);
    this.bgmBus.connect(this.masterGain);

    // Subtle wooden-room reverb for BGM & drums
    const irLen = Math.floor(ctx.sampleRate * 0.3);
    const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < irLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.8) * 0.3;
      }
    }
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = ir;
    const revWet = ctx.createGain();
    revWet.gain.setValueAtTime(0.14, ctx.currentTime);
    this.reverbNode.connect(revWet);
    revWet.connect(this.masterGain);

    // Short noise buffer for BGM wooden rim-click
    const nLen = Math.floor(ctx.sampleRate * 0.4);
    this.noiseBuffer = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const wn = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < nLen; i++) wn[i] = Math.random() * 2 - 1;
  }

  _preloadSamples() {
    if (this.samplesLoading || !this.ctx) return;
    this.samplesLoading = true;
    const ctx = this.ctx;
    for (const key of SFX_KEYS) {
      fetch(`./sfx/${key}.mp3`)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => (buf ? ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this.samples[key] = decoded;
        })
        .catch(() => {});
    }
  }

  _playSample(key, { vol = 0.75, rate = 1.0, delay = 0, maxDur = 0, wet = false } = {}) {
    const ctx = this.ctx;
    const buf = this.samples[key];
    if (!ctx || !buf) return false;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(rate, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    if (maxDur > 0 && maxDur < buf.duration / rate) {
      gain.gain.setValueAtTime(vol, now + Math.max(0.01, maxDur - 0.06));
      gain.gain.exponentialRampToValueAtTime(0.001, now + maxDur);
    }

    src.connect(gain);
    gain.connect(this.sfxBus);
    if (wet && this.reverbNode) gain.connect(this.reverbNode);

    src.start(now);
    if (maxDur > 0) {
      src.stop(now + maxDur + 0.02);
    }
    return true;
  }

  _send(node, wet = false, bus = null) {
    const target = bus || this.sfxBus;
    node.connect(target);
    if (wet && this.reverbNode) node.connect(this.reverbNode);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this._pauseBgmTimer();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
      }
    } else {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0.88, ctx.currentTime, 0.04);
      }
      if (this.bgmRunning) {
        this._scheduleBgmLoop();
      }
    }
    return this.muted;
  }

  // =========================================================================
  // DYNAMIC STAGE BGM (Japanese Yo-Scale Shamisen / Koto / Bass / Taiko)
  // =========================================================================

  startBgm(stageId = 0) {
    this.bgmStageId = stageId;
    this.bgmRunning = true;
    this.bgmHighTension = false;
    this.bgmDucked = false;
    this.bgmStep = 0;
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._updateBgmVolume();
    this._scheduleBgmLoop();
  }

  stopBgm() {
    this.bgmRunning = false;
    this._pauseBgmTimer();
  }

  setBgmTension(high) {
    if (this.bgmHighTension === high) return;
    this.bgmHighTension = high;
    if (this.bgmRunning && !this.muted) {
      this._scheduleBgmLoop();
    }
  }

  setBgmDuck(ducked) {
    this.bgmDucked = ducked;
    this._updateBgmVolume();
  }

  _updateBgmVolume() {
    if (!this.ctx || !this.bgmBus) return;
    const target = this.bgmDucked ? 0.04 : 0.16;
    this.bgmBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  _pauseBgmTimer() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  _scheduleBgmLoop() {
    this._pauseBgmTimer();
    const baseBpms = [110, 122, 130, 140];
    const bpm = (baseBpms[this.bgmStageId] || 120) * (this.bgmHighTension ? 1.09 : 1.0);
    const stepMs = Math.round((60 / bpm / 2) * 1000);

    this.bgmTimer = setInterval(() => {
      if (!this.bgmRunning || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      this._playBgmStep(this.bgmStep++);
    }, stepMs);
  }

  _playBgmStep(step) {
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.015;
    const idx = step % 16;
    const bar = Math.floor(step / 16) % 4;

    const patterns = [
      {
        lead: [587.3, 0, 659.3, 784.0, 0, 659.3, 587.3, 440.0, 587.3, 0, 784.0, 880.0, 784.0, 659.3, 587.3, 0],
        bass: [146.8, 0, 0, 0, 220.0, 0, 0, 0, 196.0, 0, 0, 0, 220.0, 0, 146.8, 0],
        style: 'koto'
      },
      {
        lead: [523.3, 587.3, 0, 698.5, 784.0, 0, 698.5, 587.3, 523.3, 0, 784.0, 880.0, 784.0, 698.5, 587.3, 0],
        bass: [130.8, 0, 196.0, 0, 174.6, 0, 196.0, 0, 130.8, 0, 174.6, 0, 196.0, 0, 146.8, 0],
        style: 'shamisen'
      },
      {
        lead: [659.3, 0, 784.0, 880.0, 659.3, 0, 587.3, 493.9, 659.3, 784.0, 0, 987.8, 880.0, 784.0, 659.3, 0],
        bass: [164.8, 0, 0, 164.8, 196.0, 0, 146.8, 0, 164.8, 0, 246.9, 0, 196.0, 0, 146.8, 0],
        style: 'shamisen'
      },
      {
        lead: [587.3, 622.3, 587.3, 0, 784.0, 880.0, 784.0, 622.3, 587.3, 0, 1046.5, 880.0, 784.0, 622.3, 587.3, 440.0],
        bass: [146.8, 0, 146.8, 0, 155.6, 0, 146.8, 0, 196.0, 0, 174.6, 0, 155.6, 0, 146.8, 110.0],
        style: 'tsugaru'
      }
    ];

    const pat = patterns[this.bgmStageId] || patterns[0];
    const leadFreq = pat.lead[idx];
    const bassFreq = pat.bass[idx];
    const transpose = bar === 3 && idx >= 12 ? 1.12246 : 1.0;

    if (leadFreq > 0) this._playPluck(leadFreq * transpose, now, pat.style);
    if (bassFreq > 0) this._playBass(bassFreq, now);
    if (idx === 0 || idx === 8 || (this.bgmStageId === 3 && idx === 14)) {
      this._playSoftTaiko(now, idx === 0 ? 0.22 : 0.14);
    }
    if (idx === 4 || idx === 12) {
      this._playWoodClack(now, 0.075);
    }
    if (this.bgmHighTension && idx % 2 === 1) {
      this._playWoodClack(now, 0.038, 1550);
    }
  }

  _playPluck(freq, t, style = 'shamisen') {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (style === 'koto') {
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, t);
      filter.frequency.exponentialRampToValueAtTime(680, t + 0.25);
    } else {
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 1.004, t);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(style === 'tsugaru' ? 1850 : 1400, t);
      filter.Q.setValueAtTime(1.6, t);
    }
    osc.frequency.setValueAtTime(freq, t);

    const dur = style === 'koto' ? 0.26 : 0.17;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(style === 'tsugaru' ? 0.12 : 0.1, t + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    this._send(gain, true, this.bgmBus);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);
  }

  _playBass(freq, t) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.17, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(gain);
    this._send(gain, false, this.bgmBus);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  _playSoftTaiko(t, vol = 0.2) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.15);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(gain);
    this._send(gain, true, this.bgmBus);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  _playWoodClack(t, vol = 0.08, freq = 1220) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(7, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
    src.connect(filter);
    filter.connect(gain);
    this._send(gain, true, this.bgmBus);
    src.start(t);
    src.stop(t + 0.048);
  }

  // =========================================================================
  // REAL STUDIO-RECORDED CC0 SFX PLAYBACK (with clean fallbacks)
  // =========================================================================

  playDrop(weight = 1, foodId = '', isMega = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const jitter = 0.94 + Math.random() * 0.12;
    if (isMega) {
      this._playSample('taiko_slam', { vol: 0.72, rate: 0.85, maxDur: 0.45, wet: true });
      this._playSample('soft_thud', { vol: 0.7, rate: 0.78 });
      return;
    }

    if (foodId === 'tomato' || foodId === 'tako') {
      if (this._playSample('bouncy_plop', { vol: 0.65, rate: 1.05 * jitter })) return;
    } else if (foodId === 'karaage' || foodId === 'ebifry') {
      if (this._playSample('crispy_crunch', { vol: 0.55, rate: 1.12 * jitter, maxDur: 0.22 })) return;
    } else {
      const rate = Math.max(0.75, 1.15 - weight * 0.14) * jitter;
      if (this._playSample('soft_thud', { vol: 0.58, rate })) return;
    }
  }

  playKnock(intensity = 0.5, foodId = '', hitBox = true, boxMaterial = 'wood') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastKnockAt < 0.055) return;
    this.lastKnockAt = now;

    const vol = Math.min(0.85, Math.max(0.32, intensity * 0.95));
    const jitter = 0.92 + Math.random() * 0.16;

    // 1. Real recorded bento box resonance (wooden wappa vs glossy lacquer)
    if (hitBox) {
      const boxKey = boxMaterial === 'lacquer' ? 'lacquer_knock' : 'wood_knock';
      this._playSample(boxKey, { vol: vol * 0.75, rate: jitter });
    }

    // 2. Real recorded food impact foley
    if (foodId === 'karaage' || foodId === 'ebifry') {
      this._playSample('crispy_crunch', { vol: vol * 0.82, rate: 1.08 * jitter, maxDur: 0.24 });
    } else if (foodId === 'tomato' || foodId === 'tako') {
      this._playSample('bouncy_plop', { vol: vol * 0.78, rate: 1.02 * jitter });
    } else {
      const rate = (foodId === 'hamburg' || foodId === 'onigiri' ? 0.85 : 1.06) * jitter;
      this._playSample('soft_thud', { vol: vol * 0.78, rate });
    }
  }

  playRotate() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const stepRate = 0.92 + (this.rotateStep % 6) * 0.055;
    this.rotateStep += 1;
    this._playSample('rotate_click', { vol: 0.72, rate: stepRate });
  }

  playEventAlert() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._playSample('wood_knock', { vol: 0.75, rate: 1.55 });
    this._playSample('wood_knock', { vol: 0.8, rate: 1.85, delay: 0.11 });
  }

  playMomPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._playSample('mom_pop', { vol: 0.85, rate: 1.05, maxDur: 0.35, wet: true });
  }

  playCatSwipe() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._playSample('cat_meow', { vol: 0.85, rate: 1.05, maxDur: 0.65, wet: true });
  }

  playZeroG() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Iconic retro UFO warbling tractor beam (clean sine LFO — zero harsh noise)
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(700, now + 0.55);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.95);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(10.5, now);
    lfoGain.gain.setValueAtTime(45, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc.connect(gain);
    this._send(gain, true);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 1.02);
    lfo.stop(now + 1.02);
  }

  playOilPour() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Real bubbly liquid glugs staggered cleanly!
    [0, 0.22, 0.46, 0.7].forEach((d, idx) => {
      this._playSample('oil_pour', { vol: 0.72, rate: 0.95 + idx * 0.09, delay: d });
    });
  }

  playBoing() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._playSample('boing_jump', { vol: 0.68, rate: 1.15, maxDur: 0.42, wet: true });
  }

  playCreakTick(progress = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Real wooden creak samples sound best spaced ~280ms apart!
    if (now - this.lastCreakAt < 0.28) return;
    this.lastCreakAt = now;

    const key = this.creakToggle++ % 2 === 0 ? 'lid_creak_1' : 'lid_creak_2';
    this._playSample(key, {
      vol: 0.52 + progress * 0.28,
      rate: 0.92 + progress * 0.42,
      maxDur: 0.34,
      wet: true
    });
  }

  playSnapWin() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // 1. Real wooden lid closing SNAP ("パチンッ!!")
    this._playSample('lid_snap', { vol: 0.9, rate: 1.12, wet: true });
    // 2. Celebratory plucked-string victory jingle
    this._playSample('win_fanfare', { vol: 0.82, rate: 1.0, delay: 0.08, wet: true });
  }

  playBurstFail() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // 1. Real studio explosion boom
    this._playSample('burst_boom', { vol: 0.88, rate: 1.0, maxDur: 0.85, wet: true });
    // 2. Real comedy slide-whistle fall!
    this._playSample('fail_slide', { vol: 0.72, rate: 1.0, delay: 0.22, maxDur: 0.75, wet: true });
  }

  playHeartbeat(intensity = 0.6) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = 0.16 + Math.min(1, intensity) * 0.2;
    [0, 0.14].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 80 : 66, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.11);
      gain.gain.setValueAtTime(vol * (idx === 0 ? 1 : 0.75), now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
      osc.connect(gain);
      this._send(gain, false);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    });
  }

  playTickUrgent() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._playSample('rotate_click', { vol: 0.72, rate: 1.65 });
  }

  playBalanceSave() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._playSample('balance_chime', { vol: 0.82, rate: 1.05, wet: true });
  }

  playTaikoSlam(pitch = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this._playSample('taiko_slam', { vol: 0.85, rate: pitch, maxDur: 0.65, wet: true })) {
      // Clean fallback if triggered before preload finishes on very first tap
      const now = ctx.currentTime;
      const body = ctx.createOscillator();
      const bGain = ctx.createGain();
      body.type = 'sine';
      body.frequency.setValueAtTime(125 * pitch, now);
      body.frequency.exponentialRampToValueAtTime(42 * pitch, now + 0.34);
      bGain.gain.setValueAtTime(0.42, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      body.connect(bGain);
      this._send(bGain, true);
      body.start(now);
      body.stop(now + 0.44);
    }
  }
}

export const sound = new SoundEngine();
