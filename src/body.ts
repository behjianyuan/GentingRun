import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CarSpec, tyreRadius } from './cars';

/**
 * Smooth car bodies. A body is one continuous surface through six lines that run from the front bumper
 * over the roof to the back bumper: centre, roof edge, belt, waist, lower door, sill.
 * Each row is one cross-section, giving [x, y, z] for every line in metres. +x is forwards.
 */
export type P3 = [number, number, number]; export type Row = P3[]; export type View = 'side' | 'top' | 'nose' | 'rear';
export interface Design {
  key: string; rows: Row[]; /** Row where the back of the car begins. */ tail: number; tailX: number; noseX: number; arch: number;
  paint: (sheet: Sheet, rows: Row[]) => void; rim: 'ten' | 'tenDark' | 'tenEven' | 'tenGrey' | 'civicVee' | 'civicWye' | 'blade' | 'seven' | 'twin' | 'split' | 'loop' | 'star' | 'forge' | 'protonVee' | 'cityBlade'; handles: { x: number; y: number; z: number }[]; mirror: P3; trim: 'paint' | 'black'; pipes: number; /** Exhaust on the right only. */ onePipe?: boolean; fin: P3; spoiler?: P3[]; /** Tops of the front wings are painted from above, for bodies whose bonnet edge runs along them. */ wings?: boolean; /** Separate three-dimensional parts, and those that light up with the lamps. */ parts?: () => { parts: THREE.Object3D[]; glow: THREE.MeshStandardMaterial[]; /** Lit with the brake lamps. */ stop?: THREE.MeshStandardMaterial[] };
}

/** Smooth curve through points, spaced by distance so that uneven spacing never bulges. */
function curve(p: P3[], t: number, start?: P3, sharp?: Record<number, number>): P3 {
  const n = p.length, i = Math.min(n - 2, Math.max(0, Math.floor(t))), u = t - i, a = p[i], b = p[i + 1], len = (q: P3, r: P3) => Math.sqrt(Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2])) || 1e-4;
  const o = p[i - 1] ?? (i === 0 ? start : undefined), e = p[i + 2], h = len(a, b), h0 = o ? len(o, a) : h, h1 = e ? len(b, e) : h, out: P3 = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const d = (b[k] - a[k]) / h; let ma = o ? (((a[k] - o[k]) / h0) * h + d * h0) / (h + h0) : d; let mb = e ? (d * h1 + ((e[k] - b[k]) / h1) * h) / (h + h1) : d; const u2 = u * u, u3 = u2 * u; if (sharp) { ma += (d - ma) * (sharp[i] ?? 0); mb += (d - mb) * (sharp[i + 1] ?? 0); } // a sharp point bends instead of flowing through
    out[k] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * ma + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * mb;
  }
  return out;
}

/** Pressed edges every body shares: the bonnet's leading edge, the foot of the windscreen, and the lip above the tail. */
const creases = (rows: Row[]) => ({ 3: 0.65, 7: 0.7, 9: 0.3, [rows.length - 6]: 0.75 }) as Record<number, number>;
/** Raised lines pressed into a bonnet, added on top of the smooth surface. */
export const ridges = new WeakMap<Row[], (p: P3, u: number) => void>();
const bump = (t: number) => Math.exp(-t * t), ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/**
 * Shape pressed into the flanks of every body: a swell along the shoulder, a hollow through the doors that bends the reflection,
 * sills tucked under, lips round the wheel arches and a haunch over the back wheel. k scales the heights for a taller body.
 */
export function flanks(p: P3, ax: number, hub: number, arch: number, nose: number, tail: number, k = 1) {
  const [x, y, z] = p, Y = y / k; if (z < 0.6 || Y > 1.0) return;
  const side = ease(0.6, 0.78, z) * ease(tail + 0.23, tail + 0.58, x) * (1 - ease(nose - 0.53, nose - 0.18, x)), doors = ease(-ax + 0.31, -ax + 0.66, x) * (1 - ease(ax - 0.66, ax - 0.31, x));
  let d = 0.011 * bump((Y - 0.87) / 0.08) * (0.55 + 0.45 * ease(-0.6, 0.9, x)) - 0.02 * bump((Y - 0.6) / 0.16) * doors - 0.04 * (1 - ease(0.2, 0.4, y)) * doors + 0.014 * bump((x + ax) / 0.5) * bump((Y - 0.8) / 0.15);
  for (const a of [ax, -ax]) d += 0.015 * bump((Math.hypot(x - a, y - hub) - arch - 0.046) / 0.055) * ease(hub - 0.03, hub + 0.09, y);
  p[2] += d * side;
}
/** Point on the surface: u counts rows from the front, v counts lines from the centre. */
export function surface(rows: Row[], u: number, v: number): P3 {
  const sharp = creases(rows), line = Array.from({ length: 6 }, (_, k) => curve(rows.map((r) => r[k]), u, undefined, sharp)), m = line[1], p = curve(line, v, [m[0], m[1], -m[2]]); ridges.get(rows)?.(p, u); return p;
}

