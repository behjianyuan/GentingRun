import * as THREE from 'three';
import { readout } from './cockpit';
import { Car } from './car';
import { CarSpec, chassisOf, tyreRadius } from './cars';
import { ALMERA } from './almera';
import { buildBody, Built, Design, wheel } from './body';
import { brake, cabin, groundShadow } from './cabin';
import { BMW330 } from './bmw330';
import { CITY } from './city';
import { CIVIC } from './civic';
import { CIVIC_FE } from './civicFE';
import { HRV } from './hrv';
import { MAZDA3 } from './mazda3';
import { S70 } from './s70';
import { VIOS } from './vios';
import { X70 } from './x70';
import { MORE, derive } from './more';
import { DRAWN } from './looks';
import * as f1 from './looks/f1-w17';

/** A car that is no smooth closed body: its own file builds all of it, and says where the driver's eye is (metres forward of the middle of the wheelbase, up from the road, to the right). */
export interface Custom { build(s: CarSpec): Built; eye: [number, number, number] }
export const CUSTOM: Record<string, Custom> = { 'f1-w17': f1 };
const LOOKED = Object.fromEntries(Object.entries(DRAWN).map(([id, d]) => [id, derive(d.look)]));
const design = (s: CarSpec): Design | null => MORE[s.id] ?? LOOKED[s.id] ?? (s.id.startsWith('mazda3') ? MAZDA3[`${s.body === 'hatch' ? 'hatch' : 'sedan'}${s.id.includes('-15-') ? '15' : ''}`] : s.id === 'city' ? CITY : s.id === 'civic-rs' ? CIVIC_FE.rs : s.id === 'civic-ehev' ? CIVIC_FE.ehev : s.id.startsWith('civic') ? CIVIC : s.id === 's70' ? S70 : s.id === 'vios' ? VIOS : s.id === 'almera' ? ALMERA : s.id === 'hrv' ? HRV : s.id === 'x70' ? X70 : s.id === 'bmw330i' ? BMW330 : null);

