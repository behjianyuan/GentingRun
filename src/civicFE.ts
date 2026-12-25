import * as THREE from 'three';
import { Design, Row, Sheet, surface } from './body';

/**
 * Honda Civic (11th generation, FE sedan) after the facelift launched in Malaysia on 9 January 2025: the 1.5L Turbo RS and the 2.0L e:HEV RS. No maker badges.
 * The older drawing in civic.ts stays as it was: it is the donor that more.ts shapes the Arteon, Saga, Tesla Model 3, MX-5, Supra and Civic Type R from.
 *
 * Sources and what each gave:
 *  - Honda Malaysia's specification sheet (brochure of January 2025, pages 18-19, and the current brochure at honda.com.my/doc/civic/brochure): 4,681 x 1,802 x 1,415 mm,
 *    wheelbase 2,735, track 1,537 / 1,565 on the two RS cars, 235/40 ZR18, kerb 1,362 kg (1.5 RS) and 1,445 kg (e:HEV RS), boot 497 l. It gives no overhangs, clearance or drawing.
 *  - Honda Malaysia's side-on picture of the white RS sedan (current brochure, page 3). It is a perspective view, taken from about 5.5 m off the near wheels, 0.4 m ahead of the
 *    middle of the wheelbase and 1.0 m up (the one spot from which the wheelbase, both ends of the car and the roof all fall where the picture has them). Renders from that same spot were laid over it for the roof line,
 *    the glass outline, door cuts, handles, mirror, lamps, spoiler and fin: belt 0.98 m at the centre pillar, glass up to 1.32, side glass ending in a point 1.53 m behind the
 *    middle of the wheelbase at 1.05 m, handles at 0.84 m, sill 0.21 m, tail lamp from 0.93 down to 0.76 m and reaching 1.76 m behind the middle on the flank.
 *  - Honda Japan's outline drawing of the facelifted car (civic_spec_list.pdf, "寸法イメージ図": the hatchback, which shares everything ahead of the centre pillar): drawn true
 *    to scale along the car (its 4,560 and 2,735 both measure right), so the front overhang is 935 mm and the sedan's rear overhang 4,681 - 2,735 - 935 = 1,011 mm. Its front view
 *    gave the widths of the face: upper grille 0.88 m across at its points and 0.66 along its top, lamps from 0.37 to 0.85 m either side of the middle, lower intake 0.97 m
 *    across its top and 1.15 at its shoulders, slits at 0.78 to 0.87 m. Clearance 135 (Japan), 128 (Thailand); none published for Malaysia.
 *    ponytail: that drawing puts the roof near 1.37 m with the aerial fin at 1.415; the body here keeps the published 1,415 at the roof, which the game's cabin and eye point are set from.
 *  - paultan.org's launch gallery (9 January 2025) for the trim of each car, checked against the specification sheet:
 *    both: gloss black mirror caps, window surround, aerial fin and boot-lid lip spoiler; LED lamps with a strip of light along the top of each headlamp that turns down its outer
 *    end; no front fog lamps (a narrow slit at each corner instead); no sunroof on any Malaysian Civic; body-colour nose above a low hexagon-mesh grille (the black bar that joined
 *    the lamps before the facelift is gone); smoked tail lamps lit as a C; a lever for the gearbox in both (the Malaysian hybrid has no push buttons).
 *    1.5 RS: matte black 18-inch wheels with five pairs of thin spokes, black door handles, one round exhaust finisher each side, black front lip, 7-inch display beside a speedometer dial.
 *    e:HEV RS: matte dark grey 18-inch wheels with five broad forked spokes, handles with a bright strip, one finisher on the right only, a body-colour strip in the front lip,
 *    a 10.2-inch display for the whole cluster and a red outline round the honeycomb vent strip.
 */
