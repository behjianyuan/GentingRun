import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CarSpec } from './cars';
import type { Cockpit } from './cockpit';

/**
 * Five cockpits taken further than the table in cockpit.ts can describe: the Civic Type R, GR Supra, BMW 330i and both Teslas.
 * Each gets its own seats, its own console between them, and what its steering wheel and doors carry, from the same photographs
 * of the Malaysian right-hand-drive cars. x runs forward, z to the right; the driver sits at +z.
 */
export const FLAGSHIPS = ['civic-type-r', 'supra', 'bmw330i', 'tesla-3', 'tesla-y'];

type M = THREE.Material;
const std = (color: string, roughness: number, metalness = 0, map: THREE.Texture | null = null) => new THREE.MeshStandardMaterial({ color, roughness, metalness, map });
const glow = (color: string) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
const pad = (l: number, h: number, w: number, m: M, r = 0.02) => new THREE.Mesh(new RoundedBoxGeometry(l, h, w, 3, Math.min(r, l / 2.1, h / 2.1, w / 2.1)), m);
const slab = (l: number, h: number, w: number, m: M) => new THREE.Mesh(new THREE.BoxGeometry(l, h, w), m);
/** An upright cylinder, r at its foot and r2 at its top. */
const disc = (r: number, h: number, m: M, r2 = r, sides = 24) => new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, sides), m);
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, lean = 0, yaw = 0) => { o.position.set(x, y, z); o.rotation.set(0, yaw, lean); return o; };
const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
/** A two-tone check, repeated: carbon fibre when dark, patterned aluminium when bright. */
const weave = (a: string, b: string, nx: number, nz: number) => { const t = paint(16, 16, (g) => { g.fillStyle = a; g.fillRect(0, 0, 16, 16); g.fillStyle = b; g.fillRect(0, 0, 8, 8); g.fillRect(8, 8, 8, 8); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(nx, nz); return t; };
const RED = '#c2151c', WHITE = '#e4e3df', CHROME = () => std('#c9ced2', 0.25, 0.9), BLACK = () => std('#0b0c0d', 0.6), GLOSS = () => std('#060607', 0.12, 0.3), SWITCH = () => std('#2c2e31', 0.5, 0.3);

interface Seat {
  /** Length of the back, the colour you sit on, of the shell behind it and of the centre panels where they differ. */
  h: number; face: string; shell?: string; inlay?: string; w?: number; lean?: number;
  /** How far the side bolsters stand up, shoulder wings, a head restraint in one piece with the back, a separate thigh cushion, openings for harness straps. */
  bolster?: number; wings?: boolean; one?: boolean; thigh?: boolean; slots?: 1 | 2;
  /** Separate head restraints on posts, by how far across they sit. */
  rests?: number[];
}
/** One seat, or a bench when it is wide: x and z are the middle of its cushion, y the floor of the cushion. */
function chair(x: number, y: number, z: number, o: Seat) {
  const g = at(new THREE.Group(), x, y, z), back = at(new THREE.Group(), -0.2, 0.05, 0, o.lean ?? 0.32), w = o.w ?? 0.5, b = o.bolster ?? 0, len = o.h, face = std(o.face, 0.62), shell = std(o.shell ?? o.face, 0.5), inlay = o.inlay ? std(o.inlay, 0.8) : face, cl = o.thigh ? 0.4 : 0.5, c0 = 0.06 - (0.5 - cl) / 2;
  g.add(back, at(pad(cl, 0.13, w - (b ? 0.1 : 0), face, 0.05), c0, 0.01, 0)); back.add(at(pad(o.shell ? 0.07 : 0.1, len, w - (b ? 0.08 : 0), face, 0.035), o.shell ? 0 : -0.015, len / 2, 0)); if (o.shell) back.add(at(pad(0.05, len - 0.01, w - (b ? 0.1 : 0.02), shell, 0.02), -0.045, len / 2, 0));
  if (o.thigh) g.add(at(pad(0.09, 0.118, w - 0.12, face, 0.04), 0.362, 0.012, 0));
  if (o.inlay) g.add(at(pad(cl - 0.14, 0.02, w * 0.45, inlay, 0.008), c0 + 0.02, 0.068, 0));
  if (o.inlay) back.add(at(pad(0.04, len * 0.7, (w - 0.1) * 0.56, inlay, 0.015), 0.022, len * 0.44, 0));
  if (b) for (const q of [-1, 1]) { g.add(at(pad(cl - 0.04, 0.11 + b, 0.085, face, 0.035), c0, 0.02 + b / 2, q * (w / 2 - 0.045))); back.add(at(pad(0.1 + b, len * 0.56, 0.08, face, 0.035), 0.03 + b / 2, len * 0.36, q * (w / 2 - 0.045))); if (o.wings) back.add(at(pad(0.1, len * 0.3, 0.075, face, 0.03), 0.02, len * 0.76, q * (w / 2 - 0.07))); }
  if (o.one) { back.add(at(pad(o.shell ? 0.07 : 0.1, 0.25, 0.29, face, 0.035), o.shell ? 0 : -0.015, len + 0.065, 0)); if (o.shell) back.add(at(pad(0.05, 0.24, 0.27, shell, 0.02), -0.045, len + 0.065, 0)); }
  for (const q of o.rests ?? []) { back.add(at(pad(0.1, 0.16, 0.25, face, 0.04), -0.005, len + 0.115, q)); for (const d of [-0.05, 0.05]) back.add(at(disc(0.005, 0.07, CHROME(), 0.005, 8), -0.015, len + 0.02, q + d)); }
  for (let i = 0; i < (o.slots ?? 0); i++) back.add(at(slab(0.112, 0.042, o.slots === 1 ? 0.13 : 0.07, std('#050506', 0.9)), -0.0175, len * 0.86, o.slots === 1 ? 0 : (i - 0.5) * 0.19));
  return g;
}
type Opt = Omit<Seat, 'h'> & { h?: number };
/** A seat belt hanging from its pillar. */
const belt = (x: number, y0: number, y1: number, z: number, colour: string) => at(slab(0.045, y1 - y0, 0.004, std(colour, 0.7)), x, (y0 + y1) / 2, z, 0.12);

/** Seats for one of the five, front and rear, or nothing for any other car. x is the middle of the front cushions and base their floor. */
export function flagSeats(s: CarSpec, x: number, base: number): THREE.Object3D[] | undefined {
  const len = s.h - 0.45 - base, rx = -s.wb / 2 + 0.5, bw = s.w - 0.52, hang = s.w / 2 - 0.168;
  const pair = (o: Opt, px = x, zs = [-0.37, 0.37], y = base) => zs.map((z) => chair(px, y, z, { h: len - (y - base), ...o })), bench = (o: Opt, px = rx, y = base, w = bw) => chair(px, y, 0, { h: len - (y - base), lean: 0.4, w, rests: [-0.4, 0.4], ...o });
  switch (s.id) {
    // Red suede buckets with black shells and two harness slots; the back is a black bench for two with cupholders between, and every belt is red.
    case 'civic-type-r': return [...pair({ face: RED, shell: '#0e0e10', bolster: 0.06, wings: true, one: true, slots: 2 }), bench({ face: '#151517', inlay: '#1d1d20' }), ...[-1, 1].flatMap((q) => [belt(x - 0.33, base, s.h - 0.42, q * hang, RED), belt(rx - 0.38, base, s.h - 0.45, q * (hang - 0.02), RED)]), ...[0.035, -0.045].map((d) => at(disc(0.034, 0.006, BLACK()), rx + 0.2 + d, base + 0.078, 0))];
    // Low leather and suede seats whose head restraints are part of the back, with one opening under them.
    case 'supra': return pair({ face: '#17181a', inlay: '#2b2c30', bolster: 0.055, wings: true, one: true, slots: 1 });
    // Sports seats: deep bolsters, a thigh cushion that pulls out, head restraints on posts.
    case 'bmw330i': return [...pair({ face: '#17181a', inlay: '#202124', bolster: 0.045, thigh: true, rests: [0] }), bench({ face: '#17181a', inlay: '#202124', rests: [-0.4, 0, 0.4] })];
    case 'tesla-3': return [...pair({ face: '#1b1c1f', inlay: '#26272b', bolster: 0.04, one: true }), bench({ face: '#1b1c1f', rests: [-0.4, 0, 0.4] })];
    // The long Model Y seats six in white: two chairs with armrests in the middle row, and a low bench for two behind them.
    case 'tesla-y': return [...pair({ face: WHITE, shell: '#111214', bolster: 0.035, one: true }), ...pair({ face: WHITE, shell: '#111214', bolster: 0.03, one: true }, rx + 0.12, [-0.36, 0.36]).map((c, i) => { c.add(at(pad(0.3, 0.04, 0.06, std(WHITE, 0.62), 0.018), -0.02, 0.2, i ? -0.25 : 0.25)); return c; }), bench({ face: WHITE, shell: '#111214', rests: [-0.3, 0.3], lean: 0.24, h: len - 0.14 }, rx - 0.5, base + 0.02, bw - 0.24)];
  }
}

/** Shift paddles behind the rim. */
const paddles = (turn: THREE.Object3D, m: M) => { for (const q of [-1, 1]) turn.add(at(pad(0.008, 0.055, 0.05, m, 0.004), 0.036, 0.022, q * 0.118)); };
/** A bright frame down the lower spoke, open in the middle. */
const fork = (turn: THREE.Object3D, m: M, y: number, len: number) => { for (const q of [-1, 1]) { const bar = at(slab(0.026, len, 0.006, m), 0, y, q * 0.027); bar.rotation.x = q * -0.13; turn.add(bar); } };

/**
 * What one of the five adds in front of the driver and between the seats, or nothing for any other car. It takes over the top of the
 * console from cockpit(), so the gear selector, cupholders and armrest here are the only ones. ct is the console's upper surface
 * and turn the part of the steering wheel that rotates; fx gives where the dashboard's face is at a depth below its top.
 */
export function flagship(s: CarSpec, k: Cockpit, dashX: number, top: number, ct: number, turn: THREE.Object3D, fx: (v: number, z?: number) => number): THREE.Object3D[] | undefined {
  if (!FLAGSHIPS.includes(s.id)) return;
  const out: THREE.Object3D[] = [], add = <T extends THREE.Object3D>(first: T, ...more: THREE.Object3D[]) => { out.push(first, ...more); return first; }, W = s.w, cx = dashX - 0.7, chrome = CHROME(), black = BLACK(), gloss = GLOSS(), sw = SWITCH(), R = 0.182;
  const cups = (x: number, z: number, y = ct, rim?: M) => { add(at(disc(0.036, 0.006, std('#050506', 0.9)), x, y + 0.004, z)); if (rim) add(at(new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.004, 6, 24).rotateX(Math.PI / 2), rim), x, y + 0.006, z)); };
  /** A rotary controller with its ring of shortcut buttons. */
  const controller = (x: number, y: number, z: number) => { add(at(disc(0.027, 0.02, chrome, 0.025), x, y + 0.01, z), at(disc(0.02, 0.022, black), x, y + 0.011, z)); for (const [dx, dz] of [[0.042, -0.02], [0.042, 0.02], [-0.042, -0.02], [-0.042, 0.02]]) add(at(slab(0.02, 0.004, 0.03, sw), x + dx, y + 0.002, z + dz)); };
  const pedals = (n: number) => { const alu = std('#b9bdc1', 0.4, 0.8); for (let i = 0; i < n; i++) { const gas = i === n - 1; add(at(pad(0.012, gas ? 0.13 : 0.06, gas ? 0.045 : 0.06, alu, 0.005), dashX - 0.1, gas ? 0.5 : 0.53, 0.37 + (gas ? 0.13 : n === 3 ? -0.12 + i * 0.12 : -0.02), -0.5)); } };
  if (s.id === 'civic-type-r') {
    const suede = std('#131315', 0.95), alu = std('#b9bdc1', 0.35, 0.85), red = std(RED, 0.6), sz = -0.012;
    // The console is aluminium only round the shifter: black from the cupholders back.
    add(at(pad(0.6, 0.23, 0.21, suede, 0.04), cx - 0.21, ct - 0.11, 0), at(pad(0.3, 0.05, 0.19, suede, 0.02), cx - 0.32, ct + 0.028, 0)); for (const z of [-0.07, 0.07]) add(at(slab(0.28, 0.002, 0.003, red), cx - 0.32, ct + 0.0525, z)); cups(cx - 0.02, 0, ct + 0.005, sw); cups(cx - 0.103, 0, ct + 0.005, sw);
    // Leather boot, short lever and the teardrop knob; the drive mode switches run down the driver's side, +R in red first.
    add(at(slab(0.15, 0.004, 0.1, black), cx + 0.24, ct + 0.001, sz), at(disc(0.058, 0.075, std('#101011', 0.7), 0.014, 4), cx + 0.245, ct + 0.038, sz, 0, Math.PI / 4), at(disc(0.006, 0.07, alu, 0.006, 8), cx + 0.243, ct + 0.1, sz, 0.1), at(disc(0.011, 0.032, alu, 0.021, 20), cx + 0.239, ct + 0.133, sz, 0.1));
    const knob = add(at(new THREE.Mesh(new THREE.SphereGeometry(0.024, 20, 14), alu), cx + 0.237, ct + 0.156, sz)); knob.scale.y = 1.12;
    for (let i = 0; i < 5; i++) add(at(slab(0.023, 0.006, 0.03, i ? sw : red), cx + 0.3 - i * 0.028, ct + 0.003, 0.068));
    add(at(slab(0.1, 0.004, 0.13, black), cx + 0.385, ct + 0.001, 0), at(slab(0.02, 0.001, 0.036, std('#e8c21a', 0.6)), cx + 0.36, ct + 0.0035, 0)); // charging tray and its label
    // The numbered plate on the passenger's side of the mesh.
    add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.058, 0.02).rotateY(-Math.PI / 2), std('#ffffff', 0.35, 0.6, paint(232, 80, (g, w, h) => { g.fillStyle = '#c9ced2'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181a'; g.fillRect(0, h * 0.52, w, h * 0.48); g.fillStyle = RED; g.font = `italic 900 ${h * 0.5}px sans-serif`; g.textBaseline = 'middle'; g.fillText('R', w * 0.74, h * 0.28); g.fillStyle = '#17181a'; g.font = `700 ${h * 0.3}px sans-serif`; g.fillText('TYPE', w * 0.36, h * 0.28); g.fillStyle = '#e6e8ea'; g.font = `600 ${h * 0.3}px sans-serif`; g.fillText('R-03127', w * 0.2, h * 0.77); }))), fx(0.1) - 0.0166, top - 0.1, -(W / 2 - 0.34)));
    pedals(3);
  }
  if (s.id === 'supra') {
    const leather = std('#17181a', 0.6), carbon = std('#ffffff', 0.4, 0.3, weave('#17181a', '#2b2d31', 64, 30)), sz = 0.01, sx = cx + 0.05;
    add(at(slab(0.46, 0.004, 0.21, carbon), cx + 0.19, ct + 0.002, 0));
    // The automatic's stubby selector with its park button, the controller ahead of it on the passenger's side, and the switches behind.
    add(at(slab(0.11, 0.004, 0.06, gloss), sx, ct + 0.005, sz), at(pad(0.042, 0.055, 0.036, leather, 0.013), sx, ct + 0.032, sz, 0.14), at(slab(0.022, 0.003, 0.02, chrome), sx - 0.004, ct + 0.06, sz, 0.14), at(slab(0.02, 0.004, 0.026, sw), sx - 0.042, ct + 0.008, sz)); controller(cx + 0.27, ct + 0.004, -0.05);
    for (let i = 0; i < 3; i++) add(at(slab(0.03, 0.005, 0.024, sw), sx + 0.035 - i * 0.036, ct + 0.006, 0.075));
    // Two cupholders in a leather pad where an armrest would be, and a cubby behind them.
    add(at(pad(0.4, 0.05, 0.25, leather, 0.022), cx - 0.28, ct + 0.02, 0)); cups(cx - 0.14, 0, ct + 0.042, sw); cups(cx - 0.225, 0, ct + 0.042, sw); add(at(slab(0.12, 0.004, 0.11, black), cx - 0.37, ct + 0.0445, 0));
    // Knee pads either side, and on the driver's side the wall that climbs from the console to the dashboard.
    for (const q of [-1, 1]) add(at(pad(0.36, 0.15, 0.03, leather, 0.014), cx + 0.25, ct - 0.065, q * 0.142)); add(at(pad(0.36, 0.04, 0.04, leather, 0.018), cx + 0.28, ct + 0.012, 0.118, 0.2));
    paddles(turn, std('#7d8287', 0.4, 0.7));
  }
  if (s.id === 'bmw330i') {
    const leather = std('#17181a', 0.6), alu = std('#ffffff', 0.45, 0.7, weave('#7d8287', '#9a9fa4', 44, 18)), ix = cx, iy = ct + 0.0135;
    // Patterned aluminium from the dash back to the armrest, the roller cover's lip across it, and the gloss island in a bright frame.
    add(at(slab(0.58, 0.004, 0.23, alu), cx + 0.17, ct + 0.002, 0), at(slab(0.006, 0.007, 0.19, chrome), cx + 0.13, ct + 0.004, 0), at(pad(0.215, 0.012, 0.165, chrome, 0.02), ix, ct + 0.006, 0), at(pad(0.203, 0.014, 0.153, gloss, 0.018), ix, ct + 0.0065, 0));
    controller(ix + 0.035, iy, -0.034);
    // Driver's side: the selector toggle in its well with park behind it, then the start button; mode switches and parking brake along the back.
    add(at(slab(0.07, 0.002, 0.04, black), ix + 0.03, iy + 0.001, 0.045), at(pad(0.028, 0.02, 0.03, chrome, 0.008), ix + 0.04, iy + 0.01, 0.045, 0.25), at(slab(0.02, 0.003, 0.03, sw), ix - 0.005, iy + 0.002, 0.045), at(disc(0.015, 0.006, chrome), ix - 0.045, iy + 0.003, 0.048), at(disc(0.011, 0.008, std('#1a1b1d', 0.4)), ix - 0.045, iy + 0.003, 0.048));
    for (let i = 0; i < 4; i++) add(at(slab(0.02, 0.003, 0.026, sw), ix - 0.075, iy + 0.002, 0.018 - i * 0.03));
    add(at(pad(0.36, 0.055, 0.25, leather, 0.022), cx - 0.3, ct + 0.022, 0), at(slab(0.34, 0.002, 0.004, std('#3a3c40', 0.7)), cx - 0.3, ct + 0.05, 0)); // the armrest opens in two halves
    // The M wheel: thick grips at quarter to three, bright frames round the switches, a forked lower spoke with three stripes at its foot, paddles behind.
    const grip = std(k.wheel.rim ?? '#111214', 0.6); for (const q of [-1, 1]) { turn.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.0205, 12, 22, 1.3).rotateZ(-0.65).rotateY((q * -Math.PI) / 2), grip)); for (const y of [-0.0245, 0.0245]) turn.add(at(slab(0.004, 0.004, 0.062, chrome), -0.0145, y, q * 0.105)); turn.add(at(slab(0.004, 0.053, 0.004, chrome), -0.0145, 0, q * 0.136)); }
    fork(turn, chrome, -0.094, 0.085); ['#6fb1e6', '#1d3f8f', '#d2232a'].forEach((c, i) => turn.add(at(slab(0.027, 0.007, 0.005, glow(c)), 0, -0.128, (i - 1) * 0.005))); paddles(turn, black);
  }
  if (s.id === 'tesla-3' || s.id === 'tesla-y') {
    const y = s.id === 'tesla-y', lift = y ? 0.1 : 0.03, ty = ct + lift, body = std(y ? WHITE : '#141517', 0.6), lid = std(y ? '#1d1e21' : '#3a3d41', 0.4, y ? 0.2 : 0.55), suede = std('#101012', 0.95), light = glow(k.dash.light ?? '#e8f0ff');
    // A taller console with a dark deck let into it: two phone pads sloping up to the screen, then two sliding lids with a bright strip where they meet.
    add(at(pad(1.0, lift + 0.06, 0.24, body, 0.028), cx, ty - (lift + 0.06) / 2, 0), at(slab(0.8, 0.004, 0.19, black), cx + 0.06, ty + 0.001, 0), at(slab(0.21, 0.006, 0.172, lid), cx + 0.165, ty + 0.003, 0), at(slab(0.17, 0.006, 0.172, lid), cx - 0.03, ty + 0.003, 0), at(slab(0.008, 0.009, 0.172, chrome), cx + 0.058, ty + 0.003, 0));
    add(at(slab(0.2, 0.012, 0.19, suede), cx + 0.365, ty + 0.034, 0, 0.36), at(slab(0.19, 0.016, 0.008, black), cx + 0.365, ty + 0.04, 0, 0.36), at(slab(0.012, 0.022, 0.19, black), cx + 0.273, ty + 0.008, 0, 0.36));
    add(at(pad(0.34, 0.05, 0.23, std(y ? WHITE : '#1b1c1f', 0.6), 0.022), cx - 0.32, ty + 0.022, 0));
    // The screen the rear passengers get, on the back of the console.
    const rear = add(at(pad(0.016, 0.105, 0.2, gloss, 0.006), cx - 0.503, ty - 0.055, 0, -0.12)); rear.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.085).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false, map: paint(256, 128, (g, w, h) => { g.fillStyle = '#10161b'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b3a46'; for (const x of [0.08, 0.39, 0.7]) g.fillRect(w * x, h * 0.2, w * 0.22, h * 0.42); g.fillStyle = '#9fb3c4'; for (let i = 0; i < 5; i++) g.fillRect(w * (0.14 + i * 0.16), h * 0.78, w * 0.08, h * 0.08); }) })), -0.0085, 0, 0));
    // The line of light leaves the dashboard at each end and runs back along the top of both doors.
    for (const q of [-1, 1]) { add(at(slab(0.01, 0.006, 0.09, light), fx(0.128) - 0.008, top - 0.128, q * (W / 2 - 0.19)), at(slab(1.12, 0.006, 0.004, light), dashX - 0.82, top - 0.128, q * (W / 2 - 0.157))); if (y) add(at(pad(0.52, 0.054, 0.079, body, 0.02), dashX - 0.95, top - 0.2, q * (W / 2 - 0.18)), at(slab(0.7, 0.11, 0.006, body), dashX - 0.86, top - 0.26, q * (W / 2 - 0.157))); }
    // The wheel is bare but for a scroll wheel in each spoke's plate, bright on the Model 3 Performance and dark on the Model Y; the lower spoke is forked.
    const plate = y ? std('#1c1d20', 0.5, 0.3) : std('#b4b9be', 0.35, 0.8); for (const q of [-1, 1]) turn.add(at(pad(0.03, 0.054, 0.092, plate, 0.02), -0.002, 0, q * 0.098)); fork(turn, plate, -0.1, 0.1);
    if (!y) pedals(2);
  }
  return out;
}
