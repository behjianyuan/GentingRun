// Downloads open elevation tiles (Terrarium format, AWS Open Data) for the Genting area.
import { mkdir, writeFile, access } from 'node:fs/promises';
import { Z, BBOX, tileX, tileY } from './geo.mjs';
const dir = new URL('./cache/dem/', import.meta.url);
await mkdir(dir, { recursive: true });
const jobs = [];
for (let x = Math.floor(tileX(BBOX.w)); x <= Math.floor(tileX(BBOX.e)); x++)
  for (let y = Math.floor(tileY(BBOX.n)); y <= Math.floor(tileY(BBOX.s)); y++) jobs.push([x, y]);
const total = jobs.length;
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let j; (j = jobs.pop()); ) {
    const out = new URL(`${j[0]}_${j[1]}.png`, dir);
    if (await access(out).then(() => true, () => false)) continue;
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${j[0]}/${j[1]}.png`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`tile ${j} -> ${r.status}`);
    await writeFile(out, Buffer.from(await r.arrayBuffer()));
  }
}));
console.log(`${total} elevation tiles ready`);
