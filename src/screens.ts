/**
 * What each car's displays show, in its maker's own style, from photographs of the Malaysian cars (paultan.org galleries, 2019 to 2026):
 * the instruments behind the wheel and the screen in the middle of the dash. Plain 2D drawing: src/cockpit.ts hangs the results in the
 * car and src/carModel.ts moves the needles, the speed in figures and the rev bar. No maker's logo or wordmark is drawn.
 */
export type Draw = (g: CanvasRenderingContext2D, W: number, H: number) => void;
/** A needle: what it reads, its pivot as fractions of the panel, its length in panel heights, its angle at zero and at full scale (degrees clockwise from three o'clock), the full-scale reading, and how far along its length it starts to show. */
export interface Needle { name: 'speedo' | 'tacho'; x: number; y: number; r: number; a0: number; a1: number; max: number; colour: string; from: number }
export interface Face {
  draw: Draw; needles?: Needle[];
  /** Speed in figures: its middle and the height of a figure, as fractions of the panel. */ kmh?: { x: number; y: number; h: number; colour: string };
  /** A bar of revs drawn fully lit, under a cover of the panel's own colour that draws back to the right as revs rise. */ revs?: { x0: number; x1: number; y: number; h: number; max: number; colour: string };
}
export type G = CanvasRenderingContext2D;
/** Where cockpit.ts puts the round instruments' bezels, the panel's width over its height, and the car's accent colour. */
export type Make = (glow: string, at: { x: number; r: number }[], ar: number) => Face;

