import { expect, test } from 'vitest';
import { CARS } from './cars';
import { CUSTOM } from './carModel';
import { CENTRES, CLUSTERS, COCKPITS, cockpitKey, cockpitOf } from './cockpit';

/** Every car but those that build their own cockpit outright. */
const TABLED = CARS.filter((c) => !CUSTOM[c.id]);

test('every car has its own cockpit drawn, and no entry is left unused', () => {
  const keys = new Set(TABLED.map((c) => cockpitKey(c.id)));
  for (const k of keys) expect(COCKPITS[k], k).toBeDefined();
  expect(Object.keys(COCKPITS).sort()).toEqual([...keys].sort());
  // No two cockpits are the same.
  const seen = Object.values(COCKPITS).map((c) => JSON.stringify(c));
  expect(new Set(seen).size).toBe(seen.length);
});

test('every dashboard has its own outline that stays inside the car, and a hood wherever instruments sit under one', () => {
  for (const c of TABLED) { const k = cockpitOf(c.id);
    expect(COCKPITS[cockpitKey(c.id)].dash?.line, c.id).toBeDefined();
    for (const l of [k.dash.line, ...(k.stack ? [k.stack.line] : [])]) for (const [u, v] of l) { expect(u, c.id).toBeGreaterThanOrEqual(-0.3); expect(u, c.id).toBeLessThanOrEqual(0.15); expect(v, c.id).toBeGreaterThanOrEqual(-0.04); expect(v, c.id).toBeLessThanOrEqual(0.6); }
    for (const [u] of k.dash.line) expect(u, c.id).toBeLessThanOrEqual(0.05); // clear of the steering wheel
    if (k.cluster === 'dials' || k.cluster === 'panel') { expect(k.hood, c.id).toBeDefined(); expect(k.hood!.h, c.id).toBeLessThanOrEqual(0.14); }
  }
});

test('every cockpit has its own instruments and centre screen drawn, and none is drawn for a car that has none', () => {
  const keys = Object.keys(COCKPITS), has = (what: 'cluster' | 'screen') => keys.filter((k) => (what === 'cluster' ? cockpitOf(k).cluster : cockpitOf(k).screen.kind) !== 'none').sort();
  expect(Object.keys(CLUSTERS).sort()).toEqual(has('cluster'));
  expect(Object.keys(CENTRES).sort()).toEqual(has('screen'));
});
