import { Car } from './car';
import { Network } from './network';
import { clamp, Path } from './path';
import { rng } from './textures';

export type Level = 'off' | 'light' | 'normal' | 'busy';
/** Average metres of lane-pair per vehicle. */
export const LEVELS: Record<Level, number> = { off: Infinity, light: 120, normal: 48, busy: 23 };
export const AHEAD = 700, BEHIND = 220;
export const LANE = 2.15;

export interface Kind { id: string; l: number; w: number; h: number; wb: number; share: number; v: [number, number]; acc: number; hill: number; kg: number }
/** hill: share of speed lost per unit of slope when climbing. */
export const KINDS: Kind[] = [
  { id: 'sedan', l: 4.45, w: 1.75, h: 1.47, wb: 2.6, share: 0.3, v: [15, 21], acc: 1.7, hill: 1, kg: 1150 },
  { id: 'hatch', l: 3.9, w: 1.7, h: 1.52, wb: 2.5, share: 0.27, v: [14, 20], acc: 1.6, hill: 1.3, kg: 1000 },
  { id: 'suv', l: 4.6, w: 1.85, h: 1.7, wb: 2.7, share: 0.17, v: [15, 21], acc: 1.7, hill: 1, kg: 1550 },
  { id: 'mpv', l: 4.75, w: 1.83, h: 1.86, wb: 2.85, share: 0.1, v: [14, 19], acc: 1.4, hill: 1.4, kg: 1800 },
  { id: 'coach', l: 10.8, w: 2.45, h: 3.4, wb: 5.4, share: 0.06, v: [11, 14], acc: 0.8, hill: 2.6, kg: 13000 },
  { id: 'lorry', l: 6.4, w: 2.1, h: 2.9, wb: 3.7, share: 0.04, v: [10, 13], acc: 0.7, hill: 3, kg: 6500 },
  { id: 'bike', l: 1.95, w: 0.72, h: 1.55, wb: 1.28, share: 0.06, v: [14, 21], acc: 2, hill: 1, kg: 190 },
];

export interface Vehicle {
  kind: number; tint: number; pace: number;
  /** Distance along its own direction of travel, and offset to the right of travel. */
  s: number; lat: number; to: number; v: number; a: number; drift: number;
  paid: boolean; wait: number; hold: number; calm: number; ind: number;
  x: number; y: number; z: number; psi: number; pitch: number;
}
interface Other { s: number; lat: number; v: number; l: number; w: number }

/** Lane (0..lanes-1) at the toll for an offset. */
const boothOf = (p: Path, lat: number) => Math.round(p.laneCentre(lat) / p.plaza!.pitch + (p.plaza!.lanes - 1) / 2);

/** One carriageway of vehicles. `dir` is -1 where the stored path runs against the traffic. */
export class Stream {
  readonly list: Vehicle[] = []; readonly cap: Float32Array;
  /** Barrier position for each toll lane, 0 shut to 1 open. */
  readonly arms: number[] = []; private r: () => number;
  /** The player's car, when it is on this carriageway. */
  player: Other | null = null;
  constructor(readonly path: Path, readonly dir: 1 | -1, seed: number, readonly gate: number | null = null) {
    this.r = rng(seed); if (gate !== null) this.arms = Array(path.plaza!.lanes).fill(0);
    // Fastest comfortable speed at each point, allowing room to brake for the bend ahead.
    const n = path.n, c = (this.cap = new Float32Array(n)); for (let i = 0; i < n; i++) c[i] = Math.min(24, Math.sqrt(2.5 / Math.max(1e-3, Math.abs(path.curv[i]))));
    for (let k = 1; k < n; k++) { const i = dir > 0 ? n - 1 - k : k; c[i] = Math.min(c[i], Math.sqrt(c[i + dir] ** 2 + 2 * 1.3 * path.step)); }
  }
  /** Converts between the stored distance and distance in the direction of travel. */
  flip(s: number) { return this.dir > 0 ? s : this.path.length - s; }
  /** Where vehicles go when they reach the end of this road. */
  next: Stream | null = null;
  /** Slows traffic near the end of this road for whatever bend begins the next one. */
  join(next: Stream) { this.next = next; const n = this.path.n, c = this.cap, d = this.dir; let i = d > 0 ? n - 1 : 0; c[i] = Math.min(c[i], next.limit(0)); for (i -= d; i >= 0 && i < n; i -= d) c[i] = Math.min(c[i], Math.sqrt(c[i + d] ** 2 + 2 * 1.3 * this.path.step)); }
  private hand(e: Vehicle) { const k = KINDS[e.kind], s = e.s - this.path.length, n = this.next!; if (!n.free(s, e.lat, k.l, k.w, 2, 1)) { e.s = this.path.length; e.v = 0; return false; } e.s = s; e.paid = n.gate === null; e.wait = 0; n.list.push(e); return true; }
  private limit(s: number) { return this.cap[clamp(Math.round(this.flip(s) / this.path.step), 0, this.path.n - 1)]; }
  private half(s: number) { return this.path.halfAt(this.flip(s)); }

