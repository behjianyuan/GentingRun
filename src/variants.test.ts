import { describe, expect, it } from 'vitest';
import { Car } from './car';
import { CARS } from './cars';
import { Path } from './path';

const hill = new Path(Array.from({ length: 4000 }, (_, i) => [i * 4, i * 4 * 0.08, 0]).flat(), 4), flat = new Path(Array.from({ length: 2500 }, (_, i) => [i * 4, 0, 0]).flat(), 4), ring = new Path(Array.from({ length: 400 }, (_, i) => [Math.cos(i / 10) * 40, 0, Math.sin(i / 10) * 40]).flat(), 4), spec = (id: string) => CARS.find((c) => c.id === id)!;
/** 0-100 km/h time, grip on a steady bend at 60 km/h, and how long the car takes to answer a sudden turn of the wheel. */
function measure(id: string) {
  const a = new Car(flat, spec(id)); a.place(4, 0); let sprint = 0; while (a.kmh < 100 && sprint < 60) { a.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); sprint += 1 / 60; }
  // Round a 40 m bend, gaining speed until the car can no longer hold its line. The key stops short of pinned, which would call in understeer control: this measures the tyres, not the aid.
  const b = new Car(ring, spec(id)); b.place(8, 0); b.vx = 10; let grip = 0;
  for (let t = 0; t < 40 && Math.abs(b.lat) < 2.5; t += 1 / 60) { const steer = Math.max(-0.8, Math.min(0.8, -b.lat * 0.5 - Math.sin(b.psi - ring.at(b.s).psi) * 4)); b.update(1 / 60, { throttle: b.vx < 10 + t * 0.4 ? 0.7 : 0, brake: 0, steer }); grip = Math.max(grip, Math.abs(b.ay) / 9.81); }
  const c = new Car(flat, spec(id)); c.place(4000, 0); c.vx = 50 / 3.6; let answer = 0; while (Math.abs(c.ay) < 4 && answer < 2) { c.update(1 / 240, { throttle: 0.3, brake: 0, steer: 1 }); answer += 1 / 240; }
  return { sprint, grip, answer };
}
describe('Mazda 3 1.5L sedan', () => {
  it('handling follows the specs: sporty tyres grip and answer best, tall and narrow-tyred cars least', () => {
    const m = Object.fromEntries(['civic-rs', 'civic-ehev', 'mazda3-15-sedan', 'mazda3-20-sedan', 'city', 'x70', 'bmw330i'].map((id) => [id, measure(id)])); console.log(m);
    const civic = m['civic-rs'], mazda = m['mazda3-15-sedan'], city = m.city, x70 = m.x70;
    expect(civic.grip).toBeGreaterThan(mazda.grip + 0.03); expect(mazda.grip).toBeGreaterThan(city.grip + 0.03); expect(x70.grip).toBeLessThan(mazda.grip); expect(city.grip).toBeGreaterThan(0.67); // at four fifths of the key
    expect(mazda.answer).toBeGreaterThan(civic.answer * 1.05); expect(city.answer).toBeGreaterThan(mazda.answer * 1.05); expect(x70.answer).toBeGreaterThan(mazda.answer);
    expect(m['mazda3-20-sedan'].grip).toBeLessThan(mazda.grip + 0.01); // more torque through the same front tyres
  });
  it('kicks down in one step: a pause with no pull, then straight to the gear that takes the revs', () => {
    const c = new Car(flat, spec('mazda3-15-sedan')); c.place(4, 0); for (let t = 0; t < 90; t += 1 / 60) c.update(1 / 60, { throttle: Math.max(0.05, Math.min(0.35, 0.15 + (70 / 3.6 - c.vx) * 0.5)), brake: 0, steer: 0 }); // 90 s on a steady foot, not 40 s on a pedal flicked between two settings: with the engine's own inertia and real losses a third of a pedal takes 38 s to reach 70 km/h, and the box must settle into its cruising gear first
    const from = c.gear, v0 = c.vx; let pause = 0, t = 0; c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); while (c.gear === from && t < 1) { c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); t += 1 / 60; }
    const to = c.gear; while (c.shifting) { c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); pause += 1 / 60; } const v1 = c.vx; for (let k = 0; k < 60; k++) c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 });
    console.log('kickdown', { from, to, pause, kmh: c.kmh, rpm: c.rpm });
    expect(from - to).toBeGreaterThan(1); expect(pause).toBeGreaterThan(0.3); expect(pause).toBeLessThan(0.6); expect(v1).toBeLessThan(v0 + 0.1); expect(c.gear).toBe(to); expect(c.vx).toBeGreaterThan(v1 + 1);
  });
});
describe('Honda Civic', () => {
  const go = { throttle: 1, brake: 0, steer: 0 }, run = (c: Car, secs: number, k = go) => { for (let t = 0; t < secs; t += 1 / 60) c.update(1 / 60, k); };
  it('1.5 turbo: a soft first moment off boost, then the full shove', () => {
    const c = new Car(flat, spec('civic-rs')); c.place(4, 0); c.vx = 14; run(c, 3, { throttle: 0, brake: 0, steer: 0 }); const v0 = c.vx; run(c, 0.3); const early = (c.vx - v0) / 0.3; run(c, 1.2); const v1 = c.vx; run(c, 0.3); const late = (c.vx - v1) / 0.3;
    console.log('turbo', { early, late }); expect(early).toBeLessThan(late * 0.9); expect(early).toBeGreaterThan(late * 0.4);
  });
  it('e:HEV: strong while the battery lasts, weaker on a long climb, and braking puts charge back', () => {
    const c = new Car(hill, spec('civic-ehev')); c.place(4, 0); run(c, 12); const fresh = c.soc, v12 = c.kmh; run(c, 110); const flatBattery = c.soc, top = c.kmh;
    const f = new Car(hill, spec('civic-ehev')); f.place(4, 0); f.vx = c.vx; run(f, 0.5); const withBattery = f.ax; run(c, 0.5); c.update(1 / 60, go);
    console.log('ehev', { fresh, v12, flatBattery, top }); expect(fresh).toBeGreaterThan(0.3); expect(flatBattery).toBeLessThan(0.12); expect(top).toBeGreaterThan(110); expect(withBattery).toBeGreaterThan(c.ax + 0.15);
    const low = c.soc; run(c, 6, { throttle: 0, brake: 0.6, steer: 0 }); expect(c.soc).toBeGreaterThan(low + 0.05);
  });
});
describe('manual shifting', () => {
  it('holds the gear you chose against the limiter, and refuses a downshift that would over-rev', () => {
    const c = new Car(flat, spec('civic-type-r')); c.place(4, 0); c.manual = true; for (let t = 0; t < 12; t += 1 / 60) c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 });
    expect(c.gear).toBe(1); expect(c.rpm).toBeLessThan(c.spec.redline + 60); const v1 = c.kmh; // flat out in first: stuck at the limiter
    expect(c.shiftBy(1)).toBe(true); for (let t = 0; t < 6; t += 1 / 60) c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); expect(c.gear).toBe(2); expect(c.kmh).toBeGreaterThan(v1 + 20);
    expect(c.shiftBy(-1)).toBe(false); expect(c.gear).toBe(2); // first would spin the engine far past its limit
    c.manual = false; for (let t = 0; t < 6; t += 1 / 60) c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); expect(c.gear).toBeGreaterThan(2); // the automatic takes over again
  });
});
