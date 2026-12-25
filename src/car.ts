import { CARS, CarSpec, chassisOf, driveline, torque, tyreRadius } from './cars';
import { Network } from './network';
import { angDiff, clamp, Path, ROAD_HALF } from './path';

/** Angle to the road ignoring which way the car faces, from -90 to 90 degrees. */
const fold = (e: number) => (e > Math.PI / 2 ? e - Math.PI : e < -Math.PI / 2 ? e + Math.PI : e);

export interface Controls { throttle: number; brake: number; steer: number } // steer: -1 left .. 1 right
export { ROAD_HALF };
export const BARRIER = ROAD_HALF + 0.75;

const G = 9.81;
export const IDLE = 800;
/** Brakes can lock the wheels of any car on a dry road: full pedal asks for more than the tyres hold, and anti-lock braking keeps them at their grip. */
const PEDAL = 1.5;
/** Published kerb weights leave the driver out; published 0-100 km/h times do not. */
const DRIVER = 75;
/** A tyre holds about a fifth more force along its length than across it: peak μx 1.21 against μy 0.99 for the 205/60R15 in Pacejka's Tyre and Vehicle Dynamics. */
const LONG = 1.2;
/** Anti-lock brakes cycle the tyre around its peak and average about nine tenths of it (UN R13-H asks for at least 0.75); traction control, which only has to trim the engine, stays closer. */
const ABS = 0.9, TC = 0.95;
/** The wheel slip anti-lock brakes hold: brake force peaks between 10% and 20%. */
const KAPPA = 0.12;
/** Air density in kg/m³ at a height in metres, International Standard Atmosphere: ρ = 1.225 (1 − 2.25577e-5 h)^4.25588. */
const air = (h: number) => 1.225 * (1 - 2.25577e-5 * clamp(h, 0, 5000)) ** 4.25588;
/** Power an unblown petrol engine keeps at a height, SAE J1349: rated = CF × observed, CF = 1.18 (p0/p) √(T/T0) − 0.18. */
const thin = (h: number) => { const k = 1 - 2.25577e-5 * clamp(h, 0, 5000); return 1 / (1.18 * k ** -5.25588 * Math.sqrt(k) - 0.18); };

/** Full lock follows from the published turning radius, measured at the outer front wheel. */
const fullLock = (c: CarSpec) => Math.atan(c.wb / (Math.sqrt(c.turn ** 2 - c.wb ** 2) - c.track[0] / 2));
/** Newtons the wings press the car down with at a speed, fully closed: nothing for a road car. Lift equation, F = ½ρ·Cl·A·v² at sea level, with cl standing for Cl·A in m². It grows with the square of speed, and so does the grip it adds. */
const press = (c: CarSpec, v: number) => 0.5 * 1.225 * (c.aero?.cl ?? 0) * v * v;
/** What the car weighs on the road. Published kerb weights leave the driver out, except a racing car's, which is weighed with the driver aboard. */
const laden = (c: CarSpec) => c.kg + (c.aero ? 0 : DRIVER);
/** A driver model, not a force: a key is on or off, so this stands in for the hands of a driver who winds on no more lock than the tyres can use, as speed-sensitive steering also does. The most the keys can steer: all of it when slow, at speed only what the tyres can use, so a held key corners at the grip limit instead of far past it. */
const maxLock = (c: CarSpec, v: number) => Math.min(fullLock(c), Math.atan((c.wb * chassisOf(c).mu * (G + press(c, v) / laden(c)) * 1.05) / Math.max(1, v * v)) + 0.035); // ponytail: the 1.05 and the 0.035 rad of slip are set by hand so a held key corners at the limit; the real figure is the tyre's peak slip angle, which varies with load

