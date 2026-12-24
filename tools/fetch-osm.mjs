// Downloads roads and buildings from OpenStreetMap (ODbL). Results are cached in tools/cache.
import { mkdir, writeFile, access } from 'node:fs/promises';
const dir = new URL('./cache/', import.meta.url);
await mkdir(dir, { recursive: true });
const HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const Q = {
  'osm.json': `[out:json][timeout:60];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$"](3.33,101.72,3.45,101.82);out tags geom;`,
  // The Karak highway from Plaza Tol Gombak up to the Genting Sempah exit, with its toll booths and numbered exits.
  'karak.json': `[out:json][timeout:60];(way["highway"~"^(motorway|trunk|primary|motorway_link|trunk_link|primary_link)$"](3.22,101.69,3.36,101.80);node["barrier"="toll_booth"](3.22,101.69,3.36,101.80);node["highway"="motorway_junction"](3.22,101.69,3.36,101.80););out tags geom;`,
};
await Promise.all(Object.entries(Q).map(async ([file, q]) => {
  const out = new URL(file, dir);
  if (await access(out).then(() => true, () => false)) return console.log(file, 'cached');
  for (let i = 0; i < 8; i++) {
    try {
      const r = await fetch(HOSTS[i % HOSTS.length], { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'road-research/1.0' }, signal: AbortSignal.timeout(40000) });
      const t = await r.text();
      if (r.ok && t.startsWith('{')) { await writeFile(out, t); return console.log(file, t.length); }
      console.log(file, 'server busy', r.status);
    } catch (e) { console.log(file, e.message); }
    await new Promise((s) => setTimeout(s, 2000 * (i + 1)));
  }
  throw new Error(`${file}: Overpass unavailable, try again later`);
}));

// Buildings for two small areas come from the main OSM API, which returns nodes and ways separately.
const AREAS = { 'gohtong.json': '101.762,3.392,101.778,3.408', 'permai.json': '101.7685,3.3815,101.7805,3.3905', 'top.json': '101.784,3.412,101.804,3.432' };
await Promise.all(Object.entries(AREAS).map(async ([file, bbox]) => {
  const out = new URL(file, dir);
  if (await access(out).then(() => true, () => false)) return console.log(file, 'cached');
  const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${bbox}`, { headers: { 'User-Agent': 'road-research/1.0' }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${file}: ${r.status}`);
  await writeFile(out, await r.text());
}));
