import * as THREE from 'three';
import { Path } from './path';
import { rng } from './textures';

export const STRIPE = 0.42;
/** Red slow-down stripes on the approach to the Gohtong Jaya roundabout. Positions are distances along the road. */
export const rumbleStrips = (roundabout: number) => Array.from({ length: 16 }, (_, i) => roundabout - 172 + i * 6.5);

/**
 * Slow-down bars before every sharp bend, on the side traffic arrives from (`dir` -1 for the downhill road, which is stored uphill-wards):
 * yellow before a bend, red before a hairpin. ponytail: placed by rule from the road's curvature, not surveyed; list real positions here if they are ever mapped.
 */
export function bendBars(path: Path, dir: 1 | -1, skip: [number, number][] = []) {
  const yellow: number[] = [], red: number[] = [], st = path.step, bend = (i: number) => Math.abs(path.curv[i - 1] + path.curv[i] + path.curv[i + 1]) / 3;
  for (let i = dir > 0 ? 31 : path.n - 31, was = true, last = -1e9; i > 30 && i < path.n - 30; i += dir) {
    const now = bend(i) > 1 / 50, s = i * st;
    if (now && !was && Math.abs(s - last) > 200 && !skip.some(([a, b]) => s > a && s < b)) { let peak = 0; for (let j = 0; j < 20; j++) peak = Math.max(peak, bend(i + dir * j)); for (let k = 0; k < 6; k++) (peak > 1 / 24 ? red : yellow).push(s - dir * (24 + k * 9)); last = s; }
    was = now;
  }
  return { yellow: yellow.sort((a, b) => a - b), red: red.sort((a, b) => a - b) };
}

export interface Hit { delay: number; axle: 0 | 1 }
/** Which axles rolled onto a stripe during this step, and how far into the step it happened. */
export function strikes(strips: number[], from: number, to: number, wheelbase: number, dt: number): Hit[] {
  if (to === from || Math.abs(to - from) > 8 || Math.max(from, to) < strips[0] - 5 || Math.min(from, to) > strips[strips.length - 1] + 5) return [];
  const out: Hit[] = [], a = Math.min(from, to), b = Math.max(from, to);
  for (const [axle, off] of [[0, wheelbase / 2], [1, -wheelbase / 2]] as const) for (const s of strips) { const x = s - off; if (x > a && x <= b) out.push({ axle, delay: (Math.abs(x - from) / (b - a)) * dt }); }
  return out;
}

export function makeRumble(path: Path, strips: number[], colour = '#cf4238', wide = STRIPE) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const g = c.getContext('2d')!, r = rng(17); g.fillStyle = colour; g.fillRect(0, 0, 1024, 64);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,20,15' : '255,235,215'},${0.05 + r() * 0.16})`; g.fillRect(r() * 1024, r() * 64, 3 + r() * 26, 2 + r() * 5); }
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 70; i++) { const x = r() < 0.7 ? (r() < 0.5 ? 250 : 760) + (r() - 0.5) * 240 : r() * 1024; g.beginPath(); g.ellipse(x, r() < 0.5 ? 0 : 64, 5 + r() * 34, 3 + r() * 15, 0, 0, 7); g.fill(); } // worn where the tyres run
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const p: number[] = [], u: number[] = [], ix: number[] = [];
  strips.forEach((s, k) => { const q = path.at(s), w = path.halfAt(s) - 0.35, cs = Math.cos(q.psi), sn = Math.sin(q.psi); for (const e of [-1, 1]) [-w, 0, w].forEach((l, j) => { const d = (e * wide) / 2; p.push(q.x + cs * d - sn * l, q.y + d * q.grade + 0.022 + (j === 1 ? 0.03 : 0), q.z + sn * d + cs * l); u.push(k % 2 ? j / 2 : 1 - j / 2, (e + 1) / 2); }); const b = k * 6; for (const j of [0, 1]) ix.push(b + j, b + j + 1, b + 3 + j, b + j + 1, b + 4 + j, b + 3 + j); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); geo.setIndex(ix); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true; return m;
}
