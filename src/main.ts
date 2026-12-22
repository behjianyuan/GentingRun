import '@fontsource/barlow/400.css'; import '@fontsource/barlow/500.css'; import '@fontsource/barlow-condensed/600.css'; import './style.css';
import * as THREE from 'three';
import { EngineSound } from './audio';
import { autopilot, Car } from './car';
import { CarModel } from './carModel';
import { CARS } from './cars';
import { makeRumble, rumbleStrips, strikes } from './rumble';
import { Daytime, DAYTIMES, MOODS } from './daytime';
import { Gauges } from './gauges';
import { Ground, RouteData } from './ground';
import { Input } from './input';
import { angDiff, clamp, Path, plazaAt } from './path';
import { TOLL_FEE, TollGate, TollPlaza } from './toll';
import { Level, LEVELS, Traffic } from './traffic';
import { TrafficView } from './trafficView';
import { reflections } from './reflections';
import { World } from './world';

const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
const base = import.meta.env.BASE_URL + 'data/';
const text = (id: string, v: string) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
type State = 'loading' | 'title' | 'drive' | 'end';

async function boot() {
  const get = async (f: string) => { const r = await fetch(base + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  const [data, bin] = await Promise.all([get('route.json').then((r) => r.json() as Promise<RouteData>), get('terrain.bin').then((r) => r.arrayBuffer()), document.fonts.load('600 76px "Barlow Condensed"')]);
  const low = matchMedia('(pointer: coarse)').matches, canvas = $<HTMLCanvasElement>('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  let ratio = Math.min(devicePixelRatio, low ? 1.25 : 1.75);
  const cam = new THREE.PerspectiveCamera(62, 1, 0.3, 9000);
  // On the title screen the car sits to the right of the menu (or above it on phones).
  const frameTitle = () => { const w = innerWidth, h = innerHeight; if (/title|end/.test(document.body.dataset.state ?? '')) cam.setViewOffset(w, h, w > 820 ? -w * 0.22 : 0, w > 820 ? 0 : h * 0.24, w, h); else cam.clearViewOffset(); };
  const resize = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; frameTitle(); cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const up = new Path(data.up, data.step), down = new Path(data.down, data.step); up.plaza = plazaAt(data.toll * data.step);
  const ground = new Ground(data.terrain, new Uint16Array(bin), [up, down]);
  const world = new World(up, down, ground, data, low), model = new CarModel(CARS[0]), sound = new EngineSound(), input = new Input(document.querySelectorAll<HTMLElement>('[data-pad]'));
  world.scene.add(model.root);
  const gate = new TollGate(data.toll * data.step), plaza = new TollPlaza(up, gate.s); world.scene.add(plaza.root); let notice = 0;
  const saved = CARS.findIndex((c) => c.id === localStorage.getItem('car')); let pick = Math.max(0, saved), car = new Car(up, CARS[pick]);
  const gauges = new Gauges($<SVGSVGElement>('speedo'), $<SVGSVGElement>('tacho'), CARS[pick]);
  const choose = (i: number) => {
    pick = (i + CARS.length) % CARS.length; const c = CARS[pick], old = car; car = new Car(up, c); car.place(old.s); Object.assign(car, { x: old.x, z: old.z, y: old.y, psi: old.psi, vx: old.vx, s: old.s, lat: old.lat }); model.set(c); gauges.fit(c); localStorage.setItem('car', c.id);
    text('carname', c.name); text('variant', c.variant); text('size', `${[c.l, c.w, c.h].map((v) => Math.round(v * 1000).toLocaleString('en')).join(' × ')} mm, ${c.tyre.w}/${c.tyre.a}R${c.tyre.r} tyres`); text('count', `${pick + 1} of ${CARS.length}`); text('power', `${Math.round(c.hp)} hp`); text('torque', `${c.nm} Nm`); text('weight', `${c.kg.toLocaleString('en')} kg`); text('box', c.boxName);
    text('sprint', c.sprint ? `${c.sprint} s` : 'Not published'); text('top', c.top ? `${c.top} km/h` : 'Not published'); text('paint', c.paint.name + (c.paint.code ? `, ${c.paint.code}` : '')); $('swatch').style.background = c.paint.hex;
  };
  const traffic = new Traffic(up, down, gate.s), cars = new TrafficView(traffic); world.scene.add(cars.root); let level: Level = 'normal', knock = 0;
  const setLevel = (l: Level) => { level = l; localStorage.setItem('traffic', l); traffic.set(l, car); document.querySelectorAll<HTMLInputElement>('[name=traffic]').forEach((r) => { r.checked = r.value === l; }); };
  document.querySelectorAll<HTMLInputElement>('[name=traffic]').forEach((r) => { r.onchange = () => setLevel(r.value as Level); });
  let daytime: Daytime = 'day';
  const setDaytime = (d: Daytime) => { daytime = d; localStorage.setItem('daytime', d); world.setDaytime(d); world.scene.environment = reflections(renderer, d); renderer.toneMappingExposure = world.exposure; model.lights(MOODS[d].lamps > 0); cars.setDark(MOODS[d].lamps); document.querySelectorAll<HTMLInputElement>('[name=daytime]').forEach((r) => { r.checked = r.value === d; }); };
  document.querySelectorAll<HTMLInputElement>('[name=daytime]').forEach((r) => { r.onchange = () => setDaytime(r.value as Daytime); });
  $('prev').onclick = () => choose(pick - 1); $('next').onclick = () => choose(pick + 1);

  let state: State = 'loading', time = 0, clock = 0, startS = 40, shake = 0, snap = true, camYaw = 0; const gohtongS = data.gohtong * data.step, finishS = up.length - 45;
  const setState = (s: State) => { state = s; document.body.dataset.state = s; frameTitle(); };
  const jump = (s: number) => { car.place(s); traffic.reset(car); world.stream(car.x, car.z, true); snap = true; };
  const begin = (s: number) => { startS = s; time = 0; jump(s); gate.reset(s); notice = 0; sound.start(); setState('drive'); (document.activeElement as HTMLElement | null)?.blur(); };
  const title = () => { jump(13600); car.vx = 12; setState('title'); };
  $('full').onclick = () => begin(40); $('summit').onclick = () => begin(gohtongS + 330); $('again').onclick = () => begin(startS); $('back').onclick = title;
  input.onKey = (k) => { if (k === 'KeyT') setDaytime(DAYTIMES[(DAYTIMES.indexOf(daytime) + 1) % DAYTIMES.length]); if (k === 'KeyR' && state === 'drive') { car.place(car.s); traffic.up.clearNear(car.s, 9); snap = true; } const radio = document.activeElement instanceof HTMLInputElement; if (state === 'title' && !radio && k === 'ArrowLeft') choose(pick - 1); if (state === 'title' && !radio && k === 'ArrowRight') choose(pick + 1); if (k === 'KeyM') sound.toggle(); if (k === 'Escape' && state !== 'title') title(); };

  // Route line in the corner, north up.
  const box = (() => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < up.n; i++) { a = Math.min(a, up.x(i)); b = Math.max(b, up.x(i)); c = Math.min(c, up.z(i)); d = Math.max(d, up.z(i)); } return { a, b, c, d }; })();
  const map = $<SVGSVGElement>('map'), W = box.b - box.a, Hh = box.d - box.c; map.setAttribute('viewBox', `0 0 ${(170 * W) / Hh} 170`); map.setAttribute('preserveAspectRatio', 'xMaxYMin meet');
  const m2 = (i: number) => `${(((up.x(i) - box.a) / Hh) * 170).toFixed(1)} ${(((up.z(i) - box.c) / Hh) * 170).toFixed(1)}`;
  const line = 'M' + Array.from({ length: Math.ceil(up.n / 12) }, (_, i) => m2(i * 12)).join('L'); const done = $<SVGPathElement>('done'); $('route').setAttribute('d', line); done.setAttribute('d', line);
  const mapLen = done.getTotalLength(); done.style.strokeDasharray = `${mapLen}`;

  const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const hud = (dt: number) => {
    const first = car.s < gohtongS - 30, left = Math.max(0, (first ? gohtongS : finishS) - car.s) / 1000;
    text('place', first ? 'Gohtong Jaya' : 'Genting Highlands'); text('km', left < 10 ? left.toFixed(1) : String(Math.round(left))); text('time', fmt(time)); text('alt', String(Math.round(car.y))); gauges.set(car.kmh, car.rpm, car.reverse ? 'R' : /cvt|ev/.test(car.spec.box) ? 'D' : String(car.gear), dt);
    const i = Math.round(car.s / up.step), [x, y] = m2(Math.min(i, up.n - 1)).split(' '); $('dot').setAttribute('cx', x); $('dot').setAttribute('cy', y); done.style.strokeDashoffset = `${mapLen * (1 - car.s / up.length)}`;
  };

  // Reaching the top is rewarded with a slow aerial pass of First World Hotel.
  const hotel = (() => { const b = data.buildings.find((q) => q.name === 'First World Complex'); if (!b) return null; const n = b.pts.length; return new THREE.Vector3(b.pts.reduce((a, q) => a + q[0] / n, 0), 1735, b.pts.reduce((a, q) => a + q[1] / n, 0)); })();
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3(), focus = new THREE.Vector3();
  const camera = (dt: number) => {
    const along = Math.cos(angDiff(car.psi, up.at(car.s).psi)), slope = car.grade * along, v = Math.abs(car.vx);
    if (state === 'end' && hotel) {
      camYaw += dt * 0.035; eye.set(hotel.x + Math.cos(camYaw) * 330, hotel.y + 62, hotel.z + Math.sin(camYaw) * 330); cam.position.copy(eye); cam.lookAt(hotel.x, hotel.y - 6, hotel.z);
      if (cam.fov !== 52) { cam.fov = 52; cam.updateProjectionMatrix(); } return 1;
    }
    if (state === 'title' || state === 'end') {
      const a = camYaw += dt * (state === 'end' ? 0.12 : 0), k = state === 'end' ? a : car.psi + 0.62, d = state === 'end' ? 8.5 : 6.6;
      tmp.set(car.x + Math.cos(k) * d, car.y + 2.1 + (state === 'end' ? 0 : slope * d * Math.cos(k - car.psi) - 0.6), car.z + Math.sin(k) * d);
      look.set(car.x, car.y + 0.8, car.z); eye.lerp(tmp, snap ? 1 : 1 - Math.exp(-dt * 9)); if (state === 'end') look.set(car.x, car.y + 1.4, car.z);
    } else {
      camYaw = snap ? car.psi : camYaw + angDiff(car.psi, camYaw) * (1 - Math.exp(-dt * (3.2 + v * 0.12)));
      const d = (5.3 + Math.max(0, 1.1 - cam.aspect) * 4) + v * 0.045 + car.ax * 0.06, cx = Math.cos(camYaw), cz = Math.sin(camYaw);
      tmp.set(car.x - cx * d, car.y + 2.05 - slope * d, car.z - cz * d); eye.x = tmp.x; eye.z = tmp.z; eye.y = snap ? tmp.y : eye.y + (tmp.y - eye.y) * (1 - Math.exp(-dt * 12));
      look.set(car.x + cx * 7, car.y + 1.05 + slope * 7, car.z + cz * 7);
    }
    shake = Math.max(shake * Math.exp(-dt * 7), Math.min(0.22, car.impact * 0.05)); cam.position.copy(eye); cam.position.y = Math.max(cam.position.y + (Math.random() - 0.5) * shake, ground.at(eye.x, eye.z).y + 0.9); cam.position.x += (Math.random() - 0.5) * shake;
    cam.lookAt(look); const f = 60 + v * 0.42; if (Math.abs(f - cam.fov) > 0.05) { cam.fov = f; cam.updateProjectionMatrix(); } snap = false; return along;
  };

  const strips = rumbleStrips(gohtongS); world.scene.add(makeRumble(up, strips)); let slow = 0, struck = 0;
  const tick = (dt: number) => {
    clock += dt;
    const ctl = state === 'title' || auto ? autopilot(car, auto ? 4.2 : 3, auto ? 22 : 13, level === 'off' ? undefined : traffic.ahead(car)) : state === 'drive' ? input.read(dt) : { steer: 0, throttle: 0, brake: 1 };
    const was = gate.paid, gap = gate.update(car, dt); if (gate.paid && !was) notice = 3.5; notice = Math.max(0, notice - dt); plaza.show(gate.open, gate.paid, car.lat, clock, traffic.up.arms);
    const ask = !gate.paid && gap < 260 && gap > -2; $('toll').hidden = state !== 'drive' || !(ask || notice > 0); if (ask) text('toll', gap > 12 ? `Toll ahead. Stop at the barrier to pay ${TOLL_FEE}` : `Stop here to tap, ${TOLL_FEE}`); else if (notice > 0) text('toll', `${TOLL_FEE} paid. Drive on`);
    const s0 = car.s; car.update(dt, ctl); traffic.update(dt, car); knock -= dt; if (car.impact > 0.9 && knock < 0 && state === 'drive') { sound.crash(car.impact); knock = 0.25; } for (const h of strikes(strips, s0, car.s, car.spec.wb, dt)) { struck++; model.jolt(h.axle); if (state === 'drive') sound.stripe(Math.abs(car.vx), h.delay, h.axle === 1); }
    if (state === 'title' && car.s > up.length - 200) jump(13600);
    if (state === 'drive') { time += dt; hud(dt); if (car.s >= finishS) { text('result', `${((finishS - startS) / 1000).toFixed(1)} km and ${Math.round(car.y - up.at(startS).y)} m of climbing in ${fmt(time)}.${startS < gate.s ? ` Toll paid: ${TOLL_FEE}.` : ''}`); setState('end'); camYaw = hotel ? -2.2 : car.psi + 2.4; if (hotel) world.fog.density = 0.0008; } }
    model.update(car, dt, camera(dt)); cars.update(cam.position, clock, dt); world.stream(car.x, car.z); focus.set(car.x, car.y, car.z); if (state === 'end' && hotel) focus.copy(hotel); world.atmosphere(cam.position, focus, car.s, clock, dt, state === 'end'); sound.update(car, state === 'drive');
  };
  let auto = false, last = performance.now();
  const frame = (now: number) => {
    const raw = (now - last) / 1000; last = now; tick(clamp(raw, 0.001, 0.05)); renderer.render(world.scene, cam);
    // Drop resolution on slower machines instead of dropping frames.
    slow = raw > 0.024 && raw < 0.2 ? slow + raw : Math.max(0, slow - raw * 2); if (slow > 2.5 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.82); slow = 0; resize(); }
    requestAnimationFrame(frame);
  };
  if (import.meta.env.DEV) Object.assign(window, { game: { traffic, cars, setLevel, data, gate, strips, get struck() { return struck; }, setDaytime, model, ground, down, get car() { return car; }, choose, world, renderer, cam, tick, begin, jump, up, set auto(v: boolean) { auto = v; }, get ratio() { return ratio; }, render: () => renderer.render(world.scene, cam) } });
  const wanted = localStorage.getItem('daytime') as Daytime; const flow = localStorage.getItem('traffic') as Level; if (flow in LEVELS) level = flow; choose(pick); setLevel(level); setDaytime(DAYTIMES.includes(wanted) ? wanted : 'day'); title(); world.fog.density = 0.0015; ($('full') as HTMLButtonElement).disabled = ($('summit') as HTMLButtonElement).disabled = false; requestAnimationFrame(frame);
}
boot().catch((e) => { console.error(e); $('lede').textContent = 'The game could not start. Check that your browser has WebGL (hardware acceleration) turned on, then reload.'; });
