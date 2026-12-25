import * as THREE from 'three';
import { Built, wheel } from '../body';
import { CarSpec, tyreRadius } from '../cars';
import { show } from '../cockpit';
import { BLACK, Face, INK, T } from '../screens';

/**
 * Mercedes-AMG F1 W17. Placeholder: plain blocks in the right places. Nothing here goes through the smooth bodies of src/body.ts: build() makes the
 * whole car, what the driver sees included. x runs forward from the middle of the wheelbase, y up from the road, z to the right. No maker badges.
 */
/** The driver's eye: metres forward, up and to the right. One seat, in the middle. */
export const eye: [number, number, number] = [-0.2, 0.8, 0];
/** The display on the steering wheel: speed, and a row of shift lights uncovered as revs rise. */
const face: Face = { kmh: { x: 0.5, y: 0.6, h: 0.42, colour: INK }, revs: { x0: 0.08, x1: 0.92, y: 0.14, h: 0.14, max: 13000, colour: BLACK }, draw: (g, W, H) => {
  g.fillStyle = BLACK; g.fillRect(0, 0, W, H); for (let i = 0; i < 15; i++) { g.fillStyle = i < 5 ? '#2fd04a' : i < 10 ? '#e0261c' : '#3d6bff'; g.fillRect(W * (0.08 + i * 0.056), H * 0.09, W * 0.045, H * 0.1); } T(g, 'km/h', W * 0.5, H * 0.9, H * 0.09, '#00d2be');
} };
export function build(s: CarSpec): Built {
  const body: THREE.Object3D[] = [], ax = s.wb / 2, std = (color: string, roughness: number, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const paint = new THREE.MeshPhysicalMaterial({ color: s.paint.hex, roughness: 0.35, metalness: s.paint.metal * 0.6, clearcoat: 1 }), carbon = std('#111315', 0.5), teal = std('#00a19b', 0.4);
  const lamp = std('#111315', 0.5), brake = std('#5a0a0d', 0.4, 0, { emissive: '#ff1a12', emissiveIntensity: 0.25 }); // an F1 car has no headlamps, so `lamp` lights nothing; `brake` is the rain light
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, lean = 0, to: { push(o: THREE.Object3D): unknown } = body) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.rotation.z = lean; k.castShadow = true; to.push(k); return k; }, box = (l: number, h: number, w: number) => new THREE.BoxGeometry(l, h, w);
  put(box(3.7, 0.03, 1.4), carbon, -0.15, 0.06, 0); put(new THREE.CylinderGeometry(0.1, 0.27, 2.0, 24).rotateZ(-Math.PI / 2), paint, 1.6, 0.36, 0); // floor, nose
  for (const z of [-1, 1]) { put(box(1.5, 0.46, 0.06), paint, -0.1, 0.34, z * 0.34); put(box(1.7, 0.38, 0.36), carbon, -0.75, 0.3, z * 0.55); } // cockpit sides, sidepods
  put(new THREE.CylinderGeometry(0.14, 0.32, 1.9, 24).rotateZ(Math.PI / 2), carbon, -1.4, 0.55, 0); put(box(1.0, 0.03, 0.3), teal, -0.1, 0.12, 0); // engine cover, seat
  put(box(0.42, 0.03, s.w - 0.1), carbon, 2.55, 0.12, 0); put(box(0.3, 0.03, 1.1), carbon, -2.45, 0.88, 0, 0.15); for (const z of [-1, 1]) { put(box(0.45, 0.2, 0.02), teal, 2.55, 0.18, z * (s.w / 2 - 0.05)); put(box(0.4, 0.6, 0.02), carbon, -2.45, 0.65, z * 0.55); } // wings and their end plates
  const halo = put(new THREE.TorusGeometry(0.36, 0.028, 10, 32, Math.PI).rotateZ(-Math.PI / 2).rotateX(Math.PI / 2), carbon, 0.05, 0.93, 0); halo.scale.x = 1.5; put(new THREE.CylinderGeometry(0.02, 0.03, 0.4, 10), carbon, 0.6, 0.74, 0, 0.25);
  put(box(0.03, 0.1, 0.08), brake, -2.62, 0.4, 0);
  const helm = new THREE.Group(); helm.name = 'steer'; helm.userData.ratio = 7; helm.position.set(0.28, 0.6, 0); const screen = show(0.12, 0.075, face); screen.position.x = -0.022; helm.add(screen, new THREE.Mesh(box(0.035, 0.15, 0.28), carbon)); body.push(helm); // turns with the front wheels
  const wheels = [[ax, -1], [ax, 1], [-ax, -1], [-ax, 1]].map(([x, z]) => { const t = x > 0 ? s.tyre : s.rear!; return { x, y: tyreRadius(t), z: (z * s.track[x > 0 ? 0 : 1]) / 2, mesh: wheel(t, 'tenDark', z) }; });
  return { body, wheels, lamp, brake, glow: [], stop: [] };
}
