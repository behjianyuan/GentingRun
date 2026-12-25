import * as THREE from 'three';
import { Design, flanks, P3, ridges, Row, Sheet } from './body';
import { mazdaFront, mazdaTail, openings, tailOpenings } from './mazdaFront';

/**
 * Mazda 3 (BP) sedan and hatchback as sold in Malaysia from November 2025 (1.5L High Plus, 2.0L High Plus). No maker badges.
 * Measured against Mazda's own four-view drawing (MAZDA3 product catalogue, technical information, October 2025, page 21 "Dimensions (四面図)",
 * drawn at 3.59 mm to the pixel when rendered at 5x), with the body set 23 mm lower than drawn so that the roof stands at the published height:
 *   length 4,660 sedan / 4,460 hatchback, width 1,795, height 1,440 / 1,435 (Bermaz; Japan 1,445 / 1,440), wheelbase 2,725, track 1,570 / 1,580,
 *   front overhang 915, rear overhang 1,020 sedan / 820 hatchback, clearance 135 (Bermaz) / 140 (Japan), 215/45 R18 on 18x7J (651 mm across; the
 *   earlier Malaysian 1.5L ran 205/60 R16), bonnet 0.71 m high at its leading edge, 0.96 over the front axle and 1.01 at the foot of the screen;
 *   windscreen top 0.22 m ahead of the middle of the wheelbase; mirrors 2.06 m tip to tip; exhaust tips 1.155 m apart, 0.29 m up, 80 mm across;
 *   tail lamp rings 0.93 m up, at 0.51 and 0.65 m (hatchback) or 0.52 and 0.67 m (sedan) either side of the middle; hatchback spoiler tip
 *   1.62 m behind the middle of the wheelbase at 1.34 m, its glass running from there down to 1.03 m just above the lamps.
 * Malaysian trim from Bermaz's own specification sheet (kentico.mazda.com.my/Specification/2026/Mazda3.pdf, 22 April 2026): 1.5 and 2.0 High Plus are the same
 * car outside but for the 2.0L's sliding glass sunroof (both bodies) and three more paints (Ceramic Metallic, Deep Crystal Blue, Snowflake White Pearl);
 * 18x7J alloys on 215/45 R18 on all, silver on the sedan and grey on the liftback (black only on the 2.0 High Plus SV, with black mirrors); body-coloured
 * mirrors; LED lamps with signature rings and steering-responsive beams on all; rear spoiler and wiper on the liftback only; kerb 1,402 kg sedan, 1,400 liftback (2.0L).
 * Other trim from paultan.org's launch report and galleries (5 November 2025): both bodies on the same ten-spoke 18-inch wheel; bright wing under the sedan's studded grille, dark wing under the hatchback's black mesh; one round exhaust tip each
 * side on every engine; no sunroof on the 1.5L. The catalogue's equipment tables give the same split of wing and wheel finishes.
 */
