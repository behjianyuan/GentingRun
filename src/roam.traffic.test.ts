import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { autopilot, Car } from './car';
import { CARS } from './cars';
import { Network } from './network';
import { plazaAt } from './path';
import { Traffic } from './traffic';

const data = JSON.parse(readFileSync('public/data/route.json', 'utf8')), net = new Network(data), { up, down } = net, G = data.toll * data.step; up.plaza = plazaAt(G);
it('a careful driver gets from the hilltop to the bottom in traffic without touching anyone', () => {
  const c = new Car(down, CARS[1], net), t = new Traffic(up, down, G, net); c.place(down.length - 70, undefined, -1); t.set('normal', c); let time = 0, hits = 0; const where: number[] = [];
  while (c.path === down && c.s > 2400 && time < 4500) { c.update(1 / 60, autopilot(c, 4.2, 22, t.ahead(c), -1)); t.update(1 / 60, c); if (c.impact > 0.5) { hits++; where.push(Math.round(c.s)); } time += 1 / 60; }
  expect({ hits, where: where.slice(0, 8), done: c.s <= 2400 }).toEqual({ hits: 0, where: [], done: true });
}, 60000);
it('vehicles carry on round the top instead of vanishing', () => {
  const c = new Car(up, CARS[0], net), t = new Traffic(up, down, G, net); c.place(up.length - 60); t.set('busy', c); const was = new Set(t.up.list); let over = 0, top = 0; for (let i = 0; i < 60 * 90; i++) { t.update(1 / 60, c); for (const e of t.down.list) if (was.has(e)) { over++; was.delete(e); } top = Math.max(top, ...t.down.list.filter((e) => e.s < 70).map((e) => e.v)); } expect(over).toBeGreaterThan(3); expect(top).toBeLessThan(17); // the roads now meet on a broad roundabout corner, not a tight turning loop
});
it('oncoming drivers brake for a car on the wrong side', () => {
  const c = new Car(down, CARS[0], net), t = new Traffic(up, down, G, net); c.place(8000, 2.15); t.set('normal', c); t.down.list.forEach((e) => { e.lat = e.to = -2.15; }); let worst = 0; for (let i = 0; i < 60 * 25; i++) { c.vx = 0; t.update(1 / 60, c); worst = Math.max(worst, c.impact); c.impact = 0; } expect(worst).toBeLessThan(1);
});
