import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './textures';

function paint(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => [number, number, number]) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.set(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
/** Leaf texture has a small opaque patch in this corner, used by trunks and crown cores. */
const SOLID = 0.03;
const solidUV = (g: THREE.BufferGeometry) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, SOLID, SOLID); return g; };
const trunk = (h: number, w: number) => solidUV(paint(new THREE.CylinderGeometry(w * 0.5, w, h, 6, 1).translate(0, h / 2, 0), () => [0.5, 0.4, 0.36]));

/** One clump of foliage: a dark core wrapped in leafy cards whose normals point outwards, so light rolls over the crown. */
function clump(r: () => number, x: number, y: number, z: number, s: number, cards: number) {
  const core = solidUV(paint(new THREE.IcosahedronGeometry(s * 0.52, 0).scale(1, 0.7, 1), () => [0.3, 0.34, 0.26])); core.computeVertexNormals();
  const parts: THREE.BufferGeometry[] = [core], n = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < cards; i++) {
    const a = i * 2.4 + r(), h = 1 - ((i + 0.5) / cards) * 1.45, k = Math.sqrt(Math.max(0, 1 - h * h)); n.set(Math.cos(a) * k, h, Math.sin(a) * k);
    const g = new THREE.PlaneGeometry(s * 1.5, s * 1.5), u = g.attributes.uv; for (let j = 0; j < 4; j++) u.setXY(j, 0.08 + u.getX(j) * 0.9, 0.08 + u.getY(j) * 0.9); g.rotateZ(r() * 6.28); q.setFromUnitVectors(v.set(0, 0, 1), n); g.applyQuaternion(q); g.applyQuaternion(q.setFromEuler(e.set((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9))); g.translate(n.x * s * 0.6, n.y * s * 0.45, n.z * s * 0.6);
    const p = g.attributes.position, m = g.attributes.normal; for (let j = 0; j < p.count; j++) { v.set(p.getX(j), p.getY(j) + s * 0.35, p.getZ(j)).normalize(); m.setXYZ(j, v.x, v.y, v.z); }
    const t = 0.85 + r() * 0.3; paint(g, (_x, py) => { const l = (0.62 + 0.42 * Math.max(-0.6, Math.min(1, py / s))) * t; return [l, l, l * 0.9]; }); parts.push(g);
  }
  return parts.map((g) => (g.index ? g.toNonIndexed() : g).translate(x, y, z));
}
/** Height is normalised to roughly 1 so that instances can be scaled in metres. */
function broadleaf(seed: number, cards: number, blobs: number, crown: number, spread: number) {
  const r = rng(seed), parts = [trunk(crown, 0.018).toNonIndexed()];
  for (let i = 0; i < blobs; i++) { const a = (i / blobs) * 6.28 + r(), d = i ? spread * (0.6 + r() * 0.5) : 0; parts.push(...clump(r, Math.cos(a) * d, crown + (r() - 0.5) * 0.2 + (i ? 0 : 0.14), Math.sin(a) * d, 0.17 + r() * 0.06, cards)); }
  return mergeGeometries(parts)!;
}
function treeFern(seed: number) {
  const r = rng(seed), pos: number[] = [], col: number[] = [], uv: number[] = [];
  const h = 0.55;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.28 + r() * 0.3, ca = Math.cos(a), sa = Math.sin(a), len = 0.55 + r() * 0.15; let px = 0, py = h, w0 = 0.02;
    for (let j = 1; j <= 4; j++) {
      const t = j / 4, nx = len * t, ny = h + 0.2 * Math.sin(t * 2.4) - 0.2 * t * t, w1 = 0.085 * Math.sin(Math.min(1, t * 1.15) * Math.PI) + 0.004, l0 = 0.75 + t * 0.25;
      const P = (d: number, y: number, w: number) => [ca * d - sa * w, y, sa * d + ca * w];
      const q = [P(px, py, -w0), P(nx, ny, -w1), P(nx, ny, w1), P(px, py, -w0), P(nx, ny, w1), P(px, py, w0)];
      for (const v of q) { pos.push(...v); col.push(l0, l0, l0 * 0.8); uv.push(v[0] * 2, v[2] * 2); }
      px = nx; py = ny; w0 = w1;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return mergeGeometries([g, trunk(h, 0.03).toNonIndexed()])!;
}
/** A tall, narrow pine. Same unit height as the other trees. */
export function conifer(seed: number) {
  const r = rng(seed), parts = [trunk(0.9, 0.013).toNonIndexed()]; for (let i = 0; i < 16; i++) { const t = i / 15, a = r() * 6.28, d = 0.035 * (1 - t); parts.push(...clump(r, Math.cos(a) * d, 0.24 + t * 0.74, Math.sin(a) * d, 0.15 * (1 - t * 0.85), 7)); }
  return mergeGeometries(parts)!;
}
export const floraGeometries = () => ({
  near: [broadleaf(1, 11, 7, 0.7, 0.25), broadleaf(2, 11, 6, 0.6, 0.22), broadleaf(3, 11, 5, 0.8, 0.17)],
  far: [broadleaf(4, 5, 5, 0.64, 0.23), broadleaf(5, 5, 4, 0.7, 0.18)],
  fern: treeFern(6),
});
