import { describe, expect, it } from 'vitest';
import { Car } from './car';
import { CARS } from './cars';
import { Path } from './path';

const flat = new Path(Array.from({ length: 2500 }, (_, i) => [i * 4, 0, 0]).flat(), 4), ring = new Path(Array.from({ length: 400 }, (_, i) => [Math.cos(i / 10) * 40, 0, Math.sin(i / 10) * 40]).flat(), 4), spec = (id: string) => CARS.find((c) => c.id === id)!;
/** 0-100 km/h time, grip on a steady bend at 60 km/h, and how long the car takes to answer a sudden turn of the wheel. */
function measure(id: string) {
  const a = new Car(flat, spec(id)); a.place(4, 0); let sprint = 0; while (a.kmh < 100 && sprint < 60) { a.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); sprint += 1 / 60; }
  // Round a 40 m bend, gaining speed until the car can no longer hold its line.
  const b = new Car(ring, spec(id)); b.place(8, 0); b.vx = 10; let grip = 0;
  for (let t = 0; t < 40 && Math.abs(b.lat) < 2.5; t += 1 / 60) { const steer = Math.max(-1, Math.min(1, -b.lat * 0.5 - Math.sin(b.psi - ring.at(b.s).psi) * 4)); b.update(1 / 60, { throttle: b.vx < 10 + t * 0.4 ? 0.7 : 0, brake: 0, steer }); grip = Math.max(grip, Math.abs(b.ay) / 9.81); }
  const c = new Car(flat, spec(id)); c.place(4000, 0); c.vx = 50 / 3.6; let answer = 0; while (Math.abs(c.ay) < 4 && answer < 2) { c.update(1 / 240, { throttle: 0.3, brake: 0, steer: 1 }); answer += 1 / 240; }
  return { sprint, grip, answer };
}
describe('Mazda 3 1.5L sedan', () => {
  const m = measure('mazda3-15-sedan'), civic = measure('civic-rs');
  it('is the slow, soft, safe car its figures say it is', () => {
    console.log('mazda', m, 'civic', civic);
    expect(Math.abs(m.sprint - spec('mazda3-15-sedan').sprintEst!)).toBeLessThan(0.5);
    expect(m.grip).toBeLessThan(civic.grip - 0.05); expect(m.grip).toBeGreaterThan(0.78);
    expect(m.answer).toBeGreaterThan(civic.answer * 1.2);
  });
  it('kicks down in one step: a pause with no pull, then straight to the gear that takes the revs', () => {
    const c = new Car(flat, spec('mazda3-15-sedan')); c.place(4, 0); for (let t = 0; t < 40; t += 1 / 60) c.update(1 / 60, { throttle: c.kmh < 70 ? 0.35 : 0.12, brake: 0, steer: 0 });
    const from = c.gear, v0 = c.vx; let pause = 0, t = 0; c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); while (c.gear === from && t < 1) { c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); t += 1 / 60; }
    const to = c.gear; while (c.shifting) { c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); pause += 1 / 60; } const v1 = c.vx; for (let k = 0; k < 60; k++) c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 });
    console.log('kickdown', { from, to, pause, kmh: c.kmh, rpm: c.rpm });
    expect(from - to).toBeGreaterThan(1); expect(pause).toBeGreaterThan(0.3); expect(pause).toBeLessThan(0.6); expect(v1).toBeLessThan(v0 + 0.1); expect(c.gear).toBe(to); expect(c.vx).toBeGreaterThan(v1 + 1);
  });
});