const FRONT: Row[] = [
  [[2.19, 0.21, 0], [2.16, 0.21, 0.36], [2.07, 0.21, 0.62], [1.96, 0.21, 0.76], [1.88, 0.21, 0.82], [1.8, 0.21, 0.85]],
  [[2.25, 0.36, 0], [2.22, 0.36, 0.36], [2.12, 0.37, 0.63], [1.98, 0.37, 0.79], [1.86, 0.33, 0.855], [1.76, 0.2, 0.86]],
  [[2.28, 0.55, 0], [2.245, 0.56, 0.36], [2.12, 0.57, 0.64], [1.94, 0.56, 0.805], [1.78, 0.4, 0.872], [1.68, 0.2, 0.865]],
  [[2.268, 0.706, 0], [2.2, 0.714, 0.38], [2.03, 0.722, 0.655], [1.83, 0.66, 0.83], [1.66, 0.42, 0.885], [1.58, 0.2, 0.87]],
  [[2.08, 0.803, 0], [2.0, 0.803, 0.42], [1.83, 0.795, 0.7], [1.68, 0.67, 0.853], [1.56, 0.43, 0.89], [1.5, 0.2, 0.87]],
  [[1.74, 0.897, 0], [1.68, 0.894, 0.46], [1.57, 0.87, 0.74], [1.5, 0.69, 0.873], [1.42, 0.44, 0.893], [1.4, 0.2, 0.87]],
  [[1.38, 0.962, 0], [1.34, 0.958, 0.52], [1.26, 0.925, 0.762], [1.22, 0.7, 0.882], [1.2, 0.44, 0.89], [1.2, 0.2, 0.868]],
  [[1.02, 1.008, 0], [0.93, 0.998, 0.63], [0.9, 0.95, 0.785], [0.9, 0.71, 0.882], [0.9, 0.44, 0.88], [0.9, 0.2, 0.862]],
  [[0.56, 1.215, 0], [0.5, 1.175, 0.605], [0.5, 0.975, 0.8], [0.5, 0.715, 0.88], [0.5, 0.44, 0.872], [0.5, 0.2, 0.858]],
  [[0.2, 1.355, 0], [0.13, 1.31, 0.565], [0.1, 0.993, 0.806], [0.1, 0.72, 0.879], [0.1, 0.44, 0.87], [0.1, 0.2, 0.856]],
  [[-0.15, 1.422, 0], [-0.18, 1.38, 0.548], [-0.2, 1.01, 0.809], [-0.2, 0.725, 0.879], [-0.2, 0.44, 0.87], [-0.2, 0.2, 0.856]],
  [[-0.53, 1.44, 0], [-0.54, 1.4, 0.54], [-0.54, 1.028, 0.81], [-0.54, 0.73, 0.881], [-0.54, 0.44, 0.874], [-0.54, 0.2, 0.858]],
];
const SEDAN: Row[] = [
  [[-0.95, 1.405, 0], [-0.94, 1.363, 0.533], [-0.92, 1.05, 0.805], [-0.9, 0.74, 0.887], [-0.88, 0.44, 0.884], [-0.88, 0.2, 0.862]],
  [[-1.26, 1.343, 0], [-1.23, 1.3, 0.526], [-1.2, 1.068, 0.793], [-1.16, 0.75, 0.892], [-1.14, 0.44, 0.892], [-1.14, 0.2, 0.866]],
  [[-1.6, 1.238, 0], [-1.55, 1.205, 0.53], [-1.49, 1.068, 0.773], [-1.43, 0.757, 0.89], [-1.38, 0.44, 0.892], [-1.38, 0.2, 0.866]],
  [[-1.9, 1.115, 0], [-1.86, 1.095, 0.54], [-1.76, 1.03, 0.752], [-1.66, 0.76, 0.875], [-1.56, 0.44, 0.882], [-1.54, 0.2, 0.86]],
  [[-2.13, 1.062, 0], [-2.09, 1.05, 0.535], [-1.96, 0.99, 0.732], [-1.84, 0.757, 0.852], [-1.72, 0.44, 0.868], [-1.68, 0.2, 0.85]],
  [[-2.295, 1.042, 0], [-2.25, 1.03, 0.52], [-2.1, 0.955, 0.712], [-1.96, 0.745, 0.832], [-1.82, 0.44, 0.855], [-1.77, 0.21, 0.84]],
  [[-2.29, 0.93, 0], [-2.25, 0.915, 0.51], [-2.145, 0.875, 0.697], [-2.015, 0.715, 0.822], [-1.89, 0.44, 0.842], [-1.83, 0.22, 0.83]],
  [[-2.362, 0.755, 0], [-2.33, 0.75, 0.495], [-2.222, 0.735, 0.702], [-2.075, 0.64, 0.82], [-1.94, 0.43, 0.836], [-1.875, 0.23, 0.82]],
  [[-2.375, 0.46, 0], [-2.342, 0.456, 0.48], [-2.232, 0.45, 0.69], [-2.085, 0.43, 0.81], [-1.965, 0.36, 0.825], [-1.9, 0.24, 0.812]],
  [[-2.325, 0.335, 0], [-2.295, 0.335, 0.46], [-2.195, 0.33, 0.665], [-2.07, 0.315, 0.775], [-1.985, 0.29, 0.8], [-1.915, 0.26, 0.8]],
];
const HATCH: Row[] = [
  [[-0.95, 1.412, 0], [-0.94, 1.37, 0.533], [-0.92, 1.052, 0.805], [-0.9, 0.74, 0.887], [-0.88, 0.44, 0.884], [-0.88, 0.2, 0.862]],
  [[-1.3, 1.374, 0], [-1.28, 1.33, 0.535], [-1.22, 1.075, 0.79], [-1.16, 0.75, 0.892], [-1.14, 0.44, 0.892], [-1.14, 0.2, 0.866]],
  [[-1.52, 1.348, 0], [-1.5, 1.305, 0.545], [-1.44, 1.075, 0.772], [-1.4, 0.757, 0.89], [-1.36, 0.44, 0.892], [-1.36, 0.2, 0.866]],
  [[-1.615, 1.336, 0], [-1.6, 1.3, 0.56], [-1.56, 1.06, 0.76], [-1.52, 0.757, 0.884], [-1.46, 0.44, 0.888], [-1.45, 0.2, 0.864]], // the spoiler's trailing edge
  [[-1.645, 1.3, 0], [-1.64, 1.265, 0.555], [-1.66, 1.04, 0.75], [-1.62, 0.757, 0.875], [-1.55, 0.44, 0.882], [-1.53, 0.2, 0.859]], // the top of the glass under it
  [[-1.995, 1.105, 0], [-1.97, 1.085, 0.53], [-1.86, 0.97, 0.725], [-1.76, 0.74, 0.85], [-1.67, 0.44, 0.862], [-1.62, 0.21, 0.845]],
  [[-2.1, 0.96, 0], [-2.07, 0.95, 0.52], [-1.96, 0.87, 0.705], [-1.85, 0.69, 0.83], [-1.74, 0.43, 0.846], [-1.685, 0.22, 0.833]],
  [[-2.165, 0.72, 0], [-2.13, 0.715, 0.5], [-2.03, 0.69, 0.695], [-1.895, 0.6, 0.817], [-1.775, 0.42, 0.833], [-1.71, 0.23, 0.82]],
  [[-2.18, 0.47, 0], [-2.147, 0.466, 0.48], [-2.045, 0.46, 0.69], [-1.91, 0.43, 0.81], [-1.8, 0.36, 0.825], [-1.735, 0.24, 0.812]],
  [[-2.125, 0.335, 0], [-2.095, 0.335, 0.46], [-2.0, 0.33, 0.665], [-1.885, 0.315, 0.775], [-1.81, 0.29, 0.8], [-1.75, 0.26, 0.8]],
];

