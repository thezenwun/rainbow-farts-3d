// All sound is made live in the browser, reused from the Unicorn Farts flyer.
// the Toybox toots: wave, pitch, filter from and to, flutter speed, length, how the pitch bends, and how loud
const VOICES = {
  classic: { wave: 'sawtooth', pitch: 1, from: 1900, to: 650, buzz: 32, len: 0.17, bend: 1.5, vol: 1 },
  whoopee: { wave: 'sawtooth', pitch: 0.72, from: 1100, to: 320, buzz: 22, len: 0.42, bend: 1.85, vol: 1.15 },
  squeaky: { wave: 'triangle', pitch: 3.6, from: 6000, to: 3500, buzz: 55, len: 0.15, bend: 0.65, vol: 0.9 },
  laser: { wave: 'triangle', pitch: 2.8, from: 7500, to: 900, buzz: 8, len: 0.2, bend: 2.9, vol: 0.95 },
  disco: { wave: 'square', pitch: 1.55, from: 3200, to: 1100, buzz: 14, len: 0.24, bend: 0.72, vol: 0.65 },
  tuba: { wave: 'sawtooth', pitch: 0.55, from: 750, to: 280, buzz: 17, len: 0.32, bend: 1.3, vol: 1.3 },
  kazoo: { wave: 'square', pitch: 2.2, from: 2600, to: 1700, buzz: 95, len: 0.24, bend: 1.12, vol: 0.55 },
};
export class Sfx {
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC({ latencyHint: 'interactive' });
    const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.connect(this.ctx.destination);
    this.out = this.ctx.createGain(); this.out.gain.value = 0.9; this.out.connect(comp);
    const nb = this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  get t() { return this.ctx.currentTime; }
  env(g, t, a, p, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  osc(type, f, t, dur, dest) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o; }
  gain(dest) { const g = this.ctx.createGain(); g.connect(dest || this.out); return g; }
  noise(t, dur, dest) { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur); }
  lfo(f, depth, param, t, dur, type = 'sine') { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; const g = this.ctx.createGain(); g.gain.value = depth; o.connect(g).connect(param); o.start(t); o.stop(t + dur + 0.05); return o; }

  toot(pitch = 1, loud = 0.45) {
    if (!this.ctx) return; const t = this.t, v = VOICES[this.voice] || VOICES.classic, base = 120 * pitch * v.pitch * (0.92 + Math.random() * 0.16), len = v.len; loud *= v.vol;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(v.from, t); f.frequency.exponentialRampToValueAtTime(v.to, t + len);
    const a = this.gain(); f.connect(a); this.env(a, t, 0.006, loud, len);
    const fl = this.ctx.createGain(); fl.gain.value = 0.6; fl.connect(f); this.lfo(v.buzz, 0.45, fl.gain, t, len + 0.05, 'square');
    const o = this.osc(v.wave, base * v.bend, t, len + 0.05, fl); o.frequency.exponentialRampToValueAtTime(base, t + len * 0.9);
    const p = this.gain(); this.env(p, t, 0.002, loud * 0.4, 0.05); this.osc('sine', base * 4, t, 0.07, p);
  }
  flap(pitch = 1) {   // the small toot while she flies: quiet, so it can repeat
    if (!this.ctx) return; const v = VOICES[this.voice] || VOICES.classic, t = this.t, f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 750 * v.pitch; const g = this.gain(); f.connect(g); this.env(g, t, 0.01, 0.09 * v.vol, 0.09);
    pitch *= v.pitch; const o = this.osc(v.wave, 165 * pitch, t, 0.11, f); o.frequency.exponentialRampToValueAtTime(105 * pitch, t + 0.09);
  }
  tick(sec) { if (!this.ctx) return; const t = this.t, g = this.gain(); this.env(g, t, 0.002, 0.11, 0.08); this.osc('square', sec <= 3 ? 1175 : 784, t, 0.1, g); }
  golden() { if (!this.ctx) return; const t = this.t; [1319, 1760, 2093, 2637, 3520].forEach((f, i) => { const g = this.gain(); this.env(g, t + i * 0.05, 0.003, 0.14, 0.35); this.osc('triangle', f, t + i * 0.05, 0.4, g); }); }
  ready() { if (!this.ctx) return; const t = this.t; [1320, 1760, 2640].forEach((f, i) => { const g = this.gain(); this.env(g, t + i * 0.035, 0.003, 0.12, 0.25); this.osc('sine', f, t + i * 0.035, 0.3, g); }); }
  mega() {
    if (!this.ctx) return; const t = this.t;
    const g = this.gain(); this.env(g, t, 0.004, 0.9, 0.45); const o = this.osc('sine', 110, t, 0.5, g); o.frequency.exponentialRampToValueAtTime(38, t + 0.4);
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(150, t + 0.5);
    const n = this.gain(); f.connect(n); this.env(n, t, 0.003, 0.6, 0.5); this.noise(t, 0.6, f);
    this.toot(0.7, 0.55);
  }
  juggle(n = 1) {   // each hit on a Big Grump sounds higher than the last
    if (!this.ctx) return; const t = this.t, f = 330 * Math.pow(2, n * 3 / 12);
    const g = this.gain(); this.env(g, t, 0.002, 0.2, 0.2); const o = this.osc('square', f, t, 0.24, g); o.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.14);
    const p = this.gain(); this.env(p, t, 0.002, 0.22, 0.14); this.osc('sine', f * 2, t, 0.18, p);
  }
  strike(n = 1) {   // pins going over
    if (!this.ctx) return; const t = this.t;
    for (let i = 0; i < 4; i++) { const tt = t + i * 0.028, g = this.gain(); this.env(g, tt, 0.001, 0.2, 0.09); const o = this.osc('triangle', 520 + Math.random() * 520 + n * 80, tt, 0.11, g); o.frequency.exponentialRampToValueAtTime(180, tt + 0.09); }
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; const g = this.gain(); f.connect(g); this.env(g, t, 0.002, 0.3, 0.16); this.noise(t, 0.18, f);
  }
  bonk() { if (!this.ctx) return; const t = this.t; const g = this.gain(); this.env(g, t, 0.004, 0.3, 0.3); const o = this.osc('sine', 300, t, 0.35, g); o.frequency.exponentialRampToValueAtTime(900, t + 0.12); o.frequency.exponentialRampToValueAtTime(500, t + 0.3); }
  shatter() {
    if (!this.ctx) return; const t = this.t;
    const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const n = this.gain(); f.connect(n); this.env(n, t, 0.002, 0.45, 0.35); this.noise(t, 0.4, f);
    for (let i = 0; i < 6; i++) { const g = this.gain(); const tt = t + i * 0.03 + Math.random() * 0.02; this.env(g, tt, 0.002, 0.08, 0.3); this.osc('sine', 2000 + Math.random() * 3000, tt, 0.35, g); }
  }
  clang() { if (!this.ctx) return; const t = this.t; [880, 1245, 2210, 3140].forEach(f => { const g = this.gain(); this.env(g, t, 0.002, 0.14, 0.35); this.osc('square', f, t, 0.4, g); }); }
  zap() { if (!this.ctx) return; const t = this.t, f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1; const g = this.gain(); f.connect(g); this.env(g, t, 0.002, 0.7, 0.3); this.noise(t, 0.35, f); const o = this.gain(); this.env(o, t, 0.002, 0.25, 0.2); this.osc('sawtooth', 90, t, 0.25, o); }
  thud() { if (!this.ctx) return; const t = this.t, g = this.gain(); this.env(g, t, 0.003, 0.9, 0.4); const o = this.osc('sine', 95, t, 0.45, g); o.frequency.exponentialRampToValueAtTime(30, t + 0.35); const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const n = this.gain(); f.connect(n); this.env(n, t, 0.003, 0.6, 0.3); this.noise(t, 0.35, f); }
  land() { if (!this.ctx) return; const t = this.t, g = this.gain(); this.env(g, t, 0.003, 0.2, 0.09); const o = this.osc('sine', 210, t, 0.12, g); o.frequency.exponentialRampToValueAtTime(90, t + 0.1); }
  star(n) { if (!this.ctx) return; const t = this.t, g = this.gain(); this.env(g, t, 0.002, 0.1, 0.16); this.osc('square', 1047 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][n % 8] / 12), t, 0.18, g); }
  bloom() { if (!this.ctx) return; const t = this.t; [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { const g = this.gain(); this.env(g, t + i * 0.055, 0.004, 0.12, 0.4); this.osc('triangle', f, t + i * 0.055, 0.45, g); }); }
  empty() { if (!this.ctx) return; const t = this.t, g = this.gain(); this.env(g, t, 0.003, 0.14, 0.08); this.osc('sawtooth', 300, t, 0.1, g); }
  tell() { if (!this.ctx) return; const t = this.t; [0, 0.09].forEach(d => { const g = this.gain(); this.env(g, t + d, 0.002, 0.12, 0.06); this.osc('square', 620, t + d, 0.08, g); }); }
  closeCall() { if (!this.ctx) return; const t = this.t; [1568, 2093, 2637].forEach((f, i) => { const g = this.gain(); this.env(g, t + i * 0.04, 0.002, 0.09, 0.18); this.osc('square', f, t + i * 0.04, 0.2, g); }); }
  boing() { if (!this.ctx) return; const t = this.t; const g = this.gain(); this.env(g, t, 0.004, 0.4, 0.35); const o = this.osc('sine', 170, t, 0.4, g); o.frequency.exponentialRampToValueAtTime(640, t + 0.18); this.lfo(16, 40, o.frequency, t, 0.4); }
  comboUp(tier) { if (!this.ctx) return; const t = this.t, base = 523 * Math.pow(2, tier * 2 / 12); [0, 4, 7, 12].forEach((st, i) => { const g = this.gain(); this.env(g, t + i * 0.05, 0.003, 0.12, 0.16); this.osc('square', base * Math.pow(2, st / 12), t + i * 0.05, 0.2, g); }); }
  comboLost() { if (!this.ctx) return; const t = this.t; const g = this.gain(); this.env(g, t, 0.004, 0.08, 0.2); const o = this.osc('square', 392, t, 0.22, g); o.frequency.exponentialRampToValueAtTime(196, t + 0.2); }
  feverStart() {
    if (!this.ctx) return; const t = this.t;
    const g = this.gain(); this.env(g, t, 0.02, 0.22, 0.8); const o = this.osc('sawtooth', 220, t, 0.9, g); o.frequency.exponentialRampToValueAtTime(1760, t + 0.6);
    [523, 659, 784, 1047].forEach(f => { const c = this.gain(); this.env(c, t + 0.55, 0.005, 0.09, 0.7); this.osc('square', f, t + 0.55, 0.8, c); });
    const k = this.gain(); this.env(k, t + 0.55, 0.003, 0.8, 0.4); const ko = this.osc('sine', 120, t + 0.55, 0.45, k); ko.frequency.exponentialRampToValueAtTime(40, t + 0.9);
  }
  feverSmash() { if (!this.ctx) return; const t = this.t; const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 900; const n = this.gain(); f.connect(n); this.env(n, t, 0.002, 0.4, 0.14); this.noise(t, 0.16, f); const g = this.gain(); this.env(g, t, 0.002, 0.15, 0.2); this.osc('square', 1200 + Math.random() * 800, t, 0.2, g); }
  newBest() { if (!this.ctx) return; const t = this.t; [523, 659, 784, 1047, 1319].forEach((f, i) => { const g = this.gain(); this.env(g, t + i * 0.08, 0.004, 0.14, i === 4 ? 0.7 : 0.2); this.osc('square', f, t + i * 0.08, i === 4 ? 0.8 : 0.25, g); }); }
  chili() {
    if (!this.ctx) return; const t = this.t;
    const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.5); const n = this.gain(); f.connect(n); this.env(n, t, 0.02, 0.3, 0.5); this.noise(t, 0.55, f);
    const g = this.gain(); this.env(g, t, 0.01, 0.16, 0.4); const o = this.osc('sawtooth', 160, t, 0.45, g); o.frequency.exponentialRampToValueAtTime(880, t + 0.35); this.lfo(28, 45, o.frequency, t, 0.45);
  }
  magnet() { if (!this.ctx) return; const t = this.t; const g = this.gain(); this.env(g, t, 0.06, 0.2, 0.5); const o = this.osc('sine', 260, t, 0.6, g); o.frequency.exponentialRampToValueAtTime(1040, t + 0.5); this.lfo(11, 60, o.frequency, t, 0.6); [1047, 1319, 1568, 2093].forEach((f, i) => { const c = this.gain(); this.env(c, t + 0.1 + i * 0.07, 0.003, 0.08, 0.22); this.osc('square', f, t + 0.1 + i * 0.07, 0.25, c); }); }
  shield() { if (!this.ctx) return; const t = this.t; [392, 523, 659, 880].forEach((f, i) => { const tt = t + i * 0.06, g = this.gain(); this.env(g, tt, 0.015, 0.22, 0.3); const o = this.osc('sine', f, tt, 0.35, g); o.frequency.exponentialRampToValueAtTime(f * 1.5, tt + 0.2); }); }
  pop() { if (!this.ctx) return; const t = this.t, g = this.gain(); this.env(g, t, 0.002, 0.5, 0.1); const o = this.osc('sine', 900, t, 0.13, g); o.frequency.exponentialRampToValueAtTime(130, t + 0.09); const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800; const n = this.gain(); f.connect(n); this.env(n, t, 0.001, 0.35, 0.07); this.noise(t, 0.09, f); }
  crash() {
    if (!this.ctx) return; const t = this.t;
    const g = this.gain(); this.env(g, t, 0.01, 0.25, 0.5); const o = this.osc('sine', 1400, t, 0.55, g); o.frequency.exponentialRampToValueAtTime(260, t + 0.5);
    const b = this.gain(); this.env(b, t, 0.005, 0.3, 0.35); const ob = this.osc('sine', 220, t, 0.4, b); this.lfo(14, 30, ob.frequency, t, 0.4);
  }
}

