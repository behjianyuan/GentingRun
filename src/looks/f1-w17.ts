import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Built } from '../body';
import { CarSpec, tyreRadius } from '../cars';
import { show } from '../cockpit';
import { BLACK, Face, INK, T, dot, rr } from '../screens';

/**
 * Mercedes-AMG F1 W17, drawn to the 2026 rules from memory of the type: no photographs were measured. Nothing here goes through the smooth bodies of
 * src/body.ts: build() makes the whole car, what the driver sees included. x runs forward from the middle of the wheelbase, y up from the road, z to the right.
 * No maker badges, names or star: colour and shape only.
 */
/** The driver's eye: metres forward, up and to the right. One seat, in the middle, inside the helmet (which is drawn one-sided, so it does not show from within). */
export const eye: [number, number, number] = [-0.05, 0.77, 0];
const TEAL = '#00c8b4', NOSE = 2.85, LEN = 5.5, PIT = [0.495, -0.305, 0.21, 0.3]; // the cockpit opening: front, back, half-width, floor
/** The steering wheel's whole face: shift lights uncovered as revs rise, the speed on a screen, and buttons and dials either side. */
const face: Face = { kmh: { x: 0.5, y: 0.4, h: 0.3, colour: INK }, revs: { x0: 0.27, x1: 0.73, y: 0.09, h: 0.09, max: 13000, colour: '#101214' }, draw: (g, W, H) => {
  g.fillStyle = '#101214'; g.fillRect(0, 0, W, H); for (let i = 0; i < 15; i++) { g.fillStyle = i < 5 ? '#2fd04a' : i < 10 ? '#e0261c' : '#3d6bff'; g.fillRect(W * (0.275 + i * 0.03), H * 0.06, W * 0.024, H * 0.06); }
  rr(g, W * 0.27, H * 0.17, W * 0.46, H * 0.5, H * 0.03, BLACK, '#3a3f44', 2); T(g, 'km/h', W * 0.5, H * 0.6, H * 0.07, TEAL);
  [['#e0261c', 0.07, 0.2], ['#2fd04a', 0.19, 0.2], ['#f2c21a', 0.07, 0.45], ['#3d6bff', 0.19, 0.45], ['#eef0f1', 0.07, 0.7], [TEAL, 0.19, 0.7], ['#3d6bff', 0.81, 0.2], ['#f2c21a', 0.93, 0.2], ['#2fd04a', 0.81, 0.45], ['#e0261c', 0.93, 0.45], [TEAL, 0.81, 0.7], ['#ff7a1a', 0.93, 0.7]].forEach(([c, x, y]) => { dot(g, W * +x, H * +y, H * 0.085, '#000'); dot(g, W * +x, H * +y, H * 0.065, c as string); });
  for (const x of [0.36, 0.5, 0.64]) { dot(g, W * x, H * 0.84, H * 0.1, '#33373b'); dot(g, W * x, H * 0.84, H * 0.07, '#17191b'); g.fillStyle = INK; g.fillRect(W * x - 1.5, H * 0.75, 3, H * 0.06); }
} };
const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** A material whose picture goes when it does. */
const mapped = <M extends THREE.Material>(m: M, t: THREE.Texture) => { m.addEventListener('dispose', () => t.dispose()); return m; };
/** The paint, unrolled: across is nose to tail, down is once round the body from the keel over the top and back. Silver fades to black; teal lines run the flanks. */
const livery = (silver: string) => canvas(1024, 256, (g) => {
  const W = 1024, H = 256, k = g.createLinearGradient(0, 0, W, 0); k.addColorStop(0, silver); k.addColorStop(0.36, silver); k.addColorStop(0.62, '#0b0c0d'); k.addColorStop(1, '#0b0c0d'); g.fillStyle = k; g.fillRect(0, 0, W, H);
  g.fillStyle = '#0b0c0d'; g.fillRect(0, 0, W, H * 0.13); g.fillRect(0, H * 0.87, W, H * 0.13); g.fillStyle = '#060708'; g.fillRect(((NOSE - PIT[0]) / LEN) * W - 2, H * 0.4, ((PIT[0] - PIT[1]) / LEN) * W + 4, H * 0.2); // underside, cockpit
  g.strokeStyle = TEAL; for (const [y0, y1, lw] of [[0.17, 0.3, 4], [0.215, 0.36, 2]]) for (const m of [0, 1]) { g.lineWidth = lw; g.beginPath(); g.moveTo(W * 0.02, H * (m ? 1 - y0 : y0)); g.bezierCurveTo(W * 0.3, H * (m ? 1 - y0 : y0), W * 0.5, H * (m ? 1 - y1 : y1), W * 0.97, H * (m ? 1 - y1 : y1)); g.stroke(); }
});
/** A wheel cover: dark dish, teal ring, and vanes that show it turning. */
const cover = () => canvas(256, 256, (g) => {
  dot(g, 128, 128, 128, '#1b1d20'); g.strokeStyle = TEAL; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.strokeStyle = '#33373b'; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 78, 0, 7); g.stroke();
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; g.strokeStyle = i ? '#3b4045' : '#c9cdd1'; g.lineWidth = 5; g.beginPath(); g.moveTo(128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34); g.lineTo(128 + Math.cos(a + 0.25) * 98, 128 + Math.sin(a + 0.25) * 98); g.stroke(); }
  dot(g, 128, 128, 26, '#0c0d0e'); dot(g, 128, 128, 15, TEAL);
});

