import * as THREE from 'three';
import { leaves } from './divider';
import { conifer } from './flora';
import { Ground } from './ground';
import { Path, ROAD_HALF } from './path';
import { rng } from './textures';

const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const HUT = 82, GAP: [number, number] = [66, 92];
export interface Box { x0: number; x1: number; z0: number; z1: number }

/** The Genting Sempah entrance and the first corner, modelled on photographs. */
export class Entrance {
  readonly root = new THREE.Group(); readonly clear: Box[] = [];
  constructor(up: Path, ground: Ground, treeMat: THREE.Material, lit: (t: THREE.Texture) => THREE.Material) {
    const root = this.root, mat = (c: string) => new THREE.MeshLambertMaterial({ color: c }), V = THREE.Vector3;
    const at = (s: number, l: number, h = 0) => { const q = up.at(s); return new V(q.x - Math.sin(q.psi) * l, q.y + h, q.z + Math.cos(q.psi) * l); };
    const frame = (s: number, l: number, h = 0) => { const f = new THREE.Group(); f.position.copy(at(s, l, h)); f.rotation.y = -up.at(s).psi; root.add(f); return f; };
    const box = (to: THREE.Object3D, x: number, y: number, z: number, a: number, b: number, c: number, m: THREE.Material | THREE.Material[]) => { const k = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; to.add(k); return k; };
    const keepClear = (pts: THREE.Vector3[], m: number) => { const x = pts.map((p) => p.x), z = pts.map((p) => p.z); this.clear.push({ x0: Math.min(...x) - m, x1: Math.max(...x) + m, z0: Math.min(...z) - m, z1: Math.max(...z) + m }); };

    // GENTING HIGHLANDS: a concave wall of black granite in a pale stone frame, taller at its near end.
    const A = at(62, -17.5), B = at(74, -8.3), along = B.clone().sub(A).setY(0), L = along.length(); along.normalize(); const back = new V(along.z, 0, -along.x), N = 24; if (back.dot(at(40, 0).sub(A)) > 0) back.negate();
    const base = Math.min(ground.at(A.x, A.z).y, ground.at(B.x, B.z).y) - 0.1, foot = (t: number) => Math.max(base, A.y + (B.y - A.y) * t - 0.1), top = (t: number) => foot(t) + 3.35 - 1.15 * Math.sin((t * Math.PI) / 2);
    const spot = (t: number, off: number, y: number) => { const p = A.clone().addScaledVector(along, t * L).addScaledVector(back, Math.sin(t * Math.PI) * 0.9 + off); p.y = y; return p; };
    const strip = (cols: (t: number) => THREE.Vector3[], uv: ((t: number, k: number) => [number, number]) | null, m: THREE.Material, t0 = 0, t1 = 1) => { const p: number[] = [], u: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) { const t = t0 + ((t1 - t0) * i) / N, c = cols(t), b = p.length / 3, w = c.length; c.forEach((v, k) => { p.push(v.x, v.y, v.z); u.push(...(uv ? uv(t, k) : ([0, 0] as [number, number]))); }); if (i) for (let k = 0; k < w - 1; k++) ix.push(b - w + k, b + k, b - w + k + 1, b + k, b + k + 1, b - w + k + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; root.add(k); };
    const pale = new THREE.MeshLambertMaterial({ color: '#b5a68c', side: THREE.DoubleSide }), t0 = -0.022, t1 = 1.022;
    strip((t) => [spot(t, 0, foot(t) - 0.8), spot(t, 0, top(t) + 0.26), spot(t, 0.55, top(t) + 0.26), spot(t, 0.55, foot(t) - 0.8)], null, pale, t0, t1); for (const t of [t0, t1]) { const o = spot(t, 0.275, (foot(t) + top(t)) / 2 - 0.27), e = box(root, o.x, o.y, o.z, 0.06, top(t) + 0.26 - foot(t) + 0.8, 0.55, pale); e.rotation.y = -Math.atan2(along.z, along.x); }
    const face = tex(2048, 512, (g) => {
      g.fillStyle = '#17191b'; g.fillRect(0, 0, 2048, 512); const r = rng(5); for (let i = 0; i < 9000; i++) { const v = 26 + r() * 40; g.fillStyle = `rgba(${v},${v},${v + 3},.6)`; g.fillRect(r() * 2048, r() * 512, 2, 2); }
      g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3; for (let x = 146; x < 2048; x += 146) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } g.beginPath(); g.moveTo(0, 256); g.lineTo(2048, 256); g.stroke();
      const gold = '#ecd38e'; g.strokeStyle = gold; g.lineWidth = 9; g.beginPath(); g.arc(320, 330, 66, 0, 7); g.stroke(); g.beginPath(); for (const k of [-1, 1]) { g.moveTo(320 + k * 40, 276); g.lineTo(320 + k * 12, 384); g.moveTo(320 + k * 10, 270); g.lineTo(320 + k * 46, 378); } g.moveTo(276, 330); g.lineTo(364, 330); g.stroke();
      g.font = '700 172px "Arial Narrow", Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#6d5b30'; g.fillText('GENTING HIGHLANDS', 445, 342, 1450); g.fillStyle = gold; g.fillText('GENTING HIGHLANDS', 440, 336, 1450);
    });
    strip((t) => [spot(t, -0.04, foot(t) + 0.28), spot(t, -0.04, top(t))], (t, k) => [t, (k ? top(t) - foot(t) : 0.28) / 3.35], lit(face)); keepClear([A, B, at(44, -7), at(44, -13)], 2.5);

    // Clipped golden hedge on a low kerbed bank, and black and white kerb stones.
    const shrub = [mat('#8faa2c'), mat('#7d9a28'), mat('#a2b935')], ball = new THREE.IcosahedronGeometry(1, 2), r = rng(21), bushes = 330, hedge = new THREE.InstancedMesh(ball, new THREE.MeshLambertMaterial({ map: leaves(), color: '#ffffff' }), bushes), o = new THREE.Object3D(), tone = new THREE.Color(); { const p = ball.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.28 * Math.abs(Math.sin(p.getX(i) * 9.1 + p.getY(i) * 7.3 + p.getZ(i) * 11.7)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } ball.computeVertexNormals(); }
    for (let i = 0; i < bushes; i++) { const row = i < 240, s = row ? 34 + (i / 240) * 40 : 64 + ((i - 240) / 90) * 10, l = row ? -6.35 - r() * 0.7 : -15.5 + ((i - 240) / 90) * 8.4, p = at(s, l), y = Math.max(ground.at(p.x, p.z).y, p.y - 0.2); o.position.set(p.x, y + 0.24, p.z); o.scale.set(0.34 + r() * 0.2, 0.32 + r() * 0.2, 0.34 + r() * 0.2); o.rotation.y = r() * 6; o.updateMatrix(); hedge.setMatrixAt(i, o.matrix); hedge.setColorAt(i, tone.setRGB(3.4 + r() * 0.9, 3.5 + r() * 0.7, 1.1)); } hedge.castShadow = hedge.receiveShadow = true; hedge.frustumCulled = false; root.add(hedge);
    const stones = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.3, 0.24), new THREE.MeshLambertMaterial({ color: '#fff' }), 60), cw = new THREE.Color('#dcdad0'), ck = new THREE.Color('#25272a'); for (let i = 0; i < 60; i++) { const s = 32 + i, p = at(s, -ROAD_HALF - 0.45); o.position.set(p.x, p.y + 0.08, p.z); o.scale.setScalar(1); o.rotation.set(0, -up.at(s).psi, 0); o.updateMatrix(); stones.setMatrixAt(i, o.matrix); stones.setColorAt(i, i % 2 ? cw : ck); } stones.receiveShadow = true; stones.frustumCulled = false; root.add(stones);

    // Tall pines behind the sign.
    const pines = 64, pine = new THREE.InstancedMesh(conifer(9), treeMat, pines), col = new THREE.Color(); for (let i = 0; i < pines; i++) { const s = 60 + (i / pines) * 84 + r() * 3, l = -(s < 78 ? 21 : 12.5) - (i % 3) * 3.2 - r() * 2, p = at(s, l), h = 17 + r() * 8; o.position.set(p.x, ground.at(p.x, p.z).y - 0.3, p.z); o.scale.set(h, h, h); o.rotation.set(0, r() * 6.28, 0); o.updateMatrix(); pine.setMatrixAt(i, o.matrix); pine.setColorAt(i, col.setHSL(0.27 + r() * 0.05, 0.36, 0.13 + r() * 0.05)); } pine.castShadow = true; pine.frustumCulled = false; root.add(pine); keepClear([at(78, -12), at(144, -22)], 2);

    // Guard house on the median: white walls, dark timber, windows, grey tiled roof with a front gable.
    const hut = frame(HUT, ROAD_HALF + 3.4, 0.05), white = mat('#e6e2d6'), timber = mat('#3d3f42'), roof = new THREE.MeshLambertMaterial({ map: tex(256, 256, (g) => { g.fillStyle = '#62676c'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { g.fillStyle = `hsl(210 5% ${36 + ((x * 7 + y * 5) % 5) * 3}%)`; g.beginPath(); g.roundRect(x * 32 - (y % 2) * 16, y * 32, 30, 30, [0, 0, 12, 12]); g.fill(); } }), side: THREE.DoubleSide });
    const glass = lit(tex(256, 128, (g) => { g.fillStyle = '#5d7077'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#c9b98c'; g.fillRect(0, 70, 256, 58); g.strokeStyle = '#f1efe6'; g.lineWidth = 9; g.strokeRect(4, 4, 248, 120); for (const x of [66, 128, 190]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); } g.beginPath(); g.moveTo(0, 50); g.lineTo(256, 50); g.stroke(); }));
    box(hut, 0, 0.12, 0, 4, 0.4, 3.3, mat('#9d998e')); box(hut, 0, 1.55, 0, 3.2, 2.6, 2.6, white); for (const x of [-1.62, 1.62]) for (const z of [-1.32, 1.32]) box(hut, x, 1.6, z, 0.16, 2.7, 0.16, timber); for (const y of [1.12, 2.35, 2.82]) { for (const z of [-1.33, 1.33]) box(hut, 0, y, z, 3.3, 0.1, 0.07, timber); for (const x of [-1.63, 1.63]) box(hut, x, y, 0, 0.07, 0.1, 2.7, timber); }
    const pane = (x: number, z: number, w: number, ry: number) => { const k = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.15), glass); k.position.set(x, 1.73, z); k.rotation.y = ry; hut.add(k); }; pane(-1.61, 0, 2.2, -Math.PI / 2); pane(1.61, 0, 2.2, Math.PI / 2); pane(0, -1.31, 2.5, Math.PI); pane(0, 1.31, 2.5, 0);
    for (const k of [-1, 1]) { const b = box(hut, -1.64, 2.58, k * 0.62, 0.05, 0.08, 0.7, timber); b.rotation.x = k * 0.6; }
    const tri = (p: number[], u: number[], m: THREE.Material) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); const k = new THREE.Mesh(g, m); k.castShadow = true; hut.add(k); };
    { const e = 2.85, w = 2.3, d = 2, h = 4.15, q = 0.7; for (const z of [-1, 1]) tri([-w, e, z * d, w, e, z * d, q, h, 0, -w, e, z * d, q, h, 0, -q, h, 0], [0, 0, 3, 0, 2.2, 1.6, 0, 0, 2.2, 1.6, 0.8, 1.6], roof); for (const x of [-1, 1]) tri([x * w, e, -d, x * w, e, d, x * q, h, 0], [0, 0, 2.6, 0, 1.3, 1.6], roof);
      for (const z of [-1, 1]) tri([-w - 0.15, e + 0.02, z * 1.2, 0.2, e + 0.02, z * 1.2, 0.2, 4.05, 0, -w - 0.15, e + 0.02, z * 1.2, 0.2, 4.05, 0, -w - 0.15, 4.05, 0], [0, 0, 1.6, 0, 1.6, 1.1, 0, 0, 1.6, 1.1, 0, 1.1], roof);
      tri([-w + 0.05, e, -1.1, -w + 0.05, e, 1.1, -w + 0.05, 3.95, 0], [0, 0, 1, 0, 0.5, 1], new THREE.MeshLambertMaterial({ color: '#e6e2d6', side: THREE.DoubleSide })); box(hut, -w, 3.35, 0, 0.06, 0.95, 0.09, timber); box(hut, -w, 3.2, 0, 0.06, 0.08, 1.3, timber); }
    // Planters, water barriers and posts at the nose of the median.
    const isl = frame(HUT - 7, ROAD_HALF + 3.2); box(isl, 0, 0.05, 0, 9, 0.36, 2.6, mat('#a09c90')); box(isl, 0.4, 0.4, 0, 7.6, 0.42, 1.9, shrub[2]); box(isl, -2.6, 0.75, -0.6, 0.7, 1.1, 0.5, mat('#4e6a5a')); for (const z of [-0.65, 0.65]) box(isl, -5.4, 0.42, z, 0.9, 0.95, 1.15, mat(z < 0 ? '#e79a1d' : '#ef7f1c'));
    const red = mat('#c8372c'), wt = mat('#eeeae0'); for (const [x, z] of [[-6.4, -1.2], [-6.4, 1.2], [-4.4, 1.5]]) for (let k = 0; k < 5; k++) box(isl, x, 0.15 + k * 0.28, z, 0.12, 0.28, 0.12, k % 2 ? wt : red);
    const w0 = frame(HUT - 2.4, ROAD_HALF + 3.4); for (let k = 0; k < 6; k++) box(w0, 0, 0.45, -1.25 + k * 0.5, 0.35, 0.8, 0.5, k % 2 ? wt : red);

    // First corner: one billboard beside the approach, one facing it across the bend.
    const hoard = (p: THREE.Vector3, look: THREE.Vector3, w: number, h: number, lift: number, t: THREE.Texture) => {
      const g = new THREE.Group(); g.position.set(p.x, ground.at(p.x, p.z).y, p.z); g.rotation.y = Math.atan2(look.x - p.x, look.z - p.z); root.add(g); box(g, 0, lift + h / 2, -0.16, w + 0.24, h + 0.24, 0.24, mat('#6a6f73')); const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(t)); f.position.set(0, lift + h / 2, 0); g.add(f);
      for (const x of [-w * 0.4, 0, w * 0.4]) box(g, x, (lift + h * 0.7) / 2 - 1, -0.42, 0.26, lift + h * 0.7 + 2, 0.26, mat('#43484b')); const e = w / 2, d = new V(Math.cos(g.rotation.y), 0, -Math.sin(g.rotation.y)); keepClear([p.clone().addScaledVector(d, e), p.clone().addScaledVector(d, -e)], 3); return g;
    };
    hoard(at(290, -12.5), at(258, -1), 13, 6, 2, skyworlds(0)); hoard(at(322, -11.5), at(292, -1), 12, 5, 1.6, skyworlds(1)); keepClear([at(268, -7), at(292, -9)], 1.5); keepClear([at(300, -7), at(318, -8)], 2);
    // The long low board on the outside of the right-hand bend at 3.356486 N, 101.784378 E, about 1.2 km up.
    { const c = new V(486.5, 0, 3705.8), b = hoard(c, new V(c.x + 0.36, 0, c.z + 0.93), 15.5, 7.8, 2.4, outlet()), y0 = b.position.y, rel = (x: number, z: number) => { const q = b.localToWorld(new V(x, 0, z)); return ground.at(q.x, q.z).y - y0; }; b.updateMatrixWorld();
      const notice = lit(tex(256, 192, (g) => { g.fillStyle = '#b3262c'; g.fillRect(0, 0, 256, 192); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(9, 9, 238, 174); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 50px "Barlow Condensed", sans-serif'; g.fillText('AWAS', 128, 66); g.font = '600 36px "Barlow Condensed", sans-serif'; g.fillText('SELEKOH TAJAM', 128, 116, 220); g.fillText('KURANGKAN LAJU', 128, 160, 220); })), nx = 10.6, nz = 1.4, ny = rel(nx, nz), sign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.5), notice); sign.position.set(nx, ny + 2.75, nz); b.add(sign); box(b, nx, ny + 2.75, nz - 0.05, 2.12, 1.52, 0.06, mat('#80858a'));
      const dark = mat('#26282a'), pale = mat('#e8e6dd'); for (const x of [-0.65, 0.65]) for (let k = 0; k < 7; k++) box(b, nx + x, ny - 0.1 + k * 0.33, nz - 0.1, 0.11, 0.33, 0.11, k % 2 ? pale : dark);
      { const x = -8.6, z = 2.2, y = rel(x, z); box(b, x, y + 0.75, z, 1.3, 1.7, 0.6, mat('#dfe2df')); box(b, x, y + 1.63, z, 1.42, 0.08, 0.72, mat('#b9beba')); }
      const kerb = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.3, 0.24), new THREE.MeshLambertMaterial({ color: '#fff' }), 44), yellow = new THREE.Color('#d9b321'), jet = new THREE.Color('#25272a'); for (let i = 0; i < 44; i++) { const s = 1200 + i * 1.02, p = at(s, -ROAD_HALF - 0.5); o.position.set(p.x, p.y + 0.08, p.z); o.scale.setScalar(1); o.rotation.set(0, -up.at(s).psi, 0); o.updateMatrix(); kerb.setMatrixAt(i, o.matrix); kerb.setColorAt(i, i % 2 ? yellow : jet); } kerb.receiveShadow = true; kerb.frustumCulled = false; root.add(kerb);
      for (let s = 1150; s < 1236; s += 6) keepClear([at(s, -8)], 3); keepClear([b.localToWorld(new V(-9, 0, 1)), b.localToWorld(new V(12, 0, 5))], 2); }
    // The tall board facing the straight before the next right-hand bend.
    const p = at(1001, -11.5), look = at(900, -1), g = new THREE.Group(), white2 = mat('#eceeed'), w = 6.2, h = 10.4, low = 3; g.position.set(p.x, ground.at(p.x, p.z).y, p.z); g.rotation.y = Math.atan2(look.x - p.x, look.z - p.z); root.add(g);
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(peak())); poster.position.set(0, low + h / 2, 0.02); g.add(poster); box(g, 0, low + h / 2, -0.08, w, h, 0.12, mat('#777c7f')); for (const k of [-1, 1]) { box(g, k * (w / 2 + 0.45), low + h / 2, 0, 0.42, h + 1.7, 0.42, white2); box(g, 0, low + h / 2 + k * (h / 2 + 0.65), 0, w + 1.3, 0.42, 0.42, white2); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, low + 2, 14), mat('#a9ada6')); pole.position.y = low / 2 - 1; pole.castShadow = true; g.add(pole); keepClear([p], 5); for (let s = 940; s < 1000; s += 8) keepClear([at(s, -9)], 2.5);
  }
}

