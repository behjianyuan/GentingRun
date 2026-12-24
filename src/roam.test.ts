import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { autopilot, Car } from './car';
import { CARS } from './cars';
import { Network } from './network';
import { angDiff, plazaAt } from './path';
import { TollGate } from './toll';

const data = JSON.parse(readFileSync('public/data/route.json', 'utf8')), net = new Network(data), { up, down, foot } = net, G = data.toll * data.step; up.plaza = plazaAt(G);
const D = 1 / 60;

describe('the loop', () => {
  it('joins the roads end to end without a step or a kink', () => {
    for (const [p, end] of [[up, 1], [up, 0], [down, 1], [down, 0]] as const) {
      const a = p.at(end ? p.length : 0), q = net.resolve(p, end ? p.length + 0.01 : -0.01), b = q.path.at(q.s), turn = angDiff(a.psi, b.psi + (q.rev ? Math.PI : 0));
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.1); expect(Math.abs(a.y - b.y)).toBeLessThan(0.1); expect(Math.abs(turn)).toBeLessThan(0.35);
    }
    expect(Math.max(...Array.from(foot.grade, Math.abs))).toBeLessThan(0.15); // the ramp from the highway up to Genting Sempah is steep expect(Math.max(...Array.from(down.grade.slice(4714), Math.abs))).toBeLessThan(0.15);
  });
  it.each([CARS[0], CARS[1]])('$name drives all the way down, round the bottom and up again without touching anything', (spec) => {
    const c = new Car(down, spec, net), g = new TollGate(G); c.place(down.length - 70, undefined, -1); g.reset(up.length); let t = 0, hits = 0, paid = 0; const seen = new Set([c.path]);
    while (t < 6000 && !(c.path === up && c.s > G + 200)) { const was = g.paid; g.update(c, D); if (g.paid && !was) paid++; c.update(D, autopilot(c, 4.2, 22, undefined, c.path === down ? -1 : 1)); if (c.impact > 0.5) hits++; seen.add(c.path); t += D; }
    expect({ hits, roads: seen.size, there: c.path === up && c.s > G, paid }).toEqual({ hits: 0, roads: 3, there: true, paid: 1 });
  });
  it('goes round the top loop onto the road down', () => {
    const c = new Car(up, CARS[2], net); c.place(up.length - 200); let hits = 0; for (let t = 0; t < 60 && !(c.path === down && c.s < down.length - 200); t += D) { c.update(D, autopilot(c, 4.2, 22, undefined, c.path === down ? -1 : 1)); if (c.impact > 0.5) hits++; }
    expect(c.path).toBe(down); expect(hits).toBe(0);
  });
  it('can be driven the wrong way down the uphill road, through the toll', () => {
    const c = new Car(up, CARS[0], net), g = new TollGate(G); c.place(G + 400, undefined, -1); g.reset(100); let t = 0, hits = 0; while (c.path === up && c.s > 60 && t < 400) { g.update(c, D); c.update(D, autopilot(c, 4.2, 18, undefined, -1)); if (c.impact > 0.5) hits++; t += D; }
    expect(c.s).toBeLessThan(61); expect(hits).toBe(0); expect(g.paid).toBe(false);
  });
});

describe('breaks in the divider', () => {
  it('open often, on level ground, and never at the toll', () => {
    expect(net.openings.length).toBeGreaterThan(15); expect(net.openings.filter((o) => o.painted).length).toBeGreaterThan(3);
    for (const o of net.openings) { expect(o.up[0] > G + 170 || o.up[1] < G - 112).toBe(true); expect(o.down[1] - o.down[0]).toBeGreaterThan(40); }
  });
  it('let every car cross and turn round, both ways', () => {
    for (const o of net.openings) for (const [from, to, dir] of [[up, down, 1], [down, up, -1]] as const) {
      const w = from === up ? o.up : o.down, c = new Car(from, CARS[0], net); c.place(dir > 0 ? w[0] + o.taper + 2 : w[1] - o.taper - 2, 1.5 * dir, dir); let t = 0, hit = 0, jump = 0; c.vx = 4;
      // Full lock to the right until facing the other way, backing up if the turn runs out of room.
      let back = false, px = c.x, pz = c.z, py = c.y; const done = () => c.path === to && c.dir === -dir && Math.abs(c.lat) < 4.4;
      while (!done() && t < 60) { if (!back && Math.abs(c.vx) < 0.3 && t > 1.5) back = true; else if (back && t % 3 < D) back = false; c.update(D, back ? { throttle: 0, brake: 0.6, steer: -1 } : { throttle: c.vx < 4 ? 0.7 : 0, brake: 0, steer: 1 }); hit = Math.max(hit, c.impact); jump = Math.max(jump, Math.hypot(c.x - px, c.z - pz, c.y - py)); px = c.x; pz = c.z; py = c.y; t += D; }
      expect({ at: w[0], road: c.path === to, dir: c.dir }).toEqual({ at: w[0], road: true, dir: -dir }); expect(jump).toBeLessThan(0.45); expect(hit).toBeLessThan(6);
    }
  });
  it('stay shut everywhere else', () => {
    for (let s = 150; s < 13000; s += 170) { if (net.openings.some((o) => s > o.up[0] - 60 && s < o.up[1] + 5) || Math.abs(s - G) < 220) continue; const c = new Car(up, CARS[0], net); c.place(s, 1.8); c.vx = 9; for (let t = 0; t < 1.6; t += D) c.update(D, { throttle: 0.5, brake: 0, steer: 0.7 }); expect(c.path).toBe(up); expect(c.lat).toBeLessThan(5.2); }
  });
  it('stop a car that hits the nose, then let it get away', () => {
    for (const o of net.openings) { const c = new Car(up, CARS[0], net), b = o.up[1] - o.taper - 14, q = up.at(b), e = down.track(q.x, q.z, o.down[1] - o.taper - 14); c.place(b, 1); const L = Math.abs(e.lat) / 2; c.x -= Math.sin(q.psi) * (L - 1); c.z += Math.cos(q.psi) * (L - 1); c.vx = 16; let hit = 0, step = 0, x = c.x, z = c.z; for (let t = 0; t < 3; t += D) { c.update(D, { throttle: 0.3, brake: 0, steer: 0 }); hit = Math.max(hit, c.impact); step = Math.max(step, Math.hypot(c.x - x, c.z - z)); x = c.x; z = c.z; } expect(hit).toBeGreaterThan(2); expect(step).toBeLessThan(0.5); const s = c.s; for (let t = 0; t < 9; t += D) c.update(D, { throttle: 0, brake: 0.8, steer: 0 }); expect(Math.abs(c.s - s)).toBeGreaterThan(5); }
  });
});
