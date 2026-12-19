/**
 * Generative Thermodynamic Chamber Score (Web Audio API)
 * - Procedural Concert Hall Convolution Reverb + Stereo Tape Delay
 * - Continuous Scroll-Modulated Sub & Harmonic Pad (2.725 K -> 310.15 K)
 * - Eno-inspired Phasing Felt-Piano Voices
 * - Expressive Bowed Cello Cantus Firmus (awakes as warmth rises)
 * - Interactive Karplus/Harmonic Plucked Strings & 37°C Contact Resonance
 */
class ThermalSoundscape {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.warmth = 0; // 0.0 -> 1.0
    this.masterGain = null;
    this.reverbNode = null;
    this.delayBus = null;
    this.droneFilter = null;
    this.droneOscs = [];
    this.warmOscGain = null;
    this.loopTimers = [];
    this.contactVoice = null;
    this.celloStep = 0;

    // D Lydian frequencies across registers
    this.coldNotes = [146.83, 220.0, 293.66, 440.0, 587.33, 659.25];
    this.warmNotes = [146.83, 185.0, 220.0, 246.94, 277.18, 293.66, 329.63, 369.99, 440.0];
    this.celloCantus = [73.42, 92.5, 110.0, 123.47, 110.0, 82.41]; // D2, F#2, A2, B2, A2, E2
    this.stringTunings = [146.83, 164.81, 185.0, 207.65, 220.0, 246.94, 277.18];
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -15;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;

    // Concert hall convolution reverb
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this._createHallImpulse(4.2, 2.3);

    // Stereo ping-pong tape delay
    this.delayBus = this._createStereoTapeDelay();

    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.56;
    const dryGain = this.ctx.createGain();
    dryGain.gain.value = 0.64;

    this.masterGain.connect(dryGain);
    this.masterGain.connect(this.reverbNode);
    this.masterGain.connect(this.delayBus.input);
    this.delayBus.output.connect(this.reverbNode);
    this.reverbNode.connect(wetGain);

    dryGain.connect(compressor);
    wetGain.connect(compressor);
    compressor.connect(this.ctx.destination);

