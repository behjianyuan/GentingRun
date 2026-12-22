import { Car } from './car';
/** One axle rolling onto a thick painted stripe: a low body thud under a short tyre slap. */
export function thump(c: BaseAudioContext, to: AudioNode, noise: AudioBuffer, t: number, speed: number, rear: boolean) {
  const v = Math.min(1, 0.25 + speed / 22), o = c.createOscillator(), og = c.createGain(), base = rear ? 62 : 74;
  o.frequency.setValueAtTime(base * 1.7, t); o.frequency.exponentialRampToValueAtTime(base * 0.7, t + 0.09); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(0.42 * v, t + 0.004); og.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(og).connect(to); o.start(t); o.stop(t + 0.14);
  // The slap is the tyre meeting one edge of the stripe, then leaving the other.
  for (const [d, k] of [[0, 1], [Math.min(0.05, 0.32 / Math.max(3, speed)), 0.6]]) { const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), a = t + d; n.buffer = noise; f.type = 'bandpass'; f.frequency.value = (rear ? 250 : 310) + speed * 9; f.Q.value = 0.9; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.5 * v * k, a + 0.003); g.gain.exponentialRampToValueAtTime(0.001, a + 0.055); n.connect(f).connect(g).connect(to); n.start(a, (a * 0.37) % 1.5, 0.07); }
}
/** Four-cylinder engine note from layered oscillators, plus a soft road rumble. */
export class EngineSound {
  private ctx?: AudioContext; private osc: OscillatorNode[] = []; private lp!: BiquadFilterNode; private out!: GainNode; private master!: GainNode; private road!: GainNode; private noise!: AudioBuffer; muted = false;
  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext()); this.master = c.createGain(); this.master.connect(c.destination); this.master.gain.value = this.muted ? 0 : 1;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 1.1; this.out = c.createGain(); this.out.gain.value = 0; this.lp.connect(this.out).connect(this.master);
    for (const [type, g] of [['sawtooth', 0.34], ['triangle', 0.6], ['square', 0.12]] as const) { const o = c.createOscillator(), v = c.createGain(); o.type = type; v.gain.value = g; o.connect(v).connect(this.lp); o.start(); this.osc.push(o); }
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b; const n = c.createBufferSource(); n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; this.road = c.createGain(); this.road.gain.value = 0; n.connect(f).connect(this.road).connect(this.master); n.start();
  }
  update(car: Car, on: boolean) {
    if (!this.ctx) return; const t = this.ctx.currentTime, f = car.rpm / 30;
    [1, 0.5, 1.5].forEach((m, i) => this.osc[i].frequency.setTargetAtTime(f * m, t, 0.03));
    this.lp.frequency.setTargetAtTime(260 + car.rpm * 0.16 + car.throttle * 900, t, 0.05); this.out.gain.setTargetAtTime(on ? 0.05 + car.throttle * 0.09 : 0, t, 0.08); this.road.gain.setTargetAtTime(on ? Math.min(0.12, Math.abs(car.vx) * 0.004) : 0, t, 0.1);
  }
  stripe(speed: number, delay: number, rear: boolean) { if (this.ctx) thump(this.ctx, this.master, this.noise, this.ctx.currentTime + 0.005 + delay, speed, rear); }
  /** Bodywork knock: a dull thud with a short crunch, louder with speed. */
  crash(speed: number) {
    const c = this.ctx; if (!c) return; const t = c.currentTime, v = Math.min(1, speed / 11), o = c.createOscillator(), og = c.createGain(), n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.2); og.gain.setValueAtTime(0.5 * v, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.26); o.connect(og).connect(this.master); o.start(t); o.stop(t + 0.3);
    n.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 0.6; g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2 + v * 0.3); n.connect(f).connect(g).connect(this.master); n.start(t, Math.random()); n.stop(t + 0.6);
  }
  toggle() { this.muted = !this.muted; if (this.ctx) this.master.gain.value = this.muted ? 0 : 1; return this.muted; }
}
