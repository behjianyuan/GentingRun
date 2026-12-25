import * as THREE from 'three';
import type { Object3D } from 'three';
import type { CarSpec } from '../cars';
import type { Cockpit } from '../cockpit';
import { back, band, black, both, box, chrome, eyes, grille, headlamp, lid, plate, rearGlass, saloon, seam, sp, std, sym, tail } from '../more';
import type { Look } from '../more';
import { arc, BLACK, Dial, dial, dot, Face, glyph, halo, INK, line, Make, pin, rr, segs, shade, side, T } from '../screens';

const ring = (k: Parameters<Look['face']>[0], view: 'nose' | 'rear', y: number, r = 19) => { const [x, py] = k.at(view, 0, y); for (const [q, c] of [[r, chrome], [r - 5, black]] as const) { k.g.fillStyle = c; k.g.beginPath(); k.g.arc(x, py, q, 0, 7); k.g.fill(); } };
/**
 * Toyota Innova Zenix 2.0 HEV, drawn by hand from memory of side-on and three-quarter photographs: a tall seven-seater with a high
 * blunt nose, a nearly level bonnet, the screen raked up to a long flat roof, a waist that climbs behind the rear door and an upright tail
 * under a roof lip. Black sills and wheel surrounds. No maker badges: a plain ring where each would sit.
 */