const ROWS: Row[] = [
  [[2.245, 0.165, 0], [2.225, 0.165, 0.4], [2.155, 0.168, 0.65], [2.02, 0.18, 0.8], [1.9, 0.195, 0.855], [1.8, 0.2, 0.87]],
  [[2.301, 0.36, 0], [2.277, 0.36, 0.4], [2.185, 0.365, 0.66], [2.03, 0.365, 0.82], [1.88, 0.33, 0.87], [1.76, 0.21, 0.877]],
  [[2.297, 0.54, 0], [2.258, 0.545, 0.4], [2.14, 0.555, 0.67], [1.97, 0.56, 0.835], [1.8, 0.41, 0.883], [1.68, 0.21, 0.88]],
  [[2.24, 0.7, 0], [2.18, 0.708, 0.41], [2.015, 0.732, 0.685], [1.835, 0.685, 0.85], [1.68, 0.44, 0.89], [1.59, 0.21, 0.882]],
  [[2.065, 0.805, 0], [1.995, 0.808, 0.44], [1.83, 0.81, 0.72], [1.7, 0.7, 0.87], [1.585, 0.45, 0.893], [1.535, 0.21, 0.882]],
  [[1.78, 0.878, 0], [1.72, 0.88, 0.47], [1.61, 0.868, 0.755], [1.535, 0.715, 0.885], [1.47, 0.45, 0.896], [1.45, 0.21, 0.882]],
  [[1.42, 0.935, 0], [1.37, 0.933, 0.52], [1.29, 0.912, 0.775], [1.24, 0.725, 0.894], [1.22, 0.45, 0.893], [1.22, 0.21, 0.878]],
  [[1.06, 0.975, 0], [0.96, 0.97, 0.645], [0.89, 0.94, 0.79], [0.85, 0.73, 0.894], [0.85, 0.45, 0.884], [0.85, 0.22, 0.87]],
  [[0.6, 1.205, 0], [0.51, 1.168, 0.62], [0.45, 0.966, 0.8], [0.43, 0.735, 0.891], [0.43, 0.45, 0.878], [0.43, 0.22, 0.867]],
  [[0.26, 1.345, 0], [0.18, 1.3, 0.585], [0.08, 0.978, 0.806], [0.04, 0.738, 0.889], [0.04, 0.45, 0.876], [0.04, 0.22, 0.866]],
  [[-0.05, 1.394, 0], [-0.1, 1.35, 0.567], [-0.2, 0.985, 0.809], [-0.24, 0.742, 0.889], [-0.24, 0.45, 0.877], [-0.24, 0.22, 0.866]],
  [[-0.38, 1.408, 0], [-0.4, 1.366, 0.558], [-0.48, 0.992, 0.81], [-0.53, 0.745, 0.891], [-0.53, 0.45, 0.88], [-0.53, 0.22, 0.867]],
  [[-0.78, 1.39, 0], [-0.78, 1.347, 0.55], [-0.82, 1.0, 0.807], [-0.87, 0.748, 0.895], [-0.87, 0.45, 0.888], [-0.87, 0.22, 0.872]],
  [[-1.15, 1.338, 0], [-1.13, 1.295, 0.545], [-1.14, 1.012, 0.798], [-1.17, 0.75, 0.899], [-1.17, 0.45, 0.896], [-1.17, 0.22, 0.877]],
  [[-1.5, 1.24, 0], [-1.46, 1.205, 0.545], [-1.44, 1.03, 0.784], [-1.43, 0.75, 0.897], [-1.42, 0.45, 0.896], [-1.42, 0.22, 0.877]],
  [[-1.81, 1.125, 0], [-1.76, 1.105, 0.55], [-1.7, 1.018, 0.768], [-1.65, 0.75, 0.886], [-1.58, 0.45, 0.889], [-1.56, 0.22, 0.873]],
  [[-2.04, 1.055, 0], [-2.0, 1.047, 0.55], [-1.9, 0.985, 0.752], [-1.82, 0.745, 0.869], [-1.73, 0.45, 0.878], [-1.69, 0.22, 0.866]],
  [[-2.23, 1.04, 0], [-2.19, 1.03, 0.545], [-2.05, 0.945, 0.737], [-1.95, 0.735, 0.853], [-1.82, 0.45, 0.868], [-1.77, 0.22, 0.857]],
  [[-2.255, 0.9, 0], [-2.22, 0.89, 0.535], [-2.11, 0.845, 0.722], [-2.01, 0.7, 0.842], [-1.88, 0.45, 0.86], [-1.83, 0.22, 0.849]],
  [[-2.3, 0.74, 0], [-2.265, 0.735, 0.525], [-2.16, 0.71, 0.717], [-2.06, 0.61, 0.837], [-1.92, 0.43, 0.856], [-1.86, 0.225, 0.844]],
  [[-2.365, 0.58, 0], [-2.33, 0.575, 0.515], [-2.22, 0.565, 0.711], [-2.1, 0.525, 0.835], [-1.96, 0.39, 0.85], [-1.89, 0.23, 0.838]],
  [[-2.372, 0.4, 0], [-2.337, 0.4, 0.505], [-2.24, 0.395, 0.701], [-2.12, 0.38, 0.823], [-1.99, 0.32, 0.839], [-1.92, 0.235, 0.83]],
  [[-2.31, 0.24, 0], [-2.28, 0.24, 0.485], [-2.19, 0.24, 0.675], [-2.1, 0.24, 0.787], [-2.01, 0.24, 0.816], [-1.94, 0.24, 0.816]],
];
type Kind = 'rs' | 'ehev';
const seam = 'rgba(40,44,48,.8)', soft = 'rgba(30,40,50,.13)', black = '#0a0b0c', TAIL = 17;

