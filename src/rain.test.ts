import { expect, test } from 'vitest';
import { Car } from './car';
import { CARS } from './cars';
import { Path } from './path';
import { WEATHER } from './rain';

test('a wet road takes longer to stop on', () => {
  const flat = new Path(Array.from({ length: 500 }, (_, i) => [i * 4, 0, 0]).flat(), 4);
  const stop = (grip: number) => { const c = new Car(flat, CARS[0]); c.grip = grip; c.place(4, 0); c.vx = 80 / 3.6; const s0 = c.s; for (let t = 0; t < 20 && c.vx > 0.3; t += 1 / 60) c.update(1 / 60, { throttle: 0, brake: 1, steer: 0 }); return c.s - s0; };
  const dry = stop(WEATHER.clear.grip), wet = stop(WEATHER.rain.grip);
  expect(dry).toBeGreaterThan(20); expect(wet).toBeGreaterThan(dry * 1.04); // the brakes, not the tyres, set most of a dry stop, so the wet adds metres rather than doubling it
});
