import * as THREE from 'three';
import { Design, P3, Row, Sheet, surface } from './body';
import { CARS, CarSpec, tyreRadius } from './cars';
import { CIVIC } from './civic';
import { HRV } from './hrv';
import { X70 } from './x70';

/**
 * Bodies shaped from one of three hand-built ones: the Civic for low cars, the HR-V for coupe-roofed crossovers and the X70 for
 * upright ones. The donor is stretched to the new car's published length, width, height and wheelbase, its cabin can be slid back
 * behind a longer bonnet and its tail stood upright, and it keeps the donor's windows, seams and sills. Each car then paints its own
 * face and tail, written in the donor's coordinates. The proportions are right; the fine surfacing is the donor's. No maker badges.
 * The MX-5, GR Supra, GR Yaris and Jetour T2 go further: their silhouettes are drawn by hand from side-on photographs (see cuts), with two-door sides.
 */
const DONOR = { civic: [CIVIC, 'civic-rs'], hrv: [HRV, 'hrv'], x70: [X70, 'x70'] } as const;
const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export interface Look {
  id: string; from: keyof typeof DONOR; /** Black sills and wheel surrounds. */ clad?: boolean; /** Keep the donor's own face and tail. */ full?: boolean;
  /** Metres the top of the tail is pushed out to stand it upright, and the front overhang's share of both overhangs. The cabin slides back by the spec's cab. */
  box?: number; nose?: number; /** 0 to 1: how far the nose is raised and the windscreen stood up, for a square-cut body. */ square?: number;
  face: (k: Sheet) => void; rim: Design['rim']; trim?: Design['trim']; pipes?: number; onePipe?: boolean; handles?: number; spoiler?: boolean;
  /** at: a point on a hand-drawn body's surface. */ parts?: (M: (p: P3) => P3, s: CarSpec, at?: (u: number, v: number) => P3) => THREE.Object3D[];
  /**
   * A silhouette drawn by hand from side-on photographs instead of stretched: for every row of the donor, where the centre line
   * runs [x, height], how high the belt line is there, and optionally the width (1 = the car's full width). The donor then only
   * lends each row its cross-section. sill is the height of the body's lower edge, roof how far the cabin narrows towards the top,
   * and side paints the windows and seams, on the surface.
   */
  cuts?: number[][]; sill?: number; roof?: number; side?: (k: Sheet) => void; /** Door handles, [u, v] each. */ handle?: number[][]; /** Below 1, the nose and tail are squarer seen from above. */ flat?: number;
}
/** Points on the surface, [u, v], as the side view and the top view take them. */
export const sp = (k: Sheet, uv: number[][]) => uv.map(([u, v, c]) => { const q = surface(k.rows, u, v); return [q[0], q[1], c ?? 0]; }), tp = (k: Sheet, uv: number[][]) => uv.map(([u, v, c]) => { const q = surface(k.rows, u, v); return [q[0], v ? q[2] : 0, c ?? 0]; });
function drawn(o: Look, d: Design, from: CarSpec, s: CarSpec): Design {
  const cuts = o.cuts!, sill = o.sill ?? 0.2, rows: Row[] = d.rows.map((r, i) => {
    const [x, top, belt, wide = 1] = cuts[i], t0 = r[0][1], b0 = r[2][1], s0 = r[5][1], w0 = Math.max(...r.map((q) => q[2])), cabin = t0 - b0 > 0.15;
    return r.map(([px, py, pz], j): P3 => [x + (px - r[0][0]) * (i < 5 || i > d.tail + 1 ? o.flat ?? 1 : 1), py >= b0 ? belt + ((py - b0) * (top - belt)) / Math.max(t0 - b0, 0.01) : sill + ((py - s0) * (belt - sill)) / Math.max(b0 - s0, 0.01), ((pz * wide * s.w) / 2 / 0.899) * (w0 > 0.88 ? 0.899 / w0 : 1) * (cabin && j < 2 ? o.roof ?? 1 : 1)]);
  });
  const xs = rows.map((r) => r[0][0]), noseX = Math.max(...xs), tailX = Math.min(...xs), R = tyreRadius(s.tyre), at = (u: number, v: number) => surface(rows, u, v), W = ([x, y, z]: P3): P3 => [(x * (x > 0 ? noseX / d.noseX : tailX / d.tailX)), (y * s.h) / from.h, (z * s.w) / from.w];
  const [mx, my, mz] = at(7.75, 2), fin = at(12.6, 0);
  return {
    key: o.id, rows, tail: d.tail, tailX, noseX, arch: R + 0.048, rim: o.rim, trim: o.trim ?? 'paint', pipes: o.pipes ?? 0, onePipe: o.onePipe, handles: o.handle!.map(([u, v]) => { const [x, y, z] = at(u, v); return { x, y, z }; }), mirror: [mx, my + 0.05, mz + 0.06], fin,
    parts: o.parts && (() => ({ parts: o.parts!(W, s, at), glow: [] })), paint: (k) => { o.side!(k); k.warp = W; if (o.full) { k.faceOnly = true; d.paint(k, rows); k.faceOnly = false; } o.face(k); k.warp = undefined; },
  };
}
export function derive(o: Look): Design {
  const [d, donor] = DONOR[o.from], from = CARS.find((c) => c.id === donor)!, s = CARS.find((c) => c.id === o.id)!, xa = from.wb / 2, fo0 = d.noseX - xa, ro0 = -d.tailX - xa, over = s.l - s.wb, fo = over * (o.nose ?? fo0 / (fo0 + ro0)), ro = over - fo;
  if (o.cuts) return drawn(o, d, from, s);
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
export const black = '#0b0c0d', chrome = '#d3d7da', seam = 'rgba(40,44,48,.75)', NS: ('nose' | 'side')[] = ['nose', 'side'], RS: ('rear' | 'side')[] = ['rear', 'side'];
/** Both halves of a shape given from the centre line out and back to it. */
export const sym = (h: number[][]) => [...h, ...h.slice(1, -1).reverse().map(([z, y, c]) => [-z, y, c ?? 0])];
export const headlamp = (k: Sheet, o: number[][], drl: number[][], w = 8) => { k.wrap(k.g, o, '#0c0e10', NS, ['#050606', 3]); k.wrap(k.g, drl, '', NS, ['#eef4f7', w], true); k.wrap(k.e, drl, '', NS, ['#fff', w], true); };
export const eyes = (k: Sheet, at: number[][], r = 10) => { for (const [u, v] of at) for (const [x, y] of k.dots('nose', u, v)) { for (const [q, c] of [[r + 3, '#262d33'], [r, '#97a2a9'], [r - 3, '#eef4f7']] as const) { k.g.fillStyle = c; k.g.beginPath(); k.g.arc(x, y, q, 0, 7); k.g.fill(); } k.e.fillStyle = '#fff'; k.e.beginPath(); k.e.arc(x, y, r - 2, 0, 7); k.e.fill(); } };
export const grille = (k: Sheet, p: number[][], kind: 'hex' | 'bars' | 'plain' = 'hex', line?: [string, number]) => {
  k.fill(k.g, 'nose', p, black, line); if (kind === 'hex') k.mesh('nose', p, 0.075, 0.022, '#3d4347');
  if (kind === 'bars') { const g = k.g; g.save(); k.path(g, p.map(([z, y, c]) => [...k.at('nose', z, y), c ?? 0]), true); g.clip(); for (let y = 0.2; y < 1.1; y += 0.045) k.stroke('nose', [[-1, y], [1, y]], '#4a5156', 5); g.restore(); }
};
export const plate = (k: Sheet, view: 'nose' | 'rear', y: number) => k.fill(k.g, view, [[-0.26, y + 0.11, 1], [0.26, y + 0.11, 1], [0.26, y, 1], [-0.26, y, 1]], '#0d0f11', ['#33383c', 2]);
export const band = (k: Sheet, view: 'nose' | 'rear', y: number, clad = false) => { const p = [[-0.98, y, 1], [0, y + 0.012], [0.98, y, 1], [0.98, 0.1, 1], [-0.98, 0.1, 1]]; if (clad) k.matt(view, p); else k.fill(k.g, view, p, black); };
/** A line of light right across the nose. */
export const frontBar = (k: Sheet, u: number, w = 7) => { const l = [[u, 0], [u, 1.2], [u + 0.06, 2.35]]; k.wrap(k.g, l, '', ['nose'], ['#eef4f7', w], true); k.wrap(k.e, l, '', ['nose'], ['#fff', w], true); };
/** A recessed tail lamp with its raised light line. Given on the surface, or as it is seen from behind and the side. */
export const tail = (k: Sheet, o: number[][], led: number[][], colour = '#8e1119', from?: number) => {
  if (from) { o = k.seen(o, from); led = k.seen(led, from); } k.lamp(o); k.wrap(k.g, o, colour, RS, ['#1a0507', 3]); k.bar(led); k.wrap(k.g, led, '', RS, ['#e0222a', 9], true); k.wrap(k.e, led, '', RS, ['#fff', 9], true);
};
/** Boot or hatch seam and number plate, where each donor has them. */
export const back = (k: Sheet, from: keyof typeof DONOR) => {
  const [a, b, c, y] = from === 'civic' ? [0.99, 0.86, 0.605, 0.69] : from === 'hrv' ? [1.2, 1.0, 0.655, 0.72] : [1.25, 1.0, 0.68, 0.75], w = from === 'civic' ? 0.6 : 0.625;
  k.stroke('rear', [[-w + 0.04, a], [-w, b], [-w + 0.03, c + 0.075], [-w + 0.13, c + 0.01], [0, c], [w - 0.13, c + 0.01], [w - 0.03, c + 0.075], [w, b], [w - 0.04, a]], seam, 3); plate(k, 'rear', y);
};
export const both = (f: (s: number) => void) => { f(1); f(-1); };
/**
 * The sides of a two-door car, on the surface: one long side window split by a pillar, a single door, the bonnet's edge and a
 * windscreen. a to b is the window along the belt, c where it ends in a point, p the pillar, d0 and d1 the door's edges.
 */
export const coupe = (k: Sheet, a: number, b: number, c: number, p: number, d0: number, d1: number, lean = 0) => {
  const day = [[a, 1.93, 1], [(a + b) / 2, 1.94], [b, 1.93], [c, 1.7, 1], [b - 0.15, 1.24], [(a + b) / 2 + 0.5, 1.16], [9, 1.17], [8.5, 1.42]]; k.fill(k.g, 'side', sp(k, day), black, [black, 9]); k.glass('side', sp(k, day));
  k.stroke('side', sp(k, [[p, 1.17], [p + 0.03, 1.93]]), '#0a0b0c', 13); k.stroke('side', sp(k, [[7.9, 1.9], [8.25, 1.55]]), '#15181a', 7);
  k.stroke('side', sp(k, [[d0 + 0.25, 1.98], [d0, 2.5], [d0 + 0.02, 3.6], [d0 + 0.1, 4.7], [(d0 + d1) / 2, 4.78], [d1 - lean, 4.7], [d1 - lean * 0.4, 3.6], [d1, 2.5], [d1, 1.98]]), seam, 2.5);
  k.stroke('side', sp(k, [[7.05, 2.03], [5.6, 2.08], [4.4, 2.05]]), seam, 2.5); k.stroke('side', sp(k, [[5, 2.75], [8, 2.7], [12, 2.7], [16, 2.75]]), 'rgba(30,40,50,.12)', 5);
  k.glass('top', tp(k, [[7.12, 0, 1], [7.16, 0.6], [7.4, 0.98, 1], [8.2, 0.99], [8.86, 0.97, 1], [8.92, 0.5], [8.94, 0, 1]])); k.fill(k.g, 'top', tp(k, [[7.0, 0, 1], [7.04, 0.6], [7.3, 1.02, 1], [7.4, 0.98, 1], [7.16, 0.6], [7.12, 0, 1]]), '#08090a');
};
/**
 * The sides of a four-door: one side window from a to e along the belt, ending in a point at c, with the middle pillar at b; doors
 * from d0 to d1, the second ending over the rear wheel. clad adds black sills and wheel surrounds: [half wheelbase, hub height, arch].
 */
export const saloon = (k: Sheet, a: number, b: number, e: number, c: number, d0: number, d1: number, clad?: number[]) => {
  const day = [[a, 1.93, 1], [(a + e) / 2, 1.94], [e, 1.93], [c, 1.62, 1], [e - 0.25, 1.22], [(a + e) / 2 + 0.3, 1.15], [9, 1.16], [8.5, 1.42]]; k.fill(k.g, 'side', sp(k, day), black, [black, 9]); k.glass('side', sp(k, day));
  k.stroke('side', sp(k, [[b, 1.15], [b + 0.03, 1.93]]), '#0a0b0c', 13); k.stroke('side', sp(k, [[7.9, 1.9], [8.25, 1.55]]), '#15181a', 7);
  for (const u of [d0, b, d1]) k.stroke('side', sp(k, [[u + (u === d0 ? 0.25 : 0), 1.98], [u, 2.6], [u, u === d1 ? 3.7 : 4.65]]), seam, 2.5); k.stroke('side', sp(k, [[d0, 4.65], [d1 - 1.1, 4.68]]), seam, 2.5);
  k.stroke('side', sp(k, [[7.05, 2.03], [5.6, 2.08], [4.4, 2.05]]), seam, 2.5); k.stroke('side', sp(k, [[5, 2.75], [8, 2.7], [12, 2.7], [16, 2.75]]), 'rgba(30,40,50,.12)', 5);
  if (clad) { const [ax, hub, arch] = clad; k.matt('side', [[ax, hub + 0.07, 1], [-ax, hub + 0.07, 1], [-ax, 0.1, 1], [ax, 0.1, 1]]); k.surround(ax, hub, arch + 0.075); k.matt('side', [[ax, hub + 0.02, 1], [3, hub + 0.06, 1], [3, 0.1, 1], [ax, 0.1, 1]]); k.matt('side', [[-ax, hub + 0.04, 1], [-3, hub + 0.2, 1], [-3, 0.1, 1], [-ax, 0.1, 1]]); }
  k.glass('top', tp(k, [[7.12, 0, 1], [7.16, 0.6], [7.4, 0.98, 1], [8.2, 0.99], [8.86, 0.97, 1], [8.92, 0.5], [8.94, 0, 1]])); k.fill(k.g, 'top', tp(k, [[7.0, 0, 1], [7.04, 0.6], [7.3, 1.02, 1], [7.4, 0.98, 1], [7.16, 0.6], [7.12, 0, 1]]), '#08090a');
};
export const HATCH = [[16.15, 0], [16.2, 0.8], [16.5, 1.25], [17.45, 1.3], [17.6, 0.7], [17.62, 0]];
/** The screen in a tailgate, given as its right half on the surface. */
export const rearGlass = (k: Sheet, uv: number[][]) => { const half = uv.map(([u, v, c]) => { const q = surface(k.rows, u, v); return [q[2], q[1], c ?? 0]; }); k.glass('rear', [...half, ...half.slice(1, -1).reverse().map(([z, y, c]) => [-z, y, c])]); };
/**
 * The sides of a square four-door: upright windows in one black band with pillars at b and c, two doors from d0 to d1 with the
 * second ending over the rear wheel, black sills, bumpers and wheel surrounds. ax, hub and arch place the wheels.
 */
export const wagon = (k: Sheet, b: number, c: number, d0: number, d1: number, ax: number, hub: number, arch: number) => {
  const day = [[7.75, 1.94, 1], [14.75, 1.94, 1], [14.8, 1.17, 1], [9.0, 1.15, 1], [8.45, 1.45]]; k.fill(k.g, 'side', sp(k, day), black, [black, 14]); k.glass('side', sp(k, [[7.75, 1.94, 1], [b - 0.07, 1.94, 1], [b - 0.07, 1.16, 1], [9.0, 1.15, 1], [8.45, 1.45]])); for (const [u0, u1] of [[b + 0.07, c], [c + 0.75, 14.75]]) k.glass('side', sp(k, [[u0, 1.94, 1], [u1, 1.94, 1], [u1, 1.17, 1], [u0, 1.17, 1]]));
  for (let i = 0; i < 6; i++) k.stroke('side', sp(k, [[c + 0.12, 1.3 + i * 0.1], [c + 0.62, 1.3 + i * 0.1]]), '#23272b', 3);
  for (const u of [d0, b, d1]) k.stroke('side', sp(k, [[u, 1.98], [u, 3], [u, u === d1 ? 3.7 : 4.6]]), seam, 3); k.stroke('side', sp(k, [[d0, 4.6], [d1 - 1.2, 4.6]]), seam, 3); k.stroke('side', sp(k, [[7.0, 2.03], [5.5, 2.06], [3.4, 2.04]]), seam, 3);
  k.matt('side', [[ax, 0.46, 1], [-ax, 0.46, 1], [-ax, 0.1, 1], [ax, 0.1, 1]]); k.matt('side', [[ax, 0.72, 1], [3, 0.72, 1], [3, 0.1, 1], [ax, 0.1, 1]]); k.matt('side', [[-ax, 0.72, 1], [-3, 0.72, 1], [-3, 0.1, 1], [-ax, 0.1, 1]]);
  for (const q of [ax, -ax]) { const r = arch, o = r + 0.13; k.matt('side', [[q - o - 0.03, 0.1, 1], [q - o, hub + r * 0.5, 1], [q - r * 0.62, hub + o, 1], [q + r * 0.62, hub + o, 1], [q + o, hub + r * 0.5, 1], [q + o + 0.03, 0.1, 1]]); } // squared-off surrounds
  k.glass('top', tp(k, [[7.12, 0, 1], [7.14, 0.6], [7.2, 1.0, 1], [8.86, 1.0, 1], [8.92, 0.5], [8.94, 0, 1]])); k.fill(k.g, 'top', tp(k, [[6.95, 0, 1], [6.97, 0.6], [7.05, 1.05, 1], [7.2, 1.0, 1], [7.14, 0.6], [7.12, 0, 1]]), '#08090a');
};
/** A panel or pane on the roof, in the top view: from row a to row b, out to v. */
export const lid = (k: Sheet, a: number, b: number, v: number) => tp(k, [[a, 0, 1], [a + 0.03, v * 0.6], [a + 0.12, v, 1], [b - 0.12, v, 1], [b - 0.03, v * 0.6], [b, 0, 1]]);
export const SLIM = [[3.1, 1.0, 1], [3.35, 1.7], [3.75, 2.25], [4.6, 2.5, 1], [3.8, 2.66], [3.1, 2.58, 1], [2.9, 2.05], [2.9, 1.3, 1]], SLIM_DRL = [[3.05, 1.2], [3.3, 1.75], [3.65, 2.2], [4.3, 2.46]];
/** Lamps across the back of an HR-V shaped body, running round onto the flank. half: the lamp stops short of the middle. */
export const hatchLamp = (k: Sheet, top: number, low: number, colour: string, half = 0) => tail(k, [[half, top, 1], [0.6, top], [-1.8, top, 0, 1], [-1.66, top - 0.012, 1, 1], [-1.8, low, 0, 1], [0.6, low - 0.008], [half, low, 1]], [[half + 0.03, (top + low) / 2], [0.3, (top + low) / 2], [0.6, (top + low) / 2 - 0.003], [-1.8, (top + low) / 2, 0, 1], [-1.72, (top + low) / 2, 0, 1]], colour, 15);
/** The same for an X70 shaped body, whose corner is rounder. */
export const suvLamp = (k: Sheet, top: number, low: number, colour: string, half = 0.36) => tail(k, [[half, low + 0.03, 1], [0.6, top - 0.02], [0.72, top], [-1.75, top, 0, 1], [-1.55, top - 0.05, 1, 1], [-1.8, low, 0, 1], [0.72, low], [0.6, low]], [[half + 0.06, low + 0.035], [0.6, (top + low) / 2], [0.72, (top + low) / 2 + 0.01], [-1.85, (top + low) / 2, 0, 1], [-1.65, (top + low) / 2 - 0.01, 0, 1]], colour, 15);
export const std = (color: string, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
export const box = (w: number, h: number, d: number, m: THREE.Material, [x, y, z]: P3) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; return q; };

const LOOKS: Look[] = [
  { id: 'saga', from: 'civic', rim: 'split', trim: 'black', sill: 0.2, flat: 0.8, handle: [[10.05, 2.55], [12.75, 2.55]], parts: bright,
    // Proton Saga MC3, from side-on and three-quarter photographs (carbase.my, paultan.org): short and tall, three boxes. A stubby bonnet, an upright cabin under a nearly level roof, a waist that climbs to a high short boot with a small lip.
    cuts: [[2.0, 0.2, 0.2], [2.06, 0.38, 0.38], [2.0725, 0.58, 0.59], [2.05, 0.78, 0.79], [1.95, 0.865, 0.865], [1.66, 0.925, 0.9], [1.36, 0.96, 0.92], [1.0, 0.995, 0.93], [0.56, 1.26, 0.93], [0.1, 1.475, 0.935], [-0.15, 1.515, 0.94], [-0.4, 1.525, 0.955],
      [-0.78, 1.51, 0.975], [-1.1, 1.455, 1.0], [-1.36, 1.32, 1.035], [-1.58, 1.195, 1.07, 1.01], [-1.85, 1.165, 1.1, 1.03], [-2.25, 1.155, 1.1, 1.05], [-2.29, 1.0, 0.97, 1.05], [-2.305, 0.8, 0.78, 1.05], [-2.315, 0.62, 0.6, 1.05], [-2.3175, 0.43, 0.42, 1.05], [-2.25, 0.24, 0.24, 1.03]],
    side: (k) => { saloon(k, 7.75, 10.6, 13.85, 13.95, 7.3, 13.3); k.stroke('side', sp(k, [[12.75, 1.2], [12.78, 1.93]]), '#0a0b0c', 11); // the fixed pane in the rear door
      k.stroke('side', sp(k, [[4.6, 2.5], [8, 2.42], [11, 2.38], [14, 2.36], [17.3, 2.4]]), 'rgba(30,0,4,.3)', 6); k.stroke('side', sp(k, [[4.6, 2.45], [8, 2.37], [11, 2.33], [14, 2.31], [17.3, 2.35]]), 'rgba(255,200,200,.16)', 4); // the crease from lamp to lamp
      k.stroke('side', [[0.82, 0.3], [-0.82, 0.3]], 'rgba(30,0,4,.4)', 4); // the top of the side skirt
      k.glass('top', lid(k, 13.25, 15.2, 0.8)); k.stroke('top', lid(k, 15.55, 16.95, 0.93), seam, 3); }, face: (k) => {
    // one black grille right across, running out under slim lamps, studded with upright pins; a bright bow strip dipping under a plain ring; the plate on the bumper and a black intake below
    grille(k, sym([[0, 0.715], [0.47, 0.708, 1], [0.5, 0.628, 1], [0.84, 0.61, 1], [0.76, 0.545, 1], [0.5, 0.5, 1], [0, 0.495]]), 'plain', [black, 4]);
    for (let z = -0.72; z < 0.73; z += 0.045) { if (Math.abs(z) < 0.43) k.stroke('nose', [[z, 0.692], [z, 0.652]], '#444b50', 4); if (Math.abs(z) > 0.12) k.stroke('nose', [[z + 0.022, 0.595], [z + 0.022, Math.abs(z) > 0.5 ? 0.565 : 0.535]], '#444b50', 4); }
    k.stroke('nose', [[-0.8, 0.624], [-0.3, 0.618], [-0.15, 0.585], [0, 0.562], [0.15, 0.585], [0.3, 0.618], [0.8, 0.624]], chrome, 5);
    { const [x, y] = k.at('nose', 0, 0.647); for (const [r, c] of [[17, chrome], [12, black]] as const) { k.g.fillStyle = c; k.g.beginPath(); k.g.arc(x, y, r, 0, 7); k.g.fill(); } } // a plain bright ring where the maker's badge sits: no logo is drawn
    headlamp(k, [[3.0, 1.02, 1], [3.05, 1.7], [3.22, 2.25], [3.95, 2.55, 1], [3.28, 2.68], [2.5, 2.56, 1], [2.38, 1.9], [2.52, 1.04, 1]], [[2.58, 1.15], [2.46, 1.9], [2.58, 2.4], [3.15, 2.57]], 5); eyes(k, [[2.76, 1.6]], 9);
    plate(k, 'nose', 0.37); grille(k, sym([[0, 0.33], [0.5, 0.33, 1], [0.56, 0.27, 1], [0.5, 0.215, 1], [0, 0.215]]), 'bars');
    both((s) => { k.fill(k.g, 'nose', [[0.62 * s, 0.39, 1], [0.86 * s, 0.4, 1], [0.87 * s, 0.26, 1], [0.66 * s, 0.245, 1]], black); for (const y of [0.35, 0.305]) k.stroke('nose', [[0.67 * s, y], [0.84 * s, y + 0.005]], '#4a5156', 4); }); band(k, 'nose', 0.2); k.fill(k.g, 'side', [[1.65, 0.2, 1], [2.2, 0.2, 1], [2.2, 0.1, 1], [1.65, 0.1, 1]], black);
    // a slim black bar across the boot lid with a line of light in it, small smoked lamps at its ends, the plate under it, and a black lower bumper with a reflector at each corner
    k.wrap(k.g, [[17.5, 0, 1], [17.5, 1.0, 1], [18.1, 1.0, 1], [18.1, 0, 1]], black, ['rear']);
    tail(k, [[17.52, 0.92, 1], [17.5, 1.6], [17.42, 2.15], [17.1, 2.42, 1], [17.55, 2.56], [18.12, 2.6, 1], [18.2, 2.0], [18.14, 0.94, 1]], [[17.82, 1.05], [17.8, 1.7], [17.72, 2.25], [17.45, 2.44]], '#7a0e15');
    for (const g of [k.g, k.e]) k.wrap(g, [[17.8, 0], [17.8, 1.05]], '', ['rear'], [g === k.g ? '#e0222a' : '#fff', 3], true);
    back(k, 'civic'); band(k, 'rear', 0.4); k.fill(k.g, 'side', [[-2.1, 0.4, 1], [-2.45, 0.4, 1], [-2.45, 0.1, 1], [-2.16, 0.1, 1]], black);
    both((s) => k.fill(k.g, 'rear', [[0.6 * s, 0.445, 1], [0.84 * s, 0.445, 1], [0.84 * s, 0.42, 1], [0.6 * s, 0.42, 1]], '#c2161c'));
  } },
  { id: 'arteon', from: 'civic', rim: 'star', sill: 0.19, roof: 0.9, handle: [[9.95, 2.5], [12.1, 2.5]],
    // Volkswagen Arteon R-Line: a long bonnet standing high at the nose, the roof peaking over the front seats and falling in one long arc down a liftback to a short lip, over wide rear shoulders.
    cuts: [[2.28, 0.19, 0.19, 0.98], [2.345, 0.34, 0.34, 0.98], [2.36, 0.52, 0.53, 0.98], [2.335, 0.705, 0.715, 0.98], [2.19, 0.795, 0.795, 0.98], [1.86, 0.865, 0.855, 0.98], [1.44, 0.915, 0.9, 0.98], [0.98, 0.955, 0.93, 0.98], [0.5, 1.2, 0.945, 0.975], [0.1, 1.37, 0.955, 0.975], [-0.25, 1.435, 0.965, 0.975], [-0.6, 1.45, 0.975, 0.975],
      [-1.0, 1.43, 0.99, 0.98], [-1.38, 1.365, 1.005, 0.99], [-1.74, 1.265, 1.02], [-2.05, 1.16, 1.03], [-2.26, 1.095, 1.03], [-2.42, 1.075, 1.0], [-2.47, 0.95, 0.93], [-2.49, 0.78, 0.76], [-2.505, 0.6, 0.6], [-2.5, 0.42, 0.42], [-2.44, 0.2, 0.2]],
    side: (k) => { saloon(k, 7.7, 10.35, 13.9, 14.75, 7.35, 12.6); k.stroke('side', sp(k, [[7.75, 1.96], [10.8, 1.97], [13.9, 1.96], [14.7, 1.66]]), chrome, 4); // bright strip under the frameless windows
      k.stroke('side', sp(k, [[4.3, 2.42], [7, 2.34], [10, 2.3], [13.5, 2.3], [17.2, 2.42]]), 'rgba(2,8,30,.3)', 7); k.stroke('side', sp(k, [[4.3, 2.36], [7, 2.28], [10, 2.24], [13.5, 2.24], [17.2, 2.36]]), 'rgba(190,215,255,.16)', 5); // the shoulder line, from lamp to lamp
      k.fill(k.g, 'top', lid(k, 9.1, 11.7, 0.8), '#08090a'); k.glass('top', lid(k, 13.3, 16.25, 0.85)); k.stroke('top', lid(k, 13.15, 16.75, 0.95), seam, 3); k.fill(k.g, 'side', [[0.95, 0.25, 1], [-0.95, 0.25, 1], [-0.95, 0.1, 1], [0.95, 0.1, 1]], black); }, face: (k) => {
    // bright bars across a wide grille running on into slim lamps, a line of light over them, and the R-Line's C-shaped corner intakes
    grille(k, sym([[0, 0.692], [0.52, 0.685, 1], [0.5, 0.575, 1], [0.34, 0.53, 1], [0.36, 0.42, 1], [0.6, 0.405, 1], [0.64, 0.3, 1], [0.56, 0.235, 1], [0, 0.23]]), 'bars', [black, 5]);
    for (const [y, w] of [[0.67, 0.5], [0.635, 0.495], [0.6, 0.48], [0.325, 0.6]]) k.stroke('nose', [[-w, y], [0, y + 0.004], [w, y]], chrome, 4); plate(k, 'nose', 0.425);
    frontBar(k, 2.93, 5); headlamp(k, [[2.97, 1.05, 1], [3.02, 1.7], [3.22, 2.25], [4.15, 2.56, 1], [3.3, 2.7], [2.6, 2.58, 1], [2.52, 1.9], [2.58, 1.08, 1]], [[2.93, 1.05], [2.97, 1.7], [3.14, 2.2], [3.75, 2.5]], 6); eyes(k, [[2.74, 1.5], [2.77, 1.95]], 8);
    for (const u of [2.82, 2.7]) k.wrap(k.g, [[u, 1.08], [u + 0.02, 1.3]], '', ['nose'], [chrome, 3], true); // the grille's bars carried into the lamps
    both((s) => { k.fill(k.g, 'nose', [[0.67 * s, 0.45, 1], [0.86 * s, 0.44, 1], [0.87 * s, 0.26, 1], [0.69 * s, 0.245, 1]], black); k.stroke('nose', [[0.84 * s, 0.425], [0.705 * s, 0.42], [0.72 * s, 0.275], [0.85 * s, 0.275]], '#59616a', 4); }); band(k, 'nose', 0.215); k.fill(k.g, 'side', [[1.85, 0.215, 1], [2.4, 0.215, 1], [2.4, 0.1, 1], [1.85, 0.1, 1]], black);
    // slim lamps round the corners, the plate below them, a black valance with a bright line and two trapezoid tail pipe trims
    tail(k, [[17.5, 0.42, 1], [17.45, 1.5], [17.25, 2.1], [16.3, 2.42, 1], [17.25, 2.58], [18.0, 2.68, 1], [18.2, 2.1], [18.2, 0.46, 1]], [[17.86, 0.52], [17.82, 1.6], [17.62, 2.2], [16.95, 2.45]], '#7a0e15');
    back(k, 'civic'); band(k, 'rear', 0.36); k.stroke('rear', [[-0.84, 0.375], [0, 0.385], [0.84, 0.375]], chrome, 3);
    both((s) => { k.fill(k.g, 'rear', [[0.44 * s, 0.315, 1], [0.7 * s, 0.315, 1], [0.67 * s, 0.24, 1], [0.47 * s, 0.24, 1]], '#060707', [chrome, 5]); k.fill(k.g, 'rear', [[0.74 * s, 0.47, 1], [0.9 * s, 0.47, 1], [0.9 * s, 0.445, 1], [0.74 * s, 0.445, 1]], '#c2161c'); }); k.fill(k.g, 'side', [[-1.9, 0.24, 1], [-2.45, 0.36, 1], [-2.45, 0.1, 1], [-1.9, 0.1, 1]], black);
    for (const v of ['nose', 'rear'] as const) { const [x, y] = k.at(v, 0, v === 'nose' ? 0.637 : 0.9); for (const [r, c] of [[19, chrome], [14, black]] as const) { k.g.fillStyle = c; k.g.beginPath(); k.g.arc(x, y, r, 0, 7); k.g.fill(); } } // a plain bright ring where the maker's badge sits: no logo is drawn
  } },
  { id: 'tesla-3', from: 'civic', rim: 'forge', sill: 0.19, roof: 0.95, handle: [[9.9, 2.5], [12.0, 2.5]],
    // A short low nose, the screen well forward, one arc of roof peaking over the front seats and falling to a short high tail.
    cuts: [[2.2, 0.2, 0.2], [2.265, 0.33, 0.33], [2.28, 0.47, 0.48], [2.24, 0.6, 0.61], [2.08, 0.7, 0.7], [1.8, 0.79, 0.78], [1.45, 0.86, 0.84], [1.12, 0.92, 0.9], [0.62, 1.18, 0.92], [0.2, 1.36, 0.93], [-0.15, 1.425, 0.94], [-0.5, 1.441, 0.95], [-0.9, 1.42, 0.96], [-1.3, 1.35, 0.975], [-1.68, 1.24, 0.99], [-2, 1.13, 1], [-2.2, 1.075, 0.99], [-2.38, 1.07, 0.96], [-2.41, 0.93, 0.9], [-2.43, 0.76, 0.74], [-2.44, 0.58, 0.58], [-2.43, 0.4, 0.4], [-2.36, 0.24, 0.24]],
    side: (k) => { saloon(k, 7.7, 10.2, 13.6, 14.3, 7.35, 12.5); k.fill(k.g, 'top', lid(k, 9.02, 13.15, 0.9), '#08090a'); k.glass('top', lid(k, 13.3, 16.0, 0.85)); }, face: (k) => { // smooth grille-less nose, slim lamps, glass roof, C-shaped tail lamps
    headlamp(k, [[2.95, 1.0, 1], [3.25, 1.7], [3.6, 2.3], [4.3, 2.62, 1], [3.55, 2.7], [2.9, 2.5, 1], [2.75, 1.9], [2.8, 1.2, 1]], [[2.9, 1.15], [3.1, 1.7], [3.4, 2.2], [3.85, 2.5]], 6);
    grille(k, sym([[0, 0.36], [0.5, 0.36, 1], [0.6, 0.31, 1], [0.5, 0.262, 1], [0, 0.262]]), 'plain'); plate(k, 'nose', 0.4);
    tail(k, [[17.6, 0.9, 1], [17.45, 1.6], [17.05, 2.1], [16.2, 2.36, 1], [17.0, 2.55], [17.9, 2.7, 1], [18.35, 2.3], [18.45, 1.6], [18.4, 1.0, 1]], [[18.22, 1.05], [18.25, 1.7], [17.9, 2.3], [17.3, 2.42], [17.25, 2.05], [17.62, 1.7], [17.75, 1.1]], '#5d0b11');
    back(k, 'civic'); band(k, 'rear', 0.3);
  } },
  { id: 'tesla-y', from: 'hrv', rim: 'star', sill: 0.22, roof: 0.93, handle: [[9.8, 2.5], [11.9, 2.5]],
    // The same arc stood taller and drawn out over a long wheelbase, ending in a high rounded tail.
    cuts: [[2.31, 0.24, 0.24], [2.375, 0.4, 0.4], [2.39, 0.58, 0.59], [2.36, 0.76, 0.77], [2.2, 0.88, 0.88], [1.92, 0.97, 0.96], [1.58, 1.04, 1.02], [1.25, 1.09, 1.06], [0.75, 1.38, 1.08], [0.35, 1.57, 1.09], [0, 1.645, 1.1], [-0.4, 1.668, 1.11], [-0.9, 1.65, 1.125], [-1.4, 1.59, 1.145], [-1.8, 1.5, 1.16], [-2.1, 1.4, 1.165], [-2.2, 1.345, 1.16], [-2.42, 1.2, 1.1], [-2.55, 1.1, 1.02], [-2.575, 0.88, 0.86], [-2.586, 0.62, 0.62], [-2.52, 0.3, 0.3]],
    side: (k) => { saloon(k, 7.7, 10.3, 14.2, 14.9, 7.35, 12.4); k.surround(1.445, 0.36, 0.45); /* its slim black arch trims */ k.fill(k.g, 'top', lid(k, 9.02, 15.3, 0.9), '#08090a'); rearGlass(k, HATCH); }, face: (k) => { // light bar across a blank nose with the headlamps set low; one long lamp across the back
    frontBar(k, 3.32); headlamp(k, [[2.3, 1.5, 1], [2.35, 2.3], [2.6, 2.75, 1], [2.1, 2.72, 1], [1.95, 2.1], [2.0, 1.55, 1]], [[2.2, 1.7], [2.22, 2.4]], 5); eyes(k, [[2.18, 1.85], [2.2, 2.25]], 8);
    grille(k, sym([[0, 0.43], [0.55, 0.43, 1], [0.64, 0.34, 1], [0.5, 0.275, 1], [0, 0.275]]), 'plain'); plate(k, 'nose', 0.5);
    hatchLamp(k, 1.08, 1.0, '#3a0a0e'); back(k, 'hrv'); band(k, 'rear', 0.42); band(k, 'nose', 0.26);
  } },
  { id: 'ativa', from: 'x70', clad: true, rim: 'split', sill: 0.27, handle: [[10.0, 2.45], [11.9, 2.45]],
    // Short and upright: a blunt nose, a high flat bonnet, a nearly level roof and a tail close behind the rear wheels.
    cuts: [[1.97, 0.27, 0.27], [2.03, 0.46, 0.46], [2.04, 0.72, 0.73], [2, 0.94, 0.95], [1.85, 1.02, 1.02], [1.6, 1.07, 1.06], [1.32, 1.11, 1.08], [1.05, 1.14, 1.1], [0.68, 1.39, 1.11], [0.4, 1.55, 1.12], [0.1, 1.62, 1.13], [-0.3, 1.635, 1.14], [-0.75, 1.63, 1.15], [-1.15, 1.61, 1.17], [-1.48, 1.58, 1.19], [-1.7, 1.55, 1.2], [-1.74, 1.5, 1.19], [-1.9, 1.25, 1.12], [-1.98, 1.08, 1.02], [-2, 0.84, 0.82], [-2.02, 0.56, 0.56], [-1.96, 0.31, 0.31]],
    side: (k) => { saloon(k, 7.7, 10.5, 14.3, 14.75, 7.35, 12.3, [1.2625, 0.34, 0.39]); k.fill(k.g, 'top', lid(k, 9.02, 15.6, 0.97), black); rearGlass(k, [[16.1, 0], [16.15, 0.9], [16.4, 1.3], [17.7, 1.35], [17.85, 0.7], [17.87, 0]]); }, face: (k) => { // big six-sided grille, slim lamps, upright corner lights, black roof
    grille(k, sym([[0, 0.95], [0.5, 0.95, 1], [0.6, 0.84, 1], [0.46, 0.62, 1], [0, 0.6]]), 'hex', ['#1b1e21', 6]); headlamp(k, [[3.05, 1.24, 1], [3.2, 1.8], [3.4, 2.35], [3.8, 2.84, 1], [3.1, 2.86, 1], [2.9, 2.4], [2.85, 1.7], [2.9, 1.28, 1]], [[3.0, 1.34], [3.1, 1.9], [3.3, 2.5]], 6);
    band(k, 'nose', 0.56, true); plate(k, 'nose', 0.66); both((s) => { const q = [[0.72 * s, 0.68, 1], [0.79 * s, 0.68, 1], [0.79 * s, 0.5, 1], [0.72 * s, 0.5, 1]]; k.fill(k.g, 'nose', q, '#eef4f7', [black, 5]); k.fill(k.e, 'nose', q, '#bbb'); });
    k.fill(k.g, 'rear', [[-0.4, 1.14, 1], [0.4, 1.14, 1], [0.4, 1.03, 1], [-0.4, 1.03, 1]], black);
    suvLamp(k, 1.15, 1.03, '#6d0d14'); back(k, 'x70'); band(k, 'rear', 0.56, true);
  } },
  { id: 'cx3', from: 'hrv', clad: true, rim: 'tenDark', sill: 0.24, roof: 0.9, handle: [[10.1, 2.5], [11.8, 2.5]],
    // A long bonnet for its size, the cabin set back and low, and a waist that climbs to a small tail.
    cuts: [[2.12, 0.24, 0.24], [2.18, 0.42, 0.42], [2.19, 0.62, 0.63], [2.15, 0.8, 0.81], [2, 0.89, 0.89], [1.72, 0.95, 0.94], [1.38, 1, 0.98], [0.98, 1.04, 1.02], [0.55, 1.28, 1.03], [0.22, 1.44, 1.04], [-0.1, 1.515, 1.05], [-0.45, 1.535, 1.065], [-0.85, 1.52, 1.09], [-1.2, 1.48, 1.12], [-1.48, 1.43, 1.15], [-1.68, 1.38, 1.17], [-1.73, 1.33, 1.16], [-1.92, 1.16, 1.08], [-2.04, 1.04, 0.98], [-2.07, 0.84, 0.82], [-2.085, 0.6, 0.6], [-2.03, 0.3, 0.3]],
    side: (k) => { saloon(k, 7.7, 10.6, 13.6, 14.2, 7.35, 12.1, [1.285, 0.345, 0.39]); rearGlass(k, HATCH); }, face: (k) => mazdaFace(k, 0.87, 0.56, 0.5, () => { hatchLamp(k, 1.085, 0.99, '#6d0d14', 0.3); back(k, 'hrv'); band(k, 'rear', 0.58, true); }) },
  { id: 'cx5', from: 'x70', clad: true, rim: 'ten', pipes: 0.5, sill: 0.27, roof: 0.95, handle: [[10.0, 2.45], [11.9, 2.45]],
    // A long nose leaning forward, the screen set back, and a roof that tapers gently to an upright tail.
    cuts: [[2.22, 0.27, 0.27], [2.29, 0.46, 0.46], [2.3, 0.7, 0.71], [2.25, 0.9, 0.91], [2.08, 0.99, 0.99], [1.8, 1.05, 1.04], [1.45, 1.1, 1.07], [1.05, 1.14, 1.1], [0.6, 1.4, 1.11], [0.27, 1.56, 1.12], [-0.05, 1.64, 1.13], [-0.45, 1.665, 1.14], [-0.9, 1.655, 1.155], [-1.3, 1.62, 1.175], [-1.62, 1.57, 1.195], [-1.86, 1.52, 1.2], [-1.9, 1.47, 1.19], [-2.08, 1.24, 1.12], [-2.2, 1.08, 1.02], [-2.23, 0.84, 0.82], [-2.25, 0.57, 0.57], [-2.19, 0.31, 0.31]],
    side: (k) => { saloon(k, 7.7, 10.5, 14.2, 14.7, 7.35, 12.2, [1.35, 0.365, 0.415]); rearGlass(k, [[16.1, 0], [16.15, 0.9], [16.4, 1.3], [17.7, 1.35], [17.85, 0.7], [17.87, 0]]); }, face: (k) => mazdaFace(k, 0.97, 0.63, 0.58, () => { suvLamp(k, 1.15, 1.04, '#6d0d14'); back(k, 'x70'); band(k, 'rear', 0.56, true); }) },
  { id: 'jetour-t1', from: 'x70', clad: true, rim: 'loop', parts: kit, sill: 0.29, roof: 1.18, flat: 0.6, handle: [[10.2, 2.45], [12.0, 2.45]],
    // Square like the T2 but softer: a rounded nose, a slightly lower roof and a tailgate that leans in, with no spare on it.
    cuts: [[2.2, 0.31, 0.31], [2.265, 0.5, 0.5], [2.28, 0.78, 0.79], [2.25, 1.04, 1.05], [2.12, 1.11, 1.1], [1.82, 1.15, 1.13], [1.45, 1.18, 1.15], [1.1, 1.2, 1.16], [0.76, 1.48, 1.17], [0.48, 1.71, 1.175], [0.2, 1.765, 1.18], [-0.35, 1.78, 1.185], [-0.95, 1.78, 1.19], [-1.5, 1.77, 1.195], [-1.95, 1.755, 1.2], [-2.22, 1.72, 1.2], [-2.28, 1.66, 1.19], [-2.37, 1.42, 1.15], [-2.41, 1.18, 1.08], [-2.42, 0.9, 0.88], [-2.425, 0.6, 0.6], [-2.37, 0.35, 0.35]],
    side: (k) => { wagon(k, 10.6, 13.3, 7.3, 12.3, 1.4, 0.38, 0.43); rearGlass(k, [[16.1, 0, 1], [16.1, 1.3, 1], [17.8, 1.45, 1], [17.8, 0, 1]]); }, face: (k) => { // a light bar over a wide barred grille, squared lamps
    grille(k, sym([[0, 0.94], [0.58, 0.94, 1], [0.58, 0.72, 1], [0, 0.72]]), 'bars', ['#1b1e21', 6]); frontBar(k, 3.5, 6); headlamp(k, [[3.2, 1.5, 1], [3.3, 2.2], [3.5, 2.8, 1], [2.7, 2.84, 1], [2.55, 2.2], [2.6, 1.5, 1]], [[2.7, 1.6], [2.72, 2.2], [2.9, 2.7]], 6); eyes(k, [[2.95, 1.9], [2.98, 2.35]], 9);
    band(k, 'nose', 0.6, true); plate(k, 'nose', 0.5); k.fill(k.g, 'nose', [[-0.5, 0.42, 1], [0.5, 0.42, 1], [0.44, 0.3, 1], [-0.44, 0.3, 1]], '#9aa0a4');
    suvLamp(k, 1.16, 1.05, '#4d090d', 0); back(k, 'x70'); band(k, 'rear', 0.58, true);
  } },
  ...['jetour-t2', 'jetour-t2-phev'].map((id): Look => ({ id, from: 'x70', clad: true, rim: 'star', parts: kit, sill: 0.3, roof: 1.25, flat: 0.35, handle: [[10.2, 2.45], [12.0, 2.45]],
    // A flat bonnet behind an upright nose, a level roof at full height and a tail that drops straight down, drawn from three-quarter photographs.
    cuts: [[2.2, 0.33, 0.33], [2.26, 0.5, 0.5], [2.275, 0.8, 0.8], [2.265, 1.08, 1.09], [2.18, 1.14, 1.13], [1.85, 1.165, 1.15], [1.45, 1.185, 1.16], [1.08, 1.2, 1.165], [0.78, 1.5, 1.17], [0.52, 1.76, 1.175], [0.3, 1.795, 1.18],
      [-0.3, 1.805, 1.18], [-0.95, 1.805, 1.18], [-1.5, 1.8, 1.18], [-1.95, 1.795, 1.18], [-2.24, 1.78, 1.18], [-2.3, 1.72, 1.175], [-2.315, 1.45, 1.16], [-2.32, 1.2, 1.12], [-2.32, 0.9, 0.88], [-2.32, 0.6, 0.6], [-2.27, 0.36, 0.36]],
    side: (k) => { wagon(k, 10.65, 13.3, 7.3, 12.3, 1.4, 0.39, 0.44); rearGlass(k, [[16.1, 0, 1], [16.1, 1.3, 1], [17.9, 1.5, 1], [17.9, 0, 1]]); }, face: (k) => { // upright and square: a black slot of a grille, lamps with ring lights, tall tail lamps and the spare on the back door
    grille(k, sym([[0, 0.96], [0.6, 0.96, 1], [0.6, 0.8, 1], [0, 0.8]]), 'plain', ['#1b1e21', 6]); for (let i = -2; i <= 2; i++) k.fill(k.g, 'nose', [[i * 0.17 - 0.06, 0.92, 1], [i * 0.17 + 0.06, 0.92, 1], [i * 0.17 + 0.06, 0.84, 1], [i * 0.17 - 0.06, 0.84, 1]], '#3a4045');
    headlamp(k, [[3.25, 1.7, 1], [3.3, 2.3], [3.45, 2.8, 1], [2.75, 2.84, 1], [2.6, 2.3], [2.62, 1.7, 1]], [[3.15, 1.8], [3.2, 2.3], [3.3, 2.7]], 5); eyes(k, [[2.92, 2.2]], 15);
    band(k, 'nose', 0.66, true); plate(k, 'nose', 0.52); k.fill(k.g, 'nose', [[-0.55, 0.4, 1], [0.55, 0.4, 1], [0.48, 0.27, 1], [-0.48, 0.27, 1]], '#9aa0a4');
    tail(k, [[0.66, 1.2, 1], [0.78, 1.2, 1], [0.78, 0.88, 1], [0.66, 0.88, 1]], [[0.72, 1.17], [0.72, 1.03], [0.72, 0.91]], '#5d0b11', 15); back(k, 'x70'); band(k, 'rear', 0.6, true);
  } })),
  { id: 'x50', from: 'hrv', clad: true, rim: 'forge', pipes: 0.5, sill: 0.25, roof: 0.92, handle: [[10.0, 2.5], [11.8, 2.5]],
    // A tall nose, a roof that peaks early and falls away, and a waist rising into a thick rear pillar; the roof is black.
    cuts: [[2.13, 0.25, 0.25], [2.19, 0.44, 0.44], [2.2, 0.68, 0.69], [2.16, 0.88, 0.89], [2, 0.97, 0.97], [1.74, 1.03, 1.02], [1.42, 1.075, 1.05], [1.1, 1.11, 1.08], [0.66, 1.36, 1.09], [0.32, 1.52, 1.1], [0, 1.59, 1.11], [-0.4, 1.609, 1.12], [-0.85, 1.59, 1.14], [-1.2, 1.55, 1.165], [-1.5, 1.49, 1.19], [-1.72, 1.43, 1.2], [-1.78, 1.38, 1.19], [-2, 1.2, 1.1], [-2.13, 1.06, 1], [-2.16, 0.86, 0.84], [-2.18, 0.6, 0.6], [-2.12, 0.31, 0.31]],
    side: (k) => { saloon(k, 7.7, 10.4, 13.7, 14.3, 7.35, 12.1, [1.3, 0.35, 0.395]); k.fill(k.g, 'top', lid(k, 9.02, 15.3, 0.95), black); rearGlass(k, HATCH); }, face: (k) => { // a broad grille, slim lamps and one light bar across the back
    grille(k, sym([[0, 0.89], [0.56, 0.885, 1], [0.66, 0.78, 1], [0.5, 0.56, 1], [0, 0.55]]), 'hex', ['#1b1e21', 6]); headlamp(k, SLIM, SLIM_DRL, 7); band(k, 'nose', 0.5, true); plate(k, 'nose', 0.6); both((s) => k.fill(k.g, 'nose', [[0.68 * s, 0.6, 1], [0.84 * s, 0.6, 1], [0.86 * s, 0.44, 1], [0.72 * s, 0.44, 1]], black));
    hatchLamp(k, 1.085, 1.0, '#5d0b11'); back(k, 'hrv'); band(k, 'rear', 0.6, true);
  } },
  { id: 'mx5', from: 'civic', rim: 'tenDark', pipes: 0.45, sill: 0.17, roof: 0.84, handle: [[11.0, 2.55]],
    // Long bonnet with the wings standing above it, the screen far back, a short roof and buttresses falling to a short tail.
    cuts: [[1.85, 0.19, 0.19], [1.91, 0.31, 0.31], [1.92, 0.43, 0.44], [1.88, 0.54, 0.55], [1.72, 0.63, 0.63], [1.42, 0.71, 0.72], [1.1, 0.755, 0.775], [0.47, 0.865, 0.83], [0.1, 1.05, 0.835], [-0.24, 1.19, 0.84], [-0.45, 1.23, 0.845], [-0.65, 1.235, 0.85],
      [-0.85, 1.215, 0.86], [-1.08, 1.13, 0.875], [-1.32, 1.02, 0.885], [-1.55, 0.93, 0.885], [-1.74, 0.885, 0.87], [-1.9, 0.865, 0.84], [-1.94, 0.77, 0.76], [-1.965, 0.64, 0.64], [-1.99, 0.52, 0.52], [-1.985, 0.37, 0.37], [-1.93, 0.18, 0.18]],
    side: (k) => { coupe(k, 7.6, 11.3, 11.75, 11.25, 7.3, 11.5); k.fill(k.g, 'top', lid(k, 9.02, 11.4, 0.95), '#0c0d0f'); k.glass('top', lid(k, 11.75, 12.5, 0.5)); }, face: (k) => { // small oval mouth, small lamps, round tail lamps
    headlamp(k, [[2.9, 1.3, 1], [3.15, 1.8], [3.45, 2.3], [3.9, 2.55, 1], [3.3, 2.6], [2.8, 2.35, 1], [2.7, 1.8]], [[2.85, 1.5], [3.05, 1.95], [3.4, 2.38]], 5); eyes(k, [[3.02, 1.75]], 9);
    grille(k, sym([[0, 0.56], [0.34, 0.55], [0.46, 0.44], [0.34, 0.33], [0, 0.31]]), 'hex'); plate(k, 'nose', 0.39); both((s) => k.fill(k.g, 'nose', [[0.66 * s, 0.5, 1], [0.72 * s, 0.5, 1], [0.76 * s, 0.3, 1], [0.68 * s, 0.3, 1]], black));
    tail(k, [[17.5, 1.3], [17.35, 1.8], [17.6, 2.3], [18.1, 2.4], [18.4, 1.9], [18.2, 1.35]], [[17.6, 1.5], [17.55, 1.9], [17.8, 2.2]], '#5d0b11'); k.ring(18.0, 1.85, 0.036); back(k, 'civic'); band(k, 'rear', 0.3);
  } },
  { id: 'civic-type-r', from: 'civic', full: true, rim: 'tenDark', trim: 'black', parts: wing, sill: 0.18, roof: 0.93, handle: [[9.9, 2.5], [12.0, 2.5]],
    // A liftback: the Civic's nose and bonnet, then a roof that runs on past the rear doors and down a long hatch to a short high tail.
    cuts: [[2.23, 0.19, 0.19], [2.29, 0.33, 0.33], [2.3, 0.48, 0.49], [2.27, 0.63, 0.64], [2.12, 0.72, 0.72], [1.82, 0.8, 0.79], [1.42, 0.865, 0.85], [0.98, 0.92, 0.9], [0.52, 1.17, 0.92], [0.14, 1.34, 0.93], [-0.2, 1.397, 0.94], [-0.55, 1.407, 0.95], [-0.95, 1.39, 0.96], [-1.3, 1.335, 0.975], [-1.62, 1.24, 0.99], [-1.9, 1.13, 1], [-2.08, 1.06, 0.995], [-2.22, 1.04, 0.97], [-2.26, 0.92, 0.9], [-2.28, 0.76, 0.74], [-2.295, 0.58, 0.58], [-2.29, 0.4, 0.4], [-2.23, 0.19, 0.19]],
    side: (k) => { saloon(k, 7.7, 10.2, 13.3, 14.0, 7.35, 12.5); k.glass('top', lid(k, 13.3, 16.2, 0.85)); k.stroke('top', lid(k, 13.15, 16.6, 0.95), seam, 3); }, face: (k) => {
    k.wrap(k.g, [[18.0, 0], [18.0, 0.9]], '', ['rear'], ['#5a0c12', 9], true); // the strip joining the hatchback's lamps // the Civic's own face with a deeper intake, a bonnet vent, wider sills and a diffuser
    grille(k, sym([[0, 0.52], [0.56, 0.52, 1], [0.68, 0.45, 1], [0.62, 0.262, 1], [0, 0.25]]), 'hex', [black, 7]); plate(k, 'nose', 0.4); k.fill(k.g, 'top', [[1.62, 0, 1], [1.62, 0.2, 1], [1.5, 0.18, 1], [1.5, 0, 1]], '#101214');
    k.fill(k.g, 'side', [[1.05, 0.27, 1], [-1.05, 0.27, 1], [-1.05, 0.1, 1], [1.05, 0.1, 1]], black); band(k, 'rear', 0.36);
    k.wrap(k.g, [[1.72, 2.12, 1], [1.68, 2.6, 1], [1.2, 3.0], [0.6, 3.2, 1], [0.25, 3.05, 1], [0.25, 2.2, 1], [1.0, 2.1]], black, NS); band(k, 'nose', 0.25); k.fill(k.g, 'side', [[1.8, 0.25, 1], [2.4, 0.25, 1], [2.4, 0.1, 1], [1.8, 0.1, 1]], black); // one air inlet at each corner over a black lip, in place of the Civic's separate patches k.stroke('nose', [[-0.6, 0.24], [0.6, 0.24]], '#b5121b', 4); k.stroke('rear', [[-0.7, 0.36], [0.7, 0.36]], '#b5121b', 3);
  } },
  { id: 'gr-yaris', from: 'hrv', rim: 'tenDark', pipes: 0.5, sill: 0.21, roof: 0.9, handle: [[10.75, 2.6]],
    // Three doors: a short nose, a roof that falls away behind the driver to a spoiler, and a waist that kicks up over broad rear arches.
    cuts: [[2.04, 0.2, 0.2, 0.98], [2.1, 0.36, 0.36, 0.98], [2.11, 0.52, 0.53, 0.98], [2.07, 0.69, 0.7, 0.98], [1.92, 0.8, 0.8, 0.98], [1.66, 0.88, 0.87, 0.98], [1.36, 0.95, 0.93, 0.98], [1.0, 1.03, 0.99, 0.99], [0.62, 1.26, 1.0, 0.99], [0.32, 1.4, 1.01, 0.99], [0, 1.45, 1.02, 0.99], [-0.3, 1.455, 1.03, 0.99],
      [-0.65, 1.43, 1.05, 0.98], [-0.95, 1.39, 1.09], [-1.2, 1.35, 1.14], [-1.4, 1.315, 1.17], [-1.46, 1.28, 1.16], [-1.66, 1.12, 1.06], [-1.82, 1.0, 0.99], [-1.86, 0.8, 0.78], [-1.885, 0.56, 0.56], [-1.84, 0.28, 0.28]],
    side: (k) => { coupe(k, 7.7, 13.4, 13.85, 11.15, 7.35, 11.25, 0.5); k.fill(k.g, 'top', lid(k, 9.02, 15.2, 0.93), '#0d1013'); rearGlass(k, HATCH); }, face: (k) => { // a huge black lower grille, brake ducts either side, lamps joined across the back
    grille(k, sym([[0, 0.76], [0.4, 0.76, 1], [0.62, 0.3, 1], [0, 0.27]]), 'hex', ['#1b1e21', 7]); headlamp(k, SLIM, SLIM_DRL, 6); eyes(k, [[3.25, 1.6], [3.4, 2.0]], 8); plate(k, 'nose', 0.42);
    both((s) => k.fill(k.g, 'nose', [[0.68 * s, 0.64, 1], [0.86 * s, 0.62, 1], [0.87 * s, 0.36, 1], [0.72 * s, 0.34, 1]], black)); 
    k.fill(k.g, 'rear', [[-0.5, 1.085, 1], [0.5, 1.085, 1], [0.5, 0.99, 1], [-0.5, 0.99, 1]], black); hatchLamp(k, 1.09, 0.985, '#5d0b11', 0.34); back(k, 'hrv'); band(k, 'rear', 0.5);
  } },
  { id: 'supra', from: 'civic', rim: 'forge', pipes: 0.42, sill: 0.16, roof: 0.86, handle: [[11.5, 2.55]],
    // A long low nose, the cabin set right back over the rear wheels, and a roof that runs down into a kicked-up tail.
    cuts: [[2.12, 0.17, 0.17], [2.19, 0.3, 0.3], [2.205, 0.43, 0.44], [2.17, 0.56, 0.57], [2.02, 0.66, 0.66], [1.7, 0.76, 0.75], [1.25, 0.83, 0.8], [0.55, 0.915, 0.88], [0.12, 1.1, 0.885, 0.97], [-0.25, 1.235, 0.89, 0.97], [-0.48, 1.285, 0.9, 0.97], [-0.7, 1.294, 0.91, 0.97],
      [-0.98, 1.27, 0.93, 0.98], [-1.25, 1.21, 0.96], [-1.52, 1.12, 0.985], [-1.78, 1.04, 0.99], [-1.98, 0.995, 0.975], [-2.13, 1.0, 0.95], [-2.15, 0.88, 0.86], [-2.165, 0.72, 0.71], [-2.18, 0.56, 0.56], [-2.17, 0.38, 0.38], [-2.1, 0.17, 0.17]],
    side: (k) => { coupe(k, 7.55, 12.9, 13.5, 12.05, 7.3, 12.1); k.glass('top', lid(k, 12.75, 16.0, 0.85)); k.stroke('side', sp(k, [[11.9, 3.4], [12.5, 3.0], [13.0, 2.6]]), '#0a0b0c', 9); }, face: (k) => { // long nose with three intakes, six-lens lamps, slim tail lamps over a diffuser
    headlamp(k, [[2.85, 1.0, 1], [3.2, 1.6], [3.7, 2.2], [4.6, 2.6, 1], [3.8, 2.75], [2.9, 2.6, 1], [2.6, 2.0], [2.6, 1.3, 1]], [[2.72, 1.3], [2.75, 2.0], [3.0, 2.55], [3.7, 2.68]], 5); eyes(k, [[3.0, 1.45], [3.2, 1.85], [3.45, 2.2]], 9);
    grille(k, sym([[0, 0.5], [0.28, 0.5, 1], [0.34, 0.3, 1], [0, 0.275]]), 'hex'); both((s) => grille(k, [[0.42 * s, 0.5, 1], [0.78 * s, 0.47, 1], [0.82 * s, 0.3, 1], [0.46 * s, 0.28, 1]], 'hex')); plate(k, 'nose', 0.2);
    tail(k, [[17.55, 0.8, 1], [17.4, 1.6], [17.0, 2.15], [16.1, 2.4, 1], [17.0, 2.6], [17.9, 2.6, 1], [18.2, 2.0], [18.15, 0.9, 1]], [[17.85, 0.95], [17.8, 1.7], [17.5, 2.25], [16.9, 2.45]], '#5d0b11'); back(k, 'civic'); band(k, 'rear', 0.36);
  } },
];
/** Mazda's shield grille over a bright wing that runs out under slim lamps. */
export function mazdaFace(k: Sheet, top: number, low: number, chin: number, rear: () => void) {
  const h = top - low; grille(k, sym([[0, top], [0.42, top, 1], [0.54, top - h * 0.25], [0.44, low + h * 0.25], [0.2, low + 0.02], [0, low]]), 'hex');
  k.stroke('nose', [[-0.66, top - 0.04], [-0.5, low + h * 0.42], [-0.22, low + 0.02], [0, low - 0.012], [0.22, low + 0.02], [0.5, low + h * 0.42], [0.66, top - 0.04]], chrome, 7);
  headlamp(k, SLIM.map(([u, v, c]) => [u, v + 0.25, c ?? 0]), SLIM_DRL.map(([u, v]) => [u, v + 0.25]), 6); eyes(k, [[3.25, 1.85]], 9); band(k, 'nose', chin, true); plate(k, 'nose', chin - 0.13); rear();
}
/** What a square off-roader carries: the spare in its squarish case on the back door, roof rails and a step under the doors. */
export function kit(_: (p: P3) => P3, s: CarSpec) {
  const spare = s.id !== 'jetour-t1', top = s.id === 'jetour-t1' ? 1.78 : 1.805;
  const dark = std('#121315', 0.8), paint = std(s.paint.hex, 0.35, 0.3), slab = (half: number, r: number, depth: number, m: THREE.Material, x: number) => {
    const f = new THREE.Shape(), a = half - r; f.absarc(a, a, r, 0, Math.PI / 2); f.absarc(-a, a, r, Math.PI / 2, Math.PI); f.absarc(-a, -a, r, Math.PI, Math.PI * 1.5); f.absarc(a, -a, r, Math.PI * 1.5, Math.PI * 2);
    const q = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 }).rotateY(-Math.PI / 2), m); q.position.set(x, 1.07, 0); q.castShadow = true; return q;
  };
  const out: THREE.Object3D[] = spare ? [slab(0.36, 0.13, 0.17, paint, -2.33), slab(0.2, 0.07, 0.02, dark, -2.53)] : [], step = s.wb - 2 * (tyreRadius(s.tyre) + 0.22);
  for (const z of [1, -1]) { if (spare) out.push(box(step, 0.035, 0.17, dark, [0, 0.335, z * (s.w / 2 - 0.02)])); out.push(box(2.0, 0.03, 0.045, dark, [-0.85, top + 0.033, z * 0.74])); for (const x of [0.05, -0.85, -1.75]) out.push(box(0.12, 0.05, 0.04, dark, [x, top + 0.007, z * 0.74])); }
  return out;
}
/** A bright strip along each door handle. */
export function bright(_: (p: P3) => P3, __: CarSpec, at?: (u: number, v: number) => P3) {
  const m = std('#d3d7da', 0.2, 0.9); return [[10.05, 2.55], [12.75, 2.55]].flatMap(([u, v]) => { const [x, y, z] = at!(u, v); return [1, -1].map((q) => box(0.17, 0.009, 0.036, m, [x, y + 0.004, q * z])); });
}
/** A tall wing on two stands. */
export function wing(M: (p: P3) => P3, s: CarSpec) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#0b0c0d', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }), [x, y] = M([-2.1, 1.02, 0]), w = s.w - 0.12;
  const tx = M([-2.346, 0.3, 0])[0] + 0.03, chrome = std('#c4c9cc', 0.2, 0.85), soot = std('#0b0c0d', 0.8), pipe = (r: number, z: number) => [[r, 0.16, chrome], [r - 0.007, 0.162, soot]].map(([q, l, mat]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(q as number, q as number, l as number, 24).rotateZ(Math.PI / 2), mat as THREE.Material); c.position.set(tx, 0.27, z); return c; });
  const blade = box(0.24, 0.022, w, m, [x - 0.02, y + 0.2, 0]); blade.rotation.z = -0.1; return [blade, ...pipe(0.052, 0), ...pipe(0.04, 0.115), ...pipe(0.04, -0.115), // three pipes in the middle, the centre one larger
    ...[1, -1].map((q) => box(0.2, 0.2, 0.02, m, [x + 0.02, y + 0.1, q * w * 0.36])), ...[1, -1].map((q) => box(0.26, 0.07, 0.016, m, [x - 0.02, y + 0.2, q * w * 0.5]))];
}
export const MORE: Record<string, Design> = Object.fromEntries(LOOKS.map((o) => [o.id, derive(o)]));
