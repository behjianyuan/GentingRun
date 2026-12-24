import { Design, P3, Row, Sheet } from './body';
import { ROWS } from './city';

/**
 * Proton S70, shaped by eye from photographs of its front and side. No maker badges.
 * It shares a three-box outline with the City, stretched to its own length, width, height and wheelbase, with a taller, blunter bonnet.
 */
const NOSE_Y: Record<number, number> = { 2: 0.02, 3: 0.055, 4: 0.035, 5: 0.018, 6: 0.006 };
const rows: Row[] = ROWS.map((r, i) => r.map(([x, y, z], k): P3 => [x > 0 ? x * 0.9885 : x * 1.016, y * 0.993 + (k < 4 ? NOSE_Y[i] ?? 0 : 0), z * 1.0405]));
const seam = 'rgba(2,6,10,.8)', soft = 'rgba(0,0,0,.25)', black = '#0a0b0c', chrome = '#cfd3d6';
function paint(k: Sheet) {
  const { g, e, fill, stroke, wrap, glass } = k, both = (f: (s: number) => void) => { f(1); f(-1); };
  // Three side windows over a full-length bright strip.
  const day = [[0.88, 1.008, 1], [0.4, 1.03], [-0.3, 1.047], [-0.95, 1.062], [-1.3, 1.078, 1], [-1.375, 1.1], [-1.27, 1.19], [-1.08, 1.29], [-0.85, 1.352], [-0.55, 1.38], [-0.22, 1.384], [0.06, 1.358], [0.32, 1.292], [0.55, 1.195], [0.74, 1.085]];
  fill(g, 'side', day, black, [black, 11]); glass('side', day); fill(g, 'side', [[-0.25, 1.04, 1], [-0.375, 1.046, 1], [-0.4, 1.39, 1], [-0.3, 1.39, 1]], '#030404'); stroke('side', [[-0.305, 1.045], [-0.35, 1.385]], '#202428', 2); stroke('side', [[-1.06, 1.066], [-0.96, 1.32]], '#111316', 12); stroke('side', [[0.64, 1.015], [0.58, 1.165]], '#16191c', 7);
  stroke('side', [[0.95, 0.99], [0.4, 1.013], [-0.3, 1.031], [-0.95, 1.046], [-1.38, 1.075]], chrome, 7);
  // Doors, wings, belt crease and sill.
  stroke('side', [[0.865, 0.99], [0.895, 0.9], [0.895, 0.7], [0.875, 0.5], [0.85, 0.33]], seam, 2.5); stroke('side', [[-0.285, 1.025], [-0.275, 0.8], [-0.265, 0.5], [-0.265, 0.33]], seam, 2.5); stroke('side', [[-1.4, 1.07], [-1.31, 0.95], [-1.2, 0.83], [-1.1, 0.69], [-0.985, 0.47], [-0.88, 0.36], [-0.76, 0.32], [0.85, 0.32]], seam, 2.5);
  stroke('side', [[1.0, 0.985], [1.35, 0.955], [1.65, 0.9]], seam, 2.5); stroke('side', [[1.45, 0.915], [0.9, 0.93], [0, 0.945], [-1.0, 0.955], [-1.75, 0.955]], 'rgba(255,255,255,.17)', 3); stroke('side', [[1.45, 0.905], [0.9, 0.92], [0, 0.935], [-1.0, 0.945], [-1.75, 0.945]], 'rgba(0,0,0,.35)', 4);
  stroke('side', [[0.92, 0.272], [-0.92, 0.272]], chrome, 3); fill(g, 'side', [[1.0, 0.24, 1], [-1.0, 0.24, 1], [-1.0, 0.1, 1], [1.0, 0.1, 1]], black); { const [x, y] = k.at('side', -1.52, 0.86); g.strokeStyle = soft; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - 28, y - 30, 56, 60, 14); g.stroke(); }
  for (const x of [-0.08, -1.0]) fill(g, 'side', [[x + 0.115, 0.868], [x, 0.898], [x - 0.115, 0.878], [x, 0.85]], 'rgba(0,0,0,.3)');
  // Screens, bonnet creases, sunroof-free roof and boot from above.
  glass('top', [[1.14, 0, 1], [1.125, 0.3], [1.03, 0.61, 1], [0.6, 0.575], [0.285, 0.535, 1], [0.34, 0.25], [0.355, 0, 1]]); fill(g, 'top', [[1.18, 0, 1], [1.165, 0.3], [1.06, 0.64, 1], [1.02, 0.62, 1], [1.11, 0.3], [1.125, 0, 1]], '#08090a');
  glass('top', [[-1.19, 0, 1], [-1.175, 0.3], [-1.14, 0.5, 1], [-1.42, 0.51], [-1.64, 0.525, 1], [-1.72, 0.25], [-1.73, 0, 1]]); stroke('top', [[-1.76, 0], [-1.74, 0.3], [-1.69, 0.54], [-2.18, 0.525]], seam, 3); stroke('top', [[0.26, 0.55], [-0.5, 0.53], [-1.14, 0.52]], 'rgba(0,0,0,.4)', 3); stroke('top', [[2.1, 0.0], [2.07, 0.3], [1.97, 0.46]], seam, 3); stroke('top', [[1.95, 0.3], [1.5, 0.38], [1.12, 0.47]], 'rgba(255,255,255,.12)', 4); stroke('top', [[1.95, 0.315], [1.5, 0.395], [1.12, 0.485]], 'rgba(0,0,0,.25)', 4);

  // Nose: broad studded grille with a bright lower edge.
  const half = [[0, 0.728], [0.4, 0.728], [0.545, 0.72, 1], [0.595, 0.665], [0.565, 0.585], [0.44, 0.487], [0.25, 0.462], [0, 0.457]], full = [...half, ...half.slice(1, -1).reverse().map(([z, y, c]) => [-z, y, c ?? 0])]; fill(g, 'nose', full, '#08090a'); g.save(); k.path(g, full.map(([z, y, c]) => [...k.at('nose', z, y), c ?? 0]), true); g.clip();
  for (let j = 0; j < 12; j++) for (let i = -16; i < 17; i++) { const [x, y] = k.at('nose', i * 0.042 + (j % 2) * 0.021, 0.715 - j * 0.0235); g.fillStyle = '#7d858b'; g.beginPath(); g.moveTo(x - 4.5, y - 3.5); g.lineTo(x + 4.5, y - 3.5); g.lineTo(x, y + 4); g.fill(); g.strokeStyle = '#25292d'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 8, y - 5); g.lineTo(x, y + 6); g.lineTo(x + 8, y - 5); g.stroke(); } g.restore();
  both((s) => stroke('nose', [[0, 0.446], [0.25 * s, 0.451], [0.45 * s, 0.477], [0.58 * s, 0.58], [0.61 * s, 0.665]], chrome, 8));
  // Lamps: deep, squared, with two stacked light strips.
  wrap(g, [[2.88, 1.62, 1], [3.05, 2.05], [3.45, 2.4], [4.0, 2.62, 1], [3.45, 2.83], [2.75, 2.75], [2.3, 2.45], [2.2, 1.7, 1]], '#0d1013', ['nose', 'side'], ['#040506', 3]);
  for (const line of [[[2.8, 1.75], [2.96, 2.1], [3.26, 2.45], [3.68, 2.62]], [[2.42, 1.76], [2.52, 2.1], [2.7, 2.45], [3.1, 2.68]]]) { wrap(g, line, '', ['nose', 'side'], ['#e9f0f4', 8], true); wrap(e, line, '', ['nose', 'side'], ['#fff', 8], true); }
  for (const v of [1.95, 2.25]) for (const [x, y] of k.dots('nose', v < 2 ? 2.65 : 2.72, v)) { for (const [r, c] of [[13, '#262d33'], [10, '#9aa5ac'], [6, '#eef4f7']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } e.fillStyle = '#fff'; e.beginPath(); e.arc(x, y, 7, 0, 7); e.fill(); }
  // Low intake, corner vents with bright brackets, plate.
  const low = [[-0.6, 0.355, 1], [0.6, 0.355, 1], [0.52, 0.262, 1], [-0.52, 0.262, 1]]; fill(g, 'nose', low, black); for (const y of [0.335, 0.31, 0.285]) stroke('nose', [[-0.52, y], [0.52, y]], '#2c3135', 3); stroke('nose', [[-0.58, 0.248], [0, 0.243], [0.58, 0.248]], chrome, 4);
  both((s) => { fill(g, 'nose', [[0.735 * s, 0.525, 1], [0.79 * s, 0.4, 1], [0.665 * s, 0.31, 1]], black); stroke('nose', [[0.785 * s, 0.41], [0.735 * s, 0.52, 1], [0.665 * s, 0.315, 1], [0.76 * s, 0.33]], chrome, 5); }); fill(g, 'nose', [[-0.26, 0.45, 1], [0.26, 0.45, 1], [0.26, 0.34, 1], [-0.26, 0.34, 1]], '#0d0f11', ['#c9cdd0', 2.5]);

  // Tail: slim lamps joined right across the boot.
  const views: ('rear' | 'side')[] = ['rear', 'side'], lamp = [[17.85, 0.7, 1], [17.65, 1.5], [17.2, 2.05], [16.3, 2.42, 1], [17.1, 2.5], [17.95, 2.15], [18.3, 1.5], [18.35, 0.7, 1]]; k.lamp(lamp); wrap(g, lamp, '#4d090d', views, ['#070304', 4]); fill(g, 'rear', [[-0.4, 0.945, 1], [0.4, 0.945, 1], [0.4, 0.86, 1], [-0.4, 0.86, 1]], '#4d090d', ['#070304', 3]);
  const led = [[18.0, 0.7], [17.95, 1.5], [17.55, 2.1], [16.85, 2.4]]; k.bar(led); wrap(g, led, '', views, ['#e0222a', 10], true); wrap(e, led, '', views, ['#fff', 10], true); stroke('rear', [[-0.4, 0.915], [0.4, 0.915]], '#e0222a', 9); stroke('rear', [[-0.4, 0.915], [0.4, 0.915]], '#fff', 9, e);
  stroke('rear', [[-0.58, 1.03], [-0.6, 0.88], [-0.57, 0.68], [-0.44, 0.61], [0, 0.6], [0.44, 0.61], [0.57, 0.68], [0.6, 0.88], [0.58, 1.03]], seam, 3); fill(g, 'rear', [[-0.26, 0.78, 1], [0.26, 0.78, 1], [0.26, 0.67, 1], [-0.26, 0.67, 1]], '#0d0f11', ['#c9cdd0', 2.5]);
  fill(g, 'rear', [[-0.95, 0.33, 1], [-0.5, 0.35], [0.5, 0.35], [0.95, 0.33, 1], [0.95, 0.1, 1], [-0.95, 0.1, 1]], black); both((s) => fill(g, 'rear', [[0.53 * s, 0.425, 1], [0.76 * s, 0.435, 1], [0.76 * s, 0.4, 1], [0.55 * s, 0.392, 1]], '#c2161c', ['#3a0507', 2])); stroke('rear', [[-0.5, 0.275], [0.5, 0.275]], chrome, 4);
}
export const S70: Design = {
  key: 's70', rows, tail: 17, tailX: -2.357, noseX: 2.245, arch: 0.368, rim: 'ten', trim: 'paint', pipes: 0, mirror: [0.59, 1.075, 0.97], fin: [-1.0, 1.445, 0], paint,
  handles: [{ x: -0.08, y: 0.878, z: 0.866 }, { x: -1.0, y: 0.888, z: 0.876 }],
};
