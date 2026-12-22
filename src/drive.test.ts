import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { autopilot, BARRIER, Car } from './car';
import { CARS } from './cars';
import { Path } from './path';

const data = JSON.parse(readFileSync('public/data/route.json', 'utf8')), up = new Path(data.up, data.step);
const run = (car: Car, secs: number, f: () => { throttle: number; brake: number; steer: number }) => { for (let t = 0; t < secs; t += 1 / 60) car.update(1 / 60, f()); };

describe('route', () => {
  it('matches the real climb', () => {
    expect(up.length).toBeGreaterThan(18000); expect(up.length).toBeLessThan(23000);
    expect(up.y(0)).toBeGreaterThan(600); expect(up.y(0)).toBeLessThan(700);
    expect(up.y(data.gohtong)).toBeGreaterThan(880); expect(up.y(data.gohtong)).toBeLessThan(980);
    expect(Math.max(...up.grade)).toBeLessThan(0.17);
  });
});
const line = (g: number, n = 2500) => new Path(Array.from({ length: n }, (_, i) => [i * 4, i * 4 * g, 0]).flat(), 4);
const flatOut = { throttle: 1, brake: 0, steer: 0 };
describe.each(CARS)('$name $variant', (spec) => {
  it('drives the whole route without hitting a barrier', () => {
    const car = new Car(up, spec); car.place(40); let t = 0, hits = 0;
    while (car.s < up.length - 45 && t < 3600) { car.update(1 / 60, autopilot(car)); t += 1 / 60; if (car.impact > 0.5) hits++; }
    expect(car.s).toBeGreaterThan(up.length - 46); expect(hits).toBe(0);
  });
  it('performs like the published figures', () => {
    const c = new Car(line(0), spec); c.place(4, 0); let t = 0, sprint = 0; while (t < 110) { c.update(1 / 60, flatOut); t += 1 / 60; if (!sprint && c.kmh >= 100) sprint = t; }
    const h = new Car(line(0.12), spec); h.place(4, 0); run(h, 25, () => flatOut);
    console.log(`${spec.id.padEnd(16)} 0-100 ${sprint.toFixed(1)} s (published ${spec.sprint ?? '-'}) | top ${c.kmh.toFixed(0)} (published ${spec.top ?? '-'}) | 12% hill ${h.kmh.toFixed(0)} km/h in gear ${h.gear}`);
    if (spec.sprint) expect(Math.abs(sprint - spec.sprint)).toBeLessThan(0.5); if (spec.top) expect(Math.abs(c.kmh - spec.top)).toBeLessThan(6);
    expect(h.kmh).toBeLessThan(c.kmh); expect(h.kmh).toBeGreaterThan(60);
  });
});
describe('handling', () => {
  it('brakes firmly but short of an emergency stop, and holds on a hill', () => {
    const c = new Car(line(0, 500)); c.place(4, 0); c.vx = 60 / 3.6; const s = c.s; while (c.vx > 0.3) c.update(1 / 60, { throttle: 0, brake: 1, steer: 0 });
    console.log('60-0 km/h in', (c.s - s).toFixed(0), 'm'); expect(c.s - s).toBeGreaterThan(20); expect(c.s - s).toBeLessThan(32);
    const h = new Car(up); h.place(7000); const h0 = h.s; run(h, 5, () => ({ throttle: 0, brake: 0, steer: 0 })); expect(Math.abs(h.s - h0)).toBeLessThan(0.5);
  });
  it('turns right for positive steering', () => { const c = new Car(line(0, 500)); c.place(4, 0); c.vx = 8; run(c, 0.7, () => ({ throttle: 0, brake: 0, steer: 1 })); expect(c.lat).toBeGreaterThan(0.3); });
  it('runs wide when a hairpin is taken too fast, but stays inside the barriers', () => {
    let i = 20; while (Math.abs(up.curv[i]) < 1 / 18) i++;
    const c = new Car(up); c.place(i * 4 - 30); c.vx = 22; let hit = 0; for (let t = 0; t < 4; t += 1 / 60) { c.update(1 / 60, { throttle: 1, brake: 0, steer: Math.sign(up.curv[i]) }); hit = Math.max(hit, c.impact); expect(Math.abs(c.lat)).toBeLessThan(BARRIER); }
    expect(hit).toBeGreaterThan(0.5);
  });
});
