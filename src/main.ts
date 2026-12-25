import '@fontsource/barlow/400.css'; import '@fontsource/barlow/500.css'; import '@fontsource/barlow-condensed/600.css'; import './style.css';
import * as THREE from 'three';
import { EngineSound } from './audio';
import { bestKey, loadBest, poseAt, Recorder, Run, saveBest } from './best';
import { autopilot, Car } from './car';
import { CarModel, CUSTOM } from './carModel';
import { CARS } from './cars';
import { chase } from './chase';
import { bendBars, makeRumble, rumbleStrips, strikes } from './rumble';
import { Daytime, DAYTIMES, MOODS } from './daytime';
import { Gauges } from './gauges';
import { Ground, RouteData } from './ground';
import { Input } from './input';
import { Network } from './network';
import { garage } from './picker';
import { Rain, Weather, WEATHER } from './rain';
import { angDiff, clamp, plazaAt } from './path';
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

  const net = new Network(data), { up, down, foot } = net; up.plaza = plazaAt(data.toll * data.step);
  const ground = new Ground(data.terrain, new Uint16Array(bin), [up, down, foot]);
  const world = new World(net, ground, data, low), model = new CarModel(CARS[0]), sound = new EngineSound(), input = new Input(document.querySelectorAll<HTMLElement>('[data-pad]'));
  world.scene.add(model.root);
  // The best run so far for this car and start drives alongside as a see-through car.
  const ghost = new CarModel(CARS[0]); ghost.root.visible = false; world.scene.add(ghost.root); let rec = new Recorder(), best: Run | null = null, runKey = '', timing = false;
  const haunt = () => { ghost.set(car.spec); ghost.root.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = false; const ms = ([o.material].flat() as THREE.Material[]).map((m) => { const c = m.clone(); c.transparent = true; c.opacity = Math.min(c.opacity, 0.32); c.depthWrite = false; return c; }); o.material = Array.isArray(o.material) ? ms : ms[0]; } }); };
  const gate = new TollGate(data.toll * data.step), plaza = new TollPlaza(up, gate.s); world.scene.add(plaza.root); let notice = 0;
  const saved = CARS.findIndex((c) => c.id === localStorage.getItem('car')); let pick = Math.max(0, saved), car = new Car(up, CARS[pick], net);
  const gauges = new Gauges($<SVGSVGElement>('speedo'), $<SVGSVGElement>('tacho'), CARS[pick]);
  const choose = (i: number) => {
    pick = (i + CARS.length) % CARS.length; const c = CARS[pick], old = car; car = new Car(old.path, c, net); car.grip = old.grip; car.manual = old.manual; car.place(old.s); Object.assign(car, { x: old.x, z: old.z, y: old.y, psi: old.psi, vx: old.vx, s: old.s, lat: old.lat }); model.set(c); gauges.fit(c); localStorage.setItem('car', c.id);
    text('carname', c.name); text('driving', `${c.name} · ${c.engine}`); text('variant', c.variant); text('size', `${[c.l, c.w, c.h].map((v) => Math.round(v * 1000).toLocaleString('en')).join(' × ')} mm, ${c.tyre.w}/${c.tyre.a}R${c.tyre.r}${c.rear ? `, rear ${c.rear.w}/${c.rear.a}R${c.rear.r}` : ' tyres'}`); text('power', `${Math.round(c.hp)} hp`); text('torque', `${c.nm} Nm`); text('weight', `${c.kg.toLocaleString('en')} kg`); text('box', c.boxName);
    text('sprint', c.sprint ? `${c.sprint} s` : c.sprintEst ? `About ${c.sprintEst} s (estimate)` : 'Not published'); text('top', c.top ? `${c.top} km/h` : c.topEst ? `About ${c.topEst} km/h (estimate)` : 'Not published'); text('paint', c.paint.name + (c.paint.code ? `, ${c.paint.code}` : '')); $('swatch').style.background = c.paint.hex;
  };
  const traffic = new Traffic(up, down, gate.s, net), cars = new TrafficView(traffic); world.scene.add(cars.root); let level: Level = 'normal', knock = 0;
  const setLevel = (l: Level) => { level = l; localStorage.setItem('traffic', l); traffic.set(l, car); document.querySelectorAll<HTMLInputElement>('[name=traffic]').forEach((r) => { r.checked = r.value === l; }); };
  document.querySelectorAll<HTMLInputElement>('[name=traffic]').forEach((r) => { r.onchange = () => setLevel(r.value as Level); });
  let daytime: Daytime = 'day';
  const setDaytime = (d: Daytime) => { daytime = d; localStorage.setItem('daytime', d); world.setDaytime(d); world.scene.environment = reflections(renderer, d); renderer.toneMappingExposure = world.exposure; model.lights(MOODS[d].lamps > 0); cars.setDark(MOODS[d].lamps); document.querySelectorAll<HTMLInputElement>('[name=daytime]').forEach((r) => { r.checked = r.value === d; }); };
  document.querySelectorAll<HTMLInputElement>('[name=daytime]').forEach((r) => { r.onchange = () => setDaytime(r.value as Daytime); });
  const rain = new Rain(); world.scene.add(rain.root);
  const setWeather = (w: Weather) => { localStorage.setItem('weather', w); world.mist = WEATHER[w].mist; car.grip = WEATHER[w].grip; rain.root.visible = w === 'rain'; sound.rain(w === 'rain'); document.querySelectorAll<HTMLInputElement>('[name=weather]').forEach((r) => { r.checked = r.value === w; }); };
  document.querySelectorAll<HTMLInputElement>('[name=weather]').forEach((r) => { r.onchange = () => setWeather(r.value as Weather); });
  $('prev').onclick = () => choose(pick - 1); $('next').onclick = () => choose(pick + 1); const all = $<HTMLDialogElement>('garage'), showAll = garage(all, CARS, (i) => {
    const same = i === pick; choose(i); if (state !== 'drive' || same) return;
    // A new car part way through a drive carries on from the same spot, but the drive no longer counts towards a best time.
    timing = false; best = null; car.manual = car.manual && car.geared; notice = 5; news = `Now in the ${car.spec.name}. No best time this drive.`;
  }); $('all').onclick = () => showAll(pick);

  let state: State = 'loading', time = 0, clock = 0, startS = 40, startDir: 1 | -1 = 1, from = 40, arrived = false, heading: 1 | -1 = 1, turn = 0, home = false, driven = 0, tolls = 0, news = '', shake = 0, snap = true, camYaw = 0; const gohtongS = data.gohtong * data.step, finishS = data.finish * data.step, gombakS = data.gombak * data.step; let startPath = up, atFoot = false, endAt: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 }, endR = 265; /* atFoot: already at the bottom, so reaching Gombak is not an arrival */ // outside First World Hotel, on the ring
  const setState = (s: State) => { state = s; document.body.dataset.state = s; frameTitle(); };
  /** Puts the car on the uphill road, or on the downhill one facing down. */
  const jump = (s: number, dir: 1 | -1 = 1, path = dir > 0 ? up : down) => { car.path = path; car.place(s, undefined, dir); heading = dir; turn = 0; traffic.reset(car); world.stream(car.x, car.z, true); snap = true; };
  const begin = (s: number, dir: 1 | -1 = 1, path = dir > 0 ? up : down) => { startS = s; startDir = dir; startPath = path; atFoot = dir > 0; time = driven = tolls = 0; rec = new Recorder(); runKey = bestKey(car.spec.id, s, dir); best = loadBest(runKey); timing = true; if (best) haunt(); arrived = dir < 0; home = dir > 0; from = net.upS(path, s); jump(s, dir, path); gate.reset(from); car.manual = car.geared && !!localStorage.getItem('manual'); notice = car.geared && !car.manual && /manual/.test(car.spec.boxName) ? 5 : 0; news = 'This car is a manual: press G to shift it yourself'; sound.start(); setState('drive'); (document.activeElement as HTMLElement | null)?.blur(); };
  const title = () => { jump(13600); car.vx = 12; setState('title'); };
  $('full').onclick = () => begin(40); $('summit').onclick = () => begin(gohtongS + 330); $('descend').onclick = () => begin(down.length - 70, -1); $('gombak').onclick = () => begin(gombakS + 40, 1, foot); $('again').onclick = () => begin(startS, startDir, startPath); $('onward').onclick = () => { snap = true; setState('drive'); cam.fov = 60; (document.activeElement as HTMLElement | null)?.blur(); }; $('back').onclick = title;
  // Buttons on the driving screen. Restart and New drive ask first; the drive holds still while any popup is open.
  const ask = $<HTMLDialogElement>('ask'), sure = (q: string, yes: string, then: () => void) => { text('askq', q); text('askyes', yes); $('askyes').onclick = () => { ask.close(); then(); }; ask.showModal(); $('askno').focus(); };
  $('askno').onclick = () => ask.close(); ask.onclick = (e) => { if (e.target === ask) ask.close(); };
  const press = (id: string, act: () => void) => { $(id).onclick = () => { $(id).blur(); act(); }; }; // blurred, so Space or Enter while driving cannot press it again
  press('restart', () => sure('Restart this drive?', 'Yes, restart', () => begin(startS, startDir, startPath))); press('fresh', () => sure('Start a new drive?', 'Yes, new drive', title)); press('swap', () => showAll(pick)); press('seat', () => sit(!inside));
  /** Moves the view into the driver's seat or back out. The button always names where pressing it goes. */
  let inside = false; const sit = (on: boolean) => { inside = on; snap = true; text('seat', on ? 'Outside' : 'Cockpit'); };
  const held = () => ask.open || (all.open && state === 'drive');
  input.onKey = (k) => { if (held()) return; if (k === 'KeyT') setDaytime(DAYTIMES[(DAYTIMES.indexOf(daytime) + 1) % DAYTIMES.length]); if (k === 'KeyR' && state === 'drive') { const dir = car.path === down ? -1 : 1; car.place(car.s, undefined, dir); heading = dir; traffic.clearNear(car, 9); snap = true; } const radio = document.activeElement instanceof HTMLInputElement || all.open; if (state === 'title' && !radio && k === 'ArrowLeft') choose(pick - 1); if (state === 'title' && !radio && k === 'ArrowRight') choose(pick + 1); if (k === 'KeyM') sound.toggle(); if (k === 'KeyC' && state === 'drive') sit(!inside); if (state === 'drive' && car.geared) { if (k === 'KeyG') { car.manual = !car.manual; localStorage.setItem('manual', car.manual ? '1' : ''); notice = 4; news = car.manual ? 'Manual shifting: E up, Q down' : 'Automatic shifting'; } if (k === 'KeyE') car.shiftBy(1); if (k === 'KeyQ') car.shiftBy(-1); } if (k === 'Escape' && state !== 'title') title(); };

  // Route line in the corner, north up.
  const box = (() => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of [up, down, foot]) for (let i = 0; i < p.n; i++) { a = Math.min(a, p.x(i)); b = Math.max(b, p.x(i)); c = Math.min(c, p.z(i)); d = Math.max(d, p.z(i)); } return { a, b, c, d }; })();
  const map = $<SVGSVGElement>('map'), W = box.b - box.a, Hh = box.d - box.c; map.setAttribute('viewBox', `0 0 ${(170 * W) / Hh} 170`); map.setAttribute('preserveAspectRatio', 'xMaxYMin meet');
  const onMap = (x: number, z: number) => [((x - box.a) / Hh) * 170, ((z - box.c) / Hh) * 170].map((v) => v.toFixed(1)), m2 = (i: number, p = up) => onMap(p.x(i), p.z(i)).join(' ');
  const line = 'M' + Array.from({ length: Math.ceil(up.n / 12) }, (_, i) => m2(i * 12)).join('L'); const done = $<SVGPathElement>('done'); $('route').setAttribute('d', line + [down, foot].map((p) => 'M' + Array.from({ length: Math.ceil(p.n / 12) }, (_, i) => m2(i * 12, p)).join('L')).join('')); done.setAttribute('d', line);
  const mapLen = done.getTotalLength(); done.style.strokeDasharray = `${mapLen}`;

  const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  /** Ends the timed run: keeps it if it is the quickest for this car and start, and says how it compares. */
  const finish = () => { if (!timing) return ''; timing = false; const old = best; if (old && time >= old.t) return ` Your best is ${fmt(old.t)}.`; rec.add(time, car); saveBest(runKey, (best = { t: time, path: rec.path })); return old ? ` A new best, ${fmt(old.t - time)} quicker.` : ' Your first time here: beat it next run.'; };
  const hud = (dt: number) => {
    const at = net.upS(car.path, car.s), first = heading > 0 ? at < gohtongS - 30 : at > gohtongS + 30, base = car.path === down ? Math.max(0, car.s - 2460) : at - 40;
    // The road down is longer than the road up in places, so its own distance is used all the way to the bottom.
    const toG = (car.path === foot && car.s < gombakS) || (car.path === down && car.s < 2300 && heading < 0); // on the way down the highway
    const left = (toG ? (car.path === foot ? gombakS - car.s : car.s + gombakS) : car.path === foot ? foot.length - car.s + gohtongS : Math.max(0, heading > 0 ? (first ? gohtongS : finishS) - at : first ? at - gohtongS : base)) / 1000;
    text('place', toG ? 'Plaza Tol Gombak' : first ? 'Gohtong Jaya' : heading > 0 ? 'Genting Highlands' : 'Genting Sempah'); text('km', left < 10 ? left.toFixed(1) : String(Math.round(left))); text('time', fmt(time) + (best ? `, best ${fmt(best.t)}` : '')); text('alt', String(Math.round(car.y))); gauges.set(car.kmh, car.rpm, car.reverse ? 'R' : /cvt|ev/.test(car.spec.box) ? 'D' : (car.manual ? 'M' : '') + car.gear, dt);
    const [x, y] = onMap(car.x, car.z); $('dot').setAttribute('cx', x); $('dot').setAttribute('cy', y); done.style.strokeDashoffset = `${mapLen * (1 - at / up.length)}`;
  };

  // Reaching the top is rewarded with a slow aerial pass of First World Hotel.
  const hotel = new THREE.Vector3(1604, 1735, -3890);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3(), focus = new THREE.Vector3();
  const camera = (dt: number) => {
    const along = Math.cos(angDiff(car.psi, car.path.at(car.s).psi)), slope = car.grade * along, v = Math.abs(car.vx);
    if (state === 'end') {
      camYaw += dt * 0.035; eye.set(endAt.x + Math.cos(camYaw) * endR, endAt.y + endR * 0.38, endAt.z + Math.sin(camYaw) * endR); cam.position.copy(eye); cam.lookAt(endAt.x, endAt.y + endR * 0.09, endAt.z);
      if (cam.fov !== 52) { cam.fov = 52; cam.updateProjectionMatrix(); }
      world.fog.density = Math.min(world.fog.density, 0.0005); return 1; // the mist lifts for the finale
    }
    if (state === 'title') {
      const k = car.psi + 0.62, d = 6.6;
      tmp.set(car.x + Math.cos(k) * d, car.y + 2.1 + slope * d * Math.cos(k - car.psi) - 0.6, car.z + Math.sin(k) * d);
      look.set(car.x, car.y + 0.8, car.z); eye.lerp(tmp, snap ? 1 : 1 - Math.exp(-dt * 9));
    } else if (inside) {
      // From the driver's seat, on the right (in the middle of a single-seater): the view turns with the car itself, with no lag.
      const [lx, up, side] = CUSTOM[car.spec.id]?.eye ?? [car.spec.wb / 2 - (car.spec.cab ?? 0) - 1.56, car.spec.h - 0.23, 0.37], fx = Math.cos(car.psi), fz = Math.sin(car.psi); camYaw = car.psi;
      eye.set(car.x + fx * lx - fz * side, car.y + up + slope * lx, car.z + fz * lx + fx * side); look.set(eye.x + fx * 10, eye.y + slope * 10 - 0.75, eye.z + fz * 10);
    } else {
      camYaw = snap ? car.psi : camYaw + angDiff(car.psi, camYaw) * (1 - Math.exp(-dt * (3.2 + v * 0.12)));
      const { d, up, ahead, y } = chase(car.spec.l, car.spec.h, cam.aspect, v, car.ax), cx = Math.cos(camYaw), cz = Math.sin(camYaw);
      tmp.set(car.x - cx * d, car.y + up - slope * d, car.z - cz * d); eye.x = tmp.x; eye.z = tmp.z; eye.y = snap ? tmp.y : eye.y + (tmp.y - eye.y) * (1 - Math.exp(-dt * 12));
      look.set(car.x + cx * ahead, car.y + y + slope * ahead, car.z + cz * ahead);
    }
    shake = Math.max(shake * Math.exp(-dt * 7), Math.min(0.22, car.impact * 0.05)); cam.position.copy(eye); cam.position.y = Math.max(cam.position.y + (Math.random() - 0.5) * shake, ground.at(eye.x, eye.z).y + (inside && state === 'drive' && CUSTOM[car.spec.id] ? 0.3 : 0.9)); cam.position.x += (Math.random() - 0.5) * shake;
    cam.lookAt(look); const seat = inside && state === 'drive', f = seat ? 68 : chase(car.spec.l, car.spec.h, cam.aspect, v).fov, near = seat ? 0.12 : 0.3; if (Math.abs(f - cam.fov) > 0.05 || cam.near !== near) { cam.fov = f; cam.near = near; cam.updateProjectionMatrix(); } snap = false; return along;
  };

  // Yellow bars seen in Street View about 3.6 km and 10 km up; the red ones are before the roundabout.
  // Slow-down bars: the two yellow sets and the red Gohtong Jaya approach were seen in Street View; the rest come before each sharp bend, both ways.
  const tollS = up.plaza?.s ?? -1e9, clear: [number, number][] = [[tollS - 250, tollS + 250], [3400, 3700], [gohtongS - 400, gohtongS + 300], [9800, 10100]], barsUp = bendBars(up, 1, clear), barsDown = bendBars(down, -1, [[0, 400]]);
  const yellow = [3560, 3572, 3584, 3596, 3608, 9968, 9984, 10000, 10016, 10032, ...barsUp.yellow], reds = [...rumbleStrips(gohtongS), ...barsUp.red], strips = [...yellow, ...reds].sort((a, b) => a - b), stripsDown = [...barsDown.yellow, ...barsDown.red].sort((a, b) => a - b);
  world.scene.add(makeRumble(up, rumbleStrips(gohtongS)), makeRumble(up, barsUp.red, undefined, 0.9), makeRumble(up, yellow, '#e0b22a', 0.9), makeRumble(down, barsDown.red, undefined, 0.9), makeRumble(down, barsDown.yellow, '#e0b22a', 0.9)); let slow = 0, struck = 0;
  const tick = (dt: number) => {
    clock += dt;
    const ctl = state === 'title' || auto ? autopilot(car, auto ? 4.2 : 3, auto ? 22 : 13, level === 'off' ? undefined : traffic.ahead(car), auto ? heading : 1) : state === 'drive' ? input.read(dt) : { steer: 0, throttle: 0, brake: 1 };
    const was = gate.paid, gap = gate.update(car, dt); if (gate.paid && !was) { tolls++; notice = 3.5; news = `${TOLL_FEE} paid. Drive on`; } notice = Math.max(0, notice - dt); plaza.show(gate.open, gate.paid, car.path === up ? car.lat : 0, clock, traffic.up.arms);
    const ask = !gate.paid && gap < 260 && gap > -2 && heading > 0; $('toll').hidden = state !== 'drive' || !(ask || notice > 0); if (ask) text('toll', gap > 12 ? `Toll ahead. Stop at the barrier to pay ${TOLL_FEE}` : `Stop here to tap, ${TOLL_FEE}`); else if (notice > 0) text('toll', news);
    const s0 = car.s, p0 = car.path; car.update(dt, ctl); traffic.update(dt, car); driven += Math.abs(car.vx) * dt; world.breaks.update(car, dt);
    // The signs follow the way you are really going, not every wiggle while you turn round.
    turn = car.dir !== heading && car.vx > 1 ? turn + dt : 0; if (turn > 0.8) { heading = car.dir; turn = 0; } if (car.path !== p0 && (s0 < 3 || s0 > p0.length - 3)) heading = car.dir; knock -= dt; if (car.impact > 0.9 && knock < 0 && state === 'drive') { sound.crash(car.impact); knock = 0.25; } if (car.path === p0 && (p0 === up || p0 === down)) for (const h of strikes(p0 === up ? strips : stripsDown, s0, car.s, car.spec.wb, dt)) { struck++; model.jolt(h.axle); if (state === 'drive') sound.stripe(Math.abs(car.vx), h.delay, h.axle === 1); }
    const at = net.upS(car.path, car.s); if (at < finishS - 1500) arrived = false; if (at > 1500) home = atFoot = false;
    if (state === 'drive' && heading < 0 && !home && at < 60) { home = true; notice = 6; news = `Back at Genting Sempah in ${fmt(time)}.${finish()} Keep on for the highway to Plaza Tol Gombak`; }
    if (state === 'title' && car.s > up.length - 200) jump(13600);
    const g = state === 'drive' && timing && best ? poseAt(best, time) : null; ghost.root.visible = !!g; if (g) { ghost.root.position.set(g.x, g.y + 0.01, g.z); ghost.root.rotation.set(0, -g.psi, g.pitch); }
    if (state === 'drive') { time += dt; hud(dt); if (timing) rec.add(time, car); if (!atFoot && car.path === foot && car.s > gombakS - 140 && car.s < gombakS) { atFoot = true; endAt = foot.at(gombakS); endR = 75; text('endtitle', 'Plaza Tol Gombak'); text('onwardhint', 'U-turn here and climb again'); text('result', `${(driven / 1000).toFixed(1)} km driven, ${Math.max(0, Math.round(up.at(from).y - car.y))} m lower than where you began, in ${fmt(time)}.`); setState('end'); camYaw = -2.2; }
      if (!arrived && car.path === up && car.s >= finishS && heading > 0) { arrived = true; endAt = hotel; endR = 265; text('endtitle', 'You made it to the top'); text('onwardhint', 'The road loops back down'); text('result', `${(driven / 1000).toFixed(1)} km driven, ${Math.max(0, Math.round(car.y - up.at(from).y))} m higher than where you began, in ${fmt(time)}.${tolls ? ` Toll paid: ${TOLL_FEE}${tolls > 1 ? ` × ${tolls}` : ''}.` : ''}${finish()}`); setState('end'); camYaw = -2.2; world.fog.density = 0.0008; } }
    model.update(car, dt, camera(dt)); rain.update(cam.position, dt); cars.update(cam.position, clock, dt); world.stream(car.x, car.z); focus.set(car.x, car.y, car.z); if (state === 'end') focus.set(endAt.x, endAt.y, endAt.z); world.atmosphere(cam.position, focus, at, car.s, car.path === up, clock, dt, state === 'end'); sound.update(car, state === 'drive');
  };
  let auto = false, last = performance.now();
  const frame = (now: number) => {
    const raw = (now - last) / 1000; last = now; if (!held()) tick(clamp(raw, 0.001, 0.05)); renderer.render(world.scene, cam);
    // Drop resolution on slower machines instead of dropping frames.
    slow = raw > 0.024 && raw < 0.2 ? slow + raw : Math.max(0, slow - raw * 2); if (slow > 2.5 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.82); slow = 0; resize(); }
    requestAnimationFrame(frame);
  };
  if (import.meta.env.DEV) Object.assign(window, { game: { set inside(v: boolean) { sit(v); }, setWeather, traffic, cars, setLevel, data, gate, strips, stripsDown, get struck() { return struck; }, setDaytime, model, ground, down, net, get heading() { return heading; }, get state() { return state; }, get car() { return car; }, choose, world, renderer, cam, tick, begin, jump, up, set auto(v: boolean) { auto = v; }, get ratio() { return ratio; }, render: () => renderer.render(world.scene, cam) } });
  const wanted = localStorage.getItem('daytime') as Daytime; const flow = localStorage.getItem('traffic') as Level; if (flow in LEVELS) level = flow; choose(pick); setLevel(level); setDaytime(DAYTIMES.includes(wanted) ? wanted : 'day'); const sky = localStorage.getItem('weather') as Weather; setWeather(sky in WEATHER ? sky : 'clear'); title(); world.fog.density = 0.0015; ($('gombak') as HTMLButtonElement).disabled = ($('full') as HTMLButtonElement).disabled = ($('summit') as HTMLButtonElement).disabled = ($('descend') as HTMLButtonElement).disabled = false; requestAnimationFrame(frame);
}
boot().catch((e) => { console.error(e); document.body.dataset.state = 'title'; $('lede').textContent = 'The game could not start. Check that your browser has WebGL (hardware acceleration) turned on, then reload.'; });
