import * as THREE from 'three';
import { Car } from './car';
import { Path } from './path';

/** Genting Highlands Entry: cars have paid RM5, cashless only, since 28 May 2026. */
export const TOLL_FEE = 'RM5.00';
const TAP_TIME = 0.9, ZONE = 6;

/** Gate logic, kept free of graphics so that it can be tested. */
export class TollGate {
  paid = false; open = 0; private wait = 0;
  constructor(readonly s: number) {}
  reset(from: number) { this.paid = from > this.s - 12; this.open = this.paid ? 1 : 0; this.wait = 0; }
  update(car: Car, dt: number) {
    if (!car.path.plaza) { car.gate = null; return Infinity; } // only the uphill road has a toll
    const gap = this.s - (car.s + car.spec.l / 2), above = gap < -1;
    if (this.paid && gap > 45) this.paid = false; // back below it: the next climb is charged again
    if (!this.paid) { this.wait = gap < ZONE && gap > -1 && car.kmh < 4 ? this.wait + dt : 0; if (this.wait > TAP_TIME) this.paid = true; }
    this.open = Math.min(1, Math.max(0, this.open + (this.paid || (above && gap > -45) ? dt / 0.8 : -dt)));
    car.gate = this.open > 0.75 || above ? null : this.s;
    return gap;
  }
}