  private pickKind() { let q = this.r(); for (let i = 0; i < KINDS.length; i++) if ((q -= KINDS[i].share) < 0) return i; return 0; }
  private free(s: number, lat: number, l: number, w: number, front: number, back: number, me?: Vehicle) {
    const clash = (o: Other) => Math.abs(o.lat - lat) < (o.w + w) / 2 + 0.4 && (o.s >= s ? o.s - s - (o.l + l) / 2 < front : s - o.s - (o.l + l) / 2 < back);
    for (const o of this.list) if (o !== me) { const k = KINDS[o.kind]; if (clash({ s: o.s, lat: o.lat, v: o.v, l: k.l, w: k.w }) || clash({ s: o.s, lat: o.to, v: o.v, l: k.l, w: k.w })) return false; }
    return !(this.player && clash(this.player));
  }
  private add(s: number, crowd: number) {
    if (s < 12 || s > this.path.length - 60) return false;
    const kind = this.pickKind(), k = KINDS[kind], heavy = k.acc < 1, right = !heavy && this.r() < crowd, lat = right ? LANE : -LANE;
    // Nothing appears inside the toll, where every vehicle needs its own lane.
    if (this.gate !== null && Math.abs(s - this.gate) < 175) return false;
    if (!this.free(s, lat, k.l, k.w, 14, 14)) return false;
    const e: Vehicle = { kind, tint: this.r(), pace: k.v[0] + this.r() * (k.v[1] - k.v[0]), s, lat, to: lat, v: 0, a: 0, drift: 0, paid: this.gate === null || s > this.gate, wait: 0, hold: 0, calm: 2 + this.r() * 4, ind: 0, x: 0, y: 0, z: 0, psi: 0, pitch: 0 };
    e.v = Math.min(e.pace, this.limit(s)) * 0.9; this.pose(e); this.list.push(e); return true;
  }
  /** Fills the road around a point. Used whenever the player is moved. */
  fill(at: number, spacing: number, clear = 28) {
    this.list.length = 0; if (!Number.isFinite(spacing)) return;
    for (let s = at - BEHIND; s < at + AHEAD; s += spacing * (0.55 + this.r() * 0.9)) if (Math.abs(s - at) > clear) this.add(s, spacing < 40 ? 0.45 : 0.25);
  }
  clearNear(at: number, d: number) { for (let i = this.list.length - 1; i >= 0; i--) if (Math.abs(this.list[i].s - at) < d + KINDS[this.list[i].kind].l / 2) this.list.splice(i, 1); }

