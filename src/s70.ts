import * as THREE from 'three';
import { Design, Row, Sheet, surface } from './body';

/**
 * Proton S70 1.5T i-GT Flagship X after the February 2026 facelift ("MC1"), in Marine Blue. No maker badges: a plain ring stands where the grille badge is.
 *
 * Published figures (Proton's own specification sheet for the 2026 S70, reproduced in paultan.org's launch report of 11 Feb 2026, and paultan.org's
 * data page for the Flagship X): 4,602 long, 1,809 wide, 1,466 high, wheelbase 2,627 mm; 205/50 R17 on two-tone alloys; turning radius 5.1 m; 1,330 kg.
 * Tracks 1,552 / 1,556 mm (auto-data.net). The car is Geely's fourth Emgrand (SS11; dh.geely.com gives that car 4,638 x 1,820, wheelbase 2,650, tracks
 * 1,549 / 1,551; Carmudi PH gives it 151 mm of ground clearance), with Proton's own nose, tail and bodykit.
 *
 * Neither Proton nor Geely publishes a dimensioned drawing with the overhangs (searched in English, Malay, Chinese and Russian), so the outline is measured
 * from paultan.org's photographs of a Marine Blue Flagship X (gallery of Feb 2026: Ext-6 side-on, Ext-4 head-on, Ext-5 tail-on), each laid under a render
 * taken with a camera fitted to the published wheelbase, length, height, width and tyre size (side: 8.27 m from the centre line, 0.81 m up, 34.3 deg across;
 * front: 4.9 m ahead of the nose, 1.14 m up; rear: 4.4 m behind the tail, 1.04 m up). Heights read this way are good to 2-3 cm. x from mid-wheelbase, y from the road, m:
 *   overhangs      front 0.89 (lip of the bodykit at x 2.20; painted bumper face 2.17), rear 1.10 (bumper at -2.41, boot lip -2.35)
 *   bonnet         leading edge 2.13 / 0.745, then 2.0 / 0.795, 1.7 / 0.89, 1.5 / 0.92, 1.2 / 0.98; foot of the windscreen 1.1 / 1.0
 *   roof           1.455-1.466 from x 0 to -0.8, then -1.16 / 1.42, -1.5 / 1.315, -1.8 / 1.185, -2.0 / 1.12; deck 1.11 to the lip
 *   windows        sill 0.945 at the mirror, 0.99 at the middle pillar, 1.05 at the tip of the quarter light (x -1.47); top edge 1.355; middle pillar x -0.27 to -0.16
 *   doors          front cut 0.87-0.93, middle -0.19, rear cut from -1.27 at the sill round the arch to -0.79; handles at 0.02 / 0.835 and -1.02 / 0.868
 *   mirror         on the door skin, centre 0.74 / 1.02; side skirt black from 0.17 to 0.24
 *   face           grille 0.71 down to 0.51 at the centre and 1.0 wide, bright bow under it turning up to the lamps at z 0.52; badge 0.125 across at 0.615;
 *                  lamps 0.63-0.73 at their inner ends (z 0.52), running back to a tip at x 1.63 / 0.78; plate 0.51 x 0.13 at 0.38; corner intakes z 0.6-0.8, y 0.33-0.54
 *   tail           lamp bar 0.82-0.955 right across, reaching x -1.87 on the flank; plate 0.69-0.82; reflectors z 0.53-0.71 at 0.49; bright strip 0.437;
 *                  black diffuser below 0.39 with fins at z 0.225 and 0.417 and a fog lamp 0.23 wide in the middle
 * The same report describes what the Flagship X adds: Proton's bodykit (a black lip framing the front intake, a diffuser-style rear skirt, black side skirts,
 * a black boot lip spoiler cut away in the middle), a glass sunroof, and no visible exhaust. The aerial is in the glass: there is no fin on the roof.
 */