let grid: number[][] | undefined;
/** Where on the nose points lie that are given as they are seen: [z, y] from the front, or [x, y, sharp, 1] where they run round onto the flank. Returns [u, v, sharp]. */
const spot = (pts: number[][]) => {
  if (!grid) { grid = []; for (let u = 0.1; u < 6.6; u += 0.03) for (let v = 0; v <= 3.6; v += 0.03) grid.push([u, v, ...surface(ROWS, u, v)]); }
  return pts.map(([a, y, c, flank]) => { let best = grid![0], d = 9; for (const q of grid!) { if (flank ? q[1] < 1.9 : q[0] > 4.4 || q[1] > 3.1) continue; const e = (q[flank ? 2 : 4] - a) ** 2 + (q[3] - y) ** 2; if (e < d) { d = e; best = q; } } return [best[0], best[1], c ?? 0]; });
};
/** Both halves of an outline given from the middle out and back to it, as [z, y]. */
const sym = (h: number[][]) => [...h, ...h.slice(1, -1).reverse().map(([z, y, c]) => [-z, y, c ?? 0])];

const livery = (kind: Kind) => (k: Sheet) => {
  const { g, e, fill, stroke, wrap, glass } = k, both = (f: (s: number) => void) => { f(1); f(-1); }, NS: ('nose' | 'side')[] = ['nose', 'side'], RS: ('rear' | 'side')[] = ['rear', 'side'];
  // Side glass in its gloss black surround: a low straight belt, and a rear point behind the back door.
  const day = [[0.775, 0.953, 1], [0.3, 0.972], [-0.3, 0.983], [-1.18, 0.987, 1], [-1.535, 1.047, 1], [-1.4, 1.128], [-1.245, 1.2], [-0.98, 1.272], [-0.7, 1.308], [-0.4, 1.321], [0, 1.325], [0.25, 1.316, 1], [0.5, 1.16], [0.67, 1.03]];
  fill(g, 'side', day, black, [black, 10]); glass('side', day);
  fill(g, 'side', [[-0.235, 0.984, 1], [-0.345, 0.985, 1], [-0.365, 1.325, 1], [-0.205, 1.325, 1], [-0.17, 1.15]], '#030404'); stroke('side', [[-0.25, 0.985], [-0.285, 1.32]], '#24282c', 2); // centre pillar
  stroke('side', [[-1.02, 0.99], [-0.99, 1.1], [-0.95, 1.27]], '#101214', 11); stroke('side', [[0.6, 0.962], [0.53, 1.13]], '#15181a', 7); // quarter-light bar and the mirror's sail
  // Doors, bonnet edge, wings and the sharp shoulder line from lamp to lamp.
  stroke('side', [[0.76, 0.947], [0.85, 0.93], [0.895, 0.75], [0.9, 0.55], [0.85, 0.285]], seam, 2.5); stroke('side', [[-0.25, 0.975], [-0.215, 0.8], [-0.208, 0.6], [-0.235, 0.29]], seam, 2.5);
  stroke('side', [[-1.2, 0.985], [-1.255, 0.94], [-1.08, 0.68], [-0.915, 0.45], [-0.8, 0.345], [-0.646, 0.306], [0.85, 0.285]], seam, 2.5);
  stroke('side', [[1.0, 0.935], [1.2, 0.9], [1.5, 0.86], [1.7, 0.826]], seam, 2.5); stroke('side', [[1.78, 0.74], [1.7, 0.69], [1.62, 0.63]], seam, 2); stroke('side', [[-1.78, 0.86], [-1.7, 0.74], [-1.6, 0.63]], seam, 2);
  stroke('side', [[1.66, 0.79], [0.9, 0.868], [-0.2, 0.886], [-1.2, 0.895], [-1.74, 0.893]], 'rgba(20,30,40,.2)', 4); stroke('side', [[1.66, 0.805], [0.9, 0.882], [-0.2, 0.9], [-1.2, 0.909], [-1.74, 0.907]], 'rgba(255,255,255,.5)', 3);
  stroke('side', [[0.8, 0.355], [-0.2, 0.405], [-0.9, 0.44]], soft, 7); stroke('side', [[0.95, 0.262], [-0.95, 0.262]], soft, 4); fill(g, 'side', [[0.95, 0.222, 1], [-0.95, 0.222, 1], [-0.95, 0.1, 1], [0.95, 0.1, 1]], black); // sill garnish
  for (const x of [-0.056, -0.988]) fill(g, 'side', [[x + 0.135, 0.842], [x, 0.885], [x - 0.135, 0.85], [x, 0.806]], 'rgba(30,40,50,.17)'); // hand recesses
  // Windscreen, rear screen, bonnet and roof channels from above.
  glass('top', [[1.045, 0, 1], [1.03, 0.3], [0.94, 0.63, 1], [0.53, 0.598], [0.145, 0.555, 1], [0.205, 0.25], [0.22, 0, 1]]); // 2 cm wider a side and 6 cm further back than the real glass, whose edges are blacked out, to keep the pillar and header slim from the driver's seat
  fill(g, 'top', [[1.09, 0, 1], [1.075, 0.3], [0.975, 0.662, 1], [0.93, 0.642, 1], [1.015, 0.3], [1.03, 0, 1]], '#08090a');
  glass('top', [[-1.22, 0, 1], [-1.205, 0.3], [-1.17, 0.5, 1], [-1.45, 0.508], [-1.72, 0.525, 1], [-1.8, 0.25], [-1.81, 0, 1]]); stroke('top', [[-1.85, 0], [-1.82, 0.3], [-1.76, 0.54], [-2.18, 0.525]], seam, 3); stroke('top', [[0.13, 0.562], [-0.5, 0.54], [-1.18, 0.525]], 'rgba(30,36,40,.6)', 3);
  const lid = [[3.3, 0], [3.32, 0.6], [3.4, 1.2], [3.62, 1.7], [4.4, 1.86], [5.5, 1.84], [6.5, 1.8], [7.0, 1.7]]; wrap(g, lid, '', ['nose', 'top', 'side'], [seam, 3], true); stroke('top', [[2.0, 0.28], [1.5, 0.38], [1.05, 0.48]], soft, 5);

  // The face. Low grille: a long hexagon with pointed ends, gloss black honeycomb, under a body-colour nose.
  const slot = sym([[0, 0.667], [0.34, 0.663, 1], [0.445, 0.596, 1], [0.335, 0.534, 1], [0, 0.53]]); fill(g, 'nose', slot, '#050607', ['#1b1e21', 4]); k.mesh('nose', slot, 0.088, 0.03, '#4b5358');
  { const [x, y] = k.at('nose', 0, 0.59); for (const [r, c] of [[24, '#aeb4b8'], [19, '#0b0c0d']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } } // a plain ring where the badge sits
  stroke('nose', [[-0.47, 0.672], [-0.34, 0.682], [0, 0.686], [0.34, 0.682], [0.47, 0.672]], 'rgba(20,30,40,.28)', 4); // the bonnet's edge standing over the grille like a brow
  // Slim lamps that taper to a point beside the grille and wrap round to the wing.
  const lampF = spot([[0.375, 0.628, 1], [0.425, 0.69, 1], [0.62, 0.727], [0.72, 0.745], [1.95, 0.768, 0, 1], [1.72, 0.776, 0, 1], [1.655, 0.752, 1, 1], [1.85, 0.668, 0, 1], [2.0, 0.633, 0, 1], [0.72, 0.603], [0.6, 0.598], [0.42, 0.602, 1]]);
  wrap(g, lampF, '#0c0e10', NS, ['#050606', 3]); wrap(g, spot([[0.47, 0.668], [0.62, 0.698], [0.72, 0.716], [1.93, 0.735, 0, 1], [1.84, 0.735, 0, 1], [1.9, 0.69, 0, 1], [0.72, 0.622], [0.6, 0.618], [0.47, 0.622]]), '#3d454b', NS);
  for (const z of [0.53, 0.63, 0.73]) { const [[u, v]] = spot([[z, 0.655 + (z - 0.53) * 0.1]]); for (const [x, y] of k.dots('nose', u, v)) { for (const [w, c] of [[30, '#1c2227'], [24, '#8f9aa1'], [15, '#e6eef2']] as const) { g.fillStyle = c; g.fillRect(x - w / 2, y - w * 0.36, w, w * 0.72); } e.fillStyle = '#9aa0a4'; e.fillRect(x - 8, y - 5, 16, 10); } }
  const drl = spot([[0.44, 0.676], [0.62, 0.712], [0.72, 0.731], [1.95, 0.753, 0, 1], [1.75, 0.761, 1, 1], [1.785, 0.705, 0, 1]]); wrap(g, drl, '', NS, ['#eef4f7', 7], true); wrap(e, drl, '', NS, ['#fff', 7], true);
  // Lower intake: one wide framed trapezoid of the same mesh, the plate across its top edge.
  const low = sym([[0, 0.482], [0.485, 0.482, 1], [0.578, 0.425, 1], [0.548, 0.272, 1], [0, 0.268]]); fill(g, 'nose', low, '#050607', ['#22262a', 7]); k.mesh('nose', low.map(([z, y, c]) => [z * 0.95, 0.378 + (y - 0.378) * 0.9, c]), 0.088, 0.03, '#4b5358');
  fill(g, 'nose', [[-0.225, 0.49, 1], [0.225, 0.49, 1], [0.225, 0.378, 1], [-0.225, 0.378, 1]], '#0d0f11', ['#5a6166', 3]);
  // A narrow slit at each corner, and the black lip with its turned-up ends. The hybrid carries a body-colour strip in the middle of the lip.
  both((s) => { fill(g, 'nose', [[0.725 * s, 0.445, 1], [0.775 * s, 0.415], [0.788 * s, 0.3, 1], [0.75 * s, 0.272, 1], [0.722 * s, 0.34]], black); stroke('nose', [[0.62 * s, 0.53], [0.76 * s, 0.522], [0.84 * s, 0.47]], soft, 5); });
  fill(g, 'nose', [[-0.9, 0.262, 1], [-0.62, 0.238], [0, 0.232], [0.62, 0.238], [0.9, 0.262, 1], [0.95, 0.1, 1], [-0.95, 0.1, 1]], black); fill(g, 'side', [[1.84, 0.222, 1], [2.3, 0.262, 1], [2.3, 0.1, 1], [1.84, 0.1, 1]], black);
  if (kind === 'ehev') fill(g, 'nose', [[-0.47, 0.226, 1], [0.47, 0.226, 1], [0.44, 0.202, 1], [-0.44, 0.202, 1]], k.hex);

  // The tail. Lamps: a wedge that runs from a point on the boot lid out to the corner and round onto the wing, set back into the body.
  const lamp = k.seen([[0.262, 0.826, 1], [0.45, 0.9], [0.67, 0.925], [0.83, 0.93], [-2.0, 0.93, 0, 1], [-1.765, 0.905, 1, 1], [-1.86, 0.83, 0, 1], [-1.985, 0.765, 0, 1], [0.83, 0.742], [0.675, 0.716, 1], [0.45, 0.772]], TAIL); k.lamp(lamp);
  wrap(g, lamp, '#7a0e15', RS, ['#1a0507', 3]);
  wrap(g, k.seen([[0.33, 0.822, 1], [0.5, 0.858], [0.68, 0.872], [0.83, 0.872], [-1.99, 0.868, 0, 1], [-1.9, 0.862, 0, 1], [-1.95, 0.8, 0, 1], [0.83, 0.765], [0.675, 0.738, 1], [0.47, 0.785]], TAIL), '#24282c', RS, ['#121416', 2]); // the smoked lower half
  for (const [z, y] of [[0.52, 0.815], [0.74, 0.815]]) { const [[u, v]] = k.seen([[z, y]], TAIL); for (const [x, py] of k.dots('rear', u, v)) { g.fillStyle = '#aab2b7'; g.fillRect(x - 22, py - 9, 44, 18); g.fillStyle = '#5d666c'; for (let i = -2; i < 3; i++) g.fillRect(x + i * 9 - 1, py - 9, 2, 18); } } // clear reversing and indicator units
  // Lit as a C: along the top, down the outer end and back along the bottom of the part on the wing.
  const led = k.seen([[0.33, 0.842], [0.5, 0.888], [0.68, 0.908], [0.83, 0.913], [-2.02, 0.912, 0, 1], [-1.81, 0.9, 0, 1], [-1.9, 0.826, 0, 1], [-2.0, 0.788, 0, 1]], TAIL); k.bar(led, 0.009); wrap(g, led, '', RS, ['#e0222a', 10], true); wrap(e, led, '', RS, ['#fff', 10], true);
  // Boot lid, plate, a plain ring for the badge, reflectors in the corners of the bumper and the black valance round the exhaust.
  stroke('rear', [[-0.7, 1.0], [-0.69, 0.93]], seam, 3); stroke('rear', [[0.7, 1.0], [0.69, 0.93]], seam, 3); stroke('rear', [[-0.66, 0.715], [-0.6, 0.63], [-0.5, 0.58], [0, 0.57], [0.5, 0.58], [0.6, 0.63], [0.66, 0.715]], seam, 3);
  stroke('rear', [[-0.262, 0.82], [0, 0.815], [0.262, 0.82]], 'rgba(20,30,40,.3)', 3); fill(g, 'rear', [[-0.25, 0.775, 1], [0.25, 0.775, 1], [0.25, 0.655, 1], [-0.25, 0.655, 1]], '#0d0f11', ['#33383c', 2]);
  { const [x, y] = k.at('rear', 0, 0.897); for (const [r, c] of [[23, '#aeb4b8'], [18, k.hex]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  both((s) => { fill(g, 'rear', [[0.57 * s, 0.512, 1], [0.82 * s, 0.518, 1], [0.832 * s, 0.487, 1], [0.585 * s, 0.478, 1]], '#c2161c', ['#4a070b', 2]); fill(g, 'rear', [[0.5 * s, 0.262, 1], [0.6 * s, 0.305], [0.95 * s, 0.318, 1], [0.95 * s, 0.1, 1], [0.5 * s, 0.1, 1]], black); });
  stroke('rear', [[-0.5, 0.262], [0, 0.266], [0.5, 0.262]], black, 6); stroke('rear', [[-0.8, 0.555], [0, 0.565], [0.8, 0.555]], soft, 4); fill(g, 'side', [[-1.95, 0.235, 1], [-2.42, 0.32, 1], [-2.42, 0.1, 1], [-1.95, 0.1, 1]], black);
};
/** Door handles 0.27 m long, as Honda's side view shows them: gloss black, and on the hybrid with a bright strip along the top. */
const handles = (kind: Kind): THREE.Object3D[] => { const bright = new THREE.MeshStandardMaterial({ color: '#d3d7da', roughness: 0.2, metalness: 0.9 }), gloss = new THREE.MeshPhysicalMaterial({ color: '#0b0c0d', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }), out: THREE.Object3D[] = [];
  for (const h of HANDLES) { let z = 0, best = 9; for (let u = 8; u < 15; u += 0.05) for (let v = 2.6; v < 3.4; v += 0.02) { const p = surface(ROWS, u, v), d = (p[0] - h.x) ** 2 + (p[1] - h.y) ** 2; if (d < best) { best = d; z = p[2]; } }
    for (const s of [1, -1]) { const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.0145, 0.24, 6, 14).rotateZ(Math.PI / 2 - 0.02), gloss); bar.position.set(h.x, h.y, s * (z + 0.002)); bar.scale.z = 0.9; bar.castShadow = true; out.push(bar);
      if (kind === 'ehev') { const q = new THREE.Mesh(new THREE.CapsuleGeometry(0.0035, 0.22, 3, 8).rotateZ(Math.PI / 2 - 0.02), bright); q.position.set(h.x, h.y + 0.011, s * (z + 0.012)); out.push(q); } } } return out; };
const HANDLES = [{ x: -0.056, y: 0.838 }, { x: -0.988, y: 0.846 }];
const base = {
  rows: ROWS, tail: TAIL, tailX: -2.376, noseX: 2.305, arch: 0.376, trim: 'black', pipes: 0.68, mirror: [0.585, 1.003, 0.935], fin: [-1.17, 1.348, 0], handles: [],
  spoiler: [[-2.07, 1.022, -0.66], [-2.18, 1.06, -0.56], [-2.228, 1.074, -0.27], [-2.24, 1.078, 0], [-2.228, 1.074, 0.27], [-2.18, 1.06, 0.56], [-2.07, 1.022, 0.66]],
} satisfies Partial<Design>;
/** The two Malaysian RS cars share every panel; wheels, exhaust finishers, handles and the front lip tell them apart. */
export const CIVIC_FE: Record<Kind, Design> = {
  rs: { ...base, key: 'civic-fe-rs', rim: 'civicVee', paint: livery('rs'), parts: () => ({ parts: handles('rs'), glow: [] }) },
  ehev: { ...base, key: 'civic-fe-ehev', rim: 'civicWye', onePipe: true, paint: livery('ehev'), parts: () => ({ parts: handles('ehev'), glow: [] }) },
};
