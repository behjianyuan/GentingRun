import * as THREE from 'three';
import { P3, Row, Sheet, surface } from './body';

/**
 * The front of the Mazda 3 as real parts: openings are cut in the nose, with a recessed grille, a bright (sedan) or
 * dark (hatchback) wing around it, and lamps that have a black housing, a ring of light, a lens and a clear cover.
 * Outlines are [z, y] in metres seen from the front; a third value of 1 marks a sharp corner.
 */
type Body = 'sedan' | 'hatch';
const GRILLE = { sedan: [[0, 0.668], [0.36, 0.668], [0.515, 0.664, 1], [0.53, 0.6], [0.475, 0.475], [0.36, 0.392], [0.2, 0.358], [0, 0.348]], hatch: [[0, 0.668], [0.36, 0.668], [0.515, 0.664, 1], [0.53, 0.59], [0.46, 0.445], [0.36, 0.368], [0.2, 0.342], [0, 0.335]] };
const LAMP = [[0.522, 0.662, 1], [0.59, 0.675], [0.655, 0.698], [0.725, 0.734], [0.806, 0.776, 1], [0.808, 0.74], [0.775, 0.69], [0.705, 0.648], [0.62, 0.618], [0.532, 0.6, 1]];
const INTAKE = { sedan: [[0, 0.312], [0.4, 0.32], [0.585, 0.332, 1], [0.6, 0.3], [0.5, 0.264], [0, 0.25]], hatch: [[0, 0.3], [0.42, 0.312], [0.66, 0.36, 1], [0.69, 0.325], [0.58, 0.272], [0.4, 0.256], [0, 0.248]] };
const RING = { z: 0.7, y: 0.692, r: 0.034 };

/** Smooth line through points, sampled finely. */
function sample(p: number[][], closed: boolean, n = 10) {
  const out: [number, number][] = [], N = p.length, at = (i: number) => (closed ? p[(i + N) % N] : p[Math.min(N - 1, Math.max(0, i))]);
  for (let i = 0; i < (closed ? N : N - 1); i++) { const a = at(i), b = at(i + 1), o = a[2] ? a : at(i - 1), r = b[2] ? b : at(i + 2); for (let j = 0; j < n; j++) { const t = j / n, q = 1 - t, f = (k: number) => q * q * q * a[k] + 3 * q * q * t * (a[k] + (b[k] - o[k]) / 6) + 3 * q * t * t * (b[k] - (r[k] - a[k]) / 6) + t * t * t * b[k]; out.push([f(0), f(1)]); } }
  if (!closed) out.push([p[N - 1][0], p[N - 1][1]]); return out;
}
const both = (h: number[][]) => [...h, ...h.slice(1, -1).reverse().map(([z, y, c]) => [-z, y, c ?? 0])];

const grids = new WeakMap<Row[], number[][]>();
/** Where on the surface a point seen from the front lies, as [u, v]. */
function find(rows: Row[], z: number, y: number): [number, number] {
  let g = grids.get(rows); if (!g) { g = []; for (let u = 0.1; u < 5.4; u += 0.1) for (let v = 0; v < 3.3; v += 0.1) { const p = surface(rows, u, v); g.push([u, v, p[2], p[1]]); } grids.set(rows, g); }
  const Z = Math.abs(z); let best = g[0], d = 9; for (const q of g) { const e = (q[2] - Z) ** 2 + (q[3] - y) ** 2; if (e < d) { d = e; best = q; } } let [u, v] = best;
  for (let i = 0; i < 6; i++) { const p = surface(rows, u, v), a = surface(rows, u + 0.01, v), b = surface(rows, u, v + 0.01), zu = (a[2] - p[2]) * 100, yu = (a[1] - p[1]) * 100, zv = (b[2] - p[2]) * 100, yv = (b[1] - p[1]) * 100, D = zu * yv - zv * yu; if (Math.abs(D) < 1e-6) break; const ez = Z - p[2], ey = y - p[1], lim = (q: number) => Math.max(-0.2, Math.min(0.2, q)); u = Math.max(0.02, Math.min(5.5, u + lim((ez * yv - zv * ey) / D))); v = Math.max(0, Math.min(3.4, v + lim((zu * ey - ez * yu) / D))); }
  return [u, v];
}
const V = (p: P3) => new THREE.Vector3(...p);
/** Point and outward normal, on the side given by the sign. */
function frame(rows: Row[], u: number, v: number, side: number, inside?: P3) { const p = V(surface(rows, u, v)), n = V(surface(rows, u + 0.03, v)).sub(V(surface(rows, u - 0.03, v))).cross(V(surface(rows, u, v + 0.03)).sub(V(surface(rows, u, Math.max(0, v - 0.03))))).normalize(); if (inside ? n.dot(p.clone().sub(V(inside))) < 0 : n.x < 0) n.negate(); p.z *= side; n.z *= side; return { p, n }; }
const seen = (rows: Row[], [z, y]: number[]) => { const [u, v] = find(rows, z, y); return frame(rows, u, v, z < 0 ? -1 : 1); };