/** Dynamic bicycle model: tyre slip, weight transfer, hill gravity and an automatic gearbox. */
export class Car {
  x = 0; y = 0; z = 0; psi = 0; vx = 0; vy = 0; r = 0;
  s = 0; lat = 0; grade = 0; steer = 0; ax = 0; ay = 0;
  /** Share of its dry grip the road gives: below 1 in the wet. */ grip = 1;
  /** The driver picks the gears of a geared box (shiftBy); it still drops to first when the car stops. */ manual = false;
  /** True where there are gears to pick: not a CVT or a single-speed electric drive. */
  get geared() { return this.spec.box === 'auto' || this.spec.box === 'dct'; }
  /** One gear up or down by hand. Refused between gears, past either end, or where the lower gear would over-rev the engine. */
  shiftBy(d: 1 | -1) {
    const c = this.spec, to = this.gear + d, revs = (Math.abs(this.vx) / this.rw) * 9.549 * (c.gears[to - 1] ?? 0) * c.final;
    if (!this.manual || !this.geared || this.reverse || this.shift > 0 || to < 1 || to > c.gears.length || revs > c.redline + 300) return false;
    this.gear = to; this.sinceShift = 0; this.shift = c.shift ?? (c.box === 'dct' ? 0.08 : 0.22); return true;
  }
  gear = 1; rpm = IDLE; reverse = false; slip = 0; throttle = 0; braking = false; impact = 0; private tail = 0;
  /** Distance of a closed toll barrier, if there is one ahead. */
  gate: number | null = null;
  private shift = 0; private sinceShift = 9;
  /** What the gearbox believes the driver wants: it follows the pedal up at once but lets go slowly, so a lift for a bend does not send the revs down and back up again. */
  private demand = 0;
  /** The pedal a moment ago, and the seconds since it last went further down. */
  private foot = 0; private settled = 9;
  /** Turbo boost, 0 to 1, and a hybrid's battery charge, 0 to 1. */
  private boost = 0; soc = 0.7;
  /** Active wings: 1 closed for bends and braking, 0 open for a straight. */
  private wing = 1;
  /** True while the gearbox is between gears and the engine is not pulling. */
  get shifting() { return this.shift > 0; }
  /** Top speed in m/s: the published figure, or where power meets drag if none is published. */
  /** Loaded tyres roll slightly smaller than their printed size. */
  readonly rw: number; readonly vmax: number; private cda: number; private ch: ReturnType<typeof chassisOf>;
  constructor(public path: Path, readonly spec: CarSpec = CARS[0], readonly net?: Network) {
    this.rw = tyreRadius(spec.tyre) * 0.97; this.ch = chassisOf(spec);
    // Drag area Cd·A. The published or estimated top speed is a ceiling the car's own limiter holds; whether it gets there is up to power and drag.
    this.cda = (spec.cd ?? (spec.h > 1.55 ? 0.35 : spec.body === 'hatch' ? 0.32 : 0.29)) * (spec.area ?? 0.81 * spec.w * spec.h); const top = spec.top ?? spec.topEst; this.vmax = top ? top / 3.6 : Infinity;
  }

  /** 1 when facing up the road as it is stored, -1 when facing down it. */
  get dir(): 1 | -1 { return Math.cos(angDiff(this.psi, this.path.at(this.s).psi)) < 0 ? -1 : 1; }

  /** Puts the car in the left lane, facing up (1) or down (-1) the road. */
  place(s: number, lat?: number, dir: 1 | -1 = 1) {
    lat ??= -1.8 * dir;
    const pl = this.path.plaza; if (pl && s > pl.from - 25 && s < pl.to + 5) lat = this.path.laneCentre(lat);
    const p = this.path.at(s);
    Object.assign(this, { s, lat, psi: dir > 0 ? p.psi : p.psi + Math.PI, x: p.x - Math.sin(p.psi) * lat, z: p.z + Math.cos(p.psi) * lat, y: p.y, grade: p.grade, vx: 0, vy: 0, r: 0, steer: 0, ax: 0, ay: 0, gear: 1, rpm: IDLE, reverse: false, slip: 0, impact: 0, demand: 0, foot: 0, settled: 9, boost: 0, soc: 0.7, wing: 1 });
  }
  get kmh() { return Math.abs(this.vx) * 3.6; }

  update(dt: number, c: Controls) {
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    this.impact = 0;
    for (let i = 0; i < n; i++) this.step(dt / n, c);
  }

