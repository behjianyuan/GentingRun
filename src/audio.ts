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
  /** Extra layers for a car with a voice of its own: the low thrum's level, a hard upper edge, and intake breath. */
  private wet?: GainNode; private sub!: GainNode; private rasp!: OscillatorNode; private raspGain!: GainNode; private breath!: BiquadFilterNode; private breathGain!: GainNode;
  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext()); this.master = c.createGain(); this.master.connect(c.destination); this.master.gain.value = this.muted ? 0 : 1;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 1.1; this.out = c.createGain(); this.out.gain.value = 0; this.lp.connect(this.out).connect(this.master);
    for (const [type, g] of [['sawtooth', 0.34], ['triangle', 0.6], ['square', 0.12]] as const) { const o = c.createOscillator(), v = c.createGain(); o.type = type; v.gain.value = g; o.connect(v).connect(this.lp); o.start(); this.osc.push(o); if (type === 'triangle') this.sub = v; }
    this.rasp = c.createOscillator(); this.rasp.type = 'sawtooth'; this.raspGain = c.createGain(); this.raspGain.gain.value = 0; this.rasp.connect(this.raspGain).connect(this.lp); this.rasp.start();
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b; const n = c.createBufferSource(); n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; this.road = c.createGain(); this.road.gain.value = 0; n.connect(f).connect(this.road).connect(this.master); n.start();
    const hiss = c.createBiquadFilter(); hiss.type = 'highpass'; hiss.frequency.value = 2600; this.wet = c.createGain(); this.wet.gain.value = this.raining ? 0.05 : 0; n.connect(hiss).connect(this.wet).connect(this.master);
    this.breath = c.createBiquadFilter(); this.breath.type = 'bandpass'; this.breath.Q.value = 1.4; this.breathGain = c.createGain(); this.breathGain.gain.value = 0; n.connect(this.breath).connect(this.breathGain).connect(this.master);
  }
  update(car: Car, on: boolean) {
    // A battery car has no firing note: a faint motor whine, three octaves up.
    if (!this.ctx) return; const ev = car.spec.box === 'ev' && !car.spec.hybrid, t = this.ctx.currentTime, f = (car.rpm / 30) * (ev ? 8 : 1);
    // A four-cylinder sings at its firing rate, with the octave above and a quiet octave below: never a musical fifth.
    [1, 0.5, 2].forEach((m, i) => this.osc[i].frequency.setTargetAtTime(f * m, t, 0.03));
    // A car's own voice: the note goes quiet while the gearbox is between gears, hardens above 3,500 rpm and breathes under load.
    const v = car.spec.voice, load = car.throttle * (v && car.shifting ? 0.3 : 1), high = Math.min(1, Math.max(0, (car.rpm - 3500) / 2500));
    this.sub.gain.setTargetAtTime(v ? v.sub : 0.6, t, 0.1); this.rasp.frequency.setTargetAtTime(f * 3, t, 0.03); this.raspGain.gain.setTargetAtTime(v ? v.rasp * high * (0.35 + 0.65 * load) * 0.3 : 0, t, 0.06);
    this.breath.frequency.setTargetAtTime(280 + car.rpm * 0.11, t, 0.05); this.breathGain.gain.setTargetAtTime(v && on ? v.intake * load * (0.25 + 0.75 * car.rpm / car.spec.redline) * 0.09 : 0, t, 0.07);
    this.lp.frequency.setTargetAtTime((260 + car.rpm * 0.16 + load * 900) * (v?.bright ?? 1), t, 0.05); this.out.gain.setTargetAtTime(on ? (0.05 + load * 0.09) * (ev ? 0.12 : 1) : 0, t, 0.08); this.road.gain.setTargetAtTime(on ? Math.min(0.12, Math.abs(car.vx) * 0.004) : 0, t, 0.1);
  }
  private raining = false;
  /** The hiss of rain on the car. */
  rain(on: boolean) { this.raining = on; this.wet?.gain.setTargetAtTime(on ? 0.05 : 0, this.ctx!.currentTime, 0.5); }
  stripe(speed: number, delay: number, rear: boolean) { if (this.ctx) thump(this.ctx, this.master, this.noise, this.ctx.currentTime + 0.005 + delay, speed, rear); }
  /** Bodywork knock: a dull thud with a short crunch, louder with speed. */
  crash(speed: number) {
    const c = this.ctx; if (!c) return; const t = c.currentTime, v = Math.min(1, speed / 11), o = c.createOscillator(), og = c.createGain(), n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.2); og.gain.setValueAtTime(0.5 * v, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.26); o.connect(og).connect(this.master); o.start(t); o.stop(t + 0.3);
    n.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 0.6; g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2 + v * 0.3); n.connect(f).connect(g).connect(this.master); n.start(t, Math.random()); n.stop(t + 0.6);
  }
  toggle() { this.muted = !this.muted; if (this.ctx) this.master.gain.value = this.muted ? 0 : 1; return this.muted; }
}
