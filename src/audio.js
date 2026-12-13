// audio.js — صوت محرك التوك توك (WebAudio، من غير أي ملفات صوت)
export class EngineAudio {
  constructor() {
    this.ctx = null;
    this.on = false;
    this.rpm = 0;
  }

  _init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);

    // فلتر المحرك
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 700;
    this.filter.Q.value = 3;
    this.filter.connect(this.master);

    // ترددات المحرك (ساوتوث + مربع)
    this.osc1 = ctx.createOscillator();
    this.osc1.type = 'sawtooth';
    this.osc1.frequency.value = 55;
    this.g1 = ctx.createGain();
    this.g1.gain.value = 0.55;
    this.osc1.connect(this.g1).connect(this.filter);
    this.osc1.start();

    this.osc2 = ctx.createOscillator();
    this.osc2.type = 'square';
    this.osc2.frequency.value = 27;
    this.g2 = ctx.createGain();
    this.g2.gain.value = 0.28;
    this.osc2.connect(this.g2).connect(this.filter);
    this.osc2.start();

    // خشونة (نويز)
    const len = ctx.sampleRate * 1.0;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    this.noise = ctx.createBufferSource();
    this.noise.buffer = buf;
    this.noise.loop = true;
    this.noiseFilter = ctx.createBiquadFilter();
    this.noiseFilter.type = 'bandpass';
    this.noiseFilter.frequency.value = 900;
    this.noiseFilter.Q.value = 0.8;
    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.value = 0.0;
    this.noise.connect(this.noiseFilter).connect(this.noiseGain).connect(this.master);
    this.noise.start();
    return true;
  }

  start() {
    if (!this.ctx && !this._init()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.on = true;
    this.master.gain.setTargetAtTime(0.22, this.ctx.currentTime, 0.15);
  }

  // speed م/ث، load 0..1 (دوسة البنزين)
  update(speed, load, dt) {
    if (!this.on || !this.ctx) return;
    const target = Math.min(1, Math.abs(speed) / 13);
    this.rpm += (target - this.rpm) * Math.min(1, dt * 4);
    const f = 42 + this.rpm * 78 + load * 16;
    const now = this.ctx.currentTime;
    this.osc1.frequency.setTargetAtTime(f, now, 0.08);
    this.osc2.frequency.setTargetAtTime(f * 0.5, now, 0.08);
    this.filter.frequency.setTargetAtTime(500 + this.rpm * 1500 + load * 400, now, 0.1);
    this.noiseGain.gain.setTargetAtTime(0.03 + this.rpm * 0.05, now, 0.1);
    this.master.gain.setTargetAtTime(0.14 + this.rpm * 0.16, now, 0.2);
  }

  horn() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = 420;
    g.gain.value = 0.0001;
    o.connect(g).connect(ctx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    o.stop(ctx.currentTime + 0.4);
  }

  stop() {
    this.on = false;
    if (this.master) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
  }

  setMuted(muted) {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(muted ? 0 : 0.22, this.ctx.currentTime, 0.1);
  }
}
