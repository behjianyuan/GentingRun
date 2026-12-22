import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, Path } from './path';

export const SPACING = 32, HEIGHT = 9;
/** Keeps lamps of the downhill road apart from uphill ones when both are listed by distance. */
const DOWN = 1e5;
/** Beam shape. A street lantern throws extra light sideways, hence the gentle distance falloff. */
export const BEAM = { angle: (74 * Math.PI) / 180, penumbra: 0.1, decay: 0.3, range: 60 };
/** Relative light on level ground at a horizontal distance from a lamp. Same formula as the renderer. */
export function lampLight(dist: number, h = HEIGHT) {
  const d = Math.hypot(dist, h), c = h / d, a = Math.cos(BEAM.angle), b = Math.cos(BEAM.angle * (1 - BEAM.penumbra)), t = clamp((c - a) / (b - a), 0, 1);
  return (c * t * t * (3 - 2 * t) * clamp(1 - (d / BEAM.range) ** 4, 0, 1) ** 2) / d ** BEAM.decay;
}
export interface Lamp { s: number; x: number; y: number; z: number; ground: number; lat: number; pole: number; psi: number; grade: number; canopy: boolean }

export function layLamps(p: Path, phase: number, left = -1): Lamp[] {
  const out: Lamp[] = [], pl = p.plaza;
  for (let s = phase - Math.floor((phase - 6) / SPACING) * SPACING; s < p.length - 4; s += SPACING) {
    const at = p.at(s), half = p.halfAt(s), canopy = !!pl && s > pl.from && s < pl.to, lat = canopy ? p.laneCentre(-1) : left * Math.max(2.1, half - 6.5), h = canopy ? 6.35 : HEIGHT;
    // The head sits square to the road, so on a slope both neighbours still light the midpoint equally.
    const q = { x: at.x - Math.cos(at.psi) * at.grade * h, y: at.y, z: at.z - Math.sin(at.psi) * at.grade * h, psi: at.psi, grade: at.grade };
    out.push({ s, x: q.x - Math.sin(q.psi) * lat, y: q.y + h, z: q.z + Math.cos(q.psi) * lat, ground: q.y, lat, pole: left * (half + 1.75), psi: q.psi, grade: q.grade, canopy });
  }
  return out;
}

