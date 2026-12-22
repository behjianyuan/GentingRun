import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './textures';

/**
 * First World Hotel and Plaza, modelled on photographs: two curved towers painted with fans of colour that spread
 * upwards from the middle, lime lift shafts with little striped roofs, and a plaza covered in striped vaults.
 * The outlines are the mapped buildings; the painting follows distance along the wall.
 */
type Pt = [number, number];
type Lit = (map: THREE.Texture, glow: THREE.Texture) => THREE.Material;
const ROOF = 1812, PLAZA = 1728;
const RED = '#d8232f', ORANGE = '#ee7a22', YELLOW = '#f6d529', GREEN = '#0d5f4c', NAVY = '#2b3f9e', BLUE = '#1f62c4', PURPLE = '#6d3fa0', LIME = '#8fcb3a', MINT = '#149a72', PEACH = '#eeb068', SKY = '#5aa9e6', CREAM = '#f3e2b4';

/** Outer edges of the colours in a fan: half width at height t = a + b * t^p, as a share of the panel. */
const EDGE = [[0.045, 0.17, 1.1], [0.06, 0.75, 1.5], [0.2, 0.75, 1.65], [0.31, 0.75, 1.8]];
interface Part { from: number; to: number; kind: 'fan' | 'vee' | 'shaft'; mid?: string; left?: string[]; right?: string[] }

