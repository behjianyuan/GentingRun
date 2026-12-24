import * as THREE from 'three';

export type Weather = 'clear' | 'mist' | 'rain';
/** What each kind of weather does: mist added to the air (fog density), and how much grip a wet road keeps. */
export const WEATHER: Record<Weather, { mist: number; grip: number }> = { clear: { mist: 0, grip: 1 }, mist: { mist: 0.008, grip: 1 }, rain: { mist: 0.004, grip: 0.78 } };

const N = 2200, R = 14, TOP = 9;
/** Streaks of rain in a box that travels with the camera; drops that leave it come back in on the far side. */
export class Rain {
  readonly root: THREE.LineSegments; private p = new Float32Array(N * 6); private last = new THREE.Vector3();
  constructor() {
    for (let i = 0; i < N; i++) this.p.set([(Math.random() * 2 - 1) * R, Math.random() * TOP, (Math.random() * 2 - 1) * R], i * 6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    this.root = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#dfe8ec', transparent: true, opacity: 0.55, depthWrite: false })); this.root.frustumCulled = false; this.root.visible = false;
  }
  update(cam: THREE.Vector3, dt: number) {
    if (!this.root.visible) return;
    // The box follows the camera, so the drops are moved back by the camera's own travel: driving into rain slants it towards you.
    const p = this.p, dx = cam.x - this.last.x, dz = cam.z - this.last.z, far = Math.hypot(dx, dz) > R; this.last.copy(cam); this.root.position.set(cam.x, cam.y - 3, cam.z);
    const wrap = (v: number) => (v > R ? v - 2 * R : v < -R ? v + 2 * R : v), sx = far ? 0 : dx, sz = far ? 0 : dz, len = 0.05; // seconds of fall drawn as one streak
    for (let i = 0; i < p.length; i += 6) {
      let y = p[i + 1] - 11 * dt; const x = wrap(p[i] - sx), z = wrap(p[i + 2] - sz); if (y < 0) y += TOP;
      p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = x + (sx / Math.max(dt, 0.001)) * len; p[i + 4] = y + 11 * len; p[i + 5] = z + (sz / Math.max(dt, 0.001)) * len;
    }
    this.root.geometry.attributes.position.needsUpdate = true;
  }
}
