import * as THREE from 'three';
import { chevrons, concrete, leaves, Skin, stone } from './divider';
import type { Ground } from './ground';
import { clamp, Path, ROAD_HALF } from './path';
import { rng } from './textures';

export const RAIL = 0, WALL = 1, CHEV = 2, PARAPET = 3, PLANTER = 4, LAYBY = 5;
/** Above this the two roads part, so the uphill road has a free edge on its right as well. */
export const SPLIT = 13260;
/** Edges seen in Street View (May 2024) that the terrain alone would not give: from, to, side (-1 left of the climb), kind. */
export const SEEN: [number, number, number, number][] = [
  [11480, 11760, -1, PARAPET], [13900, 14100, 1, PARAPET], [14300, 14560, 1, CHEV], [15100, 15330, -1, PARAPET], [15500, 15700, -1, PARAPET],
  [5130, 5270, -1, LAYBY], [17060, 17420, -1, PLANTER], [17060, 17420, 1, PLANTER],
];

/**
 * What stands along one edge of the uphill road at each sample. The hillside decides most of it, as it does on the real road:
 * a stone toe wall under a cutting, a steel rail above a drop, and a chevron barrier round the outside of the hairpins above Gohtong Jaya.
 */
export interface Rule { from: number; to?: number; /** hairpins get chevron barriers above this distance */ chev: number; /** what guards a drop */ drop: number; seen?: typeof SEEN; skip?: [number, number][] }
export function edgeKinds(up: Path, dem: (x: number, z: number) => number, side: -1 | 1, { from, to = 1e9, chev, drop, seen = [], skip = [] }: Rule): Uint8Array {
  const n = up.n, rise = new Float32Array(n), out = new Uint8Array(n);
  for (let i = 0; i < n; i++) rise[i] = dem(up.x(i) - Math.sin(up.psi[i]) * side * 16, up.z(i) + Math.cos(up.psi[i]) * side * 16) - up.y(i);
  for (let i = 0; i < n; i++) {
    const s = i * up.step; if (s < from || s > to || (up.plaza && Math.abs(s - up.plaza.s - 29) < 160) || skip.some(([a, b]) => s >= a && s <= b)) continue;
    let hill = 0, bend = 0, m = 0; for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++, m++) { hill += rise[j]; bend += up.curv[j]; }
    out[i] = hill / m > 1 ? WALL : s > chev && Math.abs(bend / m) > 1 / 45 && Math.sign(bend) === -side ? CHEV : drop;
    for (const [a, b, sd, k] of seen) if (sd === side && s >= a && s <= b) out[i] = k;
  }
  // Nothing is built in runs shorter than 20 m.
  for (let i = 1, from = 0; i <= n; i++) if (i === n || out[i] !== out[from]) { if (i - from < 5 && from) out.fill(out[from - 1], from, i); from = i; }
  return out;
}

const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, rng(w * 5 + h)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
/** Kerb stones painted black and white, 1 m each. */
const kerb = (a = '#232324', b = '#e4e2d8') => canvas(64, 16, (g) => { g.fillStyle = b; g.fillRect(0, 0, 64, 16); g.fillStyle = a; g.fillRect(0, 0, 32, 16); });
/** Resam ferns and grass on a cut slope: pale fronds over darker gaps. */
const ferns = () => canvas(256, 256, (g, r) => {
  g.fillStyle = '#3f5a26'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { const x = r() * 256, y = r() * 256, a = -1.57 + (r() - 0.5) * 2.2, s = 7 + r() * 13; g.strokeStyle = `hsl(${78 + r() * 22} ${38 + r() * 20}% ${24 + (i / 1500) * 22 + r() * 8}%)`; g.lineWidth = 2 + r() * 3; for (const o of [0, x > 128 ? -256 : 256]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + Math.cos(a) * s, y + Math.sin(a) * s, x + o + Math.cos(a + 0.9) * s * 1.6, y + Math.sin(a + 0.9) * s * 1.6); g.stroke(); } }
});

