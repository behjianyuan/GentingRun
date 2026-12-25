import type { Cockpit } from '../cockpit';
import { band, black, both, chrome, grille, headlamp, eyes, plate, rearGlass, saloon, seam, sp, sym, tail, type Look } from '../more';
import { arc, BLACK, dial, type Dial, dot, type Face, FACE, glyph, INK, line, type Make, pin, rr, segs, shade, side, T } from '../screens';

/** A plain bright ring where the maker's badge sits: no logo is drawn. */
const ring = (k: Parameters<Look['face']>[0], view: 'nose' | 'rear', y: number, r = 15) => { const [x, py] = k.at(view, 0, y); for (const [q, c] of [[r, chrome], [r - 5, black]] as const) { k.g.fillStyle = c; k.g.beginPath(); k.g.arc(x, py, q, 0, 7); k.g.fill(); } };
/**
 * Perodua Myvi 1.5 AV, third generation after the 2022 facelift, drawn by hand from memory of side-on and three-quarter photographs:
 * a short five-door wedge. A stubby bonnet, the screen well forward, a roof that peaks over the front seats and runs nearly level
 * to a spoiler over an upright hatch, and a waist that climbs all the way back. No maker badges.
 */
export const look: Look = { id: 'myvi', from: 'hrv', rim: 'split', trim: 'paint', sill: 0.2, roof: 1.1, flat: 0.85, handle: [[9.85, 2.52], [12.2, 2.4]],
  cuts: [[1.93, 0.21, 0.21], [1.99, 0.38, 0.38], [2.0, 0.57, 0.58], [1.96, 0.75, 0.76], [1.87, 0.845, 0.845], [1.7, 0.925, 0.91], [1.47, 0.98, 0.94], [1.2, 1.025, 0.955], [0.68, 1.275, 0.95], [0.14, 1.47, 0.955], [-0.15, 1.505, 0.965], [-0.45, 1.515, 0.985],
    [-0.85, 1.508, 1.025], [-1.15, 1.49, 1.05, 1.01], [-1.4, 1.468, 1.075, 1.03], [-1.56, 1.458, 1.09, 1.05], [-1.66, 1.437, 1.085, 1.06], [-1.775, 1.2, 1.05, 1.06], [-1.86, 1.04, 0.99, 1.06], [-1.88, 0.84, 0.82, 1.06], [-1.895, 0.58, 0.58, 1.06], [-1.84, 0.28, 0.28, 1.05]],
  side: (k) => { saloon(k, 7.75, 10.25, 13.45, 14.2, 7.3, 13.0); k.stroke('side', sp(k, [[12.55, 1.2], [12.6, 1.93]]), '#0a0b0c', 11); // the fixed pane at the back of the rear door
    k.glass('side', sp(k, [[7.68, 1.93, 1], [8.45, 1.4], [8.95, 1.14, 1], [8.3, 1.15], [7.6, 1.2, 1], [7.3, 1.55], [7.25, 1.93, 1]])); // the small fixed pane ahead of the front door, which leaves only a slim pillar beside the screen
    k.stroke('side', sp(k, [[4.4, 2.85], [8, 2.72], [10, 2.58], [12.2, 2.44], [14.5, 2.34], [17, 2.3]]), 'rgba(30,0,6,.34)', 7); k.stroke('side', sp(k, [[4.4, 2.8], [8, 2.67], [10, 2.53], [12.2, 2.39], [14.5, 2.29], [17, 2.25]]), 'rgba(255,190,200,.18)', 4); // the crease climbing through the handles to the lamps
    k.stroke('side', sp(k, [[8, 4.25], [10.5, 4.1], [13, 3.9]]), 'rgba(30,0,6,.22)', 6); // a second crease low on the doors, rising with it
    k.fill(k.g, 'side', [[0.92, 0.275, 1], [-0.92, 0.3, 1], [-0.92, 0.1, 1], [0.92, 0.1, 1]], black); // side skirts
    rearGlass(k, [[16.15, 0], [16.2, 0.8], [16.45, 1.25], [17.2, 1.32], [17.32, 0.7], [17.34, 0]]); }, face: (k) => {
    // big lamps swept back along the wings; between them a black barred grille that narrows downwards, a bright line along its top; the plate on the painted bumper, and a wide black intake below that widens towards the road
    grille(k, sym([[0, 0.795], [0.5, 0.79, 1], [0.36, 0.635, 1], [0, 0.63]]), 'bars', [black, 4]); k.stroke('nose', [[-0.47, 0.775], [0, 0.78], [0.47, 0.775]], chrome, 4); ring(k, 'nose', 0.715, 15);
    plate(k, 'nose', 0.49); grille(k, sym([[0, 0.455], [0.46, 0.45, 1], [0.6, 0.3, 1], [0.5, 0.265, 1], [0, 0.26]]), 'hex', [black, 5]);
    headlamp(k, [[2.99, 0.98, 1], [3.06, 1.6], [3.3, 2.2], [4.3, 2.56, 1], [3.42, 2.72], [2.56, 2.52, 1], [2.4, 1.8], [2.52, 1.02, 1]], [[2.93, 1.05], [3.0, 1.65], [3.22, 2.2], [3.9, 2.5]], 5); eyes(k, [[2.68, 1.45], [2.74, 1.9]], 9);
    // an upright black fang at each corner of the bumper with a line of light standing in it, and a bright lip under a black chin
    both((s) => { k.fill(k.g, 'nose', [[0.73 * s, 0.61, 1], [0.85 * s, 0.6, 1], [0.87 * s, 0.33, 1], [0.76 * s, 0.295, 1]], black);
      for (const c of [k.g, k.e]) k.stroke('nose', [[0.79 * s, 0.575], [0.81 * s, 0.36]], c === k.g ? '#eef4f7' : '#fff', 7, c); });
    band(k, 'nose', 0.235); k.stroke('nose', [[-0.66, 0.243], [0, 0.25], [0.66, 0.243]], chrome, 5); k.fill(k.g, 'side', [[1.72, 0.235, 1], [2.4, 0.235, 1], [2.4, 0.1, 1], [1.72, 0.1, 1]], black);
    // compact lamps high at the corners running in onto the hatch, a plain ring between them, and a black lower bumper carrying the plate, with an upright reflector at each corner
    tail(k, [[17.6, 0.65, 1], [17.25, 1.5], [16.9, 2.0], [16.75, 2.32, 1], [17.9, 2.32, 1], [18.3, 1.5], [18.3, 0.65, 1]], [[17.95, 0.75], [17.8, 1.5], [17.4, 2.15]], '#7a0e15'); ring(k, 'rear', 1.07, 15);
    k.stroke('rear', [[-0.585, 1.2], [-0.625, 1.0], [-0.61, 0.76], [-0.5, 0.69], [0, 0.68], [0.5, 0.69], [0.61, 0.76], [0.625, 1.0], [0.585, 1.2]], seam, 3); // the hatch's seam
    k.fill(k.g, 'rear', [[-0.44, 0.67, 1], [0.44, 0.67, 1], [0.54, 0.46, 1], [-0.54, 0.46, 1]], black); plate(k, 'rear', 0.52); band(k, 'rear', 0.47); k.fill(k.g, 'side', [[-1.84, 0.47, 1], [-2.4, 0.47, 1], [-2.4, 0.1, 1], [-1.84, 0.1, 1]], black); // the bumper's black runs round the corner at one height
    both((s) => k.fill(k.g, 'rear', [[0.6 * s, 0.6, 1], [0.64 * s, 0.6, 1], [0.64 * s, 0.49, 1], [0.6 * s, 0.49, 1]], '#c2161c', [black, 5]));
  },
};
/**
 * Right-hand-drive cockpit, in the terms of src/cockpit.ts: black with red touches. Two real dials under a hood with a small colour
 * display between them, a floating touchscreen between two vents on a layered dash, the heating on a panel with its own display,
 * a three-spoke wheel, a plain lever in a low console and a hand brake.
 */