  /** What is directly in the way ahead: gap to it, and its speed. */
  private leader(e: Vehicle, l: number, w: number) {
    let gap = Infinity, v = 0, still = false;
    const see = (o: Other, to: number, car: boolean) => {
      if (o.s <= e.s) return; const g = o.s - e.s - (o.l + l) / 2; if (g > 90 || g >= gap) return;
      const pad = (o.w + w) / 2 + 0.25, lo = Math.min(e.lat, g < 22 ? e.to : e.lat), hi = Math.max(e.lat, g < 22 ? e.to : e.lat);
      const hit = (o.lat > lo - pad && o.lat < hi + pad) || (g < 14 && to > lo - pad && to < hi + pad);
      if (hit) { gap = g; v = o.v; still = car && Math.abs(o.v) < 0.5; }
    };
    for (const o of this.list) if (o !== e) { const k = KINDS[o.kind]; see({ s: o.s, lat: o.lat, v: o.v, l: k.l, w: k.w }, o.to, false); }
    if (this.player) see(this.player, this.player.lat, true);
    return { gap, v, still };
  }

  /** Is anything alongside, close enough that moving that way would touch it? */
  private beside(e: Vehicle, l: number, w: number, side: number) {
    const near = (s: number, lat: number, ol: number, ow: number) => Math.abs(s - e.s) < (ol + l) / 2 + 0.8 && (lat - e.lat) * side > 0 && Math.abs(lat - e.lat) < (ow + w) / 2 + 0.55;
    for (const o of this.list) if (o !== e && near(o.s, o.lat, KINDS[o.kind].l, KINDS[o.kind].w)) return true;
    return !!this.player && near(this.player.s, this.player.lat, this.player.l, this.player.w);
  }

  private toll(e: Vehicle, l: number, dt: number) {
    if (this.gate === null) return Infinity;
    const pl = this.path.plaza!, d = this.gate - e.s, nose = pl.from - e.s - l / 2;
    if (d > 0 && nose < 125 && nose > 30 && Math.abs(e.to) === LANE) {
      // Join the shortest nearby queue, leaving the player's lane alone where possible.
      const mine = this.player && Math.abs(this.player.s - this.gate) < 150 ? boothOf(this.path, this.player.lat) : -1; let best = Infinity, at = e.to;
      for (let i = 1; i < pl.lanes - 1; i++) {
        const c = (i - (pl.lanes - 1) / 2) * pl.pitch; let cost = Math.abs(c - e.lat) * 0.13 + this.r() * 0.5 + (i === mine ? 3 : 0);
        for (const o of this.list) if (o !== e && o.s > e.s - 12 && o.s < this.gate + 6 && Math.abs(o.to - c) < 1) cost += 1.2;
        if (cost < best) { best = cost; at = c; }
      }
      e.to = at;
    }
    if (d > 0 && nose < 30 && nose > 0 && Math.abs(e.to - e.lat) > nose * 0.24 + 0.5) e.to = this.path.laneCentre(e.lat);
    if (e.s - l / 2 > pl.to + 4 && Math.abs(e.to) !== LANE) { e.to = e.lat < 0 ? -LANE : LANE; e.calm = 4; }
    if (d < -l) return Infinity;
    const i = boothOf(this.path, e.lat), gap = d - l / 2;
    if (!e.paid) { if (gap < 3 && e.v < 0.4) { e.wait += dt; if (e.wait > 1.1 + e.tint * 1.6) e.paid = true; } return gap; }
    this.want[i] = 1; return gap > -0.5 && this.arms[i] < 0.75 ? gap : Infinity;
  }
  private want: number[] = [];

