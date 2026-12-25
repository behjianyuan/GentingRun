import { CARS, CarSpec, chassisOf, torque, tyreRadius } from './cars';
import { Network } from './network';
import { angDiff, clamp, Path, ROAD_HALF } from './path';

/** Angle to the road ignoring which way the car faces, from -90 to 90 degrees. */
const fold = (e: number) => (e > Math.PI / 2 ? e - Math.PI : e < -Math.PI / 2 ? e + Math.PI : e);

export interface Controls { throttle: number; brake: number; steer: number } // steer: -1 left .. 1 right
export { ROAD_HALF };
export const BARRIER = ROAD_HALF + 0.75;

const G = 9.81, CDA = 0.62;
export const IDLE = 800;
/** Full pedal is firm, everyday braking rather than an emergency stop. */
const PEDAL = 0.55;

/** Full lock follows from the published turning radius, measured at the outer front wheel. */
const fullLock = (c: CarSpec) => Math.atan(c.wb / (Math.sqrt(c.turn ** 2 - c.wb ** 2) - c.track[0] / 2));
/** Newtons the wings press the car down with at a speed, fully closed: nothing for a road car. It grows with the square of speed, and so does the grip it adds. */
const press = (c: CarSpec, v: number) => 0.6 * (c.aero?.cl ?? 0) * v * v;
/** The most the keys can steer: all of it when slow, at speed only what the tyres can use, so a held key corners at the grip limit instead of far past it. */
const maxLock = (c: CarSpec, v: number) => Math.min(fullLock(c), Math.atan((c.wb * chassisOf(c).mu * (G + press(c, v) / c.kg) * 1.05) / Math.max(1, v * v)) + 0.035); // the 0.035 is the slip the front tyres need to reach their grip: without it the car cannot use its tyres at speed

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
  readonly rw: number; readonly vmax: number; private cda = CDA; private ch: ReturnType<typeof chassisOf>;
  constructor(public path: Path, readonly spec: CarSpec = CARS[0], readonly net?: Network) {
    this.rw = tyreRadius(spec.tyre) * 0.97; this.ch = chassisOf(spec);
    // A hybrid must hold its top speed on the engine alone, once the battery has nothing left to add.
    const hp = spec.hybrid?.engine ?? spec.hp;
    let v = 20; while (v < 62 && hp * 745.7 * spec.eff > (0.5 * 1.2 * CDA * v * v + 0.013 * spec.kg * G) * v) v += 0.1;
    // Published top speeds imply how slippery the car is: trim drag where the default would fall short.
    const top = spec.top ?? spec.topEst; if (top) { const t = top / 3.6; this.cda = Math.min(CDA, ((hp * 745.7 * spec.eff * 0.93) / t - 0.013 * spec.kg * G) / (0.6 * t * t)); }
    this.vmax = top ? top / 3.6 : Math.min(v, 58);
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
      this.gear = 1; const want = 1250 + th ** 1.3 * (c.hpRpm - 1250) * clamp(0.72 + Math.abs(this.vx) / 70, 0, 1);
      const ratio = clamp(want / Math.max(wheel * c.final, 1), c.gears[1], c.gears[0]), target = Math.max(wheel * ratio * c.final, IDLE + pedal * 1500);
      this.rpm += (Math.min(target, c.redline) - this.rpm) * Math.min(1, dt * 5); return ratio * c.final;
    }
    const g = c.gears, n = this.gear, now = wheel * g[n - 1] * c.final;
    this.rpm += (clamp(now, IDLE + pedal * 1500 * clamp(1 - now / 3200, 0, 1), c.redline + 50) - this.rpm) * Math.min(1, dt * 14);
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
    const { kg: M, wb: L, eff, rwd, awd, aero } = this.spec, { stiff, cg: H, sens, rack } = this.ch, MU = this.ch.mu * this.grip, A = L * (1 - this.ch.front), B = L - A, IZ = M * this.ch.yaw;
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
    // Understeer control, the other half of stability control: with the wheel held hard over and the tyres already at their limit,
    // the car is being asked to turn tighter than it can at this speed. It eases the power off and brakes, so the bend tightens.
    const scrub = v > 6 ? clamp((Math.abs(c.steer) - 0.8) / 0.2, 0, 1) * clamp(((v * Math.abs(this.r)) / hold - 0.55) / 0.15, 0, 1) * clamp((0.45 * fullLock(this.spec)) / lock - 1, 0, 1) : 0; th *= 1 - scrub; this.throttle = th;

    const ratio = this.gearbox(dt, th, br), cosG = 1 / Math.hypot(1, this.grade), sinG = this.grade * cosG;
    const along = Math.cos(angDiff(this.psi, this.path.at(this.s).psi));
    const W = M * G * cosG, shiftW = (M * (this.ax + G * sinG * along) * H) / L, load = W + down;
    const Fzf = Math.max(800, (load * B) / L - shiftW), Fzr = Math.max(800, (load * A) / L + shiftW);

    // Below the converter's coupling speed the engine sits higher in its rev range than the wheels alone would allow.
    const engine = this.spec.box === 'ev' ? v / this.rw * 9.549 * ratio : Math.max(this.rpm, 1500);
    // An unblown engine answers the pedal at once and builds with its revs. A turbo off boost has only what its size would make unblown, about 55 Nm a litre at these revs,
    // so a small engine tuned hard has the deepest hole and the biggest surge. Boost takes its `turbo` seconds to arrive and does nearly all its work at the end, so it lands as a kick.
    const { turbo, hybrid } = this.spec; let puff = 1, gain = eff, hp = this.spec.hp;
    if (this.spec.box !== 'ev') {
      if (turbo) {
        const spool = dt / (turbo * (this.rpm < this.spec.nmFrom + 800 ? 1.7 : 1)); if (this.shift <= 0) this.boost += clamp(th - this.boost, -spool, spool); // no exhaust to spin it while the gearbox is between gears
        const off = Math.min(0.7, (55 * parseFloat(this.spec.engine)) / this.spec.nm); puff = off + (1 - off) * Math.min(1, this.boost / Math.max(th, 0.05)) ** 3;
      }
      if (this.geared && !this.reverse) puff *= 0.6 + 0.4 * Math.min(1, v / 3); // the clutch or converter slips until the car is rolling, and some of the torque goes into spinning the engine up
    }
    // A hybrid pulls away on its motor, full torque from rest, until the motor meets its power limit. From half the join speed the battery's help fades and the engine carries the car. A flat battery leaves the engine alone.
    if (hybrid) { gain = 0.95; hp = Math.min(hybrid.motor, (hybrid.engine * eff + hybrid.battery * Math.min(1, this.soc / 0.12) * (1 - 0.5 * clamp((v * 3.6) / hybrid.join * 2 - 1, 0, 1))) / gain); }
    let drive = this.shift > 0 || (this.manual && this.geared && !this.reverse && this.rpm >= this.spec.redline) ? 0 : (th * puff * torque(this.spec, engine, hp) * ratio * gain) / this.rw;
    drive *= clamp((this.vmax - this.vx) * 1.2, 0, 1);
    if (th < 0.05 && v > 2) drive -= Math.min((0.006 * this.rpm * Math.min(ratio, 14)) / this.rw, 0.22 * W); // engine braking, never more than the fifth of a g a real engine manages: unbounded, a low gear at speed threw the car sideways
    if (this.reverse) drive = -drive;
    // Anti-lock brakes in a bend: they take no more grip than the bend leaves spare, so braking mid-corner slows the car instead of sliding it.
    const spare = Math.sqrt(Math.max(0.1, 1 - (this.ay / hold) ** 2));
    const dir = Math.sign(this.vx) || 0, bf = Math.min(br * (this.spec.pedal ?? PEDAL) * load, load * MU * spare * 0.75);
    if (hybrid) { // the battery drains when the motor asks for more than the engine makes, and fills from spare engine power and from braking
      const P = (Math.max(0, drive) * v) / eff / 1000, Pe = hybrid.engine * 0.7457, spare = P > Pe ? Pe - P : th > 0.05 ? Math.min(18, (Pe - P) * 0.5) : v > 2 ? 8 : 0;
      this.soc = clamp(this.soc + ((spare + Math.min(hybrid.regen ?? 45, (bf * 0.6 * v) / 1000)) * dt) / hybrid.kJ, 0, 1);
    }
    // Traction control on the driven wheels: it holds back power by as much grip as the bend is using.
    // Running straight a tyre pulls harder than it corners, so the launch gets a little more; that is gone at the first hint of a bend.
    const pull = 0.92 * spare + 0.13 * clamp(1 - Math.abs(this.ay) / 0.8 - Math.abs(this.steer) * 20, 0, 1);
    const share = awd ? 0.45 : rwd ? 0 : 1; // part of the drive that goes to the front wheels
    // Brake force follows the load on each axle, as electronic brake distribution does: a fixed split overworks the unloaded rear tyres and spins the car when you brake in a bend.
    const nose = Fzf / (Fzf + Fzr);
    const Fxf = clamp(drive * share - dir * bf * nose, -Fzf * MU * 0.97, Fzf * MU * pull), Fxr = clamp(drive * (1 - share) - dir * bf * (1 - nose), -Fzr * MU * 0.8, Fzr * MU * (rwd || awd ? pull : 0.8));

    let Fyf = 0, Fyr = 0, af = 0, ar = 0;
    if (v > 0.5) {
      const d = this.vx >= 0 ? 1 : -1;
      af = Math.atan2(this.vy + A * this.r, v) - this.steer * d; ar = Math.atan2(this.vy - B * this.r, v);
      // A tyre carrying more than its even share of the car grips a little less for its load.
      const tyre = (al: number, Fz: number, Fx: number) => -Math.sqrt(Math.max(0.08, 1 - (Fx / (Fz * MU)) ** 2)) * Fz * MU * (1 - sens * (Fz / (W / 2) - 1)) * Math.sin(1.35 * Math.atan(stiff * al));
      Fyf = tyre(af, Fzf, Fxf); Fyr = tyre(ar, Fzr, Fxr) * (rwd ? 1.12 : 1.06);
    }
    this.slip = v > 3 ? clamp((Math.max(Math.abs(af), Math.abs(ar)) - 0.075) * 7, 0, 1) : 0;

    // Stability control, which every one of these cars has: when the tail slides, or the car turns faster than the steering asks,
    // it brakes one wheel to pull the car straight. That costs a little speed.
    const yawMax = hold / Math.max(v, 5), asked = clamp((this.vx * Math.tan(this.steer)) / (L * (1 + 0.0025 * v * v)), -yawMax, yawMax);
    // tail: how far the rear tyres are past their peak, 0 to 1. The further they are, the less turning the car is allowed, down to none.
    const tail = (this.tail = clamp((Math.abs(ar) * stiff) / 1.8 - 1, 0, 1)), over = this.r - asked * (1 - tail), arm = this.spec.track[0] / 2;
    const sliding = v > 8 && over * this.r > 0 && (tail > 0 || (Math.abs(over) > 0.1 && Math.abs(ar) > Math.abs(af))); // only ever against the spin, never with it
    const esc = sliding ? clamp(-over * 14 * IZ, -0.7 * load * MU * arm, 0.7 * load * MU * arm) : 0;
    const cs = Math.cos(this.steer), sn = Math.sin(this.steer);
    const resist = 0.6 * (aero ? this.cda + (aero.cd - this.cda) * this.wing : this.cda) * this.vx * v + dir * (0.013 * W + Math.min(Math.abs(esc) / arm + scrub * 0.3 * W * MU, 0.35 * W)); // the two controls together never brake harder than a third of a g: more would unload the rear tyres and feed the slide
    const ax = (Fxf * cs - Fyf * sn + Fxr - resist) / M - G * sinG * along;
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
  return { steer: clamp(want / lock, -1, 1), throttle: clamp(e * 0.5 + 0.25, 0, 1) * (e > -0.5 ? 1 : 0), brake: clamp(-e * 0.35 - 0.1, 0, 1) };
}
