// Castaway Isle — procedural WebAudio. No sound files: every effect is
// synthesised from oscillators and filtered noise, and a soft wave loop
// runs underneath the game. Created on the first user gesture.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.waveGain = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.startWaves();
      return true;
    } catch {
      return false;
    }
  }

  // Looping ocean: brown-ish noise through a slow-breathing lowpass.
  startWaves() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.waveGain = ctx.createGain();
    this.waveGain.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(this.waveGain.gain);
    src.connect(filter);
    filter.connect(this.waveGain);
    this.waveGain.connect(this.master);
    src.start();
    lfo.start();
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noiseBurst(dur, vol = 0.25, freq = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  pickup() { this.tone(660, 0.09, 'sine', 0.18, 990); }
  chop() { this.noiseBurst(0.08, 0.3, 900); this.tone(180, 0.07, 'triangle', 0.15, 90); }
  gatherDone() { this.tone(520, 0.1, 'sine', 0.18, 780); this.tone(780, 0.12, 'sine', 0.14, 1040, 0.08); }
  craft() { this.tone(392, 0.1, 'triangle', 0.2); this.tone(523, 0.12, 'triangle', 0.2, null, 0.09); this.tone(659, 0.16, 'triangle', 0.18, null, 0.18); }
  eat() { this.tone(300, 0.08, 'sine', 0.2, 520); this.tone(420, 0.08, 'sine', 0.16, 600, 0.09); }
  drink() { this.tone(500, 0.1, 'sine', 0.14, 320); this.tone(380, 0.12, 'sine', 0.12, 260, 0.1); }
  hurt() { this.tone(160, 0.18, 'sawtooth', 0.2, 70); }
  swing() { this.noiseBurst(0.12, 0.16, 2400); }
  wolfDie() { this.tone(220, 0.3, 'sawtooth', 0.18, 55); }
  growl() { this.tone(85, 0.7, 'sawtooth', 0.22, 55); this.noiseBurst(0.6, 0.1, 300); }
  fire() { this.noiseBurst(0.5, 0.12, 500); this.tone(220, 0.4, 'triangle', 0.12, 440); }
  daybreak() { this.tone(523, 0.14, 'sine', 0.16); this.tone(659, 0.14, 'sine', 0.16, null, 0.12); this.tone(784, 0.22, 'sine', 0.16, null, 0.24); }
  win() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.2, null, i * 0.16));
    this.tone(1319, 0.5, 'sine', 0.16, null, 0.68);
  }
  lose() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.18, null, i * 0.2));
  }
}
