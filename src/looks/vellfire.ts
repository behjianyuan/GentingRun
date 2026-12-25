import type { Cockpit } from '../cockpit';
import type { Look } from '../more';
import { BLACK, Face, INK, Make, shade, T } from '../screens';

/** Toyota Vellfire 2.5 HEV Executive Lounge. Placeholder: the Proton X70 stretched to this car's size, with its own face and tail. No maker badges. */
export const look: Look = { id: 'vellfire', from: 'x70', full: true, rim: 'forge', box: 0.12, face: () => {} };
/** Right-hand-drive cockpit, in the terms of src/cockpit.ts. */
export const cockpit: Partial<Cockpit> = { wheel: { spokes: 3, trim: '#b4b9be' }, cluster: 'panel', glow: '#d0b48a', clusterInch: 12.3, screen: { kind: 'tablet', inch: 14 }, dash: { colour: '#141517', line: [[-0.3, 0.03], [-0.1, 0], [0, 0.03], [0.01, 0.08], [0.01, 0.14], [0.03, 0.16], [0.02, 0.25], [-0.06, 0.3]] }, vents: 'rect', shift: 'lever', console: 'high', seats: '#4a3226', hood: { w: 0.42, h: 0.1, l: 0.2, n: 3 }, stack: { w: 0.26, line: [[-0.3, 0.12], [0.03, 0.15], [0.05, 0.3], [0.12, 0.44]] } };
/** What the instruments show. */
export const cluster: Make = (glow) => ({ kmh: { x: 0.5, y: 0.45, h: 0.4, colour: '#fff' }, draw: (g, W, H) => { shade(g, W, H, '#0b1118', BLACK); T(g, 'km/h', W * 0.5, H * 0.75, H * 0.08, glow); } });
/** What the centre screen shows. */
export const centre: Face = { draw: (g, W, H) => { shade(g, W, H, '#1a222c', BLACK); T(g, '12:00', W * 0.5, H * 0.5, H * 0.16, INK); } };
