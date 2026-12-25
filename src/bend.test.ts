import { expect, test } from 'vitest';
import { Car } from './car';
import { CARS } from './cars';
import { clamp, Path } from './path';

test('braking hard in the middle of a bend slows the car without spinning it', () => {
  const R = 60, ring = new Path(Array.from({ length: 600 }, (_, i) => [R * Math.cos((i * 4) / R), 0, R * Math.sin((i * 4) / R)]).flat(), 4);
  for (const id of ['s70', 'ativa', 'supra', 'tesla-3']) {
    const c = new Car(ring, CARS.find((q) => q.id === id)!), v = 60 / 3.6; c.place(8, 0); c.vx = v; let th = 0.3, worst = 0;
    for (let t = 0; t < 9; t += 1 / 60) { // five seconds settled in the bend, then the brake pedal to the floor
      const p = ring.at(c.s), steer = clamp(Math.atan2(Math.sin(p.psi - c.psi), Math.cos(p.psi - c.psi)) * 2.5 - c.lat * 0.25, -1, 1); th = clamp(th + (v - c.vx) * 0.02, 0, 1);
      c.update(1 / 60, t < 5 ? { throttle: th, brake: 0, steer } : { throttle: 0, brake: 1, steer });
      if (t >= 5 && c.vx > 8) worst = Math.max(worst, Math.abs(Math.atan2(c.vy, c.vx)) * 57.3); // how far the car points away from where it is going
    }
    expect(worst, id).toBeLessThan(12); expect(c.vx, id).toBeLessThan(1);
  }
});

test('lifting off and swerving at motorway speed does not throw the car sideways', () => {
  const flat = new Path(Array.from({ length: 900 }, (_, i) => [i * 4, 0, 0]).flat(), 4);
  for (const id of ['mazda3-20-sedan', 'mazda3-15-hatch', 'bmw330i', 'supra', 'tesla-3', 'city', 'jetour-t2']) for (const gas of [0, 0.5]) {
    const c = new Car(flat, CARS.find((q) => q.id === id)!); c.place(40, 0); c.vx = 130 / 3.6; let key = 0, worst = 0;
    for (let t = 0; t < 4 && c.impact < 0.3; t += 1 / 60) { // a steering key right for 0.3 s, then left for 0.5 s, ramped as the keyboard ramps it
      const want = t >= 0.5 && t < 0.8 ? 1 : t >= 0.8 && t < 1.3 ? -1 : 0, rate = want === 0 || Math.sign(want) !== Math.sign(key) ? 11 : 6.5; key += clamp(want - key, -rate / 60, rate / 60);
      c.update(1 / 60, { throttle: gas, brake: 0, steer: key }); worst = Math.max(worst, Math.abs(Math.atan2(c.vy, c.vx)) * 57.3);
    }
    expect(worst, `${id} gas ${gas}`).toBeLessThan(6);
  }
});

test('a held steering key still turns the car quickly at speed', () => {
  const flat = new Path(Array.from({ length: 900 }, (_, i) => [i * 4, 0, 0]).flat(), 4);
  for (const [kmh, least] of [[50, 28], [90, 20], [120, 17]]) { // degrees of heading in the first second; the stability fix once cut 120 km/h to 10
    const c = new Car(flat, CARS.find((q) => q.id === 'mazda3-20-sedan')!); c.place(1800, 0); c.vx = kmh / 3.6; const p0 = c.psi; let key = 0;
    for (let t = 0; t < 1 && c.impact < 0.3; t += 1 / 60) { key += clamp(1 - key, -6.5 / 60, 6.5 / 60); c.update(1 / 60, { throttle: 0.3, brake: 0, steer: key }); }
    expect(Math.abs(c.psi - p0) * 57.3, `${kmh} km/h`).toBeGreaterThan(least);
  }
});

