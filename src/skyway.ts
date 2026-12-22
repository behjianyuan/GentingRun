import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Box } from './entrance';
import { Ground } from './ground';
import { clamp, Path } from './path';

const V = THREE.Vector3, SIDE = 3.4, SPEED = 5, GAP = 88;
/** Awana station, Chin Swee and the top station, joined by straight spans. It crosses the climb at 3.407965 N, 101.784484 E. */
const LINE: [number, number][] = [[285, -1512], [855, -2940], [1700, -3560]];
/** A tower stands just beyond that crossing in the photograph. */
const TOWER = 562, PITCH = 134;

/** The Awana SkyWay cable car: white tube towers, a loop of moving rope and red cabins going both ways. */
export class Skyway {
  readonly root = new THREE.Group(); readonly clear: Box[] = []; readonly towers: { x: number; z: number; y: number; foot: number }[] = [];
  /** Rope centre line, sampled every 2 m. */
  readonly pts: THREE.Vector3[] = []; private dirs: number[] = []; private cabins: THREE.InstancedMesh[] = []; private count: number; private o = new THREE.Object3D();
  constructor(up: Path, ground: Ground) {
    const legs = LINE.slice(1).map((b, i) => Math.hypot(b[0] - LINE[i][0], b[1] - LINE[i][1])), total = legs[0] + legs[1], at = (d: number) => { const i = d > legs[0] ? 1 : 0, t = (d - (i ? legs[0] : 0)) / legs[i], [a, b] = [LINE[i], LINE[i + 1]]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dir: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
    const stops = [0]; for (let d = TOWER - Math.floor((TOWER - 50) / PITCH) * PITCH; d < total - 50; d += PITCH) stops.push(d); stops.push(total);
    // Stand each tower clear of the road, then lift the line wherever hillside or trees would touch it.
    const place = stops.map((d) => { for (const k of [0, 8, -8, 16, -16, 24, -24, 32]) { const p = at(clamp(d + k, 0, total)); if (ground.at(p.x, p.z).d > 12.5) return clamp(d + k, 0, total); } return d; }), top = place.map((d) => { const p = at(d); return ground.at(p.x, p.z).y + 27; }), N = Math.floor(total / 2), need: number[] = [];
    for (let i = 0; i <= N; i++) { const p = at(i * 2), g = ground.at(p.x, p.z); need.push(g.y + (g.d < 26 ? 15 : 23)); }
    const span = (d: number) => { let k = 0; while (k < place.length - 2 && place[k + 1] <= d) k++; const t = (d - place[k]) / (place[k + 1] - place[k]); return { k, t, sag: 4 * t * (1 - t) * (place[k + 1] - place[k]) * 0.022 }; }, high = (d: number) => { const { k, t, sag } = span(d); return top[k] * (1 - t) + top[k + 1] * t - sag; };
    for (let pass = 0; pass < 30; pass++) for (let i = 0; i <= N; i++) { const lack = need[i] - high(i * 2); if (lack > 0) { const { k, t } = span(i * 2); top[k] += lack * (1 - t) * 1.05 + 0.02; top[k + 1] += lack * t * 1.05 + 0.02; } }
    for (let i = 0; i <= N; i++) { const p = at(i * 2), dir = p.dir; this.pts.push(new V(p.x, high(i * 2), p.z)); this.dirs.push(dir); }
    const white = new THREE.MeshStandardMaterial({ color: '#e3e6e5', roughness: 0.5 }), steel = new THREE.MeshLambertMaterial({ color: '#4d565b' }), tubes: THREE.BufferGeometry[] = [], frames: THREE.BufferGeometry[] = [];
    place.forEach((d, i) => {
      if (!i || i === place.length - 1) return; const p = at(d), foot = ground.at(p.x, p.z).y, y = top[i], h = y - foot + 1.2; this.towers.push({ x: p.x, z: p.z, y, foot }); this.clear.push({ x0: p.x - 5, x1: p.x + 5, z0: p.z - 5, z1: p.z + 5 });
      const m = new THREE.Matrix4().makeRotationY(-p.dir).setPosition(p.x, foot - 1, p.z), add = (list: THREE.BufferGeometry[], g: THREE.BufferGeometry) => list.push(g.applyMatrix4(m)), H = h + 0.2;
      add(tubes, new THREE.CylinderGeometry(0.62, 0.72, H * 0.5, 16).translate(0, H * 0.25, 0)); add(tubes, new THREE.CylinderGeometry(0.5, 0.6, H * 0.5, 16).translate(0, H * 0.75, 0)); add(tubes, new THREE.CylinderGeometry(0.8, 0.8, 0.16, 16).translate(0, H * 0.5, 0));
      add(frames, new THREE.BoxGeometry(0.6, 0.55, SIDE * 2 + 0.6).translate(0, H + 0.2, 0)); add(frames, new THREE.BoxGeometry(0.22, 2.4, 0.22).translate(0, H + 1.5, 0)); add(frames, new THREE.BoxGeometry(0.22, 0.22, SIDE * 2).translate(0, H + 2.6, 0));
      for (const s of [-1, 1]) { add(frames, new THREE.BoxGeometry(6.4, 0.28, 0.12).translate(0, H + 0.02, s * SIDE + 0.18)); add(frames, new THREE.BoxGeometry(6.4, 0.06, 0.8).translate(0, H + 0.1, s * (SIDE - 0.75))); for (let k = 0; k < 10; k++) add(frames, new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12).rotateX(Math.PI / 2).translate(-2.9 + k * 0.645, H - 0.12, s * SIDE)); for (let k = -3; k <= 3; k += 1.5) add(frames, new THREE.BoxGeometry(0.05, 1, 0.05).translate(k, H + 0.6, s * (SIDE - 1.1))); add(frames, new THREE.BoxGeometry(6.2, 0.05, 0.05).translate(0, H + 1.1, s * (SIDE - 1.1))); }
      for (let k = 1; k < H - 1; k += 0.6) add(frames, new THREE.BoxGeometry(0.05, 0.04, 0.5).translate(-0.86, k, 0)); // ladder
    });
    for (const [g, m] of [[tubes, white], [frames, steel]] as const) { const k = new THREE.Mesh(mergeGeometries(g)!, m); k.castShadow = true; k.frustumCulled = false; this.root.add(k); }
    const rope: number[] = []; for (const [side, lift] of [[-SIDE, 0], [SIDE, 0], [0, 2.7]]) for (let i = 1; i < this.pts.length; i++) for (const j of [i - 1, i]) { const p = this.pts[j], a = this.dirs[j]; rope.push(p.x - Math.sin(a) * side, p.y + lift, p.z + Math.cos(a) * side); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rope, 3)); const lines = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#3b4246' })); lines.frustumCulled = false; this.root.add(lines);

