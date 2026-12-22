import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Box } from './entrance';
import { Path, ROAD_HALF } from './path';
import { makeRumble } from './rumble';
import { rng } from './textures';

/** Moulded sandstone: blocks laid in alternating pairs, with a lit top edge and a shadowed joint. */
function sandstone() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!, r = rng(29); g.fillStyle = '#8f713a'; g.fillRect(0, 0, 512, 512);
  const stone = (x: number, y: number, w: number, h: number) => { const l = 57 + r() * 11; g.fillStyle = `hsl(${40 + r() * 5} ${50 + r() * 12}% ${l}%)`; g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h - 6, 7); g.fill(); g.fillStyle = 'rgba(255,240,190,.3)'; g.fillRect(x + 7, y + 4, w - 14, 4); g.fillStyle = 'rgba(80,55,15,.28)'; g.fillRect(x + 7, y + h - 9, w - 14, 5); for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(90,65,20,${0.08 + r() * 0.12})`; const across = w > h; g.fillRect(x + 8 + r() * (w * 0.4), y + 8 + r() * (h - 18), across ? w * 0.5 : 3, across ? 3 : h * 0.3); } };
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = i * 64, y = j * 64; if ((i + j) % 2) { stone(x, y, 64, 32); stone(x, y + 32, 64, 32); } else if (r() < 0.6) { stone(x, y, 32, 64); stone(x + 32, y, 32, 64); } else stone(x, y, 64, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const TILE = 3.4;
/** Maps the stone at true size whatever the block's proportions. */
function stoned(g: THREE.BufferGeometry, round = 0) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); if (round && y < 0.7) u.setXY(i, u.getX(i) * Math.round((6.283 * round) / TILE), p.getY(i) / TILE); else if (y > x && y > z) u.setXY(i, p.getX(i) / TILE, p.getZ(i) / TILE); else u.setXY(i, (x > z ? p.getZ(i) : p.getX(i)) / TILE, p.getY(i) / TILE); } return g; }

/** The two castle-style guard posts on the climb out of Gohtong Jaya, modelled on photographs. */
export class Castles {
  readonly root = new THREE.Group(); readonly clear: Box[] = []; private spots: [number, number][] = [];
  constructor(up: Path, roundabout: number, lit: (t: THREE.Texture) => THREE.Material) {
    const mat = (color: string, side: THREE.Side = THREE.FrontSide) => new THREE.MeshLambertMaterial({ color, side }), wallM = new THREE.MeshLambertMaterial({ map: sandstone() }), dark = mat('#1c1f22'), brown = mat('#4a2517'), roofM = mat('#6d2a26', THREE.DoubleSide), slab = mat('#8e8b82');
    const site = (s: number, lat: number, L: number, W: number) => {
      const q = up.at(s), g = new THREE.Group(), x = q.x - Math.sin(q.psi) * lat, z = q.z + Math.cos(q.psi) * lat; g.position.set(x, q.y, z); g.rotation.order = 'YZX'; g.rotation.y = -q.psi; g.rotation.z = Math.atan(q.grade); this.root.add(g); this.spots.push([x, z]);
      const c = Math.abs(Math.cos(q.psi)), n = Math.abs(Math.sin(q.psi)), ex = (L * c + W * n) / 2 + 4, ez = (L * n + W * c) / 2 + 4; this.clear.push({ x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez });
      const parts: THREE.BufferGeometry[] = [], block = (px: number, py: number, pz: number, a: number, b: number, d: number) => { parts.push(stoned(new THREE.BoxGeometry(a, b, d).translate(px, py, pz)).toNonIndexed()); };
      /** A straight wall with a corbelled ledge and battlements. */
      const wall = (x0: number, z0: number, x1: number, z1: number, h: number, y0 = -1) => { const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = along ? Math.abs(x1 - x0) : Math.abs(z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, t = 0.4; block(mx, (h + y0) / 2, mz, along ? len : t, h - y0, along ? t : len); block(mx, h - 0.75, mz, along ? len : t + 0.5, 0.18, along ? t + 0.5 : len); block(mx, h - 0.35, mz, along ? len : t + 0.3, 0.7, along ? t + 0.3 : len); const N = Math.max(2, Math.round(len / 1.15)); for (let i = 0; i < N; i++) { const o = -len / 2 + (i + 0.5) * (len / N); block(mx + (along ? o : 0), h + 0.26, mz + (along ? 0 : o), along ? 0.6 : 0.42, 0.54, along ? 0.42 : 0.6); if (i % 2) block(mx + (along ? o : 0), h - 0.98, mz + (along ? 0 : o), along ? 0.14 : 0.85, 0.3, along ? 0.85 : 0.14); } };
      const tower = (px: number, pz: number, r: number, h: number) => { const cyl = (a: number, b: number, hh: number, y: number, k = r) => parts.push(stoned(new THREE.CylinderGeometry(a, b, hh, 18, 1).translate(0, y, 0), k).translate(px, 0, pz).toNonIndexed()); cyl(r, r, h + 1, h / 2 - 0.5); cyl(r * 1.16, r * 1.2, 1.5, 0); cyl(r * 1.38, r, 0.4, h - 0.1); cyl(r * 1.38, r * 1.38, 0.75, h + 0.45); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; parts.push(stoned(new THREE.BoxGeometry(0.34, 0.6, r * 0.72)).rotateY(-a).translate(px + Math.cos(a) * r * 1.22, h + 1.1, pz + Math.sin(a) * r * 1.22).toNonIndexed()); } };
      const add = (geo: THREE.BufferGeometry, m: THREE.Material, px = 0, py = 0, pz = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(px, py, pz); k.castShadow = k.receiveShadow = true; g.add(k); return k; };
      /** Arched opening on a face; dir is the outward side along z, or along x when end is set. */
      const arch = (px: number, py: number, pz: number, w: number, h: number, dir: number, end: boolean, m: THREE.Material) => { const s2 = new THREE.Shape(); s2.moveTo(-w / 2, 0); s2.lineTo(w / 2, 0); s2.lineTo(w / 2, h - w / 2); s2.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s2.lineTo(-w / 2, 0); const k = add(new THREE.ShapeGeometry(s2, 10), m, px, py, pz); k.rotation.y = end ? (dir * Math.PI) / 2 : dir > 0 ? 0 : Math.PI; k.castShadow = false; };
      const roof = (a: number, w: number, y: number, h: number, px = 0) => { const v = [-a / 2, y, -w / 2, a / 2, y, -w / 2, a / 2, y + h, 0, -a / 2, y + h, 0, -a / 2, y, w / 2, a / 2, y, w / 2, a / 2, y + h, 0, -a / 2, y + h, 0], geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7]); geo.computeVertexNormals(); add(geo, roofM, px); for (const e of [-1, 1]) { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([(e * a) / 2, y, -w / 2, (e * a) / 2, y, w / 2, (e * a) / 2, y + h, 0], 3)); t.computeVertexNormals(); add(t, mat('#2a1a16', THREE.DoubleSide), px - e * 0.4); } };
      return { g, wall, tower, block, add, arch, roof, done: () => add(mergeGeometries(parts)!, wallM) };
    };
    const pane = lit((() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d')!; g.fillStyle = '#6f7a78'; g.fillRect(0, 0, 64, 128); g.fillStyle = 'rgba(255,205,120,.5)'; g.fillRect(0, 50, 64, 78); g.strokeStyle = '#efe9da'; g.lineWidth = 4; for (const x of [2, 22, 42, 62]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); } for (let y = 2; y < 128; y += 25) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());

    // The long post in the median.
    { const L = 40, W = 5.6, z = W / 2, H = 4.7, k = site(roundabout + 119, ROAD_HALF + 5.7, L, W);
      k.wall(-L / 2, -z, L / 2, -z, H); k.wall(-L / 2, z, L / 2, z, H); k.wall(-L / 2, -z, -L / 2, z, H); k.wall(L / 2, -z, L / 2, z, H);
      for (const x of [-L / 2, L / 2]) for (const s of [-z, z]) k.tower(x, s, 0.95, s < 0 ? 6.7 : 6.2); for (const x of [-7.5, 6]) for (const s of [-z - 0.1, z + 0.1]) k.tower(x, s, 0.72, 5.9); k.roof(L - 4, W - 1.1, H - 0.7, 2.4);
      for (const [x, w] of [[-0.8, 0.95], [0.02, 0.5], [0.85, 0.95]]) k.add(new THREE.BoxGeometry(0.08, 2.15, w), brown, -L / 2 - 0.23, 1.15, x); for (const x of [10, 12.5, 15]) k.arch(x, 1.1, -z - 0.22, 0.95, 1.9, -1, false, pane); for (const x of [-15, -11, -3, 0, 3]) k.add(new THREE.BoxGeometry(0.8, 0.5, 0.06), dark, x, 2.7, -z - 0.22); k.add(new THREE.BoxGeometry(1.7, 2.4, 0.08), dark, L / 2 - 2.4, 1.2, -z - 0.22);
      const awn = k.add(new THREE.BoxGeometry(2.6, 0.08, W - 0.6), mat('#2f6b52'), L / 2 + 1.4, 2.75, 0); awn.rotation.z = -0.24; k.add(new THREE.BoxGeometry(0.2, 1, W - 1.6), mat('#2a5a43'), L / 2 + 1.5, 0.5, 0);
      const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d')!; g.fillStyle = '#c9cfc6'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#1d3550'; g.font = '600 42px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; ['PONDOK PENGAWAL', 'POLIS BANTUAN', 'KM 9 JALAN GENTING'].forEach((t, i) => g.fillText(t, 256, 48 + i * 46, 470)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = k.add(new THREE.PlaneGeometry(3, 0.94), lit(t), L / 2 + 0.5, 3.75, 0.4); s.rotation.y = Math.PI / 2;
      k.add(new THREE.BoxGeometry(L + 5, 0.9, 0.35), slab, 0, 0, -z - 1.05); const shrub = mat('#6d4a2c'), leaf = mat('#5c6b2e'); for (let i = 0; i < 9; i++) if (i !== 4) k.add(new THREE.BoxGeometry(2.3, 1.15, 0.6), i % 3 ? shrub : leaf, -L / 2 + 4 + i * 3, 0.95, -z - 0.68); k.done(); }

    // The drive-through post on the left.
    { const L = 17, W = 8.6, z = W / 2, H = 6.4, k = site(roundabout + 222, -ROAD_HALF - 3.2 - W / 2, L, W);
      k.wall(-L / 2, z, L / 2, z, H); k.wall(-L / 2, -z, L / 2, -z, H); k.wall(L / 2, -z, L / 2, -z + 2.4, H); k.wall(L / 2, z - 1.6, L / 2, z, H); k.wall(L / 2, -z, L / 2, z, H, 4); k.wall(-L / 2, -z, -L / 2, z, H, 4.6); k.block(-L / 2 + 0.5, 1, -z + 1.5, 0.4, 4, 2.6);
      for (const [x, s, h] of [[-L / 2, -z, 8.2], [-L / 2, z, 8.8], [L / 2, z, 8.2], [L / 2, -z, 7.8]]) k.tower(x, s, 1.05, h);
      k.add(new THREE.BoxGeometry(L + 1, 0.3, W), slab, 0, 0.05, 0); k.add(new THREE.BoxGeometry(L - 0.4, 0.2, W - 0.4), mat('#5a5247'), 0, 4.75, 0); k.add(new THREE.BoxGeometry(L - 3, 1.5, 0.1), pane, 1, 2.3, -z + 2.85); k.block(1, 0.8, -z + 2.6, L - 3, 1.6, 0.4); k.block(1, 3.9, -z + 2.6, L - 3, 1.5, 0.4);
      for (let i = 0; i < 26; i++) k.add(new THREE.BoxGeometry(0.06, 0.55, 0.2), brown, -L / 2 - 0.25, 4.35, -z + 1.2 + i * 0.25);
      for (const x of [-3.6, 0.4, 4.4]) k.arch(x, 0.7, z + 0.22, 1.9, 2.9, 1, false, pane); for (let i = 0; i < 8; i++) k.add(new THREE.BoxGeometry(0.85, 1, 0.06), pane, -5.4 + i * 1.55, 4.75, z + 0.22); k.arch(-6.5, 1.2, z + 0.22, 0.8, 1.6, 1, false, dark);
      const red = mat('#c8372c'), wt = mat('#eeeae0'); for (let i = 0; i < 8; i++) k.add(new THREE.BoxGeometry(0.09, 0.12, 0.6), i % 2 ? wt : red, -L / 2 - 1.6, 1.05, z - 0.9 - i * 0.6); for (let i = 0; i < 5; i++) k.add(new THREE.BoxGeometry(0.3, 0.32, 0.3), i % 2 ? wt : red, -L / 2 - 1.6, 0.16 + i * 0.32, z - 0.4); k.done(); }

    // Yellow bars across the uphill lanes beside the long post.
    const bars: number[] = []; for (let i = 0; i < 9; i++) bars.push(roundabout + 66 + i * 7.5, roundabout + 67.1 + i * 7.5); this.root.add(makeRumble(up, bars, '#e0a92c'));
  }
  /** True for mapped outlines that these models replace. */
  covers(pts: number[][]) { const x = pts.reduce((a, p) => a + p[0], 0) / pts.length, z = pts.reduce((a, p) => a + p[1], 0) / pts.length; return this.spots.some(([a, b]) => Math.hypot(a - x, b - z) < 14); }
}
