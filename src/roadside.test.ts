import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Ground } from './ground';
import { Path, plazaAt } from './path';
import { CHEV, edgeKinds, PLANTER, RAIL, SEEN, SPLIT, WALL } from './roadside';

it('puts what Street View shows along the climb, and leaves the toll plaza alone', () => {
  const data = JSON.parse(readFileSync('public/data/route.json', 'utf8')), up = new Path(data.up, data.step), S = data.step; up.plaza = plazaAt(data.toll * S);
  const ground = new Ground(data.terrain, new Uint16Array(readFileSync('public/data/terrain.bin').buffer.slice(0)), [up]), dem = (x: number, z: number) => ground.dem(x, z);
  const G = data.gohtong * S, left = edgeKinds(up, dem, -1, { from: 0, chev: G, drop: RAIL, seen: SEEN }), right = edgeKinds(up, dem, 1, { from: SPLIT, chev: G, drop: RAIL, seen: SEEN }), at = (s: number) => Math.round(s / S);
  expect(left[at(2400)]).toBe(WALL); // fern cutting with a stone toe wall
  expect(left[at(12010)]).toBe(CHEV); // hairpin above Gohtong Jaya
  expect(left[at(17200)]).toBe(PLANTER); expect(right[at(17200)]).toBe(PLANTER);
  for (let s = up.plaza.s - 112; s < up.plaza.s + 170; s += S) expect(left[at(s)]).toBe(RAIL);
  for (let s = 0; s < SPLIT; s += S) expect(right[at(s)]).toBe(RAIL);
});
