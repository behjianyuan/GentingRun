import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Car } from './car';
import { CARS } from './cars';
import { Path, plazaAt } from './path';
import { KINDS, LANE, Level, LEVELS, overlap, Stream, Traffic } from './traffic';

const data = JSON.parse(readFileSync('public/data/route.json', 'utf8')), up = new Path(data.up, data.step), down = new Path(data.down, data.step), G = data.toll * data.step; up.plaza = plazaAt(G);
/** Overlapping pairs, measured along and across the road. */
const clashes = (s: Stream) => { let n = 0; s.list.forEach((a, i) => s.list.forEach((b, j) => { if (j <= i) return; const p = KINDS[a.kind], q = KINDS[b.kind]; if (Math.abs(a.s - b.s) < (p.l + q.l) / 2 - 0.15 && Math.abs(a.lat - b.lat) < (p.w + q.w) / 2 - 0.1) n++; })); return n; };

describe('traffic', () => {
  it.each(['light', 'normal', 'busy'] as Level[])('%s: flows through the toll and bends without vehicles touching', (level) => {
    const s = new Stream(up, 1, 5, G), gap = LEVELS[level]; let bad = 0, island = 0, through = 0, still = 0; const seen = new Set<object>(); s.fill(G - 250, gap);
    for (let t = 0; t < 420; t += 1 / 30) {
      s.update(1 / 30, G - 250, gap); bad += clashes(s);
      for (const e of s.list) { const k = KINDS[e.kind], pl = up.plaza!; if (e.s + k.l / 2 > pl.from && e.s - k.l / 2 < pl.to && Math.abs(e.lat - up.laneCentre(e.lat)) > (pl.clear - k.w) / 2 + 0.12) island++; if (e.s > G + 15 && e.wait > 0) seen.add(e); if (e.v < 0.2 && Math.abs(e.s - G) > 160) still++; }
    }
    through = seen.size; expect({ bad, island }).toEqual({ bad: 0, island: 0 }); expect(through).toBeGreaterThan(level === 'light' ? 12 : 30); expect(still / 420 / 30).toBeLessThan(1);
  });
  it('comes down the other side at sensible speeds', () => {
    const s = new Stream(down, -1, 9); s.fill(5000, LEVELS.busy); let bad = 0, top = 0, sum = 0, n = 0;
    for (let t = 0; t < 200; t += 1 / 30) { s.update(1 / 30, 5000 + t * -4 + 800, LEVELS.busy); bad += clashes(s); for (const e of s.list) { top = Math.max(top, e.v); sum += e.v; n++; } }
    expect(bad).toBe(0); expect(top).toBeLessThan(23); expect(sum / n).toBeGreaterThan(7);
  });
  it('gets everyone past a car stopped on the road', () => {
    for (const seed of [3, 4, 5]) for (const at of [6000, 7600, 12000]) {
      const s = new Stream(up, 1, seed, G); s.fill(at, LEVELS.normal); s.clearNear(at, 40); const behind = s.list.filter((e) => e.s < at); let bad = 0;
      for (let t = 0; t < 120; t += 1 / 30) { s.player = { s: at, lat: -LANE, v: 0, l: 4.5, w: 1.8 }; s.update(1 / 30, at, LEVELS.normal); bad += clashes(s); }
      expect(behind.length).toBeGreaterThan(0); expect({ seed, at, left: behind.filter((e) => e.s < at + 10).length, bad }).toEqual({ seed, at, left: 0, bad: 0 });
    }
  });
  it('pushes apart on contact and shares the blow by weight', () => {
    const run = (kind: number) => { const t = new Traffic(up, down, G), c = new Car(up, CARS[0]); c.place(6000, -LANE); t.reset(c); t.up.list.length = 0; t.up.fill(6000, 60); const e = t.up.list[0]; t.up.list.length = 0; Object.assign(e, { kind, s: 6008, lat: -LANE, to: -LANE, v: 0 }); t.up.list.push(e); c.vx = 9; let hit = 0; for (let i = 0; i < 60; i++) { c.update(1 / 60, { steer: 0, throttle: 0, brake: 0 }); t.update(1 / 60, c); hit = Math.max(hit, c.impact); } return { hit, over: overlap(c, e), v: c.vx }; };
    const car = run(0), bus = run(4); expect(car.hit).toBeGreaterThan(4); expect(car.over?.depth ?? 0).toBeLessThan(0.05); expect(bus.v).toBeLessThan(car.v);
  });
});
