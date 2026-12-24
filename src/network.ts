import { clamp, Path, ROAD_HALF } from './path';

/** A break in the divider, as distances along each road. `painted` ones are long hatched medians instead of a short gap. */
export interface Opening { up: [number, number]; down: [number, number]; taper: number; painted: boolean }
export interface Place { path: Path; s: number; rev: boolean }

/**
 * Everything that can be driven on. The uphill and downhill roads meet at the top and are joined at the bottom by the highway to Gombak and back, so
 * they make one loop, and the divider between them opens every so often. All distances run uphill-wards.
 */
export class Network {
  readonly up: Path; readonly down: Path; readonly foot: Path; readonly openings: Opening[] = []; private table: Float32Array;
  constructor(data: { up: number[]; down: number[]; foot: number[]; step: number; gohtong: number; toll: number }) {
    const u = data.up, d = data.down, S = data.step;
    // At the top the uphill road runs round the resort's one-way ring and ends at the roundabout where the downhill road starts.
    // The foot of the network is the Karak highway: from the bottom of the downhill road to Plaza Tol Gombak, round the U-turn there and back up to the start of the climb.
    this.up = new Path(u, S); this.down = new Path(d, S); this.foot = new Path(data.foot, S);
    const { up, down } = this, table = (this.table = new Float32Array(down.n)), split = 15208, at = 13188; let near = 0, first = -1;
    for (let i = 0; i < down.n; i++) {
      const s = i * S; if (s > split) { table[i] = at + ((s - split) / (down.length - split)) * (up.length - at); continue; }
      if (s < 2424) { table[i] = 0; continue; } if (first < 0) first = i;
      let best = Infinity, k = near; for (let j = near; j < Math.min(up.n, near + 40); j++) { const q = Math.hypot(up.x(j) - down.x(i), up.z(j) - down.z(i)); if (q < best) { best = q; k = j; } } near = k; table[i] = k * S;
    }
    this.open(data.gohtong * S, data.toll * S);
    // The link by the hairpin where the two roads part (3.4103 N, 101.7840 E), where downhill traffic can turn back up.
    // ponytail: drawn as one more divider opening on the last straight before the hairpin, about 60 m short of the real link road; give it a road of its own if mid-road junctions are ever added.
    this.openings.push({ up: [13124, 13184], down: [15140, 15200], taper: 15, painted: false });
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
