import * as THREE from 'three';
import { BARRIER, ROAD_HALF } from './car';
import { floraGeometries } from './flora';
import { Ground, RouteData } from './ground';
import { clamp, Path } from './path';
import { canopyTexture, chevronTexture, facadeTexture, leafTexture, noiseTexture, rng, roadTexture, signTexture } from './textures';

const CH = 96, SEG = 24, C = new THREE.Color();
interface Chunk { group: THREE.Group; ix: number; iz: number }
class Strip { // growing triangle buffer
  p: number[] = []; u: number[] = []; c: number[] = []; i: number[] = [];
  quadRow(row: [number, number, number, number, number, number][], join: boolean) { // x,y,z,u,v,shade
    const b = this.p.length / 3; for (const [x, y, z, u, v, l] of row) { this.p.push(x, y, z); this.u.push(u, v); this.c.push(l, l, l); }
    if (join) for (let k = 0, n = row.length; k < n - 1; k++) this.i.push(b - n + k, b - n + k + 1, b + k, b - n + k + 1, b + k + 1, b + k);
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}

export class World {
  readonly scene = new THREE.Scene(); readonly sun = new THREE.DirectionalLight('#fff0d2', 3.6);
  readonly fog = new THREE.FogExp2('#c3d2d6', 0.001);
  private hemi = new THREE.HemisphereLight('#d8e8f2', '#66734f', 2.3);
  private sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private chunks = new Map<string, Chunk>(); private queue: [number, number][] = []; private center = '';
  private hole = { value: new THREE.Vector4(1, 1, 0, 0) };
  private flora = floraGeometries();
  private matGround = new THREE.MeshLambertMaterial({ vertexColors: true, map: noiseTexture(120) });
  private matTree = new THREE.MeshLambertMaterial({ vertexColors: true, map: leafTexture(), alphaTest: 0.45, side: THREE.DoubleSide });
  private matFern = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  private roadBits: THREE.Object3D[] = [];
  private blocks: { x0: number; x1: number; z0: number; z1: number }[] = [];

  readonly keepNormals = this.matTree.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };

  constructor(readonly up: Path, private down: Path, readonly ground: Ground, data: RouteData, private low: boolean) {
    const s = this.scene; s.fog = this.fog; s.add(this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
    const c = this.sun.shadow.camera; c.left = c.bottom = -70; c.right = c.top = 70; c.near = 10; c.far = 400; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.12;
    this.sky = this.makeSky(); s.add(this.sky);
    this.makeFar(data); this.makeBuildings(data);
    this.makeRoad(up, false); this.makeRoad(down, true); this.makeSigns(data);
  }

  private makeSky() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { hor: { value: this.fog.color }, haze: { value: 0 }, sun: { value: new THREE.Vector3(0.5, 0.6, 0.4).normalize() } },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 hor, sun; uniform float haze;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
        float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
        void main(){ vec3 v=normalize(d); float e=max(v.y,0.);
          vec3 c=mix(hor, vec3(.16,.36,.66), smoothstep(0.02,.65,e));
          vec2 q=v.xz/(e+.18)*1.5; float k=smoothstep(.46,.78,fb(q)); vec3 cl=mix(vec3(.66,.7,.75),vec3(1.05),smoothstep(.45,.75,fb(q+sun.xz*.35)));
          c=mix(c,cl,k*smoothstep(.03,.2,e)*.9); c+=vec3(1.,.85,.6)*pow(max(dot(v,sun),0.),180.)*.8;
          gl_FragColor=vec4(mix(c,hor,haze),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const k = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 20), m); k.frustumCulled = false; k.renderOrder = -1; return k;
  }

