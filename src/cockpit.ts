import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CarSpec } from './cars';

/** What the driver sees in front of them, car by car. Sizes are real: screens in inches, the rest in metres. */
export interface Cockpit {
  /** Steering wheel: spokes, a flat bottom, the colour of the spokes' trim, of a marker at twelve o'clock and of the badge. */
  wheel: { spokes: 2 | 3; flat?: boolean; trim?: string; mark?: string; badge?: string; rim?: string };
  /** Instruments: two dials under a hood, a screen under a hood, a screen sharing one slab with the centre screen, a small screen on the column, or nothing. */
  cluster: 'dials' | 'panel' | 'joined' | 'column' | 'none'; /** How many round instruments: one big one, two, or three. */ dials?: 1 | 2 | 3; /** Their colour, and their size in inches where they are a screen. */ glow: string; clusterInch?: number;
  /** Centre screen: a tablet standing on the dash, a screen set into it, a tall one, or none. yaw turns it to the driver. */
  screen: { kind: 'tablet' | 'inset' | 'portrait' | 'none'; inch: number; yaw?: number; light?: boolean; /** Hung this far below the top of the dash, and this far towards the driver. */ drop?: number; z?: number };
  /** Dashboard: its colour, a strip of another colour across its face, a honeycomb mesh over that strip, a softer lower pad, a line of ambient light, and whether it wraps round the driver. */
  dash: { colour: string; band?: string; mesh?: boolean; pad?: string; light?: string; wrap?: boolean };
  vents: 'strip' | 'round' | 'rect' | 'tall'; /** Colour of the vents' rims. */ ventRing?: string;
  shift: 'stick' | 'lever' | 'stub' | 'dial' | 'none'; console: 'high' | 'normal' | 'low'; /** A grab handle for the passenger, a rotary controller behind the selector, the selector up on the dash, and the console's own colour. */ grab?: boolean; knob?: boolean; high?: boolean; tunnel?: string;
  seats: string; /** Colour of the seats' centre panels, where it differs, and of the carpet. */ inserts?: string; floor?: string;
}
const BASE: Cockpit = { wheel: { spokes: 3 }, cluster: 'dials', glow: '#e8eef2', screen: { kind: 'tablet', inch: 8 }, dash: { colour: '#141517' }, vents: 'rect', shift: 'lever', console: 'normal', seats: '#26272b' };
const K = '#141517', SILVER = '#b4b9be', RED = '#a3161c';
const civic: Partial<Cockpit> = { wheel: { spokes: 3, trim: '#1d1e20' }, cluster: 'panel', glow: '#8fc4ff', clusterInch: 10.2, screen: { kind: 'tablet', inch: 9 }, dash: { colour: K, mesh: true, light: '#d2232a' }, vents: 'strip', shift: 'lever', console: 'normal', seats: '#1f2023' };
const mazda3: Partial<Cockpit> = { wheel: { spokes: 3, trim: SILVER }, cluster: 'dials', dials: 3, glow: '#f2f2f2', screen: { kind: 'tablet', inch: 10.25, yaw: 0.15 }, dash: { colour: K, pad: '#1a1b1d' }, vents: 'rect', shift: 'lever', console: 'normal', knob: true, seats: '#1f2023' };
const tesla: Partial<Cockpit> = { wheel: { spokes: 3 }, cluster: 'none', glow: '#9aa4ad', screen: { kind: 'tablet', inch: 15.4, drop: 0.07, light: true }, vents: 'strip', shift: 'none', console: 'normal', seats: '#1b1c1f' };
const jetour: Partial<Cockpit> = { screen: { kind: 'tablet', inch: 15.6 }, vents: 'tall', shift: 'stub', console: 'high', knob: true, glow: '#7fd0ff' };
// From photographs of each car's Malaysian right-hand-drive model (paultan.org galleries, 2021 to 2026).
export const COCKPITS: Record<string, Partial<Cockpit>> = {
  s70: { wheel: { spokes: 3, flat: true, trim: SILVER }, cluster: 'panel', glow: '#4fd8d0', screen: { kind: 'tablet', inch: 12.3 }, dash: { colour: K, band: '#0a0b0c', light: '#aeb4b9' }, vents: 'strip', shift: 'stub', console: 'high', tunnel: '#1c1d20', seats: '#1f2023' },
  'mazda3-sedan': mazda3,
  'mazda3-hatch': { ...mazda3, dash: { colour: K, pad: '#5a1a22' }, seats: '#5a1a22' }, // the hatchback's burgundy leather
  'civic-rs': { ...civic, cluster: 'dials', glow: '#f2f2f2' },
  'civic-ehev': civic,
  'civic-type-r': { ...civic, wheel: { spokes: 3, rim: '#1b1b1d', badge: '#d2232a' }, glow: '#ff4a3d', dash: { colour: K, mesh: true }, shift: 'stick', tunnel: '#8f9499', seats: '#c2151c', floor: '#a3161c' },
  city: { wheel: { spokes: 3, trim: SILVER }, cluster: 'dials', glow: '#ff5a4a', screen: { kind: 'tablet', inch: 10 }, dash: { colour: K, band: '#7d8287', light: '#d2232a' }, vents: 'tall', shift: 'lever', console: 'low', seats: RED, inserts: '#1c1d20' },
  vios: { wheel: { spokes: 3, trim: SILVER }, cluster: 'panel', glow: '#ffd9a8', clusterInch: 7, screen: { kind: 'tablet', inch: 9, z: 0.07 }, dash: { colour: K, pad: '#2a2320', light: '#aeb4b9' }, vents: 'rect', shift: 'lever', console: 'normal', seats: '#1f2023' },
  almera: { wheel: { spokes: 3, flat: true, trim: SILVER }, cluster: 'dials', glow: '#f2f2f2', screen: { kind: 'inset', inch: 8 }, dash: { colour: K, pad: '#d9d2c2' }, vents: 'round', shift: 'lever', console: 'low', seats: '#d9d2c2', inserts: '#1c1d20' },
  hrv: { wheel: { spokes: 3, trim: '#3a3c3f' }, cluster: 'dials', glow: '#dfe9f2', screen: { kind: 'tablet', inch: 8 }, dash: { colour: K, light: '#d2232a' }, vents: 'rect', shift: 'lever', console: 'normal', seats: '#1f2023' },
  x70: { wheel: { spokes: 3, flat: true, trim: SILVER }, cluster: 'panel', glow: '#5aa8ff', screen: { kind: 'inset', inch: 12.3 }, dash: { colour: K, band: SILVER }, vents: 'rect', shift: 'lever', console: 'high', grab: true, seats: '#1f2023' },
  bmw330i: { wheel: { spokes: 3, flat: true, trim: SILVER, badge: '#2a6fd6', rim: '#0d0d0e' }, cluster: 'joined', glow: '#ff6a5a', clusterInch: 12.3, screen: { kind: 'tablet', inch: 14.9 }, dash: { colour: K, band: '#8d9297', light: '#3d7bff', wrap: true }, vents: 'rect', shift: 'stub', console: 'high', knob: true, tunnel: '#1c1d20', seats: '#17181a' },
  'tesla-3': { ...tesla, dash: { colour: K, band: '#2b2d30', light: '#e8f0ff' } },
  'tesla-y': { ...tesla, dash: { colour: K, pad: '#6f7378', light: '#e8f0ff' } }, // the fabric band across the dash
  ativa: { wheel: { spokes: 3, trim: SILVER }, cluster: 'panel', glow: '#ff6a3a', clusterInch: 7, screen: { kind: 'tablet', inch: 9, yaw: 0.08 }, dash: { colour: '#1a1b1d', band: '#7d8287' }, vents: 'rect', ventRing: '#c2151c', shift: 'lever', console: 'low', high: true, seats: RED, inserts: '#1c1d20' },
  cx3: { wheel: { spokes: 3, trim: SILVER }, cluster: 'dials', dials: 1, glow: '#f2f2f2', screen: { kind: 'tablet', inch: 8 }, dash: { colour: K, pad: '#1f2022' }, vents: 'round', ventRing: '#c2151c', shift: 'lever', console: 'normal', knob: true, seats: '#1f2023' },
  cx5: { wheel: { spokes: 3, trim: SILVER }, cluster: 'dials', dials: 3, glow: '#f2f2f2', screen: { kind: 'tablet', inch: 8 }, dash: { colour: K, pad: '#3a2a20', light: '#c9ced2' }, vents: 'rect', shift: 'lever', console: 'high', knob: true, seats: '#1f2023' },
  'jetour-t1': { ...jetour, wheel: { spokes: 2, flat: true, trim: SILVER }, cluster: 'column', dash: { colour: K, band: '#0a0b0c', light: '#ff7a1a' }, tunnel: '#8d9297', seats: '#1f2023', inserts: '#2a2623' },
  'jetour-t2': { ...jetour, wheel: { spokes: 3, flat: true, trim: SILVER }, cluster: 'panel', dash: { colour: K, pad: '#4a4d51' }, grab: true, seats: '#1f2023' },
  x50: { wheel: { spokes: 3, flat: true, trim: SILVER }, cluster: 'column', glow: '#5aa8ff', clusterInch: 8.88, screen: { kind: 'tablet', inch: 14.6 }, dash: { colour: K, pad: RED }, vents: 'strip', shift: 'none', console: 'high', tunnel: RED, seats: '#1f2023' },
  mx5: { wheel: { spokes: 3, trim: SILVER }, cluster: 'dials', dials: 3, glow: '#f2f2f2', screen: { kind: 'tablet', inch: 8.8 }, dash: { colour: K }, vents: 'round', shift: 'lever', console: 'high', knob: true, seats: '#1b1c1e' },
  'gr-yaris': { wheel: { spokes: 3, trim: '#2a2b2d', mark: '#d2232a' }, cluster: 'panel', glow: '#ffe9e4', clusterInch: 12.3, screen: { kind: 'portrait', inch: 10, yaw: 0.26 }, dash: { colour: '#1d1e20' }, vents: 'round', shift: 'lever', console: 'high', seats: '#1b1c1e' },
  supra: { wheel: { spokes: 3, trim: SILVER, rim: '#0d0d0e' }, cluster: 'panel', dials: 1, glow: '#ff3b30', clusterInch: 8.8, screen: { kind: 'tablet', inch: 8.8 }, dash: { colour: K, band: '#0a0b0c', light: '#c9ced2', wrap: true }, vents: 'rect', shift: 'stub', console: 'high', knob: true, seats: '#17181a' },
};
/** Variants that share a cabin share a cockpit: the Mazda 3's two engines, and the plug-in T2. */
export const cockpitKey = (id: string) => id.replace(/^mazda3-\d+-/, 'mazda3-').replace('jetour-t2-phev', 'jetour-t2');
export const cockpitOf = (id: string): Cockpit => ({ ...BASE, ...COCKPITS[cockpitKey(id)] });