/** One cross-section of a lofted body: where along the car, underside, top, half-width, centre off to the side, how square (2 is an ellipse), how far the top narrows. */
type Sec = [x: number, y0: number, y1: number, hw: number, zc?: number, n?: number, k?: number];
/** A closed skin through cross-sections, front to back, capped black at both ends. With `pit`, the cockpit is sunk into it. */
function loft(secs: Sec[], pit = false) {
  const K = 28, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const ring = ([x, y0, y1, hw, zc = 0, n = 3, k = 0]: Sec) => Array.from({ length: K + 1 }, (_, i) => { const t = i / K, a = (t * 2 - 0.5) * Math.PI, c = Math.cos(a), s = Math.sin(a), up = Math.sign(s) * Math.abs(s) ** (2 / n), z = hw * Math.sign(c) * Math.abs(c) ** (2 / n) * (1 - k * Math.max(0, up)); let y = (y0 + y1) / 2 + ((y1 - y0) / 2) * up; if (pit && x < PIT[0] && x > PIT[1] && Math.abs(z) < PIT[2]) y = Math.min(y, PIT[3]); return [x, y, zc + z, t]; });
  const rings = secs.map(ring); rings.forEach((r) => r.forEach(([x, y, z, t]) => { pos.push(x, y, z); uv.push((NOSE - x) / LEN, t); }));
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j, b = a + 1, c = a + K + 1; idx.push(a, b, c, b, c + 1, c); }
  for (const end of [0, secs.length - 1]) { const r = rings[end], o = pos.length / 3, mid = (f: number) => r.reduce((q, p) => q + p[f], 0) / r.length; for (const [x, y, z] of r) { pos.push(x, y, z); uv.push(0.5, 0.02); } pos.push(r[0][0], mid(1), mid(2)); uv.push(0.5, 0.02); for (let j = 0; j < K; j++) idx.push(o + K + 1, end ? o + j : o + j + 1, end ? o + j + 1 : o + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** A wing element across the car: thin, hollow on top, nose down by `tilt` (rise over run). `bend` moves it back and up along the span (0 at the middle, 1 at the tips). */
function foil(chord: number, span: number, x: number, y: number, tilt: number, camber: number, bend: (q: number) => [number, number] = () => [0, 0]) {
  const g = new THREE.BoxGeometry(chord, 0.016, span, 6, 1, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / chord, [dx, dy] = bend(Math.abs(p.getZ(i)) / (span / 2)); p.setXYZ(i, x + p.getX(i) + dx, y + p.getY(i) * (1.2 - 3.2 * u * u) + camber * chord * 4 * u * u - u * chord * tilt + dy, p.getZ(i)); }
  g.computeVertexNormals(); return g;
}
type V = [number, number, number];
const box = (l: number, h: number, w: number) => new THREE.BoxGeometry(l, h, w);
/** Moves a shape into place, turned about x, y, z. */
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
/** A flat plate cut to an outline seen from the side, standing at z. */
const plate = (pts: [number, number][], z: number, t = 0.012) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: t, bevelEnabled: false }).translate(0, 0, z - t / 2);
/** A suspension arm between two points: a blade, its broad side level. */
const rod = (a: V, b: V, w = 0.034, t = 0.011) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), len = d.length(); d.normalize(); const c = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(); return box(w, len, t).applyMatrix4(new THREE.Matrix4().makeBasis(c, d, new THREE.Vector3().crossVectors(c, d)).setPosition(A.addScaledVector(d, len / 2))); };
const tube = (pts: V[], r: number, n = 32) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8);
/** A half-outline and its mirror image, as one loop. */
const both = (half: V[]) => [...half, ...half.slice(0, -1).reverse().map(([x, y, z]) => [x, y, -z] as V)];

