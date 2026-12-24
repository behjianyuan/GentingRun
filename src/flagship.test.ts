import { expect, test } from 'vitest';
import { CARS } from './cars';
import { flagSeats, flagship, FLAGSHIPS } from './flagship';
import { cockpitOf } from './cockpit';

test('the flagship cockpits belong to real cars, and every other car is left alone', () => {
  for (const id of FLAGSHIPS) expect(CARS.some((c) => c.id === id), id).toBe(true);
  for (const c of CARS.filter((c) => !FLAGSHIPS.includes(c.id))) { expect(flagSeats(c, 0, 0.5)).toBeUndefined(); expect(flagship(c, cockpitOf(c.id), 0, 1, 0.6, null!, () => 0)).toBeUndefined(); }
});
