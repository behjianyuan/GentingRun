// Turns cached OpenStreetMap + elevation data into public/data/route.json and terrain.bin
import { readFile, writeFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import { tileX, tileY, toXZ, toLatLon } from './geo.mjs';
const cache = new URL('./cache/', import.meta.url), outDir = new URL('../public/data/', import.meta.url);
const osm = JSON.parse(await readFile(new URL('osm.json', cache), 'utf8'));
const bld = { elements: [] };
for (const f of ['gohtong.json', 'permai.json', 'top.json']) {
  const { elements } = JSON.parse(await readFile(new URL(f, cache), 'utf8'));
  const nd = new Map(), wy = new Map();
  for (const e of elements) if (e.type === 'node') nd.set(e.id, e); else if (e.type === 'way') wy.set(e.id, e.nodes.map((n) => nd.get(n)).filter(Boolean));
  for (const e of elements) if (e.tags?.building && e.tags.building !== 'no') {
    if (e.type === 'way') bld.elements.push({ ...e, geometry: wy.get(e.id) });
    if (e.type === 'relation') bld.elements.push({ ...e, members: e.members.map((m) => ({ ...m, geometry: wy.get(m.ref) })) });
  }
}

// ---------- elevation ----------
const tiles = new Map();
async function loadTiles() {
  const { readdir } = await import('node:fs/promises');
  await Promise.all((await readdir(new URL('dem/', cache))).map(async (f) => {
    tiles.set(f.replace('.png', ''), PNG.sync.read(await readFile(new URL('dem/' + f, cache))));
  }));
}
await loadTiles();
function px(ix, iy) {
  const t = tiles.get(`${ix >> 8}_${iy >> 8}`);
  if (!t) throw new Error('outside elevation tiles');
  const i = ((iy & 255) * 256 + (ix & 255)) * 4, d = t.data;
  return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
}
function dem(x, z) {
  const [lat, lon] = toLatLon(x, z);
  const fx = tileX(lon) * 256 - 0.5, fy = tileY(lat) * 256 - 0.5;
  const ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
  return (px(ix, iy) * (1 - u) + px(ix + 1, iy) * u) * (1 - v) + (px(ix, iy + 1) * (1 - u) + px(ix + 1, iy + 1) * u) * v;
}

// ---------- routing on the one-way road graph ----------
const nodes = new Map(), key = (p) => `${p.lat.toFixed(7)},${p.lon.toFixed(7)}`;
const node = (p) => { const k = key(p); if (!nodes.has(k)) nodes.set(k, { k, p: toXZ(p.lat, p.lon), out: [] }); return nodes.get(k); };
const main = /Genting Sempah - Genting|Goh Tong|Bulatan Gohtong/;
for (const w of osm.elements) {
  const pen = main.test(w.tags.name ?? '') ? 1 : 6, ow = w.tags.oneway;
  for (let i = 1; i < w.geometry.length; i++) {
    const a = node(w.geometry[i - 1]), b = node(w.geometry[i]);
    const c = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) * pen;
    if (ow !== '-1') a.out.push([b, c]);
    if (ow !== 'yes' && w.tags.junction !== 'roundabout') b.out.push([a, c]);
  }
}
const near = (lat, lon) => { const [x, z] = toXZ(lat, lon); let best, bd = 1e9; for (const n of nodes.values()) { const d = Math.hypot(n.p[0] - x, n.p[1] - z); if (d < bd) { bd = d; best = n; } } return best; };
function route(...pts) {
  const all = [];
  for (let i = 1; i < pts.length; i++) {
    const from = near(...pts[i - 1]), to = near(...pts[i]);
    const dist = new Map([[from, 0]]), prev = new Map(), open = new Set([from]);
    while (open.size) {
      let u, ud = Infinity; for (const n of open) if (dist.get(n) < ud) { ud = dist.get(n); u = n; }
      open.delete(u); if (u === to) break;
      for (const [v, c] of u.out) if (ud + c < (dist.get(v) ?? Infinity)) { dist.set(v, ud + c); prev.set(v, u); open.add(v); }
    }
    if (!prev.has(to)) throw new Error(`no route on leg ${i}`);
    const leg = []; for (let n = to; n; n = prev.get(n)) leg.push(n.p);
    leg.reverse(); all.push(...(all.length ? leg.slice(1) : leg));
  }
  return all;
}

