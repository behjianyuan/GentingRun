import { expect, test } from 'vitest';
import { CARS } from './cars';
import { COCKPITS, cockpitKey } from './cockpit';

test('every car has its own cockpit drawn, and no entry is left unused', () => {
  const keys = new Set(CARS.map((c) => cockpitKey(c.id)));
  for (const k of keys) expect(COCKPITS[k], k).toBeDefined();
  expect(Object.keys(COCKPITS).sort()).toEqual([...keys].sort());
  // No two cockpits are the same.
  const seen = Object.values(COCKPITS).map((c) => JSON.stringify(c));
  expect(new Set(seen).size).toBe(seen.length);
});