  /** Whole-valley mesh, already at canopy height. The detailed chunks around the car cut a hole in it. */
  private makeFar(data: RouteData) {
    const t = data.terrain, g = new THREE.PlaneGeometry(1, 1, t.nx - 1, t.nz - 1), p = g.attributes.position, col = new Float32Array(p.count * 3), uv = g.attributes.uv, r = rng(9);
    for (let j = 0, k = 0; j < t.nz; j++) for (let i = 0; i < t.nx; i++, k++) {
      const x = t.x0 + i * t.cell, z = t.z0 + j * t.cell, q = this.ground.at(x, z), a = clamp((q.d - 14) / 30, 0, 1);
      p.setXYZ(k, x, q.y - 3 * (1 - a) + a * (9 + r() * 7), z); uv.setXY(k, x / 90, z / 90);
      C.setHSL(0.27 + r() * 0.05, 0.33, 0.2 + r() * 0.07); col.set([C.r, C.g, C.b], k * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: canopyTexture(), color: '#e8efd8' });
    m.onBeforeCompile = (s) => {
      s.uniforms.hole = this.hole;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 wxz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwxz=position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 wxz; uniform vec4 hole;').replace('void main() {', 'void main() {\nif(wxz.x>hole.x&&wxz.x<hole.z&&wxz.y>hole.y&&wxz.y<hole.w) discard;');
    };
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; this.scene.add(mesh);
  }

  private makeRoad(p: Path, other: boolean) {
    const tex = roadTexture(), road = new THREE.MeshLambertMaterial({ map: tex }), edge = new THREE.MeshLambertMaterial({ color: '#8d8c84', vertexColors: true, map: noiseTexture(150) });
    const slab = new THREE.MeshLambertMaterial({ color: '#8f8e87', map: noiseTexture(165) });
    const steel = new THREE.MeshStandardMaterial({ color: '#b9bfc2', metalness: 0.35, roughness: 0.55, side: THREE.DoubleSide });
    const hidden = (i: number) => { if (!other) return false; const x = p.x(i), z = p.z(i); for (let j = 0; j < this.up.n; j++) if (Math.abs(this.up.x(j) - x) < 9.4 && Math.hypot(this.up.x(j) - x, this.up.z(j) - z) < 9.4) return true; return false; };
    const hide = Array.from({ length: p.n }, (_, i) => hidden(i));
    for (let a = 0; a < p.n - 1; a += 64) {
      const b = Math.min(p.n - 1, a + 64), R = new Strip(), K = new Strip(), E = new Strip(), W = new Strip();
      let run = false, wide = false;
      for (let i = a; i <= b; i++) {
        if (hide[i]) { run = false; continue; }
        const c = Math.cos(p.psi[i]), s = Math.sin(p.psi[i]), v = (i * p.step) / 12, P = (l: number, h: number): [number, number, number] => [p.x(i) - s * l, p.y(i) + h, p.z(i) + c * l];
        const f = other ? -1 : 1, H = p.halfAt(i * p.step), Q = H + 1.3, was = wide; wide = H > ROAD_HALF + 0.3;
        if (wide || was) K.quadRow([[...P(-H, 0), -H / 6, v * 2, 1], [...P(0, 0.03), 0, v * 2, 1], [...P(H, 0), H / 6, v * 2, 1]], run && was);
        else if (i < b && p.halfAt((i + 1) * p.step) > ROAD_HALF + 0.3) K.quadRow([[...P(-H, 0), -H / 6, v * 2, 1], [...P(0, 0.03), 0, v * 2, 1], [...P(H, 0), H / 6, v * 2, 1]], false), wide = true;
        if (!was || !wide) R.quadRow([[...P(-H, 0), 0, v * f, 1], [...P(0, 0.03), 0.5, v * f, 1], [...P(H, 0), 1, v * f, 1]], run && !was);
        E.quadRow([[...P(-Q, -0.9), 0, v * 2, 0.55], [...P(-Q, 0.02), 0.4, v * 2, 0.9], [...P(-H, -0.01), 0.8, v * 2, 0.8]], run);
        // keep winding by listing the right side centre-outwards
        const e2 = E.p.length / 3; E.quadRow([[...P(H, -0.01), 0, v * 2, 0.8], [...P(Q, 0.02), 0.4, v * 2, 0.9], [...P(Q, -0.9), 0.8, v * 2, 0.55]], false);
        if (run) { const o = e2 - 6; for (let k = 0; k < 2; k++) E.i.push(o + k, o + k + 1, e2 + k, o + k + 1, e2 + k + 1, e2 + k); }
        for (const l of [-H - 0.85, H + 0.85]) {
          const o = W.p.length / 3, k = Math.sign(l) * 0.05;
          W.quadRow([[...P(l, 0.42), 0, 0, 1], [...P(l - k, 0.52), 0, 0, 1], [...P(l, 0.6), 0, 0, 1], [...P(l - k, 0.68), 0, 0, 1], [...P(l, 0.78), 0, 0, 1]], false);
          if (run) { const q = o - 18; for (let m = 0; m < 4; m++) W.i.push(q + m, q + m + 1, o + m, q + m + 1, o + m + 1, o + m); }
          // post
          const [x, y, z] = P(l + k * 2, 0); const w = W.p.length / 3; for (const [dx, h] of [[-0.06, -0.3], [0.06, -0.3], [0.06, 0.72], [-0.06, 0.72]]) { W.p.push(x + c * dx, y + h, z + s * dx); W.u.push(0, 0); W.c.push(1, 1, 1); } W.i.push(w, w + 1, w + 2, w, w + 2, w + 3);
        }
        run = true;
      }
      // rows for the two kerbs were interleaved, so join the left kerb explicitly
      if (!E.p.length) continue;
      const mk = (S: Strip, m: THREE.Material) => { const o = new THREE.Mesh(S.geo(), m); o.receiveShadow = true; o.matrixAutoUpdate = false; this.scene.add(o); this.roadBits.push(o); };
      fixLeft(E); if (R.i.length) mk(R, road); if (K.i.length) mk(K, slab); mk(E, edge); mk(W, steel);
    }
    function fixLeft(S: Strip) { // left rows start every 6 vertices; rebuild their joins
      S.i = []; const rows = S.p.length / 18;
      for (let r = 1; r < rows; r++) { const a = (r - 1) * 6, b = r * 6; if (Math.hypot(S.p[a * 3] - S.p[b * 3], S.p[a * 3 + 2] - S.p[b * 3 + 2]) > 9) continue; for (const k of [0, 1, 3, 4]) S.i.push(a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k); }
    }
  }

  private makeSigns(data: RouteData) {
    const p = this.up, spots: [number, number, number][] = [];
    for (let i = 6; i < p.n - 6; i++) { const k = p.curv[i]; if (Math.abs(k) > 1 / 60 && i % 3 === 0 && p.halfAt(i * p.step) < ROAD_HALF + 0.1) spots.push([i, -Math.sign(k), Math.sign(k)]); }
    const g = new THREE.PlaneGeometry(0.75, 0.75), t = chevronTexture(), mk = (flip: boolean) => { const q = t.clone(); if (flip) { q.wrapS = THREE.RepeatWrapping; q.repeat.x = -1; q.offset.x = 1; q.needsUpdate = true; } return new THREE.MeshLambertMaterial({ map: q }); };
    for (const dir of [-1, 1]) {
      const list = spots.filter((q) => q[2] === dir), m = new THREE.InstancedMesh(g, mk(dir < 0), list.length), o = new THREE.Object3D();
      list.forEach(([i, side], n) => { const l = side * (BARRIER + 0.35), psi = p.psi[i]; o.position.set(p.x(i) - Math.sin(psi) * l, p.y(i) + 1.25, p.z(i) + Math.cos(psi) * l); o.rotation.set(0, -psi - Math.PI / 2 + side * 0.45, 0); o.updateMatrix(); m.setMatrixAt(n, o.matrix); });
      m.frustumCulled = false; this.scene.add(m);
    }
    const km = (i: number, to: number) => `${Math.max(1, Math.round(((to - i) * p.step) / 1000))} km`;
    const steel = new THREE.MeshLambertMaterial({ color: '#8b9094' }), gi = data.gohtong, end = p.n - 1;
    const at: [number, [string, string?][]][] = [[25, [['Gohtong Jaya', km(25, gi)], ['Genting Highlands', km(25, end)]]], [1250, [['Gohtong Jaya', km(1250, gi)], ['Genting Highlands', km(1250, end)]]], [gi - 60, [['Gohtong Jaya'], ['Genting Highlands', km(gi, end)]]], [gi + 420, [['Genting Highlands', km(gi + 420, end)], ['Gear rendah']]], [end - 700, [['Genting Highlands', km(end - 700, end)]]]];
    for (const [i, lines] of at) {
      const grp = new THREE.Group(), h = (128 + lines.length * 104) / 768 * 4.2, l = -(BARRIER + 2.7), psi = p.psi[i];
      const b = new THREE.Mesh(new THREE.PlaneGeometry(4.2, h), new THREE.MeshLambertMaterial({ map: signTexture(lines), side: THREE.FrontSide })); b.position.y = 2.6 + h / 2; b.castShadow = true;
      const back = new THREE.Mesh(b.geometry, steel); back.rotation.y = Math.PI; back.position.set(0, b.position.y, -0.03); grp.add(b, back);
      for (const x of [-1.4, 1.4]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.5, 6), steel); q.position.set(x, 1.2, -0.12); grp.add(q); }
      grp.position.set(p.x(i) - Math.sin(psi) * l, p.y(i), p.z(i) + Math.cos(psi) * l); grp.rotation.y = -psi - Math.PI / 2 ; this.scene.add(grp);
    }
  }

