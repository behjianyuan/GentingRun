import * as THREE from 'three';
import { expect, test } from 'vitest';
import { CARS } from './cars';
import { chase } from './chase';

// Screen sizes with the top edge of the car's name and, on touch screens, the dials as [left, top, right, bottom], from style.css.
const line = 20, SCREENS: [number, number, number, number[][]][] = [
  [393, 852, 852 - 20 - 84 - 393 * 0.34 - 4 - line, [[60, 614, 333, 748]]], [852, 393, 393 - 16 - line, [[40, 165, 164, 289], [688, 165, 812, 289]]], // phone upright, and on its side with a dial above each pair of pads
  [1200, 750, 750 - 16 - line, []], [1600, 900, 900 - 16 - line, []],
];
test('behind any car, standing or at 120, the whole car is on screen and clear of its name and the dials', () => {
  for (const id of ['f1-w17', 'myvi', 'mazda3-20-sedan', 'jetour-t2']) for (const [W, H, name, dials] of SCREENS) for (const kmh of [0, 120]) {
    const { l, w, h } = CARS.find((c) => c.id === id)!, v = kmh / 3.6, k = chase(l, h, W / H, v), cam = new THREE.PerspectiveCamera(k.fov, W / H, 0.3, 9000), xs: number[] = [], ys: number[] = [], at = `${id} ${W}x${H} at ${kmh}`;
    cam.position.set(-k.d, k.up, 0); cam.lookAt(k.ahead, k.y, 0); cam.updateMatrixWorld();
    for (const x of [-l / 2, l / 2]) for (const y of [0, h]) for (const z of [-w / 2, w / 2]) { const p = new THREE.Vector3(x, y, z).project(cam); xs.push(((p.x + 1) * W) / 2); ys.push(((1 - p.y) * H) / 2); }
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    expect(x0, at).toBeGreaterThan(0); expect(x1, at).toBeLessThan(W); expect(y0, at).toBeGreaterThan(0); expect(y1, at).toBeLessThan(name);
    for (const [a, b, c, d] of dials) expect(x1 < a || x0 > c || y1 < b || y0 > d, at).toBe(true);
  }
});
