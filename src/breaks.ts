import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { stone } from './divider';
import { Network } from './network';
import { clamp, ROAD_HALF } from './path';
import { rng } from './textures';

const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, rng(w * 7 + h)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const tar = (g: CanvasRenderingContext2D, r: () => number, w: number, h: number) => { g.fillStyle = '#5a5c5e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 62 + r() * 62; g.fillStyle = `rgba(${v},${v},${v + 2},.5)`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
/** Tarmac between the roads. `hatched` adds the double white lines and slanting bars of a painted median. */
const paving = (hatched: boolean) => canvas(256, 256, (g, r) => {
  tar(g, r, 256, 256); if (hatched) { g.strokeStyle = 'rgba(232,232,224,.88)'; g.lineWidth = 17; g.save(); g.beginPath(); g.rect(34, 0, 188, 256); g.clip(); for (const o of [-256, 0, 256]) { g.beginPath(); g.moveTo(24, 250 + o); g.lineTo(232, 110 + o); g.stroke(); } g.restore(); g.fillStyle = 'rgba(232,232,224,.9)'; for (const x of [8, 26, 222, 240]) g.fillRect(x, 0, 8, 256); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(85,86,88,.5)'; g.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 3); }
});
const disc = () => canvas(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.fillStyle = '#0d4da8'; g.beginPath(); g.arc(64, 64, 57, 0, 7); g.fill(); g.translate(64, 64); g.rotate(-Math.PI * 0.75); g.fillStyle = '#fff'; g.fillRect(-9, -14, 18, 54); g.beginPath(); g.moveTo(0, -46); g.lineTo(31, -8); g.lineTo(-31, -8); g.fill(); });
const diamond = () => canvas(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.translate(64, 64); g.rotate(Math.PI / 4); g.fillStyle = '#17181a'; g.fillRect(-44, -44, 88, 88); g.fillStyle = '#f58a1a'; g.fillRect(-40, -40, 80, 80); g.rotate(-Math.PI / 4); g.fillStyle = '#17181a'; g.fillRect(-5, -28, 10, 36); g.fillRect(-5, 16, 10, 10); });