type Body = 'sedan' | 'hatch';
/** The 1.5L has a plain steel roof; the 2.0L has a glass sunroof. A fine body has real glass and tail lamps set into openings. */
const livery = (body: Body, fine = false, sunroof = true) => (k: Sheet) => {
  const { g, e, fill, stroke, wrap, glass } = k;
  const seam = 'rgba(8,2,4,.72)', soft = 'rgba(0,0,0,.28)', chrome = '#c9cdd0', black = '#0d0e10', both = (f: (s: number) => void) => { f(1); f(-1); };

  // Side windows, with a bright surround and a gloss black centre pillar.
  const day = body === 'sedan'
    ? [[0.84, 0.975, 1], [0.4, 0.998], [-0.35, 1.022], [-0.95, 1.056], [-1.2, 1.083], [-1.325, 1.165], [-1.2, 1.232], [-0.95, 1.298], [-0.6, 1.336], [-0.25, 1.33], [0.08, 1.27], [0.45, 1.143]]
    : [[0.84, 0.975, 1], [0.4, 0.998], [-0.35, 1.022], [-0.85, 1.058], [-1.03, 1.09], [-1.13, 1.175], [-1.02, 1.255], [-0.85, 1.308], [-0.55, 1.338], [-0.25, 1.332], [0.08, 1.27], [0.45, 1.143]];
  glass('side', day, [chrome, 8]); glass('side', day, [black, 3]);
  fill(g, 'side', [[-0.235, 1.017, 1], [-0.375, 1.022, 1], [-0.415, 1.345, 1], [-0.31, 1.345, 1]], '#050607'); stroke('side', [[-0.31, 1.02], [-0.365, 1.34]], '#24282c', 2); const q = body === 'sedan' ? -0.93 : -0.8; stroke('side', [[q, 1.052], [q - 0.0, 1.31]], '#1b1e21', 7); stroke('side', [[0.6, 0.985], [0.53, 1.1]], '#1b1e21', 6);
  // Doors, sill and fuel flap.
  const back = body === 'sedan' ? [[-1.33, 1.15], [-1.23, 0.98], [-1.1, 0.8], [-0.98, 0.63], [-0.9, 0.5], [-0.87, 0.35]] : [[-1.12, 1.13], [-1.1, 0.97], [-1.04, 0.8], [-0.96, 0.63], [-0.9, 0.5], [-0.87, 0.35]];
  stroke('side', [[0.8, 0.965], [0.845, 0.92], [0.85, 0.7], [0.834, 0.33]], seam, 3); stroke('side', [[-0.29, 1.015], [-0.275, 0.8], [-0.235, 0.5], [-0.215, 0.33]], seam, 3); stroke('side', back, seam, 3); stroke('side', [[0.98, 0.325], [-0.98, 0.3]], seam, 3); stroke('side', [[0.98, 0.31], [-0.98, 0.285]], 'rgba(255,190,190,.16)', 3);
  { const [x, y] = k.at('side', body === 'sedan' ? -1.45 : -1.42, 0.965); g.strokeStyle = soft; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, 30, 32, 0, 0, 7); g.stroke(); }
  for (const x of [-0.084, -1.02]) { fill(g, 'side', [[x + 0.115, 0.862], [x, 0.886], [x - 0.115, 0.87], [x, 0.846]], 'rgba(0,0,0,.34)'); }
  // Dark trim along the very bottom.
  fill(g, 'side', [[1.05, 0.232, 1], [-1.05, 0.232, 1], [-1.05, 0, 1], [1.05, 0, 1]], black);

  // Bonnet, windscreen, roof and (sedan) rear screen from above.
  glass('top', [[1.01, 0, 1], [1.0, 0.3], [0.915, 0.612, 1], [0.5, 0.58], [0.15, 0.535, 1], [0.185, 0.25], [0.195, 0, 1]]); // widened 2 cm a side and carried 3 cm further back than drawn, where the real glass is blacked out, to keep the pillar and header slim from the driver's seat
  fill(g, 'top', [[1.05, 0, 1], [1.035, 0.3], [0.94, 0.64, 1], [0.905, 0.62, 1], [0.985, 0.3], [1.0, 0, 1]], '#0a0b0c');
  stroke('top', [[0.16, 0.53], [-0.6, 0.505], [-1.2, 0.49]], 'rgba(0,0,0,.45)', 3); { const roof = [[-0.02, 0, 1], [-0.03, 0.34], [-0.07, 0.385, 1], [-0.43, 0.38, 1], [-0.46, 0.34], [-0.47, 0, 1]]; if (sunroof) glass('top', roof, ['#0a0b0c', 5]); } // the 2.0L's sunroof; ponytail: size judged from photographs (about 0.77 m by 0.45 m of glass), Mazda's drawing shows the plain roof
  if (body === 'sedan') { glass('top', [[-1.2, 0, 1], [-1.185, 0.3], [-1.15, 0.475, 1], [-1.5, 0.49], [-1.8, 0.5, 1], [-1.86, 0.25], [-1.875, 0, 1]]); stroke('top', [[-1.9, 0], [-1.88, 0.3], [-1.83, 0.515], [-2.25, 0.5]], seam, 3); }
  // Bonnet edge: across the nose, over the lamps and back along the wings.
  const lid = [[3.42, 0], [3.44, 0.6], [3.5, 1.2], [3.72, 1.72], [4.4, 1.74], [5.5, 1.66], [6.5, 1.58], [7.02, 1.42]]; wrap(g, lid, '', ['nose', 'top', 'side'], [seam, 3], true); wrap(g, lid.map(([u, v]) => [u + 0.05, v - 0.04]), '', ['nose', 'top', 'side'], ['rgba(255,255,255,.10)', 3], true);

  // Nose: the grille, wing, lamps and intake are separate parts set into openings cut here.
  if (body === 'sedan') { wrap(g, [[0.93, 1.72, 1], [1.0, 2.4], [0.98, 3.02, 1], [0.7, 2.6], [0.52, 1.72, 1]], '#1d2023', ['nose', 'side']); wrap(g, [[0.88, 1.85], [0.93, 2.4], [0.9, 2.8], [0.76, 2.4]], '#3f4549', ['nose', 'side']); }
  stroke('nose', [[-0.8, 0.193], [0, 0.186], [0.8, 0.193]], black, 5);
  openings(k, body);

  // Tail, with heights and widths read off Mazda's rear view. The hatchback's glass runs from under the spoiler to just above the lamps.
  const hatch = body === 'hatch', RS: ('rear' | 'side')[] = ['rear', 'side'];
  if (hatch) {
    glass('rear', [[-0.5, 1.283, 1], [0, 1.295], [0.5, 1.283, 1], [0.59, 1.14], [0.605, 1.055, 1], [0.3, 1.032], [0, 1.027], [-0.3, 1.032], [-0.605, 1.055, 1], [-0.59, 1.14]]);
    for (const c of [g, e]) stroke('rear', [[-0.2, 1.289], [0.2, 1.289]], c === g ? '#a80f16' : '#fff', 5, c); // stop lamp under the spoiler
    stroke('rear', [[0.03, 1.046], [-0.3, 1.078]], '#0a0b0c', 7); stroke('rear', [[0.03, 1.046], [0.06, 1.05]], '#0a0b0c', 13); // wiper parked along the foot of the glass
    stroke('rear', [[-0.62, 1.04], [-0.6, 0.86], [-0.55, 0.73], [-0.44, 0.69], [0, 0.682], [0.44, 0.69], [0.55, 0.73], [0.6, 0.86], [0.62, 1.04]], seam, 3);
  } else { stroke('rear', [[-0.545, 1.03], [-0.572, 0.86], [-0.555, 0.69], [-0.5, 0.66], [0, 0.65], [0.5, 0.66], [0.555, 0.69], [0.572, 0.86], [0.545, 1.03]], seam, 3); for (const z of [0.572, -0.572]) stroke('rear', [[z, 0.93], [z, 0.78]], '#120304', 4); }
  if (fine) tailOpenings(k); else {
    // Slim dark housings that deepen round two rings and run to a point on the flank. Outline: inner tip, along the top to the point, back along the bottom.
    const tail = k.seen([[0.33, 0.93, 1], [0.5, 0.975], [0.67, 0.985], [-1.87, 0.98, 0, 1], [-1.71, 0.962, 1, 1], [-1.8, 0.938, 0, 1], [-1.92, 0.9, 0, 1], [0.67, 0.87], [0.5, 0.874], [0.345, 0.908, 1]], 16), n = tail.length, mid = tail.slice(0, n / 2).map(([u, v], i) => [(u + tail[n - 1 - i][0]) / 2, (v + tail[n - 1 - i][1]) / 2]);
    k.lamp(tail); wrap(g, tail, '#2a0609', RS, ['#080304', 4]); for (const c of [g, e]) wrap(c, mid, '', RS, [c === g ? '#c4242c' : '#fff', c === g ? 7 : 5], true);
    for (const [z, r] of [[0.51, 0.03], [0.652, 0.034]]) { const [[u, v]] = k.seen([[z, 0.928]], 16); k.ring(u, v, r); for (const [x, y] of k.dots('rear', u, v)) { for (const [q, c] of [[r * 520, '#140304'], [r * 440, '#e2353a'], [r * 330, '#1b1012'], [r * 180, '#5d4a4c']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } e.lineWidth = 5; e.strokeStyle = '#fff'; e.beginPath(); e.arc(x, y, r * 390, 0, 7); e.stroke(); } }
  }
  // A plain ring where the badge sits, the plate in its recess, reflectors low at the corners, and the dark valance between the exhaust tips.
  { const [x, y] = k.at('rear', 0, hatch ? 0.928 : 0.915); for (const [r, c] of [[19, '#a3a9ad'], [15, k.hex]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  fill(g, 'rear', [[-0.33, 0.572, 1], [0.33, 0.572, 1], [0.39, 0.43], [0.36, 0.408], [-0.36, 0.408], [-0.39, 0.43]], 'rgba(255,255,255,.10)', [soft, 3]); fill(g, 'rear', [[-0.26, 0.545, 1], [0.26, 0.545, 1], [0.26, 0.435, 1], [-0.26, 0.435, 1]], '#15171a', ['#3a3f43', 2]);
  fill(g, 'rear', hatch ? [[-0.9, 0.36, 1], [-0.52, 0.4], [0.52, 0.4], [0.9, 0.36, 1], [0.9, 0.1, 1], [-0.9, 0.1, 1]] : [[-0.74, 0.35, 1], [-0.5, 0.385], [0.5, 0.385], [0.74, 0.35, 1], [0.74, 0.1, 1], [-0.74, 0.1, 1]], black);
  both((s) => fill(g, 'rear', [[0.555 * s, 0.44, 1], [0.765 * s, 0.446, 1], [0.765 * s, 0.412, 1], [0.575 * s, 0.405, 1]], '#c2161c', ['#3a0507', 2])); stroke('rear', [[-0.8, 0.6], [-0.6, 0.62]], soft, 2); stroke('rear', [[0.8, 0.6], [0.6, 0.62]], soft, 2);
};
/** The black fins that close the gap between the liftback's spoiler and its glass at each side. */
const fins = () => { const s = new THREE.Shape([[-1.6, 1.3], [-1.655, 1.292], [-1.77, 1.2], [-1.72, 1.205]].map(([x, y]) => new THREE.Vector2(x, y))), m = new THREE.MeshStandardMaterial({ color: '#0b0c0d', roughness: 0.3 });
  return [-0.562, 0.546].map((z) => { const k = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false }), m); k.position.z = z; k.castShadow = true; return k; }); };