  update(dt: number, at: number, spacing: number) {
    this.want.fill(0); if (this.want.length !== this.arms.length) this.want = this.arms.map(() => 0);
    for (const e of this.list) {
      const k = KINDS[e.kind], { gap, v: lv, still } = this.leader(e, k.l, k.w), slope = this.path.grade[clamp(Math.round(this.flip(e.s) / this.path.step), 0, this.path.n - 1)] * this.dir;
      let want = Math.min(e.pace * clamp(1 - Math.max(0, slope) * k.hill, 0.45, 1), this.limit(e.s) * (k.acc < 1 ? 0.88 : 1)), moving = Math.abs(e.to - e.lat) > 0.3;
      if (this.gate !== null) { const d = this.gate - e.s; if (d < 110 && d > -30) want = Math.min(want, d > 60 ? 13 : 8); }
      // Changing lanes: pass slow traffic on the right, then return to the left.
      e.calm -= dt; const zone = this.gate !== null && Math.abs(e.s - this.gate) < 215, bend = Math.abs(this.path.curv[clamp(Math.round(this.flip(e.s) / this.path.step), 0, this.path.n - 1)]) > 0.02;
      if (!moving && !zone && !bend && e.calm < 0 && e.hold <= 0) {
        if (e.to < 0 && gap < 12 + e.v * 1.6 && gap > 2.2 && lv < want * 0.86 && this.free(e.s, LANE, k.l, k.w, 9 + e.v * 0.6, 7 + e.v * 0.7, e)) { e.to = LANE; e.calm = 4; }
        else if (e.to > 0 && this.free(e.s, -LANE, k.l, k.w, 22 + e.v * 1.4, 7 + e.v * 0.3, e)) { e.to = -LANE; e.calm = 5; }
        moving = Math.abs(e.to - e.lat) > 0.3;
      }
      // Car-following (Intelligent Driver Model): smooth approach, steady gap, no shunts.
      const idm = (g: number, dv: number, s0: number) => { const star = s0 + Math.max(0, e.v * 1.25 + (e.v * dv) / (2 * Math.sqrt(k.acc * 2.2))); return (star / Math.max(0.3, g)) ** 2; };
      let push = gap < 90 ? idm(gap, e.v - lv, moving ? 1.3 : still && !zone ? 6 + k.l * 0.45 : 2.3) : 0; const stop = this.toll(e, k.l, dt); if (stop < 90) push = Math.max(push, idm(Math.max(0.05, stop - 0.6), e.v, 1.2));
      const bias = e.v > want ? -Math.min(2.6, (e.v - want) * 1.4) : k.acc * (1 - (e.v / Math.max(0.1, want)) ** 4);
      e.a = clamp(bias - k.acc * push, -7.5, k.acc); if (e.hold > 0) { e.hold -= dt; e.a = -5; }
      e.v = Math.max(0, e.v + e.a * dt); if (gap < 0.25) e.v = Math.min(e.v, Math.max(0, lv)); e.s += e.v * dt;
      const lim = this.half(e.s) - k.w / 2 - 0.25, room = clamp(e.to, -lim, lim), rate = Math.min(e.v * (e.v < 4 ? 0.42 : 0.27), zone ? 3.4 : 1.7) + (moving && !zone && e.v < 1 && gap < 6 ? 0.45 : 0); // a boxed-in vehicle eases out slowly
      let d = clamp((room - e.lat) * 1.6, -rate, rate);
      if (Math.abs(d) > 0.05 && this.beside(e, k.l, k.w, Math.sign(d))) { d = 0; e.drift *= Math.exp(-dt * 25); }
      e.drift += (d - e.drift) * Math.min(1, dt * 5); if (Math.abs(e.drift) > rate) e.drift = Math.sign(e.drift) * rate; e.lat = clamp(e.lat + e.drift * dt, -lim, lim);
      e.ind = moving && Math.abs(e.to - e.lat) > 0.5 ? Math.sign(e.to - e.lat) : 0; this.pose(e);
    }
    this.arms.forEach((o, i) => { this.arms[i] = clamp(o + (this.want[i] ? dt / 0.8 : -dt / 1.2), 0, 1); });
    // Vehicles leaving the stretch around the player are replaced at its far end.
    for (let i = this.list.length - 1; i >= 0; i--) { const e = this.list[i]; if (e.s < at - BEHIND - 40 || e.s > at + AHEAD + 40 || (!this.next && e.s > this.path.length - 14) || (this.next && e.s > this.path.length && this.hand(e))) this.list.splice(i, 1); }
    if (this.list.length < (AHEAD + BEHIND) / spacing) { const front = this.r() < 0.72, s = front ? at + AHEAD - this.r() * 60 : at - BEHIND + this.r() * 20; this.add(s, spacing < 40 ? 0.45 : 0.25); }
  }

