import * as THREE from 'three';
import { Daytime, MOODS } from './daytime';
import { rng } from './textures';

const cache = new Map<Daytime, THREE.Texture>();
/** What paint and glass reflect: the sky of that hour, a line of forest, and grey road below. */
export function reflections(renderer: THREE.WebGLRenderer, d: Daytime) {
  const old = cache.get(d); if (old) return old;
  const m = MOODS[d], W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, r = rng(17), top = Math.max(...m.fogHigh, ...m.zenith, 0.02), k = new THREE.Color();
  const css = (v: number[], s = 1) => `#${k.setRGB(Math.min(1, (v[0] / top) * s), Math.min(1, (v[1] / top) * s), Math.min(1, (v[2] / top) * s)).getHexString()}`, sky = g.createLinearGradient(0, 0, 0, H / 2);
  sky.addColorStop(0, css(m.zenith, 0.42)); sky.addColorStop(0.6, css(m.fogHigh.map((v, i) => (v + m.zenith[i]) / 2), 0.62)); sky.addColorStop(1, css(m.fogHigh)); g.fillStyle = sky; g.fillRect(0, 0, W, H / 2);
  // Soft cloud banks.
  g.filter = 'blur(9px)'; for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.16})`; g.beginPath(); g.ellipse(r() * W, 60 + r() * 130, 40 + r() * 110, 6 + r() * 16, 0, 0, 7); g.fill(); } g.filter = 'none';
  const sun = Math.atan2(m.sun[2], m.sun[0]), sx = (sun / (Math.PI * 2) + 0.5) * W, sy = H / 2 - (Math.atan2(m.sun[1], Math.hypot(m.sun[0], m.sun[2])) / Math.PI) * H; if (m.sunShadow) { const s = g.createRadialGradient(sx, sy, 0, sx, sy, 60); s.addColorStop(0, '#fff'); s.addColorStop(0.25, 'rgba(255,248,230,.8)'); s.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = s; g.fillRect(sx - 60, sy - 60, 120, 120); }
  const road = g.createLinearGradient(0, H / 2, 0, H); road.addColorStop(0, '#5c6163'); road.addColorStop(1, '#35393b'); g.fillStyle = road; g.fillRect(0, H / 2, W, H / 2);
  for (const [base, h, color] of [[H / 2 + 4, 58, '#3d5a35'], [H / 2 + 8, 34, '#22381f']] as const) { g.fillStyle = color; g.beginPath(); g.moveTo(0, base); for (let x = 0; x <= W; x += 7) { const u = (x / W) * Math.PI * 2; g.lineTo(x, base - h * (0.62 + 0.25 * Math.sin(u * 2 + h) + 0.13 * Math.sin(u * 5)) - (x === 0 || x > W - 7 ? 0 : r() * 9)); } g.lineTo(W, base); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; const p = new THREE.PMREMGenerator(renderer), out = p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); cache.set(d, out); return out;
}