// ---------------- chiptune loop: layers react to combo + Fever ----------------
const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);
const PROG = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];    // C  G  Am  F
const BASS = { 0: 0, 3: 0, 6: 12, 8: 0, 10: 7, 11: 0, 14: 12 };
const MEL = [0, -1, 2, -1, 3, -1, 2, 1, 0, -1, -1, 2, 1, -1, 0, -1, 2, -1, 3, -1, 4, -1, 3, 2, 1, -1, 2, -1, 0, -1, -1, -1];
export class Music {
  constructor(sfx) { this.s = sfx; this.on = false; this.step = 0; this.level = 0; this.bpm = 128; this.fever = false; this.muted = false; try { this.muted = localStorage.getItem('rf3-mute') === '1'; } catch { /* blocked */ } }
  start() {
    const ctx = this.s.ctx; if (!ctx || this.on) return; this.on = true;
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000;
    this.bus = ctx.createGain(); this.bus.gain.value = 0.0001; this.bus.connect(this.lp).connect(this.s.out);
    this.bus.gain.setTargetAtTime(this.muted ? 0.0001 : 0.55, ctx.currentTime, 0.25);
    this.next = ctx.currentTime + 0.06;
    this.timer = setInterval(() => this.pump(), 25);
  }
  toggleMute() { this.muted = !this.muted; try { localStorage.setItem('rf3-mute', this.muted ? '1' : '0'); } catch { /* blocked */ } if (this.bus) this.bus.gain.setTargetAtTime(this.muted ? 0.0001 : 0.55, this.s.t, 0.05); }
  muffle(on) { if (!this.on) return; const t = this.s.t; this.lp.frequency.setTargetAtTime(on ? 520 : 9000, t, 0.08); if (!this.muted) this.bus.gain.setTargetAtTime(on ? 0.32 : 0.55, t, 0.1); }
  pump() {
    const ctx = this.s.ctx, sp = 60 / this.bpm / 4;
    if (this.next < ctx.currentTime - 0.2) this.next = ctx.currentTime + 0.02;   // tab was asleep
    while (this.next < ctx.currentTime + 0.12) { this.play(this.step, this.next, sp); this.step++; this.next += sp; }
  }
  v(type, f, t, dur, vol, a = 0.004) { const ctx = this.s.ctx, g = ctx.createGain(); g.connect(this.bus); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(g); o.start(t); o.stop(t + dur + 0.02); return o; }
  nz(t, dur, vol, type, f) { const ctx = this.s.ctx, b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; const g = ctx.createGain(); g.connect(this.bus); b.connect(g); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); const n = ctx.createBufferSource(); n.buffer = this.s.noiseBuf; n.connect(b); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02); }
  play(step, t, sp) {
    const st = step % 16, bar = Math.floor(step / 16) % 4, ch = PROG[bar], fev = this.fever, lvl = fev ? 3 : this.level, up = fev ? 2 : 0;
    // drums
    if (st % 8 === 0 || (lvl >= 2 && st % 4 === 0)) { const o = this.v('sine', 150, t, 0.16, 0.7); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); }
    if (st === 4 || st === 12) { this.nz(t, 0.13, 0.32, 'bandpass', 1900); this.v('triangle', 196, t, 0.07, 0.12); }
    if (fev ? true : st % 2 === 0) this.nz(t, 0.035, st % 4 === 2 ? 0.14 : 0.07, 'highpass', 7500);
    // bass
    if (BASS[st] !== undefined) this.v(lvl >= 1 ? 'square' : 'triangle', midiHz(36 + up + ch[0] + BASS[st]), t, sp * 1.7, lvl >= 1 ? 0.12 : 0.3);
    // lead melody from combo x2
    const m = MEL[step % 32];
    if (lvl >= 1 && m >= 0) { const tones = [ch[0], ch[1], ch[2], ch[0] + 12, ch[1] + 12]; this.v('square', midiHz(72 + up + (fev ? 12 : 0) + tones[m]), t, sp * 1.6, 0.06); }
    // sparkly arp from combo x5 / Fever
    if (lvl >= 2) { const tones = [ch[0], ch[1], ch[2], ch[0] + 12]; this.v('square', midiHz(84 + up + tones[st % 4]), t, sp * 0.8, 0.035, 0.002); }
  }
}