/** Along each wall in metres from the first corner. "left" and "right" are as seen by someone facing the wall. */
const EAST: Part[] = [
  { from: 39, to: 58, kind: 'fan', mid: YELLOW, left: [YELLOW, BLUE, RED, RED], right: [YELLOW, BLUE, RED, RED] }, { from: 58, to: 74, kind: 'shaft' },
  { from: 74, to: 172, kind: 'fan', mid: GREEN, left: [ORANGE, NAVY, RED, PURPLE], right: [YELLOW, BLUE, RED, RED] }, { from: 172, to: 188, kind: 'shaft' },
  { from: 188, to: 247, kind: 'fan', mid: GREEN, left: [YELLOW, BLUE, YELLOW, RED], right: [ORANGE, NAVY, RED, PURPLE] }, { from: 247, to: 296, kind: 'vee' },
  { from: 296, to: 404, kind: 'fan', mid: MINT, left: [YELLOW, BLUE, YELLOW, BLUE], right: [ORANGE, NAVY, ORANGE, RED] }, { from: 0, to: 39, kind: 'fan', mid: GREEN, left: [YELLOW, BLUE, RED, PURPLE], right: [ORANGE, NAVY, RED, PURPLE] },
];
const WEST: Part[] = [
  { from: 0, to: 41, kind: 'fan', mid: GREEN, left: [ORANGE, NAVY, RED, PURPLE], right: [YELLOW, BLUE, YELLOW, RED] }, { from: 41, to: 51.5, kind: 'fan', mid: YELLOW, left: [YELLOW, BLUE, YELLOW, RED], right: [YELLOW, BLUE, YELLOW, RED] }, { from: 51.5, to: 61, kind: 'shaft' },
  { from: 61, to: 135, kind: 'fan', mid: GREEN, left: [YELLOW, BLUE, YELLOW, RED], right: [RED, NAVY, RED, PURPLE] }, { from: 135, to: 157, kind: 'shaft' },
  { from: 157, to: 197, kind: 'fan', mid: GREEN, left: [RED, NAVY, PURPLE, PURPLE], right: [YELLOW, BLUE, YELLOW, RED] }, { from: 197, to: 268, kind: 'vee' },
  { from: 268, to: 351, kind: 'fan', mid: MINT, left: [YELLOW, BLUE, YELLOW, BLUE], right: [ORANGE, NAVY, ORANGE, RED] },
];

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const texture = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const length = (p: Pt[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);

/** Paints a whole tower as one strip; flip is set when distance along the wall runs right to left for the viewer. */
function paint(parts: Part[], len: number, high: number, flip: boolean, wide: number, seed: number) {
  const W = wide, H = wide / 4, [c, g] = canvas(W, H), [e, k] = canvas(W / 2, H / 2), r = rng(seed), X = (s: number) => (s / len) * W, Y = (m: number) => H - (m / high) * H, base = high - (ROOF - PLAZA) - 2, tall = high - base;
  for (const p of parts) {
    const w = p.to - p.from, cx = (p.from + p.to) / 2; g.save(); g.beginPath(); g.rect(X(p.from) - 0.5, 0, X(w) + 1, H); g.clip();
    const half = (sign: number, colours: string[], mid: string) => {
      const s = flip ? -sign : sign; g.fillStyle = colours[3]; g.fillRect(s > 0 ? X(cx) : X(p.from) - 1, 0, X(w / 2) + 1, H);
      for (let i = 3; i >= 0; i--) { const [a, b, q] = EDGE[i]; g.fillStyle = i ? colours[i - 1] : mid; g.beginPath(); g.moveTo(X(cx), H); for (let j = 0; j <= 30; j++) { const t = j / 30; g.lineTo(X(cx + s * w * (a + b * t ** q)), Y(j ? base + t * tall : 0)); } g.lineTo(X(cx), 0); g.fill(); }
    };
    if (p.kind === 'fan') { half(-1, p.left!, p.mid!); half(1, p.right!, p.mid!); }
    else if (p.kind === 'vee') { // the flatter block at the back: nested triangles pointing down
      g.fillStyle = BLUE; g.fillRect(X(p.from) - 1, 0, X(w) + 2, H); const tri = (a: number, b: number, y: number, m: number, col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(X(cx + a * w), 0); g.lineTo(X(cx + b * w), 0); g.lineTo(X(cx + m * w), Y(base + y * tall)); g.fill(); }; const f = flip ? -1 : 1;
      tri(-0.75, 0.75, 0.02, 0.02 * f, YELLOW); g.fillStyle = PEACH; g.beginPath(); g.moveTo(X(cx - 0.75 * w * f), 0); g.lineTo(X(cx), 0); g.lineTo(X(cx + 0.02 * w * f), Y(base + 0.02 * tall)); g.fill(); tri(-0.3, 0.32, 0.5, 0, '#12897f');
    } else { g.fillStyle = LIME; g.fillRect(X(p.from) - 1, 0, X(w) + 2, H); }
    g.restore();
  }
  // At night the painted walls are faintly lit from the street.
  k.filter = 'brightness(.24)'; k.drawImage(c, 0, 0, W / 2, H / 2); k.filter = 'none';
  const floor = 2.95, px = W / len, py = H / high;
  for (const p of parts) {
    const w = p.to - p.from, shaft = p.kind === 'shaft', n = shaft ? 1 : Math.max(2, Math.round(w / 3.5)), d = w / n;
    for (let y = high - 4.2; y > 4; y -= floor) for (let i = 0; i < n; i++) {
      const ww = shaft ? 1.7 : d * 0.62, wh = shaft ? 0.9 : 1.75, x = X(p.from + (i + 0.5) * d) - (ww * px) / 2, q = Y(y); if (shaft && Math.round(y / floor) % 2) continue;
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x - 0.7, q - 0.7, ww * px + 1.4, wh * py + 1.4); g.fillStyle = `hsl(212 ${16 + r() * 14}% ${15 + r() * 13}%)`; g.fillRect(x, q, ww * px, wh * py); g.fillStyle = 'rgba(230,236,240,.55)'; g.fillRect(x + (ww * px) / 2 - 0.5, q, 1, wh * py);
      if (!shaft && r() < 0.42) { k.fillStyle = `hsl(${34 + r() * 16} ${50 + r() * 30}% ${48 + r() * 32}%)`; k.fillRect(x / 2, q / 2, (ww * px) / 2, (wh * py) / 2); }
    }
  }
  g.fillStyle = 'rgba(0,0,0,.16)'; for (const p of parts) g.fillRect(X(p.from) - 1, 0, 2, H);
  return [texture(c), texture(e)] as const;
}