export const look: Look = { id: 'innova', from: 'x70', rim: 'split', sill: 0.28, roof: 1.06, flat: 0.75, handle: [[10.1, 2.45], [12.25, 2.45]], parts: rails,
  cuts: [[2.3, 0.29, 0.29], [2.36, 0.5, 0.5], [2.375, 0.78, 0.79], [2.34, 1.05, 1.06], [2.2, 1.115, 1.1], [1.9, 1.15, 1.12], [1.55, 1.175, 1.135], [1.2, 1.2, 1.15], [0.68, 1.47, 1.16], [0.17, 1.725, 1.17], [-0.15, 1.775, 1.18], [-0.6, 1.793, 1.19],
    [-1.05, 1.795, 1.21], [-1.5, 1.787, 1.24], [-1.9, 1.77, 1.265], [-2.24, 1.745, 1.275], [-2.285, 1.69, 1.265], [-2.33, 1.42, 1.19], [-2.365, 1.17, 1.08], [-2.38, 0.9, 0.87], [-2.39, 0.6, 0.6], [-2.34, 0.3, 0.3]],
  side: (k) => {
    saloon(k, 7.72, 10.45, 12.3, 12.38, 7.3, 12.6, [1.425, 0.351, 0.389]);
    // the black pillar behind the rear door and the quarter window, whose lower edge climbs to the tail
    k.fill(k.g, 'side', sp(k, [[12.2, 1.93, 1], [12.75, 1.9, 1], [12.75, 1.17, 1], [12.2, 1.16, 1]]), black);
    const q = [[12.68, 1.9, 1], [13.4, 1.8], [14.3, 1.72, 1], [14.1, 1.24, 1], [12.68, 1.18, 1]]; k.fill(k.g, 'side', sp(k, q), black, [black, 9]); k.glass('side', sp(k, q));
    { const p = [[7.8, 1.9, 1], [8.5, 1.42], [9.0, 1.16, 1], [9.0, 1.07, 1], [8.4, 1.09], [7.97, 1.3], [7.8, 1.6]]; k.fill(k.g, 'side', sp(k, p), black, [black, 4]); k.glass('side', sp(k, p)); } // the fixed pane ahead of the front door, which keeps the pillar slim
    k.stroke('side', sp(k, [[7.45, 1.97], [10.4, 1.975], [12.6, 1.96], [13.4, 1.85], [14.3, 1.77]]), chrome, 4); // bright strip under the windows
    k.stroke('side', sp(k, [[4.4, 2.5], [7.5, 2.4], [10.5, 2.36], [13.2, 2.3], [17.2, 2.3]]), 'rgba(20,14,8,.34)', 7); k.stroke('side', sp(k, [[4.4, 2.44], [7.5, 2.34], [10.5, 2.3], [13.2, 2.24], [17.2, 2.24]]), 'rgba(255,240,220,.16)', 5); // the shoulder crease, lamp to lamp
    k.stroke('side', [[0.95, 0.47], [-0.95, 0.47]], '#9aa0a4', 5); // a bright strip in the sill cladding
    k.fill(k.g, 'top', lid(k, 9.45, 12.3, 0.78), '#08090a'); k.stroke('top', lid(k, 14.5, 15.0, 0.9), seam, 3); rearGlass(k, [[16.12, 0, 1], [16.15, 0.9], [16.3, 1.2, 1], [17.45, 1.25, 1], [17.55, 0.7], [17.57, 0, 1]]);
  },
  face: (k) => {
    // a tall six-sided black grille in a thick silver frame, slim swept lamps running out of its top corners, and a strip of light low at each corner over a silver skid plate
    grille(k, sym([[0, 0.925], [0.47, 0.92, 1], [0.63, 0.76, 1], [0.5, 0.48, 1], [0, 0.47]]), 'hex', ['#aeb4b9', 13]); for (const y of [0.83, 0.74, 0.65]) k.stroke('nose', [[-0.56, y], [0.56, y]], '#2f3539', 5);
    ring(k, 'nose', 0.845); plate(k, 'nose', 0.52);
    headlamp(k, [[2.99, 1.12, 1], [3.08, 1.8], [3.24, 2.35], [3.72, 2.86, 1], [3.22, 2.9, 1], [2.84, 2.4], [2.7, 1.7], [2.68, 1.15, 1]], [[2.95, 1.2], [3.03, 1.8], [3.2, 2.4], [3.52, 2.8]], 5); eyes(k, [[2.83, 1.45], [2.88, 1.9]], 8);
    band(k, 'nose', 0.4, true); k.fill(k.g, 'nose', [[-0.52, 0.385, 1], [0, 0.4], [0.52, 0.385, 1], [0.45, 0.3, 1], [-0.45, 0.3, 1]], '#9aa0a4', ['#6d7377', 2]);
    both((s) => { k.fill(k.g, 'nose', [[0.67 * s, 0.6, 1], [0.9 * s, 0.63, 1], [0.91 * s, 0.44, 1], [0.7 * s, 0.42, 1]], black); const l = [[0.7 * s, 0.555], [0.88 * s, 0.57]]; k.stroke('nose', l, '#eef4f7', 7); k.stroke('nose', l, '#fff', 7, k.e); k.stroke('nose', [[0.72 * s, 0.5], [0.88 * s, 0.51]], '#3a4044', 4); });
    // wide slim lamps round the corners joined by a black garnish with a bright line, the plate in the tailgate, and a black bumper with a silver skid plate and a reflector at each corner
    k.fill(k.g, 'rear', [[-0.42, 1.15, 1], [0.42, 1.15, 1], [0.42, 1.045, 1], [-0.42, 1.045, 1]], black); k.stroke('rear', [[-0.38, 1.135], [0, 1.14], [0.38, 1.135]], chrome, 4);
    tail(k, [[0.34, 1.065, 1], [0.6, 1.15], [0.74, 1.16], [-1.98, 1.165, 0, 1], [-1.84, 1.12, 1, 1], [-2.0, 1.05, 0, 1], [0.74, 1.045], [0.6, 1.045]], [[0.4, 1.085], [0.6, 1.105], [0.74, 1.11], [-2.03, 1.11, 0, 1], [-1.92, 1.105, 0, 1]], '#7a0e15', 15);
    k.fill(k.g, 'side', [[-1.84, 1.12, 1], [-1.98, 1.165], [-2.4, 1.165, 1], [-2.4, 1.05, 1], [-2.0, 1.05]], '#7a0e15', ['#1a0406', 4]); { const run = [[-1.92, 1.105], [-2.05, 1.11], [-2.35, 1.11]]; k.stroke('side', run, '#e0222a', 9); k.stroke('side', run, '#fff', 9, k.e); } // the lamps' ends on the flanks
    back(k, 'x70'); ring(k, 'rear', 0.94, 17); band(k, 'rear', 0.52, true); k.fill(k.g, 'rear', [[-0.5, 0.4, 1], [0, 0.41], [0.5, 0.4, 1], [0.44, 0.31, 1], [-0.44, 0.31, 1]], '#9aa0a4', ['#6d7377', 2]);
    both((s) => k.fill(k.g, 'rear', [[0.62 * s, 0.6, 1], [0.86 * s, 0.6, 1], [0.86 * s, 0.57, 1], [0.62 * s, 0.57, 1]], '#c2161c'));
  } };
