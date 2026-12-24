import * as THREE from 'three';
import { Design, P3, Row, Sheet } from './body';
import { CARS, CarSpec, tyreRadius } from './cars';
import { CIVIC } from './civic';
import { HRV } from './hrv';
import { X70 } from './x70';

/**
 * Bodies shaped from one of three hand-built ones: the Civic for low cars, the HR-V for coupe-roofed crossovers and the X70 for
 * upright ones. The donor is stretched to the new car's published length, width, height and wheelbase, its cabin can be slid back
 * behind a longer bonnet and its tail stood upright, and it keeps the donor's windows, seams and sills. Each car then paints its own
 * face and tail, written in the donor's coordinates. The proportions are right; the fine surfacing is the donor's. No maker badges.
 */
const DONOR = { civic: [CIVIC, 'civic-rs'], hrv: [HRV, 'hrv'], x70: [X70, 'x70'] } as const;
const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
interface Look {
  id: string; from: keyof typeof DONOR; /** Black sills and wheel surrounds. */ clad?: boolean; /** Keep the donor's own face and tail. */ full?: boolean;
  /** Metres the top of the tail is pushed out to stand it upright, and the front overhang's share of both overhangs. The cabin slides back by the spec's cab. */
  box?: number; nose?: number; /** 0 to 1: how far the nose is raised and the windscreen stood up, for a square-cut body. */ square?: number;
  face: (k: Sheet) => void; rim: Design['rim']; trim?: Design['trim']; pipes?: number; onePipe?: boolean; handles?: number; spoiler?: boolean;
  parts?: (M: (p: P3) => P3, s: CarSpec) => THREE.Object3D[];
}
function derive(o: Look): Design {
  const [d, donor] = DONOR[o.from], from = CARS.find((c) => c.id === donor)!, s = CARS.find((c) => c.id === o.id)!, xa = from.wb / 2, fo0 = d.noseX - xa, ro0 = -d.tailX - xa, over = s.l - s.wb, fo = over * (o.nose ?? fo0 / (fo0 + ro0)), ro = over - fo;
  const M = ([x, y, z]: P3): P3 => {
    if (s.cab) x -= s.cab * S(d.noseX - 0.3, xa - 0.4, x) * S(d.tailX + 0.15, -xa + 0.2, x);
    if (o.square) { y += o.square * 0.13 * S(0.6, 0.95, y) * S(1.4, 2.15, x); x += o.square * 0.14 * S(1.2, 1.6, y) * S(-0.3, 0.7, x); }
    if (o.box) x = Math.max(d.tailX + 0.04, x - o.box * S(0.95, 1.45, y) * S(-xa + 0.5, -xa - 0.3, x));
    return [x > xa ? s.wb / 2 + ((x - xa) * fo) / fo0 : x < -xa ? -s.wb / 2 + ((x + xa) * ro) / ro0 : (x * s.wb) / from.wb, (y * s.h) / from.h, (z * s.w) / from.w];
  };
  const rows: Row[] = d.rows.map((r) => r.map(M)), R = tyreRadius(s.tyre), arch = R + 0.048;
  return {
    key: o.id, rows, tail: d.tail, tailX: M([d.tailX, 0.5, 0])[0], noseX: M([d.noseX, 0.5, 0])[0], arch, rim: o.rim, trim: o.trim ?? 'paint', pipes: o.pipes ?? 0, onePipe: o.onePipe,
    handles: d.handles.slice(0, o.handles ?? 2).map((h) => { const [x, y, z] = M([h.x, h.y, h.z]); return { x, y, z }; }), mirror: M(d.mirror), fin: M(d.fin), spoiler: o.spoiler ? d.spoiler?.map(M) : undefined,
    parts: o.parts && (() => ({ parts: o.parts!(M, s), glow: [] })),
    paint: (k) => { k.warp = M; k.plain = !o.full; k.bare = !o.clad; d.paint(k, rows); k.plain = k.bare = false; o.face(k); k.warp = undefined; if (o.clad) k.surround(s.wb / 2, R + 0.01, arch + 0.075); },
  };
}