/** One round exhaust tip each side on every engine, 1.155 m apart and tucked up under the bumper. */
const tips = (tailX: number) => { const chrome = new THREE.MeshStandardMaterial({ color: '#c9cdd0', roughness: 0.18, metalness: 0.9, side: THREE.DoubleSide }), soot = new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.9 }), out: THREE.Object3D[] = [];
  for (const z of [-0.5775, 0.5775]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.039, 0.14, 28, 1, true).rotateZ(Math.PI / 2), chrome), c = new THREE.Mesh(new THREE.CircleGeometry(0.038, 24).rotateY(-Math.PI / 2), soot); t.position.set(tailX + 0.2, 0.29, z); c.position.set(tailX + 0.18, 0.29, z); t.castShadow = true; out.push(t, c); } return out; };
const rows: Record<Body, Row[]> = { sedan: [...FRONT, ...SEDAN], hatch: [...FRONT, ...HATCH] };
/** Two raised lines run down the bonnet from the windscreen corners towards the grille. */
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bonnet = (p: P3, u: number) => { if (u < 3.05 || u > 7) return; const t = Math.abs(p[2]) - (0.4 + (2.15 - p[0]) * 0.165), w = t < 0 ? 0.05 : 0.13; p[1] += 0.015 * Math.exp(-((t / w) ** 2)) * step(3.05, 3.7, u) * (1 - step(6, 7, u)); };
// Flanks are shaped on top of the bonnet lines, for every body.
const shaped = rows.sedan; for (const r of Object.values(rows)) ridges.set(r, (p, u) => { bonnet(p, u); flanks(p, 1.3625, 0.335, 0.354, 2.28, r === rows.sedan ? -2.38 : -2.18); });
// The aerial is printed in the glass: there is no fin on the roof, so the one every body carries is put away inside the floor.
const NOFIN: P3 = [0, 0.456, 0];
const common = { wings: true, noseX: 2.28, arch: 0.354, rim: 'tenEven', mirror: [0.56, 1.04, 0.925], trim: 'paint', pipes: 0, fin: NOFIN, handles: [{ x: -0.084, y: 0.862, z: 0.853 }, { x: -1.02, y: 0.878, z: 0.862 }] } satisfies Partial<Design>;
const deep = { ...common, rows: shaped, parts: () => { const f = mazdaFront(shaped, 'sedan'), t = mazdaTail(shaped); return { parts: [...f.parts, ...t.parts, ...tips(-2.38)], glow: f.glow, stop: t.stop }; }, tail: 17, tailX: -2.38 };
const five = { ...common, rows: rows.hatch, parts: () => { const f = mazdaFront(rows.hatch, 'hatch'); return { parts: [...f.parts, ...tips(-2.18), ...fins()], glow: f.glow }; }, tail: 16, tailX: -2.18 };
/** The 1.5L and the 2.0L share every panel; in Malaysia only the 2.0L has the glass sunroof. The sedan's wheels are silver, the liftback's grey. */
export const MAZDA3: Record<Body | 'sedan15' | 'hatch15', Design> = {
  sedan15: { ...deep, key: 'mazda3-sedan-15', paint: livery('sedan', true, false) },
  sedan: { ...deep, key: 'mazda3-sedan-20', paint: livery('sedan', true) },
  hatch15: { ...five, key: 'mazda3-hatch-15', rim: 'tenGrey', paint: livery('hatch', false, false) },
  hatch: { ...five, key: 'mazda3-hatch-20', rim: 'tenGrey', paint: livery('hatch') },
};