test('holding a steering key turns the car through a right angle tightly, without spinning, gas on or off', () => {
  const pad = new Path(Array.from({ length: 900 }, (_, i) => [i * 4, 0, 0]).flat(), 4); pad.halfAt = () => 500; // open ground, no barriers
  for (const id of ['mazda3-20-sedan', 's70', 'supra', 'mx5', 'tesla-3', 'ativa', 'jetour-t2']) for (const [kmh, wide] of [[50, 30], [80, 36], [110, 60]]) for (const gas of [1, 0]) {
    const c = new Car(pad, CARS.find((q) => q.id === id)!); c.place(1800, 0); c.vx = kmh / 3.6; for (let k = 0; k < 240; k++) c.update(1 / 60, { throttle: c.kmh < kmh ? 0.7 : 0.1, brake: 0, steer: 0 }); // settle into the right gear
    const p0 = c.psi, z0 = c.z; let key = 0, t = 0, slide = 0;
    for (; t < 9 && Math.abs(c.psi - p0) < Math.PI / 2; t += 1 / 60) { key += clamp(1 - key, -6.5 / 60, 6.5 / 60); c.update(1 / 60, { throttle: gas, brake: 0, steer: key }); slide = Math.max(slide, Math.abs(Math.atan2(c.vy, c.vx)) * 57.3); }
    // Before understeer control a Mazda 3 with the gas held took 37 m of road to turn at 50 km/h and 84 m at 80; with the gas off at 110 a Supra spun.
    expect(Math.abs(c.z - z0), `${id} ${kmh} gas ${gas} width`).toBeLessThan(wide); expect(slide, `${id} ${kmh} gas ${gas} slide`).toBeLessThan(15);
  }
});

test('full brake and full lock held together: the car slows on a curve, steerable, without going sideways', () => {
  // Brake-in-turn (ISO 7975) taken to both stops. Before brake force followed the tyre's slip direction, braking kept nine tenths of the grip whatever the slip angle: a Saga from 130 km/h ended 43 degrees sideways, from 160 km/h 60.
  const pad = new Path(Array.from({ length: 900 }, (_, i) => [i * 4, 0, 0]).flat(), 4); pad.halfAt = () => 500; // open ground, no barriers
  for (const id of ['saga', 'myvi', 'city', 'alphard', 's70', 'supra', 'tesla-3', 'f1-w17']) for (const kmh of [100, 130, 160]) {
    const c = new Car(pad, CARS.find((q) => q.id === id)!); c.place(1800, 0); c.vx = kmh / 3.6; for (let k = 0; k < 120; k++) c.update(1 / 60, { throttle: c.kmh < kmh ? 0.7 : 0.1, brake: 0, steer: 0 });
    const p0 = c.psi; let key = 0, br = 0, body = 0, rear = 0, t = 0;
    for (; t < 12 && Math.hypot(c.vx, c.vy) > 0.5; t += 1 / 60) { key += clamp(1 - key, -6.5 / 60, 6.5 / 60); br += clamp(1 - br, -1, 3.5 / 60); c.update(1 / 60, { throttle: 0, brake: br, steer: key });
      // Above 25 km/h only: slower than that the car is on full lock, where its middle travels 20 degrees off its heading by geometry alone. The rear axle has no such angle, so it is watched down to 10 km/h.
      if (c.kmh > 25) body = Math.max(body, Math.abs(Math.atan2(c.vy, c.vx)) * 57.3); if (c.kmh > 10) rear = Math.max(rear, Math.abs(Math.atan2(c.vy - c.spec.wb * 0.6 * c.r, c.vx)) * 57.3); }
    expect(body, `${id} ${kmh} body slip`).toBeLessThan(20); expect(rear, `${id} ${kmh} rear slip`).toBeLessThan(20); // about the slip angle at which these tyres grip hardest, 7 degrees for a Supra's and 14 for a Saga's
    expect(Math.abs(c.psi - p0) * 57.3, `${id} ${kmh} heading`).toBeGreaterThan(80); expect(t, `${id} ${kmh} stops`).toBeLessThan(10); // it still turns: more than a right angle before it stops
  }
});