// Pieces every face is put together from. Lamp outlines are [u, v] on the surface; grilles are [z, y] seen from the front.
const black = '#0b0c0d', chrome = '#d3d7da', seam = 'rgba(40,44,48,.75)', NS: ('nose' | 'side')[] = ['nose', 'side'], RS: ('rear' | 'side')[] = ['rear', 'side'];
/** Both halves of a shape given from the centre line out and back to it. */
const sym = (h: number[][]) => [...h, ...h.slice(1, -1).reverse().map(([z, y, c]) => [-z, y, c ?? 0])];
const headlamp = (k: Sheet, o: number[][], drl: number[][], w = 8) => { k.wrap(k.g, o, '#0c0e10', NS, ['#050606', 3]); k.wrap(k.g, drl, '', NS, ['#eef4f7', w], true); k.wrap(k.e, drl, '', NS, ['#fff', w], true); };
const eyes = (k: Sheet, at: number[][], r = 10) => { for (const [u, v] of at) for (const [x, y] of k.dots('nose', u, v)) { for (const [q, c] of [[r + 3, '#262d33'], [r, '#97a2a9'], [r - 3, '#eef4f7']] as const) { k.g.fillStyle = c; k.g.beginPath(); k.g.arc(x, y, q, 0, 7); k.g.fill(); } k.e.fillStyle = '#fff'; k.e.beginPath(); k.e.arc(x, y, r - 2, 0, 7); k.e.fill(); } };
const grille = (k: Sheet, p: number[][], kind: 'hex' | 'bars' | 'plain' = 'hex', line?: [string, number]) => {
  k.fill(k.g, 'nose', p, black, line); if (kind === 'hex') k.mesh('nose', p, 0.075, 0.022, '#3d4347');
  if (kind === 'bars') { const g = k.g; g.save(); k.path(g, p.map(([z, y, c]) => [...k.at('nose', z, y), c ?? 0]), true); g.clip(); for (let y = 0.2; y < 1.1; y += 0.045) k.stroke('nose', [[-1, y], [1, y]], '#4a5156', 5); g.restore(); }
};
const plate = (k: Sheet, view: 'nose' | 'rear', y: number) => k.fill(k.g, view, [[-0.26, y + 0.11, 1], [0.26, y + 0.11, 1], [0.26, y, 1], [-0.26, y, 1]], '#0d0f11', ['#33383c', 2]);
const band = (k: Sheet, view: 'nose' | 'rear', y: number, clad = false) => { const p = [[-0.98, y, 1], [0, y + 0.012], [0.98, y, 1], [0.98, 0.1, 1], [-0.98, 0.1, 1]]; if (clad) k.matt(view, p); else k.fill(k.g, view, p, black); };
/** A line of light right across the nose. */
const frontBar = (k: Sheet, u: number, w = 7) => { const l = [[u, 0], [u, 1.2], [u + 0.06, 2.35]]; k.wrap(k.g, l, '', ['nose'], ['#eef4f7', w], true); k.wrap(k.e, l, '', ['nose'], ['#fff', w], true); };
/** A recessed tail lamp with its raised light line. Given on the surface, or as it is seen from behind and the side. */
const tail = (k: Sheet, o: number[][], led: number[][], colour = '#8e1119', from?: number) => {
  if (from) { o = k.seen(o, from); led = k.seen(led, from); } k.lamp(o); k.wrap(k.g, o, colour, RS, ['#1a0507', 3]); k.bar(led); k.wrap(k.g, led, '', RS, ['#e0222a', 9], true); k.wrap(k.e, led, '', RS, ['#fff', 9], true);
};
/** Boot or hatch seam and number plate, where each donor has them. */
const back = (k: Sheet, from: keyof typeof DONOR) => {
  const [a, b, c, y] = from === 'civic' ? [0.99, 0.86, 0.605, 0.69] : from === 'hrv' ? [1.2, 1.0, 0.655, 0.72] : [1.25, 1.0, 0.68, 0.75], w = from === 'civic' ? 0.6 : 0.625;
  k.stroke('rear', [[-w + 0.04, a], [-w, b], [-w + 0.03, c + 0.075], [-w + 0.13, c + 0.01], [0, c], [w - 0.13, c + 0.01], [w - 0.03, c + 0.075], [w, b], [w - 0.04, a]], seam, 3); plate(k, 'rear', y);
};
const both = (f: (s: number) => void) => { f(1); f(-1); };
const SLIM = [[3.1, 1.0, 1], [3.35, 1.7], [3.75, 2.25], [4.6, 2.5, 1], [3.8, 2.66], [3.1, 2.58, 1], [2.9, 2.05], [2.9, 1.3, 1]], SLIM_DRL = [[3.05, 1.2], [3.3, 1.75], [3.65, 2.2], [4.3, 2.46]];
/** Lamps across the back of an HR-V shaped body, running round onto the flank. half: the lamp stops short of the middle. */
const hatchLamp = (k: Sheet, top: number, low: number, colour: string, half = 0) => tail(k, [[half, top, 1], [0.6, top], [-1.8, top, 0, 1], [-1.66, top - 0.012, 1, 1], [-1.8, low, 0, 1], [0.6, low - 0.008], [half, low, 1]], [[half + 0.03, (top + low) / 2], [0.3, (top + low) / 2], [0.6, (top + low) / 2 - 0.003], [-1.8, (top + low) / 2, 0, 1], [-1.72, (top + low) / 2, 0, 1]], colour, 15);
/** The same for an X70 shaped body, whose corner is rounder. */
const suvLamp = (k: Sheet, top: number, low: number, colour: string, half = 0.36) => tail(k, [[half, low + 0.03, 1], [0.6, top - 0.02], [0.72, top], [-1.75, top, 0, 1], [-1.55, top - 0.05, 1, 1], [-1.8, low, 0, 1], [0.72, low], [0.6, low]], [[half + 0.06, low + 0.035], [0.6, (top + low) / 2], [0.72, (top + low) / 2 + 0.01], [-1.85, (top + low) / 2, 0, 1], [-1.65, (top + low) / 2 - 0.01, 0, 1]], colour, 15);
const glassRoof = (k: Sheet, x0: number, x1: number) => k.glass('top', [[x0, 0, 1], [x0 - 0.01, 0.42], [x0 - 0.05, 0.47, 1], [x1 + 0.05, 0.46, 1], [x1, 0, 1]], ['#08090a', 5]);
const std = (color: string, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const box = (w: number, h: number, d: number, m: THREE.Material, [x, y, z]: P3) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; return q; };