const std = (color: string, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const pad = (l: number, h: number, w: number, r = 0.03) => new RoundedBoxGeometry(l, h, w, 4, Math.min(r, l / 2.1, h / 2.1, w / 2.1));
/** A lit display facing the driver, w wide and h tall, drawn by the caller on a canvas. */
function lit(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.max(32, Math.round((256 * h) / w)); const g = c.getContext('2d')!; draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
}
/** Two round instruments with a readout between them. */
const dialsAt = (n = 2) => (n === 1 ? [0.5] : n === 3 ? [0.2, 0.5, 0.8] : [0.24, 0.76]);
const dials = (glow: string, n = 2) => (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = '#05080a'; g.fillRect(0, 0, W, H); g.strokeStyle = glow; g.lineCap = 'round';
  for (const x of dialsAt(n)) { const r = H * (n === 1 ? 0.46 : n === 3 && x !== 0.5 ? 0.32 : 0.4); g.lineWidth = H * 0.05; g.beginPath(); g.arc(W * x, H * 0.54, r, Math.PI * 0.8, Math.PI * 2.2); g.stroke(); g.lineWidth = H * 0.035; g.strokeStyle = '#ff5a1f'; g.beginPath(); g.moveTo(W * x, H * 0.54); g.lineTo(W * x - r * 0.55, H * 0.54 - r * 0.6); g.stroke(); g.strokeStyle = glow; }
  if (n === 2) { g.fillStyle = glow; g.globalAlpha = 0.85; g.fillRect(W * 0.44, H * 0.3, W * 0.12, H * 0.2); g.globalAlpha = 0.4; g.fillRect(W * 0.42, H * 0.62, W * 0.16, H * 0.08); g.globalAlpha = 1; }
  if (n === 1) { g.fillStyle = glow; g.globalAlpha = 0.5; for (const x of [0.08, 0.8]) g.fillRect(W * x, H * 0.35, W * 0.12, H * 0.3); g.globalAlpha = 1; }
};
/** A centre screen: tiles down one side and a map. */
const nav = (light: boolean | undefined, glow: string) => (g: CanvasRenderingContext2D, W: number, H: number) => {
  const tall = H > W, split = tall ? 0 : W * 0.3; g.fillStyle = light ? '#dfe5e8' : '#0b141a'; g.fillRect(0, 0, W, H); g.fillStyle = light ? '#f6f8f9' : '#12222c'; g.fillRect(split, 0, W - split, tall ? H * 0.62 : H);
  g.strokeStyle = light ? '#b9c3c9' : '#2c4a5c'; g.lineWidth = 5; for (const [a, b, c, d] of [[0.35, 0.1, 0.95, 0.5], [0.5, 0, 0.62, 1], [0.3, 0.75, 1, 0.3]]) { g.beginPath(); g.moveTo(split + (W - split) * (a - 0.3) / 0.7, H * b * (tall ? 0.62 : 1)); g.lineTo(split + (W - split) * (c - 0.3) / 0.7, H * d * (tall ? 0.62 : 1)); g.stroke(); }
  g.strokeStyle = '#3d8bff'; g.lineWidth = 7; g.beginPath(); g.moveTo(split + (W - split) * 0.2, H * (tall ? 0.6 : 0.95)); g.lineTo(split + (W - split) * 0.45, H * (tall ? 0.3 : 0.5)); g.lineTo(split + (W - split) * 0.8, H * (tall ? 0.12 : 0.2)); g.stroke();
  g.fillStyle = glow; const n = tall ? 4 : 3; for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + 0.2 * (i % 2); if (tall) g.fillRect(W * (0.06 + i * 0.235), H * 0.68, W * 0.18, H * 0.12); else g.fillRect(W * 0.03, H * (0.08 + i * 0.3), W * 0.24, H * 0.22); } g.globalAlpha = 1;
  g.fillStyle = light ? '#c9d1d6' : '#1b2b36'; g.fillRect(0, H * 0.9, W, H * 0.1);
};
let comb: THREE.Texture | undefined;
/** Honeycomb for a mesh strip of vents. */
function honeycomb() {
  if (!comb) { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!; g.fillStyle = '#050607'; g.fillRect(0, 0, 32, 32); g.strokeStyle = '#4a5055'; g.lineWidth = 2.5; for (const [x, y] of [[8, 0], [24, 16], [8, 32], [-8, 16], [40, 16]]) { g.beginPath(); for (let i = 0; i < 7; i++) g.lineTo(x + Math.cos(i * 1.0472) * 9.5, y + Math.sin(i * 1.0472) * 9.5); g.stroke(); } comb = new THREE.CanvasTexture(c); comb.wrapS = comb.wrapT = THREE.RepeatWrapping; comb.colorSpace = THREE.SRGBColorSpace; }
  return comb;
}