  private makeBuildings(data: RouteData) {
    const H: Record<string, number> = { 'First World Complex': 92, 'SkyAvenue Complex': 34, 'Genting Grand Complex': 24, 'Genting Grand': 78, 'RW Hotel': 68, 'Highlands Hotel': 62, 'Golden Hills Resort': 44, 'AK Antara Signature Mall': 24, 'Arena of Stars': 26, 'Valley Wing': 40, 'Tower A': 135, 'Tower B': 135, 'Tower C': 135, 'Hotel Seri Malaysia': 20 };
    const tex = facadeTexture(), rainbow = ['#e2574c', '#f0a33c', '#f4d35e', '#6bb36b', '#4a8fc7', '#8b6bb5'], tint = ['#f3ead9', '#e7e4de', '#f0dcc4', '#dfe5e6', '#efe6cf'];
    const mats = new Map<string, THREE.MeshLambertMaterial>(), mat = (c: string, win: boolean) => { const k = c + win; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, map: win ? tex : null })); return mats.get(k)!; };
    data.buildings.forEach((b, n) => {
      if (b.h && b.h < 1) return;
      const xs = b.pts.map((p) => p[0]), zs = b.pts.map((p) => p[1]), box = { x0: Math.min(...xs) - 5, x1: Math.max(...xs) + 5, z0: Math.min(...zs) - 5, z1: Math.max(...zs) + 5 };
      const inside = (x: number, z: number) => { let c = false; for (let i = 0, j = b.pts.length - 1; i < b.pts.length; j = i++) { const [ax, az] = b.pts[i], [bx, bz] = b.pts[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };
      // Anything the carriageway passes through is left out rather than blocking the road.
      for (const p of [this.up, this.down]) for (let i = 0; i < p.n; i++) { const x = p.x(i), z = p.z(i); if (x < box.x0 - 3 || x > box.x1 + 3 || z < box.z0 - 3 || z > box.z1 + 3) continue; for (const [dx, dz] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]]) if (inside(x + dx, z + dz)) return; }
      const gy = b.pts.map(([x, z]) => this.ground.at(x, z).y), lo = Math.min(...gy) - 3, h = H[b.name] ?? (b.h || (b.area > 1500 ? 16 : 9)), hi = Math.max(...gy) + h;
      const shape = new THREE.Shape(b.pts.map(([x, z]) => new THREE.Vector2(x, -z)));
      const g = new THREE.ExtrudeGeometry(shape, { depth: hi - lo, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, lo, 0);
      const uv = g.attributes.uv, ps = g.attributes.position, nm = g.attributes.normal;
      for (let i = 0; i < uv.count; i++) { const horiz = Math.abs(nm.getX(i)) > Math.abs(nm.getZ(i)) ? ps.getZ(i) : ps.getX(i); uv.setXY(i, horiz / 15, (ps.getY(i) - hi) / 13.2); }
      const first = b.name === 'First World Complex', mesh = new THREE.Mesh(g, [mat('#a9a79f', false), mat(first ? '#ffffff' : tint[n % tint.length], true)]);
      if (first) { // the famous multicoloured hotel: colour the façade in vertical bands
        const m = new THREE.MeshLambertMaterial({ map: tex }); m.onBeforeCompile = (s) => {
          s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;');
          s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <map_fragment>', `#include <map_fragment>\nint b=int(mod(floor((wp.x+wp.z)/13.),6.)); vec3 k=${rainbow.map((c, i) => { C.set(c); return `${i < 5 ? `b==${i}?` : ''}vec3(${C.r.toFixed(3)},${C.g.toFixed(3)},${C.b.toFixed(3)})`; }).join(':')}; diffuseColor.rgb*=k*1.15;`);
        }; mesh.material = [mat('#a9a79f', false), m];
      }
      mesh.castShadow = mesh.receiveShadow = true; this.scene.add(mesh); this.blocks.push(box);
    });
  }

  private makeChunk(ix: number, iz: number): Chunk {
    const group = new THREE.Group(), g = new THREE.PlaneGeometry(1, 1, SEG, SEG), p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3), r = rng(ix * 7919 + iz * 104729 + 5), X = ix * CH, Z = iz * CH;
    const ys: number[] = [], ds: number[] = [];
    for (let j = 0, k = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++, k++) { const x = X + (i / SEG) * CH, z = Z + (j / SEG) * CH, q = this.ground.at(x, z); ys.push(q.y); ds.push(q.d); p.setXYZ(k, x, q.y, z); uv.setXY(k, x / 7, z / 7); }
    g.computeVertexNormals(); const nm = g.attributes.normal;
    for (let k = 0; k < p.count; k++) {
      const steep = clamp((0.86 - nm.getY(k)) * 6, 0, 1), verge = clamp((20 - ds[k]) / 10, 0, 1), n = r() * 0.05;
      C.setHSL(0.24, 0.33, 0.1 + verge * 0.13 + n); const red = steep * clamp((34 - ds[k]) / 14, 0, 1) * 0.75;
      col.set([C.r + (0.33 - C.r) * red, C.g + (0.2 - C.g) * red, C.b + (0.11 - C.b) * red], k * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, this.matGround); m.receiveShadow = true; group.add(m);
    const sets = [...this.flora.near, ...this.flora.far, this.flora.fern], lists: [THREE.Matrix4, THREE.Color][][] = sets.map(() => []), o = new THREE.Object3D();
    const place = (kind: number, x: number, z: number, y: number, s: number, w: number, c: THREE.Color) => { o.position.set(x, y - 0.4, z); o.rotation.set((r() - 0.5) * 0.1, r() * 6.28, (r() - 0.5) * 0.1); o.scale.set(s * w, s, s * w); o.updateMatrix(); lists[kind].push([o.matrix.clone(), c]); };
    const tries = this.low ? 150 : 330;
    for (let t = 0; t < tries; t++) {
      const x = X + r() * CH, z = Z + r() * CH, q = this.ground.at(x, z);
      if (q.d < 10.5 || this.blocks.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) continue;
      const alt = clamp((q.y - 1100) / 600, 0, 1); // cloud forest near the summit is shorter and mossier
      if (q.d < 17) { if (r() < 0.75) { C.setHSL(0.24 + r() * 0.05, 0.5, 0.3 + r() * 0.1); place(5, x, z, q.y + 0.2, 2.2 + r() * 2.6, 1.1, C.clone()); } else { C.setHSL(0.25, 0.42, 0.3); place(3, x, z, q.y - 1.5, 4 + r() * 3, 1.5, C.clone()); } continue; }
      C.setHSL(0.235 + r() * 0.075, 0.3 + r() * 0.16, 0.19 + r() * 0.12); const near = q.d < 42 && !this.low, h = (13 + r() * 13) * (1 - alt * 0.42) * clamp((q.d - 6) / 22, 0.45, 1);
      place(near ? Math.floor(r() * 3) : 3 + Math.floor(r() * 2), x, z, q.y, h, 1.1 + r() * 0.5, C.clone());
    }
    sets.forEach((geo, k) => { const L = lists[k]; if (!L.length) return; const im = new THREE.InstancedMesh(geo, k === 5 ? this.matFern : this.matTree, L.length); L.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, c); }); im.castShadow = k < 3; im.receiveShadow = false; im.computeBoundingSphere(); group.add(im); });
    this.scene.add(group); return { group, ix, iz };
  }

  /** Streams detailed terrain around the car. Pass all=true to finish loading immediately. */
  stream(x: number, z: number, all = false) {
    const R = this.low ? 2 : 3, cx = Math.floor(x / CH), cz = Math.floor(z / CH), key = `${cx},${cz}`;
    if (key !== this.center) {
      this.center = key; this.queue = [];
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (!this.chunks.has(`${cx + a},${cz + b}`)) this.queue.push([cx + a, cz + b]);
      this.queue.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cz) - Math.hypot(q[0] - cx, q[1] - cz));
      for (const [k, c] of this.chunks) if (Math.abs(c.ix - cx) > R + 1 || Math.abs(c.iz - cz) > R + 1) { this.drop(c); this.chunks.delete(k); }
    }
    do { const n = this.queue.shift(); if (!n) break; this.chunks.set(`${n[0]},${n[1]}`, this.makeChunk(n[0], n[1])); } while (all);
    if (!this.queue.length) this.hole.value.set((cx - R) * CH, (cz - R) * CH, (cx + R + 1) * CH, (cz + R + 1) * CH);
  }
  private drop(c: Chunk) { this.scene.remove(c.group); c.group.children.forEach((o) => { if (o instanceof THREE.InstancedMesh) o.dispose(); else (o as THREE.Mesh).geometry.dispose(); }); }

  /** Mist thickens with altitude and drifts in patches, as it does on the real mountain. */
  atmosphere(cam: THREE.Vector3, focus: THREE.Vector3, s: number, t: number, dt: number, clear = false) {
    const a = clamp((focus.y - 850) / 850, 0, 1), patch = 0.5 + 0.5 * Math.sin(s * 0.0031 + t * 0.02) * Math.sin(s * 0.0013 + 2);
    const want = clear ? 0.0007 : 0.00055 + a * a * 0.0022 + a * patch * 0.0026; this.fog.density += (want - this.fog.density) * Math.min(1, dt * 0.6);
    const k = clamp(this.fog.density / 0.005, 0, 1); this.fog.color.setRGB(0.56 + k * 0.12, 0.68 + k * 0.05, 0.76 - k * 0.0, THREE.LinearSRGBColorSpace);
    this.sky.material.uniforms.haze.value = clamp(k * 1.1 - 0.08, 0, 0.94); this.sky.position.copy(cam);
    this.sun.intensity = 3.6 - k * 2.2; this.hemi.intensity = 2.3 + k * 0.6;
    const q = 2; this.sun.target.position.set(Math.round(focus.x / q) * q, focus.y, Math.round(focus.z / q) * q); this.sun.position.copy(this.sun.target.position).add(C3.set(95, 125, 75));
  }
}
const C3 = new THREE.Vector3();
