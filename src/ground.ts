import { clamp, Path } from './path';
import { ROAD_HALF } from './car';

export interface RouteData {
  step: number; gohtong: number; toll: number; finish: number; foot: number[]; /** sample of the foot at the Gombak U-turn */ gombak: number; up: number[]; down: number[];
  terrain: { x0: number; z0: number; nx: number; nz: number; cell: number; scale: number };
  buildings: { name: string; h: number; area: number; pts: [number, number][] }[];
}
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const HC = 48, REACH = 46, FLAT = ROAD_HALF + 4.6, CUT = 27;

/** Ground levelled by earthworks beside the road: centre, radii and height of each flat, and how far its slopes run. */
const PADS = [{ x: 818, z: 3737, a: 38, b: 38, y: 721.8, run: 22 }, { x: 752, z: 3757, a: 30, b: 32, y: 725, run: 34 }, { x: 488, z: -1428, a: 56, b: 56, y: 1065, run: 26 }];
/** How bare the soil is, from 0 to 1, on the cleared site below the temple. */
export const bareEarth = (x: number, z: number) => 1 - smooth(0.92, 1.12, Math.hypot((x - 752) / 40, (z - 3750) / 52));

/** Real hillside elevation, cut and filled so that both carriageways sit on it. */
export class Ground {
  private hash = new Map<number, number[]>();
  constructor(private t: RouteData['terrain'], private grid: Uint16Array, readonly roads: Path[]) {
    roads.forEach((p, r) => { for (let i = 0; i < p.n; i++) { const k = this.k(p.x(i), p.z(i)); let a = this.hash.get(k); if (!a) this.hash.set(k, (a = [])); a.push(r * 1e6 + i); } });
  }
  private k(x: number, z: number) { return (Math.floor(x / HC) + 2000) * 4096 + Math.floor(z / HC) + 2000; }
  dem(x: number, z: number) {
    const { x0, z0, nx, nz, cell, scale } = this.t, fx = clamp((x - x0) / cell, 0, nx - 1.001), fz = clamp((z - z0) / cell, 0, nz - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = this.grid, o = j * nx + i;
    return ((g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + nx] * (1 - u) + g[o + nx + 1] * u) * v) / scale;
  }
  private cut(x: number, z: number, y: number, d: number) {
    if ((x < 660 || x > 880 || z < 3660 || z > 3840) && (x < 400 || x > 580 || z < -1515 || z > -1340)) return y; const near = smooth(FLAT, FLAT + 12, d);
    for (const p of PADS) { const q = Math.hypot((x - p.x) / p.a, (z - p.z) / p.b), k = (1 - smooth(1, 1 + p.run / p.a, q)) * near; y += (p.y - y) * k; } return y;
  }
  /** Ground height and distance to the nearest road centreline (capped at REACH). */
  at(x: number, z: number): { y: number; d: number } {
    let best = Infinity, bestId = -1, sw = 0, sy = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const list = this.hash.get(this.k(x + a * HC, z + b * HC)); if (!list) continue;
      for (const id of list) {
        const p = this.roads[Math.floor(id / 1e6)], i = id % 1e6, d = Math.hypot(p.x(i) - x, p.z(i) - z);
        if (d > REACH) continue;
        const e = d - (p.halfAt(i * p.step) - ROAD_HALF); if (e < best) { best = e; bestId = id; }
        const w = Math.max(e - FLAT, 0.4) ** -3; sw += w; sy += w * p.y(i);
      }
    }
    const h = this.dem(x, z);
    if (bestId < 0) return { y: this.cut(x, z, h, REACH), d: REACH };
    const p = this.roads[Math.floor(bestId / 1e6)], i = bestId % 1e6;
    if (best <= FLAT) {
      const c = Math.cos(p.psi[i]), s = Math.sin(p.psi[i]), al = (x - p.x(i)) * c + (z - p.z(i)) * s;
      return { y: p.y(i) + al * p.grade[i] - 0.22, d: Math.max(0, best) };
    }
    // Where the hill stands above the road it was cut back: the bank climbs steeply from its foot instead of easing in. The toll plaza keeps its gentle earthworks.
    const road = sy / sw - 0.22, cutting = p.halfAt(i * p.step) > ROAD_HALF + 0.05 ? 0 : smooth(1, 5, h - road), u = 1 - clamp((best - FLAT) / (CUT - FLAT), 0, 1);
    const t = smooth(FLAT, REACH, best) * (1 - cutting) + (1 - u * u) * cutting; return { y: this.cut(x, z, road * (1 - t) + h * t, best), d: best };
  }
}
