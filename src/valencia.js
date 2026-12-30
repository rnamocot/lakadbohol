// Valencia's public market and MYL Store. Positions come from OpenStreetMap; the looks are simplified.
import * as THREE from 'three';
const FR = ['#d8322a', '#f0b429', '#5f9e3a', '#e86f2a', '#8a4fb0', '#e9e2c8', '#b9d36a', '#c65a3a'];
function letters(add, text, x, y, z, w, h, fg, bg) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 1024, c.height); let s = c.height * .72; do g.font = `800 ${s}px "Bricolage Grotesque Variable",sans-serif`; while (g.measureText(text).width > 960 && (s -= 3));
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, c.height * .54); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t }))); m.position.set(x, y, z);
}
/** A long counter with heaps of goods on both sides. */
function counter(g, B, x, z, l, seed, kind) {
  g.box(x, .1, z, 1.7, .85, l, '#e4e0d4', { top: kind === 'fish' ? '#cfd8da' : '#b98d55' }); B(x, z, .85, l / 2, 1);
  for (let i = 0; i < l / .62 - 1; i++) for (const s of [-.42, .42]) { const Z = z - l / 2 + .5 + i * .62, c = FR[(i * 3 + seed + (s > 0 ? 2 : 0)) % FR.length]; if (kind === 'fish') { g.box(x + s, .95, Z, .62, .06, .5, '#eef4f6'); for (let k = 0; k < 3; k++) g.ball(x + s - .02, 1.05, Z - .15 + k * .15, .23, .055, .06, ['#8fa6b2', '#b8c4c9', '#d98a7a'][(i + k + seed) % 3], 7); } else { g.box(x + s, .95, Z, .6, .12, .5, '#9a7443'); g.ball(x + s, 1.07, Z, .25, .17, .2, c, 8); g.ball(x + s + .12, 1.13, Z + .06, .1, .09, .1, c, 6); } }
}
/** Wide open hall on posts, with a covered entrance facing the highway. */
export function market(g, B, add) {
  const W = 38, L = 40, H = 5.2, wall = '#efe9da', red = '#a8322a', P = [-18.4, -9.2, 0, 9.2, 18.4];
  g.box(0, -3, 0, W + 2, 3.1, L + 2, '#c3beb2', { top: '#cfcabd' }); g.box(0, -.4, L / 2 + 3.5, 18, .46, 5, '#b5afa2');
  for (const x of P) for (let z = -19; z <= 19; z += 7.6) { if (Math.abs(x) < 1 && z > 15) continue; g.box(x, .1, z, .5, H, .5, wall); g.box(x, .1, z, .56, 1.1, .56, red); B(x, z, .27, .27, H); }
  g.box(0, .1, -L / 2, W, 3.6, .25, wall); B(0, -L / 2, W / 2, .2, 4); for (const s of [-1, 1]) { g.box(s * W / 2, .1, -6, .25, 1.15, 26, wall); g.box(s * W / 2, 1.25, -6, .32, .1, 26, red); B(s * W / 2, -6, .2, 13, 1.35); }
  for (const s of [-1, 1]) { g.roofZ(s * 12.5, H, 0, 15.5, 2.1, L + 3, '#2f6f8f', wall); g.quad([s * 12.5 - 7.7, H - .02, -L / 2 - 1.4], [s * 12.5 + 7.7, H - .02, -L / 2 - 1.4], [s * 12.5 + 7.7, H - .02, L / 2 + 1.4], [s * 12.5 - 7.7, H - .02, L / 2 + 1.4], '#d9d6cc'); }
  for (const s of [-1, 1]) g.box(s * 5, H, 0, .2, 2.2, L, '#dfe6e8'); g.roofZ(0, H + 2.2, 0, 13, 2.4, L + 4, '#a8322a', wall); g.quad([-6.4, H + 2.18, -L / 2 - 1.9], [6.4, H + 2.18, -L / 2 - 1.9], [6.4, H + 2.18, L / 2 + 1.9], [-6.4, H + 2.18, L / 2 + 1.9], '#e6e2d6');
  g.box(0, H - .3, L / 2 + 2.1, 20, 2.6, .5, wall); g.box(0, H - .5, L / 2 + 2.1, 20.4, .25, .7, red); g.box(0, H + 2.3, L / 2 + 2.1, 20.4, .22, .7, red); letters(add, 'Valencia Public Market', 0, H + 1.05, L / 2 + 2.42, 18.6, 2, '#7a1f18', '#f6f0df');
  for (const s of [-1, 1]) { g.box(s * 8.6, .1, L / 2 + 3.6, .5, 4.3, .5, wall); B(s * 8.6, L / 2 + 3.6, .27, .27, 4.4); } g.box(0, 4.3, L / 2 + 2.4, 18.4, .22, 4.2, '#d9d4c6', { top: '#c9c4b6' });
  const K = [[-13.8, 'fish', 'Isda'], [-6.6, 'veg', 'Gulay'], [6.6, 'veg', 'Prutas'], [13.8, 'veg', 'Bugas']]; K.forEach(([x, k, n], i) => { for (const z of [-11, 1.5]) counter(g, B, x, z, 10, i * 3 + (z > 0 ? 1 : 0), k); letters(add, n, x, 3.7, 9.6, 3, .75, '#fff6df', ['#1f5f7a', '#2f7a3a', '#b3571b', '#7a4a12'][i]); for (const s of [-1.2, 1.2]) g.bar([x + s, 4.05, 9.55], [x + s, H, 9.55], .02, '#555', 4); });
  for (let i = 0; i < 9; i++) { const x = 10.6 + (i % 3) * .75, z = 13 + (i / 3 | 0) * .7; g.box(x, .1, z, .62, .8, .5, i % 2 ? '#efe7d3' : '#d9c69a'); } B(11.35, 13.7, 1.2, 1.1, 1);
  return 27;
}
/** Two-storey grocery with an open front and shelves inside. */
export function mylStore(g, B, add) {
  const W = 30, L = 22, w = '#f1efe6', b = '#1f5fa8';
  g.box(0, -3, 0, W + .6, 3.12, L + .6, '#b9b4a8', { top: '#e6e3da' }); g.box(0, .12, -L / 2, W, 7.4, .3, w); B(0, -L / 2, W / 2, .2, 7.5);
  for (const s of [-1, 1]) { g.box(s * W / 2, .12, 0, .3, 7.4, L, w); B(s * W / 2, 0, .2, L / 2, 7.5); g.box(s * (W / 2 - .3), .12, L / 2, .7, 3.6, .5, b); B(s * (W / 2 - .3), L / 2, .35, .25, 3.7); }
  g.box(0, 3.7, 0, W, .3, L, '#dcd8cd', { bottom: '#f4f2ea' }); g.box(0, 7.4, 0, W + .5, .35, L + .5, '#cfcabe', { top: '#a9a498' }); g.box(0, 4, L / 2, W, 3.5, .3, w); B(0, 0, W / 2, L / 2, 7.8, 0, 0, 3.7);
  for (let i = -5; i < 6; i++) { g.box(i * 2.6, 5.75, L / 2 + .06, 1.7, 1.25, .2, '#2b3c48', { k: 23 }); g.box(i * 2.6, 5.62, L / 2 + .1, 1.9, .12, .35, '#cfcabe'); }
  g.box(0, 3.75, L / 2 + .3, W + .2, 1.6, .35, b); letters(add, 'MYL STORE', 0, 4.72, L / 2 + .5, 9.5, .95, '#ffffff', b); letters(add, 'Grocery and General Merchandise', 0, 4.03, L / 2 + .5, 9.5, .42, '#ffe9a8', b); g.quad([-W / 2, 3.35, L / 2 + 2.1], [W / 2, 3.35, L / 2 + 2.1], [W / 2, 3.8, L / 2 + .2], [-W / 2, 3.8, L / 2 + .2], '#d9dfe2', 12, 16, 1); g.quad([W / 2, 3.32, L / 2 + 2.1], [-W / 2, 3.32, L / 2 + 2.1], [-W / 2, 3.77, L / 2 + .2], [W / 2, 3.77, L / 2 + .2], '#a9b0b3'); for (const s of [-5, 5]) { g.box(s, .12, L / 2 - .1, .45, 3.6, .45, b); B(s, L / 2 - .1, .23, .23, 3.7); }
  const shelf = (x, z, sx, sz) => { for (let k = 0; k < 4; k++) { g.box(x, .15 + k * .55, z, sx, .05, sz, '#d8d4c8'); const n = Math.floor(Math.max(sx, sz) / .3); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5, h = .22 + (i * 7 + k * 5) % 4 * .06, c = FR[(i * 5 + k * 3) % FR.length]; g.box(x + (sx > sz ? t * sx : 0), .2 + k * .55, z + (sz > sx ? t * sz : 0), sx > sz ? .24 : sx * .8, h, sz > sx ? .24 : sz * .8, c); } } B(x, z, sx / 2, sz / 2, 2.2); };
  shelf(0, -10.4, 27, .6); for (const s of [-1, 1]) { shelf(s * 14.4, -2, .6, 14); for (const x of [2.4, 6.2, 10]) shelf(s * x, -2.4, .8, 10); } for (const x of [6.5, 10.5]) { g.box(x, .12, 6.6, 2.6, 1, .8, '#efece2', { top: b }); g.box(x + .3, 1.12, 6.6, .5, .35, .4, '#2b2f33'); B(x, 6.6, 1.3, .4, 1.2); } for (let i = -3; i < 4; i++) for (const z of [-5, 3]) g.box(i * 4, 3.62, z, .18, .06, 5, '#fff6d8', { k: 9 });
  return 14.5;
}
