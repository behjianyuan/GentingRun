/** A finished run: its time in seconds, and where the car was each second as x, y, z, heading. */
export interface Run { t: number; path: number[] }
// ponytail: one best per car and start, whatever the traffic or weather; a second a sample keeps all 78 within localStorage's 5 MB. Key by conditions, or move to IndexedDB, if that matters.
export const bestKey = (car: string, s: number, dir: number) => `best:${car}:${Math.round(s)}:${dir}`;
export function loadBest(key: string): Run | null { try { const r = JSON.parse(localStorage.getItem(key) ?? 'null'); return r && r.t > 0 && Array.isArray(r.path) ? r : null; } catch { return null; } }
export function saveBest(key: string, run: Run) { try { localStorage.setItem(key, JSON.stringify(run)); } catch { /* storage full or blocked: the run still counted on screen */ } }

/** Notes where the car is once a second. */
export class Recorder {
  readonly path: number[] = [];
  add(t: number, c: { x: number; y: number; z: number; psi: number }) { while (t >= this.path.length / 4) this.path.push(+c.x.toFixed(1), +c.y.toFixed(2), +c.z.toFixed(1), +c.psi.toFixed(3)); }
}
/** Where a recorded run was at time t: x, y, z, heading and the slope it was on. Null once it has finished. */
export function poseAt(run: Run, t: number) {
  const p = run.path, n = p.length / 4, i = Math.floor(t); if (t < 0 || i >= n - 1) return null;
  const k = t - i, a = i * 4, b = a + 4, mix = (j: number) => p[a + j] + (p[b + j] - p[a + j]) * k, turn = Math.atan2(Math.sin(p[b + 3] - p[a + 3]), Math.cos(p[b + 3] - p[a + 3]));
  return { x: mix(0), y: mix(1), z: mix(2), psi: p[a + 3] + turn * k, pitch: Math.atan2(p[b + 1] - p[a + 1], Math.max(0.5, Math.hypot(p[b] - p[a], p[b + 2] - p[a + 2]))) };
}
