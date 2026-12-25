import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CarSpec } from './cars';
import { cockpit, cockpitOf } from './cockpit';
import { flagSeats } from './flagship';
import { DRAWN } from './looks';

/**
 * Depth for a detailed car: the cabin seen through the glass, the soft shadow that sits it on the road, and the brakes
 * behind the spokes. Laid out from the wheelbase, width and height, for right-hand drive. Seats and dashboard are generic.
 */
const std = (color: string, roughness: number, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });

export function cabin(s: CarSpec): THREE.Object3D[] {
  const out: THREE.Object3D[] = [], AX = s.wb / 2 - (s.cab ?? 0), W = s.w, T = s.h, look = cockpitOf(s.id), leather = std(look.seats, 0.55), inlay = look.inserts ? std(look.inserts, 0.6) : undefined, base = 0.5 + (T - 1.44) * 0.6, // taller cars seat you higher
    trim = std('#141517', 0.8), dark = std('#08090a', 0.95);
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, lean = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.rotation.z = lean; out.push(k); return k; };
  const pad = (l: number, h: number, w: number, r = 0.05) => new RoundedBoxGeometry(l, h, w, 4, r);
  // Floor, and a rear shelf unless the car's look brings its own rows of seats: a third row sits where the shelf would cut through it. The dashboard, screens, wheel and console are each car's own (cockpit.ts).
  put(new THREE.BoxGeometry(2.9, 0.04, W - 0.34), look.floor ? std(look.floor, 0.95) : dark, -0.25, 0.4, 0); if (!DRAWN[s.id]?.seats) put(new THREE.BoxGeometry(0.75, 0.03, W - 0.56), trim, -s.wb / 2 - 0.14, T - 0.47, 0);
  out.push(...cockpit(s, AX - 0.5, look.dash.top ?? T - 0.47));
  // Two front seats and a rear bench, each with head restraints.
  const seat = (x: number, z: number, w: number, lean: number, rests: number[]) => { put(pad(0.5, 0.15, w), leather, x + 0.06, base + 0.01, z); const top = T - 0.4, len = top - base; put(pad(0.14, len, w, 0.06), leather, x - 0.2 - Math.sin(lean) * len * 0.5, base + len * 0.5, z, lean); if (inlay) { put(pad(0.03, len * 0.72, w * 0.5, 0.012), inlay, x - 0.13 - Math.sin(lean) * len * 0.5, base + len * 0.5, z, lean); put(pad(0.36, 0.03, w * 0.5, 0.012), inlay, x + 0.08, base + 0.085, z); } for (const q of rests) put(pad(0.1, 0.17, 0.25, 0.04), leather, x - 0.215 - Math.sin(lean) * (len + 0.1), top + 0.1, z + q, lean * 0.6); };
  const own = flagSeats(s, AX - 1.36, base) ?? DRAWN[s.id]?.seats?.(s, AX - 1.36, base); if (own) { out.push(...own); return out; } // some cars have seats of their own (flagship.ts, looks)
  for (const z of [-0.37, 0.37]) seat(AX - 1.36, z, 0.5, 0.32, [0]); if (!s.seats) seat(-s.wb / 2 + 0.5, 0, W - 0.52, 0.4, [-0.4, 0.4]);
  return out;
}

let blot: THREE.Texture | undefined;
/** The dark, soft-edged patch under every parked or moving car: it is what makes the body sit on the road instead of floating. */
export function groundShadow(s: CarSpec) {
  if (!blot) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!; g.filter = 'blur(13px)'; g.fillStyle = 'rgba(0,0,0,.9)'; g.beginPath(); g.roundRect(34, 30, 188, 68, 26); g.fill(); g.filter = 'blur(5px)'; g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect(42, 36, 172, 56, 20); g.fill(); blot = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s.l * 1.24, s.w * 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blot, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.position.y = 0.012; m.renderOrder = 1; return m;
}

/** Brake disc and caliper, sized to sit inside the rim. They steer with the wheel but do not spin. */
export function brake(t: CarSpec['tyre'], front: boolean, side: number) {
  const g = new THREE.Group(), R = Math.min((t.r * 25.4) / 2000 - 0.045, front ? 0.148 : 0.133), z = side * (t.w / 2000) * 0.34, steel = std('#8d9296', 0.36, 0.9, { side: THREE.DoubleSide });
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.07, R, 40), steel), hat = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.03, 24).rotateX(Math.PI / 2), std('#3f4347', 0.5, 0.7)); disc.position.z = z; hat.position.z = z;
  const grip = new THREE.Mesh(new THREE.TorusGeometry(R - 0.028, 0.03, 8, 14, 1.05).rotateZ(front ? 2.3 : -0.4), std('#2a2c2f', 0.55, 0.5)); grip.position.z = z; grip.scale.z = 0.8; g.add(disc, hat, grip); return g;
}