/** Simplified shape built from each car's real length, width, height and wheelbase. Faces +x. No maker badges. */
export class CarModel {
  readonly root = new THREE.Group(); private body = new THREE.Group(); private wheels: THREE.Group[] = []; private brake!: THREE.MeshStandardMaterial; private lamp!: THREE.MeshStandardMaterial; private beam = new THREE.SpotLight('#fff3da', 0, 80, 0.36, 1, 1); private lit = false;
  private pitch = 0; private roll = 0; private spin = 0; private under?: THREE.Object3D;
  constructor(spec: CarSpec) { this.root.rotation.order = 'YZX'; this.root.add(this.body); this.beam.visible = false; this.beam.position.set(2.5, 0.75, 0); this.beam.target.position.set(22, -0.7, 0); this.root.add(this.beam, this.beam.target); this.build(spec); }
  /** Headlights and tail lamps for evening and night. */
  private glow: THREE.MeshStandardMaterial[] = []; private stop: THREE.MeshStandardMaterial[] = [];
  lights(on: boolean) { for (const m of this.glow) m.emissiveIntensity = on ? 5 : 1.6; this.lit = on; this.beam.visible = on; this.beam.intensity = on ? 55 : 0; this.lamp.emissiveIntensity = on ? 4 : 0.9; }
  set(spec: CarSpec) { this.root.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat() as THREE.Material[]) m.dispose(); } }); this.body.clear(); for (const w of this.wheels) this.root.remove(w); this.wheels = []; if (this.under) this.root.remove(this.under); this.under = undefined; this.build(spec); }

  private build(s: CarSpec) { this.glow = []; this.stop = [];
    const own = CUSTOM[s.id], d = own ? null : design(s); if (own || d) {
      const m = own ? own.build(s) : buildBody(d!, s); this.lamp = m.lamp; this.brake = m.brake; this.glow = m.glow; this.stop = m.stop; for (const q of m.glow) q.emissiveIntensity = this.lit ? 5 : 1.6; this.lamp.emissiveIntensity = this.lit ? 4 : 0.9; this.body.add(...m.body);
      for (const w of m.wheels) { const g = new THREE.Group(), r = new THREE.Group(); r.add(w.mesh); g.add(r); g.position.set(w.x, w.y, w.z); g.add(w.hub ?? brake(w.x < 0 && s.rear ? s.rear : s.tyre, w.x > 0, Math.sign(w.z))); this.wheels.push(g); this.root.add(g); }
      if (!own) this.body.add(...cabin(s)); this.helm = this.body.getObjectByName('steer'); this.speedo = this.body.getObjectByName('speedo'); this.tacho = this.body.getObjectByName('tacho'); this.kmh = this.body.getObjectByName('kmh'); this.revs = this.body.getObjectByName('revs'); this.shown = 0; this.root.add((this.under = groundShadow(s))); return;
    }
    const std = (color: string, roughness: number, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
    const paint = new THREE.MeshPhysicalMaterial({ color: s.paint.hex, roughness: 0.36, metalness: s.paint.metal * 0.6, clearcoat: 1, clearcoatRoughness: 0.09 }), glass = std('#0d1318', 0.08, 0.6), dark = std('#17181a', 0.8), lamp = (this.lamp = std('#ffffff', 0.2, 0, { emissive: '#fff4d8', emissiveIntensity: this.lit ? 4 : 0.9 }));
    this.brake = std('#8c0d10', 0.3, 0, { emissive: '#ff1a12', emissiveIntensity: 0.25 });
    const F = s.l / 2, R = -s.l / 2, T = s.h, W = s.w, ax = s.wb / 2, wr = tyreRadius(s.tyre), belt = T * 0.63, hood = T * 0.6;
    // Real bodies narrow towards the nose, tail and roof.
    const taper = (x: number, y: number) => (1 - 0.13 * Math.min(1, Math.abs(x) / F) ** 5) * (1 - 0.17 * Math.max(0, (y - belt) / (T - belt))) * (y < 0.4 ? 0.97 : 1);
    const shape = (g: THREE.BufferGeometry) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * taper(p.getX(i), p.getY(i))); g.computeVertexNormals(); };
    const solid = (pts: [number, number][], w: number, m: THREE.Material, bevel: number) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: w - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 }); g.translate(0, 0, -(w - bevel * 2) / 2); shape(g); const k = new THREE.Mesh(g, m); k.castShadow = true; this.body.add(k); return k; };
    const arch = (cx: number): [number, number][] => Array.from({ length: 11 }, (_, i) => { const a = Math.PI - (i / 10) * Math.PI; return [cx + Math.cos(a) * 0.4, 0.3 + Math.sin(a) * 0.4] as [number, number]; });
    // Where the roof ends and the tail begins is what separates the three body styles.
    const tail = { sedan: { roof: -0.75, base: R + 0.72, deck: T * 0.665 }, fastback: { roof: -0.6, base: R + 0.42, deck: T * 0.675 }, hatch: { roof: R + 0.75, base: R + 0.22, deck: T * 0.66 } }[s.body], b = 0.08;
    solid([[R + 0.1, 0.27], ...arch(-ax), ...arch(ax), [F - 0.12, 0.27], [F - b, 0.4], [F - b, T * 0.42], [F - 0.28, T * 0.52], [ax - 0.32, hood], [0.85, belt - 0.02], [R + 0.5, tail.deck - b], [R + 0.12, tail.deck - b - 0.02], [R + b, T * 0.5], [R + b, 0.42]], W, paint, b);
    solid([[tail.base + 0.05, tail.deck - 0.06], [1.0, belt - 0.05], [0.2, T - 0.1], [-0.35, T - 0.075], [tail.roof, T - 0.12]], W - 0.14, glass, 0.07);
    solid([[tail.roof - 0.03, T - 0.075], [0.22, T - 0.075], [0.05, T - 0.04], [-0.4, T - 0.03], [tail.roof + 0.1, T - 0.05]], W - 0.13, paint, 0.035);
    const box = (x: number, y: number, z: number, a: number, h: number, c: number, m: THREE.Material, ry = 0, rz = 0) => { const k = new THREE.Mesh(new THREE.BoxGeometry(a, h, c), m); k.position.set(x, y, z * taper(x, y)); k.rotation.set(0, ry, rz); k.castShadow = true; this.body.add(k); };
    // Pillars split the glass; the rear pillar is painted.
    for (const z of [-1, 1]) {
      const side = z * (W / 2 - 0.066); box(-0.12, (belt + T) / 2 - 0.03, side, 0.07, T - belt - 0.1, 0.03, dark); box((tail.roof + tail.base) / 2 + 0.12, (tail.deck + T) / 2 - 0.05, side - z * 0.01, 0.16, (T - tail.deck) * 0.8, 0.05, paint, 0, -Math.atan2(tail.roof - tail.base, T - tail.deck));
      box(F - 0.2, T * 0.465, z * (W / 2 - 0.24), 0.24, 0.08, 0.36, lamp, z * 0.3); box(R + 0.12, T * 0.545, z * (W / 2 - 0.225), 0.16, 0.12, 0.4, this.brake, z * -0.2);
      box(0.72, belt + 0.06, z * (W / 2 + 0.05), 0.12, 0.11, 0.2, paint); box(0, 0.25, z * (W / 2 - 0.06), s.wb - 0.85, 0.08, 0.08, dark);
      for (const x of [0.25, -0.62]) box(x, belt - 0.13, z * (W / 2 + 0.005), 0.17, 0.025, 0.02, dark);
    }
    box(F - 0.05, T * 0.36, 0, 0.1, 0.15, W * 0.56, dark); box(F - 0.03, 0.29, 0, 0.1, 0.09, W * 0.66, dark); box(R + 0.03, 0.32, 0, 0.08, 0.13, W * 0.66, dark); box(R + 0.0, T * 0.43, 0, 0.03, 0.11, 0.48, std('#0c0c0d', 0.6));
    box(R + 0.06, T * 0.545, 0, 0.1, 0.025, W * 0.6, this.brake);
    if (s.body === 'hatch') box(R + 0.72, T - 0.05, 0, 0.26, 0.03, W * 0.68, paint);
    if (/RS|i-GT/.test(s.variant)) box(R + 0.24, tail.deck + 0.03, 0, 0.18, 0.03, W * 0.72, s.id === 's70' ? paint : std('#101112', 0.4));
