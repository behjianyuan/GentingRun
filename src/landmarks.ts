import * as THREE from 'three';
import { Box } from './entrance';
import { Ground } from './ground';
import { Path } from './path';

/** The bend at 3.36817 N, 101.77972 E, about 3.9 km from the start, in local metres. */
export const LOOKOUT = { x: -30.9, z: 2414.1 };

/** The oval glass pavilion on the outside of that bend, from a satellite view and a street photograph. */
export class Pavilion {
  readonly root = new THREE.Group(); readonly clear: Box[] = [];
  constructor(down: Path, ground: Ground, lit: (t: THREE.Texture) => THREE.Material) {
    const mat = (color: string, more = {}) => new THREE.MeshLambertMaterial({ color, ...more }), root = this.root, cx = LOOKOUT.x + 32, cz = LOOKOUT.z - 38, A = 21, B = 11.5, turn = Math.atan2(0.73, 0.68);
    let y = -1e9; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; y = Math.max(y, ground.at(cx + Math.cos(a) * 14, cz + Math.sin(a) * 14).y); } { const q = down.at(down.track(LOOKOUT.x + 17, LOOKOUT.z - 15, 6232).s); y = Math.max(q.y + 0.1, Math.min(y + 0.12, q.y + 1.2)); }
    /** A rounded oval, slightly squarer than an ellipse. */
    const oval = (k: number, grow = 0) => Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), u = Math.sign(c) * Math.abs(c) ** 0.88 * (A * k + grow), v = Math.sign(s) * Math.abs(s) ** 0.88 * (B * k + grow); return [cx + u * Math.cos(turn) - v * Math.sin(turn), cz + u * Math.sin(turn) + v * Math.cos(turn)]; });
    const loft = (rings: [number[][], number][], m: THREE.Material, uv = false, cap = false) => { const p: number[] = [], u: number[] = [], ix: number[] = [], n = 73; rings.forEach(([r, h], j) => r.forEach(([x, z], i) => { p.push(x, h, z); u.push((i / 72) * (uv ? 18 : 1), j / (rings.length - 1)); if (j && i) { const b = j * n + i; ix.push(b - n - 1, b - 1, b - n, b - n, b - 1, b); } })); if (cap) { const o = p.length / 3, h = rings.at(-1)![1]; p.push(cx, h, cz); u.push(0, 1); for (let i = 1; i < n; i++) ix.push(o, o - n + i, o - n + i - 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; root.add(k); return k; };
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256; const g = canvas.getContext('2d')!, sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#50616a'); sky.addColorStop(0.55, '#8ea1a8'); sky.addColorStop(1, '#5d655f'); g.fillStyle = sky; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(255,214,150,.35)'; g.fillRect(0, 150, 256, 70); g.fillStyle = '#23282b'; for (const x of [0, 126, 250]) g.fillRect(x, 0, 6, 256); for (const h of [0, 84, 170, 248]) g.fillRect(0, h, 256, 7);
    const glass = new THREE.CanvasTexture(canvas); glass.colorSpace = THREE.SRGBColorSpace; glass.wrapS = THREE.RepeatWrapping; glass.anisotropy = 8;
    const D = THREE.DoubleSide, conc = mat('#b4b0a5', { side: D }), metal = new THREE.MeshStandardMaterial({ color: '#b9b2a4', metalness: 0.35, roughness: 0.5, side: D });
    loft([[oval(1.02), y - 14], [oval(1.02), y + 0.15]], conc, false, true); const w = lit(glass); w.side = D; loft([[oval(0.93), y + 5.2], [oval(0.93), y + 0.15]], w, true);
    loft([[oval(0.9), y + 5.1], [oval(1, 1.7), y + 5.25], [oval(1, 2), y + 5.5], [oval(1, 1.2), y + 6.1], [oval(0.9), y + 6.8], [oval(0.76), y + 7.05]], metal, false, false); loft([[oval(0.77), y + 7.0], [oval(0.76), y + 7.1]], mat('#c5b5ae', { side: D }), false, true);
    const ribs: number[] = []; const r0 = oval(1, 2), r1 = oval(1, 1.2), r2 = oval(0.9), r3 = oval(0.76); for (let i = 0; i < 72; i++) ribs.push(r0[i][0], y + 5.53, r0[i][1], r1[i][0], y + 6.14, r1[i][1], r1[i][0], y + 6.14, r1[i][1], r2[i][0], y + 6.84, r2[i][1], r2[i][0], y + 6.84, r2[i][1], r3[i][0], y + 7.09, r3[i][1]); const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(ribs, 3)); root.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#857f74' })));
    const col = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 5.2, 10), mat('#2c3033'), 18), o = new THREE.Object3D(); oval(0.965).filter((_, i) => i % 4 === 0 && i < 72).forEach(([x, z], i) => { o.position.set(x, y + 2.7, z); o.updateMatrix(); col.setMatrixAt(i, o.matrix); }); root.add(col);

    const box = (x: number, h: number, z: number, a: number, b: number, c: number, m: THREE.Material, ry = 0) => { const k = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); k.position.set(x, h, z); k.rotation.y = ry; k.castShadow = k.receiveShadow = true; root.add(k); return k; };
    // Forecourt between the carriageway and the glass, then a low wall with teal boards and mesh along the bend.
    const s0 = 6204, s1 = 6262, p: number[] = [], ix: number[] = []; for (let s = s0, i = 0; s <= s1; s += 2, i++) { const q = down.at(s), l = 5.6; p.push(q.x - Math.sin(q.psi) * l, q.y + 0.04, q.z + Math.cos(q.psi) * l); const t = (s - s0) / (s1 - s0), a = turn + Math.PI / 2 + 1.25 - t * 2.5 , e = [cx + Math.cos(a) * 10, cz + Math.sin(a) * 10]; p.push(e[0], y + 0.12, e[1]); if (i) { const b = i * 2; ix.push(b - 2, b, b - 1, b - 1, b, b + 1); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); fg.setIndex(ix); fg.computeVertexNormals(); const f = new THREE.Mesh(fg, conc); f.receiveShadow = true; root.add(f);
    const edge = (s: number, l: number) => { const q = down.at(s); return { x: q.x - Math.sin(q.psi) * l, y: q.y, z: q.z + Math.cos(q.psi) * l, ry: -q.psi }; }, teal = mat('#1e9aa8'), mesh = mat('#14694f'), pale = mat('#ece8de');
    for (let s = 6166; s < 6206; s += 2) { const e = edge(s, 7.2); box(e.x, e.y + 1.75, e.z, 2.05, 1.3, 0.08, mesh, e.ry); }
    'BUCS'.split('').forEach((ch, i) => { const e = edge(6172 + i * 8, 7.5), c = document.createElement('canvas'); c.width = c.height = 128; const h = c.getContext('2d')!; h.fillStyle = '#1e9aa8'; h.fillRect(0, 0, 128, 128); h.fillStyle = '#fff'; h.font = '700 96px Arial, sans-serif'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillText(ch, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; box(e.x, e.y + 3.4, e.z, 1.7, 1.7, 0.08, teal, e.ry); for (const side of [-1, 1]) { const k = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), lit(t)); k.position.set(e.x + Math.sin(e.ry) * 0.06 * side, e.y + 3.4, e.z + Math.cos(e.ry) * 0.06 * side); k.rotation.y = e.ry + (side < 0 ? Math.PI : 0); root.add(k); } box(e.x, e.y + 1.6, e.z, 0.1, 3, 0.1, pale); });
    { const e = edge(6256, 10); box(e.x, y + 0.95, e.z, 4, 1.6, 2, mat('#94271f'), e.ry + 0.3); }
    // Raised car park on the south side.
    const dx = LOOKOUT.x + 43, dz = LOOKOUT.z + 8; box(dx, y - 5.8, dz, 18, 12, 30, conc); box(dx, y + 0.22, dz, 17.4, 0.06, 29.4, mat('#c9c5b9')); for (const [a, b, c, d] of [[0, 14.9, 18, 0.25], [8.9, 0, 0.25, 30], [-8.9, 0, 0.25, 30]]) box(dx + a, y + 0.7, dz + b, c, 1, d, pale); box(dx - 4, y + 1.4, dz - 8, 3, 2.3, 5, mat('#8d9397')); for (let i = 0; i < 9; i++) box(dx - 1, y + 0.27, dz - 12 + i * 2.8, 5, 0.03, 0.12, pale);
    this.clear.push({ x0: cx - 26, x1: cx + 24, z0: cz - 24, z1: cz + 24 }, { x0: dx - 12, x1: dx + 11, z0: dz - 17, z1: dz + 17 });
  }
}

/** Trees that would hide the hilltop from the bend are thinned out, as they are on the real slope. */
export function blocksView(x: number, z: number) { const dx = x - LOOKOUT.x, dz = z - LOOKOUT.z, d = Math.hypot(dx, dz); return dz < 12 && d < 420 && Math.abs(Math.atan2(dx, -dz) - 0.24) < 0.36 + 8 / (d + 1); }
