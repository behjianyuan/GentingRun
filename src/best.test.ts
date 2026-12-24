import { expect, test } from 'vitest';
import { poseAt, Recorder } from './best';

test('a recorded run plays back where the car was, and ends', () => {
  const r = new Recorder(); for (let i = 0; i <= 600; i++) r.add(i / 60, { x: i / 3, y: i / 60, z: 0, psi: 3.1 + i / 3000 }); // crosses the ±π seam
  const run = { t: 10, path: r.path }, mid = poseAt(run, 4.5)!;
  expect(r.path.length).toBe(44); expect(mid.x).toBeCloseTo(90, 0); expect(mid.y).toBeCloseTo(4.5, 1); expect(mid.psi).toBeCloseTo(3.19, 2); expect(mid.pitch).toBeCloseTo(Math.atan(1 / 20), 2);
  expect(poseAt(run, 10.5)).toBeNull(); expect(poseAt(run, -1)).toBeNull();
});
