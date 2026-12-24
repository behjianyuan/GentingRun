import * as THREE from 'three';
import { clamp, Path, ROAD_HALF } from './path';
import { rng } from './textures';

const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, rng(w + h * 3)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
/** Random rubble set in pale mortar. Tiles horizontally. */
export const stone = () => canvas(1024, 256, (g, r) => {
  g.fillStyle = '#918e82'; g.fillRect(0, 0, 1024, 256);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 10; i++) {
    const w = 1024 / 10, x = (i + (row % 2) / 2) * w + (r() - 0.5) * 24, y = row * 86 + 42 + (r() - 0.5) * 16, l = 27 + r() * 17, tone = `hsl(${195 + r() * 40} ${4 + r() * 8}% ${l}%)`, n = 5 + Math.floor(r() * 3), rad = Array.from({ length: n }, () => 0.82 + r() * 0.36);
    for (const o of [0, -1024]) { g.beginPath(); rad.forEach((k, j) => { const a = (j / n) * 6.283; g.lineTo(x + o + Math.cos(a) * k * w * 0.5, y + Math.sin(a) * k * 42); }); g.closePath(); g.fillStyle = tone; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(20,24,26,.35)'; g.stroke(); }
  }
});
export const leaves = () => canvas(512, 512, (g, r) => {
  g.fillStyle = '#141f10'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { const x = r() * 512, y = r() * 512, a = r() * 6.283, s = 9 + r() * 12, t = i / 2600; g.fillStyle = `hsl(${88 + r() * 26} ${24 + r() * 16}% ${8 + t * 15 + r() * 8}%)`; for (const ox of [0, x > 480 ? -512 : 512]) { g.save(); g.translate(x + ox, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, s, s * 0.38, 0, 0, 7); g.fill(); g.restore(); } }
});
/** One 2 m chevron per tile, pointing along +u. */
export const chevrons = () => canvas(256, 128, (g, r) => {
  g.fillStyle = '#f0b51d'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#26241f'; g.beginPath(); g.moveTo(60, 6); g.lineTo(136, 6); g.lineTo(200, 64); g.lineTo(136, 122); g.lineTo(60, 122); g.lineTo(124, 64); g.fill();
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(110,95,60,${r() * 0.16})`; g.fillRect(r() * 256, r() * 128, 2 + r() * 14, 1 + r() * 4); }
});
export const concrete = () => canvas(256, 128, (g, r) => { g.fillStyle = '#aaa396'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 1500; i++) { const v = 110 + r() * 90; g.fillStyle = `rgba(${v},${v - 5},${v - 16},.28)`; g.fillRect(r() * 256, r() * 128, 2 + r() * 10, 2 + r() * 14); } });

export class Skin {
  p: number[] = []; u: number[] = []; i: number[] = []; private prev = -1;
  row(pts: number[][], join: boolean) { const b = this.p.length / 3; for (const [x, y, z, u, v] of pts) { this.p.push(x, y, z); this.u.push(u, v); } if (join && this.prev >= 0) for (let k = 0; k < pts.length - 1; k++) this.i.push(this.prev + k, this.prev + k + 1, b + k, this.prev + k + 1, b + k + 1, b + k); this.prev = b; }
  quad(q: number[][]) { const b = this.p.length / 3; for (const [x, y, z, u, v] of q) { this.p.push(x, y, z); this.u.push(u, v); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  mesh(m: THREE.Material, shadow: boolean) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeVertexNormals(); const k = new THREE.Mesh(g, m); k.castShadow = shadow; k.receiveShadow = true; k.matrixAutoUpdate = false; return k; }
}

/**
 * The divider from Genting Sempah to the Gohtong Jaya roundabout: a stepped stone wall with a clipped
 * hedge beside the uphill lanes, and a concrete parapet with chevrons on bends beyond the downhill lanes.
 */
export class Divider {
  readonly root = new THREE.Group(); readonly downEnd: number;
  constructor(private up: Path, down: Path, private end: number, private skip: [number, number][], open: [number, number][] = []) {
    const e = up.at(end); let best = 1e9, di = 0; for (let i = 0; i < down.n; i++) { const d = Math.hypot(down.x(i) - e.x, down.z(i) - e.z); if (d < best) { best = d; di = i; } } this.downEnd = di * down.step;
    const wallM = new THREE.MeshLambertMaterial({ map: stone(), side: THREE.DoubleSide }), hedgeM = new THREE.MeshLambertMaterial({ map: leaves(), side: THREE.DoubleSide }), conM = new THREE.MeshLambertMaterial({ map: concrete(), side: THREE.DoubleSide }), chevM = new THREE.MeshLambertMaterial({ map: chevrons(), side: THREE.DoubleSide });
    const r = rng(77), STEP = 4 / 3, SPAN = 192; let near = 0;
    /** Distance to the downhill carriageway, following it along rather than searching all of it. */
    const gapAt = (x: number, z: number, wide: boolean) => { let m = 1e9, k = near; const a = wide ? 0 : Math.max(0, near - 40), b = wide ? down.n : Math.min(down.n, near + 40); for (let i = a; i < b; i++) { const d = Math.hypot(down.x(i) - x, down.z(i) - z); if (d < m) { m = d; k = i; } } near = k; return m; };
    for (let a = 0; a < end; a += SPAN) {
      const W = new Skin(), H = new Skin(); let wall = false, hedge = false;
      for (let n = 0; n <= SPAN / STEP; n++) {
        const s = a + n * STEP; if (s > end) break; const q = up.at(s); if (!this.has(s)) { wall = hedge = false; continue; }
        const c = Math.cos(q.psi), sn = Math.sin(q.psi), h0 = up.halfAt(s) + 0.85, gap = gapAt(q.x, q.z, n % 48 === 0), room = Math.min(1.25, gap - ROAD_HALF - 0.4 - h0 - 0.18), P = (l: number, y: number, u: number, v: number) => [q.x - sn * l, q.y + y, q.z + c * l, u, v];
        // The wall steps with the slope every few metres, as the real one does.
        const step = Math.floor(s / 5.34) * 5.34 + 2.67, top = clamp(0.5 + (up.at(step).y - q.y), 0.34, 0.66), u = s / 3.6;
        W.row([P(h0, -0.25, u, 0), P(h0, top, u, (top + 0.25) / 0.95), P(h0 + 0.28, top, u, 1), P(h0 + 0.28, -0.4, u, 0)], wall); wall = true;
        if (room < 0.36) { hedge = false; continue; }
        const j = () => (r() - 0.5) * 0.13, l0 = h0 + 0.13, l1 = l0 + room, y1 = 1.28 + Math.sin(s * 0.21) * 0.05, hu = s / 2;
        H.row([P(l0 + 0.06, top - 0.06, hu, 0), P(l0 - 0.05 + j(), 0.88 + j(), hu, 0.25), P(l0 + 0.08 + j(), y1 - 0.08 + j(), hu, 0.45), P((l0 + l1) / 2 + j(), y1 + 0.03 + j(), hu, 0.7), P(l1 - 0.06 + j(), y1 - 0.08 + j(), hu, 0.95), P(l1 + j(), 0.7, hu, 1.2), P(l1 - 0.05, -0.5, hu, 1.7)], hedge); const joined = hedge; hedge = true; if (!joined) continue;
        // Loose sprigs break up the silhouette.
        for (let k = 0; k < 5; k++) { const side = r() < 0.4, l = side ? l0 - 0.06 : l0 + r() * room, y = side ? 0.7 + r() * 0.5 : y1 - 0.02, d = r() * STEP, w = 0.09 + r() * 0.08, t = 0.14 + r() * 0.13, x = q.x - sn * l + c * d, z = q.z + c * l + sn * d, b = r() * 6.283, dx = Math.cos(b) * w, dz = Math.sin(b) * w, uu = r(), vv = r(), Y = q.y + y + d * q.grade; H.quad([[x - dx, Y - 0.05, z - dz, uu, vv], [x + dx, Y - 0.05, z + dz, uu + 0.07, vv], [x + dx * 0.7 + dz, Y + t, z + dz * 0.7 - dx, uu + 0.07, vv + 0.07], [x - dx * 0.7 + dz, Y + t, z - dz * 0.7 - dx, uu, vv + 0.07]]); }
      }
      if (W.i.length) this.root.add(W.mesh(wallM, false)); if (H.i.length) this.root.add(H.mesh(hedgeM, true));
    }
    for (let a = 0; a < di; a += 64) {
      const C = new Skin(), V = new Skin(); let run = false, bend = false;
      for (let i = a; i <= Math.min(di, a + 64); i++) {
        const l = ROAD_HALF + 0.85, psi = down.psi[i], P = (o: number, y: number, u: number, v: number) => [down.x(i) - Math.sin(psi) * o, down.y(i) + y, down.z(i) + Math.cos(psi) * o, u, v], x = down.x(i) - Math.sin(psi) * l, z = down.z(i) + Math.cos(psi) * l;
        let clash = open.some(([p, q]) => i * down.step > p && i * down.step < q); for (let j = 0; j < up.n; j += 2) if (Math.hypot(up.x(j) - x, up.z(j) - z) < 6.5) { clash = true; break; } if (clash) { run = bend = false; continue; }
        const u = (i * down.step) / 4, k = down.curv[i];
        C.row([P(l, -0.4, u, 0), P(l + 0.05, 1.02, u, 0.8), P(l + 0.33, 1.02, u, 1), P(l + 0.36, -1.2, u, 0)], run); run = true;
        // Downhill traffic runs against the stored direction, so u is reversed.
        if (Math.abs(k) > 1 / 95) { V.row([P(l + 0.005, 0.34, -i * down.step / 2, 0), P(l + 0.03, 1.035, -i * down.step / 2, 1), P(l + 0.33, 1.035, -i * down.step / 2, 1)], bend); bend = true; } else bend = false;
      }
      if (C.i.length) this.root.add(C.mesh(conM, true)); if (V.i.length) this.root.add(V.mesh(chevM, false));
    }
  }
  /** True where the uphill lanes have the stone wall on their right. */
  has(s: number) { return s <= this.end && this.up.halfAt(s) < ROAD_HALF + 0.05 && !this.skip.some(([a, b]) => s > a && s < b); }
}
