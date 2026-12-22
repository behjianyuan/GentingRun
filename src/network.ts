import { clamp, Path, ROAD_HALF } from './path';

/** A break in the divider, as distances along each road. `painted` ones are long hatched medians instead of a short gap. */
export interface Opening { up: [number, number]; down: [number, number]; taper: number; painted: boolean }
export interface Place { path: Path; s: number; rev: boolean }

/** Smooth road through a few points (x, z), sampled every `step` metres, climbing between two heights. */
function curve(pts: [number, number][], y0: number, y1: number, step: number, over: number) {
  const fine: [number, number][] = [], P = (i: number) => { const n = pts.length; if (i < 0) return [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]]; if (i >= n) return [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]]; return pts[i]; };
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], k = (p: number[], q: number[]) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])), t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d);
    for (let j = 0; j < 60; j++) { const t = t1 + ((t2 - t1) * j) / 60, L = (p: number[], q: number[], u: number, v: number) => [0, 1].map((m) => (p[m] * (v - t) + q[m] * (t - u)) / (v - u)); const e = L(a, b, 0, t1), f = L(b, c, t1, t2), g = L(c, d, t2, t3), h = L(e, f, 0, t2), l = L(f, g, t1, t3), o = L(h, l, t1, t2); fine.push([o[0], o[1]]); }
  }
  fine.push(pts[pts.length - 1]); const len = [0]; for (let i = 1; i < fine.length; i++) len.push(len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const total = len[len.length - 1], n = Math.round(total / step), out: number[] = []; let k = 0;
  for (let i = 0; i <= n; i++) { const s = (i / n) * total; while (k < len.length - 2 && len[k + 1] < s) k++; const t = (s - len[k]) / (len[k + 1] - len[k] || 1), q = clamp(s / (total * over), 0, 1), w = q * q * (3 - 2 * q) * 0.35 + q * 0.65; out.push(fine[k][0] + (fine[k + 1][0] - fine[k][0]) * t, y0 + (y1 - y0) * w, fine[k][1] + (fine[k + 1][1] - fine[k][1]) * t); }
  return out;
}

/**
 * Everything that can be driven on. The uphill and downhill roads are joined at the top and at the bottom, so
 * they make one loop, and the divider between them opens every so often. All distances run uphill-wards.
 */
export class Network {
  readonly up: Path; readonly down: Path; readonly foot: Path; readonly openings: Opening[] = []; private table: Float32Array;
  constructor(data: { up: number[]; down: number[]; step: number; gohtong: number; toll: number }) {
    const u = data.up, d = data.down, S = data.step, ue = u.length - 3, de = d.length - 3;
    // Hilltop turning loop, from the end of the downhill road round to the end of the uphill one.
    const top = curve([[d[de], d[de + 2]], [d[de] - 0.5, d[de + 2] - 40], [1912, -3390], [1904, -3520], [1904, -3640], [1912, -3715], [1922, -3752], [1917, -3776], [1903, -3780], [1893.5, -3769], [u[ue], u[ue + 2]]], d[de + 1], u[ue + 1], S, 0.72);
    const foot = curve([[d[0], d[2]], [345, 4333.5], [372, 4327], [390, 4311], [u[0], u[2]]], d[1], u[1], S, 1);
    this.up = new Path(u, S); this.down = new Path([...d, ...top.slice(3)], S); this.foot = new Path(foot, S);
    const { up, down } = this, table = (this.table = new Float32Array(down.n)), split = 15208, at = 13188; let near = 0, first = -1;
    for (let i = 0; i < down.n; i++) {
      const s = i * S; if (s > split) { table[i] = at + ((s - split) / (down.length - split)) * (up.length - at); continue; }
      if (s < 2424) { table[i] = 0; continue; } if (first < 0) first = i;
      let best = Infinity, k = near; for (let j = near; j < Math.min(up.n, near + 40); j++) { const q = Math.hypot(up.x(j) - down.x(i), up.z(j) - down.z(i)); if (q < best) { best = q; k = j; } } near = k; table[i] = k * S;
    }
    this.open(data.gohtong * S, data.toll * S);
  }

  /** Distance along the uphill road that a place on any road corresponds to. */
  upS(path: Path, s: number) { if (path === this.up) return s; if (path === this.foot) return 0; const f = clamp(s / path.step, 0, path.n - 1.001), i = Math.floor(f); return this.table[i] + (this.table[i + 1] - this.table[i]) * (f - i); }

  /** Follows the joins when a distance runs off the end of a road. `rev` means the next road is stored the other way round. */
  resolve(path: Path, s: number): Place {
    const { up, down, foot } = this; if (s >= 0 && s <= path.length) return { path, s, rev: false };
    if (path === up) return s < 0 ? { path: foot, s: foot.length + s, rev: false } : { path: down, s: down.length - (s - up.length), rev: true };
    if (path === down) return s < 0 ? { path: foot, s: -s, rev: true } : { path: up, s: up.length - (s - down.length), rev: true };
    return s < 0 ? { path: down, s: -s, rev: true } : { path: up, s: s - foot.length, rev: false };
  }

  /** The opening beside a place on the road, if there is one: how open it is there, 0 to 1, and where that is on the other road. */
  beside(path: Path, s: number, lat: number) {
    const u = path === this.up; if (path === this.foot || (u ? lat <= 0 : lat >= 0)) return null;
    for (const o of this.openings) { const [a, b] = u ? o.up : o.down; if (s <= a || s >= b) continue; const [c, d] = u ? o.down : o.up; return { other: u ? this.down : this.up, at: c + ((s - a) / (b - a)) * (d - c), open: clamp(Math.min(s - a, b - s) / o.taper, 0, 1) }; }
    return null;
  }

  /** Picks straight, level stretches, about 600 m apart; every third is a long painted median. */
  private open(gohtong: number, toll: number) {
    const { up, down } = this, N = Math.floor(13120 / up.step), good: boolean[] = [], mate: number[] = []; let near = Math.round(2420 / down.step);
    for (let i = 0; i < N; i++) {
      let best = Infinity, k = near; for (let j = Math.max(0, near - 10); j < Math.min(down.n, near + 40); j++) { const q = Math.hypot(down.x(j) - up.x(i), down.z(j) - up.z(i)); if (q < best) { best = q; k = j; } } near = k; mate.push(k * down.step); const s = i * up.step;
      good.push(best > 2 * ROAD_HALF + 1 && best < 15.5 && Math.abs(down.y(k) - up.y(i)) < 0.6 && s > 130 && Math.abs(s - toll) > 260 && (s < gohtong - 210 || s > gohtong + 150) && !(s > 6370 && s < 6570));
    }
    for (let target = 330, k = 0, last = 0; target < 13100; target += 600, k++) {
      const painted = k % 3 === 1, len = painted ? 172 : 60, w = len / up.step; let pick = -1, bend = 1 / 45;
      for (let i = Math.max(0, Math.round((target - 260) / up.step)); i < Math.min(N - w, (target + 260) / up.step); i++) { if (i * up.step < last + 180) continue; let m = 0, ok = true; for (let j = 0; j <= w && ok; j++) { ok = good[i + j]; m = Math.max(m, Math.abs(up.curv[i + j])); } if (ok && m < bend - 0.0004) { bend = m; pick = i; } }
      if (pick < 0) continue; last = pick * up.step + len; this.openings.push({ up: [pick * up.step, last], down: [mate[pick], mate[pick + w]], taper: painted ? 22 : 15, painted });
    }
  }
}