/** Original artwork for the two hoardings. */
function skyworlds(kind: 0 | 1) {
  return tex(1536, 704, (g) => {
    const W = 1536, H = 704, r = rng(31 + kind), F = '"Barlow Condensed", "Arial Narrow", sans-serif', sky = g.createLinearGradient(0, 0, W * 0.3, H);
    (kind ? ['#fdc04e', '#f4703f', '#a42c6d'] : ['#0b1650', '#4a2a9a', '#e0529c']).forEach((c, i) => sky.addColorStop(i / 2, c)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (!kind) for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * W, r() * H * 0.6, 3, 3); }
    else { g.save(); g.translate(1130, 330); g.fillStyle = 'rgba(255,240,180,.22)'; for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(1300, -90); g.lineTo(1300, 90); g.fill(); } g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.fill(); g.restore(); }
    const hills = (y: number, a: number, c: string, f: number) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * f + y) * a + Math.sin(x * f * 2.7) * a * 0.4); g.lineTo(W, H); g.fill(); };
    hills(500, 50, kind ? '#8c2a62' : '#3a2380', 0.006); 
    if (!kind) { // observation wheel and fireworks
      g.save(); g.translate(1190, 390); g.lineWidth = 9; g.strokeStyle = '#ffe08a'; g.beginPath(); g.arc(0, 0, 215, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 188, 0, 7); g.stroke(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, x = Math.cos(a) * 215, y = Math.sin(a) * 215; g.beginPath(); g.moveTo(0, 0); g.lineTo(x, y); g.stroke(); g.fillStyle = ['#ff5a5f', '#35d0ba', '#ffd23f', '#5aa9ff'][i % 4]; g.beginPath(); g.arc(x, y + 14, 23, 0, 7); g.fill(); } g.lineWidth = 16; g.beginPath(); g.moveTo(-120, 330); g.lineTo(0, 0); g.lineTo(120, 330); g.stroke(); g.restore();
      for (const [x, y, c, s] of [[870, 130, '#7ff0ff', 95], [1440, 110, '#ffd23f', 80], [720, 230, '#ff8ad0', 60]] as [number, number, string, number][]) { g.strokeStyle = c; g.lineWidth = 5; for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; g.beginPath(); g.moveTo(x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3); g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); g.stroke(); } }
    } else { // roller coaster
      const y = (x: number) => 420 - Math.max(0, Math.sin((x - 520) * 0.0062)) * 290 + Math.max(0, -Math.sin((x - 520) * 0.0062)) * 90; g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 5; for (let x = 560; x < W; x += 44) { g.beginPath(); g.moveTo(x, y(x)); g.lineTo(x, H); g.stroke(); } for (const [d, c, w] of [[14, '#5b1747', 12], [0, '#23c4d8', 15]] as [number, string, number][]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = 500; x <= W + 20; x += 8) g.lineTo(x, y(x) + d); g.stroke(); }
      for (let i = 0; i < 5; i++) { const x = 850 + i * 74, a = Math.atan2(y(x + 6) - y(x - 6), 12); g.save(); g.translate(x, y(x)); g.rotate(a); g.fillStyle = i === 4 ? '#ffd23f' : '#e8263c'; g.beginPath(); g.roundRect(-33, -44, 66, 40, 12); g.fill(); g.fillStyle = '#ffd9b8'; for (const k of [-14, 14]) { g.beginPath(); g.arc(k, -56, 12, 0, 7); g.fill(); } g.strokeStyle = '#ffd9b8'; g.lineWidth = 7; for (const k of [-24, 24]) { g.beginPath(); g.moveTo(k, -48); g.lineTo(k * 1.25, -84); g.stroke(); } g.restore(); }
    }
    hills(625, 26, kind ? '#5b1747' : '#1b1050', 0.009);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const line = (t: string, x: number, yy: number, s: number, c: string, m: number) => { g.font = `600 ${s}px ${F}`; g.lineJoin = 'round'; g.lineWidth = s * 0.09; g.strokeStyle = kind ? 'rgba(80,15,60,.75)' : 'rgba(8,10,50,.75)'; g.strokeText(t, x, yy, m); g.fillStyle = c; g.fillText(t, x, yy, m); };
    if (!kind) { line('GENTING', 60, 190, 130, '#ffffff', 700); line('SKYWORLDS', 60, 372, 206, '#ffd23f', 850); line('Outdoor theme park at the peak', 64, 456, 64, '#ffffff', 800); }
    else { line('HOLD ON', 60, 190, 172, '#ffffff', 700); line('TIGHT!', 60, 360, 190, '#fff06b', 640); line('Genting SkyWorlds', 64, 650, 86, '#ffffff', 700); }
  });
}