export class FirstWorld {
  readonly root = new THREE.Group();
  constructor(east: Pt[], west: Pt[], plaza: Pt[], ground: (x: number, z: number) => number, lit: Lit, low: boolean) {
    this.tower(east, EAST, true, ground, lit, low ? 2048 : 4096, 3); this.tower(west, WEST, false, ground, lit, low ? 2048 : 4096, 8); this.plaza(plaza, ground, lit);
  }
  private add(g: THREE.BufferGeometry, m: THREE.Material) { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; this.root.add(q); return q; }

  private tower(p: Pt[], parts: Part[], flip: boolean, ground: (x: number, z: number) => number, lit: Lit, wide: number, seed: number) {
    const lo = Math.min(...p.map(([x, z]) => ground(x, z))) - 3, high = ROOF - lo, len = length(p), n = p.length, pos: number[] = [], uv: number[] = [], ix: number[] = []; let s = 0; const corner: number[] = [];
    p.forEach((a, i) => { corner.push(s); const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = pos.length / 3; pos.push(a[0], lo, a[1], b[0], lo, b[1], b[0], ROOF, b[1], a[0], ROOF, a[1]); uv.push(s / len, 0, (s + l) / len, 0, (s + l) / len, 1, s / len, 1); ix.push(...(flip ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3])); s += l; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const area = p.reduce((t, a, i) => { const b = p[(i + 1) % n]; return t + a[0] * b[1] - b[0] * a[1]; }, 0); if ((area > 0) === flip) { /* outward already */ } else { const q = g.index!; for (let i = 0; i < q.count; i += 3) { const a = q.getX(i + 1); q.setX(i + 1, q.getX(i + 2)); q.setX(i + 2, a); } g.computeVertexNormals(); }
    this.add(g, lit(...paint(parts, len, high, flip, wide, seed)));
    const roof = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, ROOF - 0.6, 0), flat = (c: string) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }); this.add(roof, flat('#b9bdae'));
    /** Point on the wall at a distance along it, with the direction along and the direction outwards. */
    const at = (q: number) => { let i = n - 1; while (i && corner[i] > q) i--; const a = p[i], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, o = area > 0 ? 1 : -1; return { x: a[0] + dx * (q - corner[i]), z: a[1] + dz * (q - corner[i]), dx, dz, nx: dz * o, nz: -dx * o }; };
    const lime: THREE.BufferGeometry[] = [], caps: THREE.BufferGeometry[] = [], green: THREE.BufferGeometry[] = [], cap = (x: number, z: number, y: number, r: number, a: number) => { const c = new THREE.ConeGeometry(r, r * 0.75, 8, 1).toNonIndexed(), col = new Float32Array(c.attributes.position.count * 3), C = new THREE.Color(); for (let i = 0; i < c.attributes.position.count; i++) { C.set([RED, CREAM, NAVY, CREAM][Math.floor(i / 3) % 4]); col.set([C.r, C.g, C.b], i * 3); } c.setAttribute('color', new THREE.BufferAttribute(col, 3)); caps.push(c.rotateY(a).translate(x, y + r * 0.37, z)); };
    // Lift shafts stand proud of the wall and rise above the roof. The back has a pair too.
    const back = parts.filter((q) => q.kind === 'fan' && q.mid === MINT).flatMap((q) => [q.from + (q.to - q.from) * 0.12, q.to - (q.to - q.from) * 0.12]).map((q) => [q, 9]);
    for (const [mid, w] of [...parts.filter((q) => q.kind === 'shaft').map((q) => [(q.from + q.to) / 2, Math.min(13, q.to - q.from - 1.5)]), ...back]) {
      const q = at(mid), deep = 9, x = q.x - q.nx * (deep / 2 - 1.6), z = q.z - q.nz * (deep / 2 - 1.6), a = -Math.atan2(q.dz, q.dx), top = ROOF + 7.5; lime.push(new THREE.BoxGeometry(w, top - lo, deep).rotateY(a).translate(x, (top + lo) / 2, z), new THREE.BoxGeometry(w + 1.2, 0.8, deep + 1.2).rotateY(a).translate(x, top - 1.4, z)); cap(x, z, top, 5.2, a + Math.PI / 8);
    }
    // A shallow green arch crowns the middle of each fan.
    for (const q of parts.filter((k) => k.kind === 'fan' && k.to - k.from > 60)) { const w = (q.to - q.from) * 0.4, c = (q.from + q.to) / 2, N = 16, P: number[] = [], I: number[] = []; for (let i = 0; i <= N; i++) { const t = i / N, m = at(c - w / 2 + t * w), y = ROOF + 1 + 3.6 * Math.sin(t * Math.PI); for (const d of [0.15, -1.4]) P.push(m.x + m.nx * d, ROOF - 0.7, m.z + m.nz * d, m.x + m.nx * d, y, m.z + m.nz * d); if (i < N) { const k = i * 4; I.push(k, k + 4, k + 5, k, k + 5, k + 1, k + 2, k + 7, k + 6, k + 2, k + 3, k + 7, k + 1, k + 5, k + 7, k + 1, k + 7, k + 3); } } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); green.push(b); }
    this.add(mergeGeometries(lime), flat(LIME)); this.add(mergeGeometries(caps), new THREE.MeshLambertMaterial({ vertexColors: true })); if (green.length) this.add(mergeGeometries(green), flat('#14705a'));
  }

  private plaza(p: Pt[], ground: (x: number, z: number) => number, lit: Lit) {
    const lo = Math.min(...p.map(([x, z]) => ground(x, z))) - 3, h = PLAZA - lo, g = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, lo, 0), uv = g.attributes.uv, ps = g.attributes.position, nm = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (Math.abs(nm.getX(i)) > Math.abs(nm.getZ(i)) ? ps.getZ(i) : ps.getX(i)) / 48, (ps.getY(i) - lo) / h);
    // Walls: nested rainbow arches above glazing.
    const [c, k] = canvas(512, 256), [e, q] = canvas(512, 256); k.fillStyle = '#3c7fcb'; k.fillRect(0, 0, 512, 256); for (const x of [0, 256, 512]) [NAVY, RED, ORANGE, YELLOW, '#2f9a4d'].forEach((col, i) => { k.fillStyle = col; k.beginPath(); k.ellipse(x, 168, 128 - i * 22, 128 - i * 24, 0, Math.PI, 0); k.fill(); }); k.fillStyle = '#e9eef0'; k.fillRect(0, 168, 512, 88); k.fillStyle = '#28435e'; for (let i = 0; i < 16; i++) k.fillRect(i * 32 + 3, 176, 26, 34); for (let i = 0; i < 16; i++) k.fillRect(i * 32 + 3, 216, 26, 34);
    q.filter = 'brightness(.14)'; q.drawImage(c, 0, 0); q.filter = 'none'; q.fillStyle = '#c9b27c'; for (let i = 0; i < 16; i++) if (i % 3) q.fillRect(i * 32 + 3, 216, 26, 34);
    const map = texture(c), glow = texture(e); map.wrapS = glow.wrapS = THREE.RepeatWrapping; this.root.add(Object.assign(new THREE.Mesh(g, [new THREE.MeshLambertMaterial({ color: '#4f93d6' }), lit(map, glow)]), { castShadow: true, receiveShadow: true }));
    /** Local grid: a runs along the towers, b away from them. */
    const at = (a: number, b: number) => [1616 + a * 0.906 - b * 0.423, -3917 + a * 0.423 + b * 0.906];
    const P: number[] = [], K: number[] = [], C = new THREE.Color();
    /** A shallow vault striped in bands of colour; bands run across "a" unless turned. */
    const vault = (a0: number, a1: number, b0: number, b1: number, rise: number, base: number, colours: string[], turned = false) => {
      const N = colours.length * 4, f = (t: number, s: number) => { const [x, z] = turned ? at(a0 + (a1 - a0) * s, b0 + (b1 - b0) * t) : at(a0 + (a1 - a0) * t, b0 + (b1 - b0) * s); return [x, PLAZA + base + rise * Math.sin(Math.PI * (0.12 + 0.76 * t)), z]; }, quad = (u: number[], v: number[], w: number[], y: number[], col: string) => { C.set(col); P.push(...u, ...v, ...w, ...u, ...w, ...y); for (let i = 0; i < 6; i++) K.push(C.r, C.g, C.b); }, down = (u: number[]) => [u[0], PLAZA - 0.5, u[2]];
      for (let i = 0; i < N; i++) { const t = i / N, d = (i + 1) / N, col = colours[Math.floor(i / 4)], A = f(t, 0), B = f(d, 0), D = f(d, 1), E = f(t, 1); quad(A, E, D, B, col); quad(down(A), A, B, down(B), col); quad(down(E), down(D), D, E, col); }
      quad(down(f(0, 0)), down(f(0, 1)), f(0, 1), f(0, 0), SKY); quad(down(f(1, 0)), f(1, 0), f(1, 1), down(f(1, 1)), SKY);
    };
    // Bands carry on from one vault to the next, as on the real roof.
    const band = [NAVY, RED, CREAM, YELLOW, '#2f9a4d', '#e9eef0', BLUE, NAVY, RED, SKY, BLUE]; vault(2, 116, 4, 27, 3, 3, band); vault(54, 116, 27.5, 50, 2.2, 1.8, [SKY, SKY, NAVY, RED, SKY, SKY]); vault(54, 116, 50.5, 73.5, 2.2, 0.6, [SKY, RED, RED, SKY, NAVY, RED]);
    vault(-22, 53, 27.5, 50, 2.4, 2.4, [CREAM, YELLOW, YELLOW, '#8ccf3f'], true); vault(-20, 47, 50.5, 73.5, 2.4, 1.4, [CREAM, YELLOW, '#2f9a4d', '#2f9a4d'], true); vault(8, 46, 74, 96, 2.2, 0.6, [YELLOW, '#2f9a4d', '#27883f'], true);
    vault(-82, -26, 38, 84, 8, 2.5, [NAVY, SKY, SKY, RED, CREAM, YELLOW, '#2f9a4d', NAVY], true); vault(-78, -30, 22, 36, 4, 5, [RED, NAVY, BLUE, RED]);
    const v = new THREE.BufferGeometry(); v.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); v.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); v.computeVertexNormals(); this.add(v, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  }
}

/** The white hotel across the plaza carries an open red globe on a round drum. */
export function redGlobe(x: number, y: number, z: number) {
  const g = new THREE.Group(), white = new THREE.MeshLambertMaterial({ color: '#f3f3ef' }), red = new THREE.MeshLambertMaterial({ color: '#d3202c', emissive: '#d3202c', emissiveIntensity: 0.25 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(13, 14, 6, 40).translate(0, 3, 0), white), new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 4, 40).translate(0, 8, 0), white));
  for (let i = 0; i < 4; i++) g.add(new THREE.Mesh(new THREE.TorusGeometry(7, 0.6, 8, 36).rotateY((i / 4) * Math.PI).translate(0, 17, 0), red)); for (const h of [-3.6, 0, 3.6]) g.add(new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(49 - h * h), 0.6, 8, 36).rotateX(Math.PI / 2).translate(0, 17 + h, 0), red));
  g.position.set(x, y, z); return g;
}
