import { clamp } from './path';
import { Controls } from './car';
/** How fast a held gas key presses the pedal, per second: a quick foot, an eighth of a second to the floor. Slower than this and the ramp, the same in every car, hides how its engine answers. */
export const GAS = 8;
export class Input {
  private keys = new Set<string>(); private steer = 0; private th = 0; private br = 0; onKey?: (code: string) => void;
  constructor(pads: NodeListOf<HTMLElement>) {
    addEventListener('keydown', (e) => { if (/^Arrow|Space/.test(e.code) && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement)) e.preventDefault(); if (!e.repeat) this.onKey?.(e.code); this.keys.add(e.code); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    pads.forEach((p) => { const k = 'pad-' + p.dataset.pad; p.addEventListener('pointerdown', (e) => { e.preventDefault(); p.setPointerCapture(e.pointerId); this.keys.add(k); p.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) p.addEventListener(n, () => { this.keys.delete(k); p.classList.remove('on'); }); p.addEventListener('contextmenu', (e) => e.preventDefault()); });
  }
  private any(...k: string[]) { return k.some((c) => this.keys.has(c)); }
  read(dt: number): Controls {
    const want = +this.any('ArrowRight', 'KeyD', 'pad-right') - +this.any('ArrowLeft', 'KeyA', 'pad-left');
    // Keys are on/off, so ease towards them; centre faster than we turn in.
    const rate = want === 0 || Math.sign(want) !== Math.sign(this.steer) ? 11 : 6.5; this.steer += clamp(want - this.steer, -rate * dt, rate * dt);
    this.th += clamp(+this.any('ArrowUp', 'KeyW', 'pad-gas') - this.th, -6 * dt, GAS * dt); this.br += clamp(+this.any('ArrowDown', 'KeyS', 'pad-brake') - this.br, -8 * dt, 3.5 * dt);
    return { steer: this.steer, throttle: this.th, brake: this.br };
  }
}