  /** Updates rpm and gear; returns the overall ratio from engine to wheels. */
  private gearbox(dt: number, th: number, br: number) {
    const c = this.spec, wheel = (Math.abs(this.vx) / this.rw) * 9.549, pedal = th; this.sinceShift += dt; this.shift = Math.max(0, this.shift - dt);
    this.settled = pedal > this.foot ? 0 : this.settled + dt; this.foot = pedal;
    // A geared box holds its gear under braking, lets go very slowly when coasting, and forgets once the car has all but stopped.
    const fall = c.box === 'cvt' || c.box === 'ev' ? 1 : br > 0.05 ? 0 : pedal < 0.05 ? 0.08 : 0.28;
    th = this.demand = Math.abs(this.vx) < 2 ? pedal : Math.max(pedal, this.demand - dt * fall);
    if (this.reverse) { this.gear = 1; this.rpm += (clamp(wheel * 13, IDLE, 3500) - this.rpm) * Math.min(1, dt * 8); return 13; }
    if (c.box === 'ev') { // motor drives the wheels directly; the engine note follows demand
      // A hybrid's engine ticks over quietly while the motor does the work, then rises as it joins in; with a flat battery it must run hard from the start.
      const h = c.hybrid, on = h ? Math.max(clamp((this.kmh / h.join - 0.35) / 0.65, 0, 1), 1 - this.soc / 0.12) : 1;
      this.gear = 1; const want = pedal < 0.05 && th < 0.3 ? IDLE : h ? 1100 + th * (300 + on * 2900) + on * Math.abs(this.vx) * 28 : 1300 + th * 2700 + Math.abs(this.vx) * 32; this.rpm += (Math.min(want, c.redline) - this.rpm) * Math.min(1, dt * 2.2); return c.final;
    }
    if (c.box === 'cvt') { // hold the engine where it makes the power being asked for
      this.gear = 1; const want = 1250 + th ** 1.3 * (c.hpRpm - 1250) * clamp(0.5 + Math.abs(this.vx) / 60, 0, 1); // ponytail: a CVT flat out starts near half its rev range and reaches its power revs by about 110 km/h; the shape is typical, the two numbers are not any maker's map
      const ratio = clamp(want / Math.max(wheel * c.final, 1), c.gears[1], c.gears[0]), target = Math.max(wheel * ratio * c.final, IDLE + pedal * 1500);
      this.rpm += (Math.min(target, c.redline) - this.rpm) * Math.min(1, dt * 5); return ratio * c.final;
    }
    const g = c.gears, n = this.gear, now = wheel * g[n - 1] * c.final;
    // Pulling away, the engine revs up against a slipping clutch or converter no faster than its torque can turn its own inertia, dω/dt = T/I. A turbo off boost has less to do it with.
    const floor = IDLE + pedal * 1500 * clamp(1 - now / 3200, 0, 1), cc = parseFloat(c.engine) || 0, flare = now < floor ? ((pedal * torque(c, Math.max(this.rpm, 1500)) * (c.turbo ? Math.min(0.7, (55 * cc) / c.nm) : 1)) / (0.1 + 0.05 * cc)) * 9.549 * dt : Infinity;
    this.rpm += Math.min((clamp(now, floor, c.redline + 50) - this.rpm) * Math.min(1, dt * 14), flare);
    if (this.manual) { if (Math.abs(this.vx) < 0.5) this.gear = 1; } else if (this.sinceShift > (c.shift ? 0.15 : 0.6)) {
      const up = Math.min(c.redline - 250, 1900 + th * (c.redline - 2150) + Math.max(0, this.grade * this.dir) * 9000); // holds low gears on the climb
      const t = c.shift ?? (c.box === 'dct' ? 0.08 : 0.2), down = Math.min(up, 1900 + pedal * (c.redline - 2150)) * 0.86; // going down a gear answers the pedal itself
      if (n < g.length && now > up) { this.gear++; this.sinceShift = 0; this.shift = t; }
      // A pedal takes a moment to reach the floor. Answering it half way down would drop one gear and then lock the box out of the right one, so a box that can kick down first sees where the foot stops
      // (0.06 s is longer than a frame, and the pedal only moves once a frame). An engine about to labour does not wait.
      else if (n > 1 && (now < 1200 || ((now * g[n - 2]) / g[n - 1] < down && (!c.kickdown || pedal >= 1 || this.settled > 0.06)))) {
        // Kickdown: with the pedal floored the box thinks for a moment, then goes straight to the lowest gear that will take the revs.
        let to = n - 1; if (c.kickdown && pedal > 0.85) while (to > 1 && wheel * g[to - 2] * c.final < down) to--;
        this.shift = n - to > 1 ? c.kickdown! : t; this.gear = to; this.sinceShift = 0;
      }
    }
    return g[this.gear - 1] * c.final;
  }