export function build(s: CarSpec): Built {
  const body: THREE.Object3D[] = [], ax = s.wb / 2, skin = livery(s.paint.hex), std = (color: string, roughness: number, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const paint = mapped(new THREE.MeshPhysicalMaterial({ map: skin, roughness: 0.34, metalness: s.paint.metal * 0.5, clearcoat: 1, clearcoatRoughness: 0.1 }), skin), carbon = std('#0f1113', 0.45, 0.2), matt = std('#17191b', 0.85), teal = std(TEAL, 0.4, 0.1), rubber = std('#141415', 0.88);
  const lamp = std('#111315', 0.5), brake = std('#5a0a0d', 0.4, 0, { emissive: '#ff1a12', emissiveIntensity: 0.25 }); // an F1 car has no headlamps, so `lamp` lights nothing; `brake` is the rain light
  const bag = new Map<THREE.Material, THREE.BufferGeometry[]>(), add = (m: THREE.Material, ...g: THREE.BufferGeometry[]) => { bag.set(m, [...(bag.get(m) ?? []), ...g]); };

  // The tub from nose tip to crash structure, with the cockpit sunk into it and the engine cover narrowing over the top; the airbox; the sidepods, undercut at the front and falling away to the floor.
  add(paint, loft([[NOSE, 0.165, 0.205, 0.05], [2.8, 0.145, 0.225, 0.085], [2.5, 0.15, 0.31, 0.105], [2.0, 0.17, 0.44, 0.14], [ax, 0.17, 0.5, 0.17], [1.2, 0.14, 0.58, 0.24, 0, 3.4], [0.7, 0.1, 0.63, 0.3, 0, 4], [0.5, 0.08, 0.645, 0.31, 0, 4], [PIT[0] - 0.005, 0.08, 0.645, 0.31, 0, 4], [0.1, 0.07, 0.655, 0.325, 0, 4], [PIT[1], 0.07, 0.665, 0.33, 0, 4], [PIT[1] - 0.012, 0.07, 0.68, 0.33, 0, 4], [-0.5, 0.07, 0.8, 0.34, 0, 3, 0.45], [-0.85, 0.07, 0.86, 0.36, 0, 3, 0.72], [-1.3, 0.07, 0.75, 0.36, 0, 3, 0.8], [-1.8, 0.1, 0.6, 0.27, 0, 3, 0.8], [-2.2, 0.2, 0.45, 0.14, 0, 3, 0.5], [-2.45, 0.27, 0.4, 0.08], [-2.64, 0.3, 0.38, 0.05]], true));
  add(paint, loft([[-0.37, 0.775, 0.955, 0.105, 0, 2.6], [-0.6, 0.79, 0.965, 0.11, 0, 2.6], [-0.95, 0.76, 0.93, 0.08], [-1.3, 0.7, 0.85, 0.04]]));
  for (const z of [-1, 1]) add(paint, loft([[0.3, 0.36, 0.56, 0.21, z * 0.58, 4], [0, 0.3, 0.585, 0.23, z * 0.57, 4], [-0.5, 0.17, 0.555, 0.24, z * 0.56, 3.4], [-1.0, 0.08, 0.46, 0.22, z * 0.52], [-1.5, 0.07, 0.33, 0.18, z * 0.42], [-1.95, 0.08, 0.22, 0.1, z * 0.3]]));
  add(carbon, plate([[-0.95, 0.9], [-2.2, 0.74], [-2.2, 0.5], [-1.6, 0.6], [-0.95, 0.8]], 0, 0.01), at(box(0.1, 0.035, 0.2), -0.62, 0.975, 0)); // shark fin, camera pod

  // Floor with its raised edges and the boards behind the front wheels; diffuser and its strakes.
  const floor = both([[1.15, 0.12, 0], [1.0, 0.3, 0], [0.75, 0.62, 0], [0.45, 0.8, 0], [-1.15, 0.8, 0], [-1.3, 0.62, 0], [-1.36, 0.55, 0], [-1.95, 0.52, 0]].map(([x, z]) => [x, 0, z] as V));
  add(carbon, new THREE.ExtrudeGeometry(new THREE.Shape(floor.map(([x, , z]) => new THREE.Vector2(x, z))), { depth: 0.025, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.065, 0), at(box(0.62, 0.012, 1.04), -2.22, 0.165, 0, 0, 0, -0.39));
  for (const z of [-0.39, -0.14, 0.14, 0.39]) add(carbon, plate([[-1.95, 0.045], [-2.5, 0.045], [-2.5, 0.27]], z, 0.01));
  for (const z of [-1, 1]) { add(carbon, at(box(1.5, 0.04, 0.012), -0.37, 0.085, z * 0.795), at(box(0.52, 0.24, 0.012), 0.72, 0.18, z * 0.6, 0, z * 0.64), at(box(0.4, 0.17, 0.012), 0.8, 0.15, z * 0.44, 0, z * 0.5)); add(teal, at(box(1.5, 0.008, 0.014), -0.37, 0.108, z * 0.795)); }

  // Front wing: three swept elements between end plates.
  const sweep = (drop: number) => (q: number): [number, number] => [-0.12 * q * q, drop * q * q];
  add(carbon, foil(0.26, 1.88, 2.68, 0.085, 0.12, 0.12, sweep(0.015)), foil(0.2, 1.88, 2.47, 0.15, 0.35, 0.12, sweep(-0.02)), foil(0.17, 1.88, 2.32, 0.235, 0.6, 0.12, sweep(-0.06)));
  for (const z of [-1, 1]) { add(carbon, plate([[2.73, 0.045], [2.1, 0.045], [2.1, 0.3], [2.32, 0.27], [2.73, 0.1]], z * 0.945)); add(teal, at(box(0.24, 0.012, 0.016), 2.2, 0.293, z * 0.945, 0, 0, -0.07)); }

  // Rear wing: main plane and flap between end plates that run down to the diffuser, on a centre pylon; tailpipe; rain light.
  add(carbon, foil(0.3, 1.05, -2.42, 0.79, 0.25, 0.15), foil(0.15, 1.05, -2.57, 0.865, 0.9, 0.1), plate([[-2.3, 0.42], [-2.52, 0.42], [-2.47, 0.8], [-2.38, 0.8]], 0), at(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 12).rotateZ(Math.PI / 2), -2.48, 0.435, 0)); add(teal, at(box(0.012, 0.02, 1.05), -2.648, 0.955, 0));
  for (const z of [-1, 1]) { add(carbon, plate([[-2.2, 0.95], [-2.66, 0.95], [-2.66, 0.5], [-2.6, 0.16], [-2.44, 0.16], [-2.4, 0.52], [-2.2, 0.68]], z * 0.53)); add(teal, at(box(0.014, 0.6, 0.016), -2.655, 0.64, z * 0.53)); }
  add(brake, at(box(0.03, 0.09, 0.05), -2.65, 0.34, 0));

  // Suspension: upper and lower wishbones, a push rod and a track rod in front, a drive shaft behind.
  for (const z of [-1, 1]) {
    const f = z * 0.67, r = z * 0.58, p = (x: number, y: number, w: number): V => [x, y, z * w];
    add(carbon, rod([ax, 0.5, f], p(1.98, 0.43, 0.13)), rod([ax, 0.5, f], p(1.25, 0.5, 0.2)), rod([ax, 0.2, f], p(1.93, 0.22, 0.12)), rod([ax, 0.2, f], p(1.2, 0.2, 0.2)), rod([ax, 0.23, f], p(1.62, 0.47, 0.16), 0.024), rod([ax - 0.1, 0.48, f], p(1.5, 0.5, 0.2), 0.024));
    add(carbon, rod([-ax, 0.5, r], p(-1.32, 0.45, 0.22)), rod([-ax, 0.5, r], p(-1.98, 0.42, 0.13)), rod([-ax, 0.2, r], p(-1.3, 0.2, 0.22)), rod([-ax, 0.2, r], p(-2.02, 0.26, 0.12)), rod([-ax, 0.23, r], p(-1.6, 0.48, 0.16), 0.024), rod([-ax, 0.35, r], p(-ax, 0.33, 0.12), 0.03, 0.03));
    // Mirrors on stalks, and their glass.
    add(carbon, at(box(0.06, 0.07, 0.17), 0.36, 0.735, z * 0.46), rod(p(0.34, 0.63, 0.3), p(0.36, 0.71, 0.44), 0.03), rod(p(0.2, 0.6, 0.31), p(0.36, 0.72, 0.5), 0.02));
    body.push(new THREE.Mesh(at(new THREE.PlaneGeometry(0.15, 0.052).rotateY(-Math.PI / 2), 0.329, 0.735, z * 0.46), std('#aeb9c2', 0.08, 1)));
  }

  // Halo: a hoop from the roll structure round to one thin pillar in front. Headrest surround. The driver: helmet, visor, shoulders.
  add(carbon, tube(both([[-0.42, 0.7, -0.31], [-0.15, 0.85, -0.335], [0.25, 0.885, -0.29], [0.55, 0.872, -0.14], [0.67, 0.86, 0]]), 0.026, 40), rod([0.66, 0.86, 0], [0.84, 0.6, 0], 0.07, 0.02));
  add(matt, tube(both([[0.15, 0.665, -0.265], [-0.12, 0.69, -0.26], [-0.28, 0.72, -0.16], [-0.33, 0.735, 0]]), 0.042, 24), at(new THREE.SphereGeometry(1, 14, 8).scale(0.19, 0.1, 0.195), -0.13, 0.55, 0), at(box(0.79, 0.02, 0.42), 0.095, 0.315, 0), at(box(0.01, 0.34, 0.42), 0.487, 0.47, 0), at(box(0.01, 0.34, 0.42), -0.297, 0.47, 0), ...[-1, 1].map((z) => at(box(0.79, 0.34, 0.01), 0.095, 0.47, z * 0.202))); // ... and a dull lining to the cockpit, so that it does not mirror the sky
  add(std('#e3e61e', 0.3, 0, { clearcoat: 1 }), at(new THREE.SphereGeometry(0.135, 20, 14).scale(1.1, 1, 0.95), -0.06, 0.74, 0)); add(std('#0a0c10', 0.1, 0.8), at(new THREE.SphereGeometry(0.139, 16, 4, Math.PI - 0.95, 1.9, 1.12, 0.5).scale(1.1, 1, 0.95), -0.06, 0.74, 0)); add(teal, at(new THREE.SphereGeometry(0.138, 16, 3, 0, 6.3, 0.3, 0.22).scale(1.1, 1, 0.95), -0.06, 0.74, 0));

  for (const [m, gs] of bag) { const k = new THREE.Mesh(mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)))!, m); k.castShadow = true; body.push(k); }

  // Steering wheel: a small rectangle with grips, the driver's gloves on them, and its whole face one live display. It turns with the front wheels.
  const helm = new THREE.Group(), screen = show(0.2, 0.12, face); helm.name = 'steer'; helm.userData.ratio = 7; helm.position.set(0.4, 0.6, 0); screen.position.x = -0.0135;
  helm.add(screen, new THREE.Mesh(mergeGeometries([at(box(0.025, 0.126, 0.206), 0, 0, 0), at(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 10).rotateZ(Math.PI / 2), 0.06, 0, 0), ...[-1, 1].map((z) => at(new THREE.CapsuleGeometry(0.02, 0.1, 3, 8), 0, 0, z * 0.12))].map((g) => g.toNonIndexed()))!, matt), new THREE.Mesh(mergeGeometries([-1, 1].map((z) => at(new THREE.SphereGeometry(1, 10, 8).scale(0.036, 0.05, 0.034), -0.004, -0.005, z * 0.125)))!, std('#24272b', 0.9))); body.push(helm);

  // Wheels: fat slicks on covered 18-inch rims; a brake drum fills each from behind and steers with it.
  const disc = cover(), wheels = [[ax, -1], [ax, 1], [-ax, -1], [-ax, 1]].map(([x, z]) => {
    const t = x > 0 ? s.tyre : s.rear!, R = tyreRadius(t), r = (t.r * 25.4) / 2000, h = t.w / 2000, mesh = new THREE.Group(), hub = new THREE.Mesh(at(new THREE.CylinderGeometry(r - 0.02, r - 0.03, h + 0.03, 20).rotateX(Math.PI / 2), 0, 0, -z * (h / 2 - 0.01)), matt);
    const tyre = new THREE.Mesh(new THREE.LatheGeometry([[r - 0.01, -h * 0.9], [r + 0.03, -h], [r + (R - r) * 0.7, -h * 0.99], [R - 0.014, -h * 0.88], [R, -h * 0.68], [R, h * 0.68], [R - 0.014, h * 0.88], [r + (R - r) * 0.7, h * 0.99], [r + 0.03, h], [r - 0.01, h * 0.9]].map(([a, b]) => new THREE.Vector2(a, b)), 40).rotateX(Math.PI / 2), rubber); tyre.castShadow = true;
    mesh.add(tyre, new THREE.Mesh(new THREE.CircleGeometry(r + 0.012, 40).translate(0, 0, h * 0.9), mapped(std('#ffffff', 0.4, 0.5, { map: disc }), disc))); if (z < 0) mesh.rotation.x = Math.PI;
    return { x, y: R, z: (z * s.track[x > 0 ? 0 : 1]) / 2, mesh, hub };
  });
  return { body, wheels, lamp, brake, glow: [], stop: [] };
}