// The skin is painted from four views on one sheet, so every edge stays crisp however smooth the surface.
const PX = 400, SIZE = 2048, SIDE = { x: 1020, y: 700 }, TOP = { x: 1020, y: 745 }, NOSE = { x: 374, y: 1990 }, REAR = { x: 1124, y: 1990 };
const place = (view: View, [x, y, z]: P3): [number, number] => view === 'side' ? [SIDE.x + x * PX, SIDE.y - y * PX] : view === 'top' ? [TOP.x + x * PX, TOP.y + Math.abs(z) * PX] : view === 'nose' ? [NOSE.x + z * PX, NOSE.y - y * PX] : [REAR.x - z * PX, REAR.y - y * PX];
type Ctx = CanvasRenderingContext2D;
/** Paint, lamp glow and gloss for one body. Outlines are smooth; a third value of 1 marks a sharp corner. */
export class Sheet {
  readonly g: Ctx; readonly e: Ctx; readonly gloss: Ctx; /** Where the skin is glass, when the windows are real openings. */ readonly mask: Ctx;
  constructor(readonly rows: Row[], readonly hex: string) { const make = (c: string) => { const k = document.createElement('canvas'); k.width = k.height = SIZE; const g = k.getContext('2d')!; g.fillStyle = c; g.fillRect(0, 0, SIZE, SIZE); return g; }; this.g = make(hex); this.e = make('#000'); this.gloss = make('#ff4c50'); this.mask = make('#000'); }
  path(c: Ctx, pts: number[][], closed: boolean) {
    const n = pts.length; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const at = (j: number) => closed ? pts[(j + n) % n] : pts[Math.min(n - 1, Math.max(0, j))], p = at(i), q = at(i + 1), o = p[2] ? p : at(i - 1), r = q[2] ? q : at(i + 2); c.bezierCurveTo(p[0] + (q[0] - o[0]) / 6, p[1] + (q[1] - o[1]) / 6, q[0] - (r[0] - p[0]) / 6, q[1] - (r[1] - p[1]) / 6, q[0], q[1]); }
    if (closed) c.closePath();
  }
  /** Set while a body shaped from another one is painted with that donor's artwork: takes the donor's coordinates to this body's. */
  warp?: (p: P3) => P3; /** The donor then leaves out its own face and tail, */ plain = false; /** Or leaves out everything but them, for a body that draws its own sides. */ faceOnly = false; /** and, for a body without it, its black cladding. */ bare = false;
  at(view: View, a: number, b: number) { let p: P3 = view === 'side' ? [a, b, 0] : view === 'top' ? [a, 9, b] : [view === 'nose' ? 9 : -9, b, a]; if (this.warp) p = this.warp(p); return place(view, p); }
  /** Shapes that reach the centre line of the top view run a little past it, so no bare paint shows along the join. */
  private pts(view: View, p: number[][]) { return p.map((q) => { const [x, y] = this.at(view, q[0], q[1]); return [x, view === 'top' && !q[1] ? y - 14 : y, q[2] ?? 0]; }); }
  fill = (c: Ctx, view: View, p: number[][], style: string, line?: [string, number]) => { this.path(c, this.pts(view, p), true); c.fillStyle = style; c.fill(); if (line) { c.strokeStyle = line[0]; c.lineWidth = line[1]; c.stroke(); } };
  stroke = (view: View, p: number[][], style: string, w: number, c = this.g) => { this.path(c, this.pts(view, p), false); c.strokeStyle = style; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); };
  /** Window glass: dark and very glossy. */
  glass = (view: View, p: number[][], line?: [string, number]) => {
    // A real opening: the pane is cut out of the paint, keeping its frame, and marked on the glass sheet instead.
    const g = this.g; g.globalCompositeOperation = 'destination-out'; this.fill(g, view, p, '#000'); g.globalCompositeOperation = 'source-over'; if (line) { this.path(g, this.pts(view, p), true); g.strokeStyle = line[0]; g.lineWidth = line[1]; g.stroke(); } this.fill(this.mask, view, p, '#fff');
  };
  /** The same outline on the surface itself, drawn into every view it can be seen from. */
  wrap = (c: Ctx, uv: number[][], style: string, views: View[], line?: [string, number], open = false) => { for (const view of views) for (const s of view === 'side' ? [1] : [1, -1]) { this.path(c, uv.map(([u, v, k]) => { const p = surface(this.rows, u, v); return [...place(view, [p[0], p[1], p[2] * s]), k ?? 0]; }), !open); if (style) { c.fillStyle = style; c.fill(); } if (line) { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = line[0]; c.lineWidth = line[1]; c.stroke(); } } };
  /** Outlines of tail lamps set back into the body, as fine [u, v] lines on the surface. */
  readonly lamps: number[][][] = [];
  /** Sets a lamp back into the body. The outline is [u, v] on the surface; whatever is painted inside it ends up on the floor of the recess. */
  lamp = (uv: number[][]) => { const n = uv.length, out: number[][] = []; for (let i = 0; i < n; i++) { const at = (j: number) => uv[(j + n) % n], p = at(i), q = at(i + 1), o = p[2] ? p : at(i - 1), r = q[2] ? q : at(i + 2); for (let s = 0; s < 8; s++) { const t = s / 8, a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), e = t ** 3; out.push([0, 1].map((k) => a * p[k] + b * (p[k] + (q[k] - o[k]) / 6) + c * (q[k] - (r[k] - p[k]) / 6) + e * q[k]).concat(1)); } } this.lamps.push(out); };
  /** The same for an outline drawn as it is seen: [z, y] in the rear view, or [x, y, sharp, 1] where it runs round onto the flank. from is the row where the back of the car begins. */
  lampSeen = (pts: number[][], from: number) => this.lamp(this.seen(pts, from));
  /** Raised light bars and rings standing on the floor of a lamp recess: a line of [u, v] and a thickness, or a centre and a radius, in metres. */
  readonly bars: { line: number[][]; r: number }[] = []; readonly rings: number[][] = [];
  bar = (line: number[][], r = 0.008) => { this.bars.push({ line, r }); };
  ring = (u: number, v: number, r: number) => { this.rings.push([u, v, r]); };
  /** [u, v] for points given as they are seen, as lampSeen takes them. */
  seen = (pts: number[][], from: number) => { const grid: number[][] = []; for (let u = from - 2; u <= this.rows.length - 1; u += 0.04) for (let v = 0; v <= 3.4; v += 0.04) grid.push([u, v, ...surface(this.rows, u, v)]); return pts.map(([a, y, c, flank]) => { if (this.warp) { const q = this.warp(flank ? [a, y, 0] : [-9, y, a]); a = q[flank ? 0 : 2]; y = q[1]; } let best = grid[0], d = 9; for (const q of grid) { if (flank ? q[1] < 2 : q[0] < from || q[1] > 2.7) continue; const e = (q[flank ? 2 : 4] - a) ** 2 + (q[3] - y) ** 2; if (e < d) { d = e; best = q; } } return [best[0], best[1], c ?? 0]; }); };
  /** Unpainted black plastic: dull, without lacquer. */
  matt = (view: View, p: number[][]) => { if (this.bare) return; this.fill(this.g, view, p, '#131517'); this.fill(this.gloss, view, p, '#24b400'); };
  /** Plastic surrounds around all four wheels. */
  surround(ax: number, y: number, r: number) { if (this.warp) return; for (const s of [1, -1]) { const [px, py] = this.at('side', s * ax, y); for (const [c, q] of [[this.g, '#131517'], [this.gloss, '#24b400']] as const) { c.fillStyle = q; c.beginPath(); c.arc(px, py, r * PX, 0, 7); c.fill(); } } }
  /** Both sides of a point on the surface, in one view. */
  dots(view: View, u: number, v: number) { const p = surface(this.rows, u, v); return [1, -1].map((s) => place(view, [p[0], p[1], p[2] * s])); }
  /** Hexagon mesh clipped to an outline. */
  mesh(view: View, p: number[][], dx: number, dy: number, color: string) { const g = this.g; g.save(); this.path(g, this.pts(view, p), true); g.clip(); g.strokeStyle = color; g.lineWidth = 2; const w = dx * PX, h = dy * PX; for (let j = 0; j < 40; j++) for (let i = -20; i < 21; i++) { const [cx, cy] = this.at(view, 0, 0.9), x = cx + i * w + (j % 2) * w * 0.5, y = cy + j * h; g.beginPath(); g.moveTo(x - w * 0.5, y); g.lineTo(x - w * 0.22, y + h * 0.8); g.lineTo(x + w * 0.22, y + h * 0.8); g.lineTo(x + w * 0.5, y); g.stroke(); } g.restore(); }
  /** Cuts an opening through the skin where it faces forwards or sideways. */
  cut(p: P3[]) { const g = this.g; g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const view of ['nose', 'side'] as const) { if (view === 'side' && p.some((q) => Math.abs(q[2]) < 0.5)) continue; g.beginPath(); p.forEach((q, i) => { const [x, y] = place(view, q); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.fill(); } g.globalCompositeOperation = 'source-over'; }
  /** Wheel arches are cut right out of the skin. */
  arches(ax: number, y: number, r: number) { const g = this.g; for (const s of [1, -1]) { const [px, py] = this.at('side', s * ax, y); for (const [q, w, c] of [[0.02, 16, 'rgba(0,0,0,.10)'], [0.008, 8, 'rgba(0,0,0,.28)'], [0.034, 3, 'rgba(255,255,255,.12)']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(px, py, (r + q) * PX, Math.PI * 0.98, Math.PI * 2.02); g.stroke(); } } g.globalCompositeOperation = 'destination-out'; for (const s of [1, -1]) { const [px, py] = this.at('side', s * ax, y); g.beginPath(); g.arc(px, py, r * PX, 0, 7); g.fill(); g.fillRect(px - r * PX, py, r * PX * 2, SIDE.y + 12 - py); } g.globalCompositeOperation = 'source-over'; }
}

/** The body skin, split into front, middle and back so that the lamps can be lit separately. */
function skin(d: Design) {
  const { rows, tail } = d, U = (rows.length - 1) * 8, HALF = 52, ridge = ridges.get(rows), W = HALF * 2, pos: number[] = [], ix: number[] = [];
  const sharp = creases(rows); for (let i = 0; i <= U; i++) { const line = Array.from({ length: 6 }, (_, k) => curve(rows.map((r) => r[k]), i / 8, undefined, sharp)), m = line[1]; for (let j = -HALF; j <= HALF; j++) { const p = curve(line, (Math.abs(j) / HALF) * 5, [m[0], m[1], -m[2]]); ridge?.(p, i / 8); pos.push(p[0], p[1], j < 0 ? -p[2] : p[2]); } }
  for (let i = 0; i < U; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j, b = a + 1, c = a + W + 1, e = c + 1; ix.push(a, c, b, b, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  if (g.attributes.normal.getY(10 * 8 * (W + 1) + HALF) < 0) { for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]]; g.setIndex(ix); g.computeVertexNormals(); }
  const f = g.toNonIndexed(), p = f.attributes.position, uv = new Float32Array(p.count * 2);
  for (let q = 0; q < U * W; q++) {
    const i = (Math.floor(q / W) + 0.5) / 8, v = (Math.abs((q % W) + 0.5 - HALF) / HALF) * 5, view: View = i < 3.4 && v < 3 ? (i > 3 && v < 1 ? 'top' : 'nose') : i > tail && v < 2.4 ? 'rear' : v < 1 || (d.wings && i > 3.4 && i < 7 && v < 1.87) ? 'top' : 'side';
    for (let k = 0; k < 6; k++) { const w = q * 6 + k, [x, y] = place(view, [p.getX(w), p.getY(w), p.getZ(w)]); uv[w * 2] = x / SIZE; uv[w * 2 + 1] = 1 - y / SIZE; }
  }
  f.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const front = 5 * 8 * W * 6, rear = (tail - 2) * 8 * W * 6; f.addGroup(0, front, 0); f.addGroup(front, rear - front, 1); f.addGroup(rear, U * W * 6 - rear, 2); return f;
}

const std = (color: string, roughness: number, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
let behind: THREE.CanvasTexture | undefined;
/** Mirror glass, inside and out: pale sky over a dark treeline over road, painted once and lit by the real sky, so it dims at night. No second render of the scene. */
export const mirrorGlass = () => {
  if (!behind) { const c = document.createElement('canvas'), g = c.getContext('2d')!, f = g.createLinearGradient(0, 0, 0, 64); c.width = 4; c.height = 64; for (const [at, hue] of [[0, '#c3d3de'], [0.42, '#e6ecef'], [0.47, '#56684f'], [0.6, '#46563f'], [0.64, '#6b6f71'], [1, '#4c5052']] as const) f.addColorStop(at, hue); g.fillStyle = f; g.fillRect(0, 0, 4, 64); behind = new THREE.CanvasTexture(c); behind.colorSpace = THREE.SRGBColorSpace; }
  return std('#ffffff', 0.08, 1, { map: behind });
};
/** Deep paint: flake that glows in the body colour, as strong as the paint is metallic, under a full mirror-smooth lacquer. Painted from the outside only. */
const DEEP = { side: THREE.FrontSide, roughness: 1.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.65 };
/** Wheel and tyre at the size printed on the sidewall. */
export function wheel(t: CarSpec['tyre'], rim: Design['rim'], side: number) {
  const R = tyreRadius(t), r = (t.r * 25.4) / 2000, h = t.w / 2000, g = new THREE.Group(), lathe = (pts: number[][], m: THREE.MeshStandardMaterial) => { const k = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 56).rotateX(Math.PI / 2), m); k.castShadow = k.receiveShadow = true; g.add(k); }, two = { side: THREE.DoubleSide };
  const seven = rim === 'seven', night = rim === 'tenDark', even = rim === 'tenEven' || rim === 'tenGrey', fresh = rim === 'loop' || rim === 'star' || rim === 'forge' || rim === 'protonVee' || rim === 'cityBlade', twin = rim === 'twin' || rim === 'split' || fresh, dark = seven || twin || rim === 'blade', civ = rim === 'civicVee' || rim === 'civicWye', face = civ ? std(rim === 'civicVee' ? '#111213' : '#44484c', 0.62, 0.35) : std(night ? '#1c1e21' : rim === 'tenGrey' ? '#4a4e52' : seven ? '#3a3d40' : rim === 'cityBlade' ? '#7b8186' : twin ? '#c3c7ca' : dark ? '#66605a' : '#83898e', 0.32, 0.8), rimM = civ ? std(rim === 'civicVee' ? '#0e0f10' : '#3a3d41', 0.6, 0.35, two) : std(dark ? '#141516' : rim === 'tenGrey' ? '#5c6064' : '#b4b9bd', 0.32, 0.6, two);
  lathe([[r, -h * 0.93], [r + 0.03, -h], [r + (R - r) * 0.7, -h * 0.99], [R - 0.009, -h * 0.9], [R, -h * 0.74], [R, h * 0.74], [R - 0.009, h * 0.9], [r + (R - r) * 0.7, h * 0.99], [r + 0.03, h], [r, h * 0.93]], std('#141517', 0.86));
  lathe([[r + 0.004, h * 0.96], [r - 0.004, h * 0.98], [r - 0.013, h * 0.92]], rim === 'protonVee' ? face : rimM); lathe([[r - 0.013, h * 0.92], [r - 0.019, h * 0.45], [r - 0.022, -h * 0.93]], std('#2b2e31', 0.5, 0.5, two)); lathe([[0, 0], [r - 0.02, 0]], std('#121315', 0.8, 0, two)); lathe([[0, h * 0.48], [0.13, h * 0.48], [0.14, h * 0.36], [0.14, h * 0.18]], std('#4d5256', 0.4, 0.7, two));
  const spokes: THREE.BufferGeometry[] = [], under: THREE.BufferGeometry[] = [], L = r - 0.036 - 0.004;
  const bar = (a: number, w0: number, w1: number, lift: number, skew: number, from = 0) => { const b = new THREE.BoxGeometry(L, 1, 0.028, 10, 1, 1), p = b.attributes.position; for (let k = 0; k < p.count; k++) { const q = from + (p.getX(k) / L + 0.5) * (1 - from); p.setX(k, 0.036 + q * L); p.setY(k, p.getY(k) * (w0 + (w1 - w0) * q) + skew * q * q); p.setZ(k, p.getZ(k) + h * 0.7 + lift + 0.02 * q * q); } b.computeVertexNormals(); return b.rotateZ(a); };
  // civicVee: five pairs of thin spokes that part towards the rim, matte black (Civic 1.5 RS). civicWye: five broad spokes that fork near the rim, matte dark grey (Civic e:HEV RS).
  if (civ) for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    if (rim === 'civicVee') { for (const s of [-1, 1]) spokes.push(bar(a + s * 0.27, 0.024, 0.02, 0, 0)); }
    else { spokes.push(bar(a, 0.075, 0.03, 0, 0)); for (const s of [-1, 1]) spokes.push(bar(a, 0.03, 0.026, 0.002, s * 0.062, 0.45)); under.push(bar(a, 0.05, 0.085, -0.012, 0)); } }
  else if (fresh) for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2, T = Math.PI / 5;
    if (rim === 'loop') { under.push(bar(a, 0.03, 0.1, -0.012, 0), bar(a + T, 0.06, 0.13, -0.018, 0)); for (const s of [-1, 1]) spokes.push(bar(a + s * 0.18, 0.011, 0.019, 0, s * 0.028)); spokes.push(new THREE.BoxGeometry(0.018, 0.128, 0.028).translate(0.036 + L - 0.012, 0, h * 0.7 + 0.018).rotateZ(a)); } // an open U on each spoke
    else if (rim === 'star') { under.push(bar(a, 0.05, 0.12, -0.014, 0)); for (const s of [-1, 1]) spokes.push(bar(a + s * 0.17, 0.024, 0.05, 0, s * 0.006)); }
    // protonVee: five pairs, bright on black (Proton S70 Flagship X): a straight spoke with a black slot towards the rim, and beside it a blade that starts outside the wheel bolts and flares.
    else if (rim === 'protonVee') { const b = a - 0.53; under.push(bar(a, 0.03, 0.054, -0.012, 0), bar(b, 0.03, 0.074, -0.012, -0.02), bar(a, 0.003, 0.011, 0.002, 0, 0.42)); spokes.push(bar(a, 0.018, 0.036, 0, 0), bar(b, 0.01, 0.056, 0, -0.02, 0.24)); }
    // cityBlade: five broad blades that leave the hub off-centre and lean round to the rim like a turbine, machined faces on gloss black (Honda City RS, 16-inch).
    else if (rim === 'cityBlade') { under.push(bar(a - 0.2, 0.03, 0.075, -0.012, 0, 0.25)); spokes.push(bar(a, 0.04, 0.055, 0, 0), bar(a + 0.2, 0.008, 0.062, 0, 0, 0.12)); }
    else for (const s of [-1, 1]) { under.push(bar(a + s * 0.3, 0.034, 0.05, -0.006, s * 0.02)); spokes.push(bar(a + s * 0.3, 0.02, 0.04, 0.001, s * 0.02, 0.56)); under.push(bar(a + s * 0.3, 0.02, 0.05, -0.008, -s * 0.05, 0.4)); } // black, with bright outer blades
  } else if (seven) for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; under.push(bar(a, 0.05, 0.046, -0.004, 0), bar(a - 0.03, 0.016, 0.03, -0.006, -0.022), bar(a + 0.03, 0.016, 0.03, -0.006, 0.022)); spokes.push(bar(a, 0.012, 0.036, 0.001, 0)); } else if (rim === 'split') for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; under.push(bar(a, 0.075, 0.15, -0.006, 0)); spokes.push(bar(a - 0.17, 0.024, 0.046, 0, -0.012), bar(a + 0.2, 0.012, 0.036, 0, 0.014)); } else if (twin) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; under.push(bar(a, 0.034, 0.062, -0.005, 0)); spokes.push(bar(a - 0.055, 0.009, 0.013, 0, -0.006), bar(a + 0.055, 0.009, 0.013, 0, 0.006)); } else if (dark) for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; under.push(bar(a, 0.05, 0.115, -0.006, 0.05)); spokes.push(bar(a - 0.05, 0.02, 0.026, 0, 0.012), bar(a + 0.24, 0.012, 0.03, -0.001, 0.055)); } else for (let i = 0; i < 10; i++) { const k = even ? 0 : i % 2 ? -1 : 1, a = ((i + k * 0.12) / 10) * Math.PI * 2; under.push(bar(a, 0.03, 0.052, -0.009, -k * 0.006)); spokes.push(bar(a, even ? 0.02 : 0.024, even ? 0.05 : 0.043, 0, -k * 0.006)); } // tenEven, tenGrey: ten equal spokes that widen to the rim
  for (const [q, m] of [[spokes, face], [under, dark || civ ? rimM : std('#5b6165', 0.4, 0.7)]] as const) if (q.length) { const s = new THREE.Mesh(mergeGeometries(q)!, m); s.castShadow = true; g.add(s); }
  lathe([[0, h * 0.94], [0.026, h * 0.93], [0.034, h * 0.85], [0.048, h * 0.78], [0.052, h * 0.56]], rimM); lathe([[0, h * 0.955], [0.022, h * 0.945]], rim === 'protonVee' ? std('#c3c7ca', 0.32, 0.8, two) : std('#17191b', 0.4)); if (side < 0) g.rotation.x = Math.PI; return g;
}