  private step(dt: number, c: Controls) {
    const { wb: L, rwd, awd, aero } = this.spec, M = laden(this.spec), eff = driveline(this.spec), { stiff, sens, rack, cg: H } = this.ch, MU = this.ch.mu * this.grip, A = L * (1 - this.ch.front), B = L - A, IZ = M * this.ch.yaw;
    let th = clamp(c.throttle, 0, 1), br = clamp(c.brake, 0, 1);
    if (br > 0.1 && th < 0.1 && this.vx < 0.4) this.reverse = true;
    if (th > 0.1 && this.vx > -0.4) this.reverse = false;
    if (this.reverse) [th, br] = [br * 0.6, th];
    this.throttle = th; this.braking = br > 0.05;

    // Steering: road wheels move at a finite rate and full lock is only available slowly.
    const v = Math.abs(this.vx), lock = maxLock(this.spec, v);
    // Active wings lie flat when the car runs straight on the power, for half the downforce and the drag its top speed implies; a bend, a lift or the brakes closes them.
    if (aero) this.wing += clamp((br > 0.05 || th < 0.5 || Math.abs(c.steer) > 0.15 || Math.abs(this.ay) > 4 ? 1 : 0) - this.wing, -dt / 0.4, dt / 0.2);
    // down: what the wings press with. hold: the hardest the tyres can turn or slow the car with it, in m/s².
    const down = press(this.spec, v) * (0.5 + 0.5 * this.wing), hold = MU * (G + down / M);
    const swing = Math.min(rack, lock / 0.2); // at speed the wheel takes a fifth of a second to wind on, as quick hands do, not an instant
    this.steer += clamp(c.steer * lock * (1 - this.tail) - this.steer, -swing * dt, swing * dt); // the keys lose their steering while the tail is sliding, as if the driver were catching it
    // Understeer control, the other half of electronic stability control (ESC): with the wheel held hard over and the tyres already at their limit,
    // the car is being asked to turn tighter than it can at this speed. It eases the power off and brakes, so the bend tightens.
    const scrub = v > 6 ? clamp((Math.abs(c.steer) - 0.8) / 0.2, 0, 1) * clamp(((v * Math.abs(this.r)) / hold - 0.55) / 0.15, 0, 1) * clamp((0.45 * fullLock(this.spec)) / lock - 1, 0, 1) : 0; th *= 1 - scrub; this.throttle = th;

    const ratio = this.gearbox(dt, th, br), cosG = 1 / Math.hypot(1, this.grade), sinG = this.grade * cosG;
    const along = Math.cos(angDiff(this.psi, this.path.at(this.s).psi));
    const W = M * G * cosG, shiftW = (M * (this.ax + G * sinG * along) * H) / L, load = W + down; // ΔFz = m·ax·h/L
    const rho = air(this.y), na = thin(this.y), breath = this.spec.box === 'ev' && !this.spec.hybrid ? 1 : /turbo/.test(this.spec.engine) ? 1 - (1 - na) / 3 : na; // ponytail: a turbo's wastegate holds its boost, so it is taken to lose a third of what an unblown engine loses; no maker publishes the curve
    const litres = parseFloat(this.spec.engine) || 0, MUX = MU * LONG;
    const Fzf = Math.max(800, (load * B) / L - shiftW), Fzr = Math.max(800, (load * A) / L + shiftW);

    // Below the converter's coupling speed the engine sits higher in its rev range than the wheels alone would allow.
    const engine = this.spec.box === 'ev' ? v / this.rw * 9.549 * ratio : Math.max(this.rpm, 1500);
    // An unblown engine answers the pedal at once and builds with its revs. A turbo off boost has only what its size would make unblown, about 55 Nm a litre at these revs,
    // so a small engine tuned hard has the deepest hole and the biggest surge. Boost takes its `turbo` seconds to arrive and does nearly all its work at the end, so it lands as a kick.
    const { turbo, hybrid } = this.spec; let puff = breath, gain = eff, hp = this.spec.hp;
    if (this.spec.box !== 'ev') {
      if (turbo) {
        const spool = dt / (turbo * (this.rpm < this.spec.nmFrom + 800 ? 1.7 : 1)); if (this.shift <= 0) this.boost += clamp(th - this.boost, -spool, spool); // no exhaust to spin it while the gearbox is between gears
        const off = Math.min(0.7, (55 * litres) / this.spec.nm); puff *= off + (1 - off) * Math.min(1, this.boost / Math.max(th, 0.05)) ** 3;
      }
      // Pulling away. What a slipping converter takes from the engine grows with the square of engine speed (its K-factor), and a launch clutch is closed by the same law, so little reaches the wheels until the revs are up.
      // A converter also multiplies torque while it slips: about 1.9 times at stall, falling to 1 as the turbine reaches 85% of the engine's speed. A clutch only passes on what the engine makes.
      const slipping = clamp(1 - ((v / this.rw) * 9.549 * ratio) / (0.85 * engine), 0, 1); // ponytail: 1.9 and the 1,500 rpm rise to stall are typical of car converters, not each gearbox's own figures
      if (this.geared && !this.reverse && slipping > 0) puff *= Math.min(1, (this.rpm / (IDLE + 1500 * th)) ** 2) * (/auto/.test(this.spec.boxName) ? 1 + 0.9 * slipping : 1);
    }
    // A hybrid pulls away on its motor, full torque from rest, until the motor meets its power limit. From half the join speed the battery's help fades and the engine carries the car. A flat battery leaves the engine alone.
    if (hybrid) { puff /= breath; gain = eff; hp = Math.min(hybrid.motor, (hybrid.engine * breath * (this.spec.box === 'ev' ? 0.87 : gain) + hybrid.battery * Math.min(1, this.soc / 0.12) * (1 - 0.5 * clamp((v * 3.6) / hybrid.join * 2 - 1, 0, 1))) / gain); }
    let drive = this.shift > 0 || (this.manual && this.geared && !this.reverse && this.rpm >= this.spec.redline) ? 0 : (th * puff * torque(this.spec, engine, hp) * ratio * gain) / this.rw;
    if (this.spec.box === 'cvt' ? ratio / this.spec.final > 1.2 : this.gear <= 2) drive *= this.spec.hold ?? (this.spec.box === 'cvt' ? 0.85 : 1); // ponytail: a calibration against the stopwatch, see CarSpec.hold
    drive *= clamp((this.vmax - this.vx) * 1.2, 0, 1);
    // Engine braking. A petrol engine with the fuel cut is turned against its own friction and its closed throttle: Heywood's motored friction pressure 0.97 + 0.15 n + 0.05 n² bar (n in thousands of rpm) plus about 0.7 bar of pumping,
    // and T = p·Vd/4π. A battery car slows by charging, about a fifth of a g; a hybrid less. Engine drag control (MSR, part of every stability system) stops it short of a fifth of a g, where a low gear at speed would slide the driven wheels.
    const n = this.rpm / 1000, drag = this.spec.box === 'ev' ? (hybrid ? 0.07 : 0.2) * W : ((0.97 + 0.7 + 0.15 * n + 0.05 * n * n) * litres * 7.96 * ratio) / this.rw; // ponytail: regen as a fixed deceleration, not a motor map
    if (th < 0.05 && v > 2) drive -= Math.min(drag, 0.22 * W);
    // Turning parts must be spun up too: each wheel I/r², and the engine or motor through the gears, I·N²/r² (Gillespie's mass factor, written out). A CVT holds its engine at steady revs, so only its wheels count.
    const locked = this.spec.box === 'ev' || (this.geared && this.shift <= 0 && (v / this.rw) * 9.549 * ratio > this.rpm - 60);
    const spin = (4 * 35 * this.rw ** 3) / this.rw ** 2, crank = locked ? ((this.spec.box === 'ev' ? 0.06 : 0.1 + 0.05 * litres) * ratio * ratio) / this.rw ** 2 : 0; // ponytail: wheel inertia 35·r³ (1.1 kg·m² at 0.32 m) and engine inertia 0.1 + 0.05 per litre are typical figures, not these cars' own
    drive -= crank * this.ax * Math.sign(this.vx || 1);
    if (this.reverse) drive = -drive;
    // Anti-lock brakes with cornering brake control (ABS, CBC): they take no more grip than the bend leaves spare, so braking mid-corner slows the car instead of sliding it.
    const spare = Math.sqrt(Math.max(0.1, 1 - (this.ay / hold) ** 2));
    const dir = Math.sign(this.vx) || 0, bf = Math.min(br * (this.spec.pedal ?? PEDAL) * load, load * MUX * spare * ABS);
    if (hybrid) { // the battery drains when the motor asks for more than the engine makes, and fills from spare engine power and from braking
      const P = (Math.max(0, drive) * v) / eff / 1000, Pe = hybrid.engine * 0.7457 * breath * (this.spec.box === 'ev' ? 0.87 : 1), spare = P > Pe ? Pe - P : th > 0.05 ? Math.min(18, (Pe - P) * 0.5) : v > 2 ? 8 : 0;
      this.soc = clamp(this.soc + ((spare + Math.min(hybrid.regen ?? 45, (bf * 0.6 * v) / 1000)) * dt) / hybrid.kJ, 0, 1);
    }
    // Traction control (TCS) on the driven wheels: it holds back power by as much grip as the bend is using.
    const pull = TC * spare;
    const share = awd ? 0.45 : rwd ? 0 : 1; // part of the drive that goes to the front wheels
    // Brake force follows the load on each axle, as electronic brake distribution does: a fixed split overworks the unloaded rear tyres and spins the car when you brake in a bend.
    const nose = Fzf / (Fzf + Fzr);
    // A tyre's force points against the way its tread slides over the road. Anti-lock brakes hold the wheel at a slip of KAPPA along its length; a tyre also running at a slip angle α slides tan α sideways, so only
    // κ/√(κ² + tan²α) of its grip is left to slow the car and the rest holds it sideways (combined slip, Pacejka ch. 4). Running straight that is all of it; at 20 degrees of slip, a third. So braking hard in a slide gives the grip back to steering.
    const sf = v > 0.5 ? Math.abs(Math.tan(Math.atan2(this.vy + A * this.r, v) - this.steer * (this.vx >= 0 ? 1 : -1))) : 0, sr = v > 0.5 ? Math.abs(this.vy - B * this.r) / v : 0, keep = (t: number) => KAPPA / Math.hypot(KAPPA, t);
    // Select-low at the rear: both rear brakes get the pressure the more lightly loaded one can take, so in a bend the rear axle brakes with twice its inside wheel's grip and the tail stays planted.
    const lean = M * Math.abs(this.ay) * H, inner = Math.max(0, Fzr - (2 * (1 - this.ch.split) * lean) / this.spec.track[1]);
    const Fxf = clamp(drive * share - dir * bf * nose, -Fzf * MUX * ABS * keep(sf), Fzf * MUX * pull), Fxr = clamp(drive * (1 - share) - dir * bf * (1 - nose), -inner * MUX * 0.85 * keep(sr), Fzr * MUX * (rwd || awd ? pull : 0.85)); // the rear is kept a step further from its limit, as brake distribution does, so the tail never locks first

    let Fyf = 0, Fyr = 0, af = 0, ar = 0;
    if (v > 0.5) {
      const d = this.vx >= 0 ? 1 : -1;
      af = Math.atan2(this.vy + A * this.r, v) - this.steer * d; ar = Math.atan2(this.vy - B * this.r, v);
      // Magic Formula, Fy = D sin(C atan(B α)) with C = 1.35 (Pacejka), inside the friction ellipse (Fx/Fxmax)² + (Fy/Fymax)² = 1.
      // D is the grip of the axle's two tyres. Each grips a little less for its load the harder it is pressed, μ = μ0 (1 − k (Fz/Fz0 − 1)), and in a bend the body's lean moves dF = share · m·ay·h/track
      // from the inside tyre to the outside one; the outside gains less than the inside loses, so the pair holds μ0 (Fz (1 − k (Fz/2Fz0 − 1)) − 2k dF²/Fz0). That is why nose-heavy and tall cars push wide.
      const tyre = (al: number, Fz: number, Fx: number, dF: number, Fz0: number) => -Math.sqrt(Math.max(0.08, 1 - (Fx / (Fz * MUX)) ** 2)) * MU * (Fz * (1 - sens * (Fz / (2 * Fz0) - 1)) - (2 * sens * Math.min(dF, Fz / 2) ** 2) / Fz0) * Math.sin(1.35 * Math.atan(stiff * al));
      const wide = (this.spec.rear?.w ?? this.spec.tyre.w) / this.spec.tyre.w; // a wider rear tyre is less heavily loaded for its size
      Fyf = tyre(af, Fzf, Fxf, (this.ch.split * lean) / this.spec.track[0], W / 4); Fyr = tyre(ar, Fzr, Fxr, ((1 - this.ch.split) * lean) / this.spec.track[1], (W / 4) * wide);
    }
    this.slip = v > 3 ? clamp((Math.max(Math.abs(af), Math.abs(ar)) - 0.075) * 7, 0, 1) : 0;

    // Electronic stability control (ESC), which every one of these cars has. Its target is the textbook one, r = v·δ / (L (1 + v²/vch²)) held within μg/v, with vch = 20 m/s (van Zanten, SAE 950759): when the tail slides, or the car turns faster than the steering asks,
    // it brakes one wheel to pull the car straight. That costs a little speed.
    const yawMax = hold / Math.max(v, 5), asked = clamp((this.vx * Math.tan(this.steer)) / (L * (1 + 0.0025 * v * v)), -yawMax, yawMax);
    // tail: how far the rear tyres are past their peak, 0 to 1. The further they are, the less turning the car is allowed, down to none.
    const tail = (this.tail = clamp((Math.abs(ar) * stiff) / 1.8 - 1, 0, 1)), over = this.r - asked * (1 - tail) - 2 * ar * tail, arm = this.spec.track[0] / 2;
    const sliding = v > 5 && over * this.r > 0 && (tail > 0 || (Math.abs(over) > 0.1 && Math.abs(ar) > Math.abs(af))); // only ever against the spin, never with it
    const esc = sliding ? clamp(-over * 14 * IZ, -0.7 * load * MU * arm, 0.7 * load * MU * arm) : 0;
    const cs = Math.cos(this.steer), sn = Math.sin(this.steer);
    // Drag F = ½ ρ Cd A v², and rolling resistance of radial car tyres, f = 0.0136 + 0.4e-7 V² with V in km/h (Wong, Theory of Ground Vehicles).
    const resist = 0.5 * rho * (aero ? this.cda + (aero.cd - this.cda) * this.wing : this.cda) * this.vx * v + dir * ((0.0136 + 0.4e-7 * (v * 3.6) ** 2) * load + Math.min(Math.abs(esc) / arm + scrub * 0.3 * W * MU, 0.35 * W)); // the two controls together never brake harder than a third of a g: more would unload the rear tyres and feed the slide
    const ax = (Fxf * cs - Fyf * sn + Fxr - resist - M * G * sinG * along) / (M + spin);
    const ay = (Fyf * cs + Fxf * sn + Fyr) / M;
    let nvx = this.vx + (ax + this.vy * this.r) * dt;
    // Brakes and auto-hold bring the car to rest instead of oscillating around zero.
    if ((br > 0.05 || th < 0.05) && v < 0.6 && !(this.reverse && th > 0)) nvx = 0;
    this.vy += (ay - this.vx * this.r) * dt;
    this.r += ((A * (Fyf * cs + Fxf * sn) - B * Fyr + esc) / IZ) * dt;
    // Below walking pace tyre slip is ill-defined, so blend to pure rolling geometry.
    const k = clamp((6 - v) / 4, 0, 1);
    if (k > 0) { const kr = (this.vx * Math.tan(this.steer)) / L; this.r += (kr - this.r) * k; this.vy += (kr * B - this.vy) * k; }
    this.ax += ((nvx - this.vx) / dt - this.ax) * Math.min(1, dt * 8);
    this.ay += (this.vx * this.r - this.ay) * Math.min(1, dt * 8);
    this.vx = nvx; this.psi += this.r * dt;
    this.x += (this.vx * Math.cos(this.psi) - this.vy * Math.sin(this.psi)) * dt;
    this.z += (this.vx * Math.sin(this.psi) + this.vy * Math.cos(this.psi)) * dt;
    this.contact(dt);
  }

