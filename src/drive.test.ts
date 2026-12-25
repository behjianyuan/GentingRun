import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { autopilot, BARRIER, Car } from './car';
import { CARS } from './cars';
import { GAS } from './input';
import { Path, plazaAt } from './path';
import { rumbleStrips, strikes } from './rumble';
import { TollGate } from './toll';
import { lampLight, layLamps, SPACING } from './lamps';

const data = JSON.parse(readFileSync('public/data/route.json', 'utf8')), up = new Path(data.up, data.step); up.plaza = plazaAt(data.toll * data.step);
const run = (car: Car, secs: number, f: () => { throttle: number; brake: number; steer: number }) => { for (let t = 0; t < secs; t += 1 / 60) car.update(1 / 60, f()); };

describe('route', () => {
  it('matches the real climb', () => {
    expect(up.length).toBeGreaterThan(18000); expect(up.length).toBeLessThan(23000);
    expect(up.y(0)).toBeGreaterThan(600); expect(up.y(0)).toBeLessThan(700);
    expect(up.y(data.gohtong)).toBeGreaterThan(880); expect(up.y(data.gohtong)).toBeLessThan(980);
    expect(Math.max(...up.grade)).toBeLessThan(0.17);
  });
});
const line = (g: number, n = 2500) => new Path(Array.from({ length: n }, (_, i) => [i * 4, i * 4 * g, 0]).flat(), 4);
const flatOut = { throttle: 1, brake: 0, steer: 0 };
describe.each(CARS)('$name $variant', (spec) => {
  it('drives the whole route without hitting a barrier', () => {
    const car = new Car(up, spec); car.place(40); let t = 0, hits = 0;
    while (car.s < up.length - 45 && t < 3600) { car.update(1 / 60, autopilot(car)); t += 1 / 60; if (car.impact > 0.5) hits++; }
    expect(car.s).toBeGreaterThan(up.length - 46); expect(hits).toBe(0);
  });
  it('performs like the published figures', () => {
    const c = new Car(line(0), spec); c.place(4, 0); run(c, 1, () => ({ ...flatOut, brake: 1 })); let t = 0, sprint = 0; /* a timed start: revs and boost built against the brakes, as makers and magazines launch a car */ while (t < 110) { c.update(1 / 60, flatOut); t += 1 / 60; if (!sprint && c.kmh >= 100) sprint = t; }
    const h = new Car(line(0.12), spec); h.place(4, 0); run(h, 25, () => flatOut);
    console.log(`${spec.id.padEnd(16)} 0-100 ${sprint.toFixed(1)} s (published ${spec.sprint ?? '-'}) | top ${c.kmh.toFixed(0)} (published ${spec.top ?? '-'}) | 12% hill ${h.kmh.toFixed(0)} km/h in gear ${h.gear}`);
    const target = spec.sprint ?? spec.sprintEst; if (target) expect(Math.abs(sprint - target)).toBeLessThan(0.5); if (spec.top) expect(Math.abs(c.kmh - spec.top)).toBeLessThan(6);
    expect(h.kmh).toBeLessThan(c.kmh); expect(h.kmh).toBeGreaterThan(60);
  });
  it('stops and coasts like a real car', () => {
    // 100-0 km/h on a dry road: magazines measure 34 to 44 m for family cars and 30 to 36 m for sports cars on summer tyres (auto motor und sport, Car and Driver's 70-0 mph scaled, WapCar).
    const b = new Car(line(0), spec); b.place(4, 0); b.vx = 100 / 3.6; const s0 = b.s; while (b.vx > 0.3) b.update(1 / 60, { throttle: 0, brake: 1, steer: 0 }); expect(b.s - s0).toBeGreaterThan(spec.aero ? 15 : 30); expect(b.s - s0).toBeLessThan(spec.aero ? 25 : 44); // a Formula 1 car, on slicks: 17 to 20 m
    // Coasting at 100 km/h with a breath of throttle, so nothing but air and tyres slows the car: ½ρ·Cd·A·v² + f·m·g comes to 0.025 to 0.05 g for a road car.
    if (spec.box !== 'ev') { const k = new Car(line(0), spec); k.place(4, 0); k.vx = 102 / 3.6; run(k, 1, () => ({ throttle: 0.06, brake: 0, steer: 0 })); const v = k.vx; run(k, 2, () => ({ throttle: 0.06, brake: 0, steer: 0 })); const g = (v - k.vx) / 2 / 9.81; expect(g).toBeGreaterThan(0.01); expect(g).toBeLessThan(0.05); } // the low end is a big engine, whose breath of throttle gives some of it back
  });
});
it('matches instrumented tests of the real cars: quarter mile and steady cornering', () => {
  /** Standing quarter mile from a timed start: seconds and km/h at the line. */
  const quarter = (id: string) => { const c = new Car(line(0), CARS.find((q) => q.id === id)!); c.place(4, 0); run(c, 1, () => ({ ...flatOut, brake: 1 })); const s0 = c.s; let t = 0; while (c.s - s0 < 402.3) { c.update(1 / 60, flatOut); t += 1 / 60; } return { t, kmh: c.kmh }; };
  // Car and Driver (Supra 2020, Civic Type R 2022, Model 3 Performance 2024, Civic 1.5T 2022), Cars.com (330i xDrive 2019), MotorTrend (CX-3 2016). American times leave out the first foot of travel, about 0.3 s.
  for (const [id, secs, trap] of [['supra', 12.3, 182], ['civic-type-r', 13.5, 171], ['tesla-3', 11.0, 201], ['bmw330i', 14.17, 160], ['cx3', 16.6, 134], ['civic-rs', 15.8, 0]] as const) { const q = quarter(id); expect(Math.abs(q.t - secs), id).toBeLessThan(0.7); if (trap) expect(Math.abs(q.kmh - trap), id).toBeLessThan(8); }
  /** The most sideways g the car holds round a 45 m circle, the skidpad of a road test. */
  const R = 45, ring = new Path(Array.from({ length: 600 }, (_, i) => [R * Math.cos((i * 4) / R), 0, R * Math.sin((i * 4) / R)]).flat(), 4);
  const skid = (id: string) => { const r = new Car(ring, CARS.find((q) => q.id === id)!); r.place(8, 0); r.vx = 10; let g = 0; for (let t = 0; t < 60 && Math.abs(r.lat) < 1.5; t += 1 / 60) { const steer = Math.max(-1, Math.min(1, -r.lat * 0.5 - Math.sin(r.psi - ring.at(r.s).psi) * 4)); r.update(1 / 60, { throttle: r.vx < 10 + t * 0.3 ? 0.6 : 0, brake: 0, steer }); g = Math.max(g, (r.vx * r.vx + r.vy * r.vy) / (R + r.lat) / 9.81); } return g; };
  // Car and Driver: 330i 0.94 g, Model 3 Performance 0.92 (Edmunds 0.97), CX-5 Turbo 0.78, Civic Type R 1.02, Supra 1.07; Edmunds: Model Y 0.89.
  for (const [id, g] of [['bmw330i', 0.94], ['tesla-3', 0.95], ['cx5', 0.78], ['civic-type-r', 1.02], ['supra', 1.07], ['tesla-y', 0.89]] as const) expect(Math.abs(skid(id) - g), id).toBeLessThan(0.08);
  for (const c of CARS.filter((q) => !q.aero)) { const g = skid(c.id); expect(g, c.id).toBeGreaterThan(0.68); expect(g, c.id).toBeLessThan(1.15); } // economy tyres on a tall body to track-day tyres on a low one
});
it('each kind of engine pulls away in its own way', () => {
  /** Seconds to 30, 60 and 100 km/h from rest, and the pull in g around 0.3, 1.0 and 1.3 s, with the pedal pressed as the game presses it. */
  const go = (id: string) => { const c = new Car(line(0), CARS.find((q) => q.id === id)!), v: number[] = [0]; c.place(4, 0); while (c.kmh < 100) { c.update(1 / 60, { ...flatOut, throttle: Math.min(1, (v.length / 60) * GAS) }); v.push(c.vx); } const to = (k: number) => v.findIndex((q) => q * 3.6 >= k) / 60, g = (t: number) => (v[Math.round(t * 60) + 6] - v[Math.round(t * 60) - 6]) / 0.2 / 9.81; return { t30: to(30), late: 1 - to(60) / to(100), soft: g(0.3), mid: g(1), hard: g(1.3) }; };
  // A hybrid's motor is at full pull from the first moment. It no longer beats the petrol car to 30 km/h by an eighth: a torque converter nearly doubles the engine's torque at stall, so a petrol automatic
  // leaves the line about as hard as the motor does (Auto Motor und Sport timed the Civic e:HEV at 3.0 s to 50 km/h, half a g). The motor's edge is the first instant, which is what `soft` measures.
  for (const [h, p] of [['civic-ehev', 'civic-rs'], ['hrv', 'mazda3-20-sedan'], ['jetour-t2-phev', 'jetour-t2']]) { const a = go(h), b = go(p); expect(a.t30, h).toBeLessThan(b.t30 * 1.05); if (CARS.find((q) => q.id === p)!.turbo) expect(a.soft, h).toBeGreaterThan(b.soft * 1.5); /* only against a turbo, which is still waiting for boost: an unblown engine on a converter is already at its tyres' limit */ expect(a.soft, h).toBeGreaterThan(a.hard * 0.95); }
  for (const [h, p] of [['civic-ehev', 'civic-rs'], ['hrv', 'mazda3-20-sedan']]) expect(go(h).late, h).toBeGreaterThan(go(p).late); // and then tapers, so more of the run is spent above 60
  // From rest an unblown engine is there almost at once, while a turbo makes the driver wait for it. Less so through a torque converter, which nearly doubles what little the engine makes off boost:
  // that is why big turbo engines are paired with one, and why the limits are looser for those cars than the 0.4 and 0.72 every turbo met while the launch was a made-up factor.
  const conv = (c: (typeof CARS)[number]) => c.box === 'auto' && /auto/.test(c.boxName), petrol = CARS.filter((q) => q.box !== 'ev'); for (const c of petrol) { const a = go(c.id); if (c.turbo) expect(a.soft / a.mid, c.id).toBeLessThan(conv(c) ? 0.78 : 0.45); else expect(a.soft / a.mid, c.id).toBeGreaterThan(0.6); }
  /** Seconds from flooring the pedal at a steady 50 km/h to 80% of the best pull of the next 2.5 s. Second gear is held by hand, so a kickdown pause cannot pass for turbo lag. */
  const stab = (spec: (typeof CARS)[number]) => { const c = new Car(line(0), spec), a: number[] = []; c.place(4, 0); c.vx = 50 / 3.6; c.manual = true; c.gear = c.geared ? 2 : 1; const hold = () => Math.max(0.06, Math.min(1, 0.1 + (50 / 3.6 - c.vx) * 2)); run(c, 8, () => ({ ...flatOut, throttle: hold() })); const p = hold(); for (let i = 1; i <= 150; i++) { const v = c.vx; c.update(1 / 60, { ...flatOut, throttle: Math.min(1, p + (i / 60) * GAS) }); a.push(c.vx - v); } return (a.findIndex((q) => q >= Math.max(...a) * 0.8) + 1) / 60; };
  for (const c of petrol) if (c.turbo) expect(stab(c), c.id).toBeGreaterThan(0.33); else expect(stab(c), c.id).toBeLessThan(0.15);
  // A turbo is soft, then surges, the big ones hardest; an unblown engine builds gently; a battery car is all there at once.
  for (const c of CARS.filter((q) => q.turbo)) { const a = go(c.id); expect(a.soft, c.id).toBeLessThan(a.hard * (conv(c) ? 0.78 : 0.72)); }
  const surge = (id: string) => { const a = go(id); return a.hard - a.soft; }; for (const big of ['civic-type-r', 'gr-yaris', 'arteon']) /* not the Supra or the 330i: their converters fill the hole, and the rear tyres cap what is left */ for (const small of ['almera', 'ativa', 'city', 'vios']) expect(surge(big), `${big} ${small}`).toBeGreaterThan(surge(small) * 1.5);
  /** Settled at 50 km/h in automatic, then the pedal pressed as the game presses it, as far as `to`: the gear changes of the first 1.5 s, and the seconds to 80% of the best pull of the next 2.5 s. */
  const kick = (id: string, to = 1) => { const c = new Car(line(0), CARS.find((q) => q.id === id)!), a: number[] = [], jumps: number[] = []; c.place(4, 0); c.vx = 50 / 3.6; const hold = () => Math.max(0.06, Math.min(1, 0.1 + (50 / 3.6 - c.vx) * 2)); run(c, 20, () => ({ ...flatOut, throttle: hold() })); const p = hold(); for (let i = 1; i <= 150; i++) { const v = c.vx, g = c.gear; c.update(1 / 60, { ...flatOut, throttle: Math.min(to, p + (i / 60) * GAS) }); a.push(c.vx - v); if (c.gear !== g && i <= 90) jumps.push(c.gear - g); } return { jumps, t80: (a.findIndex((q) => q >= Math.max(...a) * 0.8) + 1) / 60 }; };
  for (const id of ['mazda3-20-sedan', 's70', 'bmw330i']) expect(kick(id).jumps, id).toEqual([-2]);
  const supra = kick('supra').jumps; expect(supra[0]).toBe(-3); expect(supra.filter((j) => j < 0).length).toBe(1); // quick enough to run out of second gear and change up inside the 1.5 s
  expect(kick('civic-type-r').jumps.filter((j) => j < 0).length).toBe(1); // a manual in the real car: the driver takes about 0.4 s and goes straight to the right gear
  expect(kick('mazda3-20-sedan', 0.5).jumps[0]).toBe(-1); // half a pedal still drops a single gear
  expect(kick('mazda3-20-sedan').t80).toBeLessThan(kick('s70').t80 - 0.1); // no turbo to wait for
  const e = go('tesla-3'); expect(e.soft).toBeGreaterThan(0.9); expect(e.soft).toBeGreaterThan(e.hard * 0.97);
});
it('the F1 car corners, brakes and runs far past any road car, and its wings are why', () => {
  const f1 = CARS.find((c) => c.aero)!, supra = CARS.find((c) => c.id === 'supra')!, flat = line(0, 4000);
  /** Steady g on a bend of radius r held at a speed, or 0 if the car leaves its lane. */
  const bend = (spec: typeof f1, kmh: number, r: number) => { const ring = new Path(Array.from({ length: 1200 }, (_, i) => [Math.cos((i * 4) / r) * r, 0, Math.sin((i * 4) / r) * r]).flat(), 4), c = new Car(ring, spec); c.place(8, 0); c.vx = (kmh * 0.75) / 3.6; c.r = c.vx / r; let g = 0; for (let t = 0; t < 5; t += 1 / 60) { /* joins the bend at three quarters of the speed and builds up to it: set down at full speed with its wheels straight, even the F1 car runs 3.5 m wide before its steering catches up */ c.update(1 / 60, { throttle: c.kmh < kmh ? 1 : 0.1, brake: 0, steer: Math.max(-0.8, Math.min(0.8, -c.lat * 0.5 - Math.sin(c.psi - ring.at(c.s).psi) * 4)) }); if (Math.abs(c.lat) > 3) return 0; g = Math.max(g, Math.abs(c.ay) / 9.81); } return g; };
  expect(bend(f1, 200, 120)).toBeGreaterThan(2.4); expect(bend(supra, 200, 120)).toBe(0); // 2.6 g: the road car is off the road at once
  expect(bend({ ...f1, aero: undefined }, 200, 120)).toBe(0); // the same tyres without the wings do not hold it
  const stop = (spec: typeof f1) => { const c = new Car(flat, spec); c.place(4, 0); c.vx = 200 / 3.6; const s = c.s; while (c.vx > 0.3) c.update(1 / 60, { throttle: 0, brake: 1, steer: 0 }); return c.s - s; };
  expect(stop(f1)).toBeLessThan(stop(supra) * 0.55); // about 65 m against 127 m. It was under half while a road car's full pedal meant half a g; with real brakes the Supra stops at 1.2 g
  const c = new Car(flat, f1); c.place(4, 0); run(c, 60, () => flatOut); expect(Math.abs(c.kmh - f1.topEst!)).toBeLessThan(6);
});
describe('toll', () => {
  it('makes the driver stop, takes payment, opens, and lets the car through', () => {
    const c = new Car(up), g = new TollGate(data.toll * data.step); c.place(g.s - 300); g.reset(c.s); let t = 0, stopped = false, hit = 0;
    while (c.s < g.s + 60 && t < 90) { g.update(c, 1 / 60); c.update(1 / 60, autopilot(c)); t += 1 / 60; if (!g.paid && c.kmh < 1) stopped = true; hit = Math.max(hit, c.impact); }
    expect(stopped).toBe(true); expect(g.paid).toBe(true); expect(hit).toBe(0); expect(c.s).toBeGreaterThan(g.s + 59);
  });
  it('blocks a car that does not stop', () => {
    const c = new Car(up), g = new TollGate(data.toll * data.step); c.place(g.s - 40); g.reset(c.s); c.vx = 15; for (let t = 0; t < 2.6; t += 1 / 60) { g.update(c, 1 / 60); c.update(1 / 60, { throttle: 1, brake: 0, steer: 0 }); if (!g.paid) expect(c.s + c.spec.l / 2).toBeLessThan(g.s + 0.1); }
  });
  it.each([-12, -9, -4.5, 0, 0.6, 4.5, 9, 12])('never traps a car that arrives %s m off centre', (lat) => {
    const c = new Car(up), g = new TollGate(data.toll * data.step); c.place(g.s - 24, lat); c.x -= Math.sin(up.at(c.s).psi) * (lat - c.lat); c.z += Math.cos(up.at(c.s).psi) * (lat - c.lat); g.reset(c.s); c.vx = 5;
    let t = 0; while (c.s < g.s + 25 && t < 40) { g.update(c, 1 / 60); const near = g.s - c.s - 2.3, stop = !g.paid && near < 6 && near > 0; const steer = Math.max(-1, Math.min(1, (c.path.laneCentre(c.lat) - c.lat) * 0.5 - Math.sin(c.psi - up.at(c.s).psi) * 4)); c.update(1 / 60, { throttle: !stop && c.kmh < 15 ? 0.6 : 0, brake: stop && c.vx > 0.4 ? 0.7 : 0, steer }); t += 1 / 60; }
    expect(c.s).toBeGreaterThan(g.s + 24);
  });
  it('is skipped when starting beyond it', () => { const g = new TollGate(3000); g.reset(9000); expect(g.paid).toBe(true); });
});
describe('handling', () => {
  it('stops as hard as its tyres allow with the pedal floored, and holds on a hill', () => { // 60-0 km/h took 26 m while full pedal meant half a g; a real car's brakes outdo its tyres, so anti-lock braking stops it at about 1 g, in 14 m
    const c = new Car(line(0, 500)); c.place(4, 0); c.vx = 60 / 3.6; const s = c.s; while (c.vx > 0.3) c.update(1 / 60, { throttle: 0, brake: 1, steer: 0 });
    console.log('60-0 km/h in', (c.s - s).toFixed(0), 'm'); expect(c.s - s).toBeGreaterThan(12); expect(c.s - s).toBeLessThan(17);
    const h = new Car(up); h.place(7000); const h0 = h.s; run(h, 5, () => ({ throttle: 0, brake: 0, steer: 0 })); expect(Math.abs(h.s - h0)).toBeLessThan(0.5);
  });
  it('turns right for positive steering', () => { const c = new Car(line(0, 500)); c.place(4, 0); c.vx = 8; run(c, 0.7, () => ({ throttle: 0, brake: 0, steer: 1 })); expect(c.lat).toBeGreaterThan(0.3); });
  it('runs wide when a hairpin is taken too fast, but stays inside the barriers', () => {
    let i = 20; while (Math.abs(up.curv[i]) < 1 / 18) i++;
    const c = new Car(up); c.place(i * 4 - 30); c.vx = 29; let hit = 0; for (let t = 0; t < 4; t += 1 / 60) { c.update(1 / 60, { throttle: 1, brake: 0, steer: Math.sign(up.curv[i]) }); hit = Math.max(hit, c.impact); expect(Math.abs(c.lat)).toBeLessThan(BARRIER); }
    expect(hit).toBeGreaterThan(0.5);
  });
});
describe('street lamps', () => {
  it('are evenly spaced along the whole road', () => { const l = layLamps(up, up.plaza!.s - 2); expect(l.length).toBeGreaterThan(560); for (let i = 1; i < l.length; i++) expect(l[i].s - l[i - 1].s).toBeCloseTo(SPACING); });
  it('hand the shadow over: strongest underneath, equal half way, gone by the next lamp', () => {
    expect(lampLight(SPACING / 2)).toBeGreaterThan(0.15 * lampLight(0)); expect(lampLight(SPACING)).toBe(0);
    for (let d = 1; d < SPACING; d++) { expect(lampLight(d)).toBeLessThan(lampLight(d - 1) + 1e-9); if (d > SPACING / 2) expect(lampLight(SPACING - d)).toBeGreaterThan(lampLight(d)); }
  });
});
describe('rumble strips', () => {
  const strips = rumbleStrips(data.gohtong * data.step);
  it('sound once per axle per stripe, whatever the speed or frame rate', () => {
    for (const v of [3, 12, 30]) for (const dt of [1 / 144, 1 / 60, 1 / 20]) { let n = 0; for (let s = strips[0] - 20; s < strips[15] + 20; s += v * dt) for (const h of strikes(strips, s, s + v * dt, 2.7, dt)) { n++; expect(h.delay).toBeGreaterThanOrEqual(0); expect(h.delay).toBeLessThanOrEqual(dt + 1e-9); } expect(n).toBe(32); }
  });
  it('stay silent elsewhere and when the car is put back on the road', () => { expect(strikes(strips, 500, 501, 2.7, 0.02)).toEqual([]); expect(strikes(strips, strips[0] - 40, strips[15], 2.7, 0.02)).toEqual([]); });
});
