import { clamp, Path } from './path';
import { ROAD_HALF } from './car';

export interface RouteData {
  step: number; gohtong: number; toll: number; up: number[]; down: number[];
  terrain: { x0: number; z0: number; nx: number; nz: number; cell: number; scale: number };
  buildings: { name: string; h: number; area: number; pts: [number, number][] }[];
}
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const HC = 48, REACH = 46, FLAT = ROAD_HALF + 4.6;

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
    if (bestId < 0) return { y: h, d: REACH };
    const p = this.roads[Math.floor(bestId / 1e6)], i = bestId % 1e6;
    if (best <= FLAT) {
      const c = Math.cos(p.psi[i]), s = Math.sin(p.psi[i]), al = (x - p.x(i)) * c + (z - p.z(i)) * s;
      return { y: p.y(i) + al * p.grade[i] - 0.22, d: Math.max(0, best) };
    }
    const t = smooth(FLAT, REACH, best); return { y: (sy / sw - 0.22) * (1 - t) + h * t, d: best };
  }
}
