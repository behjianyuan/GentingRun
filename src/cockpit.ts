import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mirrorGlass } from './body';
import { CarSpec } from './cars';
import { flagship } from './flagship';
import { drawnParts } from './looks';
import { CENTRE, CLUSTER, Draw, Face, numerals } from './screens';

/** What the driver sees in front of them, car by car. Sizes are real: screens in inches, the rest in metres. */
export interface Cockpit {
  /** Steering wheel: spokes, a flat bottom, the colour of the spokes' trim, of a marker at twelve o'clock and of the badge. */
  wheel: { spokes: 2 | 3; flat?: boolean; trim?: string; mark?: string; badge?: string; rim?: string; /** Flattened at the top too, the hub's shape, and scroll wheels in place of switches. */ square?: boolean; hub?: 'round' | 'trap' | 'rect'; scroll?: boolean };
  /** Instruments: two dials under a hood, a screen under a hood, a screen sharing one slab with the centre screen, a small screen on the column, or nothing. */
  cluster: 'dials' | 'panel' | 'joined' | 'column' | 'none'; /** How many round instruments: one big one, two, or three. */ dials?: 1 | 2 | 3; /** Their colour, and their size in inches where they are a screen. */ glow: string; clusterInch?: number;
  /** Centre screen: a tablet standing on the dash, a screen set into it, a tall one, or none. yaw turns it to the driver. */
  screen: { kind: 'tablet' | 'inset' | 'portrait' | 'none'; inch: number; yaw?: number; light?: boolean; /** Hung this far below the top of the dash, and this far towards the driver. */ drop?: number; z?: number };
  /** Dashboard: its colour, a strip of another colour across its face, a honeycomb mesh over that strip, a softer lower pad, a line of ambient light, and whether it wraps round the driver. */
  dash: { colour: string; band?: string; mesh?: boolean; pad?: string; light?: string; wrap?: boolean;
    /** Its outline seen from the side, from under the windscreen over the top and down the face: [metres towards the driver from the face, metres below the top]. */ line: Line;
    /** How round its corners are, how far below the top the soft pad runs from and to, and a tray let into the passenger's side. */ r?: number; padV?: [number, number]; shelf?: boolean;
    /** Height of its top above the road in metres, for a tall car whose windscreen starts lower than the usual place (0.47 below the roof), so the dash does not stand up behind the glass. */ top?: number };
  /** The hood over the instruments: width, height and length in metres, and its shape from the driver's seat (2 a round arch, 10 a box). */
  hood?: { w: number; h: number; l: number; n?: number };
  /** The centre stack below the screen: its width, its outline from the side like the dashboard's, and its colour where that differs. */
  stack?: { w: number; line: Line; colour?: string };
  vents: 'strip' | 'round' | 'rect' | 'tall' | 'pill'; /** Colour of the vents' rims. */ ventRing?: string;
  shift: 'stick' | 'lever' | 'stub' | 'dial' | 'none'; console: 'high' | 'normal' | 'low'; /** A grab handle for the passenger, a rotary controller behind the selector, the selector up on the dash, and the console's own colour. */ grab?: boolean; knob?: boolean; high?: boolean; tunnel?: string; /** A bridge with open storage under it. */ open?: boolean;
  /** Heating controls: three knobs, three large dials with displays, a row of buttons, or all on the screen. */ climate?: 'knobs' | 'dials' | 'buttons' | 'none';
  /** Stalks on the column, a hand brake, where the cupholders are, a tray for a phone ahead of the selector, a pop-up display over the instruments, a numbered plate, and a strip along the door tops ('paint' for the body's colour). */
  stalks?: 0 | 1 | 2; brake?: boolean; cups?: 'console' | 'dash' | 'none'; tray?: boolean; hud?: boolean; plate?: boolean; door?: string;
  /** A dash stripped of switches: no start button, hazard switch or glovebox handle. */ bare?: boolean;
  seats: string; /** Colour of the seats' centre panels, where it differs, and of the carpet. */ inserts?: string; floor?: string;
}
type Line = [number, number][];
const BASE: Cockpit = { wheel: { spokes: 3 }, cluster: 'dials', glow: '#e8eef2', screen: { kind: 'tablet', inch: 8 }, dash: { colour: '#141517', line: [[-0.3, 0], [0, 0], [0, 0.3]] }, vents: 'rect', shift: 'lever', console: 'normal', seats: '#26272b' };
const K = '#141517', SILVER = '#b4b9be', RED = '#a3161c';
const CIVIC: Line = [[-0.3, 0.02], [-0.06, 0], [0.01, 0.03], [0.005, 0.07], [-0.01, 0.08], [-0.01, 0.125], [0.015, 0.135], [0.03, 0.2], [0, 0.27], [-0.1, 0.3]];
const civic: Partial<Cockpit> = { wheel: { spokes: 3, trim: '#1d1e20', hub: 'trap' }, cluster: 'panel', glow: '#8fc4ff', clusterInch: 10.2, screen: { kind: 'tablet', inch: 9 }, dash: { colour: K, mesh: true, light: '#d2232a', line: CIVIC }, vents: 'strip', climate: 'knobs', shift: 'lever', console: 'normal', seats: '#1f2023', hood: { w: 0.4, h: 0.085, l: 0.22, n: 4 }, stack: { w: 0.24, line: [[-0.3, 0.14], [0.03, 0.2], [0.05, 0.3], [0.12, 0.46]] } };
const MAZDA3: Line = [[-0.3, -0.01], [-0.22, -0.01], [-0.05, 0.04], [-0.03, 0.075], [0.03, 0.1], [0.04, 0.16], [-0.01, 0.19], [-0.03, 0.3]];
const mazda3: Partial<Cockpit> = { ventRing: '#5d6266', wheel: { spokes: 3, trim: SILVER }, cluster: 'dials', dials: 3, glow: '#f2f2f2', screen: { kind: 'tablet', inch: 10.25, yaw: 0.15 }, dash: { colour: K, pad: '#1a1b1d', line: MAZDA3, r: 0.03, padV: [0.1, 0.17] }, vents: 'rect', shift: 'lever', console: 'normal', knob: true, seats: '#1f2023', hood: { w: 0.44, h: 0.115, l: 0.26, n: 2.2 }, stack: { w: 0.2, line: [[-0.3, 0.18], [-0.01, 0.19], [0.03, 0.32], [0.08, 0.46]] } };
const tesla: Partial<Cockpit> = { wheel: { spokes: 3, hub: 'trap', scroll: true }, bare: true, climate: 'none', tray: true, cluster: 'none', glow: '#9aa4ad', screen: { kind: 'tablet', inch: 15.4, drop: 0.07, light: true }, vents: 'strip', shift: 'none', console: 'normal', seats: '#1b1c1f' };
const jetour: Partial<Cockpit> = { tray: true, screen: { kind: 'tablet', inch: 15.6 }, vents: 'tall', shift: 'stub', console: 'high', knob: true, glow: '#7fd0ff' };
// From photographs of each car's Malaysian right-hand-drive model (paultan.org galleries, 2021 to 2026).
export const COCKPITS: Record<string, Partial<Cockpit>> = {
  s70: { tray: true, door: '#aeb4b9', wheel: { spokes: 3, flat: true, hub: 'trap', trim: SILVER }, cluster: 'panel', glow: '#4fd8d0', clusterInch: 10.25, screen: { kind: 'tablet', inch: 12.3 }, dash: { colour: K, band: '#0a0b0c', light: '#aeb4b9', line: [[-0.3, 0.03], [-0.1, 0], [0.015, 0.03], [0, 0.07], [-0.012, 0.08], [-0.012, 0.125], [0.025, 0.145], [0.02, 0.25], [-0.1, 0.31]] }, vents: 'strip', shift: 'stub', console: 'high', tunnel: '#1c1d20', seats: '#1f2023', hood: { w: 0.38, h: 0.105, l: 0.2, n: 2.6 }, stack: { w: 0.26, line: [[-0.3, 0.1], [0, 0.14], [0.06, 0.3], [0.1, 0.46]] } },
  // Bermaz's specification sheet (22 April 2026), the same for the 1.5L and 2.0L High Plus: black leather in the sedan, burgundy in the liftback; 10.25-inch centre display,
  // 7-inch TFT between two dials, head-up display thrown onto the windscreen (no pop-up panel), eight speakers. Bose, the 360-degree camera and black mirrors are the 2.0 High Plus SV's alone.
  'mazda3-sedan': mazda3,
  'mazda3-hatch': { ...mazda3, dash: { ...mazda3.dash!, pad: '#6b1a22' }, seats: '#701c25', door: '#6b1a22' },
  // Honda Malaysia's specification sheet (January 2025): the 1.5 RS has a 7-inch display beside a speedometer dial and no red outline round the vent strip; the e:HEV RS a 10.2-inch display and the red outline. Both: 9-inch screen, lever, half-leather seats.
  'civic-rs': { ...civic, cluster: 'dials', glow: '#f2f2f2', dash: { colour: K, mesh: true, line: CIVIC } },
  'civic-ehev': civic,
  'civic-type-r': { ...civic, plate: true, wheel: { spokes: 3, hub: 'trap', rim: '#1b1b1d', badge: '#d2232a' }, glow: '#ff4a3d', dash: { colour: K, mesh: true, line: CIVIC }, shift: 'stick', tunnel: '#8f9499', seats: '#c2151c', floor: '#a3161c' },
  city: { brake: true, climate: 'knobs', wheel: { spokes: 3, trim: '#2a2c2f' }, cluster: 'dials', glow: '#f2f2f2', screen: { kind: 'tablet', inch: 10 }, dash: { colour: K, band: '#55595d', light: '#d2232a', line: [[-0.3, 0.04], [-0.12, 0], [0, 0.03], [0.01, 0.08], [0.01, 0.13], [0.03, 0.15], [0.02, 0.25], [-0.06, 0.3]] }, vents: 'tall', shift: 'lever', console: 'low', seats: '#1c1d20', inserts: '#2b1719', hood: { w: 0.4, h: 0.1, l: 0.22, n: 3 }, stack: { w: 0.22, line: [[-0.3, 0.15], [0.03, 0.16], [0.05, 0.3], [0.1, 0.56]] } },
  vios: { cups: 'dash', wheel: { spokes: 3, trim: SILVER }, cluster: 'panel', glow: '#ffd9a8', clusterInch: 7, screen: { kind: 'tablet', inch: 9, z: 0.07 }, dash: { colour: K, pad: '#2a2320', light: '#aeb4b9', line: [[-0.3, 0.03], [-0.08, 0], [0, 0.04], [-0.02, 0.08], [-0.02, 0.12], [0.035, 0.15], [0.03, 0.22], [-0.03, 0.26], [-0.06, 0.3]], padV: [0.14, 0.23] }, vents: 'rect', shift: 'lever', console: 'normal', seats: '#1f2023', hood: { w: 0.36, h: 0.1, l: 0.2, n: 2.4 }, stack: { w: 0.2, line: [[-0.3, 0.2], [0.03, 0.22], [0.06, 0.36], [0.1, 0.5]] } },
  almera: { brake: true, wheel: { spokes: 3, flat: true, trim: SILVER }, cluster: 'dials', glow: '#f2f2f2', screen: { kind: 'inset', inch: 8 }, dash: { colour: K, pad: '#d9d2c2', line: [[-0.3, 0.03], [-0.1, 0], [0.01, 0.04], [0.02, 0.1], [0, 0.13], [0.03, 0.16], [0.02, 0.24], [-0.08, 0.3]], padV: [0.13, 0.22] }, vents: 'round', shift: 'lever', console: 'low', seats: '#d9d2c2', inserts: '#1c1d20', hood: { w: 0.37, h: 0.095, l: 0.2, n: 3 }, stack: { w: 0.24, line: [[-0.3, 0.02], [0.01, 0.04], [0.03, 0.3], [0.07, 0.56]] } },
  hrv: { climate: 'knobs', door: '#d2232a', wheel: { spokes: 3, trim: '#3a3c3f' }, cluster: 'dials', glow: '#dfe9f2', screen: { kind: 'tablet', inch: 8 }, dash: { colour: K, light: '#d2232a', line: [[-0.3, 0.01], [-0.04, 0], [0.01, 0.02], [0.01, 0.06], [-0.005, 0.07], [-0.005, 0.12], [0.02, 0.13], [0.02, 0.24], [-0.06, 0.3]], r: 0.012 }, vents: 'rect', shift: 'lever', console: 'normal', seats: '#1f2023', hood: { w: 0.38, h: 0.085, l: 0.2, n: 3.5 }, stack: { w: 0.22, line: [[-0.3, 0.13], [0.02, 0.13], [0.04, 0.3], [0.1, 0.46]] } },
  x70: { wheel: { spokes: 3, flat: true, trim: SILVER }, cluster: 'panel', glow: '#5aa8ff', screen: { kind: 'inset', inch: 12.3 }, dash: { colour: K, band: SILVER, line: [[-0.3, 0.03], [-0.1, 0], [0, 0.03], [0.01, 0.07], [0.01, 0.14], [0.03, 0.16], [0.02, 0.26], [-0.08, 0.3]] }, vents: 'rect', shift: 'lever', console: 'high', grab: true, seats: '#1f2023', hood: { w: 0.4, h: 0.11, l: 0.24, n: 2.6 }, stack: { w: 0.3, line: [[-0.3, 0], [0, 0.03], [0.03, 0.1], [0.05, 0.3], [0.14, 0.42]] } },
  bmw330i: { wheel: { spokes: 3, flat: true, trim: SILVER, badge: '#2a6fd6', rim: '#0d0d0e' }, cluster: 'joined', glow: '#ff6a5a', clusterInch: 12.3, screen: { kind: 'tablet', inch: 14.9 }, dash: { colour: K, band: '#8d9297', light: '#3d7bff', wrap: true, line: [[-0.3, 0.01], [-0.08, 0], [0, 0.03], [0.01, 0.07], [0.01, 0.13], [0.025, 0.14], [0.02, 0.2], [-0.04, 0.24], [-0.08, 0.3]] }, vents: 'rect', shift: 'stub', console: 'high', knob: true, tunnel: '#1c1d20', seats: '#17181a', stack: { w: 0.28, line: [[-0.3, 0.14], [0.025, 0.14], [0.04, 0.24], [0.12, 0.42]] } },
  'tesla-3': { ...tesla, stalks: 0, dash: { colour: K, band: '#2b2d30', light: '#e8f0ff', line: [[-0.3, 0], [-0.03, 0], [0, 0.015], [0, 0.06], [-0.02, 0.075], [-0.02, 0.12], [0, 0.125], [0, 0.15], [-0.25, 0.19]], r: 0.01 } },
  'tesla-y': { ...tesla, stalks: 1, dash: { colour: K, pad: '#6f7378', light: '#e8f0ff', line: [[-0.3, 0.01], [-0.04, 0], [0, 0.02], [0, 0.07], [-0.02, 0.08], [-0.02, 0.12], [0.005, 0.125], [0.005, 0.16], [-0.22, 0.21]], r: 0.012, padV: [0.02, 0.07] } }, // the fabric band across the dash
  ativa: { brake: true, door: RED, wheel: { spokes: 3, trim: SILVER }, cluster: 'panel', glow: '#ff6a3a', clusterInch: 7, screen: { kind: 'tablet', inch: 9, yaw: 0.08 }, dash: { colour: '#1a1b1d', band: '#7d8287', line: [[-0.3, 0.04], [-0.1, 0], [0, 0.03], [0.015, 0.09], [0, 0.13], [0.02, 0.15], [0.02, 0.24], [-0.06, 0.3]], r: 0.012 }, vents: 'rect', ventRing: '#c2151c', shift: 'lever', console: 'low', high: true, seats: RED, inserts: '#1c1d20', hood: { w: 0.34, h: 0.09, l: 0.2, n: 5 }, stack: { w: 0.24, line: [[-0.3, -0.01], [-0.02, -0.01], [0.03, 0.05], [0.04, 0.17], [0.06, 0.3], [0.09, 0.56]] } },
  cx3: { hud: true, climate: 'dials', wheel: { spokes: 3, trim: SILVER }, cluster: 'dials', dials: 1, glow: '#f2f2f2', screen: { kind: 'tablet', inch: 8 }, dash: { colour: K, pad: '#1f2022', line: [[-0.3, 0.02], [-0.12, 0], [-0.02, 0.03], [0, 0.07], [0.03, 0.09], [0.035, 0.15], [0, 0.17], [-0.02, 0.3]], r: 0.03, padV: [0.08, 0.16] }, vents: 'round', ventRing: '#c2151c', shift: 'lever', console: 'normal', knob: true, seats: '#1f2023', hood: { w: 0.3, h: 0.12, l: 0.22, n: 2 }, stack: { w: 0.2, line: [[-0.3, 0.17], [0, 0.17], [0.03, 0.3], [0.08, 0.46]] } },
  cx5: { wheel: { spokes: 3, trim: SILVER }, cluster: 'dials', dials: 3, glow: '#f2f2f2', screen: { kind: 'tablet', inch: 8 }, dash: { colour: K, pad: '#3a2a20', light: '#c9ced2', line: [[-0.3, 0.03], [-0.1, 0], [0, 0.03], [0.01, 0.07], [0, 0.09], [0, 0.13], [0.03, 0.15], [0.03, 0.21], [0, 0.23], [-0.05, 0.3]], padV: [0.14, 0.22] }, vents: 'rect', shift: 'lever', console: 'high', knob: true, seats: '#1f2023', hood: { w: 0.42, h: 0.115, l: 0.25, n: 2.3 }, stack: { w: 0.26, line: [[-0.3, 0.14], [0.03, 0.15], [0.05, 0.28], [0.14, 0.4]] } },
  'jetour-t1': { ...jetour, wheel: { spokes: 2, flat: true, square: true, hub: 'rect', trim: SILVER }, cluster: 'column', dash: { colour: K, band: '#0a0b0c', light: '#ff7a1a', line: [[-0.3, 0], [-0.03, -0.015], [0.01, 0], [0.01, 0.06], [-0.01, 0.07], [-0.01, 0.13], [0.02, 0.14], [0.02, 0.3]], r: 0.012 }, tunnel: '#8d9297', seats: '#1f2023', inserts: '#2a2623', stack: { w: 0.26, line: [[-0.3, 0.14], [0.02, 0.14], [0.04, 0.26], [0.12, 0.4]] } },
  'jetour-t2': { ...jetour, wheel: { spokes: 3, flat: true, hub: 'rect', trim: SILVER }, cluster: 'panel', dash: { colour: K, pad: '#4a4d51', line: [[-0.3, -0.01], [-0.1, -0.03], [0, -0.03], [0.005, 0], [0.005, 0.3]], r: 0.008, padV: [0.15, 0.21], shelf: true }, grab: true, seats: '#1f2023', hood: { w: 0.36, h: 0.09, l: 0.16, n: 9 }, stack: { w: 0.28, line: [[-0.3, 0.1], [0.005, 0.1], [0.03, 0.26], [0.12, 0.4]] }, open: true },
  x50: { tray: true, climate: 'none', door: RED, wheel: { spokes: 3, flat: true, trim: SILVER }, cluster: 'column', glow: '#5aa8ff', clusterInch: 8.88, screen: { kind: 'tablet', inch: 14.6 }, dash: { colour: K, pad: RED, line: [[-0.3, 0.01], [-0.05, 0], [0, 0.02], [0, 0.07], [-0.015, 0.08], [-0.015, 0.12], [0.03, 0.14], [0.035, 0.22], [-0.02, 0.25], [-0.08, 0.3]], padV: [0.13, 0.23] }, vents: 'strip', shift: 'none', console: 'high', tunnel: RED, seats: '#1f2023', stack: { w: 0.26, line: [[-0.3, 0.2], [0.03, 0.22], [0.05, 0.3], [0.12, 0.42]], colour: RED }, open: true },
  mx5: { brake: true, climate: 'dials', door: 'paint', wheel: { spokes: 3, trim: SILVER }, cluster: 'dials', dials: 3, glow: '#f2f2f2', screen: { kind: 'tablet', inch: 8.8 }, dash: { colour: K, line: [[-0.3, 0.02], [-0.15, 0], [-0.02, 0.03], [0.01, 0.08], [0.01, 0.13], [-0.005, 0.15], [-0.02, 0.3]], r: 0.03 }, vents: 'round', shift: 'lever', console: 'high', knob: true, seats: '#1b1c1e', hood: { w: 0.4, h: 0.1, l: 0.22, n: 2.4 }, stack: { w: 0.18, line: [[-0.3, 0.15], [0, 0.15], [0.02, 0.3], [0.06, 0.42]] } },
  'gr-yaris': { brake: true, climate: 'none', wheel: { spokes: 3, trim: '#2a2b2d', mark: '#d2232a' }, cluster: 'panel', glow: '#ffe9e4', clusterInch: 12.3, screen: { kind: 'portrait', inch: 10, yaw: 0.26 }, dash: { colour: '#1d1e20', line: [[-0.3, 0.02], [-0.08, 0], [0, 0.02], [0, 0.3]], r: 0.01 }, vents: 'round', shift: 'lever', console: 'high', seats: '#1b1c1e', hood: { w: 0.42, h: 0.14, l: 0.1, n: 10 }, stack: { w: 0.22, line: [[-0.3, 0.1], [0, 0.1], [0.03, 0.3], [0.1, 0.42]] } },
  supra: { wheel: { spokes: 3, trim: SILVER, rim: '#0d0d0e' }, cluster: 'panel', dials: 1, glow: '#ff3b30', clusterInch: 8.8, screen: { kind: 'tablet', inch: 8.8 }, dash: { colour: K, band: '#0a0b0c', light: '#c9ced2', wrap: true, line: [[-0.3, 0.01], [-0.1, 0], [-0.01, 0.03], [0, 0.07], [0.02, 0.09], [0.02, 0.14], [0, 0.16], [0, 0.22], [-0.06, 0.3]] }, vents: 'rect', shift: 'stub', console: 'high', knob: true, seats: '#17181a', hood: { w: 0.32, h: 0.085, l: 0.2, n: 3 }, stack: { w: 0.24, line: [[-0.3, 0.09], [0.02, 0.09], [0.04, 0.2], [0.14, 0.36]] } },
  // Arteon R-Line after the 2021 facelift: instruments on a 10.25-inch screen, the 9.2-inch screen set high in the middle over a line of vents and a touch panel for the heating, a stub of a selector.
  arteon: { wheel: { spokes: 3, flat: true, trim: SILVER, rim: '#0d0d0e' }, cluster: 'panel', glow: '#6fb6ff', clusterInch: 10.25, screen: { kind: 'tablet', inch: 9.2, drop: 0.09 }, dash: { colour: K, band: '#8d9297', light: '#6fb6ff', line: [[-0.3, 0.02], [-0.08, 0], [0, 0.025], [0.01, 0.06], [0, 0.075], [0, 0.125], [0.02, 0.14], [0.02, 0.24], [-0.06, 0.3]] }, vents: 'strip', shift: 'stub', console: 'high', climate: 'buttons', door: '#8d9297', tunnel: '#101113', seats: '#1b1c1e', inserts: '#3a3d42', hood: { w: 0.4, h: 0.1, l: 0.22, n: 5 }, stack: { w: 0.26, line: [[-0.3, 0.13], [0.02, 0.14], [0.04, 0.28], [0.12, 0.44]] } },
  // Saga Premium MC3, from photographs (carbase.my gallery, 2025): a 7-inch instrument screen and a 9-inch touchscreen under one sheet of glass, four pill-shaped vents with bright rims (the middle pair side by side under the screen),
  // a patterned strip across the dash, the heating's buttons between two knobs, a flat-bottomed wheel, a selector on a boot in a low console, a hand brake, and grey fabric seats with paler centres.
  saga: { brake: true, wheel: { spokes: 3, flat: true, trim: SILVER }, cluster: 'joined', glow: '#bfe0ff', clusterInch: 7, screen: { kind: 'tablet', inch: 9 }, dash: { colour: '#17181b', band: '#2b2d31', line: [[-0.3, 0.02], [-0.08, 0], [0, 0.03], [0.01, 0.07], [0.01, 0.13], [0.025, 0.145], [0.02, 0.24], [-0.06, 0.3]] }, vents: 'pill', ventRing: SILVER, climate: 'buttons', shift: 'lever', console: 'low', seats: '#232427', inserts: '#55585e', stack: { w: 0.22, line: [[-0.3, 0.14], [0.02, 0.15], [0.04, 0.3], [0.09, 0.54]] } },
  ...drawnParts('cockpit'),
};
/** The displays of every car, those with a file of their own in src/looks included. */
export const CLUSTERS = { ...CLUSTER, ...drawnParts('cluster') }, CENTRES = { ...CENTRE, ...drawnParts('centre') };
/** Variants that share a cabin share a cockpit: the Mazda 3's two engines, and the plug-in T2. */
export const cockpitKey = (id: string) => id.replace(/^mazda3-\d+-/, 'mazda3-').replace('jetour-t2-phev', 'jetour-t2');
const whose = new WeakMap<Cockpit, string>();
export const cockpitOf = (id: string): Cockpit => { const k = { ...BASE, ...COCKPITS[cockpitKey(id)] }; whose.set(k, cockpitKey(id)); return k; };