const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const COND = '"Barlow Condensed", sans-serif', put = (g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, color: string, max?: number) => { g.font = `600 ${size}px ${COND}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, max); };

/** Modelled on a photograph of the real plaza: grey fascia, curved silver canopy, LED board, eight cashless lanes. */
export class TollPlaza {
  readonly root = new THREE.Group(); private arms: THREE.Group[] = []; private lamps: THREE.MeshBasicMaterial[] = []; private led: { g: CanvasRenderingContext2D; t: THREE.CanvasTexture; last: string };
  constructor(private path: Path, s: number) {
    const pl = path.plaza!, N = pl.lanes, P = pl.pitch, half = (N * P) / 2, root = this.root;
    const mat = (c: string, more = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, ...more });
    const steel = mat('#3b4248', { metalness: 0.3 }), grey = mat('#c9ced1'), silver = mat('#aeb6bb', { metalness: 0.55, roughness: 0.38 }), navy = mat('#1d2a5c'), red = mat('#cf2a22'), white = mat('#f1f1ec'), orange = mat('#e2562a'), dark = mat('#15191c');
    /** A frame of reference on the road surface: +x along travel, +z to the right. */
    const frame = (ds: number, lat: number) => { const q = path.at(s + ds), f = new THREE.Group(); f.position.set(q.x - Math.sin(q.psi) * lat, q.y, q.z + Math.cos(q.psi) * lat); f.rotation.y = -q.psi; root.add(f); return f; };
    const box = (to: THREE.Object3D, x: number, y: number, z: number, a: number, b: number, c: number, m: THREE.Material | THREE.Material[]) => { const k = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; to.add(k); return k; };
    const face = (to: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, t: THREE.Texture, glow = false) => { const k = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshLambertMaterial({ map: t })); k.position.set(x, y, z); k.rotation.y = -Math.PI / 2; to.add(k); return k; };

    // Canopy. The lettered fascia covers the left 60%, the rounded silver roof edge the rest.
    const c = frame(-4, 0), W = half * 2 + 5, L = -W / 2, split = L + W * 0.6, X = -7.5;
    box(c, 0, 7.9, 0, 15, 0.18, W, silver); box(c, X, 7.75, (L + split) / 2, 0.5, 2, split - L, grey);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, W / 2 - split, 20, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2), silver); roll.position.set(X + 0.25, 7.75, (split + W / 2) / 2); roll.castShadow = true; c.add(roll);
    for (let z = split + 1.8; z < W / 2; z += 1.8) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.005, 0.018, 4, 16, Math.PI).rotateZ(Math.PI / 2), steel); r.position.set(X + 0.25, 7.75, z); c.add(r); }
    face(c, X - 0.27, 7.75, (L + split) / 2, split - L, 2, tex(Math.round((split - L) * 128), 256, (g) => { const w = (split - L) * 128, m = w / 2; g.fillStyle = '#c9ced1'; g.fillRect(0, 0, w, 256); g.strokeStyle = 'rgba(60,70,78,.35)'; for (let i = 1; i * 186 < w; i++) { g.beginPath(); g.moveTo(i * 186, 0); g.lineTo(i * 186, 256); g.stroke(); } g.font = '800 158px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8f979c'; g.fillText('GENTING HIGHLANDS ENTRY', m + 6, 139, 1900); g.fillStyle = '#1d2a5c'; g.fillText('GENTING HIGHLANDS ENTRY', m, 133, 1900); }));
    // Exposed roof truss.
    for (const x of [-6.6, -1.5, 3.6]) { box(c, x, 7.55, 0, 0.12, 0.12, W, steel); box(c, x, 6.75, 0, 0.12, 0.12, W, steel); for (let i = 0, n = Math.round(W / 1.6); i < n; i++) { const d = box(c, x, 7.15, L + (i + 0.5) * (W / n), 0.07, 0.07, 1.75, steel); d.rotation.x = i % 2 ? 0.48 : -0.48; } }
    for (let z = L + 1; z < W / 2; z += 4.4) box(c, 0, 6.75, z, 14, 0.1, 0.1, steel);
    // Welcome board, redrawn as its message scrolls.
    const lc = document.createElement('canvas'); lc.width = 768; lc.height = 128; const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; this.led = { g: lc.getContext('2d')!, t: lt, last: '' };
    box(c, X + 0.35, 6.1, -4.6, 0.3, 1.3, 8, dark); face(c, X + 0.18, 6.1, -4.6, 7.8, 1.2, lt, true);

    const pay = tex(1024, 360, (g) => {
      g.fillStyle = '#1b6fc0'; g.beginPath(); g.roundRect(0, 0, 1024, 360, 30); g.fill(); g.fillStyle = '#f7f8f8'; g.beginPath(); g.roundRect(26, 26, 474, 308, 18); g.roundRect(524, 26, 474, 308, 18); g.fill();
      g.fillStyle = '#1a55a5'; g.beginPath(); g.roundRect(76, 52, 374, 118, 16); g.fill(); put(g, "Touch 'n GO", 263, 113, 84, '#ffb21a', 350); put(g, 'RFID', 263, 250, 130, '#a4215f');
      put(g, 'MyDebit', 761, 104, 98, '#1b3f86'); put(g, 'VISA', 672, 246, 116, '#1a2f7c'); g.fillStyle = '#e2231a'; g.beginPath(); g.arc(850, 244, 44, 0, 7); g.fill(); g.fillStyle = 'rgba(247,158,27,.92)'; g.beginPath(); g.arc(908, 244, 44, 0, 7); g.fill();
    });
    const round = (a: string, b: string) => tex(256, 256, (g) => { g.fillStyle = '#d0211c'; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 92, 0, 7); g.fill(); put(g, a, 128, b ? 104 : 132, b ? 96 : 100, '#111', 160); if (b) put(g, b, 128, 172, 54, '#111'); });
    const limits = [round('2.1m', ''), round('20', 'km/j')];
    const warn = tex(256, 576, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 576); g.fillStyle = '#d0302a'; g.fillRect(8, 8, 240, 156); put(g, 'WARNING', 128, 58, 68, '#fff', 224); put(g, 'NO TAILGATING', 128, 122, 46, '#fff', 224); g.beginPath(); g.fillStyle = '#d0302a'; g.arc(74, 262, 46, 0, 7); g.fill(); put(g, 'STOP', 74, 264, 38, '#fff'); g.fillStyle = '#222'; g.fillRect(142, 256, 88, 34); g.fillRect(158, 232, 52, 26); g.beginPath(); g.arc(162, 294, 13, 0, 7); g.arc(210, 294, 13, 0, 7); g.fill(); g.fillStyle = '#f4b81c'; g.fillRect(8, 396, 240, 172); put(g, '20km/j', 128, 448, 78, '#111', 224); g.fillStyle = '#111'; g.fillRect(34, 504, 58, 24); g.fillRect(164, 504, 58, 24); g.fillRect(102, 513, 52, 5); });
    const chev = tex(256, 320, (g) => { g.fillStyle = '#e08a2c'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#17191b'; g.lineWidth = 30; for (let y = 10; y < 330; y += 74) { g.beginPath(); g.moveTo(14, y); g.lineTo(128, y + 44); g.lineTo(242, y); g.stroke(); } });
    const kerb = tex(256, 32, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#1a1c1e' : '#eab02a'; g.fillRect(i * 64, 0, 64, 32); } }); kerb.wrapS = THREE.RepeatWrapping; kerb.repeat.x = 1.5; const kerbM = new THREE.MeshLambertMaterial({ map: kerb }), slab = mat('#a9a79e');
    const gore = tex(256, 512, (g) => { g.fillStyle = '#ecebe6'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#b3261f'; for (let y = -60; y < 560; y += 116) { g.beginPath(); g.moveTo(0, y + 60); g.lineTo(128, y); g.lineTo(256, y + 60); g.lineTo(256, y + 118); g.lineTo(128, y + 58); g.lineTo(0, y + 118); g.fill(); } });
    const arrow = tex(128, 128, (g) => { g.fillStyle = '#07100b'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#2cff7a'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 18); g.lineTo(64, 104); g.moveTo(28, 68); g.lineTo(64, 106); g.lineTo(100, 68); g.stroke(); });

    // Islands: one between each pair of lanes and one along each outer edge.
    const from = pl.from - s, to = pl.to - s, wide = P - pl.clear;
    for (let k = 0; k <= N; k++) {
      const lat = -half + k * P, outer = k === 0 || k === N;
      for (let d = from + 1; d < to; d += 4) box(frame(d + 2, lat), 0, 0.09, 0, 4.1, 0.22, wide, [slab, slab, slab, slab, kerbM, kerbM]);
      const h = frame(from + 0.7, lat), nose = new THREE.CylinderGeometry(wide * 0.4, wide * 0.62, 1.35, 4, 1); nose.rotateY(Math.PI / 4); const block = new THREE.Mesh(nose, mat('#e08a2c')); block.position.y = 0.68; block.scale.set(0.9, 1, 1.05); block.castShadow = true; h.add(block);
      const f = face(h, -0.47, 0.68, 0, 1.18, 1.3, chev); f.rotation.order = 'YXZ'; f.rotation.x = -0.12;
      const q = frame(from + 3, lat); for (const z of [-0.22, 0.22]) box(q, 0, 3.4, z, 0.16, 6.8, 0.16, steel);
      face(q, -0.3, 2.35, 0, 0.92, 2.05, warn); box(q, -0.2, 2.35, 0, 0.1, 2.05, 0.92, grey); const rs = new THREE.Mesh(new THREE.CircleGeometry(0.46, 28), new THREE.MeshLambertMaterial({ map: limits[k % 2] })); rs.position.set(-0.36, 3.95, 0); rs.rotation.y = -Math.PI / 2; q.add(rs);
      const r = frame(-2.4, lat); for (const z of outer ? [0] : [-0.4, 0.4]) { box(r, 0, 0.8, z, 0.5, 1.2, 0.34, navy); box(r, -0.1, 1.55, z, 0.32, 0.34, 0.26, dark); }
      for (const d of [2, 7]) box(frame(d, lat), 0, 3.7, 0, 0.26, 7.4, 0.26, steel); for (const z of [-0.5, 0.5]) box(frame(4.5, lat), 0, 0.75, z, 9, 0.09, 0.07, steel);
      if (!outer) { const g = new THREE.Mesh(new THREE.PlaneGeometry(wide * 1.35, 11).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: gore, polygonOffset: true, polygonOffsetFactor: -2 })); const gf = frame(from - 5.6, lat); g.position.y = 0.035; gf.add(g); for (let i = 0; i < 5; i++) { const b = frame(from - 1.6 - i * 2, lat); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.95, 8), orange); post.position.y = 0.5; post.castShadow = true; b.add(post); box(b, 0, 0.72, 0, 0.16, 0.09, 0.16, white); } }
    }
    for (let k = 0; k < N; k++) {
      const lat = -half + (k + 0.5) * P, q = frame(from + 3, lat);
      box(q, 0, 5.35, 0, 0.18, 0.18, P - 0.3, steel); box(q, 0, 4.65, 0, 0.1, 1.24, 3.7, steel); face(q, -0.08, 4.65, 0, 3.6, 1.2, pay); face(c, X + 0.7, 6.15, lat, 0.52, 0.52, arrow, true).visible = lat > 0 || lat < -9;
      const a = frame(0, lat - pl.clear / 2 - 0.15); box(a, 0, 0.7, 0, 0.36, 1, 0.3, mat('#d9dcdd')); const arm = new THREE.Group(); arm.position.y = 1.08; a.add(arm); for (let i = 0; i < 7; i++) box(arm, 0, 0, 0.24 + i * 0.46, 0.07, 0.11, 0.46, i % 2 ? white : red); this.arms.push(arm);
      const m = new THREE.MeshBasicMaterial({ color: '#ff2a1c', toneMapped: false }); this.lamps.push(m); box(frame(-0.9, lat + pl.clear / 2 + 0.25), 0, 1.75, 0, 0.12, 0.3, 0.3, m); box(frame(-0.8, lat + pl.clear / 2 + 0.25), 0, 0.9, 0, 0.1, 1.5, 0.1, steel);
    }
    // Painted island on the inside of the turn, and the small office opposite.
    { const p: number[] = [], u: number[] = [], ix: number[] = []; for (let i = 0; i <= 22; i++) { const d = -108 + i * 2, q = path.at(s + d), h = path.halfAt(s + d) - 0.35, w = 4.6 * Math.sin((i / 22) * Math.PI) ** 0.7; for (const l of [h - w, h]) { p.push(q.x - Math.sin(q.psi) * l, q.y + 0.045, q.z + Math.cos(q.psi) * l); u.push(l === h ? 1 : 0, d / 9); } if (i) { const b = i * 2; ix.push(b - 2, b - 1, b, b - 1, b + 1, b); } }
      const stripe = gore.clone(); stripe.wrapT = THREE.RepeatWrapping; stripe.needsUpdate = true; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const k = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: stripe, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); k.receiveShadow = true; root.add(k);
      const o = frame(-62, -path.halfAt(s - 62) - 9); box(o, 0, 1.5, 0, 13, 3.8, 6, mat('#d8d4c8')); box(o, 0, 3.6, 0, 14.4, 0.35, 7.4, mat('#4c3a35')); for (const x of [-4.5, -1.5, 1.5, 4.5]) box(o, x, 1.8, 3.02, 1.6, 1.2, 0.06, dark); box(o, -11, 1.1, 0.6, 6, 3, 4, grey); }
    // Sprayed-concrete retaining wall with soil nails, along the hillside.
    const wall = tex(512, 256, (g) => { g.fillStyle = '#a3a197'; g.fillRect(0, 0, 512, 256); let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 3500; i++) { const v = 120 + R() * 75; g.fillStyle = `rgba(${v},${v},${v - 8},.4)`; g.fillRect(R() * 512, R() * 256, 2 + R() * 9, 1 + R() * 6); } for (let y = 32; y < 256; y += 64) for (let x = 32 + (y % 128 ? 0 : 32); x < 512; x += 64) { g.fillStyle = '#c4c2b9'; g.fillRect(x - 6, y - 6, 12, 12); g.fillStyle = '#6d6b63'; g.fillRect(x - 2, y - 2, 4, 4); } }); wall.wrapS = wall.wrapT = THREE.RepeatWrapping;
    const v: number[] = [], u: number[] = [], ix: number[] = []; for (let i = 0, d = -44; d <= 156; d += 4, i++) { const q = path.at(s + d), e = path.halfAt(s + d) + 2.7, y = 10 * Math.min(1, (d + 48) / 14, (162 - d) / 40); for (const [l, h] of [[e, -0.5], [e + y * 0.38, y]]) { v.push(q.x + Math.sin(q.psi) * l, q.y + h, q.z - Math.cos(q.psi) * l); u.push(d / 9, h / 4.5); } if (i) { const b = i * 2; ix.push(b - 2, b, b - 1, b - 1, b, b + 1); } }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); wg.setIndex(ix); wg.computeVertexNormals(); const wm = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ map: wall, side: THREE.DoubleSide })); wm.receiveShadow = true; root.add(wm);
  }

  /** Raises only the arm of the lane the car is in. */
  show(open: number, paid: boolean, lat: number, time: number, others: number[] = []) {
    const pl = this.path.plaza!, lane = Math.round(this.path.laneCentre(lat) / pl.pitch + (pl.lanes - 1) / 2), ease = (t: number) => t * t * (3 - 2 * t);
    this.arms.forEach((a, i) => { const t = Math.max(i === lane ? open : 0, others[i] ?? 0); a.rotation.x = -ease(t) * 1.45; this.lamps[i].color.set((i === lane && paid) || t > 0.05 ? '#23f06a' : '#ff2a1c'); });
    const now = new Date(), text = 'SELAMAT DATANG KE GENTING HIGHLANDS     ', step = Math.floor(time * 5) % text.length, key = `${step}${now.getMinutes()}`; if (key === this.led.last) return; this.led.last = key;
    const { g, t } = this.led; g.fillStyle = '#0b0d0e'; g.fillRect(0, 0, 768, 128); g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '500 76px Arial, sans-serif'; g.fillStyle = '#ff2f22'; g.fillText((text + text).slice(step, step + 19), 14, 46); g.font = '600 31px Arial, sans-serif'; g.fillStyle = '#38ff6a';
    g.fillText(`${now.toLocaleDateString('en-GB')} ${now.toLocaleDateString('en-GB', { weekday: 'long' })} ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`, 14, 105); t.needsUpdate = true;
  }
}