/** The breaks in the divider: paved crossings, hatched medians with flexible red posts, and the tapered noses at each end. */
export class Breaks {
  readonly root = new THREE.Group(); private posts: THREE.InstancedMesh; private spots: { x: number; y: number; z: number; lean: number; dir: number }[] = [];
  constructor(net: Network, signMat: (t: THREE.Texture) => THREE.Material) {
    const { up, down } = net, slabs = [false, true].map((h) => ({ p: [] as number[], u: [] as number[], i: [] as number[], m: new THREE.MeshStandardMaterial({ map: paving(h), roughness: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }) }));
    const wall = { p: [] as number[], u: [] as number[], i: [] as number[] }, cap = { p: [] as number[], u: [] as number[], i: [] as number[] }, nose = { p: [] as number[], u: [] as number[], i: [] as number[] }; type Buf = typeof wall;
    const quad = (b: Buf, q: number[][]) => { const o = b.p.length / 3; for (const [x, y, z, u, v] of q) { b.p.push(x, y, z); b.u.push(u, v); } b.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const signs: { x: number; y: number; z: number; psi: number }[] = [];
    for (const o of net.openings) {
      const [a, b] = o.up, slab = slabs[o.painted ? 1 : 0]; let near = o.down[0];
      /** Across the median at one distance: centre lines of both roads and the direction from one to the other. */
      const cross = (s: number) => { const q = up.at(s), t = down.track(q.x, q.z, near); near = t.s; const e = down.at(t.s), L = Math.hypot(e.x - q.x, e.z - q.z), nx = (e.x - q.x) / L, nz = (e.z - q.z) / L; return { L, psi: q.psi, at: (l: number, h: number) => { const k = clamp((l - ROAD_HALF) / (L - 2 * ROAD_HALF), 0, 1); return [q.x + nx * l, q.y + (e.y - q.y) * k + h, q.z + nz * l]; } }; };
      let first = true; for (let s = a - 1; s <= b + 1; s += 2) {
        const c = cross(s), n = slab.p.length / 3; for (const k of [0, 0.5, 1]) { slab.p.push(...c.at(ROAD_HALF - 0.12 + (c.L - 2 * ROAD_HALF + 0.24) * k, 0.024)); slab.u.push(k, s / (o.painted ? 3.6 : 4)); }
        if (!first) for (const k of [0, 1]) slab.i.push(n - 3 + k, n - 2 + k, n + k, n - 2 + k, n + 1 + k, n + k); first = false;
      }
      for (const end of [0, 1]) { // a wedge of wall at each end, closing to a painted nose
        near = o.down[end]; const row = (d: number) => { const f = clamp(d / o.taper, 0, 0.965), s = end ? b - d : a + d, c = cross(s), M = c.L / 2, E = ROAD_HALF + 0.85, h = 0.6 - 0.24 * f; return { l: E + (M - E) * f, r: c.L - E + (M - c.L + E) * f, h, c }; };
        for (let d = 0; d < o.taper - 0.01; d += o.taper / 12) {
          const p = row(d), q = row(d + o.taper / 12), B = d >= o.taper * 0.66 ? nose : wall, T = B === nose ? nose : cap, v = (x: number) => (B === nose ? x * 0.8 : x / 3.6);
          quad(B, [[...p.c.at(p.l, -0.2), v(d), 0], [...q.c.at(q.l, -0.2), v(d + o.taper / 12), 0], [...q.c.at(q.l, q.h), v(d + o.taper / 12), 0.9], [...p.c.at(p.l, p.h), v(d), 0.9]]);
          quad(B, [[...p.c.at(p.r, -0.2), v(d), 0], [...q.c.at(q.r, -0.2), v(d + o.taper / 12), 0], [...q.c.at(q.r, q.h), v(d + o.taper / 12), 0.9], [...p.c.at(p.r, p.h), v(d), 0.9]]);
          quad(T, [[...p.c.at(p.l, p.h), v(d), 0], [...q.c.at(q.l, q.h), v(d + o.taper / 12), 0], [...q.c.at(q.r, q.h), v(d + o.taper / 12), 1], [...p.c.at(p.r, p.h), v(d), 1]]);
          if (d === 0) quad(wall, [[...p.c.at(p.l, -0.3), 0, 0], [...p.c.at(p.r, -0.3), 0.8, 0], [...p.c.at(p.r, p.h), 0.8, 0.9], [...p.c.at(p.l, p.h), 0, 0.9]]);
        }
        const t = row(o.taper), z = t.c; quad(nose, [[...z.at(t.l, -0.2), 0, 0], [...z.at(t.r, -0.2), 0.4, 0], [...z.at(t.r, t.h), 0.4, 0.9], [...z.at(t.l, t.h), 0, 0.9]]);
        const g = row(o.taper * 0.86), [x, y, w] = g.c.at(g.c.L / 2, g.h); signs.push({ x, y, z: w, psi: g.c.psi + (end ? Math.PI : 0) });
        if (o.painted) for (let d = o.taper + 3, k = 0; d < o.taper + 44; d += 3.4, k++) { const c = cross(end ? b - d : a + d), inset = Math.min(0.55, (c.L - 2 * ROAD_HALF) * 0.2); for (const l of [ROAD_HALF + inset, c.L - ROAD_HALF - inset]) { const [px, py, pz] = c.at(l, 0.02); this.spots.push({ x: px, y: py, z: pz, lean: 0, dir: 0 }); } }
      }
    }
    const mesh = (b: Buf, m: THREE.Material, cast: boolean) => { if (!b.i.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setIndex(b.i); g.computeVertexNormals(); const k = new THREE.Mesh(g, m); k.receiveShadow = true; k.castShadow = cast; k.frustumCulled = false; this.root.add(k); };
    for (const s of slabs) { const n = new Float32Array(s.p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; mesh(s, s.m, false); (this.root.children[this.root.children.length - 1] as THREE.Mesh).geometry.setAttribute('normal', new THREE.BufferAttribute(n, 3)); }
    const lam = (map: THREE.Texture) => new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
    mesh(wall, lam(stone()), true); mesh(cap, lam(canvas(128, 64, (g, r) => { g.fillStyle = '#8d8a7e'; g.fillRect(0, 0, 128, 64); for (let i = 0; i < 700; i++) { const v = 90 + r() * 80; g.fillStyle = `rgba(${v},${v},${v - 14},.35)`; g.fillRect(r() * 128, r() * 64, 2 + r() * 6, 2 + r() * 5); } })), false);
    mesh(nose, lam(canvas(128, 64, (g, r) => { g.fillStyle = '#efb41c'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#26241f'; g.fillRect(0, 0, 44, 64); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(110,95,60,${r() * 0.2})`; g.fillRect(r() * 128, r() * 64, 2 + r() * 10, 1 + r() * 4); } })), true);

    // A blue keep-left disc and an orange warning diamond face the traffic at every nose.
    const o3 = new THREE.Object3D(), pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 2, 8).translate(0, 1, 0), new THREE.MeshLambertMaterial({ color: '#9aa0a3' }), signs.length), plate = (t: THREE.Texture, r: number, y: number) => { const m = signMat(t) as THREE.MeshLambertMaterial; m.alphaTest = 0.5; m.side = THREE.FrontSide; const k = new THREE.InstancedMesh(new THREE.PlaneGeometry(r * 2, r * 2).translate(0, y, 0.05), m, signs.length); return k; }, blue = plate(disc(), 0.38, 1.1), warn = plate(diamond(), 0.4, 1.86);
    signs.forEach((s, i) => { o3.position.set(s.x, s.y, s.z); o3.rotation.set(0, -s.psi + Math.PI / 2, 0); o3.updateMatrix(); for (const m of [pole, blue, warn]) m.setMatrixAt(i, o3.matrix); }); pole.castShadow = true; for (const m of [pole, blue, warn]) { m.frustumCulled = false; this.root.add(m); }

    const tint = (g: THREE.BufferGeometry, c: string) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, cyl = (r: number, h: number, y: number, c: string) => tint(new THREE.CylinderGeometry(r, r, h, 10).translate(0, y, 0), c);
    this.posts = new THREE.InstancedMesh(mergeGeometries([cyl(0.13, 0.05, 0.025, '#222222'), cyl(0.045, 0.78, 0.42, '#ffffff'), cyl(0.049, 0.1, 0.5, '#c4c9cc'), cyl(0.049, 0.1, 0.68, '#c4c9cc')])!, new THREE.MeshLambertMaterial({ vertexColors: true }), this.spots.length);
    this.spots.forEach((_, i) => { this.posts.setColorAt(i, new THREE.Color(i % 14 > 11 ? '#2a2b2d' : '#e0281c')); this.pose(i); }); this.posts.castShadow = true; this.posts.frustumCulled = false; this.root.add(this.posts);
  }
  private o = new THREE.Object3D();
  private pose(i: number) { const p = this.spots[i], o = this.o; o.position.set(p.x, p.y, p.z); o.rotation.order = 'YXZ'; o.rotation.set(0, -p.dir, -p.lean); o.updateMatrix(); this.posts.setMatrixAt(i, o.matrix); }
  /** Posts are knocked flat by the car and spring back up. */
  update(car: { x: number; z: number; psi: number; vx: number; spec: { l: number; w: number } }, dt: number) {
    let moved = false, hits = 0; const c = Math.cos(car.psi), s = Math.sin(car.psi);
    this.spots.forEach((p, i) => {
      const dx = p.x - car.x, dz = p.z - car.z; if (Math.abs(dx) > 60 || Math.abs(dz) > 60) return;
      const under = Math.abs(dx * c + dz * s) < car.spec.l / 2 + 0.1 && Math.abs(dz * c - dx * s) < car.spec.w / 2;
      if (under && p.lean < 0.5) { hits++; p.dir = car.psi + (car.vx < 0 ? Math.PI : 0); }
      const to = under ? 1.5 : 0; if (Math.abs(to - p.lean) < 0.004) return; p.lean += (to - p.lean) * Math.min(1, dt * (under ? 30 : 7)); moved = true; this.pose(i);
    });
    if (moved) this.posts.instanceMatrix.needsUpdate = true; return hits;
  }
}