/** Street lighting: a moving window of real spotlights, with cheap light pools and glows for the distance. */
export class StreetLamps {
  private lights: THREE.SpotLight[] = []; private lamps: Lamp[]; private sets: Lamp[][]; private pools: THREE.Mesh; private glow: THREE.Points; private headMat = new THREE.MeshBasicMaterial({ color: '#ffe2b0', toneMapped: false }); private poolMat: THREE.MeshBasicMaterial;
  private power = 0; private near = -1;
  readonly shadowed: number;
  constructor(scene: THREE.Scene, up: Path, down: Path, low: boolean) {
    const phase = up.plaza!.s - 2; this.lamps = layLamps(up, phase); const other = layLamps(down, 11, 1); this.sets = [this.lamps, other]; const all = [...this.lamps, ...other];
    // Lamps behind, beside and ahead of the car cast shadows; the next few only light the road.
    this.shadowed = low ? 3 : 4; const plain = low ? 1 : 3;
    for (let i = 0; i < this.shadowed + plain; i++) {
      const l = new THREE.SpotLight('#ffcf94', 0, BEAM.range, BEAM.angle, BEAM.penumbra, BEAM.decay); l.visible = false;
      if (i < this.shadowed) { l.castShadow = true; l.shadow.mapSize.setScalar(low ? 1024 : 2048); l.shadow.camera.near = 0.6; l.shadow.bias = -0.0012; l.shadow.normalBias = 0.03; l.shadow.radius = 2; }
      scene.add(l, l.target); this.lights.push(l);
    }
    const steel = new THREE.MeshStandardMaterial({ color: '#8d9599', metalness: 0.4, roughness: 0.5 }), o = new THREE.Object3D();
    const posts = all.filter((l) => !l.canopy), pole = new THREE.CylinderGeometry(0.075, 0.13, HEIGHT + 1.1, 8).translate(0, (HEIGHT + 1.1) / 2 - 0.9, 0);
    const poles = new THREE.InstancedMesh(pole, steel, posts.length), arms = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.06, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), steel, posts.length);
    const hood = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.1, 0.85).translate(0, 0.17, 0), steel, posts.length), lens = new THREE.InstancedMesh(mergeGeometries([new THREE.BoxGeometry(0.26, 0.05, 0.66).translate(0, 0.09, 0)])!, this.headMat, all.length);
    posts.forEach((l, i) => {
      const n = [-Math.sin(l.psi), Math.cos(l.psi)], px = l.x + n[0] * (l.pole - l.lat), pz = l.z + n[1] * (l.pole - l.lat);
      o.scale.setScalar(1); o.rotation.set(0, -l.psi, 0); o.position.set(px, l.ground, pz); o.updateMatrix(); poles.setMatrixAt(i, o.matrix);
      o.position.set(px, l.y + 0.18, pz); o.rotation.set(0, -l.psi + (l.lat < l.pole ? Math.PI : 0), 0); o.scale.set(1, 1, Math.abs(l.lat - l.pole)); o.updateMatrix(); arms.setMatrixAt(i, o.matrix);
      o.scale.setScalar(1); o.rotation.set(0, -l.psi, 0); o.position.set(l.x, l.y, l.z); o.updateMatrix(); hood.setMatrixAt(i, o.matrix);
    });
    all.forEach((l, i) => { o.scale.setScalar(1); o.rotation.set(0, -l.psi, 0); o.position.set(l.x, l.y, l.z); o.updateMatrix(); lens.setMatrixAt(i, o.matrix); });
    for (const m of [poles, arms, hood, lens]) { m.frustumCulled = false; scene.add(m); } poles.castShadow = true;

    const disc = document.createElement('canvas'); disc.width = disc.height = 128; const g = disc.getContext('2d')!, im = g.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const r = (Math.hypot(x - 63.5, y - 63.5) / 63.5) * 31, v = 255 * (lampLight(r) / lampLight(0)); im.data.set([v, v, v, 255], (y * 128 + x) * 4); } g.putImageData(im, 0, 0);
    this.poolMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(disc), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.poolMat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb *= exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);\n#endif'); };
    // Pools are strips that follow the carriageway, so they never spill into the air on bends.
    this.pools = this.strips(all, up, down); scene.add(this.pools);

    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(all.flatMap((l) => [l.x, l.y, l.z]), 3));
    const halo = document.createElement('canvas'); halo.width = halo.height = 64; const h = halo.getContext('2d')!, gr = h.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,236,200,1)'); gr.addColorStop(0.12, 'rgba(255,214,150,.55)'); gr.addColorStop(0.4, 'rgba(255,190,110,.12)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); h.fillStyle = gr; h.fillRect(0, 0, 64, 64);
    this.glow = new THREE.Points(pg, new THREE.PointsMaterial({ size: 3.4, map: new THREE.CanvasTexture(halo), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); (this.glow.material as THREE.PointsMaterial).onBeforeCompile = this.poolMat.onBeforeCompile; this.glow.frustumCulled = false; scene.add(this.glow);
    this.set(0);
  }

  private fade = { value: new THREE.Vector4(1, 1, 1, 1) };
  private strips(all: Lamp[], up: Path, down: Path) {
    const v: number[] = [], u: number[] = [], id: number[] = [], ix: number[] = [], n = this.lamps.length, R = 31;
    all.forEach((l, k) => {
      const p = k < n ? up : down, base = v.length / 3; if (l.canopy) return; let rows = 0;
      for (let d = -28; d <= 28; d += 4) { const s = l.s + d; if (s < 0 || s > p.length) continue; const q = p.at(s), w = p.halfAt(s) + 1; for (const t of [-w, 0, w]) { const x = q.x - Math.sin(q.psi) * t, z = q.z + Math.cos(q.psi) * t; v.push(x, q.y + 0.045, z); u.push(0.5 + (x - l.x) / (2 * R), 0.5 + (z - l.z) / (2 * R)); id.push(k < n ? l.s : l.s + DOWN); } if (rows++) { const b = base + (rows - 1) * 3; for (const c of [0, 1]) ix.push(b - 3 + c, b - 2 + c, b + c, b - 2 + c, b + 1 + c, b + c); } }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('at', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(ix);
    const m = this.poolMat, old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.uniforms.win = this.fade; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float at; varying float vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=at;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAt; uniform vec4 win;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= (vAt < win.x ? 1. : smoothstep(win.y, win.z, vAt));'); };
    const k = new THREE.Mesh(g, m); k.frustumCulled = false; return k;
  }

  /** 0 switches everything off, 1 is full night brightness. */
  set(power: number) {
    this.power = power; for (const l of this.lights) l.visible = power > 0; this.pools.visible = this.glow.visible = power > 0; this.near = -1;
    this.headMat.color.set(power > 0 ? '#ffe9c4' : '#c9ced0'); this.poolMat.color.set('#ffcf94').multiplyScalar(0.075 * power); (this.glow.material as THREE.PointsMaterial).color.setScalar(power);
  }
  /** Real lights follow the car along whichever road it is on. */
  update(s: number, onUp = true) {
    if (!this.power) return; const set = this.sets[onUp ? 0 : 1], base = onUp ? 0 : DOWN; if (set !== this.lamps) { this.lamps = set; this.near = -1e9; }
    const n = this.shadowed, total = this.lights.length, f = (s - this.lamps[0].s) / SPACING, i = Math.floor(f), first = i - 1;
    // A lamp keeps its slot while it is in range, so nothing flickers when the window moves on.
    if (i !== this.near) {
      this.near = i;
      for (let k = first; k < first + total; k++) { const shadow = k < first + n, m = shadow ? ((k % n) + n) % n : n + ((k % (total - n)) + (total - n)) % (total - n), l = this.lights[m], a = this.lamps[k]; l.userData.lamp = k; if (!a) { l.intensity = 0; continue; } l.position.set(a.x, a.y, a.z); l.target.position.set(a.x + Math.cos(a.psi) * a.grade * 5, a.y - 5, a.z + Math.sin(a.psi) * a.grade * 5 + 0.001); l.target.updateMatrixWorld(); }
    }
    const last = first + total - 1;
    for (const l of this.lights) { const k = l.userData.lamp as number, a = this.lamps[k]; if (a) l.intensity = 8.8 * this.power * (a.canopy ? 0.75 : 1) * (k === last ? f - i : 1); }
    // Painted pools take over exactly where the real lights stop.
    const at = (k: number) => base + this.lamps[0].s + k * SPACING; this.fade.value.set(at(first) - 1, at(last - 1) + (f - i) * SPACING, at(last) + (f - i) * SPACING + 1, 0);
  }
}