const rows: Row[] = [
  [[2.15, 0.2, 0], [2.13, 0.2, 0.395], [2.04, 0.2, 0.645], [1.93, 0.2, 0.79], [1.82, 0.2, 0.853], [1.74, 0.2, 0.872]],
  [[2.2, 0.27, 0], [2.178, 0.27, 0.395], [2.07, 0.275, 0.656], [1.94, 0.275, 0.815], [1.81, 0.3, 0.87], [1.7, 0.209, 0.878]],
  [[2.175, 0.5, 0], [2.15, 0.505, 0.395], [2.04, 0.515, 0.666], [1.9, 0.52, 0.83], [1.75, 0.417, 0.884], [1.631, 0.209, 0.881]],
  [[2.13, 0.745, 0], [2.09, 0.75, 0.406], [1.95, 0.765, 0.682], [1.77, 0.73, 0.848], [1.631, 0.437, 0.895], [1.542, 0.209, 0.884]],
  [[2.0, 0.795, 0], [1.95, 0.798, 0.437], [1.79, 0.8, 0.718], [1.65, 0.745, 0.87], [1.532, 0.447, 0.899], [1.483, 0.209, 0.884]],
  [[1.72, 0.885, 0], [1.66, 0.885, 0.468], [1.55, 0.872, 0.754], [1.47, 0.75, 0.887], [1.404, 0.447, 0.902], [1.384, 0.209, 0.884]],
  [[1.42, 0.94, 0], [1.36, 0.937, 0.52], [1.27, 0.915, 0.775], [1.2, 0.75, 0.897], [1.186, 0.447, 0.899], [1.186, 0.209, 0.882]],
  [[1.12, 0.995, 0], [1.03, 0.988, 0.65], [0.96, 0.955, 0.793], [0.909, 0.75, 0.897], [0.89, 0.447, 0.89], [0.89, 0.218, 0.876]],
  [[0.652, 1.256, 0], [0.563, 1.216, 0.624], [0.514, 0.972, 0.806], [0.494, 0.755, 0.895], [0.494, 0.447, 0.884], [0.494, 0.218, 0.874]],
  [[0.336, 1.383, 0], [0.257, 1.341, 0.588], [0.158, 0.985, 0.814], [0.099, 0.76, 0.894], [0.099, 0.447, 0.883], [0.099, 0.218, 0.872]],
  [[0.02, 1.445, 0], [-0.041, 1.402, 0.57], [-0.152, 0.992, 0.818], [-0.203, 0.765, 0.894], [-0.203, 0.447, 0.884], [-0.203, 0.218, 0.872]],
  [[-0.356, 1.466, 0], [-0.376, 1.424, 0.562], [-0.457, 1.0, 0.82], [-0.508, 0.77, 0.896], [-0.508, 0.447, 0.889], [-0.508, 0.218, 0.874]],
  [[-0.762, 1.452, 0], [-0.762, 1.409, 0.557], [-0.813, 1.014, 0.818], [-0.853, 0.775, 0.901], [-0.853, 0.447, 0.897], [-0.853, 0.218, 0.879]],
  [[-1.16, 1.42, 0], [-1.14, 1.375, 0.551], [-1.14, 1.032, 0.808], [-1.15, 0.78, 0.904], [-1.15, 0.447, 0.902], [-1.15, 0.218, 0.883]],
  [[-1.5, 1.315, 0], [-1.45, 1.277, 0.551], [-1.44, 1.06, 0.793], [-1.42, 0.785, 0.901], [-1.4, 0.447, 0.902], [-1.4, 0.218, 0.883]],
  [[-1.8, 1.185, 0], [-1.76, 1.167, 0.557], [-1.69, 1.085, 0.776], [-1.63, 0.79, 0.891], [-1.55, 0.447, 0.895], [-1.52, 0.218, 0.879]],
  [[-2.0, 1.122, 0], [-1.96, 1.115, 0.557], [-1.87, 1.05, 0.76], [-1.79, 0.79, 0.874], [-1.68, 0.447, 0.884], [-1.64, 0.218, 0.872]],
  [[-2.345, 1.108, 0], [-2.3, 1.1, 0.551], [-2.14, 1.02, 0.744], [-1.98, 0.8, 0.858], [-1.8, 0.447, 0.874], [-1.74, 0.218, 0.864]],
  [[-2.36, 0.95, 0], [-2.325, 0.945, 0.541], [-2.2, 0.91, 0.728], [-2.04, 0.76, 0.848], [-1.86, 0.447, 0.866], [-1.8, 0.218, 0.855]],
  [[-2.385, 0.78, 0], [-2.35, 0.775, 0.531], [-2.24, 0.755, 0.723], [-2.09, 0.65, 0.843], [-1.91, 0.427, 0.862], [-1.84, 0.223, 0.85]],
  [[-2.41, 0.58, 0], [-2.38, 0.575, 0.52], [-2.27, 0.565, 0.718], [-2.13, 0.52, 0.841], [-1.96, 0.387, 0.855], [-1.88, 0.228, 0.844]],
  [[-2.415, 0.4, 0], [-2.38, 0.4, 0.51], [-2.275, 0.395, 0.708], [-2.14, 0.375, 0.829], [-2.0, 0.318, 0.845], [-1.91, 0.233, 0.837]],
  [[-2.35, 0.24, 0], [-2.32, 0.24, 0.489], [-2.22, 0.24, 0.682], [-2.11, 0.24, 0.793], [-2.01, 0.24, 0.822], [-1.93, 0.24, 0.822]],
];
const seam = 'rgba(2,6,10,.8)', soft = 'rgba(0,0,0,.25)', black = '#0a0b0c', chrome = '#cfd3d6', red = '#e0222a';
/** [u, v] on the front of the body for points given as they are seen: [z, y] from ahead, or [x, y, sharp, 1] on the flank. */
function ahead(rows: Row[], pts: number[][]) {
  const grid: number[][] = []; for (let u = 0.5; u <= 6; u += 0.03) for (let v = 0; v <= 4; v += 0.03) grid.push([u, v, ...surface(rows, u, v)]);
  return pts.map(([a, y, c, flank]) => { let best = grid[0], d = 9; for (const q of grid) { if (flank ? q[1] < 2 : q[0] > 3.3) continue; const e = (q[flank ? 2 : 4] - a) ** 2 + (q[3] - y) ** 2; if (e < d) { d = e; best = q; } } return [best[0], best[1], c ?? 0]; });
}
function paint(k: Sheet) {
  const { g, e, fill, stroke, wrap, glass } = k, both = (f: (s: number) => void) => { f(1); f(-1); };
  // Side windows: a black middle pillar, a quarter light in the rear door, and a bright strip along the sill only, broadening to a blade at its tail.
  const day = [[0.79, 1.0, 1], [0.5, 0.975], [0, 0.99], [-0.3, 0.997], [-1.0, 1.024], [-1.4, 1.054], [-1.475, 1.07, 1], [-1.35, 1.195], [-1.2, 1.28], [-1.0, 1.34], [-0.5, 1.357], [0, 1.345], [0.3, 1.296], [0.5, 1.213], [0.7, 1.112]];
  fill(g, 'side', day, black, [black, 9]); glass('side', day); fill(g, 'side', [[-0.16, 0.985, 1], [-0.275, 0.99, 1], [-0.275, 1.37, 1], [-0.16, 1.37, 1]], '#030404'); stroke('side', [[-1.035, 1.03], [-1.03, 1.33]], '#0b0c0e', 12);
  stroke('side', [[0.8, 0.94], [0.5, 0.958], [0, 0.974], [-0.3, 0.981], [-1.0, 1.008], [-1.3, 1.03]], chrome, 6); fill(g, 'side', [[-1.25, 1.035, 1], [-1.3, 1.02], [-1.42, 1.036], [-1.5, 1.068, 1], [-1.44, 1.073], [-1.36, 1.058]], chrome);
  // Doors, wing, the crease through the handles to the tail lamp, black side skirt.
  stroke('side', [[0.87, 0.95], [0.925, 0.8], [0.93, 0.65], [0.91, 0.37], [0.87, 0.25]], seam, 2.5); stroke('side', [[-0.2, 0.975], [-0.185, 0.6], [-0.165, 0.25]], seam, 2.5); stroke('side', [[-1.27, 1.03], [-1.24, 0.89], [-1.18, 0.78], [-1.07, 0.63], [-0.96, 0.48], [-0.86, 0.33], [-0.79, 0.262], [-0.6, 0.25], [0.87, 0.25]], seam, 2.5);
  stroke('side', [[0.91, 0.955], [1.2, 0.918], [1.5, 0.84], [1.63, 0.782]], seam, 2.5); stroke('side', [[1.5, 0.8], [0.9, 0.832], [0, 0.852], [-1.0, 0.884], [-1.86, 0.92]], 'rgba(255,255,255,.17)', 3); stroke('side', [[1.5, 0.79], [0.9, 0.822], [0, 0.842], [-1.0, 0.874], [-1.86, 0.91]], 'rgba(0,0,0,.35)', 4);
  fill(g, 'side', [[2.4, 0.243, 1], [-2.5, 0.243, 1], [-2.5, 0.1, 1], [2.4, 0.1, 1]], black); { const [x, y] = k.at('side', -1.58, 0.83); g.strokeStyle = soft; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - 28, y - 30, 56, 60, 14); g.stroke(); }
  for (const [x, y] of [[0.02, 0.835], [-1.02, 0.868]]) fill(g, 'side', [[x + 0.125, y - 0.008], [x, y + 0.022], [x - 0.125, y], [x, y - 0.03]], 'rgba(0,0,0,.3)');
  // From above: the windscreen (carried 0.14 m further back than the real header and 2 cm wider a side, to keep the header and pillars slim from the driver's seat), the sunroof, the rear screen, the boot and its black lip spoiler, cut away in the middle.
  glass('top', [[1.08, 0, 1], [1.07, 0.3], [0.985, 0.632, 1], [0.55, 0.606], [0.11, 0.562, 1], [0.135, 0.25], [0.14, 0, 1]]); fill(g, 'top', [[1.125, 0, 1], [1.11, 0.3], [1.01, 0.65, 1], [0.975, 0.63, 1], [1.06, 0.3], [1.07, 0, 1]], '#08090a');
  glass('top', [[-0.06, 0, 1], [-0.07, 0.32], [-0.11, 0.365, 1], [-0.5, 0.36, 1], [-0.54, 0.32], [-0.55, 0, 1]], ['#0a0b0c', 5]); // ponytail: sunroof size judged from the gallery's roof photograph (about 0.5 m by 0.73 m of glass)
  glass('top', [[-1.22, 0, 1], [-1.205, 0.3], [-1.17, 0.5, 1], [-1.5, 0.515], [-1.87, 0.53, 1], [-1.935, 0.25], [-1.945, 0, 1]]); stroke('top', [[-1.975, 0], [-1.955, 0.3], [-1.9, 0.55], [-2.3, 0.535]], seam, 3); stroke('top', [[0.09, 0.56], [-0.5, 0.535], [-1.16, 0.525]], 'rgba(0,0,0,.4)', 3);
  fill(g, 'top', [[-2.215, 0.14, 1], [-2.21, 0.4], [-2.19, 0.56, 1], [-2.4, 0.56, 1], [-2.4, 0.14, 1]], black);
  stroke('top', [[2.085, 0.0], [2.05, 0.3], [1.93, 0.5]], seam, 3); stroke('top', [[1.95, 0.3], [1.5, 0.38], [1.1, 0.47]], 'rgba(255,255,255,.12)', 4); stroke('top', [[1.95, 0.315], [1.5, 0.395], [1.1, 0.485]], 'rgba(0,0,0,.25)', 4);

  // Nose: a wide grille of small bright diamonds on dark arrows, a fine bright line over it, a bright bow under it from lamp to lamp, a plain ring in the middle.
  const half = [[0, 0.712], [0.46, 0.712], [0.505, 0.705, 1], [0.5, 0.63], [0.4, 0.553], [0.25, 0.523], [0, 0.508]], full = [...half, ...half.slice(1, -1).reverse().map(([z, y, c]) => [-z, y, c ?? 0])]; fill(g, 'nose', full, '#08090a'); g.save(); k.path(g, full.map(([z, y, c]) => [...k.at('nose', z, y), c ?? 0]), true); g.clip();
  for (let j = 0; j < 9; j++) for (let i = -10; i < 11; i++) { const [x, y] = k.at('nose', i * 0.055 + (j % 2) * 0.0275, 0.697 - j * 0.024), w = 7.5 - j * 0.35; g.strokeStyle = '#22262a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 11, y + 5); g.lineTo(x, y); g.lineTo(x + 11, y + 5); g.stroke(); g.fillStyle = j < 5 ? '#c3c9cd' : '#7d858b'; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x, y - 2.6); g.lineTo(x + w, y); g.lineTo(x, y + 2.6); g.fill(); } g.restore();
  stroke('nose', [[-0.51, 0.72], [0.51, 0.72]], chrome, 3.5); both((s) => stroke('nose', [[0, 0.5], [0.25 * s, 0.514], [0.4 * s, 0.543], [0.5 * s, 0.617], [0.527 * s, 0.7], [0.53 * s, 0.728]], chrome, 8));
  { const [x, y] = k.at('nose', 0, 0.615); g.fillStyle = '#0b0c0e'; g.beginPath(); g.arc(x, y, 25, 0, 7); g.fill(); g.strokeStyle = chrome; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 22, 0, 7); g.stroke(); }
  // Lamps: slim, running back along the wing to a point, a strip of daytime light along the top edge like an eyebrow, two lenses under it.
  const views: ('nose' | 'side')[] = ['nose', 'side'];
  wrap(g, ahead(k.rows, [[0.525, 0.726, 1], [0.66, 0.744], [1.82, 0.768, 0, 1], [1.63, 0.779, 1, 1], [1.72, 0.705, 0, 1], [1.84, 0.645, 0, 1], [0.72, 0.636], [0.52, 0.628, 1]]), '#0d1013', views, ['#040506', 3]);
  { const line = ahead(k.rows, [[0.545, 0.714], [0.66, 0.731], [1.82, 0.755, 0, 1], [1.68, 0.767, 0, 1]]); wrap(g, line, '', views, ['#e9f0f4', 6], true); wrap(e, line, '', views, ['#fff', 6], true); }
  for (const [u, v] of ahead(k.rows, [[0.6, 0.668], [0.7, 0.676]])) for (const [x, y] of k.dots('nose', u, v)) { for (const [r, c] of [[11, '#262d33'], [8.5, '#9aa5ac'], [5, '#eef4f7']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } e.fillStyle = '#fff'; e.beginPath(); e.arc(x, y, 6, 0, 7); e.fill(); }
  // Bumper: the plate, a wide slatted intake under it, a three-cornered black intake at each corner with a bright bracket in it, and the bodykit's black lip.
  fill(g, 'nose', [[-0.255, 0.445, 1], [0.255, 0.445, 1], [0.255, 0.317, 1], [-0.255, 0.317, 1]], '#0d0f11', ['#c9cdd0', 2.5]);
  const low = [[-0.6, 0.362, 1], [0.6, 0.362, 1], [0.68, 0.3], [0.6, 0.258, 1], [-0.6, 0.258, 1], [-0.68, 0.3]]; fill(g, 'nose', low, black); for (const y of [0.34, 0.315, 0.29]) stroke('nose', [[-0.62, y], [0.62, y]], '#2c3135', 3); fill(g, 'nose', [[-0.255, 0.445, 1], [0.255, 0.445, 1], [0.255, 0.317, 1], [-0.255, 0.317, 1]], '#0d0f11', ['#c9cdd0', 2.5]);
  both((s) => { fill(g, 'nose', [[0.805 * s, 0.535, 1], [0.605 * s, 0.44, 1], [0.8 * s, 0.335, 1]], black); stroke('nose', [[0.79 * s, 0.515, 1], [0.795 * s, 0.35, 1], [0.635 * s, 0.437, 1]], '#aeb4b9', 5); stroke('nose', [[0.77 * s, 0.49], [0.66 * s, 0.445]], '#24282c', 7); });
  fill(g, 'nose', [[-1, 0.243, 1], [1, 0.243, 1], [1, 0.1, 1], [-1, 0.1, 1]], black); stroke('nose', [[-0.7, 0.25], [0, 0.247], [0.7, 0.25]], '#8d9297', 3);

  // Tail: a red bar right across, its ends wrapping onto the flanks, a black strip between them under a fine line of light, arrow marks at the ends.
  const back: ('rear' | 'side')[] = ['rear', 'side'], lamp = k.seen([[0.37, 0.948, 1], [0.6, 0.955], [0.78, 0.952], [-2.1, 0.95, 0, 1], [-1.88, 0.915, 1, 1], [-2.08, 0.845, 0, 1], [0.78, 0.822], [0.585, 0.815, 1], [0.47, 0.822, 1], [0.375, 0.885, 1]], 17);
  k.lamp(lamp); wrap(g, lamp, '#4d090d', back, ['#070304', 4]); fill(g, 'rear', [[-0.38, 0.95, 1], [0.38, 0.95, 1], [0.38, 0.865, 1], [-0.38, 0.865, 1]], '#050506', ['#070304', 3]);
  const led = k.seen([[0.41, 0.934], [0.6, 0.94], [0.78, 0.936], [-2.09, 0.93, 0, 1], [-1.93, 0.915, 0, 1]], 17); k.bar(led); wrap(g, led, '', back, [red, 8], true); wrap(e, led, '', back, ['#fff', 8], true);
  for (const c of [g, e]) { stroke('rear', [[-0.38, 0.942], [0.38, 0.942]], c === g ? red : '#fff', 4, c); both((s) => { for (const z of [0.45, 0.49, 0.53]) stroke('rear', [[z * s, 0.92], [(z + 0.035) * s, 0.885]], c === g ? red : '#fff', 5, c); }); }
  // Boot lid with the plate on it, a ledge on the bumper, reflectors, a bright strip, mesh at the corners, and the black diffuser with a fog lamp in the middle.
  stroke('rear', [[-0.585, 0.815], [-0.58, 0.72], [-0.545, 0.635], [-0.4, 0.607], [0, 0.602], [0.4, 0.607], [0.545, 0.635], [0.58, 0.72], [0.585, 0.815]], seam, 3); fill(g, 'rear', [[-0.264, 0.823, 1], [0.264, 0.823, 1], [0.264, 0.69, 1], [-0.264, 0.69, 1]], '#0d0f11', ['#c9cdd0', 2.5]);
  stroke('rear', [[-0.8, 0.552], [0, 0.557], [0.8, 0.552]], 'rgba(255,255,255,.14)', 3); stroke('rear', [[-0.8, 0.545], [0, 0.55], [0.8, 0.545]], 'rgba(0,0,0,.3)', 3);
  fill(g, 'rear', [[-0.64, 0.392, 1], [0.64, 0.392, 1], [0.7, 0.1, 1], [-0.7, 0.1, 1]], black); fill(g, 'rear', [[-1, 0.243, 1], [1, 0.243, 1], [1, 0.1, 1], [-1, 0.1, 1]], black); stroke('rear', [[-0.73, 0.437], [0.73, 0.437]], chrome, 4);
  both((s) => { fill(g, 'rear', [[0.53 * s, 0.503, 1], [0.71 * s, 0.503, 1], [0.71 * s, 0.474, 1], [0.55 * s, 0.474, 1]], '#c2161c', ['#3a0507', 2]); fill(g, 'rear', [[0.62 * s, 0.428, 1], [0.73 * s, 0.428, 1], [0.72 * s, 0.385, 1], [0.66 * s, 0.385, 1]], black); });
  fill(g, 'rear', [[-0.115, 0.325, 1], [0.115, 0.325, 1], [0.095, 0.265, 1], [-0.095, 0.265, 1]], '#5a0b10', ['#1a1c1f', 4]);
}
/** The four fins of the diffuser stand proud of the bumper. */
const fins = () => { const m = new THREE.MeshPhysicalMaterial({ color: '#0b0c0d', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }); return { parts: [-0.417, -0.225, 0.225, 0.417].map((z) => { const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.02), m); f.position.set(-2.366, 0.312, z); return f; }), glow: [] }; };
export const S70: Design = {
  key: 's70', rows, tail: 17, tailX: -2.415, noseX: 2.2, arch: 0.368, rim: 'protonVee', trim: 'paint', pipes: 0, mirror: [0.73, 1.035, 0.925], fin: [0, 0.456, 0], paint, parts: fins,
  handles: [{ x: 0.02, y: 0.835, z: 0.88 }, { x: -1.02, y: 0.868, z: 0.885 }],
};