export interface Built { body: THREE.Object3D[]; wheels: { x: number; y: number; z: number; /** Spins. */ mesh: THREE.Object3D; /** Steers but does not spin, in place of the usual disc and caliper. */ hub?: THREE.Object3D }[]; lamp: THREE.MeshStandardMaterial; brake: THREE.MeshStandardMaterial; glow: THREE.MeshStandardMaterial[]; stop: THREE.MeshStandardMaterial[] }
const sheets = new Map<string, { map: THREE.Texture; glow: THREE.Texture; gloss: THREE.Texture; mask: THREE.Texture; lamps: number[][][]; bars: Sheet['bars']; rings: number[][]; bowl?: THREE.Texture }>();
/** Floors and walls of the lamp recesses: the surface under each outline, set back, carrying the lamp as it was painted. */
function recesses(d: Design, { lamps, bars, rings }: { lamps: number[][][]; bars: Sheet['bars']; rings: number[][] }, floor: THREE.Material, wall: THREE.Material, light: THREE.Material) {
  const V = (p: P3) => new THREE.Vector3(...p), rows = d.rows, core = new THREE.Vector3(d.tailX + 1.1, 0.7, 0), D = 0.024, max = rows.length - 1, pos: number[] = [], nor: number[] = [], uv: number[] = [], wp: number[] = [];
  const out = (n: THREE.Vector3, p: THREE.Vector3) => { n.normalize(); if (n.dot(p.clone().sub(core)) < 0) n.negate(); return n; };
  const on = (u: number, v: number) => { const p = V(surface(rows, u, v)), n = out(V(surface(rows, Math.min(max, u + 0.03), v)).sub(V(surface(rows, u - 0.03, v))).cross(V(surface(rows, u, v + 0.03)).sub(V(surface(rows, u, Math.max(0, v - 0.03))))), p); return { p, n }; }, more: THREE.Object3D[] = [], flip = (q: THREE.Vector3, s: number) => new THREE.Vector3(q.x, q.y, q.z * s);
  for (const s of [1, -1]) {
    for (const { line, r } of bars) more.push(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map(([u, v]) => { const { p, n } = on(u, v); return flip(p.addScaledVector(n, r * 0.5 - D), s); })), line.length * 10, r, 8), light));
    for (const [u, v, r] of rings) { const { p, n } = on(u, v), unit = new THREE.Group(); unit.position.copy(flip(p.clone().addScaledVector(n, 0.006 - D), s)); unit.lookAt(unit.position.clone().add(flip(n, s))); unit.add(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.2, 10, 40), light), new THREE.Mesh(new THREE.TorusGeometry(r * 1.32, r * 0.2, 10, 40), wall), new THREE.Mesh(new THREE.SphereGeometry(r * 0.45, 16, 10).scale(1, 1, 0.5), wall)); more.push(unit); }
  }
  for (const line of lamps) {
    const us = line.map((q) => q[0]), vs = line.map((q) => q[1]), u0 = Math.min(...us) - 0.12, u1 = Math.min(max, Math.max(...us) + 0.12), v0 = Math.max(0, Math.min(...vs) - 0.12), v1 = Math.max(...vs) + 0.12, nu = Math.ceil((u1 - u0) / 0.07), nv = Math.ceil((v1 - v0) / 0.07);
    const P = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => V(surface(rows, u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv)))), at = (i: number, j: number) => P[Math.min(nu, Math.max(0, i))][Math.min(nv, Math.max(0, j))];
    const N = P.map((r, i) => r.map((p, j) => out(at(i + 1, j).clone().sub(at(i - 1, j)).cross(at(i, j + 1).clone().sub(at(i, j - 1))), p)));
    for (const s of [1, -1]) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const view: View = u0 + ((u1 - u0) * (i + 0.5)) / nu > d.tail && v0 + ((v1 - v0) * (j + 0.5)) / nv < 2.4 ? 'rear' : 'side';
      // The left lamp's triangles run the other way round, so that they too face outwards: wound as on the right they count as back faces, whose normals a two-sided material turns inwards, and the lamp mirrors the sky in grey.
      for (const [a, b] of s > 0 ? [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]] : [[0, 0], [0, 1], [1, 0], [0, 1], [1, 1], [1, 0]]) { const p = P[i + a][j + b], n = N[i + a][j + b], [x, y] = place(view, [p.x, p.y, p.z * s]); pos.push(p.x - n.x * D, p.y - n.y * D, (p.z - n.z * D) * s); nor.push(n.x, n.y, n.z * s); uv.push(x / SIZE, 1 - y / SIZE); }
    }
    const rim = line.map(([u, v]) => { const { p, n } = on(u, v); return [p.clone().addScaledVector(n, 0.001), p.clone().addScaledVector(n, -D), v] as const; });
    for (const s of [1, -1]) rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length]; if (a[2] < 0.03 && b[2] < 0.03) return; for (const q of [a[0], b[0], a[1], a[1], b[0], b[1]]) wp.push(q.x, q.y, q.z * s); }); // no wall down the middle of a lamp that crosses the car
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); w.computeVertexNormals(); return [new THREE.Mesh(g, floor), new THREE.Mesh(w, wall), ...more];
}
export function buildBody(d: Design, s: CarSpec): Built {
  const R = tyreRadius(s.tyre), AX = s.wb / 2, hub = R + 0.01, key = d.key + s.paint.hex; let t = sheets.get(key);
  if (!t) { const k = new Sheet(d.rows, s.paint.hex); d.paint(k, d.rows); k.warp = undefined; k.arches(AX, hub, d.arch); let bowl: THREE.Texture | undefined;
    if (k.lamps.length) { // keep what was painted inside each lamp for the floor of its recess, then cut the lamp out of the skin and glaze it
      const c = document.createElement('canvas'), b = c.getContext('2d')!, g = k.g, views: View[] = ['rear', 'side']; c.width = c.height = SIZE / 2; b.scale(0.5, 0.5); for (const l of k.lamps) k.wrap(b, l, '#000', views, ['#000', 12]); b.globalCompositeOperation = 'source-in'; b.drawImage(g.canvas, 0, 0);
      for (const l of k.lamps) { g.globalCompositeOperation = 'destination-out'; k.wrap(g, l, '#000', views); g.globalCompositeOperation = 'source-over'; k.wrap(g, l, '', views, ['#070203', 5]); k.wrap(k.mask, l, '#8c8c8c', views); }
      bowl = new THREE.CanvasTexture(c); bowl.colorSpace = THREE.SRGBColorSpace; bowl.anisotropy = 8;
    }
    const tex = (c: Ctx, color: boolean) => { const q = new THREE.CanvasTexture(c.canvas); if (color) q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q; }; t = { map: tex(k.g, true), glow: tex(k.e, true), gloss: tex(k.gloss, false), mask: tex(k.mask, false), lamps: k.lamps, bars: k.bars, rings: k.rings, bowl }; sheets.set(key, t); }
  // Gloss sheet: red is lacquer, green is roughness, blue is metal flake.
  const out: THREE.Object3D[] = [], coat = (more = {}) => new THREE.MeshPhysicalMaterial({ map: t.map, roughnessMap: t.gloss, metalnessMap: t.gloss, clearcoatMap: t.gloss, alphaTest: 0.5, shadowSide: THREE.DoubleSide, ...DEEP, metalness: s.paint.metal * 6.1, ...more });
  const lamp = coat({ emissiveMap: t.glow, emissive: '#fff4d8', emissiveIntensity: 0.9 }), brake = coat({ emissiveMap: t.glow, emissive: '#ff1a12', emissiveIntensity: 0.25 });
  if (!ridges.has(d.rows)) ridges.set(d.rows, (p) => flanks(p, AX, hub, d.arch, d.noseX, d.tailX, s.h / 1.44));
  const hull = skin(d), spot = hull.attributes.position, flank = (x: number, y: number) => { let best = 9, z = 0; for (let i = 0; i < spot.count; i++) { const w = spot.getZ(i); if (w < 0.5) continue; const e = (spot.getX(i) - x) ** 2 + (spot.getY(i) - y) ** 2; if (e < best) { best = e; z = w; } } return z; }; // door handles sit on the shaped flank, wherever it is
  const shell = new THREE.Mesh(hull, [lamp, coat(), brake]); shell.castShadow = shell.receiveShadow = true; out.push(shell);
  { // dark lining inside the shell, then the glass itself: a smoked tint that still mirrors the sky
    out.push(new THREE.Mesh(hull, std('#0b0b0c', 0.9, 0, { map: t.map, alphaTest: 0.5, side: THREE.BackSide })));
    const pane = new THREE.Mesh(hull, new THREE.MeshPhysicalMaterial({ color: '#0c1416', roughness: 0.03, metalness: 0, alphaMap: t.mask, alphaTest: 0.3, transparent: true, opacity: 0.6, depthWrite: false, envMapIntensity: 1.7, specularIntensity: 1 })); pane.renderOrder = 3; out.push(pane);
  }
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = true; out.push(k); return k; };
  const dark = std('#0c0d0e', 0.95), paint = new THREE.MeshPhysicalMaterial({ color: s.paint.hex, roughness: 0.28, metalness: s.paint.metal * 0.8, clearcoat: 0.42, clearcoatRoughness: 0.04 }), gloss = new THREE.MeshPhysicalMaterial({ color: '#0b0c0d', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }), trim = d.trim === 'paint' ? paint : gloss;
  // Floor and wheel wells stop daylight showing through.
  const gap = AX * 2 - d.arch * 2 - 0.05, w = s.w; add(new THREE.BoxGeometry(gap, 0.1, w - 0.2), dark, 0, 0.27, 0); add(new THREE.BoxGeometry(d.noseX - AX - 0.12, 0.1, 1.02), dark, (d.noseX + AX) / 2 - 0.08, 0.28, 0); add(new THREE.BoxGeometry(-d.tailX - AX - 0.12, 0.1, 1.02), dark, (d.tailX - AX) / 2 + 0.08, 0.31, 0); add(new THREE.BoxGeometry(3.6, 0.2, 1), dark, 0, 0.42, 0);
  const well = std('#0c0d0e', 0.95, 0, { side: THREE.DoubleSide });
  for (const x of [AX, -AX]) for (const z of [-1, 1]) { add(new THREE.CylinderGeometry(d.arch + 0.012, d.arch + 0.012, 0.36, 40, 1, true, -Math.PI * 0.06, Math.PI * 1.12).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), well, x, hub, z * (w / 2 - 0.218)).castShadow = false; add(new THREE.CircleGeometry(d.arch + 0.02, 32, -0.25, Math.PI + 0.5).rotateY(z > 0 ? 0 : Math.PI), dark, x, hub + 0.02, z * (w / 2 - 0.4)).castShadow = false; }
  const [mx, my, mz] = d.mirror;
  for (const z of [-1, 1]) {
    // Mirrors: smooth cap on a black foot. Handles: slim rounded bars.
    const shell = (up: boolean) => { const c = new THREE.SphereGeometry(1, 32, 20), p = c.attributes.position, box = (q: number, e: number) => Math.sign(q) * Math.abs(q) ** e; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = box(p.getY(i), 0.8), q = box(p.getZ(i), 0.72) * z, slim = 1 - 0.3 * Math.max(0, -q); p.setXYZ(i, x < 0 ? Math.max(x, -0.5) * 0.09 : box(x, 0.85) * 0.095, (up ? Math.max(y, -0.35) * 0.068 : Math.min(y, 0.2) * 0.056) * slim + q * 0.01, q * z * 0.122 * (1 - 0.14 * Math.max(0, x))); } c.computeVertexNormals(); return c; };
    // The glass follows the outline of the housing's flat back and stops short of it, so the housing frames it: a dark seal, then the mirror. It is lit as if tipped up to the sky; upright, it would mirror only dark ground to a driver looking down at it.
    const pane = (k: number, back: number) => { const g = new THREE.CircleGeometry(1, 48), p = g.attributes.position, box = (q: number, e: number) => Math.sign(q) * Math.abs(q) ** e; for (let i = 0; i < p.count; i++) { const q = box(p.getX(i), 0.72), y = box(p.getY(i), 0.8) * (1 - 0.27 * Math.max(0, -q * z)); p.setXY(i, q * 0.11 * k, y * 0.061 * k + q * z * 0.009); g.attributes.normal.setXYZ(i, 0, 0.5, 0.87); g.attributes.uv.setY(i, 0.5 + y / 2); } return g.rotateY(-Math.PI / 2).translate(-back, 0, 0); };
    add(shell(true), trim, mx, my, z * mz).rotation.y = z * -0.16; add(shell(false), gloss, mx - 0.004, my - 0.012, z * mz).rotation.y = z * -0.16; add(pane(0.93, 0.0505), dark, mx, my, z * mz).rotation.y = z * -0.16; add(pane(0.85, 0.052), mirrorGlass(), mx, my, z * mz).rotation.y = z * -0.16; add(new THREE.CapsuleGeometry(0.022, 0.12, 4, 10).rotateX(Math.PI / 2), dark, mx + 0.01, my - 0.055, z * (mz - 0.105));
    for (const q of d.handles) add(new THREE.CapsuleGeometry(0.0145, 0.17, 6, 14).rotateZ(Math.PI / 2 - 0.03), trim, q.x, q.y, z * (flank(q.x, q.y) + 0.002)).scale.z = 0.9;
    if (d.pipes && !(d.onePipe && z < 0)) { add(new THREE.CylinderGeometry(0.041, 0.041, 0.16, 24, 1, true).rotateZ(Math.PI / 2), std('#c4c9cc', 0.2, 0.85, { side: THREE.DoubleSide }), d.tailX + 0.19, 0.262, z * d.pipes); add(new THREE.CircleGeometry(0.039, 20).rotateY(-Math.PI / 2), dark, d.tailX + 0.15, 0.262, z * d.pipes); }
  }
  { // a swept aerial fin
    const g = new THREE.SphereGeometry(1, 20, 12).scale(0.085, 0.052, 0.022), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - Math.max(0, p.getY(i)) * 0.9); g.computeVertexNormals(); add(g, trim, d.fin[0], d.fin[1] - 0.036, 0);
  }
  if (d.spoiler) { const c = new THREE.CatmullRomCurve3(d.spoiler.map((p) => new THREE.Vector3(...p))); const g = new THREE.TubeGeometry(c, 60, 0.02, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = 1 - Math.min(1, Math.max(0, (Math.abs(p.getZ(i)) - 0.4) / 0.13)); p.setX(i, p.getX(i) + (p.getY(i) > d.spoiler[Math.floor(d.spoiler.length / 2)][1] ? -0.028 * q : 0.02)); } g.computeVertexNormals(); add(g, gloss); }
  const more = d.parts?.(); if (more) out.push(...more.parts); const stop = more?.stop ?? [];
  if (t.bowl) { const floor = std('#ffffff', 0.35, 0.2, { map: t.bowl, alphaTest: 0.5, emissiveMap: t.glow, emissive: '#ff1a12', emissiveIntensity: 0.25, side: THREE.DoubleSide }); const light = std('#b3161c', 0.3, 0, { emissive: '#ff1a12', emissiveIntensity: 0.25 }); out.push(...recesses(d, t, floor, new THREE.MeshPhysicalMaterial({ color: '#0a0405', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide }), light)); stop.push(floor, light); }
  return { glow: more?.glow ?? [], stop, body: out, wheels: [[AX, -1], [AX, 1], [-AX, -1], [-AX, 1]].map(([x, z]) => ({ x, y: R, z: (z * s.track[x > 0 ? 0 : 1]) / 2, mesh: wheel(x < 0 && s.rear ? s.rear : s.tyre, d.rim, z) })), lamp, brake };
}