for (const [x, z] of [[ax, -1], [ax, 1], [-ax, -1], [-ax, 1]]) { const g = new THREE.Group(), r = new THREE.Group(); r.add(wheel(s.tyre, 'ten', z)); g.add(r); g.position.set(x, wr, (z * s.track[x > 0 ? 0 : 1]) / 2); this.wheels.push(g); this.root.add(g); }
  }
  /** A small bump over the front or rear axle. */
  jolt(axle: number) { this.hop = 0.011; this.nod = axle ? -0.0028 : 0.0028; }
  private hop = 0; private nod = 0; private helm?: THREE.Object3D; private speedo?: THREE.Object3D; private tacho?: THREE.Object3D; /** Speed in figures and the cover of a rev bar, where the car's displays have them, and the speed now showing. */ private kmh?: THREE.Object3D; private revs?: THREE.Object3D; private shown = 0;
  update(c: Car, dt: number, along: number) {
    this.root.position.set(c.x, c.y + 0.01, c.z); this.root.rotation.set(0, -c.psi, Math.atan(c.grade * along));
    const k = Math.min(1, dt * 9); this.pitch += (c.ax * chassisOf(c.spec).pitch - this.pitch) * k; this.roll += (-c.ay * chassisOf(c.spec).roll - this.roll) * k; // body leans out of the bend
    const fade = Math.exp(-dt * 20); this.hop *= fade; this.nod *= fade; this.body.position.y = this.hop; this.body.rotation.set(this.roll, 0, this.pitch + this.nod); this.spin -= (c.vx / c.rw) * dt;
    if (this.helm) this.helm.rotation.x = c.steer * (this.helm.userData.ratio ?? 13); const sweep = (o: THREE.Object3D | undefined, v: number) => { if (o) o.rotation.x = o.userData.from + Math.min(1, v / o.userData.max) * (o.userData.to - o.userData.from); }, kmh = Math.abs(c.vx) * 3.6; sweep(this.speedo, kmh); sweep(this.tacho, c.rpm);
    if (this.kmh && Math.round(kmh) !== this.shown) readout(this.kmh, (this.shown = Math.round(kmh))); if (this.revs) this.revs.scale.z = Math.max(0.001, 1 - c.rpm / this.revs.userData.max); this.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? -c.steer : 0; w.children[0].rotation.z = this.spin; });
    this.brake.emissiveIntensity = c.braking ? 3.4 : this.lit ? 1 : 0.25; for (const m of this.stop) m.emissiveIntensity = this.brake.emissiveIntensity;
  }
}