const std = (color: string, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const pad = (l: number, h: number, w: number, r = 0.03) => new RoundedBoxGeometry(l, h, w, 4, Math.min(r, l / 2.1, h / 2.1, w / 2.1));
/** How far towards the driver an outline reaches at a depth below the top; below its foot, where the foot is. */
const reach = (l: Line, v: number) => Math.max(...l.slice(1).map(([u1, v1], i) => { const [u0, v0] = l[i]; return v0 !== v1 && (v - v0) * (v - v1) <= 0 ? u0 + ((u1 - u0) * (v - v0)) / (v1 - v0) : v >= v1 && i === l.length - 2 ? u1 : -9; }));
/** An outline as a solid w wide with corners rounded to r, closed back under the windscreen, whose foot it slopes down to. Its origin is the face at the top. */
function solid(l: Line, w: number, r: number) {
  const p = [...l, [-0.46, l[l.length - 1][1]], [-0.46, l[0][1] + 0.16]].map(([u, v]) => new THREE.Vector2(-u, -v)), s = new THREE.Shape(), b = 0.008;
  p.forEach((c, i) => { const cut = (q: THREE.Vector2) => c.clone().lerp(q, Math.min(0.5, r / c.distanceTo(q))), m = cut(p[(i + p.length - 1) % p.length]), n = cut(p[(i + 1) % p.length]); if (i) s.lineTo(m.x, m.y); else s.moveTo(m.x, m.y); s.quadraticCurveTo(c.x, c.y, n.x, n.y); });
  return new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, b - w / 2);
}
/** Half an outline standing on its base, a wide and b tall: a round arch at n = 2, squarer as n grows. */
const arch = (a: number, b: number, n: number) => Array.from({ length: 25 }, (_, i) => { const c = Math.cos((i / 24) * Math.PI), q = Math.sin((i / 24) * Math.PI); return new THREE.Vector2(a * Math.sign(c) * Math.abs(c) ** (2 / n), b * q ** (2 / n)); });
const canvas = (w: number, h: number, draw: Draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** A lit display facing the driver, w wide and h tall, drawn by the caller on a canvas. */
const lit = (w: number, h: number, draw: Draw) => new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvas(1024, Math.max(64, Math.round((1024 * h) / w)), draw), toneMapped: false }));
// Round instruments: where each sits across the panel and how big it is. What each reads is the car's own (src/screens.ts).
const dialsAt = (n = 2) => (n === 1 ? [0.5] : n === 3 ? [0.2, 0.5, 0.8] : [0.24, 0.76]), dialR = (n: number, x: number) => (n === 1 ? 0.46 : n === 3 && x !== 0.5 ? 0.32 : 0.4);
/** A lit display with whatever moves on it: needles named 'speedo' and 'tacho', the speed in figures named 'kmh' and the cover of a rev bar named 'revs'. carModel moves them. */
export function show(w: number, h: number, f: Face) {
  const m = lit(w, h, f.draw), flat = (color: string, more = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...more }), deg = Math.PI / 180;
  for (const n of f.needles ?? []) { const L = n.r * h, g = new THREE.Group(); g.name = n.name; g.userData = { from: (n.a0 + 90) * deg, to: (n.a1 + 90) * deg, max: n.max }; g.position.set(-0.002, (0.5 - n.y) * h, (n.x - 0.5) * w); g.rotation.x = g.userData.from; g.add(new THREE.Mesh(new THREE.BoxGeometry(0.002, L * (1 - n.from), Math.min(0.003, Math.max(0.0016, L * 0.07))).translate(0, (L * (1 + n.from)) / 2, 0), flat(n.colour))); if (!n.from) g.add(new THREE.Mesh(new THREE.CylinderGeometry(L * 0.13, L * 0.13, 0.003, 16).rotateZ(Math.PI / 2), flat('#15171a'))); m.add(g); }
  if (f.kmh) { const dh = f.kmh.h * h, g = new THREE.Group(), ink = flat('#ffffff', { map: canvas(640, 96, numerals(f.kmh.colour)), alphaTest: 0.4 }); g.name = 'kmh'; g.userData.pitch = dh * 0.62; g.position.set(-0.0015, (0.5 - f.kmh.y) * h, (f.kmh.x - 0.5) * w); for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(new THREE.PlaneGeometry(dh * 0.667, dh).rotateY(-Math.PI / 2), ink)); readout(g, 0); m.add(g); }
  if (f.revs) { const r = f.revs, l = (r.x1 - r.x0) * w, c = new THREE.Mesh(new THREE.PlaneGeometry(l, r.h * h).rotateY(-Math.PI / 2).translate(0, 0, -l / 2), flat(r.colour)); c.name = 'revs'; c.userData.max = r.max; c.position.set(-0.001, (0.5 - r.y) * h, (r.x1 - 0.5) * w); m.add(c); }
  return m;
}
/** Sets a speed readout made by show() to a whole number: each square is moved to its figure on the strip of ten, and the row is kept centred. */
export function readout(o: THREE.Object3D, v: number) {
  const s = String(v); o.children.forEach((c, i) => { c.visible = i < s.length; if (!c.visible) return; const uv = (c as THREE.Mesh).geometry.attributes.uv; for (let j = 0; j < 4; j++) uv.setX(j, (+s[i] + (j & 1)) / 10); uv.needsUpdate = true; c.position.z = (i - (s.length - 1) / 2) * o.userData.pitch; });
}
/** The instruments and the centre screen, each drawn in the car's own style (src/screens.ts). */
const gauges = (w: number, h: number, k: Cockpit) => { const n = k.dials ?? 2; return show(w, h, CLUSTERS[whose.get(k)!](k.glow, dialsAt(n).map((x) => ({ x, r: dialR(n, x) })), w / h)); };
const screen = (w: number, h: number, k: Cockpit) => show(w, h, CENTRES[whose.get(k)!]);
let comb: THREE.Texture | undefined;
/** Honeycomb for a mesh strip of vents. */
function honeycomb() {
  comb ??= canvas(32, 32, (g) => { g.fillStyle = '#050607'; g.fillRect(0, 0, 32, 32); g.strokeStyle = '#4a5055'; g.lineWidth = 2.5; for (const [x, y] of [[8, 0], [24, 16], [8, 32], [-8, 16], [40, 16]]) { g.beginPath(); for (let i = 0; i < 7; i++) g.lineTo(x + Math.cos(i * 1.0472) * 9.5, y + Math.sin(i * 1.0472) * 9.5); g.stroke(); } }); comb.wrapS = comb.wrapT = THREE.RepeatWrapping;
  return comb;
}
/** The maker's initial for the wheel's badge: a plain letter, or BMW's quartered roundel. */
const initial = (id: string) => (/^(s70|x50|x70|ativa|saga|myvi)/.test(id) ? 'P' : /^(civic|city|hrv)/.test(id) ? 'H' : /^(mazda|cx|mx)/.test(id) ? 'M' : /^almera/.test(id) ? 'N' : /^bmw/.test(id) ? '' : /^jetour/.test(id) ? 'J' : /^arteon/.test(id) ? 'V' : 'T');
const emblem = (id: string, colour?: string): Draw => (g, W) => {
  const c = W / 2; g.fillStyle = '#0c0d0e'; g.fillRect(0, 0, W, W); g.fillStyle = initial(id) ? colour ?? '#c9ced2' : '#0c0d0e'; g.beginPath(); g.arc(c, c, c * 0.92, 0, 7); g.fill();
  if (!initial(id)) { for (let q = 0; q < 4; q++) { g.fillStyle = q % 2 ? '#f2f4f5' : '#2a6fd6'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c * 0.62, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2); g.fill(); } g.strokeStyle = '#c9ced2'; g.lineWidth = W * 0.04; g.beginPath(); g.arc(c, c, c * 0.9, 0, 7); g.stroke(); return; }
  g.fillStyle = colour ? '#f4f4f4' : '#17181a'; g.font = `800 ${Math.round(W * 0.6)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(initial(id), c, c * 1.06);
};

/**
 * Everything in front of the driver, for right-hand drive: dashboard, instruments, screen, steering wheel, controls, mirror, door
 * cards, console and gear selector. x runs forward and z to the right; dashX is the middle of the dashboard, top its upper surface.
 * The steering wheel's turning part is named 'steer', and the needles 'speedo' and 'tacho'.
 */
export function cockpit(s: CarSpec, dashX: number, top: number): THREE.Object3D[] {
  const k = cockpitOf(s.id), W = s.w, out: THREE.Object3D[] = [], trim = std(k.dash.colour, 0.8), black = std('#0b0c0d', 0.6), chrome = std('#c9ced2', 0.25, 0.9), slat = std('#2c2e31', 0.5, 0.3), face = dashX - 0.262, DZ = 0.37, inch = 0.0254;
  const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, lean = 0, yaw = 0) => { o.position.set(x, y, z); o.rotation.set(0, yaw, lean); out.push(o); return o; };
  const box = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m), slab = (l: number, h: number, w: number, m: THREE.Material) => box(new THREE.BoxGeometry(l, h, w), m);
  /** A round control facing the driver: a bright rim round a dark face. */
  const knob = (r: number, x: number, y: number, z: number, rim: THREE.Material = chrome) => { put(box(new THREE.CylinderGeometry(r, r * 1.08, 0.012, 24).rotateZ(Math.PI / 2), rim), x, y, z); put(box(new THREE.CylinderGeometry(r * 0.74, r * 0.74, 0.015, 24).rotateZ(Math.PI / 2), black), x, y, z); };
  const cw = (k.clusterInch ?? 10.25) * inch * 0.93, ch = cw * 0.36, sw = k.screen.inch * inch * (k.screen.kind === 'portrait' ? 0.53 : 0.87), sh = k.screen.inch * inch * (k.screen.kind === 'portrait' ? 0.85 : 0.49);
  // The dashboard itself, with whatever runs across its face.
  const line = k.dash.line, crest = top - Math.min(...line.filter(([u]) => u > -0.3).map(([, v]) => v)), fx = (v: number, z = 9) => face - Math.max(reach(line, v), k.stack && Math.abs(z) < k.stack.w / 2 ? reach(k.stack.line, v) : -9), [p0, p1] = k.dash.padV ?? [0.15, 0.28];
  put(box(solid(line, W - 0.4, k.dash.r ?? 0.02), trim), face, top, 0);
  if (k.stack) put(box(solid(k.stack.line, k.stack.w, 0.015), k.stack.colour ? std(k.stack.colour, 0.6) : trim), face, top, 0);
  if (k.dash.shelf) { put(slab(0.008, 0.06, 0.52, black), fx(0.09) - 0.002, top - 0.09, -0.4); put(box(pad(0.03, 0.014, 0.5, 0.006), std(k.dash.pad ?? '#2c2e31', 0.6)), fx(0.09) - 0.012, top - 0.125, -0.4); }
  if (k.dash.wrap) put(box(pad(0.5, 0.26, 0.09, 0.04), trim), dashX - 0.34, top - 0.17, 0.04, 0, 0.16); // a wall between driver and passenger
  if (k.dash.pad) put(box(pad(0.03, p1 - p0, W - 0.44, 0.012), std(k.dash.pad, 0.7)), fx((p0 + p1) / 2), top - (p0 + p1) / 2, 0);
  const strip = k.dash.band || k.dash.mesh || k.vents === 'strip';
  if (strip) { const m = k.dash.mesh ? new THREE.MeshStandardMaterial({ map: honeycomb(), roughness: 0.5, metalness: 0.4 }) : std(k.dash.band ?? '#08090a', 0.45, k.dash.band ? 0.3 : 0); if (m.map) { m.map = m.map.clone(); m.map.repeat.set((W - 0.46) / 0.03, 1.4); } put(slab(0.012, 0.042, W - 0.46, m), fx(0.1) - 0.006, top - 0.1, 0); if (!k.dash.mesh && !k.bare) put(slab(0.014, 0.004, W - 0.5, slat), fx(0.1) - 0.007, top - 0.1, 0); }
  if (k.dash.light) put(slab(0.01, 0.006, W - 0.46, new THREE.MeshBasicMaterial({ color: k.dash.light, toneMapped: false })), fx(0.128) - 0.008, top - 0.128, 0);
  if (k.plate) put(slab(0.004, 0.016, 0.05, chrome), fx(0.1) - 0.014, top - 0.1, -(W / 2 - 0.34));
  const ring = k.ventRing ? std(k.ventRing, 0.4) : chrome, inset = k.screen.kind === 'inset', mid = k.vents === 'pill' ? 0.078 : k.screen.inch * inch * 0.44 + 0.075;
  if (k.vents !== 'strip') for (const z of [W / 2 - 0.3, mid, -mid, -(W / 2 - 0.3)]) { const vy = inset && Math.abs(z) === mid ? top - 0.05 : top - 0.1, vz = inset && Math.abs(z) === mid ? Math.sign(z) * 0.08 : z, face = fx(top - vy, vz);
    if (k.vents === 'tall') { put(slab(0.02, 0.13, 0.055, chrome), face - 0.002, top - 0.12, z); put(slab(0.02, 0.115, 0.042, black), face - 0.005, top - 0.12, z); for (const d of [-0.009, 0.009]) put(slab(0.022, 0.11, 0.004, slat), face - 0.006, top - 0.12, z + d); }
    else if (k.vents === 'pill') { put(box(pad(0.02, 0.05, 0.14, 0.024), ring), face - 0.002, vy, vz); put(box(pad(0.02, 0.036, 0.126, 0.017), black), face - 0.005, vy, vz); for (const d of [-0.007, 0.007]) put(slab(0.022, 0.003, 0.11, slat), face - 0.006, vy + d, vz); }
    else if (k.vents === 'round') { knob(0.043, face - 0.008, top - 0.1, z, ring); put(slab(0.03, 0.006, 0.062, slat), face - 0.011, top - 0.1, z); put(slab(0.032, 0.016, 0.012, chrome), face - 0.012, top - 0.1, z); }
    else { if (k.ventRing) put(slab(0.02, 0.06, 0.13, ring), face - 0.002, vy, vz); put(slab(0.02, 0.05, 0.12, black), face - 0.004, vy, vz); for (const d of [-0.012, 0.012]) put(slab(0.022, 0.004, 0.114, slat), face - 0.005, vy + d, vz); put(slab(0.024, 0.03, 0.008, chrome), face - 0.006, vy, vz); }
  }
  // Heating controls under the screen, the hazard switch, the start button and the glovebox.
  const cy0 = inset ? top - 0.135 - sh : top - 0.215, hx = fx(top - cy0, 0) - 0.018, heat = k.climate ?? 'buttons';
  if (heat === 'knobs') for (const z of [-0.075, 0, 0.075]) knob(0.019, hx, cy0, z);
  if (heat === 'dials') for (const z of [-0.09, 0, 0.09]) { knob(0.029, hx, cy0, z); put(slab(0.002, 0.012, 0.026, new THREE.MeshBasicMaterial({ color: '#ff8a3a', toneMapped: false })), hx - 0.014, cy0, z); }
  if (heat === 'buttons') { put(slab(0.014, 0.036, 0.2, black), hx, cy0, 0); put(slab(0.002, 0.014, 0.07, new THREE.MeshBasicMaterial({ color: '#7fb6d9', toneMapped: false })), hx - 0.0075, cy0 + 0.006, 0); for (let i = -3; i <= 3; i++) put(slab(0.004, 0.006, 0.018, slat), hx - 0.0075, cy0 - 0.011, i * 0.026); for (const z of [-0.12, 0.12]) knob(0.014, hx, cy0, z); }
  if (!k.bare) {
    put(slab(0.006, 0.014, 0.02, std('#c21a1a', 0.5)), inset ? fx(0.05, 0) - 0.018 : fx(top - cy0 - 0.043, 0) - 0.018, inset ? top - 0.05 : cy0 + 0.043, 0); knob(0.014, fx(0.16) - 0.018, top - 0.16, DZ + 0.215);
    put(slab(0.003, 0.003, 0.36, black), fx(0.175) - 0.017, top - 0.175, -0.42); put(slab(0.003, 0.1, 0.003, black), fx(0.225) - 0.017, top - 0.225, -0.24); put(slab(0.004, 0.01, 0.07, chrome), fx(0.195) - 0.018, top - 0.195, -0.42);
  }
  if (k.cups === 'dash') for (const z of [W / 2 - 0.3, -(W / 2 - 0.3)]) put(box(new THREE.TorusGeometry(0.036, 0.005, 6, 24).rotateX(Math.PI / 2), black), fx(0.17) - 0.045, top - 0.17, z);
  // Instruments.
  if (k.cluster === 'dials' || k.cluster === 'panel') { // under a hood, sized to fit inside it
    const { w: hw, h: hh, l: hl, n = 3 } = k.hood ?? { w: 0.36, h: 0.095, l: 0.2 }, t = 0.012, a = hw / 2 - t, b = hh - t, f = 0.95 / ((0.135 / a) ** n + (0.082 / b) ** n) ** (1 / n), pod = put(new THREE.Group(), face + 0.02, crest - 0.004, DZ, -0.06), dial = gauges(0.27 * f, 0.082 * f, k);
    dial.position.set(0.034, 0.041 * f + 0.004, 0); pod.add(box(new THREE.ExtrudeGeometry(new THREE.Shape([...arch(hw / 2, hh, n), ...arch(a, b, n).reverse()]), { depth: hl, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-0.03, 0, 0), trim), box(new THREE.ShapeGeometry(new THREE.Shape(arch(a + 0.004, b + 0.004, n))).rotateY(-Math.PI / 2).translate(0.036, 0, 0), new THREE.MeshBasicMaterial({ color: '#05080a', side: THREE.DoubleSide })), dial);
    if (k.cluster === 'dials') for (const x of dialsAt(k.dials)) pod.add(box(new THREE.TorusGeometry(0.082 * f * dialR(k.dials ?? 2, x) + 0.006, 0.0035, 6, 32).rotateY(Math.PI / 2), chrome).translateX(0.031).translateY(0.041 * f * 0.92 + 0.004).translateZ((x - 0.5) * 0.27 * f));
  }
  if (k.cluster === 'column') { put(box(pad(0.02, ch + 0.014, cw + 0.014, 0.008), black), dashX - 0.23, crest + 0.02, DZ, -0.2); put(gauges(cw, ch, k), dashX - 0.2405, crest + 0.022, DZ, -0.2); }
  if (k.hud) put(slab(0.004, 0.055, 0.13, new THREE.MeshStandardMaterial({ color: '#9fc3d6', transparent: true, opacity: 0.3, roughness: 0.1 })), dashX - 0.05, crest + 0.115, DZ, -0.35);
  if (k.cluster === 'joined') { // one slab from behind the wheel to the middle of the car
    const z0 = DZ + cw / 2 + 0.02, z1 = -sw / 2 - 0.02, glass = put(box(pad(0.03, Math.max(ch, sh) + 0.03, z0 - z1, 0.012), black), dashX - 0.17, crest + Math.max(ch, sh) / 2 + 0.005, (z0 + z1) / 2, -0.12, 0.06);
    const a = gauges(cw, ch, k), b = screen(sw, sh, k); a.position.set(-0.017, 0, DZ - (z0 + z1) / 2); b.position.set(-0.017, 0, -(z0 + z1) / 2); glass.add(a, b);
  } else if (k.screen.kind !== 'none') {
    const drop = k.screen.drop ?? 0, y = inset ? top - 0.1 - sh / 2 : k.screen.kind === 'portrait' ? top - 0.07 + sh * 0.2 : crest + sh / 2 + 0.012 - drop, x = inset ? fx(0.1 + sh / 2, 0) - 0.012 : k.screen.kind === 'portrait' ? fx(0.1, 0) - 0.03 : drop ? fx(drop) - 0.03 : dashX - 0.2, frame = put(box(pad(0.018, sh + 0.016, sw + 0.016, 0.008), black), x, y, k.screen.z ?? 0, inset ? 0 : -0.14, k.screen.yaw ?? 0);
    const d = screen(sw, sh, k); d.position.x = -0.0095; frame.add(d); if (!inset && !drop && k.screen.kind === 'tablet') put(slab(0.03, 0.03, 0.06, black), x + 0.02, crest + 0.01, k.screen.z ?? 0); // its foot
  }
  // Steering wheel: the rim, spokes, switches and badge turn inside a raked mount that carries the stalks.
  const R = 0.182, mount = put(new THREE.Group(), dashX - 0.36, top - 0.045, DZ, -0.33), turn = new THREE.Group(); turn.name = 'steer'; mount.add(turn, box(new THREE.CylinderGeometry(0.035, 0.045, 0.2, 12).rotateZ(Math.PI / 2), black).translateX(0.1), box(pad(0.1, 0.09, 0.11, 0.03), black).translateX(0.07));
  for (let i = 0; i < (k.stalks ?? 2); i++) { const z = i ? -0.115 : 0.115; mount.add(box(new THREE.CylinderGeometry(0.007, 0.009, 0.15, 10).rotateX(Math.PI / 2), black).translateX(0.06).translateZ(z), box(new THREE.CylinderGeometry(0.011, 0.011, 0.035, 10).rotateX(Math.PI / 2), k.shift === 'none' && !k.bare && !i ? chrome : slat).translateX(0.06).translateZ(z * 1.55)); }
  const rim = new THREE.TorusGeometry(R, 0.0172, 14, 56).rotateY(Math.PI / 2), p = rim.attributes.position; if (k.wheel.flat) for (let i = 0; i < p.count; i++) { if (p.getY(i) < -R * 0.74) p.setY(i, -R * 0.74 + (p.getY(i) + R * 0.74) * 0.12); if (k.wheel.square && p.getY(i) > R * 0.86) p.setY(i, R * 0.86 + (p.getY(i) - R * 0.86) * 0.12); }
  rim.computeVertexNormals(); const grip = std(k.wheel.rim ?? '#111214', 0.6), spoke = std('#17181a', 0.7), inlay = k.wheel.trim ? std(k.wheel.trim, 0.35, 0.7) : undefined, low = -R * (k.wheel.flat ? 0.37 : 0.49);
  turn.add(box(rim, grip), box(pad(0.024, 0.05, R * 1.95, 0.01), spoke), box(k.wheel.hub === 'rect' ? pad(0.05, 0.085, 0.14, 0.012) : k.wheel.hub === 'trap' ? pad(0.05, 0.085, 0.115, 0.03) : new THREE.CylinderGeometry(0.058, 0.062, 0.05, 28).rotateZ(Math.PI / 2), std('#141516', 0.7)));
  turn.add(box(new THREE.CircleGeometry(0.021, 28).rotateY(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvas(64, 64, emblem(s.id, k.wheel.badge)), roughness: 0.3, metalness: 0.5 })).translateX(-0.0262));
  for (const z of [-0.105, 0.105]) { turn.add(box(pad(0.028, 0.042, 0.05, 0.008), slat).translateZ(z)); if (k.wheel.scroll) turn.add(box(new THREE.SphereGeometry(0.0095, 12, 8), chrome).translateZ(z).translateX(-0.012)); else for (const [dy, dz] of [[0.009, -0.011], [0.009, 0.011], [-0.009, -0.011], [-0.009, 0.011]]) turn.add(slab(0.004, 0.011, 0.015, black).translateX(-0.0145).translateY(dy).translateZ(z + dz)); }
  if (k.wheel.spokes === 3) turn.add(slab(0.022, R * (k.wheel.flat ? 0.72 : 0.97), 0.045, spoke).translateY(low));
  if (inlay) { for (const z of [-1, 1]) turn.add(slab(0.026, 0.006, R * 0.42, inlay).translateY(-0.027).translateZ(z * R * 0.6)); if (k.wheel.spokes === 3) turn.add(slab(0.024, 0.05, 0.022, inlay).translateY(-R * 0.62)); }
  if (k.wheel.mark) turn.add(slab(0.036, 0.012, 0.022, new THREE.MeshBasicMaterial({ color: k.wheel.mark })).translateY(R));
  // Rear-view mirror, and a card on each door with its armrest, handle and switches.
  const mirror = put(new THREE.Group(), dashX - 0.66, s.h - 0.175, 0, 0, 0.22); mirror.add(box(pad(0.028, 0.06, 0.23, 0.014), black), slab(0.003, 0.046, 0.21, mirrorGlass()).translateX(-0.015), slab(0.02, 0.07, 0.02, black).translateY(0.05).translateX(0.02));
  const doorTop = k.door === 'paint' ? new THREE.MeshPhysicalMaterial({ color: s.paint.hex, roughness: 0.36, metalness: s.paint.metal * 0.6, clearcoat: 1 }) : k.door ? std(k.door, 0.6) : undefined, dh = top - 0.03 - 0.43;
  for (const side of [-1, 1]) { const z = side * (W / 2 - 0.14);
    put(box(pad(1.1, dh, 0.03, 0.012), trim), dashX - 0.8, 0.43 + dh / 2, z); put(box(pad(0.5, 0.05, 0.075, 0.02), std(k.seats, 0.6)), dashX - 0.95, top - 0.2, z - side * 0.04); put(slab(0.09, 0.02, 0.012, chrome), dashX - 0.62, top - 0.1, z - side * 0.017);
    put(slab(0.16, 0.006, 0.05, black), dashX - 0.78, top - 0.172, z - side * 0.04); for (let i = 0; i < (side > 0 ? 4 : 1); i++) put(slab(0.022, 0.008, 0.02, slat), dashX - 0.73 - (i >> 1) * 0.05, top - 0.168, z - side * (0.03 + (i & 1) * 0.024));
    put(box(new THREE.CylinderGeometry(0.05, 0.05, 0.006, 20).rotateX(Math.PI / 2), slat), dashX - 0.5, 0.58, z - side * 0.017); // speaker
    if (doorTop) put(slab(1.08, 0.04, 0.008, doorTop), dashX - 0.8, top - 0.065, z - side * 0.017);
  }
  // Console between the seats: the gear selector, cupholders, armrest and whatever else the car keeps there.
  const ch2 = k.console === 'high' ? 0.34 : k.console === 'low' ? 0.13 : 0.22, cy = 0.41 + ch2 / 2, cx = dashX - 0.7, ct = cy + ch2 / 2; const cwd = k.console === 'high' ? 0.27 : 0.2, tun = k.tunnel ? std(k.tunnel, 0.6, k.tunnel === '#8f9499' || k.tunnel === '#8d9297' ? 0.6 : 0) : trim;
  if (k.open) { put(box(pad(1.0, 0.09, cwd, 0.03), tun), cx, ct - 0.045, 0); put(box(pad(0.5, ch2, cwd, 0.04), tun), cx - 0.25, cy, 0); } else put(box(pad(1.0, ch2, cwd, 0.04), tun), cx, cy, 0);
  const own = flagship(s, k, dashX, top, ct, turn, fx); if (own) return out.concat(own); // five cars fit out their own console and wheel (flagship.ts)
  const sx = k.high ? fx(0.25, 0) - 0.05 : cx + 0.22, sy = k.high ? top - 0.25 : ct;
  if (k.high) put(box(pad(0.12, 0.1, 0.16, 0.03), trim), fx(0.29, 0) - 0.04, top - 0.29, 0);
  if (!k.high) put(slab(0.2, 0.004, 0.11, black), sx, ct + 0.001, 0); // the selector's surround
  if (k.tray) { put(slab(0.17, 0.006, 0.12, chrome), cx + 0.4, ct + 0.002, 0); put(slab(0.16, 0.008, 0.11, black), cx + 0.4, ct + 0.003, 0); }
  if (k.cups !== 'dash' && k.cups !== 'none') for (const d of [0.02, -0.075]) { put(box(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 24), black), cx + d, ct + 0.002, k.brake ? -0.04 : 0); put(box(new THREE.TorusGeometry(0.036, 0.004, 6, 24).rotateX(Math.PI / 2), chrome), cx + d, ct + 0.004, k.brake ? -0.04 : 0); }
  if (k.brake) { put(box(pad(0.22, 0.032, 0.036, 0.012), black), cx - 0.02, ct + 0.04, 0.06, 0.2); put(box(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 12).rotateZ(Math.PI / 2), chrome), cx + 0.095, ct + 0.063, 0.06, 0.2); }
  put(box(pad(0.34, 0.05, k.console === 'high' ? 0.24 : 0.18, 0.02), std(k.seats, 0.6)), cx - 0.3, ct + 0.02, 0); // armrest
  if (k.knob) { put(box(new THREE.CylinderGeometry(0.027, 0.029, 0.02, 24), chrome), cx + 0.09, ct + 0.01, 0.05); put(box(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 24), black), cx + 0.09, ct + 0.011, 0.05); }
  if (k.grab) put(box(pad(0.26, 0.028, 0.028, 0.012), chrome), cx + 0.36, ct + 0.07, -0.12, 0.55);
  if (k.shift === 'stick') { put(box(new THREE.CylinderGeometry(0.009, 0.012, 0.15, 10), chrome), sx, sy + 0.07, 0, 0.12); put(box(new THREE.SphereGeometry(0.027, 16, 12), chrome), sx - 0.018, sy + 0.155, 0); put(box(new THREE.CylinderGeometry(0.03, 0.05, 0.05, 12), black), sx, sy + 0.02, 0); }
  if (k.shift === 'lever') { put(box(pad(0.05, 0.1, 0.045, 0.018), black), sx, sy + 0.05, 0, 0.1); put(slab(0.052, 0.012, 0.047, chrome), sx - 0.005, sy + 0.075, 0, 0.1); put(slab(0.11, 0.003, 0.012, chrome), sx, sy + 0.004, 0.04); }
  if (k.shift === 'stub') { put(box(pad(0.045, 0.04, 0.035, 0.012), chrome), sx, sy + 0.02, 0); put(slab(0.03, 0.006, 0.03, black), sx - 0.05, sy + 0.004, 0); }
  if (k.shift === 'dial') { put(box(new THREE.CylinderGeometry(0.032, 0.034, 0.022, 28), chrome), sx, sy + 0.011, 0); put(box(new THREE.CylinderGeometry(0.024, 0.024, 0.024, 28), black), sx, sy + 0.012, 0); }
  return out;
}
