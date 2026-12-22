import * as THREE from 'three';

export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function make(w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, rng(w * 31 + h));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** u runs across the carriageway, v covers 12 m of travel. */
export const roadTexture = () => make(512, 768, (g, r) => {
  g.fillStyle = '#55575a'; g.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 26000; i++) { const v = 62 + r() * 58; g.fillStyle = `rgba(${v},${v},${v + 3},.5)`; g.fillRect(r() * 512, r() * 768, 1 + r() * 2, 1 + r() * 2); }
  for (const x of [105, 195, 317, 407]) { const m = g.createLinearGradient(x - 34, 0, x + 34, 0); m.addColorStop(0, 'rgba(25,25,28,0)'); m.addColorStop(0.5, 'rgba(25,25,28,.26)'); m.addColorStop(1, 'rgba(25,25,28,0)'); g.fillStyle = m; g.fillRect(x - 34, 0, 68, 768); }
  g.fillStyle = 'rgba(232,232,224,.9)'; g.fillRect(24, 0, 8, 768); g.fillRect(480, 0, 8, 768); g.fillRect(252, 0, 8, 288);
  for (let i = 0; i < 2600; i++) { g.fillStyle = 'rgba(80,82,85,.45)'; const x = [24, 480, 252][i % 3]; g.fillRect(x + r() * 8, r() * 768, 2, 2); }
});
export const noiseTexture = (lo: number, size = 256, dots = 9000) => make(size, size, (g, r) => {
  g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < dots; i++) { const v = lo + r() * (255 - lo), s = 1 + r() * 4; g.fillStyle = `rgba(${v},${v},${v},.55)`; g.beginPath(); g.ellipse(r() * size, r() * size, s, s * 0.55, r() * 6, 0, 7); g.fill(); }
});
export const canopyTexture = () => make(512, 512, (g, r) => {
  g.fillStyle = '#4c5548'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = r() * 512, y = r() * 512, s = 9 + r() * 17, l = 120 + r() * 120;
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      const m = g.createRadialGradient(x + ox - s * 0.3, y + oy - s * 0.3, 1, x + ox, y + oy, s); m.addColorStop(0, `rgba(${l},${l},${l * 0.9},1)`); m.addColorStop(0.75, `rgba(${l * 0.6},${l * 0.65},${l * 0.58},.95)`); m.addColorStop(1, 'rgba(40,46,40,0)');
      g.fillStyle = m; g.beginPath(); g.arc(x + ox, y + oy, s, 0, 7); g.fill();
    }
  }
});
/** One tile is a 4 x 4 block of hotel windows. */
export const facadeTexture = () => make(256, 256, (g, r) => {
  g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `hsl(205 ${14 + r() * 12}% ${26 + r() * 20}%)`; g.fillRect(i * 64 + 13, j * 64 + 15, 38, 33); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(i * 64 + 31, j * 64 + 15, 2, 33); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(i * 64, j * 64 + 58, 64, 3); }
});
export const chevronTexture = () => make(128, 128, (g) => {
  g.fillStyle = '#f5c400'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#111'; g.beginPath(); g.moveTo(30, 12); g.lineTo(62, 12); g.lineTo(100, 64); g.lineTo(62, 116); g.lineTo(30, 116); g.lineTo(66, 64); g.fill();
}, false);
export const signTexture = (lines: [string, string?][]) => make(768, 128 + lines.length * 104, (g) => {
  const h = 128 + lines.length * 104; g.fillStyle = '#0b4ea2'; g.fillRect(0, 0, 768, h); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.roundRect(14, 14, 740, h - 28, 24); g.stroke();
  g.fillStyle = '#fff'; g.font = '600 76px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle';
  lines.forEach(([a, b], i) => { const y = 116 + i * 104; g.textAlign = 'left'; g.fillText(a, 56, y); if (b) { g.textAlign = 'right'; g.fillText(b, 712, y); } });
}, false);
/** A spray of leaves on a transparent background, with an opaque patch in the uv origin corner. */
export const leafTexture = () => make(256, 256, (g, r) => {
  for (let i = 0; i < 230; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 150 + r() * 105, s = 8 + r() * 9;
    g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 2); g.fillStyle = `rgb(${l * 0.95},${l},${l * 0.8})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.62, s * 1.25, 0); g.quadraticCurveTo(0, s * 0.62, -s, 0); g.fill();
    g.strokeStyle = 'rgba(50,60,40,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore();
  }
  g.fillStyle = '#fff'; g.fillRect(0, 240, 16, 16);
}, false);
/** Which hotel rooms have their lights on: 16 x 16 windows, so the pattern does not obviously repeat. */
export const windowGlowTexture = () => { const t = make(512, 512, (g, r) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if (r() < 0.42) { const l = 45 + r() * 45; g.fillStyle = `hsl(${32 + r() * 22} ${45 + r() * 35}% ${l}%)`; g.fillRect(i * 32 + 6.5, j * 32 + 7.5, 19, 16.5); } }); t.repeat.set(0.25, 0.25); return t; };
