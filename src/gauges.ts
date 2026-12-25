import { CarSpec } from './cars';

/** An analogue needle dial drawn as SVG. The sweep runs 240 degrees, from lower left to lower right. */
class Dial {
  private needle: SVGGElement; private value: SVGTextElement; private shown = 0;
  constructor(private host: SVGSVGElement, private max: number, major: number, minor: number, unit: string, label: (v: number) => string, red?: number) {
    const P = (v: number, r: number) => { const a = ((v / max) * 240 - 210) * (Math.PI / 180); return `${(100 + Math.cos(a) * r).toFixed(2)} ${(100 + Math.sin(a) * r).toFixed(2)}`; };
    let ticks = '', nums = '';
    for (let v = 0; v <= max + 1e-6; v += minor) { const big = Math.abs(v / major - Math.round(v / major)) < 1e-6, hot = red !== undefined && v >= red - 1e-6; ticks += `<path d="M${P(v, 88)}L${P(v, big ? 74 : 81)}" class="${big ? 'big' : ''}${hot ? ' hot' : ''}"/>`; if (big) { const [x, y] = P(v, 60).split(' '); nums += `<text x="${x}" y="${y}" class="num${hot ? ' hot' : ''}">${label(v)}</text>`; } }
    const zone = red === undefined ? '' : `<path class="zone" d="M${P(red, 91)}A91 91 0 0 1 ${P(max, 91)}"/>`;
    host.setAttribute('viewBox', '0 0 200 200');
    host.innerHTML = `<circle class="face" cx="100" cy="100" r="97"/>${zone}<g class="ticks">${ticks}</g>${nums}<text x="100" y="138" class="unit">${unit}</text><text x="100" y="166" class="value"></text><g class="needle"><path d="M97.6 116 98.9 24h2.2l1.3 92z"/></g><circle class="cap" cx="100" cy="100" r="9"/>`;
    this.needle = host.querySelector('.needle')!; this.value = host.querySelector('.value')!;
  }
  set(v: number, text: string, dt: number) {
    this.shown += (Math.min(Math.max(v, 0), this.max) - this.shown) * Math.min(1, dt * 14); // a real needle has a little inertia
    this.needle.setAttribute('transform', `rotate(${((this.shown / this.max) * 240 - 120).toFixed(2)} 100 100)`);
    if (this.value.textContent !== text) this.value.textContent = text;
    this.host.setAttribute('aria-label', text);
  }
}
export class Gauges {
  private speed!: Dial; private rpm!: Dial;
  constructor(private a: SVGSVGElement, private b: SVGSVGElement, spec: CarSpec) { this.fit(spec); }
  fit(spec: CarSpec) {
    const race = !!spec.aero; this.speed = new Dial(this.a, race ? 360 : 220, race ? 40 : 20, race ? 20 : 10, 'km/h', String);
    this.rpm = new Dial(this.b, race ? 15 : 8, race ? 3 : 1, race ? 1 : 0.25, 'rpm x1000', String, spec.redline / 1000);
  }
  set(kmh: number, rpm: number, gear: string, dt: number) { this.speed.set(kmh, String(Math.round(kmh)), dt); this.rpm.set(rpm / 1000, gear, dt); }
}