  /** Both axles sit on the road line, so long vehicles cut across bends as they really do. */
  private pose(e: Vehicle) {
    const h = KINDS[e.kind].wb / 2, a = this.path.at(this.flip(e.s + h)), b = this.path.at(this.flip(e.s - h)), k = this.dir * e.lat, slew = e.v > 0.5 ? (e.drift / Math.max(3, e.v)) * h : 0, ka = k + this.dir * slew, kb = k - this.dir * slew;
    const ax = a.x - Math.sin(a.psi) * ka, az = a.z + Math.cos(a.psi) * ka, bx = b.x - Math.sin(b.psi) * kb, bz = b.z + Math.cos(b.psi) * kb, dx = ax - bx, dz = az - bz;
    e.x = (ax + bx) / 2; e.y = (a.y + b.y) / 2; e.z = (az + bz) / 2; e.psi = Math.atan2(dz, dx); e.pitch = Math.atan2(a.y - b.y, Math.hypot(dx, dz) || 1);
  }
}

/** Overlap of the player's car and a vehicle as rectangles seen from above: the shortest push that parts them. */
export function overlap(car: Car, e: Vehicle) {
  const k = KINDS[e.kind], dx = car.x - e.x, dz = car.z - e.z; if (dx * dx + dz * dz > ((k.l + car.spec.l) / 2 + 1.5) ** 2) return null;
  let depth = Infinity, nx = 0, nz = 0;
  for (const [psi, turn] of [[e.psi, 0], [e.psi, 1], [car.psi, 0], [car.psi, 1]] as const) {
    const a = psi + (turn * Math.PI) / 2, x = Math.cos(a), z = Math.sin(a), reach = (q: number, l: number, w: number) => (Math.abs(Math.cos(a - q)) * l + Math.abs(Math.sin(a - q)) * w) / 2, gap = dx * x + dz * z, d = reach(e.psi, k.l, k.w) + reach(car.psi, car.spec.l - 0.1, car.spec.w - 0.04) - Math.abs(gap);
    if (d <= 0) return null; if (d < depth) { depth = d; const g = gap < 0 ? -1 : 1; nx = x * g; nz = z * g; }
  }
  return { depth, nx, nz };
}