export const rad = (d: number) => (d * Math.PI) / 180, INK = '#eef0f1', BLACK = '#050607', RED = '#d2232a';
export const T = (g: G, s: string, x: number, y: number, px: number, c = '#fff', align: CanvasTextAlign = 'center', weight = 500) => { g.font = `${weight} ${Math.round(px)}px sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };
export const rr = (g: G, x: number, y: number, w: number, h: number, r: number, fill?: string, edge?: string, lw = 2) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (edge) { g.strokeStyle = edge; g.lineWidth = lw; g.stroke(); } };
export const arc = (g: G, x: number, y: number, r: number, a0: number, a1: number, c: string, lw: number) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, rad(a0), rad(a1), a1 < a0); g.stroke(); };
export const dot = (g: G, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const line = (g: G, p: number[], c: string, lw: number) => { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
export const poly = (g: G, p: number[], c: string) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
export const shade = (g: G, W: number, H: number, top: string, bottom: string) => { const k = g.createLinearGradient(0, 0, 0, H); k.addColorStop(0, top); k.addColorStop(1, bottom); g.fillStyle = k; g.fillRect(0, 0, W, H); };
export const halo = (g: G, x: number, y: number, r: number, c: string) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, c); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); };
/** A row of blocks, the first few lit: fuel, charge, temperature. */
export const segs = (g: G, x: number, y: number, w: number, h: number, n: number, on: number, c: string) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.globalAlpha = i < on ? 1 : 0.25; g.fillRect(x + (w / n) * i, y, (w / n) * 0.78, h); } g.globalAlpha = 1; };
/** Plain pictograms for the screens' icons: nobody's logo. */
export function glyph(g: G, kind: string, x: number, y: number, s: number, c = '#fff') {
  g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = c; g.lineWidth = s * 0.13; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (kind === 'note') { g.arc(-s * 0.2, s * 0.3, s * 0.19, 0, 7); g.fill(); g.beginPath(); g.moveTo(-s * 0.02, s * 0.3); g.lineTo(-s * 0.02, -s * 0.42); g.lineTo(s * 0.36, -s * 0.28); g.stroke(); }
  else if (kind === 'phone') { g.lineWidth = s * 0.24; g.arc(0, s * 0.55, s * 0.7, rad(222), rad(318)); g.stroke(); }
  else if (kind === 'nav') { g.moveTo(0, -s * 0.5); g.lineTo(s * 0.4, s * 0.45); g.lineTo(0, s * 0.2); g.lineTo(-s * 0.4, s * 0.45); g.fill(); }
  else if (kind === 'gear') { g.arc(0, 0, s * 0.26, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * 0.785; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.38, Math.sin(a) * s * 0.38); g.lineTo(Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5); g.stroke(); } }
  else if (kind === 'grid') for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(i * s * 0.24 - s * 0.17, j * s * 0.24 - s * 0.17, s * 0.34, s * 0.34);
  else if (kind === 'radio') { g.arc(0, 0, s * 0.1, 0, 7); g.fill(); for (const r of [0.28, 0.46]) for (const a of [-40, 140]) { g.beginPath(); g.arc(0, 0, s * r, rad(a), rad(a + 80)); g.stroke(); } }
  else if (kind === 'home') { g.moveTo(-s * 0.46, 0); g.lineTo(0, -s * 0.44); g.lineTo(s * 0.46, 0); g.stroke(); g.fillRect(-s * 0.3, -s * 0.02, s * 0.6, s * 0.44); }
  else if (kind === 'fan') for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(Math.cos(i * 2.094) * s * 0.24, Math.sin(i * 2.094) * s * 0.24, s * 0.26, s * 0.12, i * 2.094 + 0.6, 0, 7); g.fill(); }
  else if (kind === 'play') { g.moveTo(-s * 0.28, -s * 0.38); g.lineTo(s * 0.4, 0); g.lineTo(-s * 0.28, s * 0.38); g.fill(); }
  else if (kind === 'user') { g.arc(0, -s * 0.2, s * 0.2, 0, 7); g.fill(); g.beginPath(); g.arc(0, s * 0.5, s * 0.4, Math.PI, 0); g.fill(); }
  else if (kind === 'cam') { g.roundRect(-s * 0.42, -s * 0.28, s * 0.84, s * 0.6, s * 0.08); g.stroke(); g.beginPath(); g.arc(0, s * 0.02, s * 0.14, 0, 7); g.fill(); }
  else if (kind === 'cloud') { for (const [dx, dy, r] of [[-0.22, 0.1, 0.24], [0.06, -0.08, 0.32], [0.3, 0.12, 0.22]]) { g.beginPath(); g.arc(dx * s, dy * s, r * s, 0, 7); g.fill(); } }
  else { g.arc(0, 0, s * 0.36, 0, 7); g.stroke(); }
  g.restore();
}
/** A car from the side, s long, standing on y: a plain silhouette, from a low coupé (boxy 0) to an upright off-roader (1). */
export function side(g: G, x: number, y: number, s: number, c: string, boxy = 0.3) {
  const t = s * (0.26 + boxy * 0.12), b = s * (0.15 + boxy * 0.04), q = boxy * 0.1;
  poly(g, [x - s * 0.5, y - s * 0.05, x - s * 0.5, y - b, x - s * (0.3 + q), y - b - s * 0.02, x - s * (0.16 + q), y - t, x + s * (0.2 + q), y - t, x + s * (0.38 + q * 0.8), y - b - s * 0.01, x + s * 0.5, y - b + s * 0.02, x + s * 0.5, y - s * 0.05], c);
  poly(g, [x - s * (0.26 + q), y - b - s * 0.025, x - s * (0.15 + q), y - t + s * 0.025, x + s * (0.18 + q), y - t + s * 0.025, x + s * (0.32 + q * 0.8), y - b - s * 0.02], '#20252b');
  for (const d of [-0.3, 0.31]) { dot(g, x + s * d, y - s * 0.05, s * 0.085, '#15171a'); dot(g, x + s * d, y - s * 0.05, s * 0.042, '#9aa0a6'); }
}
/** A car from behind and a little above, the way driver-assistance displays draw the car you are in. */
export function rear(g: G, x: number, y: number, s: number, c: string, tall = false) {
  const h = s * (tall ? 0.86 : 0.68); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + h * 0.52, s * 0.6, s * 0.09, 0, 0, 7); g.fill();
  rr(g, x - s / 2, y - h * 0.08, s, h * 0.58, s * 0.12, c); poly(g, [x - s * 0.42, y - h * 0.02, x - s * 0.31, y - h * 0.5, x + s * 0.31, y - h * 0.5, x + s * 0.42, y - h * 0.02], c);
  poly(g, [x - s * 0.34, y - h * 0.06, x - s * 0.27, y - h * 0.42, x + s * 0.27, y - h * 0.42, x + s * 0.34, y - h * 0.06], '#30363d');
  g.fillStyle = '#d2232a'; g.fillRect(x - s * 0.46, y + h * 0.08, s * 0.24, h * 0.07); g.fillRect(x + s * 0.22, y + h * 0.08, s * 0.24, h * 0.07);
  g.fillStyle = '#1a1c1f'; g.fillRect(x - s * 0.46, y + h * 0.42, s * 0.15, h * 0.12); g.fillRect(x + s * 0.31, y + h * 0.42, s * 0.15, h * 0.12);
}
/** A car from straight above, s long. */
export const plan = (g: G, x: number, y: number, s: number, c: string) => { rr(g, x - s * 0.23, y - s / 2, s * 0.46, s, s * 0.12, c); rr(g, x - s * 0.18, y - s * 0.26, s * 0.36, s * 0.15, s * 0.04, '#20252b'); rr(g, x - s * 0.17, y + s * 0.2, s * 0.34, s * 0.1, s * 0.03, '#20252b'); };
/** The ten figures side by side: a speed readout is three squares that each show one of them. */
export const numerals = (colour: string): Draw => (g, W, H) => { for (let i = 0; i < 10; i++) T(g, String(i), (W / 10) * (i + 0.5), H * 0.54, H * 0.98, colour, 'center', 600); };

/** A round scale. r is in panel heights; major and minor are the steps between marks, every the figures to skip, div what the figures are divided by, red where the red zone starts; num and at size and place the figures. */
export interface Dial { x: number; y: number; r: number; a0: number; a1: number; max: number; major: number; minor?: number; every?: number; div?: number; red?: number; ink: string; fill?: string; ring?: string; unit?: string; num?: number; at?: number }
export function dial(g: G, W: number, H: number, d: Dial) {
  const cx = W * d.x, cy = H * d.y, r = H * d.r, A = (v: number) => d.a0 + ((d.a1 - d.a0) * v) / d.max, step = d.minor ?? d.major, at = d.at ?? 0.66;
  if (d.fill) dot(g, cx, cy, r * 1.05, d.fill); if (d.ring) arc(g, cx, cy, r, d.a0, d.a1, d.ring, r * 0.035); if (d.red !== undefined) arc(g, cx, cy, r * 0.96, A(d.red), d.a1, '#e0261c', r * 0.07);
  for (let i = 0; i * step <= d.max + 1e-6; i++) {
    const v = i * step, n = v / d.major, big = Math.abs(n - Math.round(n)) < 1e-6, a = rad(A(v)), c = Math.cos(a), s = Math.sin(a), ink = d.red !== undefined && v >= d.red ? '#ff4a3d' : d.ink, k = big ? 0.84 : 0.9;
    line(g, [cx + c * r * k, cy + s * r * k, cx + c * r * 0.98, cy + s * r * 0.98], ink, r * (big ? 0.026 : 0.016));
    if (big && d.num !== 0 && Math.round(n) % (d.every ?? 1) === 0) T(g, String(v / (d.div ?? 1)), cx + c * r * at, cy + s * r * at, r * (d.num ?? 0.2), ink, 'center', 600);
  }
  if (d.unit) { g.globalAlpha = 0.6; T(g, d.unit, cx, cy + r * 0.4, r * 0.12, d.ink); g.globalAlpha = 1; }
}
export const pin = (name: Needle['name'], d: Dial, colour: string, from = 0, len = 0.9): Needle => ({ name, x: d.x, y: d.y, r: d.r * len, a0: d.a0, a1: d.a1, max: d.max, colour, from });
export const FACE = '#08090a';

/** Mazda: black faces, fine white figures and white needles. Revs on the left, speed in the middle, temperature and fuel sharing the right. */
const mazda = (top: number, red: number): Make => (_, at) => {
  const rev: Dial = { x: at[0].x, y: 0.54, r: at[0].r, a0: 135, a1: 405, max: 8000, major: 1000, minor: 500, div: 1000, red, ink: INK, fill: FACE, unit: 'x1000r/min' }, spd: Dial = { x: at[1].x, y: 0.54, r: at[1].r, a0: 125, a1: 415, max: top, major: 20, minor: 10, ink: INK, fill: FACE, unit: 'km/h', num: 0.13, at: 0.7 };
  return { needles: [pin('tacho', rev, INK), pin('speedo', spd, INK)], draw: (g, W, H) => {
    g.fillStyle = BLACK; g.fillRect(0, 0, W, H); dial(g, W, H, rev); dial(g, W, H, spd); T(g, 'D', W * spd.x, H * 0.54 + H * spd.r * 0.66, H * spd.r * 0.2, INK, 'center', 600);
    const x = W * at[2].x, y = H * 0.54, r = H * at[2].r; dot(g, x, y, r * 1.05, FACE);
    for (const [s, lo, hi] of [[-1, 'C', 'H'], [1, 'E', 'F']] as const) { const a = s < 0 ? 180 : 0, px = x + s * r * 0.12; arc(g, px, y, r * 0.72, a - 55, a + 55, INK, r * 0.03); for (const t of [-55, 0, 55]) line(g, [px + Math.cos(rad(a + t)) * r * 0.62, y + Math.sin(rad(a + t)) * r * 0.62, px + Math.cos(rad(a + t)) * r * 0.72, y + Math.sin(rad(a + t)) * r * 0.72], INK, r * 0.03);
      T(g, lo, px + s * r * 0.36, y + r * 0.42, r * 0.15, INK); T(g, hi, px + s * r * 0.36, y - r * 0.42, r * 0.15, s < 0 ? '#ff4a3d' : INK); line(g, [px, y, px + s * r * 0.6, y - s * r * 0.08], INK, r * 0.04); dot(g, px, y, r * 0.07, '#2a2d31'); }
  } };
};
/** Mazda MX-5: a screen of messages on the left, the rev counter largest in the middle, speed on the right; every needle hangs straight down at rest. */
const mx5: Make = (_, at) => {
  const rev: Dial = { x: at[1].x, y: 0.54, r: at[1].r, a0: 90, a1: 360, max: 8000, major: 1000, minor: 500, div: 1000, red: 7500, ink: INK, fill: FACE }, spd: Dial = { x: at[2].x, y: 0.54, r: at[2].r, a0: 90, a1: 360, max: 240, major: 20, minor: 10, every: 2, ink: INK, fill: FACE, num: 0.16, at: 0.66 };
  return { needles: [pin('tacho', rev, INK), pin('speedo', spd, INK)], draw: (g, W, H) => {
    g.fillStyle = BLACK; g.fillRect(0, 0, W, H); dial(g, W, H, rev); dial(g, W, H, spd); T(g, 'x1000r/min', W * rev.x + H * rev.r * 0.42, H * 0.54 + H * rev.r * 0.3, H * rev.r * 0.1, '#9aa0a6'); T(g, 'km/h', W * spd.x + H * spd.r * 0.36, H * 0.54 + H * spd.r * 0.36, H * spd.r * 0.13, '#9aa0a6');
    const x = W * at[0].x, y = H * 0.54, r = H * at[0].r; dot(g, x, y, r * 1.05, '#0b0d10'); T(g, 'D', x, y - r * 0.4, r * 0.3, INK, 'center', 600); T(g, '24°C', x, y + r * 0.02, r * 0.17, '#c2c6ca'); segs(g, x - r * 0.5, y + r * 0.3, r, r * 0.1, 8, 6, INK); T(g, 'E', x - r * 0.62, y + r * 0.35, r * 0.13, INK); T(g, 'F', x + r * 0.62, y + r * 0.35, r * 0.13, INK);
  } };
};
/** Mazda CX-3: one large rev counter with the speed in figures in a window at its lower right, and a small screen in each wing. */
const cx3: Make = (_, at, ar) => {
  const rev: Dial = { x: 0.5, y: 0.54, r: at[0].r, a0: 135, a1: 405, max: 8000, major: 1000, minor: 500, div: 1000, red: 6500, ink: INK, fill: FACE }, wx = 0.5 + (rev.r * 0.4) / ar;
  return { needles: [pin('tacho', rev, INK)], kmh: { x: wx, y: 0.76, h: rev.r * 0.34, colour: INK }, draw: (g, W, H) => {
    g.fillStyle = BLACK; g.fillRect(0, 0, W, H); dial(g, W, H, rev); const r = H * rev.r; T(g, 'x1000r/min', W * 0.5, H * 0.54 - r * 0.36, r * 0.09, '#9aa0a6'); rr(g, W * wx - r * 0.4, H * 0.76 - r * 0.23, r * 0.8, r * 0.46, r * 0.06, '#000', '#6a7076', 2);
    for (const s of [-1, 1]) { const x = W * 0.5 + s * r * 1.85; rr(g, x - r * 0.6, H * 0.3, r * 1.2, H * 0.46, 6, '#0b0d10'); T(g, s < 0 ? 'D' : '24°C', x, H * 0.42, r * 0.22, INK, 'center', 600); segs(g, x - r * 0.45, H * 0.58, r * 0.9, r * 0.09, 8, s < 0 ? 3 : 6, INK); T(g, s < 0 ? 'C        H' : 'E        F', x, H * 0.68, r * 0.11, '#9aa0a6'); }
  } };
};
/** Honda: two round dials with the speed in figures between them. The left one counts revs, or on a hybrid shows power and charge; where a dial is a screen only the outer end of its needle shows, round a disc of trip figures. */
const honda = (o: { accent: string; top: number; power?: boolean; needle: string; screen: [boolean, boolean] }): Make => (_, at) => {
  const L: Dial = o.power ? { x: at[0].x, y: 0.54, r: at[0].r, a0: 150, a1: 390, max: 8000, major: 2000, minor: 500, ink: '#cfd8e0', num: 0 } : { x: at[0].x, y: 0.54, r: at[0].r, a0: 130, a1: 410, max: 8000, major: 1000, minor: 500, div: 1000, red: 6500, ink: INK }, R: Dial = { x: at[1].x, y: 0.54, r: at[1].r, a0: 130, a1: 410, max: o.top, major: 20, minor: 10, ink: INK, num: 0.14, at: 0.68 };
  return { needles: [pin('tacho', L, o.needle, o.screen[0] ? 0.56 : 0), pin('speedo', R, o.needle, o.screen[1] ? 0.56 : 0)], kmh: { x: 0.5, y: 0.26, h: 0.21, colour: INK }, draw: (g, W, H) => {
    g.fillStyle = BLACK; g.fillRect(0, 0, W, H);
    [L, R].forEach((d, i) => { const x = W * d.x, y = H * d.y, r = H * d.r; if (o.screen[i]) arc(g, x, y, r * 1.03, 0, 360, o.accent, r * 0.03); dial(g, W, H, d); if (!o.screen[i]) { T(g, i ? 'km/h' : 'x1000r/min', x, y + r * 0.42, r * (i ? 0.13 : 0.1), '#9aa0a6'); return; }
      dot(g, x, y, r * 0.52, '#0d1014'); arc(g, x, y, r * 0.52, 0, 360, '#2a3038', 2); if (i) { T(g, '252 km', x, y - r * 0.16, r * 0.15, INK); T(g, '7.5 km/l', x, y + r * 0.1, r * 0.13, '#aeb4b9'); T(g, 'km/h', x, y + r * 0.82, r * 0.11, '#9aa0a6'); } else plan(g, x, y, r * 0.62, '#cfd3d6'); });
    if (o.power) { const x = W * L.x, y = H * L.y, r = H * L.r; arc(g, x, y, r * 0.96, 150, 195, '#3aa655', r * 0.06); arc(g, x, y, r * 0.96, 200, 390, '#3d8bff', r * 0.06); T(g, 'POWER', x + r * 0.3, y - r * 0.72, r * 0.11, '#cfd8e0'); T(g, 'CHARGE', x - r * 0.5, y + r * 0.62, r * 0.1, '#cfd8e0'); }
    T(g, 'km/h', W * 0.5, H * 0.42, H * 0.06, '#aeb4b9'); T(g, 'D', W * 0.5, H * 0.6, H * 0.15, o.accent, 'center', 700); segs(g, W * 0.44, H * 0.8, W * 0.12, H * 0.035, 8, 6, INK); T(g, 'E', W * 0.425, H * 0.82, H * 0.05, INK); T(g, 'F', W * 0.575, H * 0.82, H * 0.05, INK);
  } };
};
/** Honda Civic Type R in +R: revs as a bar across the top with the red zone at its end, the speed in figures on the right, a red glow below. */
const typeR: Make = () => ({ kmh: { x: 0.84, y: 0.44, h: 0.22, colour: INK }, revs: { x0: 0.14, x1: 0.74, y: 0.2, h: 0.1, max: 8000, colour: BLACK }, draw: (g, W, H) => {
  g.fillStyle = BLACK; g.fillRect(0, 0, W, H); halo(g, W * 0.5, H * 1.1, H * 0.78, '#e01a10'); const x0 = W * 0.14, x1 = W * 0.74, n = 48;
  for (let i = 0; i < n; i++) { g.fillStyle = i >= n * 0.875 ? '#ff2a1f' : i >= n * 0.75 ? '#ffb020' : '#f2f2f2'; g.fillRect(x0 + ((x1 - x0) * i) / n, H * 0.16, ((x1 - x0) / n) * 0.76, H * 0.08); }
  line(g, [W * 0.07, H * 0.44, x0, H * 0.28, x1, H * 0.28], '#f2f2f2', H * 0.012); g.fillStyle = '#ff2a1f'; g.fillRect(x0 + (x1 - x0) * 0.875, H * 0.265, (x1 - x0) * 0.125, H * 0.03);
  for (let i = 0; i <= 8; i++) T(g, String(i), x0 + ((x1 - x0) * i) / 8, H * 0.36, H * 0.07, i >= 7 ? '#ff4a3d' : INK, 'center', 600); for (let i = 0; i < 9; i++) dot(g, W * (0.3 + i * 0.05), H * 0.07, H * 0.012, '#4a4f55');
  T(g, 'km/h', W * 0.93, H * 0.6, H * 0.055, '#aeb4b9'); g.font = `italic 800 ${Math.round(H * 0.11)}px sans-serif`; g.fillStyle = '#ff2a1f'; g.fillText('+R', W * 0.86, H * 0.2);
  for (const s of [-1, 1]) { const x = W * (0.5 + s * 0.5) - s * H * 0.02; arc(g, x - s * H * 1.2, H * 0.6, H * 1.1, s < 0 ? 200 : -20, s < 0 ? 160 : 20, '#3a3f45', H * 0.03); T(g, s < 0 ? 'H' : 'F', x - s * H * 0.1, H * 0.24, H * 0.055, INK); T(g, s < 0 ? 'C' : 'E', x - s * H * 0.1, H * 0.9, H * 0.055, INK); }
  T(g, '11:50', W * 0.2, H * 0.9, H * 0.06, '#c2c6ca'); T(g, '29°C', W * 0.34, H * 0.9, H * 0.055, '#c2c6ca'); line(g, [W * 0.4, H * 0.62, W * 0.4, H * 0.92], '#6a7076', 2); line(g, [W * 0.62, H * 0.62, W * 0.62, H * 0.92], '#6a7076', 2);
} });
/** Toyota Vios: a rev counter on the screen in the middle, and the speed in large amber-white figures to its right. */
const vios: Make = (glow) => {
  const rev: Dial = { x: 0.4, y: 0.56, r: 0.4, a0: 135, a1: 405, max: 8000, major: 1000, minor: 500, div: 1000, red: 6500, ink: '#d8dde0', ring: '#5a6066', num: 0.18 };
  return { needles: [pin('tacho', rev, '#ff8a3a', 0.3)], kmh: { x: 0.77, y: 0.44, h: 0.38, colour: glow }, draw: (g, W, H) => {
    g.fillStyle = BLACK; g.fillRect(0, 0, W, H); rr(g, W * 0.05, H * 0.22, W * 0.17, H * 0.56, 4, '#0b0d10', '#4a4f55', 2); T(g, 'ECO', W * 0.135, H * 0.34, H * 0.07, '#3aa655', 'center', 700); segs(g, W * 0.07, H * 0.46, W * 0.13, H * 0.05, 6, 4, '#3aa655'); T(g, '18.2 km/l', W * 0.135, H * 0.64, H * 0.06, '#c2c6ca');
    dial(g, W, H, rev); T(g, 'D', W * 0.4, H * 0.56, H * 0.16, INK, 'center', 700); T(g, 'x1000rpm', W * 0.4, H * 0.8, H * 0.045, '#9aa0a6'); T(g, 'km/h', W * 0.9, H * 0.7, H * 0.06, '#c2c6ca'); segs(g, W * 0.66, H * 0.84, W * 0.22, H * 0.04, 8, 6, glow); T(g, 'E', W * 0.645, H * 0.86, H * 0.05, glow); T(g, 'F', W * 0.895, H * 0.86, H * 0.05, glow);
  } };
};
/** Nissan Almera: a screen on the left that draws a rev counter with the trip figures under it, and a real speedometer on the right. */
const almera: Make = (_, at) => {
  const rev: Dial = { x: at[0].x, y: 0.5, r: at[0].r * 0.78, a0: 135, a1: 405, max: 8000, major: 1000, minor: 500, div: 1000, red: 6000, ink: '#cfe2f2', ring: '#3d6f9a' }, spd: Dial = { x: at[1].x, y: 0.54, r: at[1].r, a0: 125, a1: 415, max: 220, major: 20, minor: 10, ink: INK, num: 0.14, at: 0.68, unit: 'km/h' };
  return { needles: [pin('tacho', rev, '#8fd0ff', 0.25), pin('speedo', spd, INK)], draw: (g, W, H) => {
    g.fillStyle = BLACK; g.fillRect(0, 0, W, H); const x = W * at[0].x, r = H * at[0].r; rr(g, x - r * 1.2, H * 0.08, r * 2.4, H * 0.86, r * 0.3, '#07121c', '#22364a', 2); dial(g, W, H, rev); T(g, 'D', x, H * 0.5, r * 0.3, INK, 'center', 700); T(g, '512 km', x - r * 0.6, H * 0.88, r * 0.14, '#9fb6c9'); T(g, '32°C', x + r * 0.6, H * 0.88, r * 0.14, '#9fb6c9'); dial(g, W, H, spd);
  } };
};
/** Perodua Ativa: revs as a blue arc with a pointer on the screen at the left, the speed in large white figures on an amber-lit panel at the right, warning lamps round it. */
const ativa: Make = (glow) => {
  const rev: Dial = { x: 0.3, y: 1.15, r: 0.95, a0: 215, a1: 325, max: 8000, major: 1000, minor: 500, div: 1000, red: 6500, ink: '#bcd3ea', ring: '#2f7fd6', num: 0.085, at: 0.76 };
  return { needles: [pin('tacho', rev, '#eaf4ff', 0.84, 1)], kmh: { x: 0.77, y: 0.46, h: 0.4, colour: '#fff6ea' }, draw: (g, W, H) => {
    g.fillStyle = BLACK; g.fillRect(0, 0, W, H); rr(g, W * 0.04, H * 0.1, W * 0.5, H * 0.8, 6, '#060a10'); rr(g, W * 0.58, H * 0.1, W * 0.38, H * 0.8, 6, '#170b05'); halo(g, W * 0.77, H * 0.1, H * 0.5, 'rgba(255,106,58,.35)'); dial(g, W, H, rev);
    T(g, 'D', W * 0.3, H * 0.66, H * 0.16, INK, 'center', 700); T(g, 'x1000rpm', W * 0.3, H * 0.82, H * 0.045, '#8fa3b8'); T(g, 'km/h', W * 0.91, H * 0.7, H * 0.06, '#fff6ea'); segs(g, W * 0.68, H * 0.82, W * 0.2, H * 0.035, 8, 5, '#fff6ea'); T(g, 'E', W * 0.665, H * 0.84, H * 0.05, '#fff6ea'); T(g, 'F', W * 0.895, H * 0.84, H * 0.05, '#fff6ea');
    ['#ffb020', '#3aa655', '#ff2a1f', glow, '#ffb020', '#3aa655'].forEach((c, i) => dot(g, W * (i < 3 ? 0.61 : 0.935), H * (0.24 + (i % 3) * 0.12), H * 0.022, c));
  } };
};
/** Proton S70: no dials. The speed in figures over a view of the road ahead, with tyre pressures and the car in cards either side. */
const s70: Make = (glow) => ({ kmh: { x: 0.5, y: 0.2, h: 0.23, colour: '#fff' }, draw: (g, W, H) => {
  shade(g, W, H, '#0c2c4e', '#040a14'); poly(g, [W * 0.46, H * 0.4, W * 0.54, H * 0.4, W * 0.66, H * 0.92, W * 0.34, H * 0.92], '#10375c'); for (const s of [-1, 1]) line(g, [W * (0.5 + s * 0.04), H * 0.4, W * (0.5 + s * 0.16), H * 0.92], '#9fc3e6', 2); rear(g, W * 0.5, H * 0.72, H * 0.2, '#e3e8ed');
  for (const s of [-1, 1]) { const x = W * (0.5 + s * 0.33); rr(g, x - W * 0.11, H * 0.16, W * 0.22, H * 0.66, H * 0.04, 'rgba(255,255,255,.07)', '#2f6ea8', 2); plan(g, x, H * 0.52, H * 0.42, '#e3e8ed'); if (s < 0) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T(g, '2.7', x + dx * W * 0.075, H * (0.52 + dy * 0.16), H * 0.06, '#fff'); T(g, s < 0 ? 'Tyre Pressure' : 'Doors', x, H * 0.23, H * 0.05, '#bcd3ea'); }
  'PRND'.split('').forEach((c, i) => T(g, c, W * 0.965, H * (0.32 + i * 0.13), H * 0.07, c === 'D' ? glow : '#6f8fb0', 'center', 700)); T(g, '10:43', W * 0.36, H * 0.08, H * 0.055, '#bcd3ea'); T(g, '23°C', W * 0.64, H * 0.08, H * 0.055, '#bcd3ea'); T(g, '590 km', W * 0.62, H * 0.92, H * 0.06, '#fff'); T(g, '0.0 x1000rpm', W * 0.4, H * 0.92, H * 0.05, '#bcd3ea');
} });
/** Proton X70: two rings lit in blue, speed on the left with its figures inside, revs on the right. */
const x70: Make = (glow) => {
  const spd: Dial = { x: 0.2, y: 0.54, r: 0.42, a0: 135, a1: 405, max: 220, major: 20, minor: 10, every: 2, ink: '#dbe8f5', ring: glow, num: 0.14, at: 0.7 }, rev: Dial = { x: 0.8, y: 0.54, r: 0.42, a0: 135, a1: 405, max: 8000, major: 1000, minor: 500, div: 1000, red: 6500, ink: '#dbe8f5', ring: glow, num: 0.16, at: 0.7 };
  return { needles: [pin('speedo', spd, '#fff', 0.6, 1), pin('tacho', rev, '#fff', 0.6, 1)], kmh: { x: 0.2, y: 0.5, h: 0.2, colour: '#fff' }, draw: (g, W, H) => {
    shade(g, W, H, '#07162b', '#02060c'); for (const d of [spd, rev]) { halo(g, W * d.x, H * d.y, H * 0.5, 'rgba(90,168,255,.18)'); dial(g, W, H, d); dot(g, W * d.x, H * d.y, H * d.r * 0.56, '#050b14'); }
    T(g, 'km/h', W * 0.2, H * 0.68, H * 0.05, '#9fb6c9'); T(g, 'D', W * 0.8, H * 0.52, H * 0.22, '#fff', 'center', 700); T(g, 'x1000rpm', W * 0.8, H * 0.68, H * 0.045, '#9fb6c9');
    poly(g, [W * 0.47, H * 0.3, W * 0.53, H * 0.3, W * 0.6, H * 0.78, W * 0.4, H * 0.78], '#0c2440'); rear(g, W * 0.5, H * 0.6, H * 0.17, '#e3e8ed'); T(g, '11:06', W * 0.5, H * 0.12, H * 0.06, '#dbe8f5'); T(g, '396 km', W * 0.5, H * 0.9, H * 0.06, '#dbe8f5');
  } };
};
/** Proton X50: a slim screen on the column. Speed in figures at the left, the car in the middle, its status at the right. */
const x50: Make = (glow) => ({ kmh: { x: 0.16, y: 0.4, h: 0.3, colour: '#fff' }, draw: (g, W, H) => {
  g.fillStyle = '#0a0c10'; g.fillRect(0, 0, W, H); T(g, 'km/h', W * 0.16, H * 0.62, H * 0.055, '#aeb4b9'); segs(g, W * 0.08, H * 0.7, W * 0.16, H * 0.025, 12, 2, glow); T(g, '12:59', W * 0.08, H * 0.1, H * 0.055, '#c2c6ca'); T(g, '28°C', W * 0.92, H * 0.1, H * 0.055, '#c2c6ca');
  side(g, W * 0.48, H * 0.72, W * 0.24, '#e8ecef', 0.55); T(g, 'Vehicle Status', W * 0.7, H * 0.26, H * 0.07, '#fff', 'left'); for (let i = 0; i < 3; i++) { T(g, ['Fuel use', 'Range', 'ODO'][i], W * 0.7, H * (0.42 + i * 0.13), H * 0.05, '#aeb4b9', 'left'); T(g, ['6.8 L/100km', '396 km', '2595 km'][i], W * 0.95, H * (0.42 + i * 0.13), H * 0.05, '#fff', 'right'); }
  T(g, 'D', W * 0.7, H * 0.88, H * 0.09, '#fff', 'left', 700); T(g, 'Adaptive', W * 0.76, H * 0.88, H * 0.05, '#aeb4b9', 'left'); segs(g, W * 0.06, H * 0.88, W * 0.12, H * 0.03, 8, 6, glow);
} });
/** BMW: two angular half-rings facing each other, speed rising clockwise on the left and revs anticlockwise on the right, each with a short bright pointer; speed in figures inside the left one. */
const bmw: Make = (glow, _, ar) => {
  const spd: Dial = { x: 0.2, y: 0.52, r: 0.4, a0: 110, a1: 290, max: 260, major: 20, minor: 10, every: 2, ink: '#dfe6ee', num: 0.13, at: 0.7 }, rev: Dial = { x: 0.8, y: 0.52, r: 0.4, a0: 70, a1: -110, max: 7000, major: 1000, minor: 500, div: 1000, red: 6000, ink: '#dfe6ee', num: 0.15, at: 0.7 };
  return { needles: [pin('speedo', spd, glow, 0.78, 1.04), pin('tacho', rev, glow, 0.78, 1.04)], kmh: { x: 0.2 + 0.1 / ar, y: 0.52, h: 0.22, colour: '#fff' }, draw: (g, W, H) => {
    shade(g, W, H, '#04060a', '#0a1830'); halo(g, W * 0.5, H * 0.5, H * 0.7, 'rgba(60,110,200,.22)');
    for (const d of [spd, rev]) { const p: number[] = []; for (let i = 0; i <= 4; i++) { const a = rad(d.a0 + ((d.a1 - d.a0) * i) / 4); p.push(W * d.x + Math.cos(a) * H * d.r * 1.13, H * d.y + Math.sin(a) * H * d.r * 1.13); } line(g, p, '#22344f', H * 0.05); line(g, p, '#8fb4e6', H * 0.012); dial(g, W, H, d); }
    T(g, 'km/h', W * (0.2 + 0.1 / ar), H * 0.7, H * 0.05, '#aeb9c6'); T(g, 'D', W * (0.8 - 0.1 / ar), H * 0.5, H * 0.2, '#fff', 'center', 600); T(g, 'x1000 1/min', W * (0.8 - 0.1 / ar), H * 0.7, H * 0.045, '#aeb9c6');
    for (const [a, b, c, d] of [[0.4, 0.3, 0.6, 0.56], [0.44, 0.7, 0.58, 0.24], [0.38, 0.5, 0.62, 0.4]]) line(g, [W * a, H * b, W * c, H * d], '#1d3558', H * 0.02); glyph(g, 'nav', W * 0.5, H * 0.46, H * 0.1, '#6fb0ff');
    line(g, [W * 0.3, H * 0.86, W * 0.7, H * 0.86], '#3a4a60', 2); T(g, '69 km', W * 0.34, H * 0.93, H * 0.05, '#dfe6ee'); T(g, '13:40', W * 0.5, H * 0.93, H * 0.05, '#dfe6ee'); T(g, '+24.5 °C', W * 0.66, H * 0.93, H * 0.05, '#dfe6ee');
  } };
};
/** Jetour T2: a pale screen. One large speedometer with its figures repeated in the middle, the chassis in a circle to its left and the radio in one to its right. */
const jetourT2: Make = () => {
  const spd: Dial = { x: 0.5, y: 0.56, r: 0.46, a0: 140, a1: 400, max: 220, major: 20, minor: 10, red: 200, ink: '#2b3138', ring: '#aab2b9', num: 0.13, at: 0.7 };
  return { needles: [pin('speedo', spd, '#5a646d', 0.5, 0.95)], kmh: { x: 0.5, y: 0.52, h: 0.2, colour: '#1c2126' }, draw: (g, W, H) => {
    shade(g, W, H, '#f3f5f6', '#dde2e5'); dial(g, W, H, spd); dot(g, W * 0.5, H * 0.56, H * 0.2, '#f6f7f8'); T(g, 'km/h', W * 0.5, H * 0.68, H * 0.045, '#5a646d');
    for (const s of [-1, 1]) { const x = W * (0.5 + s * 0.33); arc(g, x, H * 0.52, H * 0.3, 0, 360, '#c3cad0', 3); if (s < 0) { rr(g, x - H * 0.2, H * 0.47, H * 0.4, H * 0.1, 4, '#9aa3ab'); rr(g, x - H * 0.08, H * 0.485, H * 0.18, H * 0.07, 3, '#3aa655'); for (const d of [-0.17, 0.17]) for (const e of [0.44, 0.6]) dot(g, x + H * d, H * e, H * 0.035, '#3a4047'); } else { glyph(g, 'radio', x, H * 0.46, H * 0.2, '#5a646d'); T(g, 'AM 1215 kHz', x, H * 0.66, H * 0.05, '#2b3138'); } }
    T(g, 'READY', W * 0.26, H * 0.09, H * 0.055, '#2f9a4a', 'center', 700); T(g, '5:27 PM', W * 0.42, H * 0.09, H * 0.05, '#2b3138'); T(g, 'D', W * 0.34, H * 0.09, H * 0.07, '#2b3138', 'center', 700); T(g, 'ECO', W * 0.62, H * 0.09, H * 0.05, '#2b3138'); T(g, 'HEV', W * 0.76, H * 0.09, H * 0.05, '#2b3138');
    segs(g, W * 0.06, H * 0.9, W * 0.12, H * 0.03, 8, 6, '#2f9a4a'); T(g, 'ODO 14822 km', W * 0.5, H * 0.93, H * 0.045, '#2b3138');
  } };
};
/** Jetour T1: a dark screen on the column. Speed in figures in the middle, between an arc of speed on the left and an arc of revs on the right, each with a pointer. Laid out by guesswork in the T2's style. */
const jetourT1: Make = (glow) => {
  const spd: Dial = { x: 0.3, y: 0.52, r: 0.42, a0: 120, a1: 240, max: 220, major: 20, minor: 10, every: 2, ink: '#d5e6f2', ring: glow, num: 0.13, at: 0.72 }, rev: Dial = { x: 0.7, y: 0.52, r: 0.42, a0: 60, a1: -60, max: 8000, major: 1000, minor: 500, every: 2, div: 1000, red: 6500, ink: '#d5e6f2', ring: glow, num: 0.14, at: 0.72 };
  return { needles: [pin('speedo', spd, '#fff', 0.8, 1.02), pin('tacho', rev, '#fff', 0.8, 1.02)], kmh: { x: 0.5, y: 0.44, h: 0.3, colour: '#fff' }, draw: (g, W, H) => {
    shade(g, W, H, '#0a1118', '#04070a'); halo(g, W * 0.5, H * 0.5, H * 0.6, 'rgba(127,208,255,.14)'); dial(g, W, H, spd); dial(g, W, H, rev); T(g, 'km/h', W * 0.5, H * 0.66, H * 0.055, '#9fb6c9'); T(g, 'D', W * 0.5, H * 0.84, H * 0.11, glow, 'center', 700);
    T(g, '5:27 PM', W * 0.12, H * 0.1, H * 0.05, '#9fb6c9'); T(g, '29°C', W * 0.88, H * 0.1, H * 0.05, '#9fb6c9'); segs(g, W * 0.06, H * 0.9, W * 0.12, H * 0.03, 8, 6, glow); T(g, 'x1000rpm', W * 0.86, H * 0.91, H * 0.045, '#9fb6c9');
  } };
};
/** Toyota GR Yaris: a red-ringed rev counter round a square that holds the gear, the speed in figures above it, the turbo's boost in a box on the left and the split of drive between the axles in one on the right. */
const yaris: Make = () => {
  const rev: Dial = { x: 0.5, y: 0.55, r: 0.43, a0: 135, a1: 405, max: 8000, major: 1000, minor: 500, div: 1000, red: 7000, ink: '#f2f2f2', ring: RED, num: 0.13, at: 0.74 };
  return { needles: [pin('tacho', rev, '#fff', 0.74, 1)], kmh: { x: 0.5, y: 0.4, h: 0.1, colour: '#fff' }, draw: (g, W, H) => {
    g.fillStyle = '#0a0a0b'; g.fillRect(0, 0, W, H); for (const s of [-1, 1]) { const x = W * (0.5 + s * 0.33); rr(g, x - W * 0.1, H * 0.2, W * 0.2, H * 0.56, 4, '#0e0f10', '#6b7075', 2);
      if (s < 0) { arc(g, x, H * 0.5, H * 0.17, 150, 390, '#f2f2f2', 3); line(g, [x, H * 0.5, x - H * 0.1, H * 0.42], RED, 4); dot(g, x, H * 0.5, H * 0.02, '#f2f2f2'); T(g, 'BOOST', x, H * 0.27, H * 0.045, '#aeb4b9'); }
      else { for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rr(g, x + dx * H * 0.16 - H * 0.035, H * (0.48 + dy * 0.13) - H * 0.06, H * 0.07, H * 0.12, 3, '#f2f2f2'); line(g, [x, H * 0.35, x, H * 0.61], '#aeb4b9', 3); for (const dy of [-0.13, 0.13]) line(g, [x - H * 0.13, H * (0.48 + dy), x + H * 0.13, H * (0.48 + dy)], '#aeb4b9', 3); T(g, '4WD', x, H * 0.27, H * 0.045, '#aeb4b9'); } }
    dial(g, W, H, rev); const r = H * rev.r; rr(g, W * 0.5 - r * 0.32, H * 0.55 - r * 0.2, r * 0.64, r * 0.62, 3, '#0a0a0b', '#f2f2f2', 3); T(g, 'D', W * 0.5, H * 0.55 + r * 0.12, r * 0.42, '#fff', 'center', 700);
    T(g, '34°C', W * 0.17, H * 0.1, H * 0.05, '#c2c6ca'); T(g, '14:28', W * 0.83, H * 0.1, H * 0.05, '#c2c6ca'); segs(g, W * 0.1, H * 0.88, W * 0.14, H * 0.03, 8, 6, '#f2f2f2'); T(g, '377 km', W * 0.83, H * 0.9, H * 0.05, '#c2c6ca');
  } };
};
/** Toyota GR Supra: one rev counter, its figures on a dark band that starts at six o'clock and runs round the left to one o'clock, a red needle, the gear in the middle and the speed in figures to the left. */
const supra: Make = (glow) => {
  const rev: Dial = { x: 0.5, y: 0.52, r: 0.33, a0: 90, a1: 310, max: 7000, major: 1000, minor: 500, div: 1000, red: 6500, ink: '#f4f4f4', ring: glow, num: 0.26, at: 1.2 };
  return { needles: [pin('tacho', rev, glow, 0.3, 0.98)], kmh: { x: 0.2, y: 0.5, h: 0.2, colour: '#fff' }, draw: (g, W, H) => {
    shade(g, W, H, '#0b0d12', '#050608'); const x = W * 0.5, y = H * 0.52, r = H * rev.r; arc(g, x, y, r * 1.2, 82, 318, '#1b1e23', r * 0.34); dial(g, W, H, rev); T(g, 'D', x, y, r * 0.44, '#fff', 'center', 700); T(g, 'SPORT', x + r * 0.5, y + r * 0.3, r * 0.14, '#c2c6ca');
    T(g, 'km/h', W * 0.275, H * 0.58, H * 0.05, '#aeb4b9'); T(g, '20:54', W * 0.68, H * 0.22, H * 0.055, '#dfe3e6', 'left'); T(g, '+32.5 °C', W * 0.79, H * 0.22, H * 0.055, '#dfe3e6', 'left'); line(g, [W * 0.63, H * 0.72, W * 0.88, H * 0.72], '#4a4f55', 2); T(g, 'TRIP 178.5 km', W * 0.64, H * 0.8, H * 0.05, '#dfe3e6', 'left');
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { g.fillStyle = i < 2 ? '#5a6066' : '#c9ced2'; g.fillRect(W * (0.5 + s * 0.44) - W * 0.035, H * (0.38 + i * 0.07), W * 0.07 - i * W * 0.004, H * 0.035); }
  } };
};
/** The instruments of every cockpit that has any, by cockpit key. */
/** Volkswagen Arteon, Digital Cockpit Pro: revs on the left and speed on the right as fine white scales in thin blue rings, each with a readout in its middle, and the speed in figures over the car between them. */
const vw: Make = (glow, at) => {
  const rev: Dial = { x: at[0].x, y: 0.53, r: at[0].r, a0: 135, a1: 405, max: 8000, major: 1000, minor: 500, div: 1000, red: 6500, ink: INK, ring: glow, num: 0.17, at: 0.7 }, spd: Dial = { x: at[1].x, y: 0.53, r: at[1].r, a0: 135, a1: 405, max: 280, major: 20, minor: 10, every: 2, ink: INK, ring: glow, num: 0.13, at: 0.7 };
  return { needles: [pin('tacho', rev, '#f2f6fa', 0.52), pin('speedo', spd, '#f2f6fa', 0.52)], kmh: { x: 0.5, y: 0.27, h: 0.2, colour: INK }, draw: (g, W, H) => {
    shade(g, W, H, '#04060a', '#0a1626'); halo(g, W * 0.5, H * 0.75, H * 0.6, 'rgba(60,130,220,.2)');
    for (const d of [rev, spd]) { const x = W * d.x, y = H * d.y, r = H * d.r; dial(g, W, H, d); dot(g, x, y, r * 0.5, '#0a1018'); arc(g, x, y, r * 0.5, 0, 360, glow, 2); }
    T(g, 'D', W * rev.x, H * 0.5, H * 0.2, '#fff', 'center', 600); T(g, '1/min x 1000', W * rev.x, H * 0.65, H * 0.035, '#aeb9c6'); T(g, '520 km', W * spd.x, H * 0.48, H * 0.065, INK); T(g, '8.1 l/100 km', W * spd.x, H * 0.59, H * 0.045, '#aeb9c6');
    T(g, 'km/h', W * 0.5, H * 0.42, H * 0.05, '#aeb9c6'); plan(g, W * 0.5, H * 0.67, H * 0.3, '#cfd3d6'); for (const s of [-1, 1]) line(g, [W * 0.5 + s * H * 0.14, H * 0.5, W * 0.5 + s * H * 0.2, H * 0.84], glow, 2);
    T(g, '13:40', W * 0.44, H * 0.94, H * 0.05, INK); T(g, '24.5 °C', W * 0.56, H * 0.94, H * 0.05, INK);
  } };
};
/** Proton Saga MC3: a pale blue screen. A bowl-shaped panel with revs on an arc up its left edge, the speed in figures at the right, the car in the middle, and temperature, gear and fuel in a bar along the bottom. */
const saga: Make = (glow) => {
  const rev: Dial = { x: 0.4, y: 0.47, r: 0.4, a0: 125, a1: 235, max: 8000, major: 1000, minor: 500, every: 2, div: 1000, red: 6500, ink: '#f2f7fc', ring: glow, num: 0.13, at: 0.74 };
  return { needles: [pin('tacho', rev, '#ffffff', 0.8, 1.03)], kmh: { x: 0.75, y: 0.42, h: 0.26, colour: '#fff' }, draw: (g, W, H) => {
    shade(g, W, H, '#7fa9dc', '#2c5596'); poly(g, [W * 0.05, H * 0.16, W * 0.31, H * 0.16, W * 0.38, H * 0.3, W * 0.62, H * 0.3, W * 0.69, H * 0.16, W * 0.95, H * 0.16, W * 0.87, H * 0.76, W * 0.13, H * 0.76], 'rgba(255,255,255,.14)');
    dial(g, W, H, rev); T(g, 'x1000rpm', W * 0.27, H * 0.6, H * 0.045, '#dbe8f5'); T(g, 'km/h', W * 0.75, H * 0.62, H * 0.05, '#dbe8f5'); side(g, W * 0.5, H * 0.7, W * 0.17, '#f4f7fa', 0.4); T(g, '13:00', W * 0.5, H * 0.09, H * 0.06, '#fff');
    g.fillStyle = 'rgba(8,24,56,.55)'; g.fillRect(0, H * 0.82, W, H * 0.18); T(g, 'D', W * 0.5, H * 0.91, H * 0.11, '#fff', 'center', 700);
    T(g, 'C', W * 0.06, H * 0.91, H * 0.05, '#fff'); segs(g, W * 0.085, H * 0.895, W * 0.16, H * 0.03, 8, 4, '#fff'); T(g, 'H', W * 0.265, H * 0.91, H * 0.05, '#fff'); T(g, 'E', W * 0.64, H * 0.91, H * 0.05, '#fff'); segs(g, W * 0.665, H * 0.895, W * 0.16, H * 0.03, 8, 6, '#fff'); T(g, 'F', W * 0.845, H * 0.91, H * 0.05, '#fff'); T(g, '404km', W * 0.92, H * 0.91, H * 0.045, '#dbe8f5');
  } };
};
export const CLUSTER: Record<string, Make> = {
  s70, 'mazda3-sedan': mazda(260, 6500), 'mazda3-hatch': mazda(260, 6500), cx5: mazda(240, 6300), cx3, mx5,
  'civic-rs': honda({ accent: RED, top: 240, needle: '#ff5a4a', screen: [true, true] }), 'civic-ehev': honda({ accent: '#3d8bff', top: 240, power: true, needle: '#cfe6ff', screen: [true, true] }), 'civic-type-r': typeR,
  city: honda({ accent: RED, top: 220, needle: '#ff6a2a', screen: [false, false] }), hrv: honda({ accent: '#8fb4d9', top: 220, power: true, needle: '#ff6a2a', screen: [true, false] }),
  vios, almera, ativa, x70, x50, bmw330i: bmw, 'jetour-t1': jetourT1, 'jetour-t2': jetourT2, 'gr-yaris': yaris, supra,
  arteon: vw, saga,
};

export const PALETTE = ['#7a4fd6', '#2f9a5a', '#2f6fd6', '#d6622f', '#d6a52f', '#2fa8c6', '#c63f6f'];
/** Honda: a grid of tiles, a row of shortcuts along the bottom, and a strip of keys down the driver's side. look: the Type R's striped tiles, the Civic's plain ones, or the City's small squares over a red line. */
const hondaTiles = (look: 'r' | 'civic' | 'city'): Draw => (g, W, H) => {
  g.fillStyle = '#060708'; g.fillRect(0, 0, W, H); T(g, '11:51', W * 0.05, H * 0.09, H * 0.085, '#fff', 'left'); T(g, look === 'city' ? 'All Source' : 'Audio  |  No Title', W * 0.45, H * 0.09, H * 0.05, '#c9ced2');
  const names = ['All Apps', 'Trip', 'Phone', 'FM', 'Bluetooth', 'Phone Link', 'Navigation', 'USB'], icons = ['grid', 'gear', 'phone', 'radio', 'note', 'play', 'nav', 'cam'], stripe = ['#f2b21a', RED, '#3aa655', '#3d8bff'];
  for (let i = 0; i < 8; i++) { const w = W * 0.15, h = H * 0.27, x = W * (0.1 + (i % 4) * 0.175), y = H * (0.2 + (i >> 2) * 0.32);
    if (look === 'city') { rr(g, x + w * 0.2, y, w * 0.6, w * 0.6, 4, '#24272b'); glyph(g, icons[i], x + w / 2, y + w * 0.3, w * 0.34, '#d5dade'); T(g, names[i], x + w / 2, y + h * 0.9, H * 0.045, '#c9ced2'); continue; }
    rr(g, x, y, w, h, H * 0.015, look === 'r' ? '#555a60' : '#25282c'); if (look === 'r') { g.fillStyle = stripe[(i + (i >> 2)) % 4]; g.fillRect(x, y, w, h * 0.06); } glyph(g, icons[i], x + w / 2, y + h * 0.42, h * 0.42); T(g, names[i], x + w / 2, y + h * 0.84, H * 0.045); }
  for (let i = 0; i < 4; i++) glyph(g, ['home', 'gear', 'grid', 'user'][i], W * 0.92, H * (0.24 + i * 0.17), H * 0.07, '#c9ced2'); line(g, [W * 0.85, H * 0.14, W * 0.85, H * 0.86], '#2a2d31', 2);
  if (look === 'city') { g.fillStyle = RED; g.fillRect(W * 0.1, H * 0.95, W * 0.66, H * 0.012); } else ['Display', 'Trip', 'Audio', 'FM', 'Phone'].forEach((s, i) => T(g, s, W * (0.14 + i * 0.16), H * 0.93, H * 0.04, '#aeb4b9'));
};
/** Honda HR-V: a large clock on a blue screen over a row of shortcuts. */
const hondaClock: Draw = (g, W, H) => {
  shade(g, W, H, '#0b2f66', '#020a1e'); halo(g, W * 0.3, H * 0.4, H * 0.7, 'rgba(60,140,255,.3)'); T(g, 'Home', W * 0.05, H * 0.08, H * 0.055, '#fff', 'left'); T(g, '10:56', W * 0.5, H * 0.38, H * 0.26, '#fff', 'center', 300); T(g, 'Friday', W * 0.5, H * 0.6, H * 0.075, '#dfe9f2');
  ['radio', 'note', 'play', 'phone', 'grid', 'gear'].forEach((k, i) => { glyph(g, k, W * (0.12 + i * 0.152), H * 0.82, H * 0.07, i === 5 ? '#3aa655' : '#fff'); T(g, ['Radio', 'USB', 'Bluetooth', 'Phone', 'Apps', 'Settings'][i], W * (0.12 + i * 0.152), H * 0.92, H * 0.036, '#dfe9f2'); });
};
/** Mazda: a short list on a black screen, the chosen line larger, and the time. */
const mazdaList: Draw = (g, W, H) => {
  g.fillStyle = '#030304'; g.fillRect(0, 0, W, H); arc(g, W * 0.2, H * 0.5, H * 0.46, 0, 360, '#26292d', 2); arc(g, W * 1.1, H * 0.5, H * 0.6, 130, 230, '#26292d', 2);
  ['Information', 'Entertainment', 'Communication', 'Navigation', 'Settings'].forEach((s, i) => { const on = i === 2, y = H * (0.19 + i * 0.155), x = W * 0.16; if (on) rr(g, x - H * 0.065, y - H * 0.06, H * 0.13, H * 0.12, 3, '#f2f2f2'); glyph(g, ['user', 'note', 'phone', 'nav', 'gear'][i], x, y, H * (on ? 0.085 : 0.07), on ? '#111' : '#d5d8db'); T(g, s, x + H * 0.11, y, H * (on ? 0.095 : 0.068), on ? '#fff' : '#c2c6ca', 'left'); });
  T(g, '2:24', W * 0.78, H * 0.5, H * 0.085, '#fff'); glyph(g, 'nav', W * 0.92, H * 0.32, H * 0.06, '#c2c6ca'); glyph(g, 'play', W * 0.92, H * 0.68, H * 0.06, '#c2c6ca');
};
/** Mazda's earlier screen: round icons on a curve, the chosen one lit in red with its name under it. */
const mazdaWheel: Draw = (g, W, H) => {
  g.fillStyle = '#050506'; g.fillRect(0, 0, W, H); halo(g, W * 0.5, H * 1.15, H * 0.9, '#5a0a10'); T(g, '12:13', W * 0.9, H * 0.08, H * 0.07, '#fff');
  for (let i = -2; i <= 2; i++) { const x = W * (0.5 + i * 0.2), y = H * (0.4 + i * i * 0.05), r = H * (i ? 0.1 : 0.15); if (!i) halo(g, x, y, r * 1.8, 'rgba(255,40,30,.7)'); dot(g, x, y, r, i ? '#15171a' : RED); arc(g, x, y, r, 0, 360, '#b9bec3', H * 0.012); glyph(g, ['gear', 'note', 'phone', 'user', 'nav'][i + 2], x, y, r * 1.1); }
  g.strokeStyle = '#b9bec3'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, H * 0.82); g.quadraticCurveTo(W * 0.5, H * 0.58, W, H * 0.82); g.stroke(); T(g, 'Communication', W * 0.5, H * 0.8, H * 0.08, '#fff');
};
/** BMW: a grid of small coloured tiles on deep blue, three sections down the driver's far side, and the temperatures either side of a row of shortcuts along the bottom. */
const bmwMenu: Draw = (g, W, H) => {
  shade(g, W, H, '#0b1130', '#1c1438'); halo(g, W * 0.8, H * 0.2, H * 0.9, 'rgba(80,90,220,.25)'); T(g, 'MENU', W * 0.12, H * 0.07, H * 0.05, '#ff8a3a', 'left', 600); T(g, '13:40', W * 0.95, H * 0.07, H * 0.05, '#fff', 'right');
  ['grid', 'note', 'cam'].forEach((k, i) => { glyph(g, k, W * 0.05, H * (0.2 + i * 0.2), H * 0.055, i ? '#c9d2e6' : '#ff8a3a'); T(g, ['All apps', 'Media', 'Vehicle'][i], W * 0.05, H * (0.27 + i * 0.2), H * 0.03, i ? '#c9d2e6' : '#ff8a3a'); });
  const icons = ['gear', 'radio', 'cam', 'nav', 'user', 'phone', 'nav', 'grid', 'play', 'note', 'fan', 'radio', 'gear', 'phone', 'cam', 'cloud', 'radio', 'gear'];
  for (let i = 0; i < 18; i++) { const x = W * (0.16 + (i % 6) * 0.125), y = H * (0.2 + Math.floor(i / 6) * 0.2), s = H * 0.085, on = i === 9; if (on) rr(g, x - s * 1.05, y - s * 0.95, s * 2.1, s * 2.5, 4, '#b5536a', '#ffd0b0', 2); rr(g, x - s / 2, y - s / 2, s, s, s * 0.18, PALETTE[(i * 3) % 7]); glyph(g, icons[i], x, y, s * 0.6); g.globalAlpha = 0.85; g.fillStyle = '#fff'; g.fillRect(x - s * 0.5, y + s * 0.85, s, s * 0.14); g.globalAlpha = 1; }
  for (const x of [0.12, 0.86]) { T(g, '−   22.0°   +', W * x, H * 0.9, H * 0.055, '#fff'); const k = g.createLinearGradient(W * (x - 0.08), 0, W * (x + 0.08), 0); k.addColorStop(0, '#3d7bff'); k.addColorStop(1, '#ff3b30'); g.fillStyle = k; g.fillRect(W * (x - 0.08), H * 0.955, W * 0.16, H * 0.012); }
  ['note', 'nav', 'fan', 'home', 'grid', 'phone'].forEach((k, i) => glyph(g, k, W * (0.35 + i * 0.06), H * 0.9, H * 0.05, '#fff'));
};
/** Toyota GR Supra: three tall tiles, the chosen one edged in orange and the map drawn in orange. */
const supraTiles: Draw = (g, W, H) => {
  g.fillStyle = '#0c0e11'; g.fillRect(0, 0, W, H); T(g, '95.8 MHz', W * 0.74, H * 0.08, H * 0.05, '#c9ced2'); T(g, '21:07', W * 0.93, H * 0.08, H * 0.05, '#fff');
  for (let i = 0; i < 3; i++) { const x = W * (0.05 + i * 0.3), y = H * 0.18, w = W * 0.27, h = H * 0.7; rr(g, x, y, w, h, H * 0.02, i === 2 ? '#8a2412' : '#1a1d21', i ? undefined : '#ff5a2a', 3); T(g, ['Media/Radio', 'Communication', 'Navigation'][i], x + w * 0.08, y + h * 0.1, H * 0.05, '#fff', 'left');
    if (i === 2) { for (const [a, b, c, d] of [[0.1, 0.8, 0.9, 0.35], [0.3, 0.25, 0.75, 0.95], [0.05, 0.5, 0.6, 0.3], [0.5, 0.55, 0.95, 0.75]]) line(g, [x + w * a, y + h * b, x + w * c, y + h * d], '#ff8a4a', 3); arc(g, x + w * 0.52, y + h * 0.62, H * 0.03, 0, 360, '#fff', 3); continue; }
    dot(g, x + w / 2, y + h * 0.66, H * 0.11, '#8d9297'); glyph(g, i ? 'phone' : 'note', x + w / 2, y + h * 0.66, H * 0.12); T(g, i ? '17 February' : '95.8 MHz', x + w / 2, y + h * 0.3, H * 0.055, '#fff'); }
  glyph(g, 'play', W * 0.965, H * 0.53, H * 0.05, '#c9ced2');
};
/** Tesla: everything on one pale screen. On the driver's side, the right, the speed in figures over the car in its lane; the map fills the rest; a row of icons along the bottom. */
const tesla = (tall: boolean): Face => ({ kmh: { x: 0.8, y: 0.17, h: 0.17, colour: '#16181b' }, draw: (g, W, H) => {
  g.fillStyle = '#f6f7f8'; g.fillRect(0, 0, W, H); g.fillStyle = '#e4e8eb'; g.fillRect(0, 0, W * 0.62, H * 0.88); rr(g, W * 0.08, H * 0.5, W * 0.16, H * 0.2, 8, '#cfe3cf'); rr(g, W * 0.4, H * 0.08, W * 0.14, H * 0.16, 8, '#c8dcee');
  for (const [a, b, c, d] of [[0, 0.3, 0.62, 0.42], [0.2, 0, 0.3, 0.88], [0, 0.74, 0.62, 0.6], [0.46, 0, 0.5, 0.88], [0.3, 0.44, 0.62, 0.2]]) line(g, [W * a, H * b, W * c, H * d], '#fff', H * 0.03);
  line(g, [W * 0.27, H * 0.82, W * 0.25, H * 0.36, W * 0.47, H * 0.4, W * 0.48, H * 0.1], '#3d7bff', H * 0.022); g.save(); g.translate(W * 0.27, H * 0.8); glyph(g, 'nav', 0, 0, H * 0.07, '#2a62e0'); g.restore(); rr(g, W * 0.03, H * 0.05, W * 0.24, H * 0.085, H * 0.04, '#fff'); T(g, 'Navigate', W * 0.06, H * 0.093, H * 0.045, '#6b7178', 'left');
  T(g, 'km/h', W * 0.8, H * 0.3, H * 0.04, '#6b7178'); 'PRND'.split('').forEach((c, i) => T(g, c, W * (0.895 + i * 0.026), H * 0.06, H * 0.045, c === 'D' ? '#16181b' : '#aeb4ba', 'center', 700)); rr(g, W * 0.65, H * 0.04, W * 0.05, H * 0.04, 3, undefined, '#6b7178', 2); g.fillStyle = '#3aa655'; g.fillRect(W * 0.653, H * 0.046, W * 0.036, H * 0.028); T(g, '80%', W * 0.73, H * 0.06, H * 0.04, '#6b7178');
  dot(g, W * 0.68, H * 0.19, H * 0.05, '#fff'); arc(g, W * 0.68, H * 0.19, H * 0.045, 0, 360, RED, H * 0.012); T(g, '90', W * 0.68, H * 0.192, H * 0.045, '#16181b', 'center', 700);
  poly(g, [W * 0.75, H * 0.38, W * 0.85, H * 0.38, W * 0.97, H * 0.86, W * 0.63, H * 0.86], '#eceff1'); for (const s of [-1, 1]) line(g, [W * (0.8 + s * 0.05), H * 0.38, W * (0.8 + s * 0.17), H * 0.86], '#b9c1c8', 3); rear(g, W * 0.8, H * (tall ? 0.63 : 0.65), H * 0.26, '#c3c9cf', tall);
  g.fillStyle = '#eceef0'; g.fillRect(0, H * 0.88, W, H * 0.12); for (let i = 0; i < 7; i++) { rr(g, W * (0.3 + i * 0.055) - H * 0.032, H * 0.908, H * 0.064, H * 0.064, H * 0.014, ['#3aa655', '#5b6770', '#16181b', '#d6a52f', '#8d9297', '#2f9a5a', '#7a4fd6'][i]); glyph(g, ['phone', 'cam', 'grid', 'note', 'gear', 'nav', 'radio'][i], W * (0.3 + i * 0.055), H * 0.94, H * 0.04); }
  side(g, W * 0.06, H * 0.965, W * 0.05, '#3a3f45', tall ? 0.6 : 0.2); for (const x of [0.2, 0.86]) T(g, '‹  20.0  ›', W * x, H * 0.94, H * 0.05, '#16181b');
} });
/** Proton S70, as photographed (paultan.org gallery, Feb 2026): a map on the left, the car and its range in the middle, the weather over two rows of four app tiles on the right, the heating along the bottom. */
const appGrid: Draw = (g, W, H) => {
  g.fillStyle = '#0b0d12'; g.fillRect(0, 0, W, H); T(g, 'Guest', W * 0.04, H * 0.07, H * 0.04, '#c9ced2', 'left'); T(g, '10:45', W * 0.95, H * 0.07, H * 0.05, '#fff', 'right');
  rr(g, W * 0.03, H * 0.13, W * 0.33, H * 0.7, H * 0.025, '#1b2836'); for (const [a, b, c, d] of [[0.04, 0.7, 0.35, 0.3], [0.1, 0.16, 0.27, 0.8], [0.04, 0.4, 0.22, 0.26], [0.19, 0.55, 0.35, 0.68], [0.04, 0.56, 0.16, 0.8]]) line(g, [W * a, H * b, W * c, H * d], '#3d566f', H * 0.018); glyph(g, 'nav', W * 0.2, H * 0.5, H * 0.09, '#6fb6ff');
  rr(g, W * 0.38, H * 0.13, W * 0.25, H * 0.7, H * 0.025, '#1a1d25'); T(g, 'Vehicle Status', W * 0.395, H * 0.2, H * 0.04, '#c9ced2', 'left'); T(g, '590', W * 0.505, H * 0.34, H * 0.13, '#fff', 'center', 700); T(g, 'km', W * 0.585, H * 0.36, H * 0.045, '#c9ced2'); side(g, W * 0.505, H * 0.62, W * 0.2, '#e3e8ed');
  rr(g, W * 0.65, H * 0.13, W * 0.32, H * 0.24, H * 0.025, '#1a1d25'); T(g, '26°C', W * 0.74, H * 0.25, H * 0.09, '#fff', 'center', 700); glyph(g, 'cloud', W * 0.89, H * 0.25, H * 0.1, '#c9ced2');
  const icons = ['cam', 'grid', 'play', 'note', 'phone', 'radio', 'gear', 'user'];
  for (let i = 0; i < 8; i++) { const w = W * 0.071, h = H * 0.2, x = W * (0.65 + (i % 4) * 0.083), y = H * (0.4 + Math.floor(i / 4) * 0.225); rr(g, x, y, w, h, H * 0.02, PALETTE[(i * 5) % 7]); glyph(g, icons[i], x + w / 2, y + h / 2, h * 0.42); }
  T(g, 'LO', W * 0.4, H * 0.92, H * 0.05, '#fff'); glyph(g, 'fan', W * 0.5, H * 0.92, H * 0.05, '#fff'); T(g, 'LO', W * 0.6, H * 0.92, H * 0.05, '#fff'); glyph(g, 'grid', W * 0.9, H * 0.92, H * 0.045, '#fff'); glyph(g, 'home', W * 0.95, H * 0.92, H * 0.045, '#fff');
};
/** Proton X70: cards side by side. The car and its range, the weather, the date, and a few apps. */
const cards: Draw = (g, W, H) => {
  shade(g, W, H, '#151a24', '#0b0d12'); T(g, 'Guest', W * 0.04, H * 0.06, H * 0.04, '#c9ced2', 'left'); T(g, '11:06', W * 0.96, H * 0.06, H * 0.045, '#fff', 'right');
  for (const [x, w] of [[0.03, 0.3], [0.35, 0.3], [0.67, 0.14], [0.83, 0.14]]) rr(g, W * x, H * 0.12, W * w, H * 0.68, H * 0.03, '#232936');
  T(g, 'Vehicle Status', W * 0.05, H * 0.19, H * 0.045, '#c9ced2', 'left'); T(g, '396', W * 0.18, H * 0.34, H * 0.11, '#fff'); T(g, 'km range', W * 0.18, H * 0.44, H * 0.04, '#aeb4b9'); side(g, W * 0.18, H * 0.72, W * 0.2, '#e8ecef', 0.6);
  T(g, 'Putrajaya', W * 0.37, H * 0.19, H * 0.045, '#c9ced2', 'left'); T(g, '28°C', W * 0.44, H * 0.38, H * 0.13, '#fff'); glyph(g, 'cloud', W * 0.58, H * 0.38, H * 0.14, '#e8ecef'); for (let i = 0; i < 5; i++) { glyph(g, 'cloud', W * (0.39 + i * 0.055), H * 0.62, H * 0.04, '#c9ced2'); T(g, String(33 - (i % 2)), W * (0.39 + i * 0.055), H * 0.72, H * 0.04, '#fff'); }
  for (const [s, y] of [['11', 0.3], ['06', 0.52]] as const) { rr(g, W * 0.69, H * (y - 0.09), W * 0.1, H * 0.18, H * 0.02, '#3a4252'); T(g, s, W * 0.74, H * y, H * 0.13, '#fff', 'center', 700); } T(g, 'Monday', W * 0.74, H * 0.72, H * 0.04, '#c9ced2');
  for (let i = 0; i < 4; i++) { const x = W * (0.87 + (i % 2) * 0.06), y = H * (0.34 + (i >> 1) * 0.24); rr(g, x - H * 0.045, y - H * 0.045, H * 0.09, H * 0.09, H * 0.02, i ? '#e8ecef' : '#2fa8c6'); glyph(g, ['nav', 'note', 'phone', 'grid'][i], x, y, H * 0.055, i ? '#232936' : '#fff'); }
  T(g, 'LO', W * 0.4, H * 0.91, H * 0.05, '#fff'); glyph(g, 'fan', W * 0.5, H * 0.91, H * 0.05, '#fff'); T(g, 'LO', W * 0.6, H * 0.91, H * 0.05, '#fff'); glyph(g, 'grid', W * 0.9, H * 0.91, H * 0.045, '#fff'); glyph(g, 'home', W * 0.95, H * 0.91, H * 0.045, '#fff');
};
/** Proton X50: a blue wave over water, a row of small cards, and the heating in a bar along the bottom. */
const wave: Draw = (g, W, H) => {
  shade(g, W, H, '#0b46c2', '#03103a'); g.fillStyle = '#3f8ff0'; g.beginPath(); g.moveTo(0, H * 0.12); g.quadraticCurveTo(W * 0.45, H * 0.78, W, H * 0.22); g.lineTo(W, H * 0.5); g.quadraticCurveTo(W * 0.5, H * 0.72, 0, H * 0.5); g.fill();
  g.fillStyle = '#041a52'; g.fillRect(0, H * 0.56, W, H * 0.44); for (let i = 0; i < 40; i++) dot(g, W * ((i * 0.137) % 1), H * (0.58 + ((i * 0.071) % 0.08)), 1.5, '#5aa8ff'); T(g, '13:00', W * 0.96, H * 0.06, H * 0.045, '#fff', 'right'); glyph(g, 'user', W * 0.04, H * 0.06, H * 0.04, '#fff');
  for (let i = 0; i < 4; i++) { const x = W * (0.03 + i * 0.24), w = W * 0.22; rr(g, x, H * 0.66, w, H * 0.17, H * 0.02, 'rgba(8,16,40,.85)'); T(g, ['27°C', 'Messages', 'Putrajaya', 'Link'][i], x + w * 0.08, H * (i % 2 ? 0.745 : 0.705), H * 0.045, '#fff', 'left'); if (!i) glyph(g, 'cloud', x + w * 0.7, H * 0.745, H * 0.08, '#e8ecef'); if (i === 2) ['home', 'grid', 'nav'].forEach((k, j) => glyph(g, k, x + w * (0.2 + j * 0.3), H * 0.785, H * 0.04, '#fff')); if (i === 3) for (const d of [0.62, 0.84]) rr(g, x + w * d - H * 0.035, H * 0.71, H * 0.07, H * 0.07, 4, '#e8ecef'); }
  ['phone', 'nav', 'note'].forEach((k, i) => glyph(g, k, W * (0.05 + i * 0.05), H * 0.925, H * 0.045, '#fff')); for (const x of [0.3, 0.66]) T(g, '‹  22.0°C  ›', W * x, H * 0.925, H * 0.05, '#fff'); glyph(g, 'fan', W * 0.48, H * 0.925, H * 0.05, '#fff'); ['gear', 'grid', 'home'].forEach((k, i) => glyph(g, k, W * (0.85 + i * 0.05), H * 0.925, H * 0.045, '#fff'));
};
/** Perodua Ativa: five icons on a shallow curve over a honeycomb, a tab at each top corner and the date in a bar at the bottom, all edged in blue. */
const menu: Draw = (g, W, H) => {
  g.fillStyle = '#0b0c0f'; g.fillRect(0, 0, W, H); g.globalAlpha = 0.5; for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) { const x = W * (i * 0.09 + (j % 2) * 0.045), y = H * j * 0.16, p: number[] = []; for (let k = 0; k < 7; k++) p.push(x + Math.cos(k * 1.0472 + 0.5236) * H * 0.09, y + Math.sin(k * 1.0472 + 0.5236) * H * 0.09); line(g, p, '#1c2026', 2); } g.globalAlpha = 1;
  poly(g, [0, 0, W * 0.24, 0, W * 0.2, H * 0.12, 0, H * 0.12], '#12305a'); line(g, [0, H * 0.12, W * 0.2, H * 0.12, W * 0.24, 0], '#3d8bff', 2); T(g, 'Menu', W * 0.04, H * 0.06, H * 0.06, '#fff', 'left', 700); poly(g, [W * 0.76, 0, W, 0, W, H * 0.12, W * 0.8, H * 0.12], '#12305a'); line(g, [W * 0.76, 0, W * 0.8, H * 0.12, W, H * 0.12], '#3d8bff', 2); glyph(g, 'radio', W * 0.9, H * 0.06, H * 0.05, '#fff'); T(g, 'Volume 00', W * 0.5, H * 0.07, H * 0.045, '#fff');
  for (let i = -2; i <= 2; i++) { const s = H * (i ? 0.24 : 0.3), x = W * (0.5 + i * 0.185), y = H * (0.44 + Math.abs(i) * 0.02); rr(g, x - s / 2, y - s / 2, s, s, s * 0.16, '#1b2029', '#7f9cc0', 2); glyph(g, ['note', 'radio', 'grid', 'cam', 'play'][i + 2], x, y, s * 0.5, '#8fd0ff'); T(g, ['USB', 'Radio', 'Smart Link', 'HDMI', 'Camera'][i + 2], x, y + s * 0.72, H * (i ? 0.05 : 0.06), '#fff'); }
  rr(g, W * 0.3, H * 0.86, W * 0.4, H * 0.1, H * 0.03, '#12305a', '#3d8bff', 2); T(g, '1 Mar 2021     14:36', W * 0.5, H * 0.912, H * 0.05, '#fff');
};
/** Nissan Almera: a clock card beside a settings card on deep blue, five shortcuts along the bottom. */
const nissan: Draw = (g, W, H) => {
  shade(g, W, H, '#0c2e5c', '#020a18'); T(g, 'MENU', W * 0.5, H * 0.08, H * 0.06, '#fff'); T(g, '12:25', W * 0.95, H * 0.08, H * 0.085, '#fff', 'right'); line(g, [W * 0.03, H * 0.15, W * 0.97, H * 0.15], '#3d6f9a', 2);
  rr(g, W * 0.2, H * 0.3, H * 0.2, H * 0.2, 6, '#6a7078'); glyph(g, 'home', W * 0.2 + H * 0.1, H * 0.4, H * 0.11); T(g, 'Customise Home', W * 0.2 + H * 0.1, H * 0.57, H * 0.045, '#fff');
  rr(g, W * 0.52, H * 0.2, H * 0.5, H * 0.5, 6, '#aeb4b9'); const x = W * 0.52 + H * 0.25, y = H * 0.4; dot(g, x, y, H * 0.16, '#16181b'); for (let i = 0; i < 12; i++) line(g, [x + Math.cos(i * 0.5236) * H * 0.13, y + Math.sin(i * 0.5236) * H * 0.13, x + Math.cos(i * 0.5236) * H * 0.15, y + Math.sin(i * 0.5236) * H * 0.15], '#fff', 2); line(g, [x, y, x + H * 0.03, y - H * 0.08], '#fff', 4); line(g, [x, y, x + H * 0.09, y + H * 0.06], '#fff', 3); line(g, [x, y, x + H * 0.1, y - H * 0.03], '#ff4a3d', 2); T(g, 'Friday', x - H * 0.08, y + H * 0.24, H * 0.045, '#16181b');
  T(g, '‹', W * 0.06, H * 0.42, H * 0.12, '#fff'); T(g, '›', W * 0.94, H * 0.42, H * 0.12, '#fff'); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, H * 0.76, W, H * 0.24);
  ['phone', 'note', 'radio', 'user', 'gear'].forEach((k, i) => { glyph(g, k, W * (0.12 + i * 0.19), H * 0.84, H * 0.06); T(g, ['Phone', 'Audio', 'Connections', 'Info', 'Settings'][i], W * (0.12 + i * 0.19), H * 0.93, H * 0.045, '#fff'); });
};
/** Toyota Vios: a round audio control in the middle with shortcuts either side of it and along the bottom. */
const toyotaDial: Draw = (g, W, H) => {
  g.fillStyle = '#07080a'; g.fillRect(0, 0, W, H); T(g, 'FM 105.70 MHz', W * 0.05, H * 0.07, H * 0.045, '#c9ced2', 'left'); T(g, '08:58', W * 0.95, H * 0.07, H * 0.055, '#fff', 'right'); line(g, [W * 0.03, H * 0.13, W * 0.97, H * 0.13], '#2a2d31', 2);
  const x = W * 0.5, y = H * 0.44; dot(g, x, y, H * 0.24, '#15171a'); arc(g, x, y, H * 0.24, 0, 360, '#b9bec3', H * 0.012); arc(g, x, y, H * 0.17, 0, 360, '#4a4f55', 2); dot(g, x, y, H * 0.11, '#2a2d31'); rr(g, x - H * 0.035, y - H * 0.035, H * 0.07, H * 0.07, 3, '#fff'); for (const s of [-1, 1]) { g.save(); g.translate(x + s * H * 0.34, y); g.scale(s, 1); glyph(g, 'play', 0, 0, H * 0.05, '#c9ced2'); g.restore(); }
  for (let i = 0; i < 4; i++) { const px = W * (i < 2 ? 0.16 : 0.84), py = H * (0.32 + (i % 2) * 0.26); glyph(g, ['play', 'radio', 'nav', 'note'][i], px, py, H * 0.08); T(g, ['Phone Link', 'Bluetooth', 'Smart Link', 'Mute'][i], px, py + H * 0.09, H * 0.04, '#c9ced2'); }
  T(g, 'FM1 105.70 MHz', x, H * 0.73, H * 0.04, '#c9ced2'); ['note', 'phone', 'cam', 'grid', 'gear'].forEach((k, i) => { glyph(g, k, W * (0.14 + i * 0.18), H * 0.85, H * 0.055); T(g, ['Media', 'Phone', 'Connection', 'Apps', 'Settings'][i], W * (0.14 + i * 0.18), H * 0.94, H * 0.038, '#c9ced2'); });
};
/** Jetour: the car itself standing in a wide landscape, a row of coloured icons and the temperatures along the bottom. The T2's is pale, as photographed; the T1's dusk is a guess. */
const jetour = (dusk: boolean): Draw => (g, W, H) => {
  const ink = dusk ? '#f2f4f5' : '#2b3138'; shade(g, W, H, dusk ? '#1b2a48' : '#c5dbee', dusk ? '#d08a5a' : '#f4f5f6'); if (dusk) poly(g, [0, H * 0.56, W * 0.2, H * 0.36, W * 0.36, H * 0.5, W * 0.58, H * 0.3, W * 0.8, H * 0.5, W, H * 0.4, W, H * 0.6, 0, H * 0.6], '#2a2f45');
  g.fillStyle = dusk ? '#3a3440' : '#eef0f1'; g.fillRect(0, H * 0.58, W, H * 0.42); g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(W * 0.52, H * 0.7, W * 0.2, H * 0.03, 0, 0, 7); g.fill(); side(g, W * 0.52, H * 0.7, W * 0.36, dusk ? '#d9dde0' : '#aab2b9', dusk ? 0.6 : 1);
  T(g, '05:30 PM', W * 0.5, H * 0.07, H * 0.045, ink); for (let i = 0; i < 5; i++) { rr(g, W * (0.38 + i * 0.06) - H * 0.035, H * 0.885, H * 0.07, H * 0.07, H * 0.016, PALETTE[(i * 2 + 2) % 7]); glyph(g, ['grid', 'nav', 'gear', 'phone', 'note'][i], W * (0.38 + i * 0.06), H * 0.92, H * 0.045); }
  for (const x of [0.12, 0.84]) T(g, '‹  22.0  ›', W * x, H * 0.92, H * 0.05, ink); glyph(g, 'home', W * 0.95, H * 0.92, H * 0.045, ink); glyph(g, 'fan', W * 0.25, H * 0.92, H * 0.045, ink);
};
/** Toyota GR Yaris: two large tiles, the phone and the apps, each with a car in the smoke; one above the other where the screen stands tall. */
const twoTiles: Draw = (g, W, H) => {
  g.fillStyle = '#101113'; g.fillRect(0, 0, W, H); const tall = H > W, u = Math.min(W, H); T(g, '02:36', W * 0.06, u * 0.08, u * 0.06, '#fff', 'left'); T(g, '18-09-2025', W * 0.94, u * 0.08, u * 0.045, '#c9ced2', 'right');
  for (let i = 0; i < 2; i++) { const x = tall ? W * 0.06 : W * (0.05 + i * 0.46), y = tall ? H * (0.12 + i * 0.43) : H * 0.18, w = tall ? W * 0.88 : W * 0.43, h = tall ? H * 0.4 : H * 0.7; rr(g, x, y, w, h, u * 0.02, '#1c1e21'); halo(g, x + w / 2, y + h * 0.7, Math.min(w, h) * 0.6, 'rgba(200,205,210,.35)'); T(g, i ? 'Apps' : 'Phone', x + w / 2, y + h * 0.14, u * 0.06, '#fff'); side(g, x + w / 2, y + h * 0.78, w * 0.7, i ? RED : '#d9dde0', 0.4); }
};
/** The centre screen of every cockpit that has one, by cockpit key. */
/** Volkswagen's home screen: a column of shortcuts down the driver's side, the map in one large tile, and the radio and the car in two smaller ones. */
const vwHome: Draw = (g, W, H) => {
  shade(g, W, H, '#0b1a2c', '#05080d'); T(g, '13:40', W * 0.5, H * 0.07, H * 0.055, '#fff'); T(g, '24.5 °C', W * 0.86, H * 0.07, H * 0.045, '#c9d6e6', 'right'); glyph(g, 'user', W * 0.16, H * 0.07, H * 0.05, '#c9d6e6');
  rr(g, W * 0.9, 0, W * 0.1, H, 0, '#0a121c'); ['home', 'nav', 'note', 'phone', 'gear'].forEach((k, i) => glyph(g, k, W * 0.95, H * (0.14 + i * 0.18), H * 0.06, i ? '#c9d6e6' : '#6fb6ff'));
  rr(g, W * 0.03, H * 0.15, W * 0.46, H * 0.74, H * 0.025, '#12283f', '#2f5f96', 2); for (const [a, b, c, d] of [[0.05, 0.75, 0.47, 0.35], [0.14, 0.2, 0.36, 0.86], [0.05, 0.45, 0.3, 0.3], [0.26, 0.6, 0.47, 0.72]]) line(g, [W * a, H * b, W * c, H * d], '#2a4a70', H * 0.02); glyph(g, 'nav', W * 0.26, H * 0.54, H * 0.1, '#6fb6ff'); T(g, 'Navigation', W * 0.055, H * 0.21, H * 0.045, '#fff', 'left');
  rr(g, W * 0.51, H * 0.15, W * 0.37, H * 0.35, H * 0.025, '#17324f'); T(g, 'Radio', W * 0.535, H * 0.21, H * 0.045, '#fff', 'left'); glyph(g, 'radio', W * 0.58, H * 0.36, H * 0.1, '#6fb6ff'); T(g, '95.8 MHz', W * 0.74, H * 0.36, H * 0.065, '#fff');
  rr(g, W * 0.51, H * 0.54, W * 0.37, H * 0.35, H * 0.025, '#17324f'); T(g, 'Vehicle', W * 0.535, H * 0.6, H * 0.045, '#fff', 'left'); side(g, W * 0.695, H * 0.76, H * 0.36, '#cfd8e2', 0.15);
  for (let i = 0; i < 3; i++) dot(g, W * (0.43 + i * 0.03), H * 0.95, H * 0.012, i ? '#3a4a60' : '#fff');
};
/** Proton Saga MC3: tiles on a pale blue screen. A picture and the phone link over the car and its range, the radio in a tall tile at the right, and a row of shortcuts along the bottom. */
const sagaHome: Draw = (g, W, H) => {
  shade(g, W, H, '#a9c9ee', '#5f8ed0'); T(g, '12:58', W * 0.04, H * 0.075, H * 0.055, '#fff', 'left');
  rr(g, W * 0.04, H * 0.14, W * 0.28, H * 0.33, H * 0.02, '#2f4d74'); poly(g, [W * 0.04, H * 0.44, W * 0.12, H * 0.3, W * 0.19, H * 0.38, W * 0.26, H * 0.27, W * 0.32, H * 0.36, W * 0.32, H * 0.47, W * 0.04, H * 0.47], '#557aa6'); T(g, 'Gallery', W * 0.06, H * 0.2, H * 0.045, '#fff', 'left');
  rr(g, W * 0.335, H * 0.14, W * 0.29, H * 0.33, H * 0.02, '#4f7fbd'); T(g, 'Phone Link', W * 0.355, H * 0.2, H * 0.045, '#fff', 'left'); rr(g, W * 0.355, H * 0.34, W * 0.1, H * 0.08, H * 0.02, '#eaf2fb'); glyph(g, 'phone', W * 0.405, H * 0.385, H * 0.045, '#2f5f9f');
  rr(g, W * 0.04, H * 0.5, W * 0.585, H * 0.31, H * 0.02, '#d5e4f5'); side(g, W * 0.2, H * 0.76, W * 0.24, '#fbfcfd', 0.4); T(g, 'Vehicle Setting', W * 0.6, H * 0.57, H * 0.045, '#1d3557', 'right'); T(g, 'Range: 404km', W * 0.6, H * 0.74, H * 0.04, '#3a557a', 'right');
  rr(g, W * 0.64, H * 0.14, W * 0.32, H * 0.67, H * 0.02, '#24508f'); rr(g, W * 0.75, H * 0.22, W * 0.1, H * 0.17, H * 0.02, '#dfeaf7'); glyph(g, 'radio', W * 0.8, H * 0.305, H * 0.1, '#24508f'); T(g, 'FM 87.5', W * 0.66, H * 0.56, H * 0.05, '#fff', 'left');
  for (let i = 0; i < 3; i++) { g.save(); g.translate(W * (0.72 + i * 0.08), H * 0.71); if (!i) g.scale(-1, 1); glyph(g, 'play', 0, 0, H * (i === 1 ? 0.055 : 0.04), '#fff'); g.restore(); }
  ['radio', 'grid', 'play', 'note', 'phone', 'cam', 'home'].forEach((k, i) => glyph(g, k, W * (0.08 + i * 0.14), H * 0.915, H * 0.05, '#fff'));
};
export const CENTRE: Record<string, Face> = {
  s70: { draw: appGrid }, 'mazda3-sedan': { draw: mazdaList }, 'mazda3-hatch': { draw: mazdaList }, mx5: { draw: mazdaList }, cx3: { draw: mazdaWheel }, cx5: { draw: mazdaWheel },
  'civic-rs': { draw: hondaTiles('civic') }, 'civic-ehev': { draw: hondaTiles('civic') }, 'civic-type-r': { draw: hondaTiles('r') }, city: { draw: hondaTiles('city') }, hrv: { draw: hondaClock },
  vios: { draw: toyotaDial }, almera: { draw: nissan }, ativa: { draw: menu }, x70: { draw: cards }, x50: { draw: wave }, bmw330i: { draw: bmwMenu }, 'tesla-3': tesla(false), 'tesla-y': tesla(true),
  'jetour-t1': { draw: jetour(true) }, 'jetour-t2': { draw: jetour(false) }, 'gr-yaris': { draw: twoTiles }, supra: { draw: supraTiles }, arteon: { draw: vwHome }, saga: { draw: sagaHome },
};