  private contact(dt: number) {
    const t = this.path.track(this.x, this.z, this.s); this.s = t.s; this.lat = t.lat;
    if (this.net && (t.s < 0.01 || t.s > this.path.length - 0.01)) { // rolled off the end of one road onto the next
      const q = this.net.resolve(this.path, t.s < 1 ? -0.5 : this.path.length + 0.5), r = q.path.track(this.x, this.z, q.s);
      if (r.s > 0.2 && r.s < q.path.length - 0.2) { this.path = q.path; this.s = r.s; this.lat = r.lat; }
    }
    let edge = this.path.halfAt(this.s) + 0.75, gap = this.net?.beside(this.path, this.s, this.lat), taper = false, blend = 0, yb = 0;
    if (gap) { // beside a break in the divider: whichever road is nearer is the one the car is on
      const o = gap.other.track(this.x, this.z, gap.at), wide = Math.abs(o.lat) + Math.abs(this.lat);
      if (Math.abs(o.lat) < Math.abs(this.lat)) { const was = this.path; [this.path, gap.at, this.s, this.lat] = [gap.other, this.s, o.s, o.lat]; gap.other = was; }
      edge = gap.open >= 1 ? Infinity : edge + (wide / 2 - edge) * gap.open; taper = gap.open < 1;
      blend = clamp((Math.abs(this.lat) - ROAD_HALF) / Math.max(0.1, wide - 2 * ROAD_HALF), 0, 1); yb = gap.other.at(gap.at).y;
    }
    const p = this.path.at(this.s), e = angDiff(this.psi, p.psi), tilt = fold(e);
    this.y = p.y + (yb - p.y) * blend; this.grade = p.grade;
    const lim = edge - (this.spec.w / 2) * Math.abs(Math.cos(e)) - (this.spec.l / 2 - 0.1) * Math.abs(Math.sin(e)), side = Math.sign(this.lat); let over = Math.abs(this.lat) - lim;
    if (over > 0) {
      if (taper && over > 0.3) { // met the nose of the divider head on: it stops the car, then lets it slide off to one side
        const v = Math.hypot(this.vx, this.vy); if (v > 1) this.impact = Math.max(this.impact, v * 0.6); const k = Math.exp(-dt * 14); this.vx *= k; this.vy *= k; this.r *= k; over = Math.min(over, 3 * dt);
      }
      this.x += Math.sin(p.psi) * side * over; this.z -= Math.cos(p.psi) * side * over; this.lat -= side * over;
      // Split velocity into along-barrier and into-barrier parts.
      let va = this.vx * Math.cos(e) - this.vy * Math.sin(e), vn = this.vx * Math.sin(e) + this.vy * Math.cos(e);
      const hit = vn * side;
      if (hit > 0) {
        this.impact = Math.max(this.impact, hit);
        va -= Math.sign(va) * Math.min(Math.abs(va), hit * 0.45); vn = -0.15 * vn;
        this.r += -this.r * 0.4 - clamp(tilt, -0.5, 0.5) * Math.min(1, hit) * 0.5;
      }
      va -= Math.sign(va) * Math.min(Math.abs(va), 2.5 * dt);
      this.vx = va * Math.cos(e) + vn * Math.sin(e); this.vy = -va * Math.sin(e) + vn * Math.cos(e);
    }
    this.islands(dt, p.psi, e);
    if (this.gate !== null) { const over = this.s + this.spec.l / 2 - this.gate; if (over > 0 && over < 3) { if (this.vx > 0) { this.impact = Math.max(this.impact, this.vx); this.vx = this.vy = this.r = 0; } this.x -= Math.cos(p.psi) * over; this.z -= Math.sin(p.psi) * over; this.s -= over; } }
    // The two ends of the drive are closed off.
    if (!this.net && ((this.s <= 0.5 && this.vx * Math.cos(e) < 0) || (this.s >= this.path.length - 0.5 && this.vx * Math.cos(e) > 0))) { this.vx = this.vy = 0; }
  }

