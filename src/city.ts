import * as THREE from 'three';
import { Design, Row, Sheet, surface } from './body';

/**
 * Honda City 1.5L RS as Honda Malaysia sells it now: the facelift launched in September 2026 (light bar across the grille, 10-inch screen). No maker badges.
 *
 * Sources, and what each gave:
 *  - Honda Malaysia's brochure and specification sheet (honda.com.my/doc/city/brochure, pp. 18-19), 1.5L RS: 4,594 x 1,748 x 1,467 mm, wheelbase 2,600, tread 1,495 / 1,485,
 *    kerb weight 1,134 kg, 185/55R16 on 16-inch alloys, turning radius 5.0 m. What the RS has: bi-LED headlamps with LED running lights joined by a "long light bar", LED rear
 *    lamps, mirrors with turn lights, black outer door handles, trunk spoiler, shark-fin aerial, no fog lamps listed, no sunroof; inside a 7-inch TFT meter, 10-inch display audio,
 *    single-zone automatic air-con (three knobs), leather steering wheel with paddles, hand brake LEVER (the electric brake is on the e:HEV RS only), sport pedals,
 *    "3D pattern garnish with ambient light" on the dash.
 *  - No maker's dimension drawing with overhangs was found in English, Malay, Thai, Japanese, Indian, Indonesian, Vietnamese or Chinese sources, and Honda Malaysia's own
 *    side renders carry enlarged wheels (0.69 m against the wheelbase; the tyre is 0.61 m). So the body is measured from paultan.org's side-on photograph of the Malaysian RS
 *    (preview gallery of 4 September 2026, exterior 7, 2560 px wide): a pinhole camera was fitted to the wheel centres, tyre edges and contact patches, both ends and the roof
 *    using the published wheelbase, length, height and tyre size (camera 7.9 m from the centre line, 1.25 m up; residuals 1-3 px, where 1 px is 2 mm), and every point below was
 *    read back through that camera. All x from the middle of the wheelbase, y from the road:
 *    front overhang 0.937 m, rear 1.057 m (+-3 cm: the lens is not known and a 12 % change of focal length moves them 1 cm);
 *    bonnet 0.78 m at 2.12, 0.91 at 1.76, 0.985 at 1.34; windscreen foot 1.0 at 1.19, 1.19 at 0.79, 1.35 at 0.475; roof 1.445 at 0.16, highest 1.468 from -0.24 to -0.43,
 *    1.42 at -1.03, 1.33 at -1.35; boot 1.18 at -1.67, 1.077 at -1.99, 1.05 at its edge; the fin's top level with the roof at -1.16.
 *    Belt (glass bottom) 0.970 at the mirror, 0.998 at 0.14, 1.019 at -0.4, 1.043 at -0.93, rising to the glass's rear point at -1.273, 1.17; glass top 1.39 at -0.47.
 *    Centre pillar -0.34 to -0.19; quarter-light bar at -0.94. Door cuts at 0.95 (front), -0.255 (middle) and round the rear arch from -1.243, 0.98 to -0.685, 0.30; door bottom 0.29,
 *    skirt bottom 0.196. Handles 0.25 m long: front centred -0.02, 0.822; rear -1.024, 0.870. Crease from lamp to lamp: 0.861 at 1.37, 0.886 at 0.3, 0.906 at -0.75, 0.928 at -1.24.
 *    Mirror on the door, cap centred 0.63, 1.054. Wheel arches 0.357 radius. Head lamp on the wing to a point at 1.62, 0.808; tail lamp on the wing to a point at -1.393, 0.933,
 *    top 0.965, bottom 0.837 at -1.84. Front bumper bottom 0.205, rear 0.255; corner vents 0.26-0.52 (front blade) and 0.37-0.62 (rear reflector).
 *  - The same gallery's head-on and tail-on photographs (exterior 5 and 6), through cameras fitted to this body, gave the widths: light bar 0.83 m, lamp points 0.46 m either
 *    side of the middle, plate 0.47 m, grille and intake outlines, tail lamp points 0.36 m either side, boot cut, reflectors, mesh and its frame.
 *  - paultan.org's text and the gallery for what the RS wears: body-colour brow with the badge over a gloss black honeycomb grille, black blades at the bumper corners,
 *    16-inch five-blade "turbine" alloys in black with machined faces, black mirror caps, handles, fin and boot-lid lip, smoked tail lamps joined by a black strip,
 *    upright red reflectors, black mesh in the rear bumper, no visible exhaust.
 *    In plan both ends taper: in that side-on photograph the bumper corners (0.8 m out) lie 1.88 m ahead and 2.05 m behind the middle, well inside the ends of the car.
 *    Fit to the photographs afterwards: the outline lies within about 2 cm of the side-on photograph all round, and of the head-on and tail-on ones through their own cameras.
 *  - headlightmag (Thailand), Honda Cars India's brochure, kuruma-news (Japan) and otodriver (Indonesia) confirmed the body is shared and gave no drawing either.
 *  ponytail: left out, add if wanted: the three small fins under the rear lip (parts get no body paint), the fuel flap (left side only; sides are mirrored), the parking
 *  sensors, and the red perforated strips of the seats (the cabin has one seat colour and one centre-panel colour; here black with a dark red centre).
 */