/** Original artwork in the layout of the real board: large type on white at the left, a picture at the right. */
function outlet() {
  return tex(1536, 773, (g) => {
    const W = 1536, H = 773, F = '"Barlow Condensed", "Arial Narrow", sans-serif', line = (t: string, y: number, s: number, c: string, w = 600) => { g.font = `${w} ${s}px ${F}`; g.fillStyle = c; g.fillText(t, 56, y, 730); }; g.fillStyle = '#f5f4f1'; g.fillRect(0, 0, W, H);
    line('DISCOVER MORE', 150, 138, '#26262b'); line('FOR LESS', 282, 138, '#8b5a86'); line('Up to 65% off', 380, 78, '#26262b'); line('Outlet shopping in the hills', 520, 62, '#4a4a52'); line('Fashion, sports and gifts', 590, 62, '#4a4a52'); line('Genting Highlands', 706, 76, '#8b5a86');
    const x0 = 820, sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#b9d8e6'); sky.addColorStop(1, '#f3eee0'); g.fillStyle = sky; g.fillRect(x0, 0, W - x0, H);
    for (const [y, a, c] of [[430, 60, '#9dbfae'], [520, 46, '#6f9f86'], [610, 34, '#47795f']] as [number, number, string][]) { g.fillStyle = c; g.beginPath(); g.moveTo(x0, H); for (let x = x0; x <= W; x += 12) g.lineTo(x, y - Math.sin((x - x0) * 0.0072 + y) * a); g.lineTo(W, H); g.fill(); }
    // Three shopping bags with rope handles.
    for (const [x, y, w, h, c, d] of [[900, 330, 210, 330, '#8b5a86', '#6d4369'], [1260, 370, 200, 290, '#e0a23c', '#b67d24'], [1060, 250, 250, 440, '#f7f4ec', '#d5cfc0']] as [number, number, number, number, string, string][]) { g.fillStyle = 'rgba(20,40,30,.22)'; g.beginPath(); g.ellipse(x + w / 2 + 14, y + h, w * 0.66, 20, 0, 0, 7); g.fill(); g.strokeStyle = d; g.lineWidth = 9; g.beginPath(); g.arc(x + w * 0.42, y + 6, w * 0.22, Math.PI, 0); g.stroke(); g.fillStyle = c; g.fillRect(x, y, w * 0.84, h); g.fillStyle = d; g.beginPath(); g.moveTo(x + w * 0.84, y); g.lineTo(x + w, y + 24); g.lineTo(x + w, y + h - 24); g.lineTo(x + w * 0.84, y + h); g.fill(); }
    g.fillStyle = '#8b5a86'; g.beginPath(); g.moveTo(1090, 560); g.lineTo(1150, 440); g.lineTo(1184, 500); g.lineTo(1204, 470); g.lineTo(1246, 560); g.fill();
  });
}