/**
 * Dashboard, instruments, screen, steering wheel, console and gear selector, for right-hand drive. x runs forward and z to the right;
 * dashX is the middle of the dashboard, top its upper surface, W the car's width. The steering wheel's turning part is named 'steer'.
 */
export function cockpit(s: CarSpec, dashX: number, top: number): THREE.Object3D[] {
  const k = cockpitOf(s.id), W = s.w, out: THREE.Object3D[] = [], trim = std(k.dash.colour, 0.8), black = std('#0b0c0d', 0.6), chrome = std('#c9ced2', 0.25, 0.9), face = dashX - 0.262, DZ = 0.37, inch = 0.0254;
  const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, lean = 0, yaw = 0) => { o.position.set(x, y, z); o.rotation.set(0, yaw, lean); out.push(o); return o; };
  const box = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);
  // The dashboard itself, with whatever runs across its face.
  put(box(pad(0.52, 0.3, W - 0.4, 0.07), trim), dashX, top - 0.15, 0);
  if (k.dash.wrap) put(box(pad(0.5, 0.26, 0.09, 0.04), trim), dashX - 0.34, top - 0.17, 0.04, 0, 0.16); // a wall between driver and passenger
  if (k.dash.pad) put(box(pad(0.03, 0.13, W - 0.44, 0.012), std(k.dash.pad, 0.7)), face, top - 0.215, 0);
  const strip = k.dash.band || k.dash.mesh || k.vents === 'strip';
  if (strip) { const m = k.dash.mesh ? new THREE.MeshStandardMaterial({ map: honeycomb(), roughness: 0.5, metalness: 0.4 }) : std(k.dash.band ?? '#08090a', 0.45, k.dash.band ? 0.3 : 0); if (m.map) { m.map = m.map.clone(); m.map.repeat.set((W - 0.46) / 0.03, 1.4); } put(box(new THREE.BoxGeometry(0.012, 0.042, W - 0.46), m), face - 0.006, top - 0.1, 0); }
  if (k.dash.light) put(box(new THREE.BoxGeometry(0.01, 0.006, W - 0.46), new THREE.MeshBasicMaterial({ color: k.dash.light, toneMapped: false })), face - 0.008, top - 0.128, 0);
  const ring = k.ventRing ? std(k.ventRing, 0.4) : chrome, inset = k.screen.kind === 'inset', mid = k.screen.inch * inch * 0.44 + 0.075;
  if (k.vents !== 'strip') for (const z of [W / 2 - 0.3, mid, -mid, -(W / 2 - 0.3)]) { const vy = inset && Math.abs(z) === mid ? top - 0.05 : top - 0.1, vz = inset && Math.abs(z) === mid ? Math.sign(z) * 0.08 : z;
    if (k.vents === 'tall') { put(box(new THREE.BoxGeometry(0.02, 0.13, 0.055), chrome), face - 0.002, top - 0.12, z); put(box(new THREE.BoxGeometry(0.02, 0.115, 0.042), black), face - 0.005, top - 0.12, z); }
    else if (k.vents === 'round') { put(box(new THREE.CylinderGeometry(0.043, 0.043, 0.02, 24).rotateZ(Math.PI / 2), ring), face - 0.008, top - 0.1, z); put(box(new THREE.CylinderGeometry(0.035, 0.035, 0.024, 24).rotateZ(Math.PI / 2), black), face - 0.01, top - 0.1, z); }
    else { if (k.ventRing) put(box(new THREE.BoxGeometry(0.02, 0.06, 0.13), ring), face - 0.002, vy, vz); put(box(new THREE.BoxGeometry(0.02, 0.05, 0.12), black), face - 0.004, vy, vz); }
  }
  // Instruments.
  const cw = (k.clusterInch ?? 10.25) * inch * 0.93, ch = cw * 0.36, sw = k.screen.inch * inch * (k.screen.kind === 'portrait' ? 0.53 : 0.87), sh = k.screen.inch * inch * (k.screen.kind === 'portrait' ? 0.85 : 0.49);
  if (k.cluster === 'dials' || k.cluster === 'panel') { put(box(pad(0.2, 0.07, 0.36, 0.03), trim), dashX - 0.1, top + 0.015, DZ, -0.1); put(lit(0.27, 0.082, dials(k.glow, k.dials)), dashX - 0.205, top - 0.028, DZ, -0.25); if (k.cluster === 'dials') for (const z of dialsAt(k.dials).map((x) => (x - 0.5) * 0.27)) put(box(new THREE.TorusGeometry(k.dials === 1 ? 0.046 : k.dials === 3 ? 0.036 : 0.041, 0.005, 6, 28).rotateY(Math.PI / 2), chrome), dashX - 0.207, top - 0.027, DZ + z, -0.25); }
  if (k.cluster === 'column') put(lit(cw, ch, dials(k.glow, k.dials)), dashX - 0.24, top + 0.02, DZ, -0.2);
  if (k.cluster === 'joined') { // one slab from behind the wheel to the middle of the car
    const z0 = DZ + cw / 2 + 0.02, z1 = -sw / 2 - 0.02, slab = put(box(pad(0.03, Math.max(ch, sh) + 0.03, z0 - z1, 0.012), black), dashX - 0.17, top + Math.max(ch, sh) / 2 + 0.005, (z0 + z1) / 2, -0.12, 0.06);
    const a = lit(cw, ch, dials(k.glow)), b = lit(sw, sh, nav(k.screen.light, k.glow)); a.position.set(-0.017, 0, DZ - (z0 + z1) / 2); b.position.set(-0.017, 0, -(z0 + z1) / 2); slab.add(a, b);
  } else if (k.screen.kind !== 'none') {
    const drop = k.screen.drop ?? 0, y = inset ? top - 0.1 - sh / 2 : k.screen.kind === 'portrait' ? top - 0.07 + sh * 0.2 : top + sh / 2 + 0.012 - drop, x = inset ? face - 0.012 : k.screen.kind === 'portrait' || drop ? face - 0.03 : dashX - 0.2, frame = put(box(pad(0.018, sh + 0.016, sw + 0.016, 0.008), black), x, y, k.screen.z ?? 0, inset ? 0 : -0.14, k.screen.yaw ?? 0);
    const d = lit(sw, sh, nav(k.screen.light, k.glow)); d.position.x = -0.0095; frame.add(d);
  }
  // Steering wheel: the rim and spokes turn inside a raked mount.
  const R = 0.182, mount = put(new THREE.Group(), dashX - 0.36, top - 0.045, DZ, -0.33), turn = new THREE.Group(); turn.name = 'steer'; mount.add(turn, box(new THREE.CylinderGeometry(0.035, 0.045, 0.2, 12).rotateZ(Math.PI / 2), black).translateX(0.1));
  const rim = new THREE.TorusGeometry(R, 0.0165, 12, 48).rotateY(Math.PI / 2), p = rim.attributes.position; if (k.wheel.flat) for (let i = 0; i < p.count; i++) if (p.getY(i) < -R * 0.74) p.setY(i, -R * 0.74 + (p.getY(i) + R * 0.74) * 0.12);
  rim.computeVertexNormals(); const grip = std(k.wheel.rim ?? '#111214', 0.6), spoke = std('#17181a', 0.7), inlay = k.wheel.trim ? std(k.wheel.trim, 0.35, 0.7) : undefined;
  turn.add(box(rim, grip), box(new THREE.BoxGeometry(0.022, 0.04, R * 1.95), spoke), box(pad(0.05, 0.085, 0.115, 0.03), std('#141516', 0.7)), box(new THREE.CylinderGeometry(0.02, 0.02, 0.054, 20).rotateZ(Math.PI / 2), std(k.wheel.badge ?? '#b9bec2', 0.3, 0.8)));
  if (k.wheel.spokes === 3) turn.add(box(new THREE.BoxGeometry(0.022, R * (k.wheel.flat ? 0.72 : 0.97), 0.045), spoke).translateY(-R * (k.wheel.flat ? 0.37 : 0.49)));
  if (inlay) { turn.add(box(new THREE.BoxGeometry(0.024, 0.007, R * 1.5), inlay).translateY(-0.012)); if (k.wheel.spokes === 3) turn.add(box(new THREE.BoxGeometry(0.024, 0.05, 0.02), inlay).translateY(-R * 0.62)); }
  if (k.wheel.mark) turn.add(box(new THREE.BoxGeometry(0.036, 0.012, 0.022), new THREE.MeshBasicMaterial({ color: k.wheel.mark })).translateY(R));
  // Console between the seats, and the gear selector on it.
  const ch2 = k.console === 'high' ? 0.34 : k.console === 'low' ? 0.13 : 0.22, cy = 0.41 + ch2 / 2, cx = dashX - 0.7; put(box(pad(1.0, ch2, k.console === 'high' ? 0.27 : 0.2, 0.04), k.tunnel ? std(k.tunnel, 0.6, k.tunnel === '#8f9499' || k.tunnel === '#8d9297' ? 0.6 : 0) : trim), cx, cy, 0);
  const sx = k.high ? face - 0.05 : cx + 0.22, sy = k.high ? top - 0.25 : cy + ch2 / 2;
  if (k.high) put(box(pad(0.12, 0.1, 0.16, 0.03), trim), face - 0.04, top - 0.29, 0);
  if (k.knob) { put(box(new THREE.CylinderGeometry(0.027, 0.029, 0.02, 24), chrome), cx + 0.08, cy + ch2 / 2 + 0.01, 0); put(box(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 24), black), cx + 0.08, cy + ch2 / 2 + 0.011, 0); }
  if (k.grab) put(box(pad(0.26, 0.028, 0.028, 0.012), chrome), cx + 0.36, cy + ch2 / 2 + 0.07, -0.12, 0.55);
  if (k.shift === 'stick') { put(box(new THREE.CylinderGeometry(0.009, 0.012, 0.15, 10), chrome), sx, sy + 0.07, 0, 0.12); put(box(new THREE.SphereGeometry(0.027, 16, 12), chrome), sx - 0.018, sy + 0.155, 0); put(box(new THREE.CylinderGeometry(0.03, 0.045, 0.04, 12), black), sx, sy + 0.012, 0); }
  if (k.shift === 'lever') { put(box(pad(0.05, 0.1, 0.045, 0.018), black), sx, sy + 0.05, 0, 0.1); put(box(new THREE.BoxGeometry(0.052, 0.012, 0.047), chrome), sx - 0.005, sy + 0.075, 0, 0.1); }
  if (k.shift === 'stub') put(box(pad(0.045, 0.04, 0.035, 0.012), chrome), sx, sy + 0.02, 0);
  if (k.shift === 'dial') { put(box(new THREE.CylinderGeometry(0.032, 0.034, 0.022, 28), chrome), sx, sy + 0.011, 0); put(box(new THREE.CylinderGeometry(0.024, 0.024, 0.024, 28), black), sx, sy + 0.012, 0); }
  return out;
}