export const ROWS: Row[] = [
  [[2.18, 0.205, 0], [2.13, 0.205, 0.38], [2, 0.205, 0.68], [1.88, 0.205, 0.81], [1.8, 0.205, 0.838], [1.73, 0.205, 0.842]],
  [[2.228, 0.33, 0], [2.175, 0.33, 0.38], [2.04, 0.335, 0.69], [1.9, 0.335, 0.825], [1.8, 0.31, 0.846], [1.71, 0.21, 0.848]],
  [[2.237, 0.56, 0], [2.175, 0.565, 0.38], [2.035, 0.575, 0.69], [1.885, 0.57, 0.83], [1.75, 0.42, 0.856], [1.64, 0.21, 0.85]],
  [[2.165, 0.76, 0], [2.105, 0.765, 0.39], [1.955, 0.775, 0.655], [1.79, 0.69, 0.815], [1.64, 0.44, 0.862], [1.56, 0.21, 0.852]],
  [[2.08, 0.805, 0], [2, 0.808, 0.42], [1.815, 0.815, 0.69], [1.67, 0.71, 0.838], [1.55, 0.45, 0.866], [1.5, 0.21, 0.852]],
  [[1.77, 0.905, 0], [1.71, 0.903, 0.45], [1.6, 0.875, 0.725], [1.5, 0.735, 0.854], [1.42, 0.45, 0.869], [1.4, 0.21, 0.852]],
  [[1.46, 0.966, 0], [1.4, 0.962, 0.5], [1.3, 0.925, 0.745], [1.22, 0.745, 0.864], [1.2, 0.45, 0.866], [1.2, 0.205, 0.85]],
  [[1.2, 1, 0], [1.08, 0.998, 0.625], [0.98, 0.965, 0.765], [0.92, 0.75, 0.864], [0.9, 0.45, 0.857], [0.9, 0.2, 0.844]],
  [[0.69, 1.245, 0], [0.6, 1.21, 0.6], [0.52, 0.982, 0.778], [0.5, 0.755, 0.862], [0.5, 0.45, 0.852], [0.5, 0.2, 0.842]],
  [[0.32, 1.408, 0], [0.25, 1.365, 0.565], [0.16, 0.997, 0.784], [0.1, 0.76, 0.861], [0.1, 0.45, 0.851], [0.1, 0.2, 0.84]],
  [[0, 1.461, 0], [-0.04, 1.418, 0.548], [-0.15, 1.01, 0.788], [-0.2, 0.765, 0.861], [-0.2, 0.45, 0.852], [-0.2, 0.2, 0.84]],
  [[-0.35, 1.468, 0], [-0.37, 1.426, 0.54], [-0.45, 1.021, 0.79], [-0.5, 0.77, 0.863], [-0.5, 0.45, 0.856], [-0.5, 0.2, 0.842]],
  [[-0.75, 1.454, 0], [-0.75, 1.411, 0.535], [-0.8, 1.037, 0.788], [-0.84, 0.775, 0.868], [-0.84, 0.45, 0.864], [-0.84, 0.2, 0.847]],
  [[-1.1, 1.405, 0], [-1.08, 1.36, 0.535], [-1.1, 1.058, 0.779], [-1.12, 0.78, 0.872], [-1.12, 0.45, 0.871], [-1.12, 0.2, 0.851]],
  [[-1.45, 1.291, 0], [-1.4, 1.25, 0.57], [-1.4, 1.075, 0.764], [-1.38, 0.785, 0.87], [-1.36, 0.45, 0.871], [-1.36, 0.23, 0.851]],
  [[-1.75, 1.15, 0], [-1.71, 1.13, 0.6], [-1.66, 1.05, 0.748], [-1.6, 0.785, 0.858], [-1.52, 0.45, 0.862], [-1.5, 0.25, 0.847]],
  [[-2.02, 1.072, 0], [-1.98, 1.066, 0.55], [-1.88, 1.01, 0.732], [-1.79, 0.78, 0.842], [-1.68, 0.45, 0.852], [-1.64, 0.25, 0.84]],
  [[-2.235, 1.05, 0], [-2.185, 1.042, 0.53], [-2.04, 0.975, 0.717], [-1.92, 0.77, 0.827], [-1.78, 0.45, 0.842], [-1.73, 0.25, 0.832]],
  [[-2.25, 0.92, 0], [-2.2, 0.91, 0.52], [-2.09, 0.875, 0.702], [-1.97, 0.73, 0.817], [-1.835, 0.45, 0.834], [-1.785, 0.25, 0.824]],
  [[-2.285, 0.76, 0], [-2.235, 0.755, 0.51], [-2.11, 0.735, 0.72], [-2, 0.63, 0.825], [-1.87, 0.43, 0.838], [-1.82, 0.25, 0.822]],
  [[-2.345, 0.6, 0], [-2.285, 0.595, 0.5], [-2.16, 0.585, 0.72], [-2.03, 0.54, 0.83], [-1.92, 0.39, 0.838], [-1.86, 0.25, 0.816]],
  [[-2.357, 0.42, 0], [-2.295, 0.42, 0.49], [-2.175, 0.415, 0.71], [-2.045, 0.39, 0.822], [-1.95, 0.32, 0.83], [-1.89, 0.25, 0.81]],
  [[-2.295, 0.255, 0], [-2.24, 0.255, 0.47], [-2.14, 0.255, 0.68], [-2.04, 0.255, 0.79], [-1.97, 0.255, 0.805], [-1.905, 0.255, 0.8]],
];
const seam = 'rgba(20,24,28,.75)', soft = 'rgba(0,0,0,.2)', black = '#0a0b0c', TAIL = 17;
let grid: number[][] | undefined;
/** Where on the nose points lie that are given as they are seen: [z, y] from the front, or [x, y, sharp, 1] where they run round onto the flank. Returns [u, v, sharp]. */
const spot = (pts: number[][]) => {
  if (!grid) { grid = []; for (let u = 0.1; u < 6.6; u += 0.03) for (let v = 0; v <= 3.6; v += 0.03) grid.push([u, v, ...surface(ROWS, u, v)]); }
  return pts.map(([a, y, c, flank]) => { let best = grid![0], d = 9; for (const q of grid!) { if (flank ? q[1] < 1.9 : q[0] > 4.4 || q[1] > 3.1) continue; const e = (q[flank ? 2 : 4] - a) ** 2 + (q[3] - y) ** 2; if (e < d) { d = e; best = q; } } return [best[0], best[1], c ?? 0]; });
};
/** Both halves of an outline given from the middle out and back to it, as [z, y]. */
const sym = (h: number[][]) => [...h, ...h.slice(1, -1).reverse().map(([z, y, c]) => [-z, y, c ?? 0])];
function paint(k: Sheet) {
  const { g, e, fill, stroke, wrap, glass } = k, both = (f: (s: number) => void) => { f(1); f(-1); }, NS: ('nose' | 'side')[] = ['nose', 'side'], RS: ('rear' | 'side')[] = ['rear', 'side'];
  // Side glass in a black surround: the belt climbs gently to a point behind the rear door; black centre pillar, quarter-light bar and the sail ahead of the door glass.
  const day = [[0.907, 0.97, 1], [0.497, 0.981], [0.14, 0.998], [-0.145, 1.01], [-0.574, 1.026], [-0.932, 1.043], [-1.075, 1.055], [-1.146, 1.07], [-1.217, 1.103], [-1.273, 1.17, 1], [-1.244, 1.231], [-1.133, 1.29], [-1.022, 1.331], [-0.839, 1.37], [-0.656, 1.386], [-0.473, 1.39], [-0.182, 1.382], [-0.036, 1.376], [0.146, 1.378], [0.364, 1.313], [0.51, 1.249], [0.655, 1.185], [0.765, 1.134], [0.845, 1.08]]; // ponytail: from 0.15 forward the glass is carried 3 to 7 cm higher than photographed (1.277 at 0.36, 1.137 at 0.66, 1.008 at 0.86), so the pillar is slim from the driver's seat; one skin serves both sides
  fill(g, 'side', day, black, [black, 6]); glass('side', day); fill(g, 'side', [[-0.19, 1.008, 1], [-0.343, 1.014, 1], [-0.36, 1.392, 1], [-0.2, 1.386, 1]], '#030404'); stroke('side', [[-0.277, 1.01], [-0.3, 1.388]], '#202428', 2);
  stroke('side', [[-0.945, 1.045], [-0.94, 1.35]], '#101214', 9); fill(g, 'side', [[0.907, 0.97, 1], [0.79, 0.974, 1], [0.835, 1.075, 1]], '#060707'); fill(g, 'side', [[0.71, 0.968, 1], [0.56, 0.972, 1], [0.585, 0.915], [0.68, 0.915]], '#0b0c0d'); // the mirror's foot on the door
  // Doors, the clamshell bonnet's edge along the wing, bumper joints, and the crease from head lamp to tail lamp.
  stroke('side', [[0.902, 0.959], [0.933, 0.891], [0.942, 0.767], [0.955, 0.678], [0.951, 0.536], [0.933, 0.429], [0.915, 0.34], [0.862, 0.287]], seam, 2.5); stroke('side', [[-0.277, 1.008], [-0.26, 0.901], [-0.253, 0.724], [-0.252, 0.546], [-0.261, 0.295]], seam, 2.5);
  stroke('side', [[-1.262, 1.06], [-1.243, 0.981], [-1.209, 0.91], [-1.14, 0.802], [-1.071, 0.695], [-1.001, 0.596], [-0.932, 0.498], [-0.862, 0.417], [-0.809, 0.371], [-0.756, 0.326], [-0.685, 0.299], [-0.579, 0.293], [0.862, 0.287]], seam, 2.5);
  stroke('side', [[0.909, 0.974], [1.03, 0.905], [1.137, 0.872], [1.315, 0.858], [1.564, 0.843], [1.653, 0.828]], seam, 2.5); stroke('side', [[1.7, 0.75], [1.66, 0.69], [1.61, 0.63]], seam, 2); stroke('side', [[-1.76, 0.845], [-1.69, 0.73], [-1.62, 0.625]], seam, 2);
  stroke('side', [[1.6, 0.8], [1.373, 0.853], [0.844, 0.884], [0.315, 0.878], [-0.216, 0.883], [-0.747, 0.898], [-1.243, 0.92], [-1.39, 0.927]], 'rgba(0,0,0,.3)', 4); stroke('side', [[1.6, 0.812], [1.373, 0.865], [0.844, 0.896], [0.315, 0.89], [-0.216, 0.895], [-0.747, 0.91], [-1.243, 0.932], [-1.39, 0.938]], 'rgba(255,255,255,.22)', 3);
  stroke('side', [[0.9, 0.245], [-0.72, 0.245]], soft, 4); stroke('side', [[0.85, 0.4], [-0.2, 0.43], [-0.85, 0.47]], 'rgba(0,0,0,.1)', 6); // the stepped body-colour skirt and the hollow low in the doors
  for (const [x, y] of [[-0.02, 0.822], [-1.024, 0.87]]) fill(g, 'side', [[x + 0.135, y + 0.004], [x, y + 0.04], [x - 0.135, y + 0.008], [x, y - 0.034]], 'rgba(0,0,0,.2)');
  // From above: the windscreen (carried 0.16 m further back than the real header and out to the pillars, to keep the header and pillars slim from the driver's seat), the rear screen and the boot lid.
  glass('top', [[1.16, 0, 1], [1.145, 0.3], [1.045, 0.67, 1], [0.6, 0.65], [0.09, 0.61, 1], [0.15, 0.25], [0.16, 0, 1]]); fill(g, 'top', [[1.2, 0, 1], [1.185, 0.3], [1.075, 0.64, 1], [1.035, 0.62, 1], [1.13, 0.3], [1.145, 0, 1]], '#08090a');
  glass('top', [[-1.17, 0, 1], [-1.155, 0.3], [-1.12, 0.53, 1], [-1.4, 0.57], [-1.66, 0.6, 1], [-1.71, 0.25], [-1.72, 0, 1]]); stroke('top', [[-1.75, 0], [-1.73, 0.3], [-1.69, 0.6], [-2.2, 0.54]], seam, 3); stroke('top', [[0.05, 0.55], [-0.5, 0.525], [-1.12, 0.515]], 'rgba(0,0,0,.35)', 3);
  stroke('top', [[2.0, 0.3], [1.5, 0.4], [1.1, 0.5]], 'rgba(255,255,255,.1)', 4); stroke('top', [[2.0, 0.315], [1.5, 0.415], [1.1, 0.515]], 'rgba(0,0,0,.22)', 4);
  wrap(g, spot([[0, 0.757], [0.3, 0.762], [0.5, 0.775], [0.66, 0.797], [0.74, 0.812], [1.82, 0.818, 0, 1], [1.653, 0.828, 0, 1]]), '', ['nose', 'top', 'side'], [seam, 3], true); // the bonnet's leading edge, down to the lamps

  // The face: a body-colour brow carrying a plain ring, a gloss black honeycomb grille that runs out under the lamps, a line of light across its top joining the lamps' running lights.
  wrap(g, spot([[-0.01, 0.684, 1], [0.44, 0.684, 1], [0.47, 0.69, 1], [0.62, 0.69], [0.8, 0.698, 1], [0.76, 0.63], [0.62, 0.562], [0.5, 0.54], [-0.01, 0.533, 1]]), '#060708', NS);
  k.mesh('nose', sym([[0, 0.662], [0.46, 0.66, 1], [0.62, 0.61, 1], [0.5, 0.55, 1], [0, 0.543]]), 0.09, 0.03, '#3b4146');
  for (const c of [g, e]) stroke('nose', [[-0.414, 0.667], [0, 0.67], [0.414, 0.667]], c === g ? '#eef4f7' : '#fff', 4, c);
  { const [x, y] = k.at('nose', 0, 0.713); for (const [r, c] of [[16, '#aeb4b8'], [12.5, k.hex]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  // Lamps: a point beside the light bar, climbing to the wing and running back along it to a point; the running light along the top edge, two projectors under it.
  wrap(g, spot([[0.457, 0.692, 1], [0.58, 0.752], [0.69, 0.797], [0.78, 0.805], [1.9, 0.8, 0, 1], [1.75, 0.803, 0, 1], [1.62, 0.808, 1, 1], [1.755, 0.735, 0, 1], [1.862, 0.698, 0, 1], [0.8, 0.692], [0.62, 0.684], [0.47, 0.684, 1]]), '#0d1013', NS, ['#040506', 3]);
  { const drl = spot([[0.475, 0.69], [0.58, 0.74], [0.69, 0.784], [0.78, 0.792], [1.9, 0.788, 0, 1], [1.7, 0.794, 0, 1]]); wrap(g, drl, '', NS, ['#eef4f7', 5], true); wrap(e, drl, '', NS, ['#fff', 5], true); }
  for (const [u, v] of spot([[0.66, 0.728], [0.75, 0.735]])) for (const [x, y] of k.dots('nose', u, v)) { for (const [r, c] of [[10, '#262d33'], [8, '#9aa5ac'], [5, '#eef4f7']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } e.fillStyle = '#fff'; e.beginPath(); e.arc(x, y, 5, 0, 7); e.fill(); }
  // Bumper: the plate on a body-colour band, a wide honeycomb intake that narrows downwards, a tall black blade at each corner (air curtains) and a body-colour lip.
  const low = sym([[0, 0.445], [0.63, 0.445, 1], [0.486, 0.246, 1], [0, 0.246]]); fill(g, 'nose', low, '#060708', ['#141618', 4]); k.mesh('nose', low.map(([z, y, c]) => [z * 0.95, 0.345 + (y - 0.345) * 0.9, c]), 0.09, 0.03, '#3b4146');
  fill(g, 'nose', [[-0.225, 0.474, 1], [0.225, 0.474, 1], [0.225, 0.345, 1], [-0.225, 0.345, 1]], '#0d0f11', ['#33383c', 2]);
  both((s) => { stroke('nose', [[0.62 * s, 0.44], [0.76 * s, 0.5]], black, 7); stroke('nose', [[0.49 * s, 0.232], [0.56 * s, 0.226]], black, 8); });
  wrap(g, spot([[0.735, 0.53, 1], [0.8, 0.52, 1], [0.84, 0.27, 1], [0.77, 0.262, 1], [0.74, 0.4]]), black, NS); stroke('nose', [[-0.45, 0.24], [0, 0.236], [0.45, 0.24]], soft, 3);

  // The tail. Lamps: smoked wedges from a point on the boot lid out to the corner and along the wing to a point, set back into the body and joined by a slim black strip.
  const lamp = k.seen([[0.356, 0.882, 1], [0.5, 0.925], [0.68, 0.95], [0.8, 0.958], [-2.0, 0.966, 0, 1], [-1.48, 0.964, 0, 1], [-1.393, 0.933, 1, 1], [-1.662, 0.872, 0, 1], [-1.844, 0.837, 0, 1], [0.8, 0.822], [0.6, 0.815], [0.46, 0.818, 1]], TAIL); k.lamp(lamp);
  wrap(g, lamp, '#15171a', RS, ['#040505', 4]);
  for (const [z, y, w] of [[0.53, 0.885, 34], [0.7, 0.9, 44]]) { const [[u, v]] = k.seen([[z, y]], TAIL); for (const [x, py] of k.dots('rear', u, v)) { g.fillStyle = '#4a5257'; g.fillRect(x - w / 2, py - 10, w, 20); g.fillStyle = '#2c3236'; for (let i = -2; i < 3; i++) g.fillRect(x + i * 8 - 1, py - 10, 2, 20); } } // clear reversing and indicator units
  // Lit along the top of the part on the wing, down across it, along the bottom and up the inner end.
  const led = k.seen([[-1.45, 0.944, 0, 1], [-1.68, 0.95, 0, 1], [-1.76, 0.93, 0, 1], [-1.86, 0.855, 0, 1], [-2.0, 0.842, 0, 1], [0.8, 0.836], [0.6, 0.83], [0.475, 0.832], [0.39, 0.872]], TAIL); k.bar(led, 0.006); wrap(g, led, '', RS, ['#e0222a', 8], true); wrap(e, led, '', RS, ['#fff', 8], true);
  fill(g, 'rear', sym([[0, 1.052, 1], [0.4, 1.048], [0.6, 1.022, 1], [0.56, 1.0, 1], [0.4, 1.016], [0, 1.02, 1]]), black); // the black lip spoiler's rear face, under its raised edge
  fill(g, 'rear', [[-0.38, 0.912, 1], [0.38, 0.912, 1], [0.38, 0.878, 1], [-0.38, 0.878, 1]], '#050506');
  // Boot lid with the plate and a plain ring, upright red reflectors in black housings at the bumper's corners, black mesh in a gloss black frame, a body-colour lip under it.
  stroke('rear', [[-0.585, 0.96], [-0.585, 0.815], [-0.575, 0.72], [-0.52, 0.645], [-0.4, 0.62], [0, 0.615], [0.4, 0.62], [0.52, 0.645], [0.575, 0.72], [0.585, 0.815], [0.585, 0.96]], seam, 3); fill(g, 'rear', [[-0.25, 0.828, 1], [0.25, 0.828, 1], [0.25, 0.69, 1], [-0.25, 0.69, 1]], '#0d0f11', ['#33383c', 2]);
  { const [x, y] = k.at('rear', 0, 0.975); for (const [r, c] of [[18, '#aeb4b8'], [14, k.hex]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  const frame = sym([[0, 0.45], [0.53, 0.45, 1], [0.7, 0.262, 1], [0, 0.262]]); fill(g, 'rear', frame, '#060708'); k.mesh('rear', sym([[0, 0.435], [0.5, 0.435, 1], [0.6, 0.318, 1], [0, 0.318]]), 0.07, 0.02, '#30353a'); fill(g, 'rear', sym([[0, 0.308], [0.62, 0.308, 1], [0.655, 0.262, 1], [0, 0.262]]), k.hex);
  wrap(g, k.seen([[0.765, 0.62, 1], [0.822, 0.615, 1], [0.82, 0.37, 1], [0.76, 0.375, 1]], TAIL), black, RS); wrap(g, k.seen([[0.786, 0.6, 1], [0.802, 0.598, 1], [0.8, 0.39, 1], [0.783, 0.392, 1]], TAIL), '#c2161c', RS); both((s) => stroke('rear', [[0.77 * s, 0.455], [0.55 * s, 0.44]], black, 9));
  stroke('rear', [[-0.8, 0.56], [0, 0.567], [0.8, 0.56]], soft, 3);
}
/** Door handles 0.25 m long, gloss black on the RS. */
const handles = () => { const gloss = new THREE.MeshPhysicalMaterial({ color: '#0b0c0d', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }), parts: THREE.Object3D[] = [];
  for (const h of [{ x: -0.02, y: 0.822 }, { x: -1.024, y: 0.87 }]) { let z = 0, best = 9; for (let u = 8; u < 15; u += 0.05) for (let v = 2.6; v < 3.4; v += 0.02) { const p = surface(ROWS, u, v), d = (p[0] - h.x) ** 2 + (p[1] - h.y) ** 2; if (d < best) { best = d; z = p[2]; } }
    for (const s of [1, -1]) { const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.0145, 0.22, 6, 14).rotateZ(Math.PI / 2 - 0.02), gloss); bar.position.set(h.x, h.y, s * (z + 0.002)); bar.scale.z = 0.9; bar.castShadow = true; parts.push(bar); } } return { parts, glow: [] }; };
export const CITY: Design = {
  key: 'city', rows: ROWS, tail: TAIL, tailX: -2.357, noseX: 2.237, arch: 0.357, rim: 'cityBlade', trim: 'black', pipes: 0, mirror: [0.63, 1.045, 0.885], fin: [-1.08, 1.451, 0], paint, handles: [], parts: handles,
  spoiler: [[-2.02, 1.022, -0.64], [-2.125, 1.052, -0.52], [-2.168, 1.064, -0.25], [-2.18, 1.068, 0], [-2.168, 1.064, 0.25], [-2.125, 1.052, 0.52], [-2.02, 1.022, 0.64]],
};
