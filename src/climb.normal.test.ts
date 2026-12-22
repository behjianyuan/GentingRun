import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { autopilot, Car } from './car';
import { CARS } from './cars';
import { Path, plazaAt } from './path';
import { TollGate } from './toll';
import { Level, Traffic } from './traffic';

const data = JSON.parse(readFileSync('public/data/route.json', 'utf8')), up = new Path(data.up, data.step), down = new Path(data.down, data.step), G = data.toll * data.step; up.plaza = plazaAt(G);
describe('climbing in traffic', () => {
  it.each(['normal'] as Level[])('%s: a careful driver reaches the top without touching anyone', (level) => {
    const c = new Car(up, CARS[1]), gate = new TollGate(G), t = new Traffic(up, down, G); c.place(40); gate.reset(40); t.set(level, c); let time = 0, hits = 0; const where: number[] = [];
    while (c.s < up.length - 45 && time < 4500) { gate.update(c, 1 / 60); c.update(1 / 60, autopilot(c, 4.2, 22, t.ahead(c))); t.update(1 / 60, c); if (c.impact > 0.5) { hits++; where.push(Math.round(c.s)); } time += 1 / 60; }
    expect({ hits, where: where.slice(0, 8), done: c.s > up.length - 46 }).toEqual({ hits: 0, where: [], done: true }); expect(time / 60).toBeLessThan(45);
  }, 60000);
});