/** Cuts the openings out of the painted skin. */
export function openings(k: Sheet, body: Body) {
  const cut = (line: number[][]) => { const p = sample(line, true).map((q) => seen(k.rows, q).p); k.cut(p.map((q) => [q.x, q.y, q.z] as P3)); };
  cut(both(GRILLE[body])); cut(both(INTAKE[body])); cut(LAMP); cut(LAMP.map(([z, y, c]) => [-z, y, c ?? 0]));
}

const std = (color: string, roughness: number, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide, ...more });
/** A strip that follows a line on the body; the profile is [across, out] in metres. */
function strip(path: { p: THREE.Vector3; n: THREE.Vector3 }[], profile: number[][], width: (t: number) => number, m: THREE.Material, flip = 1) {
  const pos: number[] = [], ix: number[] = [], N = path.length, P = profile.length;
  path.forEach(({ p, n }, i) => { const t = path[Math.min(N - 1, i + 1)].p.clone().sub(path[Math.max(0, i - 1)].p).normalize(), a = t.cross(n).normalize().multiplyScalar(flip), w = width(i / (N - 1)); for (const [q, o] of profile) pos.push(p.x + a.x * q * w + n.x * o, p.y + a.y * q * w + n.y * o, p.z + a.z * q * w + n.z * o); });
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < P - 1; j++) { const a = i * P + j, b = a + P; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return new THREE.Mesh(g, m);
}
/** A piece of the body surface moved in or out, with its picture projected flat onto it. */
function patch(rows: Row[], [u0, u1, v0, v1]: number[], side: number, out: number, m: THREE.Material, uv: (p: THREE.Vector3, u: number, v: number) => [number, number], nu = 26, nv = 26, inside?: P3) {
  const pos: number[] = [], tex: number[] = [], ix: number[] = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = u0 + ((u1 - u0) * i) / nu, v = v0 + ((v1 - v0) * j) / nv, { p, n } = frame(rows, u, v, side, inside); tex.push(...uv(p, u, v)); p.addScaledVector(n, out); pos.push(p.x, p.y, p.z); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(ix); g.computeVertexNormals(); return new THREE.Mesh(g, m);
}
const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const made = new Map<string, THREE.Texture>(); const once = (key: string, f: () => THREE.Texture) => { let t = made.get(key); if (!t) made.set(key, (t = f())); return t; };

const G = { z: 0.62, y0: 0.22, h: 0.48, px: 1650 };
const grilleArt = (body: Body) => once('grille-' + body, () => canvas(2048, 792, (g) => {
  g.fillStyle = '#030405'; g.fillRect(0, 0, 2048, 792); const at = (z: number, y: number) => [(z + G.z) * G.px, (G.y0 + G.h - y) * G.px]; g.lineCap = g.lineJoin = 'round';
  if (body === 'sedan') {
    // Staggered rows of short winged bars, bright on their upper edge.
    for (let j = 0; j < 17; j++) for (let i = -13; i < 14; i++) { const [x, y] = at((i + (j % 2) / 2) * 0.046, 0.675 - j * 0.0205), w = 33; for (const [c, lw, dy] of [['#101315', 13, 7], ['#343a3e', 7, 2], ['#a9b2b7', 2.4, -1]] as const) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x - w, y + dy - 5); g.quadraticCurveTo(x - w * 0.6, y + dy + 1, x - w * 0.45, y + dy + 1); g.lineTo(x + w * 0.45, y + dy + 1); g.quadraticCurveTo(x + w * 0.6, y + dy + 1, x + w, y + dy - 5); g.stroke(); } g.strokeStyle = '#30363a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + w, y - 5); g.lineTo(x + w + 4, y - 26); g.stroke(); }
  } else {
    // Gloss black honeycomb.
    const w = 0.04 * G.px, h = 0.0155 * G.px; for (let j = -1; j < 34; j++) for (let i = -17; i < 18; i++) { const [cx, cy] = at(0, 0.69), x = cx + i * w + (j % 2 ? w / 2 : 0), y = cy + j * h; for (const [c, lw, dy] of [['#1a1d20', 9, 2], ['#4d555b', 3, -1]] as const) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x - w / 2, y + dy); g.lineTo(x - w * 0.2, y + dy + h * 0.72); g.lineTo(x + w * 0.2, y + dy + h * 0.72); g.lineTo(x + w / 2, y + dy); g.stroke(); } }
  }
}));

