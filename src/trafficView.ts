import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CarModel } from './carModel';
import { CARS, CarSpec } from './cars';
import { Kind, KINDS, Traffic, Vehicle } from './traffic';

/** Everyday Malaysian car colours: mostly white, silver, grey and black. */
const PAINTS = ['#eceeed', '#e4e6e6', '#eceeed', '#b9bdc0', '#a9aeb2', '#6d7377', '#4b5054', '#17191b', '#1d1f22', '#8e1218', '#1f3a68', '#24508f', '#b8a98a', '#5e2327'];
const TINTS: Record<string, string[]> = { coach: ['#f1f1ee', '#b3202a', '#f1f1ee', '#274a86', '#e3b23c'], lorry: ['#f0f0ec', '#d7dadb', '#2f5a93', '#f0f0ec'], bike: ['#b3202a', '#17191b', '#1f3a68', '#d9dcdd'] };
type Part = 'paint' | 'trim' | 'head' | 'tail'; type Parts = Record<Part, THREE.BufferGeometry[]>;
const none = (): Parts => ({ paint: [], trim: [], head: [], tail: [] }), C = new THREE.Color();
const bare = (g: THREE.BufferGeometry, color: string | THREE.Color) => { const q = g.index ? g.toNonIndexed() : g.clone(); for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); C.set(color); const n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.morphAttributes = {}; return q; };

/** Reuses the player's car builder, so traffic shares its proportions. */
function fromCar(k: Kind): Parts {
  const body = k.id === 'sedan' ? 'sedan' : 'hatch', spec: CarSpec = { ...CARS[0], id: k.id, variant: '', l: k.l, w: k.w, h: k.h, wb: k.wb, body }, m = new CarModel(spec), out = none(), inv = new THREE.Matrix4(); m.root.updateMatrixWorld(true);
  m.root.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const t = o.material as THREE.MeshStandardMaterial, g = bare(o.geometry, t.color).applyMatrix4(inv.copy(o.matrixWorld)); if (!isWheel(o, m.root)) out[t instanceof THREE.MeshPhysicalMaterial ? 'paint' : t.emissive.r > 0.5 && t.emissive.g > 0.5 ? 'head' : t.emissive.r > 0.5 ? 'tail' : 'trim'].push(g); o.geometry.dispose(); t.dispose(); });
  return out;
}
/** Wheels are drawn separately so that they can turn. */
function isWheel(o: THREE.Object3D, root: THREE.Object3D) { let p: THREE.Object3D | null = o, d = 0; while (p && p !== root) { p = p.parent; d++; } return d > 2; }