/** Traffic on every road, plus contact with the player's car. */
export class Traffic {
  readonly up: Stream; readonly down: Stream; readonly streams: Stream[]; spacing = LEVELS.normal; private near: number[] = []; private tick = 0;
  constructor(up: Path, down: Path, gate: number, net?: Network) {
    this.up = new Stream(up, 1, 41, gate); this.down = new Stream(down, -1, 97); this.streams = [this.up, this.down];
    if (net) { const foot = new Stream(net.foot, 1, 7); this.streams.push(foot); this.up.join(this.down); this.down.join(foot); foot.join(this.up); }
  }
  set(level: Level, car: Car) { this.spacing = LEVELS[level]; this.reset(car); }
  /** Distance along a road of its nearest point to the car. */
  private find(p: Path, car: Car) { if (p === car.path) return car.s; let best = Infinity, at = 0; for (let i = 0; i < p.n; i += 3) { const d = (p.x(i) - car.x) ** 2 + (p.z(i) - car.z) ** 2 + (p.y(i) - car.y) ** 2 * 4; if (d < best) { best = d; at = i * p.step; } } return at; }
  private fill(i: number) { const s = this.streams[i]; s.player = null; s.fill(s.flip(this.near[i]), i < 2 ? this.spacing : Infinity); }
  /** Rebuilds the traffic around the car after it has been moved a long way. */
  reset(car: Car) { this.near = this.streams.map((s) => this.find(s.path, car)); this.streams.forEach((_, i) => this.fill(i)); }
  /** Takes vehicles off the spot where the car is being put down. */
  clearNear(car: Car, d: number) { for (const s of this.streams) if (s.path === car.path) s.clearNear(s.flip(car.s), d); }
  /** Gap to, and speed of, whatever is ahead of the player. For the self-driving car. */
  ahead(car: Car) {
    let gap = Infinity, v = 0; const st = this.streams.find((s) => s.path === car.path); if (!st || st.dir !== car.dir) return { gap, v };
    const s = st.flip(car.s), lat = car.lat * st.dir;
    const see = (e: Vehicle, at: number) => { const k = KINDS[e.kind], g = at - s - (k.l + car.spec.l) / 2; if (at > s && g < gap && Math.min(Math.abs(e.lat - lat), g < 12 ? Math.abs(e.to - lat) : 99) < (k.w + car.spec.w) / 2 + 0.35) { gap = g; v = e.v; } };
    for (const e of st.list) see(e, e.s); if (st.next && s > st.path.length - 130) for (const e of st.next.list) see(e, e.s + st.path.length); return { gap, v };
  }
  update(dt: number, car: Car) {
    if (!Number.isFinite(this.spacing)) { for (const s of this.streams) s.list.length = 0; return; }
    const seek = ++this.tick % 40 === 0;
    this.streams.forEach((st, i) => {
      const p = st.path; let lat = car.lat;
      if (p === car.path) this.near[i] = car.s; else { const t = p.track(car.x, car.z, this.near[i]); this.near[i] = t.s; lat = t.lat; if (seek && Math.abs(lat) > 40) { const s = this.find(p, car); if (Math.abs(s - t.s) > 150) { this.near[i] = s; this.fill(i); } } }
      const s = this.near[i], q = p.at(s), e = car.psi - q.psi, here = p === car.path || (Math.abs(lat) < 7 && Math.hypot(q.x - car.x, q.z - car.z) < 7.5 && Math.abs(q.y - car.y) < 3);
      st.player = here ? { s: st.flip(s), lat: lat * st.dir, v: car.vx * Math.cos(e) * st.dir, l: car.spec.l * Math.abs(Math.cos(e)) + car.spec.w * Math.abs(Math.sin(e)), w: car.spec.w * Math.abs(Math.cos(e)) + car.spec.l * Math.abs(Math.sin(e)) } : null;
      st.update(dt, st.flip(s), i < 2 ? this.spacing : Infinity);
    });
    this.bump(car);
  }
  private bump(car: Car) {
    for (const st of this.streams) for (const e of st.list) {
      const o = overlap(car, e); if (!o) continue; const { nx, nz, depth } = o, k = KINDS[e.kind], c = Math.cos(car.psi), s = Math.sin(car.psi), ec = Math.cos(e.psi), es = Math.sin(e.psi);
      car.x += nx * depth; car.z += nz * depth;
      const vx = car.vx * c - car.vy * s, vz = car.vx * s + car.vy * c, close = -((vx - e.v * ec) * nx + (vz - e.v * es) * nz); if (close <= 0) continue;
      // Share the blow by weight, with a little rebound.
      const j = (1.12 * close) / (1 / car.spec.kg + 1 / k.kg), wx = vx + (nx * j) / car.spec.kg, wz = vz + (nz * j) / car.spec.kg; car.vx = wx * c + wz * s; car.vy = -wx * s + wz * c; car.r *= 0.6;
      e.v = Math.max(0, e.v - ((nx * ec + nz * es) * j) / k.kg); if (close > 1) e.hold = 2.5; car.impact = Math.max(car.impact, close);
    }
  }
}
