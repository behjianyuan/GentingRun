import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chevrons, stone } from './divider';
import { Box } from './entrance';
import { conifer } from './flora';
import { Ground } from './ground';
import { clamp, Path } from './path';
import { rng } from './textures';

/** Where the left of the climb has a stone retaining wall instead of a steel rail. */
export const WALL: [number, number] = [10500, 10706];
const F = '"Barlow Condensed", "Arial Narrow", sans-serif', V = THREE.Vector3;
const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
type Lit = (t: THREE.Texture) => THREE.Material;

/** White lettering on a blue road sign, one panel per destination. `turn` is an arrow: up, or round to the right. */
const blue = (w: number, h: number, rows: { text: string[]; turn?: 'up' | 'round'; size: number }[]) => tex(w, h, (g) => {
  g.fillStyle = '#1459b3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14); const all = rows.reduce((a, r) => a + r.text.length * r.size * 1.12 + 22, 0); let y = (h - all) / 2;
  rows.forEach((r, i) => {
    if (i) { g.fillStyle = '#fff'; g.fillRect(10, y - 2, w - 20, 4); } const tall = r.text.length * r.size * 1.12 + 22, cy = y + tall / 2, x = r.turn ? 74 : 26; g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 9;
    if (r.turn === 'up') { g.fillRect(36, cy - 16, 9, 40); g.beginPath(); g.moveTo(40, cy - 32); g.lineTo(58, cy - 6); g.lineTo(22, cy - 6); g.fill(); } if (r.turn === 'round') { g.beginPath(); g.moveTo(54, cy + 26); g.lineTo(54, cy - 8); g.arc(41, cy - 8, 13, 0, Math.PI, true); g.lineTo(28, cy + 8); g.stroke(); g.beginPath(); g.moveTo(28, cy + 28); g.lineTo(44, cy + 6); g.lineTo(12, cy + 6); g.fill(); }
    g.font = `600 ${r.size}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; r.text.forEach((t, k) => g.fillText(t, x, y + 11 + r.size * 1.12 * (k + 0.5), w - x - 20)); y += tall;
  });
});
const board = (w: number, h: number, bg: string, fg: string, lines: [string, number][], edge?: string) => tex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (edge) { g.fillStyle = edge; g.fillRect(0, h * 0.86, w, h * 0.14); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const all = lines.reduce((a, l) => a + l[1], 0); let y = (h * (edge ? 0.88 : 1) - all) / 2; for (const [t, s] of lines) { g.font = `600 ${s}px ${F}`; g.fillText(t, w / 2, y + s / 2, w * 0.92); y += s; } });

/** The Premium Outlets bend (3.4018-3.4038 N, 101.784-101.7855 E), modelled on three street photographs. */
export class Outlets {
  readonly root = new THREE.Group(); readonly clear: Box[] = [];
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>(); private mats = new Map<string, THREE.Material>();
  constructor(private up: Path, private down: Path, private ground: Ground, private treeMat: THREE.Material, private trees: THREE.BufferGeometry[], private lit: Lit) {
    this.mall(); this.wallAndLawn(); this.bridge(); this.bend(); this.signs();
    for (const [m, g] of this.parts) { const k = new THREE.Mesh(mergeGeometries(g)!, m); k.castShadow = k.receiveShadow = true; this.root.add(k); }
  }
  private at(s: number, l: number, h = 0, p = this.up) { const q = p.at(s); return new V(q.x - Math.sin(q.psi) * l, q.y + h, q.z + Math.cos(q.psi) * l); }
  private mat(c: string) { let m = this.mats.get(c); if (!m) this.mats.set(c, (m = new THREE.MeshLambertMaterial({ color: c }))); return m; }
  private keep(v: THREE.Vector3, m: number) { this.clear.push({ x0: v.x - m, x1: v.x + m, z0: v.z - m, z1: v.z + m }); }
  /** Adds a box, placed in a frame, to the batch for its material. */
  private box(f: THREE.Object3D, x: number, y: number, z: number, a: number, b: number, c: number, m: string | THREE.Material, tilt = 0) { const g = new THREE.BoxGeometry(a, b, c); if (tilt) g.rotateX(tilt); g.translate(x, y, z); f.updateMatrixWorld(); g.applyMatrix4(f.matrixWorld); const k = typeof m === 'string' ? this.mat(m) : m; this.parts.set(k, [...(this.parts.get(k) ?? []), g]); }
  private face(f: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, t: THREE.Texture, turn = 0) { const k = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.lit(t)); k.position.set(x, y, z); k.rotation.y = turn; f.add(k); }
  /** A frame whose +z looks towards a point. */
  private stand(p: THREE.Vector3, look: THREE.Vector3, y = this.ground.at(p.x, p.z).y) { const g = new THREE.Group(); g.position.set(p.x, y, p.z); g.rotation.y = Math.atan2(look.x - p.x, look.z - p.z); this.root.add(g); g.updateMatrixWorld(); return g; }
  private plant(list: [THREE.Vector3, number, number, string][], geo: THREE.BufferGeometry) { const m = new THREE.InstancedMesh(geo, this.treeMat, list.length), o = new THREE.Object3D(), r = rng(list.length + 5); list.forEach(([p, h, w, c], i) => { o.position.copy(p); o.rotation.y = r() * 6.28; o.scale.set(h * w, h, h * w); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color(c).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.07)); }); m.castShadow = true; m.frustumCulled = false; this.root.add(m); }

  /** Car park below, shops above: cream panels, brick-red pilasters, stone-clad corners and a big dark name board. */
  private mall() {
    const a = this.at(10626, -22), b = this.at(10722, -23), L = a.distanceTo(b), f = new THREE.Group(), y0 = 1064.6; f.position.set(a.x, y0, a.z); f.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); this.root.add(f); f.updateMatrixWorld(); const D = 46;
    const cream = '#d3ccbf', pale = '#e4dfd5', red = '#98494c', taupe = '#bba68e', dark = '#3a3d40', grey = '#8b8d8c', roof = '#5a5e61';
    const deck = tex(512, 128, (g) => { g.fillStyle = '#26282a'; g.fillRect(0, 0, 512, 128); for (let i = 0; i < 8; i++) { g.fillStyle = '#6f6c64'; g.fillRect(i * 64 + 4, 0, 9, 128); g.fillStyle = '#d8d2b8'; g.fillRect(i * 64 + 22, 16, 30, 5); g.fillStyle = ['#7d2b2b', '#c9cccd', '#3b4f74', '#55585a'][i % 4]; g.beginPath(); g.roundRect(i * 64 + 18, 84, 40, 26, 9); g.fill(); } }); deck.wrapS = THREE.RepeatWrapping; deck.repeat.x = 3; const inner = this.lit(deck);
    // z runs from the road front (0) back into the hill (-D); x runs up the road.
    this.box(f, L / 2, 6, -D / 2, L - 1, 26, D - 2.4, '#55534e'); this.box(f, L / 2, 16.5, -D / 2, L, 8.4, D, cream); this.box(f, L / 2, 20.95, -D / 2, L + 1.4, 0.5, D + 1.4, roof);
    for (let k = 0; k < 4; k++) { const y = 0.5 + k * 3.05; for (const [x, w, z, turn] of [[L / 2, L - 1, -1.15, 0], [0.45, D - 2, -D / 2, -Math.PI / 2]] as const) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 2), inner); p.position.set(x, y + 1.6, z); p.rotation.y = turn; f.add(p); } this.box(f, L / 2, y, -0.5, L, 1.15, 1, pale); this.box(f, 0.4, y, -D / 2, 1, 1.15, D, pale); }
    // Upper storeys: a pale band and small tan panels, as on the real wall.
    this.box(f, L / 2, 14.2, 0.04, L, 0.25, 0.1, pale); this.box(f, L / 2, 18.4, 0.04, L, 0.25, 0.1, pale); for (let x = 22, i = 0; x < L - 18; x += 6.6, i++) { this.box(f, x, i % 2 ? 15.4 : 16.7, 0.05, 3.2, 1.3, 0.12, '#a59880'); } for (let z = 18, i = 0; z < D - 4; z += 7, i++) this.box(f, -0.05, i % 2 ? 15.4 : 16.8, -z, 0.12, 1.3, 3.2, '#a59880');
    // Upright timber-look slats over the middle of the car park, and along the end wall.
    const slats: THREE.Matrix4[] = [], o = new THREE.Object3D(), r = rng(31); for (let x = 33; x < L - 20; x += 0.55) { o.position.set(x, 6.2 + (r() - 0.5) * 0.5, 0.35); o.scale.set(0.2, 11.4, 0.3); o.rotation.set(0, 0, 0); o.updateMatrix(); slats.push(o.matrix.clone()); } for (let z = 19; z < D - 2; z += 0.6) { o.position.set(-0.4, 5.4 + (r() - 0.5) * 0.4, -z); o.scale.set(0.3, 8.6, 0.2); o.updateMatrix(); slats.push(o.matrix.clone()); }
    const sm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.mat('#a39b8c'), slats.length); slats.forEach((m, i) => sm.setMatrixAt(i, m)); sm.castShadow = true; sm.frustumCulled = false; f.add(sm);
    const tower = (x0: number, w: number, top: number, names: [THREE.Texture, THREE.Texture]) => {
      const x = x0 + w / 2, d = 15, z = -d / 2 + 1.6; this.box(f, x, top / 2 - 3, z, w, top + 6, d, taupe); this.box(f, x, 0.2, z, w + 0.5, 9, d + 0.5, '#979892'); this.box(f, x, 1.4, 1.98, w * 0.62, 4.6, 0.1, '#d9d4ca'); this.box(f, x0 - 0.33, 1.4, z, 0.1, 4.6, d * 0.62, '#d9d4ca');
      for (const e of [x0 + 0.7, x0 + w - 0.7]) this.box(f, e, top / 2 + 2.2, 1.85, 1.5, top - 5, 0.5, red); for (const e of [2 - 1.1, 1.6 - d + 0.8]) this.box(f, x0 - 0.2, top / 2 + 2.2, e, 0.5, top - 5, 1.5, red);
      this.box(f, x, top - 4.6, 1.9, w - 1.6, 5.4, 0.7, '#f2f0ea'); this.box(f, x, top - 4.6, 2.2, w - 3, 4.2, 0.2, '#8f918c'); this.box(f, x0 - 0.3, top - 4.6, z, 0.7, 5.4, d - 1.6, '#f2f0ea'); this.box(f, x0 - 0.6, top - 4.6, z, 0.2, 4.2, d - 3, '#8f918c');
      this.box(f, x, top + 1.6, z, w - 0.4, 3.2, d - 0.4, grey); for (let k = 0; k < 4; k++) this.box(f, x, top + 0.4 + k * 0.85, z, w, 0.14, d, '#a5a7a5'); this.box(f, x, top - 0.35, z + 0.6, w + 3, 0.35, d + 3.4, roof); this.box(f, x, top + 3.4, z, w + 1.4, 0.35, d + 1.4, roof);
      this.face(f, x, top - 4.6, 2.32, w - 4, 3.2, names[0]); this.face(f, x0 - 0.72, top - 4.6, z, d - 4, 3.2, names[0], -Math.PI / 2); this.face(f, x, top - 10.6, 1.72, w - 5, 2, names[1]);
    };
    tower(-1, 16, 20, [board(512, 160, '#8f918c', '#ffffff', [['SPORTS', 130]]), board(512, 110, '#2a2329', '#ffffff', [['COFFEE & TEA', 84]], '#6d3a8c')]); tower(L - 14, 14.5, 19, [board(512, 170, '#6f7270', '#ffffff', [['OUTLET', 120]]), board(512, 110, '#20262c', '#ffffff', [['MENSWEAR', 88]])]);
    this.box(f, 48, 19.6, 0.6, 33, 9.4, 0.9, pale); this.box(f, 48, 19.6, 0.95, 31.6, 8.2, 0.5, dark); this.face(f, 48, 19.6, 1.23, 30.6, 7.6, board(1536, 382, '#3a4046', '#ffffff', [['GENTING HIGHLANDS', 150], ['PREMIUM OUTLETS', 128], ['Awana', 54]]));
    // Covered gallery on the end that faces approaching drivers.
    for (let z = 20; z < D; z += 6.4) this.box(f, 0.4, 14.6, -z, 0.5, 3.6, 0.5, pale); this.box(f, 0, 20.6, -D / 2 - 6, 3.4, 0.3, D - 14, '#7c5a4b');
    const c = this.at(10670, -46); this.keep(c, 58); for (let s = 10590; s < 10740; s += 10) this.keep(this.at(s, -16), 9); for (let s = 10510; s < 10620; s += 10) for (let l = -20; l > -20 - (s - 10500) * 0.55; l -= 10) this.keep(this.at(s, l), 8); // open view of it from the approach
    // Steel rail and golden hedge along the front.
    for (let s = 10592; s < 10706; s += 4) { const p = this.at(s, -18.2), q = this.at(s + 4, -18.2), y = this.lawn(s, -18.2), g = this.stand(p, q, y); this.box(g, 0, 0.62, 2, 0.06, 0.3, 4.02, '#a9afb2'); this.box(g, 0, 0.35, 0, 0.12, 0.9, 0.12, '#8d9396'); }
    const hedge: [THREE.Vector3, number, number, string][] = []; for (let s = 10588; s < 10704; s += 1.5) { const l = -16.8 - r() * 0.7, p = this.at(s, l); p.y = this.lawn(s, l) - 0.75; if (Math.sin(s * 0.11) > -0.75) hedge.push([p, 1.7 + r() * 0.5, 1.15, r() < 0.65 ? '#a9b83a' : '#4f7a33']); } this.plant(hedge, this.trees[1]);
    const young: [THREE.Vector3, number, number, string][] = []; for (const [s, l, h] of [[10596, -14, 5], [10604, -11.5, 9], [10619, -14.6, 4.2], [10633, -13.4, 6.4], [10641, -14.4, 5.2], [10668, -14, 5.6], [10690, -13.6, 5]]) { const p = this.at(s, l); p.y = this.lawn(s, l) - 0.2; young.push([p, h, 0.72, '#58883a']); } this.plant(young, this.trees[0]);
  }

  /** Height of the grass between the retaining wall and the building. */
  private lawn(s: number, l: number) { const wall = this.wallTop(s), q = this.up.at(s), far = this.at(s, -21), k = clamp((-l - 6.4) / 14.6, 0, 1), p = this.at(s, l); return Math.max(q.y + wall + (this.ground.at(far.x, far.z).y + 0.15 - q.y - wall) * k * k * (3 - 2 * k), this.ground.at(p.x, p.z).y + 0.06); }
  private wallTop(s: number) { return 0.5 + 1.5 * clamp((s - 10572) / 26, 0, 1) * clamp((WALL[1] - s) / 26, 0.1, 1); }
  private wallAndLawn() {
    const t = stone(), wall = new THREE.MeshLambertMaterial({ map: t, color: '#a9a79f', side: THREE.DoubleSide }), strip = (rows: number[][][], m: THREE.Material) => { const p: number[] = [], u: number[] = [], ix: number[] = [], n = rows[0].length; rows.forEach((r, i) => { for (const [x, y, z, a, b] of r) { p.push(x, y, z); u.push(a, b); } if (i) for (let k = 0; k < n - 1; k++) { const o = i * n + k; ix.push(o - n, o - n + 1, o, o - n + 1, o + 1, o); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const k = new THREE.Mesh(g, m); k.receiveShadow = true; k.castShadow = true; this.root.add(k); };
    const face: number[][][] = [], grass: number[][][] = []; for (let s = WALL[0]; s <= WALL[1]; s += 2) { const h = this.wallTop(s), P = (l: number, y: number, u: number, v: number) => { const p = this.at(s, l, y); return [p.x, p.y, p.z, u, v]; }; face.push([P(-5.95, -0.3, s / 3.2, 0), P(-6.15, h, s / 3.2, (h + 0.3) / 1.1), P(-6.55, h + 0.02, s / 3.2, (h + 0.7) / 1.1), P(-6.6, h - 0.5, s / 3.2, 0)]); if (s >= 10574) { const y0 = this.up.at(s).y; grass.push([-6.5, -8, -10, -12.5, -15, -18, -21, -23].map((l) => P(l, this.lawn(s, l) - y0, s / 6, l / 6))); } }
    strip(face, wall); const turf = tex(256, 256, (g) => { const r = rng(8); g.fillStyle = '#5c6b36'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${70 + r() * 36},${22 + r() * 20}%,${20 + r() * 20}%,.5)`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 2 + r() * 4); } }); turf.wrapS = turf.wrapT = THREE.RepeatWrapping; strip(grass, new THREE.MeshLambertMaterial({ map: turf, side: THREE.DoubleSide }));
    // Dark red-green shrubs before the building, and tall pines on both sides of the road.
    const r = rng(19), shrub: [THREE.Vector3, number, number, string][] = []; for (let s = 10504; s < 10572; s += 2.1) for (const l of [-9.2, -12.4]) { const p = this.at(s + r() * 1.5, l - r() * 2); p.y = this.ground.at(p.x, p.z).y - 0.6; shrub.push([p, 3.6 + r() * 2.2, 0.85, r() < 0.45 ? '#6b4a35' : r() < 0.5 ? '#55642e' : '#476b2c']); } this.plant(shrub, this.trees[1]); for (let s = 10500; s < 10580; s += 8) this.keep(this.at(s, -11), 7);
    const pines: [THREE.Vector3, number, number, string][] = []; for (let s = 10500; s < 10712; s += 7.5) { const l = 21 + r() * 7, p = this.at(s, l); if (this.ground.at(p.x, p.z).d < 8.5) continue; p.y = this.ground.at(p.x, p.z).y - 0.3; pines.push([p, 14 + r() * 7, 1.05, '#7f9a63']); this.keep(p, 6); } for (const [s, l] of [[10576, -11], [10584, -14], [10580, -17], [10716, -10.5]]) { const p = this.at(s, l); p.y = this.ground.at(p.x, p.z).y - 0.3; pines.push([p, 17 + r() * 4, 1, '#7a9560']); } this.plant(pines, conifer(21));
  }

  /** Concrete flyover across both roads, just past the building. */
  private bridge() {
    const s = 10738, a = this.at(s, -34), b = this.at(s, 58), L = Math.hypot(b.x - a.x, b.z - a.z), y = this.up.at(s).y + 6.1, g = this.stand(a, b, y), conc = '#b5b1a6', worn = '#9b978c';
    this.box(g, 0, 0.55, L / 2, 8.6, 0.5, L, conc); for (const x of [-3, -1, 1, 3]) this.box(g, x, -0.2, L / 2, 0.55, 1.1, L, worn); for (const x of [-4.2, 4.2]) { this.box(g, x, 1.2, L / 2, 0.28, 1, L, conc); this.box(g, x, 1.95, L / 2, 0.08, 0.08, L, '#8d9396'); for (let z = 1; z < L; z += 3) this.box(g, x, 1.8, z, 0.06, 0.35, 0.06, '#8d9396'); }
    for (const l of [-11.5, 5.6, 21, 38]) { const p = this.at(s, l), low = this.ground.at(p.x, p.z).y - 1, z = l + 34, h = y - 0.7 - low; this.box(g, 0, -0.95, z, 8, 0.7, 1.3, worn); this.box(g, 0, low - y + h / 2, z, l === 5.6 ? 2.6 : 3, h, 0.9, conc); this.keep(p, 5); } this.box(g, 0, -4.5, L - 0.5, 9, 10, 3, worn); this.box(g, 0, -3, 0.5, 9, 7, 3, worn);
    const ad = board(1024, 80, '#8d3f1f', '#ffe9b0', [['MAKAN FEST   ·   LEVEL 2   ·   ALL WEEKEND', 58]]); const k = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.5), this.lit(ad)); k.position.set(4.36 * -1, 1.15, 22); k.rotation.y = -Math.PI / 2; g.add(k); // on the face approaching drivers see
    for (let z = 12; z < 60; z += 9) this.keep(this.at(s, z - 34), 6);
  }

  /** The tight right-hander beyond: yellow chevron walls, U-turn signs, lane arrows and a tall blue hoarding. */
  private bend() {
    const chev = new THREE.MeshLambertMaterial({ map: chevrons(), side: THREE.DoubleSide }), run = (path: Path, s0: number, s1: number, l: number, flip: number) => { const p: number[] = [], u: number[] = [], ix: number[] = []; let n = 0; for (let s = s0; s <= s1; s += 2, n++) { for (const [y, v, d] of [[0.02, 0, 0], [0.95, 1, 0], [0.95, 1, 0.3], [-0.1, 0.2, 0.32]]) { const q = this.at(s, l + d * Math.sign(l), y, path); p.push(q.x, q.y, q.z); u.push((flip * s) / 1.9, v); } if (n) for (let k = 0; k < 3; k++) { const o = n * 4 + k; ix.push(o - 4, o - 3, o, o - 3, o + 1, o); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, chev); m.receiveShadow = m.castShadow = true; this.root.add(m); };
    run(this.up, 10862, 10934, -5.6, 1); run(this.up, 10834, 10900, 5.6, 1); run(this.down, 12900, 12950, -5.6, -1);
    const bush: [THREE.Vector3, number, number, string][] = [], r = rng(44); for (let s = 10768; s < 10832; s += 5 + r() * 4) { const p = this.at(s, 7 + r()); if (this.ground.at(p.x, p.z).d < 6.4) continue; p.y = this.ground.at(p.x, p.z).y - 0.6; bush.push([p, 2.1 + r() * 0.8, 1, '#8fb560']); } if (bush.length) this.plant(bush, this.trees[1]);
    { const p = this.at(10886, -17), g = this.stand(p, this.at(10822, 0)), W = 15, H = 7, low = 3.2; for (let i = 0; i < 5; i++) this.box(g, -W * 0.44 + i * W * 0.22, low / 2 + 1, -0.35, 0.24, low + H, 0.24, '#5b6064'); this.box(g, 0, low + H / 2, -0.12, W + 0.2, H + 0.2, 0.2, '#d9dcdc'); this.face(g, 0, low + H / 2, 0, W, H, resort()); this.keep(p, 10); for (let s = 10836; s < 10892; s += 6) { this.keep(this.at(s, -10), 6); this.keep(this.at(s, -16), 5); } for (let s = 10800; s < 10880; s += 8) this.keep(this.at(s, 9), 5); }
    // Straight on, or right for the U-turn: painted arrows in the right-hand lane.
    const m = new THREE.MeshLambertMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: -3, map: tex(128, 256, (g) => { g.fillStyle = 'rgba(236,236,228,.92)'; g.fillRect(50, 90, 16, 160); g.beginPath(); g.moveTo(58, 10); g.lineTo(84, 96); g.lineTo(32, 96); g.fill(); g.lineWidth = 15; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(58, 210); g.quadraticCurveTo(62, 150, 92, 146); g.stroke(); g.beginPath(); g.moveTo(126, 142); g.lineTo(88, 108); g.lineTo(90, 184); g.fill(); }) }); for (const s of [10800, 10838]) { const q = this.up.at(s), k = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 5.2), m), p = this.at(s, 2, 0.05); k.position.copy(p); const f = new V(Math.cos(q.psi), q.grade, Math.sin(q.psi)).normalize(), side = new V(-Math.sin(q.psi), 0, Math.cos(q.psi)); k.setRotationFromMatrix(new THREE.Matrix4().makeBasis(side, f, side.clone().cross(f))); k.receiveShadow = true; this.root.add(k); }
  }

  private signs() {
    const sign = (s: number, l: number, w: number, h: number, lift: number, t: THREE.Texture) => { const p = this.at(s, l), g = this.stand(p, this.at(s - 45, 0)); for (const x of [-w * 0.32, w * 0.32]) for (let k = 0; k * 0.5 < lift + 0.4; k++) this.box(g, x, k * 0.5 - 0.1, -0.08, 0.1, 0.5, 0.1, k % 2 ? '#1d1f21' : '#eceae4'); this.box(g, 0, lift + h / 2, -0.03, w + 0.06, h + 0.06, 0.05, '#8b9094'); this.face(g, 0, lift + h / 2, 0.01, w, h, t); this.keep(p, 3); for (let k = 8; k < 34; k += 8) this.keep(this.at(s - k, l * 0.95), 3.5); };
    const main = () => blue(420, 400, [{ text: ['Genting Highlands', 'Premium Outlets  P', 'Stesen Skyway Awana', 'Terminal Bas Awana'], turn: 'round', size: 34 }, { text: ['Genting Highlands'], turn: 'up', size: 38 }, { text: ['Awana', 'Kuala Lumpur'], turn: 'round', size: 36 }]);
    sign(10566, -8, 3.1, 2.95, 1.5, main()); sign(10716, -7.6, 3.1, 2.95, 1.5, main()); sign(10846, -7.7, 2.2, 2.2, 1.6, blue(300, 300, [{ text: ['Genting', 'Highlands'], turn: 'up', size: 58 }])); sign(10872, 7.4, 1.3, 1.45, 1.6, blue(230, 256, [{ text: ['Awana', 'K. Lumpur'], turn: 'round', size: 42 }])); sign(10902, 7.6, 3, 0.95, 1.2, blue(500, 160, [{ text: ['Awana', 'Kuala Lumpur'], turn: 'round', size: 52 }]));
  }
}