function build(k: Kind): Parts {
  if (!/coach|lorry|bike/.test(k.id)) return fromCar(k);
  const o = none(), F = k.l / 2, W = k.w, box = (p: Part, x: number, y: number, z: number, a: number, h: number, c: number, color = '#fff', rz = 0) => o[p].push(bare(new THREE.BoxGeometry(a, h, c).rotateZ(rz).translate(x, y, z), color));
  const glass = '#0e151b', dark = '#17181a';
  const side = (pts: [number, number][], w: number, p: Part, color = '#fff', bevel = 0.09) => o[p].push(bare(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: w - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).translate(0, 0, bevel - w / 2), color));
  if (k.id === 'coach') {
    side([[-F + 0.1, 0.45], [F - 0.1, 0.45], [F - 0.1, 1.5], [F - 0.38, 3.2], [F - 0.7, 3.3], [-F + 0.25, 3.3], [-F + 0.1, 3.1]], W, 'paint'); side([[-F + 0.7, 1.75], [F - 0.55, 1.75], [F - 0.75, 2.85], [-F + 0.7, 2.85]], W + 0.03, 'trim', glass, 0.02);
    side([[F - 0.09, 1.3], [F + 0.005, 1.3], [F - 0.27, 3.02], [F - 0.36, 3.02]], W - 0.3, 'trim', glass, 0.02); box('trim', -F + 0.02, 2.35, 0, 0.06, 0.8, W - 0.5, glass); box('trim', 0, 0.42, 0, k.l - 0.4, 0.24, W - 0.06, dark); box('trim', -0.3, 1.12, 0, k.l - 1.2, 0.1, W + 0.03, '#c9a13b'); box('trim', -1.8, 3.42, 0, 2.3, 0.2, 1.6, '#d9dbdb');
    for (let i = 0; i < 6; i++) box('trim', -F + 1.6 + i * 1.45, 2.3, 0, 0.07, 1.1, W + 0.05, '#2a3036'); for (const z of [-1, 1]) { box('head', F, 0.86, z * (W / 2 - 0.34), 0.08, 0.2, 0.42); box('tail', -F, 1.1, z * (W / 2 - 0.16), 0.08, 0.6, 0.18); box('trim', F + 0.15, 2.5, z * (W / 2 + 0.12), 0.12, 0.5, 0.2, dark); }
  } else if (k.id === 'lorry') {
    side([[F - 1.62, 0.55], [F - 0.1, 0.55], [F - 0.1, 1.25], [F - 0.34, 2.12], [F - 1.62, 2.12]], W - 0.16, 'paint'); side([[F - 0.1, 1.3], [F + 0.0, 1.3], [F - 0.2, 2.0], [F - 0.31, 2.0]], W - 0.42, 'trim', glass, 0.02); box('trim', F - 0.85, 1.66, 0, 0.75, 0.55, W - 0.12, glass);
    box('trim', -0.85, 1.86, 0, k.l - 1.8, 2.05, W, '#e6e7e4'); box('trim', -0.85, 0.72, 0, k.l - 1.8, 0.2, W - 0.2, '#3a3e41'); box('trim', 0, 0.5, 0, k.l - 0.3, 0.16, 0.9, dark); box('trim', F - 0.03, 0.56, 0, 0.1, 0.26, W - 0.2, dark);
    for (const z of [-1, 1]) { box('head', F - 0.0, 0.92, z * (W / 2 - 0.36), 0.08, 0.18, 0.34); box('tail', -F + 0.03, 0.66, z * (W / 2 - 0.26), 0.08, 0.14, 0.36); }
  } else {
    side([[-0.6, 0.62], [0.1, 0.5], [0.5, 0.52], [0.42, 0.84], [0.1, 0.72], [-0.72, 0.82]], 0.3, 'paint', '#fff', 0.05); box('trim', -0.28, 0.83, 0, 0.75, 0.09, 0.26, dark); box('trim', 0.0, 0.4, 0, 0.5, 0.3, 0.24, '#4a4e52'); box('trim', 0.55, 0.66, 0, 0.07, 0.72, 0.16, '#6b7074', 0.4); box('trim', 0.4, 1.02, 0, 0.06, 0.05, 0.66, dark); box('head', 0.62, 0.86, 0, 0.1, 0.14, 0.18); box('tail', -0.84, 0.78, 0, 0.08, 0.09, 0.18);
    // Rider: jacket, arms, legs and helmet.
    box('trim', -0.16, 1.14, 0, 0.26, 0.56, 0.4, '#34506b', -0.2); for (const z of [-0.23, 0.23]) { box('trim', 0.14, 1.16, z, 0.5, 0.1, 0.1, '#34506b', -0.45); box('trim', 0.02, 0.82, z * 0.8, 0.46, 0.15, 0.14, '#22262b', -0.15); box('trim', 0.2, 0.55, z * 0.8, 0.13, 0.48, 0.12, '#22262b', 0.12); } o.trim.push(bare(new THREE.SphereGeometry(0.155, 14, 10).translate(-0.06, 1.56, 0), '#e9ebea')); box('trim', 0.06, 1.55, 0, 0.09, 0.1, 0.22, glass);
  }
  return o;
}