// ---------- geometry helpers ----------
const STEP = 4, MIN_R = 9;
function resample(pts, step) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const n = Math.round(L.at(-1) / step), out = [];
  for (let i = 0, j = 1; i <= n; i++) { const s = (i / n) * L.at(-1); while (j < L.length - 1 && L[j] < s) j++; const t = (s - L[j - 1]) / (L[j] - L[j - 1] || 1); out.push(pts[j - 1].map((v, k) => v + (pts[j][k] - v) * t)); }
  return out;
}
function smooth(arr, sigma) {
  const r = Math.ceil(sigma * 3), w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  return arr.map((_, i) => { let s = 0, t = 0; const m = Math.min(r, i, arr.length - 1 - i); for (let k = -m; k <= m; k++) { s += arr[i + k] * w[k + r]; t += w[k + r]; } return s / t; });
}
function build(pts) {
  let p = resample(pts, STEP);
  const xs = smooth(p.map((q) => q[0]), 1.8), zs = smooth(p.map((q) => q[1]), 1.8);
  p = resample(xs.map((x, i) => [x, zs[i]]), STEP);
  // Junction corners are sharper than a car would drive: relax anything tighter than MIN_R.
  for (let it = 0; it < 40; it++) {
    const w = new Float64Array(p.length); let any = false;
    for (let i = 2; i < p.length - 2; i++) if (radius(p, i, 2) < MIN_R) { any = true; for (let k = -5; k <= 5; k++) if (p[i + k]) w[i + k] = Math.max(w[i + k], 1 - Math.abs(k) / 6); }
    if (!any) break;
    p = p.map((q, i) => (i && i < p.length - 1 && w[i] ? q.map((v, k) => v + ((p[i - 1][k] + p[i + 1][k]) / 2 - v) * 0.7 * w[i]) : q));
    p = resample(p, STEP);
  }
  return p;
}
function radius(p, i, n) {
  const a = Math.atan2(p[i][1] - p[i - n][1], p[i][0] - p[i - n][0]), b = Math.atan2(p[i + n][1] - p[i][1], p[i + n][0] - p[i][0]);
  let d = Math.abs(b - a); if (d > Math.PI) d = 2 * Math.PI - d; return (n * STEP) / (d || 1e-6);
}
const MAX_GRADE = 0.145;
function profile(p) {
  let y = smooth(p.map(([x, z]) => dem(x, z)), 14);
  for (let it = 0; it < 6000; it++) for (let i = 1; i < y.length; i++) {
    const d = y[i] - y[i - 1], m = MAX_GRADE * STEP; if (Math.abs(d) > m) { const e = (Math.abs(d) - m) / 2 * Math.sign(d); y[i] -= e; y[i - 1] += e; }
  }
  return smooth(y, 6);
}

