/** A road centreline sampled at a fixed step. Local metres: +x east, +y up, +z south. */
export interface Sample { x: number; y: number; z: number; psi: number; grade: number; curv: number }

export const angDiff = (a: number, b: number) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export const ROAD_HALF = 4.4;
/** A toll plaza: the carriageway opens out into separate lanes divided by islands. */
export interface Plaza { s: number; lanes: number; pitch: number; clear: number; from: number; to: number }
export const plazaAt = (s: number): Plaza => ({ s, lanes: 8, pitch: 4.5, clear: 3.2, from: s - 14, to: s + 10 });

export class Path {
  plaza?: Plaza;
  /** Half width of the carriageway at a given distance. */
  halfAt(s: number) {
    const p = this.plaza; if (!p) return ROAD_HALF; const d = s - p.s, t = d < 0 ? clamp((112 + d) / 62, 0, 1) : clamp((170 - d) / 120, 0, 1);
    return ROAD_HALF + ((p.lanes * p.pitch) / 2 - ROAD_HALF) * t * t * (3 - 2 * t);
  }
  laneCentre(lat: number) { const p = this.plaza!; return (clamp(Math.floor(lat / p.pitch + p.lanes / 2), 0, p.lanes - 1) - (p.lanes - 1) / 2) * p.pitch; }
  readonly n: number; readonly length: number;
  readonly psi: Float32Array; readonly curv: Float32Array; readonly grade: Float32Array;
  constructor(readonly pts: ArrayLike<number>, readonly step: number) {
    this.n = pts.length / 3; this.length = (this.n - 1) * step;
    this.psi = new Float32Array(this.n); this.curv = new Float32Array(this.n); this.grade = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(this.n - 1, i + 1);
      const dx = this.x(b) - this.x(a), dz = this.z(b) - this.z(a);
      this.psi[i] = Math.atan2(dz, dx); this.grade[i] = (this.y(b) - this.y(a)) / (Math.hypot(dx, dz) || 1);
    }
    for (let i = 1; i < this.n - 1; i++) this.curv[i] = angDiff(this.psi[i + 1], this.psi[i - 1]) / (2 * step);
  }
  x(i: number) { return this.pts[i * 3]; }
  y(i: number) { return this.pts[i * 3 + 1]; }
  z(i: number) { return this.pts[i * 3 + 2]; }

  at(s: number): Sample {
    const f = clamp(s / this.step, 0, this.n - 1.0001), i = Math.floor(f), t = f - i;
    const l = (a: number, b: number) => a + (b - a) * t;
    return {
      x: l(this.x(i), this.x(i + 1)), y: l(this.y(i), this.y(i + 1)), z: l(this.z(i), this.z(i + 1)),
      psi: this.psi[i] + angDiff(this.psi[i + 1], this.psi[i]) * t, grade: l(this.grade[i], this.grade[i + 1]), curv: l(this.curv[i], this.curv[i + 1]),
    };
  }
  /** Nearest point to (x,z), searching only around the last known distance so stacked hairpins never swap. */
  track(x: number, z: number, near: number): { s: number; lat: number } {
    const c = Math.round(near / this.step); let best = Infinity, s = near, lat = 0;
    for (let i = Math.max(0, c - 6); i < Math.min(this.n - 1, c + 6); i++) {
      const ax = this.x(i), az = this.z(i), dx = this.x(i + 1) - ax, dz = this.z(i + 1) - az, L2 = dx * dx + dz * dz;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez;
      if (d < best) { best = d; s = (i + t) * this.step; lat = (ez * dx - ex * dz) / Math.sqrt(L2); }
    }
    return { s, lat }; // lat > 0 is to the right of travel
  }
}