const MAX = 110;
/** Draws all traffic in a handful of instanced meshes, with lamps and glows after dark. */
export class TrafficView {
  readonly root = new THREE.Group(); private kinds: { paint: THREE.InstancedMesh; trim: THREE.InstancedMesh; head: THREE.InstancedMesh; tail: THREE.InstancedMesh }[] = []; private wheels: THREE.InstancedMesh; private glow: THREE.Points; private beam: THREE.InstancedMesh; private dark = 0; private roll = new WeakMap<Vehicle, number>();
  constructor(private traffic: Traffic) {
    const paint = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.15 }), trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.2 }), head = new THREE.MeshBasicMaterial({ toneMapped: false }), tail = head.clone();
    const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, shade: boolean) => { const k = new THREE.InstancedMesh(g, m, n); k.instanceMatrix.setUsage(THREE.DynamicDrawUsage); k.frustumCulled = false; k.castShadow = k.receiveShadow = shade; k.count = 0; this.root.add(k); return k; };
    for (const k of KINDS) { const p = build(k), mk = (q: Part, m: THREE.Material, s: boolean) => { const i = inst(mergeGeometries(p[q])!, m, MAX, s); if (q !== 'trim') { for (let j = 0; j < MAX; j++) i.setColorAt(j, C.set('#fff')); i.instanceColor!.setUsage(THREE.DynamicDrawUsage); } return i; }; this.kinds.push({ paint: mk('paint', paint, true), trim: mk('trim', trim, true), head: mk('head', head, false), tail: mk('tail', tail, false) }); }
    const w: THREE.BufferGeometry[] = [bare(new THREE.CylinderGeometry(1, 1, 0.66, 20).rotateX(Math.PI / 2), '#141516'), bare(new THREE.CylinderGeometry(0.66, 0.66, 0.69, 16).rotateX(Math.PI / 2), '#2b2e30')]; for (let i = 0; i < 5; i++) w.push(bare(new THREE.BoxGeometry(0.6, 0.15, 0.71).translate(0.32, 0, 0).rotateZ((i / 5) * Math.PI * 2), '#a4a9ad'));
    this.wheels = inst(mergeGeometries(w)!, trim, MAX * 4, true);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const pg = new THREE.BufferGeometry(); for (const n of ['position', 'color']) pg.setAttribute(n, new THREE.BufferAttribute(new Float32Array(MAX * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.glow = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1.5, map: new THREE.CanvasTexture(c), vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); this.glow.frustumCulled = false; this.root.add(this.glow);
    // Dipped beams: a soft patch painted on the road ahead of each vehicle.
    const b = document.createElement('canvas'); b.width = 128; b.height = 64; const q = b.getContext('2d')!, im = q.createImageData(128, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const u = x / 127, v = (y - 31.5) / 32, s = 0.28 + u * 0.6, e = Math.max(0, 1 - (v / s) ** 2), t = 255 * e * e * Math.min(1, u * 7) * (1 - u) ** 1.4; im.data.set([t, t, t, 255], (y * 128 + x) * 4); } q.putImageData(im, 0, 0);
    this.beam = inst(new THREE.PlaneGeometry(17, 7).rotateX(-Math.PI / 2).translate(8.5, 0.07, 0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(b), color: new THREE.Color('#fff0d0').multiplyScalar(0.16), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }), MAX, false);
  }
  setDark(power: number) { this.dark = power; this.glow.visible = this.beam.visible = power > 0; }
  private m = new THREE.Matrix4(); private w = new THREE.Matrix4(); private o = new THREE.Object3D();
  update(cam: THREE.Vector3, time: number, dt: number) {
    const n = KINDS.map(() => 0), pos = this.glow.geometry.attributes.position as THREE.BufferAttribute, col = this.glow.geometry.attributes.color as THREE.BufferAttribute; let wheels = 0, g = 0, beams = 0; this.o.rotation.order = 'YZX';
    const blink = Math.sin(time * 9) > 0;
    for (const st of [this.traffic.up, this.traffic.down]) for (const e of st.list) {
      const k = KINDS[e.kind], i = n[e.kind], q = this.kinds[e.kind]; if (i >= MAX || wheels + 4 > MAX * 4 || g + 4 > MAX * 4) continue; n[e.kind]++;
      const o = this.o; o.position.set(e.x, e.y + 0.01, e.z); o.rotation.set(k.id === 'bike' ? clampLean(e, st.path.curv, st.path.step, st.flip(e.s), st.dir) : 0, -e.psi, e.pitch); o.updateMatrix(); this.m.copy(o.matrix); q.paint.setMatrixAt(i, this.m); q.trim.setMatrixAt(i, this.m); q.head.setMatrixAt(i, this.m); q.tail.setMatrixAt(i, this.m);
      const tints = TINTS[k.id] ?? PAINTS; q.paint.setColorAt(i, C.set(tints[Math.floor(e.tint * tints.length)]));
      const stop = e.a < -0.7 || e.v < 0.3, warn = e.hold > 0 && blink; q.head.setColorAt(i, this.dark ? C.setRGB(3, 2.8, 2.3) : C.set('#c9cfd2')); q.tail.setColorAt(i, warn ? C.setRGB(2.4, 1, 0.05) : stop ? C.setRGB(2.6, 0.12, 0.08) : this.dark ? C.setRGB(0.9, 0.03, 0.02) : C.set('#7d1013'));
      // Wheels roll at road speed.
      const rad = k.id === 'coach' || k.id === 'lorry' ? 0.46 : k.id === 'bike' ? 0.29 : 0.32, spin = ((this.roll.get(e) ?? 0) - (e.v / rad) * dt) % 6.2832, bike = k.id === 'bike'; this.roll.set(e, spin);
      for (const x of [k.wb / 2, -k.wb / 2]) for (const z of bike ? [0] : [-1, 1]) { this.w.makeRotationZ(spin).scale(V.set(rad, rad, bike ? 0.16 : 0.33)); this.w.setPosition(x, rad, z * (k.w / 2 - 0.12)); this.w.premultiply(this.m); this.wheels.setMatrixAt(wheels++, this.w); }
      if (!this.dark) continue; this.beam.setMatrixAt(beams++, this.m.multiply(this.w.makeTranslation(k.l / 2, 0, 0))); const front = (cam.x - e.x) * Math.cos(e.psi) + (cam.z - e.z) * Math.sin(e.psi) > 0, cs = Math.cos(e.psi), sn = Math.sin(e.psi), x = (front ? 1 : -1) * (k.l / 2 + 0.12), h = k.id === 'coach' ? (front ? 0.86 : 1.1) : k.id === 'lorry' ? (front ? 0.92 : 0.66) : k.h * 0.5;
      const f = front ? 0.95 * this.dark : stop ? 0.55 : 0.2; for (const z of bike ? [0] : [-1, 1]) { const lz = z * (k.w / 2 - 0.28); pos.setXYZ(g, e.x + cs * x - sn * lz, e.y + h + Math.sin(e.pitch) * x, e.z + sn * x + cs * lz); if (front) col.setXYZ(g, f, f * 0.93, f * 0.78); else col.setXYZ(g, f, f * 0.06, f * 0.04); g++; }
    }
    this.kinds.forEach((q, i) => { for (const m of [q.paint, q.trim, q.head, q.tail]) { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } });
    this.wheels.count = wheels; this.wheels.instanceMatrix.needsUpdate = true; this.beam.count = beams; this.beam.instanceMatrix.needsUpdate = true; this.glow.geometry.setDrawRange(0, g); pos.needsUpdate = col.needsUpdate = true;
  }
}
const V = new THREE.Vector3();
/** Motorcycles lean into bends according to speed. */
function clampLean(e: Vehicle, curv: Float32Array, step: number, s: number, dir: number) { const c = curv[Math.min(curv.length - 1, Math.max(0, Math.round(s / step)))] * dir; return Math.max(-0.6, Math.min(0.6, Math.atan((e.v * e.v * c) / 9.81))); }