    this._setupDrone();
    this._setupRoomAir();
  }

  _createStereoTapeDelay() {
    const input = this.ctx.createGain();
    const output = this.ctx.createGain();
    output.gain.value = 0.28;

    const dL = this.ctx.createDelay(1.5);
    const dR = this.ctx.createDelay(1.5);
    dL.delayTime.value = 0.43;
    dR.delayTime.value = 0.64;

    const fbL = this.ctx.createGain();
    const fbR = this.ctx.createGain();
    fbL.gain.value = 0.34;
    fbR.gain.value = 0.34;

    const tone = this.ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 1150;

    const merger = this.ctx.createChannelMerger(2);

    input.connect(tone);
    tone.connect(dL);
    dL.connect(fbL);
    fbL.connect(dR);
    dR.connect(fbR);
    fbR.connect(dL);

    dL.connect(merger, 0, 0);
    dR.connect(merger, 0, 1);
    merger.connect(output);

    return { input, output };
  }

  _createHallImpulse(durationSec, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.74 + white * 0.26;
        data[i] = lp * env * 0.64;
      }
    }
    return impulse;
  }

  _setupRoomAir() {
    // Subtle analog archival room presence (-46 dB)
    const rate = this.ctx.sampleRate;
    const len = rate * 3;
    const buf = this.ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.93 * b0 + 0.07 * w;
      data[i] = b0 * 0.035;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const airFilter = this.ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 380;
    airFilter.Q.value = 0.6;
    const airGain = this.ctx.createGain();
    airGain.gain.value = 0.14;
    src.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(this.masterGain);
    src.start();
  }

  _setupDrone() {
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.value = 250;
    this.droneFilter.Q.value = 0.7;

    const droneBus = this.ctx.createGain();
    droneBus.gain.value = 0.15;

    [73.42, 73.54, 110.0].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 2 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = idx === 2 ? 0.34 : 0.44;
      osc.connect(g);
      g.connect(this.droneFilter);
      osc.start();
      this.droneOscs.push(osc);
    });

    this.warmOscGain = this.ctx.createGain();
    this.warmOscGain.gain.value = 0.001;

    [164.81, 185.0, 246.94].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = 0.28;
      osc.connect(g);
      g.connect(this.warmOscGain);
      osc.start();
      this.droneOscs.push(osc);
    });

    this.warmOscGain.connect(this.droneFilter);
    this.droneFilter.connect(droneBus);
    droneBus.connect(this.masterGain);
  }

  async toggle() {
    if (!this.ctx) this.init();
    if (this.ctx.state === 'suspended') await this.ctx.resume();

    const now = this.ctx.currentTime;
    if (!this.isPlaying) {
      this.isPlaying = true;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.76, now + 1.6);
      this._startGenerativeLoops();
      this.playFeltNote(293.66, 0.21, 4.0);
      setTimeout(() => {
        if (this.isPlaying) this.playFeltNote(440.0, 0.15, 4.4);
      }, 620);
    } else {
      this.isPlaying = false;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      this._stopGenerativeLoops();
    }
    return this.isPlaying;
  }

  setWarmth(w) {
    this.warmth = Math.max(0, Math.min(1, w));
    if (!this.ctx || !this.droneFilter || !this.warmOscGain) return;
    const now = this.ctx.currentTime;
    const cutoff = 235 + this.warmth * 560;
    this.droneFilter.frequency.setTargetAtTime(cutoff, now, 0.25);
    const warmLevel = 0.002 + Math.pow(this.warmth, 1.45) * 0.35;
    this.warmOscGain.gain.setTargetAtTime(warmLevel, now, 0.35);
  }

  _startGenerativeLoops() {
    this._stopGenerativeLoops();
    const intervals = [4900, 7700, 11300];
    intervals.forEach((ms, lane) => {
      const timer = setInterval(() => {
        if (!this.isPlaying) return;
        const pool = this.warmth > 0.38 ? this.warmNotes : this.coldNotes;
        const idx = Math.floor(Math.random() * pool.length);
        let freq = pool[idx];
        if (lane === 2 && this.warmth < 0.28) freq *= 2;
        const vel = 0.085 + Math.random() * 0.085;
        const dur = 3.8 + Math.random() * 2.4;
        this.playFeltNote(freq, vel, dur);
      }, ms);
      this.loopTimers.push(timer);
    });

    // Bowed Cello Cantus Firmus phrase every 9.4s (blooms gently as warmth > 0.22)
    const celloTimer = setInterval(() => {
      if (!this.isPlaying || this.warmth < 0.18) return;
      const freq = this.celloCantus[this.celloStep % this.celloCantus.length];
      this.celloStep++;
      this.playBowedCello(freq, 0.06 + this.warmth * 0.09, 6.2);
    }, 9400);
    this.loopTimers.push(celloTimer);
  }

  _stopGenerativeLoops() {
    this.loopTimers.forEach((t) => clearInterval(t));
    this.loopTimers = [];
  }

  playBowedCello(freq, velocity = 0.12, duration = 6.0) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(velocity, now + duration * 0.38);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Wooden cello body formant filter
    const bodyFilter = this.ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(320 + this.warmth * 340, now);
    bodyFilter.Q.value = 1.15;

    const oscSaw = this.ctx.createOscillator();
    oscSaw.type = 'sawtooth';
    oscSaw.frequency.setValueAtTime(freq, now);

    const oscSub = this.ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.setValueAtTime(freq * 1.0015, now);

    // Expressive vibrato (4.8 Hz)
    const vib = this.ctx.createOscillator();
    vib.frequency.value = 4.8;
    const vibGain = this.ctx.createGain();
    vibGain.gain.setValueAtTime(0.0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.006, now + duration * 0.45);
    vib.connect(vibGain);
    vibGain.connect(oscSaw.frequency);

    oscSaw.connect(bodyFilter);
    oscSub.connect(bodyFilter);
    bodyFilter.connect(env);
    env.connect(this.masterGain);

    oscSaw.start(now);
    oscSub.start(now);
    vib.start(now);
    oscSaw.stop(now + duration + 0.1);
    oscSub.stop(now + duration + 0.1);
    vib.stop(now + duration + 0.1);
  }

  playFeltNote(freq, velocity = 0.16, duration = 4.0) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;

    const out = this.ctx.createGain();
    out.gain.setValueAtTime(0.0001, now);
    out.gain.linearRampToValueAtTime(velocity, now + 0.055);
    out.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const brightness = 680 + this.warmth * 1150;
    filter.frequency.setValueAtTime(brightness * 1.55, now);
    filter.frequency.exponentialRampToValueAtTime(brightness * 0.52, now + duration * 0.8);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.001, now);
    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.13;

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(out);
    out.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.1);
    osc2.stop(now + duration + 0.1);
  }

  pluckString(stringIndex, intensity = 0.6) {
    if (!this.ctx || !this.isPlaying) return;
    const freq = this.stringTunings[stringIndex % this.stringTunings.length];
    const now = this.ctx.currentTime;
    const dur = 3.3;

    const env = this.ctx.createGain();
    const amp = Math.min(0.28, 0.08 + intensity * 0.18);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amp, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2500, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + dur);

    const oscFund = this.ctx.createOscillator();
    oscFund.type = 'triangle';
    oscFund.frequency.value = freq;

    const oscHarm = this.ctx.createOscillator();
    oscHarm.type = 'sine';
    oscHarm.frequency.value = freq * 3;
    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.22, now);
    harmGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    oscFund.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    oscFund.start(now);
    oscHarm.start(now);
    oscFund.stop(now + dur + 0.05);
    oscHarm.stop(now + dur + 0.05);
  }

  startThermalTouch() {
    if (!this.ctx || !this.isPlaying || this.contactVoice) return;
    const now = this.ctx.currentTime;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.9);

    const oscA = this.ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 293.66;
    const oscB = this.ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.value = 369.99;

    oscA.connect(g);
    oscB.connect(g);
    g.connect(this.masterGain);
    oscA.start(now);
    oscB.start(now);

    this.contactVoice = { g, oscA, oscB };
  }

  endThermalTouch() {
    if (!this.contactVoice || !this.ctx) return;
    const { g, oscA, oscB } = this.contactVoice;
    const now = this.ctx.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    oscA.stop(now + 1.2);
    oscB.stop(now + 1.2);
    this.contactVoice = null;
  }
}

window.thermalSound = new ThermalSoundscape();