// Lamp pictures look at the lamp from the front corner, square on to it.
const L = { px: 1980, y0: 0.585, h: 0.225 }, across = (p: { x: number; z: number }) => (Math.abs(p.z) - p.x) * Math.SQRT1_2;
const lampArt = (rows: Row[], body: Body, h0: number) => once('lamp-' + body, () => canvas(1024, 446, (g) => {
  const at = (z: number, y: number) => { const { p } = seen(rows, [z, y]); return [(across(p) - h0) * L.px, (L.y0 + L.h - y) * L.px] as const; }, shape = (pts: number[][], c: string) => { g.fillStyle = c; g.beginPath(); sample(pts, true).forEach((q, i) => { const [x, y] = at(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.fill(); }, line = (pts: number[][], c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); sample(pts, false).forEach((q, i) => { const [x, y] = at(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); };
  g.fillStyle = '#07080a'; g.fillRect(0, 0, 1024, 446);
  // Ribbed reflector outside the ring, running back to the point of the lamp.
  const refl = [[0.728, 0.733, 1], [0.765, 0.753], [0.8, 0.77, 1], [0.798, 0.742], [0.772, 0.703], [0.738, 0.678, 1]]; shape(refl, '#3a4247'); g.save(); g.beginPath(); sample(refl, true).forEach((q, i) => { const [x, y] = at(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.clip();
  const [x0] = at(0.722, 0.7), [x1] = at(0.8, 0.735); for (let x = x0 - 40; x < x1 + 60; x += 11) { const g2 = g.createLinearGradient(x, 0, x + 11, 0); g2.addColorStop(0, '#2b3237'); g2.addColorStop(0.45, '#a3aeb4'); g2.addColorStop(1, '#5d676e'); g.fillStyle = g2; g.globalAlpha = 0.6; g.fillRect(x, 0, 11, 446); } g.globalAlpha = 1; g.restore();
  shape([[0.772, 0.75], [0.794, 0.762], [0.797, 0.735], [0.775, 0.703]], 'rgba(20,24,28,.62)');
  // Black inner bezel with fine steps towards the grille, and a bright brow under the top edge.
  for (const [d, c] of [[0, '#23282c'], [0.012, '#171b1e'], [0.024, '#1f2428']] as const) line([[0.58, 0.662 - d], [0.63, 0.672 - d], [0.668, 0.684 - d]], c, 5); line([[0.62, 0.681], [0.66, 0.695], [0.72, 0.725], [0.795, 0.767]], '#b9c2c7', 6); line([[0.575, 0.637], [0.64, 0.643], [0.705, 0.664], [0.77, 0.7], [0.802, 0.745]], '#4a5257', 5); line([[0.575, 0.631], [0.64, 0.637], [0.705, 0.657], [0.77, 0.694]], '#0e1012', 6);
}));

export function mazdaFront(rows: Row[], body: Body) {
  const sedan = body === 'sedan', out: THREE.Object3D[] = [], add = <T extends THREE.Mesh>(m: T, shadow = false) => { m.castShadow = shadow; m.receiveShadow = false; out.push(m); return m; };
  const chrome = std('#dfe3e6', 0.13, 1), gun = new THREE.MeshPhysicalMaterial({ color: '#202327', roughness: 0.28, metalness: 0.7, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }), gloss = new THREE.MeshPhysicalMaterial({ color: '#07080a', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide }), black = std('#050607', 0.8);
  const glow = std('#ffffff', 0.4, 0, { emissive: '#f4f8ff', emissiveIntensity: 1.6 });
  const beam = std('#59656d', 0.1, 0.4, { emissive: '#4a4c4e', emissiveIntensity: 0.4 }); // the lens itself only shines when the lamps are on
  const wall = (line: number[][], depth: number, m: THREE.Material) => { const p = sample(line, true).map((q) => seen(rows, q)); p.push(p[0]); add(strip(p, [[0, 0.001], [0, -depth]], () => 1, m)); };

  // Grille, set back inside its opening.
  const shape = both(GRILLE[body]), flat = (p: THREE.Vector3): [number, number] => [((p.z + G.z) * G.px) / 2048, 1 - ((G.y0 + G.h - p.y) * G.px) / 792], mesh = std('#ffffff', 0.38, 0.35, { map: grilleArt(body) });
  wall(shape, 0.05, black); for (const s of [1, -1]) add(patch(rows, [0.7, 2.96, 0, 2.3], s, -0.034, mesh, flat, 24, 20));
  // The wing: one piece from lamp to lamp under the grille.
  const half = GRILLE[body].slice(2);
  const ring = [...sample(half.map(([z, y]) => [-z, y]), false, 12), ...sample(half.slice().reverse().map(([z, y]) => [z, y]), false, 12).slice(1)];
  const thick = (t: number) => { const e = Math.abs(t - 0.5) * 2, tip = Math.min(1, (1 - e) / 0.13); return (sedan ? 0.8 + 0.75 * e * e : 1.25 + 0.4 * e * e) * (0.12 + 0.88 * Math.sqrt(tip)); };
  add(strip(ring.map((q) => seen(rows, q)), [[-0.004, -0.034], [0.002, 0.004], [0.007, 0.011], [0.016, 0.013], [0.028, 0.009], [0.036, -0.002]], thick, sedan ? chrome : gun, -1), true);
  const plate = add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.112, 0.52), std('#111316', 0.45)), true), pf = seen(rows, [0, 0.475]); plate.position.set(pf.p.x + 0.004, 0.475, 0); plate.rotation.z = 0.05;

  // Low intake.
  wall(both(INTAKE[body]), 0.06, black); for (const s of [1, -1]) add(patch(rows, [0.1, 1.5, 0, 2.7], s, -0.05, std('#0a0b0d', 0.7), flat, 8, 16)); for (const y of [0.277, 0.297]) add(strip(sample([[-0.52, y + 0.008], [0, y - 0.006], [0.52, y + 0.008]], false, 16).map((q) => seen(rows, q)), [[0, -0.02], [0.004, -0.014], [0.008, -0.03]], () => 1, gloss));
  if (sedan) for (const s of [1, -1]) add(strip(sample([[0.555, 0.268], [0.68, 0.276], [0.775, 0.296], [0.838, 0.322]], false, 12).map(([z, y]) => seen(rows, [z * s, y])), [[-0.006, 0], [-0.003, 0.009], [0.003, 0.009], [0.006, 0]], (t) => 1.25 - t * 0.9, chrome));
  else add(strip(sample([[-0.8, 0.262], [-0.62, 0.232], [-0.3, 0.22], [0, 0.218], [0.3, 0.22], [0.62, 0.232], [0.8, 0.262]], false, 12).map((q) => seen(rows, q)), [[-0.018, 0], [-0.012, 0.014], [0.01, 0.016], [0.018, 0]], (t) => 1 - Math.abs(t - 0.5) * 1.2, std('#7c8388', 0.42, 0.5)), true);

  // Lamps.
  const inner = seen(rows, [0.52, 0.64]).p, h0 = across(inner) - 0.012, eye = (p: THREE.Vector3): [number, number] => [((across(p) - h0) * L.px) / 1024, 1 - ((L.y0 + L.h - p.y) * L.px) / 446], bowl = std('#ffffff', 0.32, 0.25, { map: lampArt(rows, body, h0) });
  const cover = new THREE.MeshPhysicalMaterial({ color: '#dfe8ee', transparent: true, opacity: 0.1, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false });
  for (const s of [1, -1]) {
    const on = (l: number[][]) => l.map(([z, y, c]) => [z * s, y, c ?? 0]), span = [2.05, 5.1, 1.4, 3.05]; wall(on(LAMP), 0.04, gloss); add(patch(rows, span, s, -0.03, bowl, eye)); add(patch(rows, span, s, -0.002, cover, eye)).renderOrder = 2;
    // Ring of light, open at the top where the brow crosses it, around a glass lens.
    const c = seen(rows, [RING.z * s, RING.y]), dir = new THREE.Vector3(1, 0.02, s * 0.42).normalize(), unit = new THREE.Group(), gap = 0.62; unit.position.copy(c.p).addScaledVector(c.n, -0.02); unit.lookAt(unit.position.clone().add(dir));
    const disc = (g: THREE.BufferGeometry, m: THREE.Material, z = 0) => { const q = new THREE.Mesh(g, m); q.position.z = z; unit.add(q); return q; };
    disc(new THREE.RingGeometry(RING.r * 0.64, RING.r, 48, 1, Math.PI / 2 + gap, Math.PI * 2 - gap * 2), glow, 0.004); disc(new THREE.CircleGeometry(RING.r * 0.66, 40), gloss); disc(new THREE.CylinderGeometry(RING.r * 0.63, RING.r * 0.5, 0.014, 32, 1, true).rotateX(Math.PI / 2), chrome, -0.002); disc(new THREE.SphereGeometry(RING.r * 0.5, 24, 16).scale(1, 1, 0.45), new THREE.MeshPhysicalMaterial({ color: '#39444c', roughness: 0.04, metalness: 0.5, clearcoat: 1 }), 0.002); disc(new THREE.CircleGeometry(RING.r * 0.24, 20), beam, 0.0165); out.push(unit);
    // Dark sill, then a bright blade running from the wing back under the lamp.
    const under = sample([[0.527, 0.628], [0.575, 0.618], [0.64, 0.622], [0.71, 0.645], [0.779, 0.685], [0.812, 0.738]], false, 12).map(([z, y]) => seen(rows, [z * s, y])); add(strip(under, [[-0.007, 0], [-0.004, 0.006], [0.004, 0.006], [0.007, 0]], (t) => 0.35 + 2.9 * Math.exp(-((t * 6.5) ** 2)) + 0.55 * (1 - t), sedan ? chrome : gun));
    add(strip(sample([[0.53, 0.665], [0.59, 0.677], [0.655, 0.7], [0.725, 0.736], [0.808, 0.779]], false, 12).map(([z, y]) => seen(rows, [z * s, y])), [[-0.0035, -0.004], [0, 0.0025], [0.0035, -0.001]], () => 1, gloss));
  }
  return { parts: out, glow: [glow, beam] };
}

/**
 * Tail lamps as real parts: an opening in the skin, a ribbed red bowl set back inside it, two rings of light standing
 * proud of the bowl, a line of light under the top edge and a smoked cover. The outline is [row, line] on the body surface.
 */
const SPAN = [15.3, 18.9, 0.45, 2.7], CORE: P3 = [-1.3, 0.7, 0];
/**
 * The sedan's lamp as Mazda's rear and side views show it, in metres: [z, y] seen from behind, or [x, y, sharp, 1] where it runs round onto the flank.
 * From the inner tip along the top to the point on the flank, then back along the bottom. Rings: [z, y, radius of the bezel].
 */
const TAIL_SEEN = [[0.335, 0.945, 1], [0.5, 0.965], [0.68, 0.97], [-2.05, 0.972, 0, 1], [-1.79, 0.94, 1, 1], [-1.91, 0.9, 0, 1], [-2.08, 0.857, 0, 1], [0.7, 0.856], [0.5, 0.862], [0.35, 0.908, 1]], RINGS_SEEN = [[0.522, 0.916, 0.047], [0.678, 0.922, 0.053]];
const backs = new WeakMap<Row[], number[][]>();
/** Where on the back of the body such points lie, as [u, v, sharp]. */
function back(rows: Row[], pts: number[][]) {
  let g = backs.get(rows); if (!g) { g = []; for (let u = 14; u <= rows.length - 1; u += 0.03) for (let v = 0; v <= 3.2; v += 0.03) g.push([u, v, ...surface(rows, u, v)]); backs.set(rows, g); }
  return pts.map(([a, y, c, flank]) => { let best = g![0], d = 9; for (const q of g!) { if (flank ? q[1] < 2 : q[0] < 16.5 || q[1] > 2.7) continue; const e = (q[flank ? 2 : 4] - a) ** 2 + (q[3] - y) ** 2; if (e < d) { d = e; best = q; } } return [best[0], best[1], c ?? 0]; });
}
const tails = new WeakMap<Row[], number[][]>(), tailOf = (rows: Row[]) => { let t = tails.get(rows); if (!t) tails.set(rows, (t = back(rows, TAIL_SEEN))); return t; };
const tailLine = (rows: Row[]) => sample(tailOf(rows), true, 8);
export function tailOpenings(k: Sheet) { const line = tailLine(k.rows).map(([u, v]) => [u, v, 1]), g = k.g, views = ['rear', 'side'] as ('rear' | 'side')[]; g.globalCompositeOperation = 'destination-out'; k.wrap(g, line, '#000', views); g.globalCompositeOperation = 'source-over'; k.wrap(g, line, '', views, ['#070203', 5]); }
const TW = 1024, TH = 512, onArt = (u: number, v: number): [number, number] => [((v - SPAN[2]) / (SPAN[3] - SPAN[2])) * TW, ((u - SPAN[0]) / (SPAN[1] - SPAN[0])) * TH];
const tailArt = (rows: Row[], kind: 'bowl' | 'glow' | 'mask') => once('tail-' + kind, () => { const TAIL = tailOf(rows), t = canvas(TW, TH, (g) => {
  const trace = (pts: number[][]) => { g.beginPath(); pts.forEach(([u, v], i) => { const [x, y] = onArt(u, v); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); }, edge = sample(TAIL.slice(0, 5).map(([u, v]) => [u + 0.11, v + 0.03]), false, 10);
  g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH); if (kind === 'mask') { trace(tailLine(rows)); g.fillStyle = '#fff'; g.fill(); return; }
  if (kind === 'bowl') { g.fillStyle = '#35060a'; g.fillRect(0, 0, TW, TH); for (let y = 0; y < TH; y += 7) { g.fillStyle = y % 14 ? '#a3141d' : '#2a0508'; g.fillRect(0, y, TW, 3); } }
  trace(edge); g.lineCap = 'round'; g.lineWidth = 11; g.strokeStyle = kind === 'bowl' ? '#ff4038' : '#fff'; g.stroke();
}); if (kind !== 'bowl') t.colorSpace = THREE.NoColorSpace; return t; });

export function mazdaTail(rows: Row[]) {
  const out: THREE.Object3D[] = [], uv = (_: THREE.Vector3, u: number, v: number): [number, number] => { const [x, y] = onArt(u, v); return [x / TW, 1 - y / TH]; };
  const red = { emissive: '#ff1a12', emissiveIntensity: 0.4 }, bowl = std('#ffffff', 0.3, 0.3, { map: tailArt(rows, 'bowl'), emissiveMap: tailArt(rows, 'glow'), ...red }), ring = std('#8f0c10', 0.4, 0, red), gloss = new THREE.MeshPhysicalMaterial({ color: '#0a0405', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide });
  const cover = new THREE.MeshPhysicalMaterial({ color: '#3d0509', transparent: true, opacity: 0.3, alphaMap: tailArt(rows, 'mask'), alphaTest: 0.15, roughness: 0.08, specularIntensity: 0.6, envMapIntensity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [1, -1]) {
    out.push(patch(rows, SPAN, s, -0.026, bowl, uv, 30, 30, CORE)); const lens = patch(rows, SPAN, s, 0.0006, cover, uv, 30, 30, CORE); lens.renderOrder = 2; out.push(lens);
    const rim = tailLine(rows).map(([u, v]) => frame(rows, u, v, s, CORE)); rim.push(rim[0]); out.push(strip(rim, [[0, 0.001], [0, -0.028]], () => 1, gloss));
    for (const [z, y, r] of RINGS_SEEN) { const [[u, v]] = back(rows, [[z, y]]), f = frame(rows, u, v, s, CORE), unit = new THREE.Group(); unit.scale.setScalar(r / 0.0475); unit.position.copy(f.p).addScaledVector(f.n, -0.016); unit.lookAt(unit.position.clone().add(f.n));
      const add = (g: THREE.BufferGeometry, m: THREE.Material, z = 0) => { const q = new THREE.Mesh(g, m); q.position.z = z; unit.add(q); };
      add(new THREE.TorusGeometry(0.041, 0.0065, 10, 40), gloss, 0.004); add(new THREE.TorusGeometry(0.031, 0.006, 10, 40), ring, 0.003); add(new THREE.CircleGeometry(0.027, 32), gloss, -0.004); add(new THREE.SphereGeometry(0.013, 16, 10).scale(1, 1, 0.5), std('#5a0c12', 0.1, 0.4), -0.002); out.push(unit); }
  }
  return { parts: out, stop: [bowl, ring] };
}