  /** Lane islands at the toll: glance off the sides, stop against the noses. */
  private islands(dt: number, psi: number, e: number) {
    const pl = this.path.plaza, half = this.spec.l / 2; if (!pl || this.s + half < pl.from || this.s - half > pl.to) return;
    const c = this.path.laneCentre(this.lat), off = this.lat - c, side = Math.sign(off), over = Math.abs(off) - (pl.clear - this.spec.w) / 2;
    if (over <= 0) return;
    const up = Math.cos(e) >= 0, nose = up ? this.s + half - pl.from : pl.to - (this.s - half), k = up ? 1 : -1; e = fold(e);
    let push = over;
    if (nose < 1.2 && over > 0.25) { // front corner met the island head: stop, and ease towards the open lane
      if (this.vx > 0) this.impact = Math.max(this.impact, this.vx); this.x -= Math.cos(psi) * nose * k; this.z -= Math.sin(psi) * nose * k; this.s -= nose * k; this.vx = Math.min(0, this.vx); this.r = 0; push = Math.min(over, 1.4 * dt);
    } else { const vn = k * (this.vx * Math.sin(e) + this.vy * Math.cos(e)); if (vn * side > 0) { this.impact = Math.max(this.impact, vn * side); this.vy -= k * vn * Math.cos(e); this.psi -= clamp(e, -0.4, 0.4) * Math.min(1, dt * 10); this.r *= 0.5; } }
    this.x += Math.sin(psi) * side * push; this.z -= Math.cos(psi) * side * push; this.lat -= side * push;
  }
}

