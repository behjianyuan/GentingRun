import { Car } from './car';
/** Four-cylinder engine note from layered oscillators, plus a soft road rumble. */
export class EngineSound {
  private ctx?: AudioContext; private osc: OscillatorNode[] = []; private lp!: BiquadFilterNode; private out!: GainNode; private master!: GainNode; private road!: GainNode; muted = false;
  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext()); this.master = c.createGain(); this.master.connect(c.destination); this.master.gain.value = this.muted ? 0 : 1;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 1.1; this.out = c.createGain(); this.out.gain.value = 0; this.lp.connect(this.out).connect(this.master);
    for (const [type, g] of [['sawtooth', 0.34], ['triangle', 0.6], ['square', 0.12]] as const) { const o = c.createOscillator(), v = c.createGain(); o.type = type; v.gain.value = g; o.connect(v).connect(this.lp); o.start(); this.osc.push(o); }
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = c.createBufferSource(); n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; this.road = c.createGain(); this.road.gain.value = 0; n.connect(f).connect(this.road).connect(this.master); n.start();
  }
  update(car: Car, on: boolean) {
    if (!this.ctx) return; const t = this.ctx.currentTime, f = car.rpm / 30;
    [1, 0.5, 1.5].forEach((m, i) => this.osc[i].frequency.setTargetAtTime(f * m, t, 0.03));
    this.lp.frequency.setTargetAtTime(260 + car.rpm * 0.16 + car.throttle * 900, t, 0.05); this.out.gain.setTargetAtTime(on ? 0.05 + car.throttle * 0.09 : 0, t, 0.08); this.road.gain.setTargetAtTime(on ? Math.min(0.12, Math.abs(car.vx) * 0.004) : 0, t, 0.1);
  }
  toggle() { this.muted = !this.muted; if (this.ctx) this.master.gain.value = this.muted ? 0 : 1; return this.muted; }
}