    // One cabin: a faceted red shell with a dark window band, hung from a single arm.
    const ring = (y0: number, y1: number, a0: number, a1: number) => { const g = new THREE.CylinderGeometry(a1, a0, y1 - y0, 8, 1).rotateY(Math.PI / 8).scale(1.16, 1, 0.98).translate(0, (y0 + y1) / 2, 0); return g.toNonIndexed(); }, flat = (l: THREE.BufferGeometry[]) => { const g = mergeGeometries(l)!; g.computeVertexNormals(); return g; };
    const shell = flat([ring(-4.95, -4.05, 0.92, 1.12), ring(-3.05, -2.82, 1.02, 0.82)]), glass = flat([ring(-4.05, -3.05, 1.12, 1.02)]), arm = flat([new THREE.BoxGeometry(0.1, 2.7, 0.1).translate(0, -1.4, 0.2).toNonIndexed(), new THREE.BoxGeometry(0.9, 0.16, 0.2).translate(0, -0.04, 0.05).toNonIndexed(), new THREE.BoxGeometry(1.7, 0.07, 0.07).translate(0, -2.75, 0.1).toNonIndexed(), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => new THREE.BoxGeometry(0.07, 1.06, 0.07).translate(x * 0.98, -3.55, z * 0.42).toNonIndexed()))]);
    this.count = Math.floor(total / GAP) * 2; for (const [g, m] of [[shell, new THREE.MeshStandardMaterial({ color: '#7c1d24', roughness: 0.4, metalness: 0.2 })], [glass, new THREE.MeshStandardMaterial({ color: '#2a2024', roughness: 0.12, metalness: 0.5 })], [arm, new THREE.MeshLambertMaterial({ color: '#3a4044' })]] as const) { const k = new THREE.InstancedMesh(g, m, this.count); k.instanceMatrix.setUsage(THREE.DynamicDrawUsage); k.frustumCulled = false; k.castShadow = true; this.cabins.push(k); this.root.add(k); }
    this.update(0);
    // Chain-link fence beside the road under the line.
    const mesh = document.createElement('canvas'); mesh.width = mesh.height = 64; const c = mesh.getContext('2d')!; c.strokeStyle = '#a7adaf'; c.lineWidth = 3; for (let k = -64; k <= 64; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 64, 64); c.moveTo(k + 64, 0); c.lineTo(k, 64); c.stroke(); } const t = new THREE.CanvasTexture(mesh); t.wrapS = t.wrapT = THREE.RepeatWrapping; const p: number[] = [], u: number[] = [], ix: number[] = [], posts: THREE.BufferGeometry[] = [];
    for (let s = 12316, n = 0; s <= 12352; s += 3, n++) { const q = up.at(s), x = q.x + Math.sin(q.psi) * 8.4, z = q.z - Math.cos(q.psi) * 8.4, y = ground.at(x, z).y; p.push(x, y, z, x, y + 2, z); u.push(n * 5, 0, n * 5, 3.4); posts.push(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6).translate(x, y + 1, z)); this.clear.push({ x0: x - 3, x1: x + 3, z0: z - 3, z1: z + 3 }); if (n) ix.push(n * 2 - 2, n * 2, n * 2 - 1, n * 2 - 1, n * 2, n * 2 + 1); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); fg.setIndex(ix); fg.computeVertexNormals(); this.root.add(new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false })), new THREE.Mesh(mergeGeometries(posts)!, new THREE.MeshLambertMaterial({ color: '#9aa1a4' })));
  }
  /** Moves the cabins: up the hill on one rope, down on the other. */
  update(time: number) {
    const half = this.count / 2, len = (this.pts.length - 1) * 2, o = this.o; for (let i = 0; i < this.count; i++) {
      const back = i >= half, d = ((i % half) * (len / half) + time * SPEED) % len, f = (back ? len - d : d) / 2, k = Math.min(this.pts.length - 2, Math.floor(f)), t = f - k, a = this.pts[k], b = this.pts[k + 1], dir = this.dirs[k], side = back ? SIDE : -SIDE;
      o.position.set(a.x + (b.x - a.x) * t - Math.sin(dir) * side, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t + Math.cos(dir) * side); o.rotation.set(Math.sin(time * 0.7 + i * 1.7) * 0.025, -dir, 0); o.updateMatrix(); for (const m of this.cabins) m.setMatrixAt(i, o.matrix);
    }
    for (const m of this.cabins) m.instanceMatrix.needsUpdate = true;
  }
}