/** Original artwork for the hoarding on the bend: a resort scene either side of a sky-blue panel. */
function resort() {
  return tex(1536, 716, (g) => {
    const r = rng(3), W = 1536, H = 716; g.fillStyle = '#e9f2f3'; g.fillRect(0, 0, W, H); let s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#bfe3ee'); s.addColorStop(1, '#f4efe2'); g.fillStyle = s; g.fillRect(0, 0, 520, H); g.fillStyle = '#7ea7ad'; g.fillRect(40, 120, 440, 330); g.fillStyle = '#dff1f3'; for (let i = 0; i < 4; i++) g.fillRect(60 + i * 106, 140, 88, 220); g.fillStyle = '#c79a63'; g.fillRect(0, 470, 520, 246); g.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(100 + i * 160, 520, 64, 20, 0, 0, 7); g.fill(); g.fillRect(94 + i * 160, 520, 12, 110); }
    s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#2fb6d8'); s.addColorStop(1, '#1492bd'); g.fillStyle = s; g.fillRect(520, 0, 500, H); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#fff'; g.beginPath(); g.arc(770, 170, 74, 0, 7); g.stroke(); g.beginPath(); g.moveTo(712, 206); g.lineTo(752, 134); g.lineTo(776, 172); g.lineTo(794, 146); g.lineTo(828, 206); g.fill(); g.font = `600 104px ${F}`; g.fillText('HILL RETREAT', 770, 366, 440); g.font = `500 54px ${F}`; g.fillText('Rooms above the clouds', 770, 446, 430); g.fillText('Ten minutes further up', 770, 512, 430);
    s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#d9e6df'); s.addColorStop(1, '#3f5b45'); g.fillStyle = s; g.fillRect(1020, 0, 516, H); for (let i = 0; i < 30; i++) { const x = 1030 + r() * 490, h = 260 + r() * 330; g.fillStyle = `hsl(${120 + r() * 35} ${18 + r() * 15}% ${18 + r() * 20}%)`; g.beginPath(); g.moveTo(x, H - h); g.lineTo(x + 42, H); g.lineTo(x - 42, H); g.fill(); } g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(1060, 60, 250, 90); g.fillStyle = '#1b4a5c'; g.font = `600 52px ${F}`; g.fillText('NOW OPEN', 1185, 124, 220);
  });
}
