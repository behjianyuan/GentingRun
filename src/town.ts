import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Box } from './entrance';
import { conifer } from './flora';
import { Ground, RouteData } from './ground';
import { Path } from './path';
import { rng } from './textures';

/** The bend at 3.38596 N, 101.773944 E (Genting Permai), in local metres. */
export const PERMAI = { x: -673, z: 446.7 };
type Info = { shop?: 1 | 2; roof?: true; h: number; tint?: string };
/** What the photographs show for each mapped outline, by its position relative to the bend. */
const KNOWN: [number, number, Info][] = [
  [37, -70, { shop: 1, h: 12 }], [77, -82, { shop: 1, h: 12 }], [56, 63, { shop: 2, h: 10 }], [132, 79, { shop: 2, h: 10 }], [98, 104, { shop: 2, h: 10 }], [137, 55, { shop: 2, h: 10 }], [136, 61, { shop: 2, h: 10 }], [135, 67, { shop: 2, h: 10 }], [134, 73, { shop: 2, h: 10 }],
  [0, -133, { h: 7, tint: '#e4ddcb' }], [-29, -130, { roof: true, h: 6 }], [114, -127, { h: 34, tint: '#c9cfd0' }], [211, -152, { h: 15, tint: '#cdd3d1' }], [196, -77, { h: 15, tint: '#cfd6d2' }], [142, -31, { h: 14, tint: '#dfe2dd' }], [250, 100, { h: 98, tint: '#dde2e6' }], [-151, -177, { h: 86, tint: '#77828c' }],
];
export function known(pts: number[][]): Info | undefined { const x = pts.reduce((a, p) => a + p[0], 0) / pts.length - PERMAI.x, z = pts.reduce((a, p) => a + p[1], 0) / pts.length - PERMAI.z; const [a, b, info] = KNOWN.reduce((m, k) => (Math.hypot(k[0] - x, k[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? k : m)); return Math.hypot(a - x, b - z) < 14 ? info : undefined; }

const SIGNS = ['KOPITIAM', 'SEAFOOD', 'CHICKEN RICE', 'NASI LEMAK', 'HAIR STUDIO', 'DURIAN', 'STEAMBOAT', 'MINI MART', 'DIM SUM', 'ROTI CANAI', 'MASSAGE', 'CLOUD CAFE', 'BAK KUT TEH', 'PHARMACY', 'BUDGET HOTEL', 'CLAYPOT RICE'];
/** Sixteen painted shopfronts, eight to a row, each three storeys with arched windows. */
function atlas(glow: boolean) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d')!, r = rng(91), wall = ['#c8553a', '#efe5c8', '#f1efe9', '#d98d78', '#bf4a35', '#e9dcb8', '#8fb0ba', '#e8e6df'], trim = ['#f0e4cc', '#a83d2c', '#a83d2c', '#7d2e24', '#f0e4cc', '#a83d2c', '#54707a', '#b04a38'], board = ['#c4231f', '#1d4f9c', '#1f7a43', '#f0b51d', '#31363b', '#b3202a', '#e77b1c', '#ffffff'];
  for (let k = 0; k < 16; k++) {
    const x = (k % 8) * 256, y = Math.floor(k / 8) * 512, t = k % 8, sx = (a: number) => x + a; g.save(); g.beginPath(); g.rect(x, y, 256, 512); g.clip();
    g.fillStyle = glow ? '#000' : wall[(k * 3) % 8]; g.fillRect(x, y, 256, 512); const T = trim[(k * 3) % 8];
    if (!glow) { g.fillStyle = T; g.fillRect(x, y, 256, 20); for (let i = 0; i < 9; i++) g.fillRect(sx(6 + i * 29), y + 20, 12, 13); g.fillRect(x, y, 13, 512); g.fillRect(sx(243), y, 13, 512); g.fillRect(x, y + 340, 256, 9); }
    for (const [fy, h] of [[56, 74], [178, 70]]) for (let i = 0; i < 4; i++) { const wx = sx(28 + i * 52), lit = r() < 0.4; if (!glow) { g.fillStyle = T; g.beginPath(); g.moveTo(wx - 5, y + fy + h + 5); g.lineTo(wx - 5, y + fy + 16); g.quadraticCurveTo(wx + 22, y + fy - 26, wx + 49, y + fy + 16); g.lineTo(wx + 49, y + fy + h + 5); g.fill(); g.fillStyle = '#44545c'; g.fillRect(wx, y + fy + 16, 44, h - 16); g.fillStyle = '#c9d3d4'; g.fillRect(wx + 20, y + fy + 16, 4, h - 16); } else if (lit) { g.fillStyle = '#a07a3c'; g.fillRect(wx, y + fy + 16, 44, h - 16); } }
    const B = board[(t * 5 + (k > 7 ? 3 : 0)) % 8], light = B === '#ffffff' || B === '#f0b51d'; g.fillStyle = B; g.fillRect(sx(16), y + 274, 224, 62); g.fillStyle = light ? '#b3202a' : k % 3 ? '#ffffff' : '#ffe36b'; g.font = '700 44px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SIGNS[k], sx(128), y + 307, 206);
    // Open shop floor behind the five-foot way.
    g.fillStyle = glow ? '#8a6432' : '#2a2724'; g.fillRect(sx(13), y + 372, 230, 140); g.fillStyle = glow ? '#c99b55' : '#8c7552'; g.fillRect(sx(28), y + 384, 200, 40); g.fillStyle = glow ? '#3c0f0a' : '#b3261f'; for (let i = 0; i < 5; i++) g.fillRect(sx(34 + i * 42), y + 462, 26, 30); if (k % 2) for (const a of [70, 186]) { g.fillStyle = glow ? '#c0301c' : '#d02a1e'; g.beginPath(); g.ellipse(sx(a), y + 396, 17, 13, 0, 0, 7); g.fill(); }
    g.restore();
  }
  const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q;
}

export class Town {
  readonly root = new THREE.Group(); readonly clear: Box[] = []; readonly glowing: THREE.MeshLambertMaterial[] = [];
  constructor(data: RouteData, down: Path, ground: Ground, treeMat: THREE.Material, facade: (tint: string) => THREE.Material) {
    const root = this.root, mat = (color: string) => new THREE.MeshLambertMaterial({ color }), r = rng(63), shops = data.buildings.filter((b) => known(b.pts)?.shop), front = new THREE.MeshLambertMaterial({ map: atlas(false), emissiveMap: atlas(true), emissive: '#ffffff', emissiveIntensity: 0 }); this.glowing.push(front);
    const inside = (pts: number[][], x: number, z: number) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[i], [bx, bz] = pts[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };
    const mesh = (p: number[], u: number[] | null, ix: number[], m: THREE.Material, cast = true) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const k = new THREE.Mesh(g, m); k.castShadow = cast; k.receiveShadow = true; root.add(k); return k; };
    const P: number[] = [], U: number[] = [], I: number[] = [], aP: number[] = [], aI: number[] = [], slots: [number, number, number, number][] = []; let n = 0;
    shops.forEach((b) => {
      const info = known(b.pts)!, pts = b.pts, area = pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), y0 = Math.max(...pts.map(([x, z]) => ground.at(x, z).y)) + 0.1, h = info.h, sgn = area > 0 ? 1 : -1;
      pts.forEach((a, i) => {
        const c = pts[(i + 1) % pts.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.5) return; const N = Math.max(1, Math.round(L / 7)), dx = (c[0] - a[0]) / L, dz = (c[1] - a[1]) / L, nx = dz * sgn, nz = -dx * sgn;
        for (let k = 0; k < N; k++) {
          const s0 = (k * L) / N, s1 = ((k + 1) * L) / N, id = (n * 5 + (n >> 4)) % 16; n++; const u0 = (id % 8) / 8, v1 = 1 - Math.floor(id / 8) / 2, o = P.length / 3, w = sgn > 0 ? 0 : 1, v0 = v1 - 0.5;
          P.push(a[0] + dx * s0, y0, a[1] + dz * s0, a[0] + dx * s1, y0, a[1] + dz * s1, a[0] + dx * s1, y0 + h, a[1] + dz * s1, a[0] + dx * s0, y0 + h, a[1] + dz * s0); U.push(u0 + (w ? 0 : 0.125), v0, u0 + (w ? 0.125 : 0), v0, u0 + (w ? 0.125 : 0), v1, u0 + (w ? 0 : 0.125), v1); if (w) I.push(o, o + 1, o + 2, o, o + 2, o + 3); else I.push(o, o + 2, o + 1, o, o + 3, o + 2);
          if (L < 6) continue; const q = aP.length / 3, A = y0 + h * 0.31; for (const [s, out, y] of [[s0, 0, A], [s1, 0, A], [s1, 2.4, A - 0.5], [s0, 2.4, A - 0.5]]) aP.push(a[0] + dx * s + nx * out, y, a[1] + dz * s + nz * out); aI.push(q, q + 1, q + 2, q, q + 2, q + 3);
          if (r() < 0.85) for (const f of [0.27, 0.73]) { const m = s0 + (s1 - s0) * f, x = a[0] + dx * m + nx * 7.4, z = a[1] + dz * m + nz * 7.4; if (ground.at(x, z).d > 7.8 && !data.buildings.some((o2) => inside(o2.pts, x, z)) && r() < 0.78) slots.push([x, z, Math.atan2(-nz, nx), ground.at(x, z).y]); }
        }
      });
      const roofG = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 0.5, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0 + h - 0.12, 0), roof = new THREE.Mesh(roofG, mat(info.shop === 1 ? '#5d7a68' : '#c9b173')); roof.castShadow = roof.receiveShadow = true; root.add(roof);
      const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); this.clear.push({ x0: Math.min(...xs) - 14, x1: Math.max(...xs) + 14, z0: Math.min(...zs) - 14, z1: Math.max(...zs) + 14 });
    });
    mesh(P, U, I, front); const awn = mat('#7d4036'); awn.side = THREE.DoubleSide; mesh(aP, null, aI, awn);

    // Tarmac between the blocks.
    const tp: number[] = [], ti: number[] = [], S = 5, near = (x: number, z: number) => this.clear.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1), cache = new Map<string, number>(); const vert = (i: number, j: number) => { const k = `${i},${j}`; let v = cache.get(k); if (v === undefined) { const x = PERMAI.x + i * S, z = PERMAI.z + j * S, q = ground.at(x, z); if (q.d < 6.2 || !near(x, z)) v = -1; else { v = tp.length / 3; tp.push(x, q.y + 0.13, z); } cache.set(k, v); } return v; };
    for (let i = -12; i < 40; i++) for (let j = -32; j < 30; j++) { const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1); if (a >= 0 && c >= 0) { if (d >= 0) ti.push(a, d, c); if (b >= 0) ti.push(a, c, b); } } mesh(tp, null, ti, mat('#5b5d5e'), false);

    // Parked cars, and a coach by the road.
    const bodyG = mergeGeometries([new THREE.BoxGeometry(4.3, 0.62, 1.74).translate(0, 0.62, 0), new THREE.BoxGeometry(2.3, 0.52, 1.5).translate(-0.2, 1.16, 0)])!, tyreG = mergeGeometries(([-1.35, 1.35].map((x) => new THREE.CylinderGeometry(0.32, 0.32, 1.78, 10).rotateX(Math.PI / 2).translate(x, 0.32, 0)) as THREE.BufferGeometry[]).concat(new THREE.BoxGeometry(2.05, 0.36, 1.54).translate(-0.2, 1.14, 0)))!;
    const cars = new THREE.InstancedMesh(bodyG, mat('#ffffff'), slots.length), dark = new THREE.InstancedMesh(tyreG, mat('#16191b'), slots.length), o = new THREE.Object3D(), col = new THREE.Color(), paint = ['#f2f2f0', '#c9ccce', '#8f969a', '#23262a', '#a92620', '#274a7a', '#f2f2f0', '#5b6166']; slots.forEach(([x, z, a, y], i) => { o.position.set(x, y + 0.13, z); o.rotation.set(0, a, 0); o.updateMatrix(); cars.setMatrixAt(i, o.matrix); dark.setMatrixAt(i, o.matrix); cars.setColorAt(i, col.set(paint[Math.floor(r() * 8)])); }); cars.castShadow = true; root.add(cars, dark);
    const mid = down.at(0) && (() => { let b = 1e9, k = 0; for (let i = 0; i < down.n; i++) { const d = Math.hypot(down.x(i) - PERMAI.x, down.z(i) - PERMAI.z); if (d < b) { b = d; k = i; } } return k * down.step; })(), at = (s: number, l: number) => { const q = down.at(s), x = q.x - Math.sin(q.psi) * l, z = q.z + Math.cos(q.psi) * l; return { x, z, y: ground.at(x, z).y, psi: q.psi }; };
    { const p = at(mid + 62, 8.2), b = new THREE.Group(), box = (x: number, y: number, a: number, h: number, w: number, m: THREE.Material) => { const k = new THREE.Mesh(new THREE.BoxGeometry(a, h, w), m); k.position.set(x, y, 0); k.castShadow = true; b.add(k); }; b.position.set(p.x, p.y + 0.12, p.z); b.rotation.y = -p.psi; box(0, 0.85, 11.6, 0.9, 2.5, mat('#3a9b35')); box(0, 1.6, 11.6, 0.6, 2.51, mat('#f3cf2b')); box(0, 2.45, 11.5, 1.15, 2.46, mat('#1a2226')); box(0, 3.15, 11.6, 0.3, 2.5, mat('#3a9b35')); for (const x of [-3.7, 3.9]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.56, 14).rotateX(Math.PI / 2), mat('#15181a')); k.position.set(x, 0.5, 0); b.add(k); } root.add(b); }

    for (let s = mid - 70; s < mid + 190; s += 8) { const p = at(s, 15); this.clear.push({ x0: p.x - 9, x1: p.x + 9, z0: p.z - 9, z1: p.z + 9 }); }

    // The line of pines between the road and the shops.
    const N = 26, pine = new THREE.InstancedMesh(conifer(12), treeMat, N); for (let i = 0; i < N; i++) { const p = at(mid + 34 + i * 5.2 + r() * 2, (i > 3 && i < 9 ? 13.2 : 8.6) + r() * 1.6), h = 9 + r() * 5; o.position.set(p.x, p.y - 0.2, p.z); o.scale.set(h * 1.25, h, h * 1.25); o.rotation.set(0, r() * 6, 0); o.updateMatrix(); pine.setMatrixAt(i, o.matrix); pine.setColorAt(i, col.setHSL(0.3, 0.3, 0.12 + r() * 0.05)); } pine.castShadow = true; root.add(pine);

    // Petrol station canopy, and the tall residence with its red edge.
    const petrol = data.buildings.find((b) => known(b.pts)?.roof); if (petrol) { const x = petrol.pts.reduce((a, p) => a + p[0], 0) / petrol.pts.length, z = petrol.pts.reduce((a, p) => a + p[1], 0) / petrol.pts.length, y = ground.at(x, z).y, shape = new THREE.Shape(petrol.pts.map((p) => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y + 5.2, 0), k = new THREE.Mesh(g, [mat('#8d90ad'), mat('#1f3f94')]); k.castShadow = true; root.add(k); for (const [i, j] of [[-9, -5], [9, -5], [-9, 5], [9, 5], [0, 0]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.6, 0.5), mat('#e8e8e4')); c.position.set(x + i, y + 2.6, z + j); root.add(c); const pump = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.7, 1.2), mat('#c4231f')); pump.position.set(x + i + 1.2, y + 0.9, z + j); root.add(pump); } }
    { const x = PERMAI.x + 170, z = PERMAI.z - 158, H = 142, W = 48, D = 22, y = ground.at(x, z).y - 2, g = new THREE.BoxGeometry(W, H, D), p = g.attributes.position, u = g.attributes.uv, nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { if (p.getY(i) > 0) p.setY(i, H / 2 - ((p.getX(i) / W + 0.5) * 9)); u.setXY(i, (Math.abs(nn.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 15, p.getY(i) / 13.2); } const t = new THREE.Group(); t.position.set(x, y + H / 2, z); t.rotation.y = -0.85; const b = new THREE.Mesh(g, facade('#a9bab8')); b.castShadow = true; t.add(b); const red = mat('#c4342f'); for (const zz of [-D / 2 - 0.8, D / 2 + 0.8]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.9, H + 2, 0.9), red); k.position.set(-W / 2 - 1.6, 1, zz); t.add(k); } const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, D + 2.4), red); top.position.set(-W / 2 - 1.6, H / 2 + 2, 0); t.add(top); root.add(t); }
  }
}
