import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CarSpec } from '../cars';
import type { Cockpit } from '../cockpit';
import { band, black, both, chrome, eyes, grille, headlamp, plate, seam, sp, std, sym, tail, tp, RS, type Look } from '../more';
import { arc, BLACK, dial, type Dial, dot, type Face, glyph, halo, INK, line, type Make, pin, rr, segs, shade, side, T } from '../screens';

/**
 * Toyota Alphard 2.4T Executive Lounge (AH40), drawn by hand from memory of side-on and three-quarter press photographs: one tall box,
 * a short steep bonnet running into a big raked screen, a long level roof and an upright tail. Lent only its cross-sections by the X70.
 * Everything is in metres: the face switches the donor's warp off. No maker badges.
 */
export const look: Look = {
  id: 'alphard', from: 'x70', rim: 'star', sill: 0.26, roof: 1.2, flat: 0.5, handle: [[10.45, 2.45], [11.2, 2.45]],
  cuts: [[2.38, 0.22, 0.22], [2.44, 0.45, 0.45], [2.45, 0.75, 0.76], [2.43, 1.14, 1.14], [2.34, 1.19, 1.17], [2.18, 1.21, 1.19], [2.0, 1.225, 1.2], [1.78, 1.24, 1.2], [1.2, 1.6, 1.2], [0.6, 1.9, 1.21], [0.25, 1.94, 1.22], [-0.4, 1.95, 1.22],
    [-1.0, 1.95, 1.22], [-1.6, 1.945, 1.22], [-2.1, 1.93, 1.22], [-2.38, 1.9, 1.22], [-2.44, 1.84, 1.21], [-2.5, 1.5, 1.18], [-2.54, 1.22, 1.12], [-2.56, 0.9, 0.88], [-2.56, 0.56, 0.56], [-2.5, 0.27, 0.27]],
  side: (k) => {
    // One band of glass with black pillars and a bright surround: the sill of the front window runs low, then steps up in a forward-leaning Z behind the front door.
    const [p0, p1, p2, p3] = sp(k, [[7.62, 1.93, 1], [7.5, 1.3, 1], [8.2, 1.25], [8.75, 1.23]]); // the screen's lower corner, then up the back of a slim pillar
    const day = [p0, [-0.3, 1.235, 1], [-0.17, 1.33, 1], [-2.08, 1.33, 1], [-2.06, 1.62], [-1.92, 1.715, 1], [0.35, 1.715, 1], [0.4, 1.9, 1], [p3[0] - 0.12, 1.9, 1], p3, p2, p1]; // the screen's corner runs off the sheet's top edge, which carries it up to the roof
    k.fill(k.g, 'side', day, black, [chrome, 13]); k.fill(k.g, 'side', day, black, [black, 5]); k.glass('side', day);
    k.fill(k.g, 'side', [[-0.1, 1.235, 1], [-0.3, 1.235, 1], [-0.17, 1.33, 1], [-0.08, 1.74, 1], [0.07, 1.74, 1]], '#050607'); k.stroke('side', [[-1.31, 1.345], [-1.31, 1.73]], '#0b0d0f', 30);
    k.stroke('side', [[p0[0] - 0.36, 1.225], [p0[0] - 0.33, 1.44]], '#14171a', 8); // the fixed pane ahead of the front door
    k.stroke('side', [[p0[0], p0[1] - 0.012], [-0.3, 1.223], [-0.16, 1.318], [-2.09, 1.318]], chrome, 6);
    // doors: the front one round the wheel arch, the sliding one ending ahead of the rear arch, its track under the quarter glass
    k.stroke('side', [[p0[0] - 0.1, 1.2], [p0[0] - 0.12, 1.0], [1.1, 0.8], [1.03, 0.55], [1.02, 0.33]], seam, 3); k.stroke('side', [[-0.29, 1.22], [-0.28, 0.33]], seam, 3);
    k.stroke('side', [[-1.33, 1.31], [-1.32, 0.98], [-1.17, 0.84], [-1.09, 0.62], [-1.07, 0.33]], seam, 3); k.stroke('side', [[1.02, 0.33], [-1.07, 0.33]], seam, 3);
    k.stroke('side', [[-1.36, 1.24], [-2.2, 1.24]], '#15181b', 6); k.stroke('side', [[p0[0] + 0.05, 1.19], [2.0, 1.15], [2.36, 1.08]], seam, 2.5);
    k.stroke('side', [[2.2, 1.0], [0.8, 1.06], [-1.0, 1.08], [-2.4, 1.07]], 'rgba(40,30,10,.22)', 6); k.stroke('side', [[2.2, 1.012], [0.8, 1.072], [-1.0, 1.092], [-2.4, 1.082]], 'rgba(255,250,235,.2)', 4); // the shoulder
    k.stroke('side', [[0.95, 0.4], [-1.02, 0.4]], chrome, 7); // bright strip along the sill
    k.glass('top', tp(k, [[7.12, 0, 1], [7.16, 0.6], [7.4, 0.98, 1], [8.2, 0.99], [8.95, 0.97, 1], [9.03, 0.5], [9.05, 0, 1]])); k.fill(k.g, 'top', tp(k, [[7.0, 0, 1], [7.04, 0.6], [7.3, 1.02, 1], [7.4, 0.98, 1], [7.16, 0.6], [7.12, 0, 1]]), '#08090a');
    for (const [a, b] of [[9.5, 10.9], [11.3, 12.7]]) k.fill(k.g, 'top', tp(k, [[a, 0, 1], [a, 0.62, 1], [b, 0.62, 1], [b, 0, 1]]), '#08090a'); // twin moonroofs
    k.glass('rear', [[-0.64, 1.75, 1], [0, 1.77], [0.64, 1.75, 1], [0.72, 1.4, 1], [-0.72, 1.4, 1]]);
  },
  face: (k) => {
    k.warp = undefined; const g = k.g;
    // A shield of small bright-edged blocks filling the whole nose, slim two-tier lamps cut into its top corners.
    const G = sym([[0, 1.125], [0.52, 1.12, 1], [0.56, 1.0, 1], [0.87, 0.97, 1], [0.86, 0.62], [0.7, 0.39, 1], [0, 0.37]]); grille(k, G, 'plain', [chrome, 6]);
    g.save(); k.path(g, G.map(([z, y, c]) => [...k.at('nose', z, y), c ?? 0]), true); g.clip();
    for (let j = 0, y = 1.11; y > 0.38; y -= 0.05, j++) for (let i = -12; i <= 12; i++) { const z = (i + (j % 2) * 0.5) * 0.082; k.fill(g, 'nose', [[z - 0.034, y, 1], [z + 0.034, y, 1], [z + 0.027, y - 0.032, 1], [z - 0.027, y - 0.032, 1]], '#30353a'); k.stroke('nose', [[z - 0.034, y], [z + 0.034, y]], '#d9dee1', 3); }
    g.restore();
    headlamp(k, [[3.18, 0.97, 1], [3.22, 1.7], [3.32, 2.3], [3.6, 2.78, 1], [3.02, 2.82, 1], [2.74, 2.3], [2.68, 1.6], [2.7, 1.0, 1]], [[3.1, 1.02], [3.14, 1.7], [3.24, 2.3], [3.44, 2.7]], 5); eyes(k, [[2.86, 1.25], [2.87, 1.6], [2.9, 1.95]], 7);
    k.wrap(g, [[2.76, 2.2], [2.8, 2.45], [3.0, 2.72]], '', ['nose'], ['#eef4f7', 4], true); k.wrap(k.e, [[2.76, 2.2], [2.8, 2.45], [3.0, 2.72]], '', ['nose'], ['#fff', 4], true);
    { const [x, y] = k.at('nose', 0, 1.04); for (const [r, c] of [[20, chrome], [14, black]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } } // a plain bright ring where the maker's badge sits: no logo is drawn
    plate(k, 'nose', 0.5); band(k, 'nose', 0.3); k.stroke('nose', [[-0.7, 0.34], [0, 0.345], [0.7, 0.34]], chrome, 4);
    // Tail: wide lamps of curved feathers round each corner, joined by a red bar across the tailgate over a bright garnish.
    k.fill(g, 'rear', [[-0.42, 1.2, 1], [0.42, 1.2, 1], [0.42, 1.14, 1], [-0.42, 1.14, 1]], '#5a0c12', ['#1a0507', 3]); k.stroke('rear', [[-0.4, 1.17], [0.4, 1.17]], '#e0222a', 5); k.stroke('rear', [[-0.4, 1.17], [0.4, 1.17]], '#fff', 5, k.e);
    k.stroke('rear', [[-0.42, 1.115], [0, 1.12], [0.42, 1.115]], chrome, 6);
    both((q) => k.fill(g, 'rear', [[0.36 * q, 1.17, 1], [0.6 * q, 1.25], [0.98 * q, 1.27, 1], [0.98 * q, 1.05, 1], [0.6 * q, 1.08], [0.42 * q, 1.12, 1]], '#7a0e15'));
    tail(k, [[0.36, 1.17, 1], [0.6, 1.25], [0.8, 1.27], [-2.36, 1.26, 0, 1], [-2.2, 1.19, 1, 1], [-2.36, 1.06, 0, 1], [0.8, 1.05], [0.6, 1.08], [0.42, 1.12, 1]], [[0.44, 1.16], [0.6, 1.215], [0.8, 1.235], [-2.4, 1.23, 0, 1], [-2.26, 1.2, 0, 1]], '#7a0e15', 15);
    k.fill(g, 'side', [[-2.2, 1.19, 1], [-2.36, 1.26], [-2.64, 1.26, 1], [-2.64, 1.06, 1], [-2.36, 1.06]], '#7a0e15', ['#1a0507', 3]); for (const c of [g, k.e]) k.stroke('side', [[-2.26, 1.2], [-2.4, 1.23], [-2.62, 1.23]], c === g ? '#e0222a' : '#fff', 9, c); // the lamp where it runs round onto the flank
    for (const l of [[[0.5, 1.13], [0.66, 1.165], [0.86, 1.18]], [[0.6, 1.095], [0.76, 1.115], [0.88, 1.125]]]) { const q = k.seen(l, 15); k.bar(q); k.wrap(g, q, '', RS, ['#e0222a', 8], true); k.wrap(k.e, q, '', RS, ['#fff', 8], true); }
    k.stroke('rear', [[-0.76, 1.74], [-0.8, 1.3], [-0.8, 0.74], [-0.7, 0.62], [0, 0.6], [0.7, 0.62], [0.8, 0.74], [0.8, 1.3], [0.76, 1.74]], seam, 3); plate(k, 'rear', 0.84);
    { const [x, y] = k.at('rear', 0, 1.3); for (const [r, c] of [[18, chrome], [13, k.hex]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
    band(k, 'rear', 0.34); k.stroke('rear', [[-0.8, 0.36], [0, 0.365], [0.8, 0.36]], chrome, 4); both((s) => k.fill(g, 'rear', [[0.6 * s, 0.5, 1], [0.86 * s, 0.5, 1], [0.86 * s, 0.47, 1], [0.6 * s, 0.47, 1]], '#c2161c'));
  },
};

/** Right-hand-drive cockpit, in the terms of src/cockpit.ts: a wide black dash with a bronze strip and a tan lower pad, 12.3-inch instruments, a 14-inch screen standing on the dash, a high wood console. */
export const cockpit: Partial<Cockpit> = { wheel: { spokes: 3, trim: '#b4b9be', rim: '#2a1c14' }, cluster: 'panel', glow: '#e8d9b8', clusterInch: 12.3, screen: { kind: 'tablet', inch: 14 }, dash: { top: 1.36, colour: '#141517', band: '#8a6a4a', pad: '#cbbfa9', light: '#e8d9b8', line: [[-0.3, 0.03], [-0.1, 0], [0, 0.03], [0.01, 0.08], [0.01, 0.14], [0.03, 0.16], [0.02, 0.25], [-0.06, 0.3]], padV: [0.15, 0.24] }, vents: 'rect', climate: 'buttons', shift: 'lever', console: 'high', tunnel: '#4a3020', door: '#8a6a4a', seats: '#cbbfa9', floor: '#2a2420', hood: { w: 0.44, h: 0.105, l: 0.2, n: 4 }, stack: { w: 0.28, line: [[-0.3, 0.12], [0.03, 0.15], [0.05, 0.3], [0.13, 0.44]] } };

/** Instruments: a rev counter and a speedometer as two fine rings on black, the speed in figures between them, fuel and temperature along the bottom. */
export const cluster: Make = (glow) => {
  const rev: Dial = { x: 0.2, y: 0.52, r: 0.4, a0: 135, a1: 405, max: 8000, major: 1000, minor: 500, div: 1000, red: 6400, ink: INK, ring: glow, num: 0.16, at: 0.7 }, spd: Dial = { x: 0.8, y: 0.52, r: 0.4, a0: 135, a1: 405, max: 240, major: 20, minor: 10, every: 2, ink: INK, ring: glow, num: 0.14, at: 0.7 };
  return { needles: [pin('tacho', rev, '#ff5a3a', 0.5), pin('speedo', spd, '#ff5a3a', 0.5)], kmh: { x: 0.5, y: 0.36, h: 0.24, colour: '#fff' }, draw: (g, W, H) => {
    shade(g, W, H, '#07090c', BLACK); halo(g, W * 0.5, H * 0.5, H * 0.7, 'rgba(232,217,184,.1)');
    for (const d of [rev, spd]) { dial(g, W, H, d); dot(g, W * d.x, H * d.y, H * d.r * 0.5, '#0c0e11'); arc(g, W * d.x, H * d.y, H * d.r * 0.5, 0, 360, glow, 2); }
    T(g, 'D', W * rev.x, H * 0.5, H * 0.18, '#fff', 'center', 600); T(g, 'x1000 r/min', W * rev.x, H * 0.64, H * 0.035, '#a9a393'); T(g, '612 km', W * spd.x, H * 0.5, H * 0.07, INK); T(g, 'ODO 1280', W * spd.x, H * 0.62, H * 0.04, '#a9a393');
    T(g, 'km/h', W * 0.5, H * 0.53, H * 0.05, '#a9a393'); side(g, W * 0.5, H * 0.76, H * 0.36, '#d9cdb2', 1); line(g, [W * 0.4, H * 0.78, W * 0.6, H * 0.78], glow, 2);
    T(g, 'E', W * 0.385, H * 0.91, H * 0.045, INK); segs(g, W * 0.4, H * 0.895, W * 0.08, H * 0.03, 8, 6, glow); T(g, 'F', W * 0.49, H * 0.91, H * 0.045, INK); T(g, 'C', W * 0.525, H * 0.91, H * 0.045, INK); segs(g, W * 0.54, H * 0.895, W * 0.08, H * 0.03, 8, 4, glow); T(g, 'H', W * 0.63, H * 0.91, H * 0.045, INK);
    T(g, '12:00', W * 0.44, H * 0.08, H * 0.05, INK); T(g, '26 °C', W * 0.56, H * 0.08, H * 0.05, INK);
  } };
};
/** Centre screen: a column of shortcuts at the driver's side, a map across the rest, a music card over it and the heating along the bottom. */
export const centre: Face = { draw: (g, W, H) => {
  shade(g, W, H, '#1b232c', '#0c1015'); rr(g, W * 0.92, 0, W * 0.08, H, 0, '#090b0e'); ['nav', 'note', 'phone', 'grid', 'gear'].forEach((q, i) => glyph(g, q, W * 0.96, H * (0.12 + i * 0.17), H * 0.055, i ? '#b9b3a4' : '#e8d9b8'));
  for (const [a, b, c, d] of [[0, 0.62, 0.92, 0.3], [0.2, 0, 0.42, 0.84], [0.55, 0.84, 0.8, 0], [0, 0.25, 0.6, 0.5], [0.62, 0.84, 0.92, 0.6]]) line(g, [W * a, H * b, W * c, H * d], '#34414f', H * 0.025);
  line(g, [W * 0.3, H * 0.84, W * 0.36, H * 0.5, W * 0.6, H * 0.4, W * 0.68, H * 0.1], '#e8d9b8', H * 0.016); glyph(g, 'nav', W * 0.36, H * 0.52, H * 0.09, '#fff');
  rr(g, W * 0.02, H * 0.05, W * 0.26, H * 0.3, H * 0.025, 'rgba(8,10,13,.85)'); glyph(g, 'note', W * 0.06, H * 0.14, H * 0.07, '#e8d9b8'); T(g, 'FM 95.8', W * 0.11, H * 0.14, H * 0.055, '#fff', 'left'); for (let i = 0; i < 3; i++) glyph(g, 'play', W * (0.09 + i * 0.06), H * 0.27, H * 0.04, '#fff');
  T(g, '12:00', W * 0.88, H * 0.07, H * 0.055, '#fff', 'right'); rr(g, 0, H * 0.84, W * 0.92, H * 0.16, 0, '#090b0e'); glyph(g, 'fan', W * 0.46, H * 0.92, H * 0.07, '#b9b3a4'); T(g, '24.0', W * 0.14, H * 0.92, H * 0.075, '#fff'); T(g, '24.0', W * 0.78, H * 0.92, H * 0.075, '#fff');
} };

/** Seven seats: two in front, two lounge chairs with armrests and leg rests in the middle, and a bench for three behind. */
export function seats(s: CarSpec, x: number, base: number): THREE.Object3D[] {
  const hide = std('#cbbfa9', 0.6), wood = std('#4a3020', 0.4), out: THREE.Object3D[] = [], len = s.h - 0.4 - base;
  const put = (l: number, h: number, w: number, m: THREE.Material, px: number, py: number, pz: number, lean = 0) => { const q = new THREE.Mesh(new RoundedBoxGeometry(l, h, w, 3, Math.min(0.05, l / 2.2, h / 2.2)), m); q.position.set(px, py, pz); q.rotation.z = lean; out.push(q); };
  const chair = (px: number, z: number, w: number, lean: number, rests: number[], h = len) => { put(0.5, 0.15, w, hide, px + 0.06, base + 0.01, z); put(0.14, h, w, hide, px - 0.2 - Math.sin(lean) * h * 0.5, base + h * 0.5, z, lean); for (const q of rests) put(0.1, 0.17, 0.27, hide, px - 0.215 - Math.sin(lean) * (h + 0.1), base + h + 0.1, z + q, lean * 0.6); };
  for (const z of [-0.37, 0.37]) chair(x, z, 0.5, 0.32, [0]);
  for (const z of [-0.42, 0.42]) { const px = x - 1.15; chair(px, z, 0.56, 0.5, [0], len - 0.04); put(0.36, 0.05, 0.4, hide, px + 0.44, base - 0.1, z, -0.7); // the leg rest
    for (const q of [-1, 1]) { put(0.46, 0.2, 0.1, hide, px, base + 0.14, z + q * 0.32); put(0.3, 0.012, 0.085, wood, px + 0.05, base + 0.243, z + q * 0.32); } }
  chair(x - 2.2, 0, s.w - 0.6, 0.3, [-0.42, 0, 0.42], len - 0.12);
  return out;
}