/** Original poster for the tall board: the cable car climbing to the coloured hotel above the clouds. */
function peak() {
  return tex(768, 1288, (g) => {
    const W = 768, H = 1288, r = rng(44), F = '"Barlow Condensed", "Arial Narrow", sans-serif', sky = g.createLinearGradient(0, 0, 0, H); ['#0f4c8f', '#4aa3d8', '#fbe3b4', '#f6a65b'].forEach((c, i) => sky.addColorStop(i / 3, c)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const cloud = (y: number, c: string, n: number) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse((i / (n - 1)) * W, y + (r() - 0.5) * 34, 70 + r() * 50, 36 + r() * 24, 0, 0, 7); g.fill(); } };
    g.fillStyle = '#2b6a4a'; g.beginPath(); g.moveTo(0, 900); g.quadraticCurveTo(230, 700, 400, 690); g.quadraticCurveTo(640, 680, W, 830); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    const colours = ['#e2574c', '#f0a33c', '#f4d35e', '#6bb36b', '#4a8fc7', '#8b6bb5']; for (const [x, y, w, h] of [[250, 500, 170, 215], [430, 460, 190, 250]]) { for (let i = 0; i < 6; i++) { g.fillStyle = colours[(i + (x > 300 ? 3 : 0)) % 6]; g.fillRect(x + (i * w) / 6, y, w / 6 + 1, h); } g.fillStyle = 'rgba(255,250,225,.75)'; for (let a = 0; a < 12; a++) for (let b = 0; b < h / 20 - 1; b++) g.fillRect(x + 5 + a * (w / 12), y + 10 + b * 20, w / 24, 9); }
    cloud(800, 'rgba(255,255,255,.75)', 9); cloud(870, '#ffffff', 9); g.fillStyle = '#1e5038'; g.beginPath(); g.moveTo(0, 1010); g.quadraticCurveTo(380, 900, W, 1030); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.strokeStyle = '#22333c'; g.lineWidth = 6; g.beginPath(); g.moveTo(-10, 990); g.lineTo(W + 10, 560); g.stroke(); for (const [x, c] of [[190, '#d6332a'], [600, '#f3b61f']] as [number, string][]) { const y = 990 - ((x + 10) / 788) * 430; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 44); g.stroke(); g.fillStyle = c; g.beginPath(); g.roundRect(x - 58, y + 42, 116, 100, 22); g.fill(); g.fillStyle = '#d9f0f7'; g.beginPath(); g.roundRect(x - 46, y + 56, 92, 42, 9); g.fill(); g.fillStyle = c; g.fillRect(x - 4, y + 52, 8, 50); }
    g.textAlign = 'center'; const line = (t: string, y: number, s: number, c: string) => { g.font = `600 ${s}px ${F}`; g.fillStyle = c; g.fillText(t, W / 2, y, W - 70); }; line('ABOVE', 190, 190, '#ffffff'); line('THE CLOUDS', 340, 176, '#ffe27a'); line('Genting Highlands', 420, 68, '#ffffff');
    g.fillStyle = '#b3202a'; g.fillRect(0, 1136, W, 152); g.textAlign = 'left'; g.font = `600 92px ${F}`; g.fillStyle = '#fff'; g.fillText('20 MINS AWAY', 44, 1244); g.lineWidth = 13; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(555, 1212); g.lineTo(710, 1212); g.moveTo(668, 1174); g.lineTo(712, 1212); g.lineTo(668, 1250); g.stroke();
  });
}