const SUMMIT = (process.env.SUMMIT ?? '3.4240,101.7969').split(',').map(Number);
let up = build(route([3.3512, 101.7836], SUMMIT));
const down = build(route([3.4191, 101.7973], [3.3508, 101.7829])).reverse(); // stored uphill-wards
// Toll node 346190916. The real plaza bulges to the left of the mapped line and the downhill road runs right beside it.
const [tx, tz] = toXZ(3.3628387, 101.7750598); let ti = 0, td = 1e9;
const findToll = () => { td = 1e9; up.forEach((p, i) => { const d = Math.hypot(p[0] - tx, p[1] - tz); if (d < td) { td = d; ti = i; } }); };
// Same widening as Path.halfAt with plazaAt in src/path.ts.
const extra = (i) => { const d = (i - ti) * STEP, t = Math.min(1, Math.max(0, d < 0 ? (112 + d) / 62 : (170 - d) / 120)); return 13.6 * t * t * (3 - 2 * t); };
{
  findToll(); const psi = up.map((_, i) => { const a = up[Math.max(0, i - 2)], b = up[Math.min(up.length - 1, i + 2)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
  up = resample(up.map(([x, z], i) => { const k = 6 * extra(i) / 13.6; return [x + Math.sin(psi[i]) * k, z - Math.cos(psi[i]) * k]; }), STEP); findToll();
}
// Keep the two carriageways a full road width apart; where they genuinely merge the gap stays small and is hidden later.
const nearestUp = (q) => { let bd = 1e9, bj = 0; for (let j = 0; j < up.length; j++) { const d = Math.hypot(up[j][0] - q[0], up[j][1] - q[1]); if (d < bd) { bd = d; bj = j; } } return [bd, bj]; };
{
  const beside = down.map((q) => { const [d, j] = nearestUp(q), w = Math.min(1, extra(j) / 7); return w > 0 ? [(up[j][0] - q[0]) / d * (d - extra(j) - 11.6) * w, (up[j][1] - q[1]) / d * (d - extra(j) - 11.6) * w] : [0, 0]; });
  const bx = smooth(beside.map((v) => v[0]), 3), bz = smooth(beside.map((v) => v[1]), 3); down.forEach((q, i) => { q[0] += bx[i]; q[1] += bz[i]; });
  const sep = 10.8, push = down.map((q) => { const [d, j] = nearestUp(q); return d < sep && d > 2.5 ? [(q[0] - up[j][0]) / d * (sep - d), (q[1] - up[j][1]) / d * (sep - d)] : [0, 0]; });
  const px = smooth(push.map((v) => v[0]), 1.5), pz = smooth(push.map((v) => v[1]), 1.5); down.forEach((q, i) => { q[0] += px[i]; q[1] += pz[i]; });
}
const upY = profile(up), downY = profile(down);
// The plaza stands on level concrete.
for (let i = -20, y0 = upY[ti]; i <= 20; i++) { const t = Math.min(1, Math.max(0, (20 - Math.abs(i)) / 12)), k = t * t * (3 - 2 * t); upY[ti + i] += (y0 - upY[ti + i]) * k; }
// Where the carriageways run side by side they share one level.
let minGap = 1e9; const gaps = [];
const blended = downY.map((y, i) => {
  let bd = 1e9, bj = 0; for (let j = 0; j < up.length; j++) { const d = Math.hypot(up[j][0] - down[i][0], up[j][1] - down[i][1]); if (d < bd) { bd = d; bj = j; } }
  gaps.push(bd); minGap = Math.min(minGap, bd);
  const t = Math.min(1, Math.max(0, (bd - extra(bj) - 13) / 16)); return upY[bj] * (1 - t) + y * t;
});
const downYs = smooth(blended, 3);

// ---------- terrain grid ----------
const CELL = 25, M = 1500, all = [...up, ...down];
const x0 = Math.min(...all.map((p) => p[0])) - M, x1 = Math.max(...all.map((p) => p[0])) + M, z0 = Math.min(...all.map((p) => p[1])) - M, z1 = Math.max(...all.map((p) => p[1])) + M;
const nx = Math.ceil((x1 - x0) / CELL) + 1, nz = Math.ceil((z1 - z0) / CELL) + 1;
const grid = new Uint16Array(nx * nz);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) grid[j * nx + i] = Math.max(0, Math.round(dem(x0 + i * CELL, z0 + j * CELL) * 20));
// Genting Permai: the elevation tiles predate the levelled terrace east of the road, so bring it up to road height.
{
  const [cx, cz] = toXZ(3.38596, 101.773944), ss = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }; let mi = 0, md = 1e9; up.forEach((p, i) => { const d = Math.hypot(p[0] - cx, p[1] - cz); if (d < md) { md = d; mi = i; } });
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * CELL, z = z0 + j * CELL; if (Math.hypot(x - cx, z - cz) > 480) continue; let bd = 1e9, b = 0; for (let k = mi - 90; k < mi + 110; k++) { const d = Math.hypot(up[k][0] - x, up[k][1] - z); if (d < bd) { bd = d; b = k; } }
    const a = up[b - 1], c = up[b + 1], side = (c[0] - a[0]) * (z - up[b][1]) - (c[1] - a[1]) * (x - up[b][0]); if (side <= 0 || bd > 420) continue;
    const w = ss((420 - bd) / 100) * ss((b - mi + 80) / 35) * ss((mi + 100 - b) / 35); const o = j * nx + i; grid[o] = Math.round(grid[o] + ((upY[b] - 0.6) * 20 - grid[o]) * w);
  }
}

