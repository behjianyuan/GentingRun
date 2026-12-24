import * as THREE from 'three';
import { BARRIER, ROAD_HALF } from './car';
import { FirstWorld, redGlobe } from './firstWorld';
import { conifer, floraGeometries } from './flora';
import { Breaks } from './breaks';
import { Divider } from './divider';
import { Network } from './network';
import { Entrance, GAP } from './entrance';
import { Daytime, Mood, MOODS } from './daytime';
import { StreetLamps } from './lamps';
import { blocksView, LOOKOUT, Pavilion } from './landmarks';
import { Castles } from './castle';
import { known, Town } from './town';
import { Outlets, WALL } from './outlets';
import { Skyway } from './skyway';
import { bareEarth, Ground, RouteData } from './ground';
import { Approach, Bends, OPENINGS } from './bends';
import { gombakPlaza, PARAPET, parked, RAIL, Roadside, SEEN, SPLIT, walkway } from './roadside';
import { clamp, Path } from './path';
import { canopyTexture, chevronTexture, facadeTexture, leafTexture, noiseTexture, rng, roadTexture, signTexture, windowGlowTexture } from './textures';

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
  readonly fog = new THREE.FogExp2('#c3d2d6', 0.001); /** Extra mist from the weather, as fog density. */ mist = 0;
  private hemi = new THREE.HemisphereLight('#d8e8f2', '#66734f', 2.3);
  private sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private chunks = new Map<string, Chunk>(); private queue: [number, number][] = []; private center = '';
  private hole = { value: new THREE.Vector4(1, 1, 0, 0) };
  private flora = floraGeometries(); private pine = conifer(21);
  private matGround = new THREE.MeshLambertMaterial({ vertexColors: true, map: noiseTexture(120) });
  private matTree = new THREE.MeshLambertMaterial({ vertexColors: true, map: leafTexture(), alphaTest: 0.45, side: THREE.DoubleSide });
  private matFern = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  private mood: Mood = MOODS.day; readonly lamps: StreetLamps; private facades: THREE.MeshLambertMaterial[] = []; private signs: THREE.MeshLambertMaterial[] = [];
  private divider: Divider; private side: Roadside; private sideDown: Roadside; private sideFoot: Roadside; readonly breaks: Breaks; private skyway: Skyway; private castles: Castles;
  private get up() { return this.net.up; } private get down() { return this.net.down; }
  private roadBits: THREE.Object3D[] = [];
  private blocks: { x0: number; x1: number; z0: number; z1: number }[] = [];

  readonly keepNormals = this.matTree.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };

  constructor(private net: Network, readonly ground: Ground, data: RouteData, private low: boolean) {
    const { up, down } = net;
    const s = this.scene; s.fog = this.fog; s.add(this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
    const c = this.sun.shadow.camera; c.left = c.bottom = -70; c.right = c.top = 70; c.near = 10; c.far = 400; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.12;
    this.sky = this.makeSky(); s.add(this.sky);
    this.castles = new Castles(up, data.gohtong * data.step, (t) => this.signMat(t)); s.add(this.castles.root); this.blocks.push(...this.castles.clear);
    this.makeFar(data); this.makeBuildings(data);
    this.divider = new Divider(up, down, data.gohtong * data.step - 20, [[-1, GAP[0]], GAP, ...net.openings.map((o) => o.up)], OPENINGS); s.add(this.divider.root);
    const gate = new Entrance(up, ground, this.matTree, (t) => this.signMat(t)); s.add(gate.root); const hall = new Pavilion(down, ground, (t) => this.signMat(t)); s.add(hall.root); const town = new Town(data, down, ground, this.matTree, (c) => this.facade(facadeTexture(), windowGlowTexture(), c)); s.add(town.root); this.signs.push(...town.glowing); const bends = new Bends(down, ground, this.matTree, this.flora.near, (t) => this.signMat(t)); s.add(bends.root); const approach = new Approach(up, ground, (t) => this.signMat(t)); s.add(approach.root); const outlets = new Outlets(up, down, ground, this.matTree, this.flora.near, (t) => this.signMat(t)); s.add(outlets.root); this.skyway = new Skyway(up, ground); s.add(this.skyway.root); this.blocks.push(...outlets.clear, ...this.skyway.clear, ...bends.clear, ...approach.clear, ...gate.clear, ...hall.clear, ...town.clear);
    this.breaks = new Breaks(net, (t) => this.signMat(t)); s.add(this.breaks.root);
    // Road edges from Street View. Above the split the downhill road is a road of its own, with parapets over its drops.
    const G = data.gohtong * data.step, top = { from: 15300, to: (data.down.length / 3) * data.step - 40, chev: 0, drop: PARAPET };
    this.side = new Roadside(up, ground, { from: 0, chev: G, drop: RAIL, seen: SEEN, skip: [[0, 94], WALL] }, { from: SPLIT, chev: G, drop: RAIL, seen: SEEN }); this.sideDown = new Roadside(down, ground, top, top, true); s.add(this.side.root, this.sideDown.root, walkway(up, ground), parked(up));
    // The Karak highway: a concrete wall down the middle, which is on the right of both carriageways, and whatever the hillside gives on the left.
    this.sideFoot = new Roadside(net.foot, ground, { from: 0, chev: 1e9, drop: RAIL }, { from: 0, chev: 1e9, drop: PARAPET, seen: [[0, 1e9, 1, PARAPET]] }); const gp = gombakPlaza(net.foot, data.gombak * data.step); s.add(this.sideFoot.root, gp); this.blocks.push({ x0: gp.position.x - 55, x1: gp.position.x + 55, z0: gp.position.z - 55, z1: gp.position.z + 55 });
    this.makeRoad(up, false); this.makeRoad(down, true); this.makeRoad(net.foot, false, true); this.makeSigns(data);
    this.lamps = new StreetLamps(s, up, down, low);
  }

  setDaytime(d: Daytime) {
    const m = (this.mood = MOODS[d]), u = this.sky.material.uniforms, night = m.lamps > 0;
    this.sun.color.set(m.sunColor); this.sun.castShadow = m.sunShadow; this.hemi.color.set(m.sky); this.hemi.groundColor.set(m.ground); this.scene.environmentIntensity = m.env;
    const r = m.sun[1] < 60 ? 100 : 70, c = this.sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); // low sun throws longer shadows
    u.zen.value.fromArray(m.zenith); u.lit.value.fromArray(m.cloudLit); u.shade.value.fromArray(m.cloudDark); u.glow.value.fromArray(m.glow); u.stars.value = m.stars; u.sun.value.fromArray(m.sun).normalize();
    this.lamps.set(m.lamps); for (const f of this.facades) f.emissiveIntensity = m.windows; for (const f of this.signs) f.emissiveIntensity = night ? 0.3 : 0;
  }
  get exposure() { return this.mood.exposure; }

  private makeSky() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { hor: { value: this.fog.color }, haze: { value: 0 }, sun: { value: new THREE.Vector3(0.5, 0.6, 0.4).normalize() }, zen: { value: new THREE.Vector3() }, lit: { value: new THREE.Vector3() }, shade: { value: new THREE.Vector3() }, glow: { value: new THREE.Vector3() }, stars: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 hor, sun, zen, lit, shade, glow; uniform float haze, stars;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
        float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
        void main(){ vec3 v=normalize(d); float e=max(v.y,0.);
          vec3 c=mix(hor, zen, smoothstep(0.02,.65,e));
          vec3 sp=floor(v*210.); float st=h(sp.xy+sp.z*17.3); c+=stars*step(.9975,st)*smoothstep(.05,.35,e)*(.35+.65*h(sp.yz))*vec3(.8,.86,1.);
          vec2 q=v.xz/(e+.18)*1.5; float k=smoothstep(.46,.78,fb(q)); vec3 cl=mix(shade,lit,smoothstep(.45,.75,fb(q+sun.xz*.35)));
          c=mix(c,cl,k*smoothstep(.03,.2,e)*.9); float sd=max(dot(v,sun),0.); c+=glow*(pow(sd,180.)*.8+pow(sd,9.)*.22*(1.-stars)+stars*smoothstep(.99965,.9998,sd)*1.6);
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

  private makeRoad(p: Path, other: boolean, plain = false) {
    const breaks = plain ? [] : this.net.openings.map((o) => (other ? o.down : o.up)), broken = (s: number) => breaks.some(([a, b]) => s >= a && s <= b);
    const tex = roadTexture(), road = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 }), edge = new THREE.MeshLambertMaterial({ color: '#8d8c84', vertexColors: true, map: noiseTexture(150) });
    const slab = new THREE.MeshStandardMaterial({ color: '#8f8e87', map: noiseTexture(165), roughness: 0.8 });
    const steel = new THREE.MeshStandardMaterial({ color: '#b9bfc2', metalness: 0.35, roughness: 0.55, side: THREE.DoubleSide });
    const hidden = (i: number) => { if (!other) return false; const x = p.x(i), z = p.z(i); for (let j = 0; j < this.up.n; j++) if (Math.abs(this.up.x(j) - x) < 9.4 && Math.hypot(this.up.x(j) - x, this.up.z(j) - z) < 9.4) return true; return false; };
    const hide = Array.from({ length: p.n }, (_, i) => hidden(i));
    for (let a = 0; a < p.n - 1; a += 64) {
      const b = Math.min(p.n - 1, a + 64), R = new Strip(), K = new Strip(), E = new Strip(), W = new Strip();
      let run = false, wide = false, joinL = -1, joinR = -1;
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
          const at = i * p.step; if ((l > 0) !== other && broken(at)) { if (l > 0) joinR = -1; else joinL = -1; continue; }
          if (plain ? this.sideFoot.has(l, i) : (other ? at <= this.divider.downEnd || this.sideDown.has(l, i) : (l > 0 && (this.divider.has(at) || at <= GAP[1])) || (l < 0 && (at < 94 || (at > WALL[0] && at < WALL[1]))) || this.side.has(l, i))) { if (l > 0) joinR = -1; else joinL = -1; continue; }
          const o = W.p.length / 3, k = Math.sign(l) * 0.05;
          W.quadRow([[...P(l, 0.42), 0, 0, 1], [...P(l - k, 0.52), 0, 0, 1], [...P(l, 0.6), 0, 0, 1], [...P(l - k, 0.68), 0, 0, 1], [...P(l, 0.78), 0, 0, 1]], false);
          const q = l < 0 ? joinL : joinR; if (l < 0) joinL = o; else joinR = o;
          if (run && q >= 0) { for (let m = 0; m < 4; m++) W.i.push(q + m, q + m + 1, o + m, q + m + 1, o + m + 1, o + m); }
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
    for (let i = 6; i < p.n - 6; i++) { const k = p.curv[i]; if (Math.abs(k) > 1 / 60 && i % 3 === 0 && p.halfAt(i * p.step) < ROAD_HALF + 0.1) if (k > 0 || !this.net.openings.some((o) => i * p.step >= o.up[0] && i * p.step <= o.up[1])) spots.push([i, -Math.sign(k), Math.sign(k)]); }
    const g = new THREE.PlaneGeometry(0.75, 0.75), t = chevronTexture(), mk = (flip: boolean) => { const q = t.clone(); if (flip) { q.wrapS = THREE.RepeatWrapping; q.repeat.x = -1; q.offset.x = 1; q.needsUpdate = true; } const m = new THREE.MeshLambertMaterial({ map: q, emissiveMap: q, emissive: '#fff', emissiveIntensity: 0 }); this.signs.push(m); return m; };
    for (const dir of [-1, 1]) {
      const list = spots.filter((q) => q[2] === dir), m = new THREE.InstancedMesh(g, mk(dir < 0), list.length), o = new THREE.Object3D();
      list.forEach(([i, side], n) => { const l = side * (BARRIER + 0.35), psi = p.psi[i]; o.position.set(p.x(i) - Math.sin(psi) * l, p.y(i) + (side > 0 && this.divider.has(i * p.step) ? 1.75 : 1.25), p.z(i) + Math.cos(psi) * l); o.rotation.set(0, -psi - Math.PI / 2 + side * 0.45, 0); o.updateMatrix(); m.setMatrixAt(n, o.matrix); });
      m.frustumCulled = false; this.scene.add(m);
    }
    const km = (i: number, to: number) => `${Math.max(1, Math.round(((to - i) * p.step) / 1000))} km`;
    const steel = new THREE.MeshLambertMaterial({ color: '#8b9094' }), gi = data.gohtong, end = p.n - 1;
    const F = this.net.foot, gb = data.gombak, at: [number, [string, string?][], Path?][] = [[gb + 40, [['Genting Sempah', km(gb, F.n)], ['Genting Highlands', km(gb, F.n + end)]], F], [gb - 260, [['Plaza Tol Gombak', '1 km'], ['Pusingan U']], F], [F.n - 420, [['803A'], ['Genting Sempah'], ['Genting Highlands']], F], [42, [['Gohtong Jaya', km(42, gi)], ['Genting Highlands', km(42, end)]]], [1250, [['Gohtong Jaya', km(1250, gi)], ['Genting Highlands', km(1250, end)]]], [gi - 60, [['Gohtong Jaya'], ['Genting Highlands', km(gi, end)]]], [gi + 420, [['Genting Highlands', km(gi + 420, end)], ['Gear rendah']]], [end - 700, [['Genting Highlands', km(end - 700, end)]]]];
    for (const [i, lines, p = this.up] of at) {
      const grp = new THREE.Group(), h = (128 + lines.length * 104) / 768 * 4.2, l = -(BARRIER + 2.7), psi = p.psi[i];
      const b = new THREE.Mesh(new THREE.PlaneGeometry(4.2, h), this.signMat(signTexture(lines))); b.position.y = 2.6 + h / 2; b.castShadow = true;
      const back = new THREE.Mesh(b.geometry, steel); back.rotation.y = Math.PI; back.position.set(0, b.position.y, -0.03); grp.add(b, back);
      for (const x of [-1.4, 1.4]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.5, 6), steel); q.position.set(x, 1.2, -0.12); grp.add(q); }
      grp.position.set(p.x(i) - Math.sin(psi) * l, p.y(i), p.z(i) + Math.cos(psi) * l); grp.rotation.y = -psi - Math.PI / 2 ; this.scene.add(grp);
    }
  }

  /** Road signs are retroreflective, so they stay readable in headlights. */
  private signMat(t: THREE.Texture) { const m = new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: 0 }); this.signs.push(m); return m; }

  private makeBuildings(data: RouteData) {
    const H: Record<string, number> = { 'Genting Grand Complex': 24, 'Genting Grand': 78, 'RW Hotel': 68, 'Highlands Hotel': 62, 'Golden Hills Resort': 44, 'AK Antara Signature Mall': 24, 'Arena of Stars': 26, 'Valley Wing': 40, 'Tower A': 135, 'Tower B': 135, 'Tower C': 135, 'Hotel Seri Malaysia': 20 };
    const tex = facadeTexture(), glow = windowGlowTexture(), tint = ['#f3ead9', '#e7e4de', '#f0dcc4', '#dfe5e6', '#efe6cf'];
    const mats = new Map<string, THREE.MeshLambertMaterial>(), mat = (c: string, win: boolean) => { const k = c + win; if (!mats.has(k)) mats.set(k, win ? this.facade(tex, glow, c) : new THREE.MeshLambertMaterial({ color: c })); return mats.get(k)!; };
    // First World Hotel's two towers are mapped without a name, touching the plaza.
    const hotel = [6047, 5269].map((area) => data.buildings.find((b) => !b.name && b.area === area)), mall = data.buildings.find((b) => b.name === 'First World Complex'), special = new Set([...hotel, mall]);
    if (hotel[0] && hotel[1] && mall) this.scene.add(new FirstWorld(hotel[0].pts, hotel[1].pts, mall.pts, (x, z) => this.ground.at(x, z).y, (map, glow) => { const m = this.facade(map, glow, '#ffffff'); m.emissive.set('#fff2dc'); return m; }, this.low).root);
    const WHITE = ['Genting Grand', 'Genting Grand Complex', 'Highlands Hotel', 'RW Hotel'];
    data.buildings.forEach((b, n) => {
      const info = known(b.pts); if ((b.h && b.h < 1) || info?.shop || info?.roof || this.castles.covers(b.pts)) return;
      const xs = b.pts.map((p) => p[0]), zs = b.pts.map((p) => p[1]), box = { x0: Math.min(...xs) - 5, x1: Math.max(...xs) + 5, z0: Math.min(...zs) - 5, z1: Math.max(...zs) + 5 };
      const inside = (x: number, z: number) => { let c = false; for (let i = 0, j = b.pts.length - 1; i < b.pts.length; j = i++) { const [ax, az] = b.pts[i], [bx, bz] = b.pts[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };
      // Anything the carriageway passes through is left out rather than blocking the road.
      for (const p of [this.up, this.down]) for (let i = 0; i < p.n; i++) { const x = p.x(i), z = p.z(i); if (x < box.x0 - 3 || x > box.x1 + 3 || z < box.z0 - 3 || z > box.z1 + 3) continue; for (const [dx, dz] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]]) if (inside(x + dx, z + dz)) return; }
      if (special.has(b)) { this.blocks.push(box); return; }
      const white = WHITE.includes(b.name), gy = b.pts.map(([x, z]) => this.ground.at(x, z).y), lo = Math.min(...gy) - 3, h = info?.h ?? H[b.name] ?? (b.h || (b.area > 1500 ? 16 : 9)), hi = b.name === 'SkyAvenue Complex' ? 1726 : Math.max(...gy) + h; // the mall stays below the plaza roofs
      const shape = new THREE.Shape(b.pts.map(([x, z]) => new THREE.Vector2(x, -z)));
      const g = new THREE.ExtrudeGeometry(shape, { depth: hi - lo, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, lo, 0);
      const uv = g.attributes.uv, ps = g.attributes.position, nm = g.attributes.normal;
      for (let i = 0; i < uv.count; i++) { const horiz = Math.abs(nm.getX(i)) > Math.abs(nm.getZ(i)) ? ps.getZ(i) : ps.getX(i); uv.setXY(i, horiz / 15, (ps.getY(i) - hi) / 13.2); }
      const mesh = new THREE.Mesh(g, [mat(white ? '#93a88b' : '#a9a79f', false), mat(white ? '#ffffff' : info?.tint ?? tint[n % tint.length], true)]);
      if (b.name === 'Genting Grand') this.scene.add(redGlobe(xs.reduce((p, q) => p + q, 0) / xs.length, hi, zs.reduce((p, q) => p + q, 0) / zs.length));
      mesh.castShadow = mesh.receiveShadow = true; this.scene.add(mesh); this.blocks.push(box);
    });
  }

  private facade(map: THREE.Texture, emissiveMap: THREE.Texture, color: string) { const m = new THREE.MeshLambertMaterial({ color, map, emissiveMap, emissive: '#ffd79a', emissiveIntensity: 0 }); this.facades.push(m); return m; }

  private makeChunk(ix: number, iz: number): Chunk {
    const group = new THREE.Group(), g = new THREE.PlaneGeometry(1, 1, SEG, SEG), p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3), r = rng(ix * 7919 + iz * 104729 + 5), X = ix * CH, Z = iz * CH;
    const ys: number[] = [], ds: number[] = [];
    for (let j = 0, k = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++, k++) { const x = X + (i / SEG) * CH, z = Z + (j / SEG) * CH, q = this.ground.at(x, z); ys.push(q.y); ds.push(q.d); p.setXYZ(k, x, q.y, z); uv.setXY(k, x / 7, z / 7); }
    g.computeVertexNormals(); const nm = g.attributes.normal;
    for (let k = 0; k < p.count; k++) {
      const steep = clamp((0.86 - nm.getY(k)) * 6, 0, 1), verge = clamp((20 - ds[k]) / 10, 0, 1), n = r() * 0.05;
      C.setHSL(0.24, 0.33, 0.1 + verge * 0.13 + n); const red = steep * clamp((34 - ds[k]) / 14, 0, 1) * 0.75;
      col.set([C.r + (0.17 - C.r) * red, C.g + (0.27 - C.g) * red, C.b + (0.08 - C.b) * red], k * 3); // cut slopes grow over with ferns
      const bare = bareEarth(p.getX(k), p.getZ(k)); if (bare > 0) { const v = 0.85 + n * 5; for (const [j, q] of [0.56 * v, 0.33 * v, 0.19 * v].entries()) col[k * 3 + j] += (q - col[k * 3 + j]) * bare; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, this.matGround); m.receiveShadow = true; group.add(m);
    const sets = [...this.flora.near, ...this.flora.far, this.flora.fern, this.pine], lists: [THREE.Matrix4, THREE.Color][][] = sets.map(() => []), o = new THREE.Object3D();
    const place = (kind: number, x: number, z: number, y: number, s: number, w: number, c: THREE.Color) => { o.position.set(x, y - 0.4, z); o.rotation.set((r() - 0.5) * 0.1, r() * 6.28, (r() - 0.5) * 0.1); o.scale.set(s * w, s, s * w); o.updateMatrix(); lists[kind].push([o.matrix.clone(), c]); };
    const tries = this.low ? 150 : 330;
    for (let t = 0; t < tries; t++) {
      const x = X + r() * CH, z = Z + r() * CH, q = this.ground.at(x, z);
      if (q.d < 10.5 || (q.d > 14 && blocksView(x, z)) || this.blocks.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) continue;
      const alt = clamp((q.y - 1100) / 600, 0, 1); // cloud forest near the summit is shorter and mossier
      if (q.d < 17) { if (r() < 0.75) { C.setHSL(0.24 + r() * 0.05, 0.5, 0.3 + r() * 0.1); place(5, x, z, q.y + 0.2, 2.2 + r() * 2.6, 1.1, C.clone()); } else { C.setHSL(0.25, 0.42, 0.3); place(3, x, z, q.y - 1.5, 4 + r() * 3, 1.5, C.clone()); } continue; }
      C.setHSL(0.235 + r() * 0.075, 0.3 + r() * 0.16, 0.19 + r() * 0.12); const near = q.d < 42 && !this.low, h = (13 + r() * 13) * (1 - alt * 0.42) * clamp((q.d - 6) / 22, 0.45, 1);
      // Pines were planted along the upper road, as Street View shows from about 900 m up.
      if (q.y > 900 && q.d < 30 && r() < 0.3) { C.setHSL(0.27, 0.32, 0.2 + r() * 0.06); place(6, x, z, q.y, 15 + r() * 8, 1, C.clone()); continue; }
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
  atmosphere(cam: THREE.Vector3, focus: THREE.Vector3, s: number, lampS: number, onUp: boolean, t: number, dt: number, clear = false) {
    const a = clamp((focus.y - 850) / 850, 0, 1), patch = 0.5 + 0.5 * Math.sin(s * 0.0031 + t * 0.02) * Math.sin(s * 0.0013 + 2);
    // The hilltop, 6 km away, shows from the bend by the pavilion.
    const open = 1 - clamp((Math.hypot(focus.x - LOOKOUT.x, focus.z - LOOKOUT.z) - 160) / 160, 0, 1);
    const want = open > 0 && !clear ? 0.00055 - open * 0.00042 : clear ? 0.0007 : 0.00055 + a * a * 0.0022 + a * patch * 0.0026 + this.mist * (0.6 + 0.4 * patch); this.fog.density += (want - this.fog.density) * Math.min(1, dt * 0.6);
    const k = clamp(this.fog.density / 0.005, 0, 1); const m = this.mood, L = m.fogLow, H = m.fogHigh; this.fog.color.setRGB(L[0] + (H[0] - L[0]) * k, L[1] + (H[1] - L[1]) * k, L[2] + (H[2] - L[2]) * k, THREE.LinearSRGBColorSpace);
    this.sky.material.uniforms.haze.value = clamp(k * 1.1 - 0.08, 0, 0.94); this.sky.position.copy(cam);
    this.sun.intensity = m.sunPower * (1 - k * 0.6); this.hemi.intensity = m.ambient * (1 + k * 0.26); this.lamps.update(lampS, onUp); this.skyway.update(t);
    const q = 2; this.sun.target.position.set(Math.round(focus.x / q) * q, focus.y, Math.round(focus.z / q) * q); this.sun.position.copy(this.sun.target.position).add(C3.fromArray(m.sun));
  }
}
const C3 = new THREE.Vector3();
