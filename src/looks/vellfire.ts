import type { Object3D } from 'three';
import type { CarSpec } from '../cars';
import type { Cockpit } from '../cockpit';
import { black, box, eyes, grille, headlamp, lid, rearGlass, sp, std, sym, tail, tp, type Look } from '../more';
import { arc, BLACK, dial, type Dial, dot, type Face, glyph, halo, INK, line, type Make, pin, rr, segs, shade, side as sideView, T } from '../screens';

/**
 * Toyota Vellfire 2.5 HEV Executive Lounge (AH40), drawn by hand from memory of side-on and three-quarter photographs: one tall box,
 * a short steep bonnet running into a big raked screen, a long level roof and an upright tail. Its face is one full-height grille of
 * wide dark-chrome slats with slim two-tier lamps at its top corners and an upright bright blade at each bumper corner. No maker badges.
 */
const DARK = '#8d949a', HI = 'rgba(150,158,166,.5)', LOW = 'rgba(0,0,0,.55)';
/** A plain bright ring where the maker's badge sits: no logo is drawn. */
const ring = (k: Parameters<Look['face']>[0], view: 'nose' | 'rear', y: number, r: number) => { const [x, py] = k.at(view, 0, y); for (const [q, c] of [[r, '#d3d7da'], [r - 5, black]] as const) { k.g.fillStyle = c; k.g.beginPath(); k.g.arc(x, py, q, 0, 7); k.g.fill(); } };
const HANDLES = [[10.25, 2.38], [11.0, 2.38]];
export const look: Look = {
  id: 'vellfire', from: 'x70', rim: 'forge', sill: 0.22, roof: 1.36, flat: 0.6, handle: HANDLES,
  cuts: [[2.4, 0.24, 0.24], [2.47, 0.45, 0.45], [2.48, 0.78, 0.79], [2.47, 1.13, 1.14], [2.39, 1.2, 1.18], [2.12, 1.275, 1.21], [1.82, 1.345, 1.235], [1.52, 1.41, 1.25], [1.02, 1.67, 1.25], [0.52, 1.885, 1.25], [0.1, 1.935, 1.25],
    [-0.5, 1.95, 1.255], [-1.1, 1.95, 1.26], [-1.6, 1.94, 1.265], [-2.0, 1.925, 1.27], [-2.38, 1.9, 1.28], [-2.43, 1.84, 1.28], [-2.46, 1.5, 1.25], [-2.5, 1.2, 1.12], [-2.515, 0.9, 0.88], [-2.525, 0.6, 0.6], [-2.47, 0.27, 0.27]],
  side: (k) => {
    // Two bands of glass with the kink between them: the front door's pane sits low, and behind a pillar that leans forward the line steps up and runs level to the tail.
    const front = [[7.5, 1.95, 1], [7.52, 1.3, 1], [7.7, 1.13, 1], [8.95, 1.12, 1], [10.38, 1.14, 1], [10.55, 1.95, 1]], back = [[10.6, 1.14, 1], [15.15, 1.14, 1], [15.32, 1.5], [15.3, 1.87, 1], [12.5, 1.84], [10.9, 1.72, 1]];
    for (const p of [front, back]) { k.fill(k.g, 'side', sp(k, p), black, [black, 9]); k.glass('side', sp(k, p)); }
    k.stroke('side', sp(k, [[8.05, 1.95], [8.12, 1.5], [8.25, 1.14]]), '#0a0b0c', 6); // the fixed pane ahead of the front door
    k.stroke('side', sp(k, [[12.36, 1.14], [12.4, 1.84]]), '#0a0b0c', 26); // the pillar behind the sliding door
    k.stroke('side', sp(k, [[7.45, 2.0], [9, 2.0], [10.62, 2.0, 1], [10.92, 1.775, 1], [12.5, 1.89], [15.36, 1.92], [15.42, 1.5], [15.25, 1.1]]), DARK, 7); // dark chrome under the glass, with its Z-shaped step
    // Doors: the front one behind the wheel, the sliding one with its track under the rear quarter glass.
    for (const l of [[[7.75, 2.02], [8.0, 2.6], [8.0, 4.7]], [[10.67, 2.02], [10.67, 4.7]], [[12.36, 1.9], [12.36, 3.5]], [[8.0, 4.7], [11.9, 4.72]]]) { k.stroke('side', sp(k, l), LOW, 5); k.stroke('side', sp(k, l), HI, 2); }
    k.stroke('side', sp(k, [[12.45, 2.14], [15.4, 2.14]]), LOW, 7); k.stroke('side', sp(k, [[12.45, 2.12], [15.4, 2.12]]), HI, 2.5);
    k.stroke('side', sp(k, [[7.1, 2.02], [5.6, 2.06], [4.3, 2.04]]), HI, 2.5); // bonnet edge
    // Black paint has to show its shape: a bright edge along the shoulder from lamp to lamp, a crease low in the doors and a bright strip along the sills.
    k.stroke('side', sp(k, [[3.6, 2.62], [8, 2.5], [11, 2.46], [14, 2.46], [17.3, 2.5]]), 'rgba(170,180,190,.34)', 4); k.stroke('side', sp(k, [[3.6, 2.7], [8, 2.58], [11, 2.54], [14, 2.54], [17.3, 2.58]]), LOW, 6);
    k.stroke('side', sp(k, [[8.2, 4.1], [11, 3.95], [13.4, 3.8]]), 'rgba(170,180,190,.2)', 5); k.stroke('side', [[1.0, 0.33], [-1.02, 0.33]], DARK, 6);
    k.glass('top', tp(k, [[7.12, 0, 1], [7.16, 0.6], [7.4, 0.98, 1], [8.2, 0.99], [8.86, 0.97, 1], [8.92, 0.5], [8.94, 0, 1]])); k.fill(k.g, 'top', tp(k, [[7.0, 0, 1], [7.04, 0.6], [7.3, 1.02, 1], [7.4, 0.98, 1], [7.16, 0.6], [7.12, 0, 1]]), '#08090a');
    k.glass('top', lid(k, 9.5, 10.5, 0.62)); k.glass('top', lid(k, 11.0, 12.6, 0.62)); // the two moonroofs
    rearGlass(k, [[16.12, 0, 1], [16.14, 1.0], [16.3, 1.38, 1], [17.55, 1.5, 1], [17.6, 0.8], [17.62, 0, 1]]);
  },
  face: (k) => {
    k.warp = undefined; const g = k.g; // drawn in this car's own metres, not the donor's
    // One grille the full height of the nose, wide slats of dark chrome across it, the plate in the middle.
    const G = sym([[0, 1.1], [0.47, 1.095, 1], [0.5, 1.0, 1], [0.76, 0.975, 1], [0.79, 0.62, 1], [0.68, 0.37, 1], [0, 0.35]]); grille(k, G, 'plain', ['#1b1e21', 6]);
    g.save(); k.path(g, G.map(([z, y, c]) => [...k.at('nose', z, y), c ?? 0]), true); g.clip();
    for (let y = 0.4; y < 1.09; y += 0.078) { k.stroke('nose', [[-0.9, y], [0, y + 0.006], [0.9, y]], '#596067', 15); k.stroke('nose', [[-0.9, y + 0.014], [0, y + 0.02], [0.9, y + 0.014]], '#b4bbc1', 4); }
    g.restore(); k.fill(g, 'nose', [[-0.26, 0.645, 1], [0.26, 0.645, 1], [0.26, 0.535, 1], [-0.26, 0.535, 1]], '#0d0f11', ['#33383c', 2]); ring(k, 'nose', 1.02, 22);
    // Slim lamps in two tiers at the grille's top corners, and an upright blade of dark chrome at each corner of the bumper.
    headlamp(k, [[3.08, 1.0, 1], [3.12, 1.8], [3.2, 2.5], [3.42, 3.05, 1], [2.92, 3.02, 1], [2.72, 2.5], [2.63, 1.8], [2.6, 1.0, 1]], [[3.0, 1.06], [3.04, 1.8], [3.12, 2.5], [3.28, 2.95]], 6);
    for (const c of [k.g, k.e]) k.wrap(c, [[2.7, 1.08], [2.73, 1.8], [2.8, 2.45]], '', ['nose', 'side'], [c === k.g ? '#eef4f7' : '#fff', 3], true); eyes(k, [[2.86, 1.35], [2.87, 1.75], [2.89, 2.15]], 6);
    for (const s of [1, -1]) { k.fill(g, 'nose', [[0.81 * s, 0.88, 1], [0.9 * s, 0.86, 1], [0.9 * s, 0.4, 1], [0.8 * s, 0.38, 1]], black); k.fill(g, 'nose', [[0.835 * s, 0.86, 1], [0.875 * s, 0.85, 1], [0.87 * s, 0.42, 1], [0.825 * s, 0.4, 1]], DARK, ['#d3d7da', 2]); }
    k.fill(g, 'nose', [[-0.95, 0.33, 1], [0, 0.34], [0.95, 0.33, 1], [0.95, 0.1, 1], [-0.95, 0.1, 1]], black); k.stroke('nose', [[-0.7, 0.335], [0, 0.345], [0.7, 0.335]], DARK, 4);
    // Tail: lamps of curved feathers fanning out to the corners, joined by one line of light across the tailgate; the plate below, a bright strip and a black valance.
    k.fill(g, 'rear', [[-0.36, 1.2, 1], [0.36, 1.2, 1], [0.36, 1.115, 1], [-0.36, 1.115, 1]], '#2a0709');
    tail(k, [[0.33, 1.205, 1], [0.6, 1.25], [0.8, 1.27], [-2.3, 1.275, 0, 1], [-2.08, 1.19, 1, 1], [-2.28, 1.04, 0, 1], [0.8, 1.035], [0.55, 1.07], [0.33, 1.11, 1]], [[0.37, 1.158], [0.6, 1.15], [0.8, 1.148], [-2.32, 1.15, 0, 1], [-2.16, 1.17, 0, 1]], '#6d0d14', 15);
    for (const d of [-1, 1]) { const f = k.seen([[0.38, 1.158 + d * 0.022], [0.6, 1.155 + d * 0.06], [0.82, 1.152 + d * 0.085]], 15); k.bar(f, 0.006); for (const c of [k.g, k.e]) k.wrap(c, f, '', ['rear', 'side'], [c === k.g ? '#e0222a' : '#fff', 6], true); }
    for (const c of [k.g, k.e]) k.stroke('rear', [[-0.36, 1.158], [0.36, 1.158]], c === k.g ? '#e0222a' : '#fff', 7, c);
    ring(k, 'rear', 1.262, 17); k.fill(g, 'rear', [[-0.26, 0.99, 1], [0.26, 0.99, 1], [0.26, 0.88, 1], [-0.26, 0.88, 1]], '#0d0f11', ['#33383c', 2]); k.stroke('rear', [[-0.5, 1.02], [0.5, 1.02]], DARK, 5);
    const gate = [[-0.84, 1.3], [-0.86, 1.0], [-0.84, 0.66], [-0.7, 0.6], [0, 0.59], [0.7, 0.6], [0.84, 0.66], [0.86, 1.0], [0.84, 1.3]]; k.stroke('rear', gate, LOW, 6); k.stroke('rear', gate, HI, 2);
    k.fill(g, 'rear', [[-0.95, 0.4, 1], [0, 0.41], [0.95, 0.4, 1], [0.95, 0.1, 1], [-0.95, 0.1, 1]], black); k.stroke('rear', [[-0.8, 0.41], [0, 0.42], [0.8, 0.41]], DARK, 4);
    for (const s of [1, -1]) k.fill(g, 'rear', [[0.83 * s, 0.56, 1], [0.87 * s, 0.56, 1], [0.87 * s, 0.44, 1], [0.83 * s, 0.44, 1]], '#c2161c');
  },
  // A bright strip on each door handle; the spoiler over the tailgate's glass is the roof's own lip.
  parts: (_, __, at) => { const chrome = std('#d3d7da', 0.2, 0.9);
    return [...HANDLES.flatMap(([u, v]) => { const [x, y, z] = at!(u, v); return [1, -1].map((q) => box(0.17, 0.009, 0.036, chrome, [x, y + 0.004, q * z])); })]; },
};
/** Right-hand-drive cockpit, in the terms of src/cockpit.ts: a wide black dash with a bronze strip, instruments on a 12.3-inch screen, a 14-inch screen standing on the dash, a high console with the selector, brown leather. */
export const cockpit: Partial<Cockpit> = { wheel: { spokes: 3, trim: '#8a6a48', rim: '#1a1210' }, cluster: 'panel', glow: '#d0b48a', clusterInch: 12.3, screen: { kind: 'tablet', inch: 14 }, dash: { top: 1.4, colour: '#121314', band: '#6b4a2e', light: '#d0b48a', pad: '#4a2c1c', padV: [0.15, 0.22], line: [[-0.3, 0.03], [-0.12, 0], [0, 0.025], [0.012, 0.075], [0.012, 0.135], [0.035, 0.15], [0.03, 0.23], [-0.05, 0.3]] }, vents: 'rect', ventRing: '#8a6a48', climate: 'buttons', shift: 'lever', console: 'high', tunnel: '#1a1210', door: '#6b4a2e', seats: '#5a3220', inserts: '#6e4028', floor: '#17110e', hood: { w: 0.44, h: 0.1, l: 0.2, n: 4 }, stack: { w: 0.3, line: [[-0.3, 0.12], [0.035, 0.15], [0.06, 0.3], [0.13, 0.42]] } };
/** What the instruments show: a hybrid's power meter on the left, the speed in figures in the middle, a speedometer on the right. */
export const cluster: Make = (glow) => {
  const pwr: Dial = { x: 0.2, y: 0.55, r: 0.38, a0: 150, a1: 390, max: 6000, major: 2000, minor: 500, ink: '#cfd8e0', ring: glow, num: 0 }, spd: Dial = { x: 0.8, y: 0.55, r: 0.38, a0: 135, a1: 405, max: 220, major: 20, minor: 10, every: 2, ink: INK, ring: glow, num: 0.14, at: 0.68 };
  return { needles: [pin('tacho', pwr, '#fff', 0.5), pin('speedo', spd, '#fff', 0.5)], kmh: { x: 0.5, y: 0.4, h: 0.3, colour: '#fff' }, draw: (g, W, H) => {
    shade(g, W, H, '#07090c', '#14100b'); halo(g, W * 0.5, H * 0.9, H * 0.7, 'rgba(208,180,138,.16)');
    for (const d of [pwr, spd]) { dial(g, W, H, d); dot(g, W * d.x, H * d.y, H * d.r * 0.48, '#0b0d10'); arc(g, W * d.x, H * d.y, H * d.r * 0.48, 0, 360, glow, 2); }
    arc(g, W * pwr.x, H * pwr.y, H * pwr.r * 0.92, 150, 200, '#3d8bff', H * 0.025); arc(g, W * pwr.x, H * pwr.y, H * pwr.r * 0.92, 200, 300, '#3aa655', H * 0.025);
    T(g, 'CHG', W * 0.085, H * 0.83, H * 0.05, '#7fb0ff'); T(g, 'ECO', W * 0.14, H * 0.2, H * 0.05, '#7fd09a'); T(g, 'PWR', W * 0.3, H * 0.28, H * 0.05, INK); T(g, 'EV', W * pwr.x, H * 0.55, H * 0.1, '#7fd09a', 'center', 700);
    T(g, 'km/h', W * 0.5, H * 0.6, H * 0.055, '#b9ad9a'); T(g, 'D', W * spd.x, H * 0.52, H * 0.15, '#fff', 'center', 600); T(g, '612 km', W * spd.x, H * 0.66, H * 0.045, '#b9ad9a');
    sideView(g, W * 0.5, H * 0.82, W * 0.1, '#d9d2c6', 0.9); T(g, 'E', W * 0.4, H * 0.93, H * 0.045, INK); segs(g, W * 0.42, H * 0.915, W * 0.16, H * 0.03, 8, 6, glow); T(g, 'F', W * 0.6, H * 0.93, H * 0.045, INK); T(g, '12:00', W * 0.5, H * 0.1, H * 0.06, INK); T(g, '27°C', W * 0.62, H * 0.1, H * 0.045, '#b9ad9a');
  } };
};
/** What the centre screen shows: shortcuts down the driver's side, the map across the rest, the heating along the bottom. */
export const centre: Face = { draw: (g, W, H) => {
  shade(g, W, H, '#161b22', BLACK); rr(g, 0, H * 0.84, W, H * 0.16, 0, '#0c0e11');
  for (const [a, b, c, d] of [[0.02, 0.7, 0.86, 0.25], [0.2, 0.02, 0.42, 0.84], [0.02, 0.36, 0.5, 0.2], [0.45, 0.5, 0.86, 0.72], [0.62, 0.02, 0.7, 0.84]]) line(g, [W * a, H * b, W * c, H * d], '#2c3642', H * 0.028);
  line(g, [W * 0.3, H * 0.8, W * 0.34, H * 0.52, W * 0.66, H * 0.36, W * 0.68, H * 0.1], '#4a9bff', H * 0.02); glyph(g, 'nav', W * 0.34, H * 0.54, H * 0.09, '#fff');
  rr(g, W * 0.03, H * 0.05, W * 0.3, H * 0.12, H * 0.03, 'rgba(10,12,15,.85)'); T(g, '1.2 km', W * 0.05, H * 0.11, H * 0.06, '#fff', 'left', 600); T(g, 'Karak Highway', W * 0.17, H * 0.11, H * 0.04, '#b9c2cc', 'left');
  rr(g, W * 0.88, 0, W * 0.12, H * 0.84, 0, '#0c0e11'); ['nav', 'note', 'phone', 'cam', 'gear'].forEach((q, i) => glyph(g, q, W * 0.94, H * (0.1 + i * 0.16), H * 0.065, i ? '#c9ced2' : '#d0b48a'));
  T(g, '12:00', W * 0.8, H * 0.07, H * 0.05, '#fff', 'right'); for (const x of [0.14, 0.8]) T(g, '‹  22.0  ›', W * x, H * 0.92, H * 0.06, '#fff'); glyph(g, 'fan', W * 0.47, H * 0.92, H * 0.06, '#fff'); T(g, 'AUTO', W * 0.56, H * 0.92, H * 0.04, '#d0b48a');
} };
/** Two front seats, two lounge chairs with armrests and leg rests in the second row, and a bench in the third. */
export function seats(s: CarSpec, x: number, base: number): Object3D[] {
  const L = std('#5a3220', 0.55), I = std('#6e4028', 0.6), K = std('#141517', 0.7), out: Object3D[] = [], len = s.h - 0.4 - base;
  const chair = (cx: number, z: number, w: number, lean: number, rests: number[]) => {
    const back = box(0.14, len, w, L, [cx - 0.2 - Math.sin(lean) * len * 0.5, base + len * 0.5, z]), pad = box(0.03, len * 0.72, w * 0.55, I, [cx - 0.13 - Math.sin(lean) * len * 0.5, base + len * 0.5, z]); back.rotation.z = pad.rotation.z = lean;
    out.push(box(0.5, 0.15, w, L, [cx + 0.06, base + 0.01, z]), back, pad, ...rests.map((q) => { const h = box(0.1, 0.17, 0.26, L, [cx - 0.215 - Math.sin(lean) * (len + 0.1), base + len + 0.1, z + q]); h.rotation.z = lean * 0.6; return h; }));
  };
  for (const z of [-0.37, 0.37]) chair(x, z, 0.5, 0.32, [0]);
  for (const z of [-0.4, 0.4]) { chair(x - 1.12, z, 0.58, 0.46, [0]); const rest = box(0.36, 0.05, 0.46, L, [x - 0.66, base - 0.11, z]); rest.rotation.z = -0.6; out.push(rest, ...[-1, 1].map((q) => box(0.44, 0.07, 0.1, K, [x - 1.12, base + 0.2, z + q * 0.33]))); }
  chair(x - 2.0, 0, s.w - 0.62, 0.28, [-0.42, 0.42]);
  return out;
}