/** Simple driver used for the attract mode and for automated full-route tests. */
export function autopilot(car: Car, comfort = 4.2, vmax = 22, ahead?: { gap: number; v: number }, dir: 1 | -1 = 1): Controls {
  const p = car.path, v = Math.max(0, car.vx);
  /** The road at a distance in front, following it onto the next road where they join. */
  const front = (d: number) => { const s = car.s + dir * d, r = car.net?.resolve(p, s), q = r ? r.path.at(r.s) : p.at(s), k = r?.rev ? -dir : dir; return { q, k }; };
  let target = vmax;
  for (let d = 0; d < 130; d += 4) { const k = Math.abs(front(d).q.curv); target = Math.min(target, Math.sqrt(comfort / Math.max(k, 1e-3) + 2 * 1.9 * Math.max(0, d - 6))); }
  if (car.gate !== null && dir > 0 && car.gate > car.s) target = Math.min(target, Math.sqrt(2 * 1.9 * Math.max(0, car.gate - car.s - car.spec.l / 2 - 3)));
  // Keep a safe gap to the vehicle in front, and stay in lane when there is other traffic.
  if (ahead && ahead.gap < 120) target = Math.min(target, ahead.gap < 3 ? 0 : Math.sqrt(ahead.v ** 2 + 2 * 1.9 * Math.max(0, ahead.gap - 3.5 - v * 0.9)));
  const look = 5 + v * 0.55, { q, k } = front(look), near = p.plaza ? clamp((75 - Math.abs(car.s + dir * look - p.plaza.s)) / 45, 0, 1) : 0, lane = k * (ahead ? -2.15 - 0.1 * near : -1.2 - 1.05 * near);
  const dx = q.x - Math.sin(q.psi) * lane - car.x, dz = q.z + Math.cos(q.psi) * lane - car.z;
  const al = angDiff(Math.atan2(dz, dx), car.psi), want = Math.atan((2 * car.spec.wb * Math.sin(al)) / Math.hypot(dx, dz));
  const lock = maxLock(car.spec, v), e = target - v;
  return { steer: clamp(want / lock, -1, 1), throttle: clamp(e * 0.5 + 0.25, 0, 1) * (e > -0.5 ? 1 : 0), brake: clamp(-e * 0.35 - 0.1, 0, 1) * 0.37 }; // a driver's firm everyday braking, about half a g, not the full pedal
}