// ---------- buildings ----------
const buildings = [];
for (const e of bld.elements) {
  const rings = e.type === 'relation' ? e.members.filter((m) => m.role === 'outer' && m.geometry).map((m) => m.geometry) : [e.geometry];
  for (const g of rings) {
    if (!g || g.length < 4) continue;
    const pts = g.slice(0, -1).map((p) => toXZ(p.lat, p.lon).map((v) => +v.toFixed(1)));
    const area = Math.abs(pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    if (area < 60) continue;
    const lv = parseFloat(e.tags['building:levels']), h = parseFloat(e.tags.height);
    buildings.push({ name: e.tags.name ?? '', h: h || (lv ? lv * 3.3 : 0), area: Math.round(area), pts });
  }
}
const pack = (p, y) => p.flatMap((q, i) => [+q[0].toFixed(2), +y[i].toFixed(2), +q[1].toFixed(2)]);
const gj = toXZ(3.3995, 101.7695); let gi = 0, gd = 1e9; up.forEach((p, i) => { const d = Math.hypot(p[0] - gj[0], p[1] - gj[1]); if (d < gd) { gd = d; gi = i; } });
// Toll booth node 346190916 in OpenStreetMap, "Genting Highlands Entry".
await writeFile(new URL('route.json', outDir), JSON.stringify({ step: STEP, gohtong: gi, toll: ti, up: pack(up, upY), down: pack(down, downYs), terrain: { x0, z0, nx, nz, cell: CELL, scale: 20 }, buildings }));
await writeFile(new URL('terrain.bin', outDir), Buffer.from(grid.buffer));

// ---------- report ----------
const gr = upY.slice(1).map((v, i) => (v - upY[i]) / STEP);
let minR = 1e9; const tight = []; for (let i = 3; i < up.length - 3; i++) { const R = radius(up, i, 3); minR = Math.min(minR, R); if (R < 18) tight.push(+(i * STEP / 1000).toFixed(2)); }
const sg = [...gaps].sort((a, b) => a - b);
console.log({ toll: `${ti * STEP} m, ${td.toFixed(1)} m from its mapped position, carriageway gap ${Math.min(...down.map((q) => Math.hypot(q[0] - up[ti][0], q[1] - up[ti][1]))).toFixed(1)} m`, upKm: (up.length * STEP) / 1000, downKm: (down.length * STEP) / 1000, start: upY[0], gohtong: upY[gi], gohtongKm: gi * STEP / 1000, end: upY.at(-1), peak: Math.max(...upY), maxGrade: Math.max(...gr), minGrade: Math.min(...gr), minR, tight: tight.join(' '), gapPct: [0, .05, .25, .5, .75, .95].map((q) => +sg[Math.floor(q * (sg.length - 1))].toFixed(1)), grid: [nx, nz], buildings: buildings.length });
console.log(upY.filter((_, i) => i % 125 === 0).map((v) => Math.round(v)).join(' '));
console.log(buildings.filter((b) => b.name || b.h > 30).sort((a, b) => b.area - a.area).slice(0, 40).map((b) => `${b.name}|h${b.h}|${b.area}|${b.pts[0]}`).join('\n'));