export const cockpit: Partial<Cockpit> = { brake: true, climate: 'buttons', door: '#8a1820', wheel: { spokes: 3, trim: '#b4b9be' }, cluster: 'dials', dials: 2, glow: '#ff5a3a', screen: { kind: 'tablet', inch: 8 },
  dash: { colour: '#141517', band: '#232528', line: [[-0.3, 0.03], [-0.11, 0], [-0.01, 0.025], [0.01, 0.07], [0, 0.085], [0, 0.13], [0.028, 0.15], [0.02, 0.24], [-0.07, 0.3]], r: 0.015 }, vents: 'rect', ventRing: '#b4b9be', shift: 'lever', console: 'low',
  seats: '#1a1b1e', inserts: '#4a1218', hood: { w: 0.37, h: 0.1, l: 0.2, n: 2.8 }, stack: { w: 0.24, line: [[-0.3, 0.13], [0.028, 0.15], [0.05, 0.3], [0.1, 0.52]] } };
/** What the instruments show: revs on the left and speed on the right, white on black with red needles, and the trip display between them. */
export const cluster: Make = (glow, at) => {
  const rev: Dial = { x: at[0].x, y: 0.54, r: at[0].r, a0: 135, a1: 405, max: 8000, major: 1000, minor: 500, div: 1000, red: 6500, ink: INK, fill: FACE, num: 0.17, at: 0.68 }, spd: Dial = { x: at[1].x, y: 0.54, r: at[1].r, a0: 135, a1: 405, max: 200, major: 20, minor: 10, ink: INK, fill: FACE, num: 0.13, at: 0.68 };
  return { needles: [pin('tacho', rev, glow), pin('speedo', spd, glow)], draw: (g, W, H) => {
    g.fillStyle = BLACK; g.fillRect(0, 0, W, H); for (const d of [rev, spd]) { dial(g, W, H, d); arc(g, W * d.x, H * d.y, H * d.r * 1.03, 0, 360, '#7a1218', H * d.r * 0.03); }
    T(g, 'x1000r/min', W * rev.x, H * 0.54 + H * rev.r * 0.42, H * rev.r * 0.1, '#9aa0a6'); T(g, 'km/h', W * spd.x, H * 0.54 + H * spd.r * 0.42, H * spd.r * 0.13, '#9aa0a6');
    rr(g, W * 0.435, H * 0.2, W * 0.13, H * 0.66, H * 0.03, '#0a1a2e', '#2a4a70', 2); T(g, 'D', W * 0.5, H * 0.3, H * 0.13, '#fff', 'center', 700); side(g, W * 0.5, H * 0.56, W * 0.09, '#d7dde2', 0.5);
    T(g, '17.4 km/l', W * 0.5, H * 0.66, H * 0.055, '#bcd3ea'); segs(g, W * 0.46, H * 0.75, W * 0.08, H * 0.035, 8, 6, '#3aa655'); T(g, 'E', W * 0.447, H * 0.77, H * 0.045, INK); T(g, 'F', W * 0.553, H * 0.77, H * 0.045, INK);
  } };
};
/** What the centre screen shows: the time and the radio over a row of large shortcuts, edged in red. */
export const centre: Face = { draw: (g, W, H) => {
  shade(g, W, H, '#16181d', BLACK); T(g, '12:30', W * 0.05, H * 0.1, H * 0.085, '#fff', 'left'); T(g, 'FM 98.8', W * 0.95, H * 0.1, H * 0.055, '#c9ced2', 'right'); line(g, [W * 0.04, H * 0.19, W * 0.96, H * 0.19], '#c2161c', 3);
  ['radio', 'note', 'phone', 'nav', 'cam'].forEach((kind, i) => { const x = W * (0.115 + i * 0.1925), w = W * 0.17, y = H * 0.27, h = H * 0.44; rr(g, x - w / 2, y, w, h, H * 0.03, i === 0 ? '#3a1216' : '#23262c', i === 0 ? '#c2161c' : '#3a3f47', 2);
    glyph(g, kind, x, y + h * 0.42, h * 0.36, '#fff'); T(g, ['Radio', 'Media', 'Phone', 'Smart Link', 'Camera'][i], x, y + h * 0.82, H * 0.048, '#dfe3e6'); });
  for (let i = 0; i < 3; i++) dot(g, W * (0.47 + i * 0.03), H * 0.79, H * 0.012, i ? '#4a4f55' : '#fff');
  ['home', 'grid', 'gear'].forEach((kind, i) => glyph(g, kind, W * (0.08 + i * 0.08), H * 0.91, H * 0.055, '#c9ced2')); T(g, '24.0°C', W * 0.93, H * 0.91, H * 0.055, '#fff', 'right'); glyph(g, 'fan', W * 0.76, H * 0.91, H * 0.055, '#c9ced2');
} };