/** The edges of the uphill road, drawn from Street View: toe walls and fern banks, chevron barriers, parapets and hedge planters. */
export class Roadside {
  readonly root = new THREE.Group(); private kinds: Record<number, Uint8Array>;
  /** `flip` is for the downhill road, which is stored uphill-wards: its chevrons point the way its traffic turns. */
  constructor(up: Path, ground: Ground, left: Rule, right: Rule, flip = false) {
    this.kinds = { [-1]: edgeKinds(up, (x, z) => ground.dem(x, z), -1, left), 1: edgeKinds(up, (x, z) => ground.dem(x, z), 1, right) };
    const lam = (map: THREE.Texture) => new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }), tar = lam(concrete()), mats = [lam(stone()), lam(kerb()), lam(ferns()), lam(concrete()), lam(chevrons()), lam(leaves()), tar, lam(kerb('#d8402f', '#eeeae2'))]; tar.color.set('#6f7072');
    for (const side of [-1, 1]) for (let a = 0; a < up.n - 1; a += 64) {
      const [S, K, B, C, V, H, A, R] = mats.map(() => new Skin()); let was = -1;
      for (let i = a; i <= Math.min(up.n - 1, a + 64); i++) {
        const k = this.kinds[side][i], join = k === was, s = i * up.step, c = Math.cos(up.psi[i]), sn = Math.sin(up.psi[i]), E = ROAD_HALF + 0.85, y0 = up.y(i); was = k; if (!k) continue;
        const P = (l: number, y: number, u: number, v: number) => [up.x(i) - sn * l * side, y0 + y, up.z(i) + c * l * side, u, v], rise = (l: number) => ground.at(up.x(i) - sn * l * side, up.z(i) + c * l * side).y - y0;
        if (k === WALL) {
          // Painted kerb, open drain, then rubble pitching leaning back into the bank.
          const h = clamp(rise(E + 4) + 0.3, 0.5, 1.4);
          K.row([P(E - 0.3, 0, s / 2, 0), P(E - 0.3, 0.2, s / 2, 0.5), P(E - 0.05, 0.2, s / 2, 1), P(E - 0.05, -0.3, s / 2, 1)], join);
          S.row([P(E - 0.05, -0.3, s / 3.6, 0), P(E + 0.55, -0.3, s / 3.6, 0.08), P(E + 1.05, h, s / 3.6, 1), P(E + 1.45, h, s / 3.6, 1.2)], join);
          B.row([0, 1, 2, 3, 4].map((j) => { const l = E + 1.45 + j * 2.1, g = rise(l); return P(l, j < 4 ? Math.max(g, h * (1 - j / 4)) + 0.25 : g - 0.9, s / 5, j * 0.42); }), join);
        } else if (k === LAYBY) {
          // Paved pull-in closed off by red and white water barriers.
          A.row([P(ROAD_HALF + 0.2, 0.03, s / 4, 0), P(E + 5, 0.03, s / 4, 1.5)], join); R.row([P(E + 5, 0, s / 2, 0), P(E + 5.1, 0.8, s / 2, 0.5), P(E + 5.4, 0.8, s / 2, 0.6), P(E + 5.5, 0, s / 2, 1)], join);
        } else if (k === PLANTER) {
          // Concrete trough with a clipped hedge, as outside the hotels.
          C.row([P(E, -0.1, s / 4, 0), P(E, 0.85, s / 4, 0.8), P(E + 0.14, 0.85, s / 4, 1)], join); const w = Math.sin(s * 0.3) * 0.05;
          H.row([P(E + 0.14, 0.8, s / 2, 0), P(E + 0.1, 1.42 + w, s / 2, 0.3), P(E + 0.8, 1.58 + w, s / 2, 0.7), P(E + 1.5, 1.42 + w, s / 2, 1.1), P(E + 1.55, 0.3, s / 2, 1.6)], join);
        } else {
          C.row([P(E, -0.4, s / 4, 0), P(E + 0.05, 1.02, s / 4, 0.8), P(E + 0.33, 1.02, s / 4, 1), P(E + 0.36, -1.2, s / 4, 0)], join);
          if (k === CHEV) { const u = (flip ? -s : s) / 2; V.row([P(E + 0.005, 0.34, u, 0), P(E + 0.03, 1.035, u, 1), P(E + 0.33, 1.035, u, 1)], join); }
        }
      }
      [S, K, B, C, V, H, A, R].forEach((q, j) => { if (q.i.length) this.root.add(q.mesh(mats[j], j !== 2 && j !== 1 && j !== 6)); });
    }
  }
  /** True where something of ours stands instead of the steel rail. lat < 0 is the left edge. */
  has(lat: number, i: number) { return this.kinds[lat < 0 ? -1 : 1][i] !== RAIL; }
}

/**
 * The covered footbridge that runs on tall piers beside the last hairpin, from Street View and a satellite view.
 * Its line, height and length are estimates.
 */
export function walkway(up: Path, ground: Ground) {
  const root = new THREE.Group(), lam = (color: string, more = {}) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, ...more }), [D, R, G] = [new Skin(), new Skin(), new Skin()], piers: THREE.BufferGeometry[] = [], s0 = 16690, s1 = 17010, y0 = up.at(s0).y + 12.5, y1 = up.at(s1).y + 5;
  for (let s = s0, n = 0; s <= s1; s += 4, n++) {
    const q = up.at(s), Y = y0 + ((y1 - y0) * (s - s0)) / (s1 - s0), P = (l: number, y: number) => [q.x + Math.sin(q.psi) * (13 + l), Y + y, q.z - Math.cos(q.psi) * (13 + l), s / 4, y];
    D.row([P(-1.7, -1), P(-1.7, 0), P(1.7, 0), P(1.7, -1), P(-1.7, -1)], n > 0); R.row([P(-2, 3), P(0, 3.5), P(2, 3)], n > 0); G.row([P(-1.7, 0), P(-1.7, 3)], n > 0);
    if (n % 7 === 3) { const [x, , z] = P(0, 0), g = ground.at(x, z).y - 1, h = Y - 1 - g; piers.push(new THREE.BoxGeometry(1.1, h, 1.1).rotateY(-q.psi).translate(x, g + h / 2, z)); }
  }
  for (let s = s0; s <= s1; s += 4) { const q = up.at(s), Y = y0 + ((y1 - y0) * (s - s0)) / (s1 - s0); G.row([[q.x + Math.sin(q.psi) * 11.3, Y, q.z - Math.cos(q.psi) * 11.3, 0, 0], [q.x + Math.sin(q.psi) * 11.3, Y + 3, q.z - Math.cos(q.psi) * 11.3, 0, 1]], s > s0); }
  const grey = lam('#8f969a'); root.add(D.mesh(grey, true), R.mesh(lam('#8f342c'), true), G.mesh(lam('#8f342c', { transparent: true, opacity: 0.7 }), false));
  for (const g of piers) { const m = new THREE.Mesh(g, grey); m.castShadow = true; root.add(m); }
  return root;
}