const LOOKS: Look[] = [
  { id: 'tesla-3', from: 'civic', rim: 'forge', handles: 0, face: (k) => { // smooth grille-less nose, slim lamps, glass roof, C-shaped tail lamps
    headlamp(k, [[2.95, 1.0, 1], [3.25, 1.7], [3.6, 2.3], [4.3, 2.62, 1], [3.55, 2.7], [2.9, 2.5, 1], [2.75, 1.9], [2.8, 1.2, 1]], [[2.9, 1.15], [3.1, 1.7], [3.4, 2.2], [3.85, 2.5]], 6);
    grille(k, sym([[0, 0.36], [0.5, 0.36, 1], [0.6, 0.31, 1], [0.5, 0.262, 1], [0, 0.262]]), 'plain'); plate(k, 'nose', 0.4); glassRoof(k, 0.16, -1.17);
    tail(k, [[17.6, 0.9, 1], [17.45, 1.6], [17.05, 2.1], [16.2, 2.36, 1], [17.0, 2.55], [17.9, 2.7, 1], [18.35, 2.3], [18.45, 1.6], [18.4, 1.0, 1]], [[18.22, 1.05], [18.25, 1.7], [17.9, 2.3], [17.3, 2.42], [17.25, 2.05], [17.62, 1.7], [17.75, 1.1]], '#5d0b11');
    back(k, 'civic'); band(k, 'rear', 0.3);
  } },
  { id: 'tesla-y', from: 'hrv', rim: 'star', handles: 0, face: (k) => { // light bar across a blank nose with the headlamps set low; one long lamp across the back
    frontBar(k, 3.32); headlamp(k, [[2.3, 1.5, 1], [2.35, 2.3], [2.6, 2.75, 1], [2.1, 2.72, 1], [1.95, 2.1], [2.0, 1.55, 1]], [[2.2, 1.7], [2.22, 2.4]], 5); eyes(k, [[2.18, 1.85], [2.2, 2.25]], 8);
    grille(k, sym([[0, 0.43], [0.55, 0.43, 1], [0.64, 0.34, 1], [0.5, 0.275, 1], [0, 0.275]]), 'plain'); plate(k, 'nose', 0.5); glassRoof(k, 0.2, -0.95);
    hatchLamp(k, 1.08, 1.0, '#3a0a0e'); back(k, 'hrv'); band(k, 'rear', 0.42); band(k, 'nose', 0.26);
  } },
  { id: 'ativa', from: 'x70', clad: true, rim: 'split', face: (k) => { // big six-sided grille, slim lamps, upright corner lights, black roof
    grille(k, sym([[0, 0.95], [0.5, 0.95, 1], [0.6, 0.84, 1], [0.46, 0.62, 1], [0, 0.6]]), 'hex', ['#1b1e21', 6]); headlamp(k, [[3.05, 1.24, 1], [3.2, 1.8], [3.4, 2.35], [3.8, 2.84, 1], [3.1, 2.86, 1], [2.9, 2.4], [2.85, 1.7], [2.9, 1.28, 1]], [[3.0, 1.34], [3.1, 1.9], [3.3, 2.5]], 6);
    band(k, 'nose', 0.56, true); plate(k, 'nose', 0.66); both((s) => { const q = [[0.72 * s, 0.68, 1], [0.79 * s, 0.68, 1], [0.79 * s, 0.5, 1], [0.72 * s, 0.5, 1]]; k.fill(k.g, 'nose', q, '#eef4f7', [black, 5]); k.fill(k.e, 'nose', q, '#bbb'); });
    k.fill(k.g, 'top', [[0.27, 0, 1], [0.27, 0.62, 1], [-1.78, 0.58, 1], [-1.78, 0, 1]], black); k.fill(k.g, 'rear', [[-0.4, 1.14, 1], [0.4, 1.14, 1], [0.4, 1.03, 1], [-0.4, 1.03, 1]], black);
    suvLamp(k, 1.15, 1.03, '#6d0d14'); back(k, 'x70'); band(k, 'rear', 0.56, true);
  } },
  { id: 'cx3', from: 'hrv', clad: true, rim: 'tenDark', face: (k) => mazdaFace(k, 0.87, 0.56, 0.5, () => { hatchLamp(k, 1.085, 0.99, '#6d0d14', 0.3); back(k, 'hrv'); band(k, 'rear', 0.58, true); }) },
  { id: 'cx5', from: 'x70', clad: true, rim: 'ten', pipes: 0.5, face: (k) => mazdaFace(k, 0.97, 0.63, 0.58, () => { suvLamp(k, 1.15, 1.04, '#6d0d14'); back(k, 'x70'); band(k, 'rear', 0.56, true); }) },
  { id: 'jetour-t1', from: 'x70', clad: true, box: 0.3, square: 0.5, rim: 'loop', face: (k) => { // a light bar over a wide barred grille, squared lamps
    grille(k, sym([[0, 0.94], [0.58, 0.94, 1], [0.58, 0.72, 1], [0, 0.72]]), 'bars', ['#1b1e21', 6]); frontBar(k, 3.5, 6); headlamp(k, [[3.2, 1.5, 1], [3.3, 2.2], [3.5, 2.8, 1], [2.7, 2.84, 1], [2.55, 2.2], [2.6, 1.5, 1]], [[2.7, 1.6], [2.72, 2.2], [2.9, 2.7]], 6); eyes(k, [[2.95, 1.9], [2.98, 2.35]], 9);
    band(k, 'nose', 0.6, true); plate(k, 'nose', 0.5); k.fill(k.g, 'nose', [[-0.5, 0.42, 1], [0.5, 0.42, 1], [0.44, 0.3, 1], [-0.44, 0.3, 1]], '#9aa0a4');
    suvLamp(k, 1.16, 1.05, '#4d090d', 0); back(k, 'x70'); band(k, 'rear', 0.58, true);
  } },
  ...['jetour-t2', 'jetour-t2-phev'].map((id): Look => ({ id, from: 'x70', clad: true, box: 0.42, square: 1, nose: 0.5, rim: 'star', parts: spareWheel, face: (k) => { // upright and square: a black slot of a grille, lamps with ring lights, tall tail lamps and the spare on the back door
    grille(k, sym([[0, 0.96], [0.6, 0.96, 1], [0.6, 0.8, 1], [0, 0.8]]), 'plain', ['#1b1e21', 6]); for (let i = -2; i <= 2; i++) k.fill(k.g, 'nose', [[i * 0.17 - 0.06, 0.92, 1], [i * 0.17 + 0.06, 0.92, 1], [i * 0.17 + 0.06, 0.84, 1], [i * 0.17 - 0.06, 0.84, 1]], '#3a4045');
    headlamp(k, [[3.25, 1.7, 1], [3.3, 2.3], [3.45, 2.8, 1], [2.75, 2.84, 1], [2.6, 2.3], [2.62, 1.7, 1]], [[3.15, 1.8], [3.2, 2.3], [3.3, 2.7]], 5); eyes(k, [[2.92, 2.2]], 15);
    band(k, 'nose', 0.66, true); plate(k, 'nose', 0.52); k.fill(k.g, 'nose', [[-0.55, 0.4, 1], [0.55, 0.4, 1], [0.48, 0.27, 1], [-0.48, 0.27, 1]], '#9aa0a4'); k.fill(k.g, 'top', [[0.27, 0, 1], [0.27, 0.62, 1], [-1.78, 0.58, 1], [-1.78, 0, 1]], black);
    tail(k, [[0.66, 1.2, 1], [0.78, 1.2, 1], [0.78, 0.88, 1], [0.66, 0.88, 1]], [[0.72, 1.17], [0.72, 1.03], [0.72, 0.91]], '#5d0b11', 15); back(k, 'x70'); band(k, 'rear', 0.6, true);
  } })),
  { id: 'x50', from: 'hrv', clad: true, rim: 'forge', pipes: 0.5, face: (k) => { // a broad grille, slim lamps and one light bar across the back
    grille(k, sym([[0, 0.89], [0.56, 0.885, 1], [0.66, 0.78, 1], [0.5, 0.56, 1], [0, 0.55]]), 'hex', ['#1b1e21', 6]); headlamp(k, SLIM, SLIM_DRL, 7); band(k, 'nose', 0.5, true); plate(k, 'nose', 0.6); both((s) => k.fill(k.g, 'nose', [[0.68 * s, 0.6, 1], [0.84 * s, 0.6, 1], [0.86 * s, 0.44, 1], [0.72 * s, 0.44, 1]], black));
    hatchLamp(k, 1.085, 1.0, '#5d0b11'); back(k, 'hrv'); band(k, 'rear', 0.6, true);
  } },
  { id: 'mx5', from: 'civic', rim: 'tenDark', pipes: 0.45, handles: 1, face: (k) => { // small oval mouth, small lamps, round tail lamps
    headlamp(k, [[2.9, 1.3, 1], [3.15, 1.8], [3.45, 2.3], [3.9, 2.55, 1], [3.3, 2.6], [2.8, 2.35, 1], [2.7, 1.8]], [[2.85, 1.5], [3.05, 1.95], [3.4, 2.38]], 5); eyes(k, [[3.02, 1.75]], 9);
    grille(k, sym([[0, 0.56], [0.34, 0.55], [0.46, 0.44], [0.34, 0.33], [0, 0.31]]), 'hex'); plate(k, 'nose', 0.39); both((s) => k.fill(k.g, 'nose', [[0.66 * s, 0.5, 1], [0.72 * s, 0.5, 1], [0.76 * s, 0.3, 1], [0.68 * s, 0.3, 1]], black));
    tail(k, [[17.5, 1.3], [17.35, 1.8], [17.6, 2.3], [18.1, 2.4], [18.4, 1.9], [18.2, 1.35]], [[17.6, 1.5], [17.55, 1.9], [17.8, 2.2]], '#5d0b11'); k.ring(18.0, 1.85, 0.036); back(k, 'civic'); band(k, 'rear', 0.3);
  } },
  { id: 'civic-type-r', from: 'civic', full: true, rim: 'tenDark', trim: 'black', pipes: 0.11, parts: wing, face: (k) => { // the Civic's own face with a deeper intake, a bonnet vent, wider sills and a diffuser
    grille(k, sym([[0, 0.52], [0.56, 0.52, 1], [0.68, 0.45, 1], [0.62, 0.262, 1], [0, 0.25]]), 'hex', [black, 7]); plate(k, 'nose', 0.4); k.fill(k.g, 'top', [[1.62, 0, 1], [1.62, 0.2, 1], [1.5, 0.18, 1], [1.5, 0, 1]], '#101214');
    k.fill(k.g, 'side', [[1.05, 0.27, 1], [-1.05, 0.27, 1], [-1.05, 0.1, 1], [1.05, 0.1, 1]], black); band(k, 'rear', 0.36); k.stroke('nose', [[-0.6, 0.24], [0.6, 0.24]], '#b5121b', 4); k.stroke('rear', [[-0.7, 0.36], [0.7, 0.36]], '#b5121b', 3);
  } },
  { id: 'gr-yaris', from: 'hrv', rim: 'tenDark', pipes: 0.5, handles: 1, face: (k) => { // a huge black lower grille, brake ducts either side, lamps joined across the back
    grille(k, sym([[0, 0.76], [0.4, 0.76, 1], [0.62, 0.3, 1], [0, 0.27]]), 'hex', ['#1b1e21', 7]); headlamp(k, SLIM, SLIM_DRL, 6); eyes(k, [[3.25, 1.6], [3.4, 2.0]], 8); plate(k, 'nose', 0.42);
    both((s) => k.fill(k.g, 'nose', [[0.68 * s, 0.64, 1], [0.86 * s, 0.62, 1], [0.87 * s, 0.36, 1], [0.72 * s, 0.34, 1]], black)); k.fill(k.g, 'top', [[0.2, 0, 1], [0.19, 0.42, 1], [-1.0, 0.4, 1], [-1.0, 0, 1]], '#0d1013');
    k.fill(k.g, 'rear', [[-0.5, 1.085, 1], [0.5, 1.085, 1], [0.5, 0.99, 1], [-0.5, 0.99, 1]], black); hatchLamp(k, 1.09, 0.985, '#5d0b11', 0.34); back(k, 'hrv'); band(k, 'rear', 0.5);
  } },
  { id: 'supra', from: 'civic', rim: 'forge', pipes: 0.42, handles: 1, spoiler: true, face: (k) => { // long nose with three intakes, six-lens lamps, slim tail lamps over a diffuser
    headlamp(k, [[2.85, 1.0, 1], [3.2, 1.6], [3.7, 2.2], [4.6, 2.6, 1], [3.8, 2.75], [2.9, 2.6, 1], [2.6, 2.0], [2.6, 1.3, 1]], [[2.72, 1.3], [2.75, 2.0], [3.0, 2.55], [3.7, 2.68]], 5); eyes(k, [[3.0, 1.45], [3.2, 1.85], [3.45, 2.2]], 9);
    grille(k, sym([[0, 0.5], [0.28, 0.5, 1], [0.34, 0.3, 1], [0, 0.275]]), 'hex'); both((s) => grille(k, [[0.42 * s, 0.5, 1], [0.78 * s, 0.47, 1], [0.82 * s, 0.3, 1], [0.46 * s, 0.28, 1]], 'hex')); plate(k, 'nose', 0.2);
    tail(k, [[17.55, 0.8, 1], [17.4, 1.6], [17.0, 2.15], [16.1, 2.4, 1], [17.0, 2.6], [17.9, 2.6, 1], [18.2, 2.0], [18.15, 0.9, 1]], [[17.85, 0.95], [17.8, 1.7], [17.5, 2.25], [16.9, 2.45]], '#5d0b11'); back(k, 'civic'); band(k, 'rear', 0.36);
  } },
];
/** Mazda's shield grille over a bright wing that runs out under slim lamps. */
function mazdaFace(k: Sheet, top: number, low: number, chin: number, rear: () => void) {
  const h = top - low; grille(k, sym([[0, top], [0.42, top, 1], [0.54, top - h * 0.25], [0.44, low + h * 0.25], [0.2, low + 0.02], [0, low]]), 'hex');
  k.stroke('nose', [[-0.66, top - 0.04], [-0.5, low + h * 0.42], [-0.22, low + 0.02], [0, low - 0.012], [0.22, low + 0.02], [0.5, low + h * 0.42], [0.66, top - 0.04]], chrome, 7);
  headlamp(k, SLIM.map(([u, v, c]) => [u, v + 0.25, c ?? 0]), SLIM_DRL.map(([u, v]) => [u, v + 0.25]), 6); eyes(k, [[3.25, 1.85]], 9); band(k, 'nose', chin, true); plate(k, 'nose', chin - 0.13); rear();
}
/** The full-size spare carried on the back door. */
function spareWheel(M: (p: P3) => P3, s: CarSpec) {
  const [x, y] = M([-2.27, 0.98, 0]), R = tyreRadius(s.tyre) - 0.02, tyre = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.24, 40).rotateZ(Math.PI / 2), std('#141517', 0.86)), cover = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.07, R - 0.07, 0.25, 40).rotateZ(Math.PI / 2), std(s.paint.hex, 0.35, 0.3));
  tyre.position.set(x - 0.1, y, 0); cover.position.set(x - 0.105, y, 0); tyre.castShadow = true; return [tyre, cover];
}
/** A tall wing on two stands. */
function wing(M: (p: P3) => P3, s: CarSpec) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#0b0c0d', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }), [x, y] = M([-2.1, 1.02, 0]), w = s.w - 0.12;
  const blade = box(0.24, 0.022, w, m, [x - 0.02, y + 0.2, 0]); blade.rotation.z = -0.1; return [blade, ...[1, -1].map((q) => box(0.2, 0.2, 0.02, m, [x + 0.02, y + 0.1, q * w * 0.36])), ...[1, -1].map((q) => box(0.26, 0.07, 0.016, m, [x - 0.02, y + 0.2, q * w * 0.5]))];
}
export const MORE: Record<string, Design> = Object.fromEntries(LOOKS.map((o) => [o.id, derive(o)]));