/** Silver roof rails. */
function rails(_: unknown, __: CarSpec, at?: (u: number, v: number) => [number, number, number]) {
  const m = std('#b4babf', 0.35, 0.6), out: Object3D[] = [], [x0, y0, z] = at!(9.9, 0.92), [x1, y1] = at!(14.3, 0.92);
  for (const q of [1, -1]) { out.push(box(x0 - x1, 0.022, 0.035, m, [(x0 + x1) / 2, (y0 + y1) / 2 + 0.038, q * z])); for (const [x, y] of [[x0 - 0.06, y0], [(x0 + x1) / 2, (y0 + y1) / 2 + 0.006], [x1 + 0.06, y1]]) out.push(box(0.1, 0.04, 0.03, m, [x, y + 0.015, q * z])); }
  return out;
}
/**
 * Right-hand-drive cockpit, in the terms of src/cockpit.ts: a tall level dash in black over dark brown, a 10-inch tablet standing on it,
 * the instruments (a 7-inch display between a power meter and a speedometer, drawn here as one panel) under a hood, and the gear
 * lever up on a raised centre stack.
 */
export const cockpit: Partial<Cockpit> = { wheel: { spokes: 3, trim: '#b4b9be' }, cluster: 'panel', glow: '#7fd2ff', clusterInch: 10, screen: { kind: 'tablet', inch: 10 }, dash: { top: 1.19, colour: '#141517', pad: '#46301f', light: '#aeb4b9', line: [[-0.3, 0.02], [-0.09, 0], [0, 0.025], [0.012, 0.075], [0.012, 0.15], [0.035, 0.17], [0.03, 0.26], [-0.05, 0.3]], padV: [0.085, 0.15] }, vents: 'rect', climate: 'buttons', shift: 'lever', high: true, console: 'normal', cups: 'dash', door: '#46301f', seats: '#3d2a1e', inserts: '#2a1d15', hood: { w: 0.4, h: 0.105, l: 0.2, n: 3.2 }, stack: { w: 0.25, line: [[-0.3, 0.13], [0.035, 0.17], [0.09, 0.3], [0.14, 0.42]] } };
/** What the instruments show: the hybrid's power meter on the left, the speedometer on the right, and between them the drive display with the speed in figures. */
export const cluster: Make = (glow, at) => {
  const pwr: Dial = { x: at[0].x, y: 0.54, r: at[0].r, a0: 150, a1: 390, max: 6000, major: 1000, ink: '#9aa7b2', num: 0 }, spd: Dial = { x: at[1].x, y: 0.54, r: at[1].r, a0: 135, a1: 405, max: 220, major: 20, minor: 10, every: 2, ink: INK, ring: '#5a6570', num: 0.14, at: 0.68 };
  return { needles: [pin('tacho', pwr, '#f2f6fa', 0.45), pin('speedo', spd, '#f2f6fa', 0.45)], kmh: { x: 0.5, y: 0.36, h: 0.2, colour: '#fff' }, draw: (g, W, H) => {
    shade(g, W, H, '#05080c', '#0a141d'); halo(g, W * 0.5, H * 0.5, H * 0.55, 'rgba(70,160,220,.16)');
    dial(g, W, H, pwr); dial(g, W, H, spd); { const x = W * pwr.x, y = H * pwr.y, r = H * pwr.r; arc(g, x, y, r, 150, 205, '#3a8fe0', r * 0.07); arc(g, x, y, r, 209, 300, '#3ab26a', r * 0.07); arc(g, x, y, r, 304, 390, '#e8edf0', r * 0.07); T(g, 'CHG', x - r * 0.52, y + r * 0.02, r * 0.13, '#3a8fe0', 'center', 600); T(g, 'ECO', x - r * 0.05, y - r * 0.6, r * 0.13, '#3ab26a', 'center', 600); T(g, 'PWR', x + r * 0.52, y + r * 0.02, r * 0.13, '#e8edf0', 'center', 600); }
    for (const d of [pwr, spd]) { dot(g, W * d.x, H * d.y, H * d.r * 0.4, '#0a1017'); arc(g, W * d.x, H * d.y, H * d.r * 0.4, 0, 360, glow, 2); }
    T(g, 'EV', W * pwr.x, H * 0.54, H * 0.1, '#3ab26a', 'center', 700); T(g, 'km/h', W * spd.x, H * 0.54, H * 0.06, '#aeb9c6');
    rr(g, W * 0.39, H * 0.14, W * 0.22, H * 0.74, H * 0.03, 'rgba(10,18,26,.8)', '#24323e', 2); T(g, 'km/h', W * 0.5, H * 0.5, H * 0.05, '#aeb9c6'); side(g, W * 0.5, H * 0.74, W * 0.12, '#cfd8e2', 0.8); T(g, 'D', W * 0.42, H * 0.21, H * 0.09, '#fff', 'center', 700); T(g, 'ECO', W * 0.57, H * 0.21, H * 0.05, '#3ab26a', 'center', 600);
    T(g, 'E', W * 0.415, H * 0.82, H * 0.045, INK); segs(g, W * 0.43, H * 0.805, W * 0.14, H * 0.03, 8, 6, glow); T(g, 'F', W * 0.585, H * 0.82, H * 0.045, INK); T(g, '24.6 km/l', W * 0.5, H * 0.93, H * 0.045, '#aeb9c6');
  } };
};
/** What the centre screen shows: a clock bar, a column of shortcuts at the driver's side, a map tile, the radio and the hybrid's energy flow. */
export const centre: Face = { draw: (g, W, H) => {
  shade(g, W, H, '#10161d', BLACK); rr(g, W * 0.9, 0, W * 0.1, H, 0, '#0a0e13'); ['home', 'nav', 'note', 'phone', 'gear'].forEach((k, i) => glyph(g, k, W * 0.95, H * (0.14 + i * 0.18), H * 0.06, i ? '#c9d2da' : '#7fd2ff'));
  T(g, '10:25', W * 0.04, H * 0.075, H * 0.06, '#fff', 'left'); T(g, '27 °C', W * 0.86, H * 0.075, H * 0.045, '#c9d2da', 'right');
  rr(g, W * 0.03, H * 0.15, W * 0.44, H * 0.76, H * 0.025, '#172533', '#2c4458', 2); for (const [a, b, c, d] of [[0.05, 0.8, 0.45, 0.4], [0.12, 0.2, 0.3, 0.88], [0.05, 0.5, 0.45, 0.62]]) line(g, [W * a, H * b, W * c, H * d], '#2b4257', H * 0.02); glyph(g, 'nav', W * 0.25, H * 0.56, H * 0.1, '#7fd2ff'); T(g, 'Map', W * 0.055, H * 0.21, H * 0.045, '#fff', 'left');
  rr(g, W * 0.49, H * 0.15, W * 0.39, H * 0.34, H * 0.025, '#1b2a38'); T(g, 'Radio', W * 0.51, H * 0.21, H * 0.045, '#fff', 'left'); glyph(g, 'radio', W * 0.56, H * 0.36, H * 0.1, '#7fd2ff'); T(g, 'FM 98.8', W * 0.73, H * 0.36, H * 0.065, '#fff');
  rr(g, W * 0.49, H * 0.53, W * 0.39, H * 0.38, H * 0.025, '#1b2a38'); T(g, 'Energy', W * 0.51, H * 0.59, H * 0.045, '#fff', 'left'); side(g, W * 0.66, H * 0.85, W * 0.2, '#cfd8e2', 0.8); rr(g, W * 0.8, H * 0.66, W * 0.05, H * 0.14, 3, undefined, '#3ab26a', 2); segs(g, W * 0.806, H * 0.7, W * 0.04, H * 0.06, 3, 2, '#3ab26a'); line(g, [W * 0.73, H * 0.76, W * 0.8, H * 0.74], '#3ab26a', 3);
} };
/** Three rows: two front seats, two captain's chairs with armrests, and a low bench for three at the back, in dark brown with darker centres. */
export function seats(s: CarSpec, x: number, base: number): Object3D[] {
  const out: Object3D[] = [], hide = std('#3d2a1e', 0.55), inlay = std('#2a1d15', 0.6), top = s.h - 0.4;
  const seat = (sx: number, z: number, w: number, lean: number, rests: number[], len = top - base, arms = false) => {
    const put = (l: number, h: number, d: number, m: THREE.Material, px: number, py: number, pz: number, tilt = 0) => { const q = box(l, h, d, m, [px, py, pz]); q.rotation.z = tilt; out.push(q); }, bx = sx - 0.2 - Math.sin(lean) * len * 0.5;
    put(0.5, 0.15, w, hide, sx + 0.06, base + 0.01, z); put(0.14, len, w, hide, bx, base + len * 0.5, z, lean); put(0.03, len * 0.72, w * 0.5, inlay, bx + 0.07, base + len * 0.5, z, lean); put(0.36, 0.03, w * 0.5, inlay, sx + 0.08, base + 0.085, z);
    for (const q of rests) put(0.1, 0.17, 0.25, hide, sx - 0.215 - Math.sin(lean) * (len + 0.1), base + len + 0.1, z + q, lean * 0.6);
    if (arms) for (const q of [-1, 1]) put(0.32, 0.045, 0.06, hide, sx - 0.02, base + 0.24, z + q * (w / 2 + 0.01));
  };
  for (const z of [-0.37, 0.37]) { seat(x, z, 0.5, 0.32, [0]); seat(x - 0.95, z, 0.5, 0.36, [0], top - base - 0.03, true); }
  seat(-s.wb / 2 - 0.25, 0, s.w - 0.62, 0.3, [-0.42, 0, 0.42], top - base - 0.14);
  return out;
}
