// The land itself: real elevation, land cover and water of Bohol. Metres, x east, z south.
import * as THREE from 'three';

export const W = { cell: 32, x0: 0, z0: 0, w: 0, h: 0, meta: null, H: null, WL: null, CV: null, TN: null, mods: new Map(), hillHash: new Map() };
const HC = 256;

const base = import.meta.env.BASE_URL;
export async function gz(name) {
  const r = await fetch(base + 'data/' + name);
  if (!r.ok) throw Error(name + ': ' + r.status);
  const b = await r.arrayBuffer(), u = new Uint8Array(b);
  if (u[0] !== 0x1f || u[1] !== 0x8b) return b; // some hosts unpack it for us
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
function undelta(buf, w, h) {
  const n = w * h, u = new Uint8Array(buf), a = new Uint16Array(n);
  for (let i = 0; i < n; i++) { const z = u[i] | (u[i + n] << 8); a[i] = (z >>> 1) ^ -(z & 1); }
  for (let j = 1; j < h; j++) for (let i = 0, p = j * w; i < w; i++, p++) a[p] += a[p - w];
  for (let j = 0; j < h; j++) for (let i = 1, p = j * w + 1; i < w; i++, p++) a[p] += a[p - 1];
  return a;
}
export async function loadWorld(step) {
  step(.05, 'Reading the map of Bohol');
  const meta = await (await fetch(base + 'data/meta.json')).json();
  Object.assign(W, { meta, x0: meta.x0, z0: meta.z0, w: meta.w, h: meta.h, cell: meta.cell });
  let k = 0; const names = ['height.bin', 'water.bin', 'cover.bin', 'towns.bin'];
  const [h, wl, cv, tn] = await Promise.all(names.map(async n => { const b = await gz(n); step(.05 + .12 * ++k, 'Raising the hills'); return b; }));
  W.H = undelta(h, W.w, W.h); W.WL = undelta(wl, W.w, W.h); W.CV = new Uint8Array(cv); W.TN = new Uint8Array(tn);
  const q = meta.hills;
  for (let i = 0; i < q.length; i += 4) {
    const d = { x: q[i], z: q[i + 1], r: q[i + 2] * .95, t: Math.min(78, q[i + 3] * 1.45) };
    for (let a = Math.floor((d.x - d.r) / HC); a <= Math.floor((d.x + d.r) / HC); a++) for (let b = Math.floor((d.z - d.r) / HC); b <= Math.floor((d.z + d.r) / HC); b++) {
      const key = a * 4096 + b; let l = W.hillHash.get(key); if (!l) W.hillHash.set(key, l = []); l.push(d);
    }
  }
}
export const hillsNear = (x, z) => W.hillHash.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC));
const raw = (i, j) => i < 0 || j < 0 || i >= W.w || j >= W.h ? -50 : W.H[j * W.w + i] / 4 - 60;
const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export { ss };

export function domeAt(x, z) {
  const l = hillsNear(x, z); let m = 0;
  if (l) for (const d of l) {
    const u = ((x - d.x) ** 2 + (z - d.z) ** 2) / (d.r * d.r);
    if (u < 1) { const v = 1 - u, y = d.t * v * (.45 + .55 * v); if (y > m) m = y; }
  }
  return m;
}
/** Smooth ground height at any point. */
export function height(x, z) {
  const u = (x - W.x0) / W.cell, v = (z - W.z0) / W.cell, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j;
  let y;
  if (i < 1 || j < 1 || i > W.w - 3 || j > W.h - 3) y = -50;
  else {
    const H = W.H, w = W.w, p = (j - 1) * w + i - 1, r = q => cr(H[q], H[q + 1], H[q + 2], H[q + 3], s);
    y = cr(r(p), r(p + w), r(p + 2 * w), r(p + 3 * w), t) / 4 - 60;
  }
  if (y > 60) y += domeAt(x, z);
  const l = W.mods.get(Math.floor(x / 512) * 4096 + Math.floor(z / 512));
  if (l) for (const q of l) {
    const d = Math.hypot(x - q.x, z - q.z); if (d > q.R) continue;
    if (q.kind === 'pad') y += (q.y - y) * ss(q.R, q.r, d);
    else if (q.kind === 'pit') y -= q.d * ss(q.r, q.r * .55, d);
    else { const f = y / q.h, n = Math.floor(f), g = (n + ss(.72, 1, f - n)) * q.h; y += (g - y) * ss(q.r, q.r * .8, d); }
  }
  return y;
}
/** Reshapes the ground for a landmark: pad (flat), pit (a pool with its own water), step (terraces). */
export function mod(q) {
  q.R = q.kind === 'pad' ? q.r * (q.soft || 1.6) : q.r;
  for (let i = Math.floor((q.x - q.R) / 512); i <= Math.floor((q.x + q.R) / 512); i++) for (let j = Math.floor((q.z - q.R) / 512); j <= Math.floor((q.z + q.R) / 512); j++) { const k = i * 4096 + j; let l = W.mods.get(k); if (!l) W.mods.set(k, l = []); l.push(q); }
  return q;
}
const G = 8;
/** Height of the ground exactly as it is drawn close up (8 m triangles). */
export function ground(x, z) {
  const u = x / G, v = z / G, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j;
  const b = height((i + 1) * G, j * G), c = height(i * G, (j + 1) * G);
  if (s + t <= 1) { const a = height(i * G, j * G); return a + (b - a) * s + (c - a) * t; }
  const d = height((i + 1) * G, (j + 1) * G); return d + (c - d) * (1 - s) + (b - d) * (1 - t);
}
export function waterLevel(x, z) { // sea is 0, rivers and lakes carry their own level, -99 on dry land
  const u = (x - W.x0) / W.cell, v = (z - W.z0) / W.cell, i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i > W.w - 2 || j > W.h - 2) return 0;
  const p = j * W.w + i, L = W.WL, a = L[p], b = L[p + 1], c = L[p + W.w], d = L[p + W.w + 1];
  const l = W.mods.get(Math.floor(x / 512) * 4096 + Math.floor(z / 512)); if (l) for (const q of l) if (q.kind === 'pit' && Math.hypot(x - q.x, z - q.z) < q.r) return q.wl;
  if (a && b && c && d) { const s = u - i, t = v - j; return ((a * (1 - s) + b * s) * (1 - t) + (c * (1 - s) + d * s) * t) / 4; }
  return raw(i, j) < 1 || raw(i + 1, j + 1) < 1 ? 0 : -99;
}
export const coverAt = (x, z) => { const i = Math.round((x - W.x0) / W.cell), j = Math.round((z - W.z0) / W.cell); return i < 0 || j < 0 || i >= W.w || j >= W.h ? 6 : W.CV[j * W.w + i]; };
export function townAt(x, z) {
  const i = Math.round((x - W.x0) / 128), j = Math.round((z - W.z0) / 128), w = (W.w - 1) / 4 + 1, h = (W.h - 1) / 4 + 1;
  if (i < 0 || j < 0 || i >= w || j >= h) return -1; return W.TN[j * w + i] - 1;
}

// ---------- shared look: haze, light and clouds' shadow come from one set of uniforms
/** Medium and High get the realistic look; Low keeps the light one. */
/** Phones get a level that fits their graphics chip; anyone can still pick another in Settings. */
export const QUALITY = (() => {
  const q = new URLSearchParams(location.search).get('q'); if (q) return q; let s = {}; try { s = JSON.parse(localStorage.getItem('lakad-bohol'))?.set || {}; } catch {} const phone = matchMedia('(pointer:coarse)').matches; if (s.q && (s.qa || !phone)) return s.q; if (!phone) return 'high';
  let n = ''; try { const g = document.createElement('canvas').getContext('webgl'), e = g.getExtension('WEBGL_debug_renderer_info'); n = g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''; g.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
  const strong = /Apple/.test(n) ? navigator.hardwareConcurrency >= 6 : /Adreno.*\b(6[4-9]\d|7[2-9]\d|8\d\d)\b|Immortalis|Mali-G(7[6-9]|[67]1\d|72\d)|Xclipse/i.test(n); return strong && (navigator.deviceMemory ?? 8) >= 6 ? 'medium' : 'low';
})();
export const RICH = QUALITY !== 'low';
export const U = {
  uWet: { value: 0 }, uWind: { value: 1 }, uFlash: { value: 0 }, uDet: { value: null }, uLeaf: { value: null },
  uTime: { value: 0 }, uHaze: { value: new THREE.Color('#bcd3e2') }, uSunHaze: { value: new THREE.Color('#ffe2b0') }, uSun: { value: new THREE.Vector3(.4, .7, .3) },
  uDens: { value: 1 / 26000 }, uCov: { value: null }, uNoise: { value: null }, uDep: { value: null }, uMapB: { value: new THREE.Vector4() }, uNight: { value: 0 }, uMe: { value: new THREE.Vector3() },
};
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
{ vec4 fw = vec4(transformed,1.);
#ifdef USE_INSTANCING
 fw = instanceMatrix*fw;
#endif
vFogW = (modelMatrix*fw).xyz; }
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
varying vec3 vFogW; uniform vec3 uHaze,uSunHaze,uSun; uniform float uDens; uniform vec3 fogColor;
vec3 haze(vec3 c, vec3 w){ vec3 d=w-cameraPosition; float l=length(d); vec3 r=d/l; float f=1.-exp(-l*uDens*exp(-max(0.,min(cameraPosition.y,w.y))/2600.));
 float s=pow(max(0.,dot(r,uSun)),6.); return mix(c,mix(uHaze,uSunHaze,s*.75),f); }
#endif`;
/** Bends the surface normal by a height h, in metres. */
export const BUMP = 'vec3 bump(vec3 n, float h){ vec3 p=-vViewPosition, a=dFdx(p), b=dFdy(p), r1=cross(b,n), r2=cross(n,a); float dt=dot(a,r1); return normalize(abs(dt)*n-sign(dt)*(dFdx(h)*r1+dFdy(h)*r2)); }\n';
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb = haze(gl_FragColor.rgb, vFogW);\n#endif';
/** Every material goes through here so the haze is the same everywhere. */
export function dress(mat, vert, frag, extra = {}) {
  mat.fog = true;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, extra);
    if (vert) s.vertexShader = vert(s.vertexShader);
    if (frag) s.fragmentShader = frag(s.fragmentShader);
  };
  mat.customProgramCacheKey = () => (vert || '') + '' + (frag || '');
  return mat;
}
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function makeTextures(aniso) {
  const n = W.w * W.h, c = new Uint8Array(n * 4), d = new Uint8Array(n), CV = W.CV, H = W.H;
  for (let i = 0, o = 0; i < n; i++, o += 4) {
    const v = CV[i]; c[o] = v === 1 ? 255 : 0; c[o + 1] = v === 2 ? 255 : 0; c[o + 2] = v === 3 || v === 5 ? 255 : 0; c[o + 3] = v === 4 ? 255 : 0;
    d[i] = Math.min(255, Math.max(0, 128 - (H[i] / 4 - 60) * 6)); // 128 = shore, 255 = 21 m deep
  }
  const cov = new THREE.DataTexture(c, W.w, W.h, THREE.RGBAFormat); cov.magFilter = THREE.LinearFilter; cov.minFilter = THREE.LinearMipmapLinearFilter; cov.generateMipmaps = true; cov.anisotropy = aniso; cov.needsUpdate = true;
  const dep = new THREE.DataTexture(d, W.w, W.h, THREE.RedFormat); dep.unpackAlignment = 1; dep.magFilter = dep.minFilter = THREE.LinearFilter; dep.needsUpdate = true;
  // tileable noise: r coarse, g fine, b cells, a grain
  const S = 256, t = new Uint8Array(S * S * 4), R = rng(7), lat = {};
  const vn = (x, y, p, k) => { const g = lat[k] ||= Float32Array.from({ length: p * p }, R), i = Math.floor(x), j = Math.floor(y), f = x - i, e = y - j, u = f * f * (3 - 2 * f), v = e * e * (3 - 2 * e), q = (a, b) => g[(b % p) * p + (a % p)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  const pts = Array.from({ length: 220 }, () => [R() * S, R() * S]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const fb = (p0, k) => { let s = 0, a = .5; for (let o = 0, p = p0; o < 4; o++, p *= 2, a /= 2) s += a * vn(x / S * p, y / S * p, p, k + p); return s / .9375; };
    let m = 1e9; for (const p of pts) { let a = Math.abs(p[0] - x), b = Math.abs(p[1] - y); a = Math.min(a, S - a); b = Math.min(b, S - b); const q = a * a + b * b; if (q < m) m = q; }
    const o = (y * S + x) * 4; t[o] = fb(4, 'a') * 255; t[o + 1] = fb(16, 'b') * 255; t[o + 2] = Math.min(255, Math.sqrt(m) * 17); t[o + 3] = R() * 255;
  }
  const no = new THREE.DataTexture(t, S, S, THREE.RGBAFormat); no.wrapS = no.wrapT = THREE.RepeatWrapping; no.magFilter = THREE.LinearFilter; no.minFilter = THREE.LinearMipmapLinearFilter; no.generateMipmaps = true; no.anisotropy = aniso; no.needsUpdate = true;
  if (RICH) details(aniso);
  U.uCov.value = cov; U.uDep.value = dep; U.uNoise.value = no;
  U.uMapB.value.set(W.x0 - W.cell / 2, W.z0 - W.cell / 2, 1 / (W.w * W.cell), 1 / (W.h * W.cell));
}

/** Drawn once at the start: grass blades (r), road stone (g), cracks and dirt (b), and a cluster of leaves. */
function details(aniso) {
  const S = 512, R = rng(21), cv = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true }); }, wrap = (g, x, y, r, f) => { for (const i of [-S, 0, S]) for (const j of [-S, 0, S]) if (x + i > -r && x + i < S + r && y + j > -r && y + j < S + r) { g.save(); g.translate(x + i, y + j); f(g); g.restore(); } };
  const a = cv(), b = cv(), c = cv(); a.fillStyle = '#3a3a3a'; a.fillRect(0, 0, S, S); for (let i = 0; i < 9000; i++) { const l = 14 + R() * 26, t = R() * 6.28, k = 40 + i / 9000 * 120 + R() * 70 | 0, bend = (R() - .5) * 14; wrap(a, R() * S, R() * S, 42, g => { g.rotate(t); g.strokeStyle = `rgb(${k},${k},${k})`; g.lineWidth = 1 + R() * 1.3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l / 2, bend, l, bend * .4); g.stroke(); }); }
  b.fillStyle = '#707070'; b.fillRect(0, 0, S, S); for (let i = 0; i < 15000; i++) { const k = 50 + R() * 165 | 0, r = .8 + R() * R() * 3.4; wrap(b, R() * S, R() * S, 5, g => { g.fillStyle = `rgba(${k},${k},${k},.75)`; g.beginPath(); g.ellipse(0, 0, r, r * (.6 + R() * .4), R() * 3, 0, 7); g.fill(); }); }
  c.fillStyle = '#000'; c.fillRect(0, 0, S, S); for (let i = 0; i < 16; i++) { let x = R() * S, y = R() * S, t = R() * 6.28; for (let k = 0; k < 60; k++) { const q = t + (R() - .5) * 1.5, l = 5 + R() * 6; wrap(c, x, y, 14, g => { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .7 + R() * 1.3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(q) * l, Math.sin(q) * l); g.stroke(); }); x = (x + Math.cos(q) * l + S) % S; y = (y + Math.sin(q) * l + S) % S; t += (R() - .5) * .35; } }
  const A = a.getImageData(0, 0, S, S).data, B = b.getImageData(0, 0, S, S).data, C = c.getImageData(0, 0, S, S).data, o = new Uint8Array(S * S * 4); for (let i = 0; i < o.length; i += 4) { o[i] = A[i]; o[i + 1] = B[i]; o[i + 2] = C[i]; o[i + 3] = 255; }
  const tx = (d, wr) => { const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = wr; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; }; U.uDet.value = tx(o, THREE.RepeatWrapping);
  const l = cv(); for (let i = 0; i < 230; i++) { const t = R() * 6.28, q = Math.sqrt(R()) * 205, k = .45 + .55 * i / 230, v = (.75 + R() * .5) * k * 190 | 0, s = 24 + R() * 20, w = s * (.3 + R() * .16); l.save(); l.translate(256 + Math.cos(t) * q, 256 + Math.sin(t) * q); l.rotate(t + (R() - .5) * 2.2); l.fillStyle = `rgb(${v},${v},${v})`; l.beginPath(); l.moveTo(-s / 2, 0); l.quadraticCurveTo(0, -w, s / 2, 0); l.quadraticCurveTo(0, w, -s / 2, 0); l.fill(); l.strokeStyle = `rgba(255,255,255,.22)`; l.lineWidth = 1.4; l.beginPath(); l.moveTo(-s / 2, 0); l.lineTo(s / 2, 0); l.stroke(); l.restore(); }
  const L = l.getImageData(0, 0, S, S).data; for (let i = 0; i < L.length; i += 4) if (!L[i + 3]) L[i] = L[i + 1] = L[i + 2] = 105; U.uLeaf.value = tx(new Uint8Array(L), THREE.ClampToEdgeWrapping);
}
const GROUND = `
 vec3 gw=vFogW; float dist=length(gw-cameraPosition); vec2 muv=(gw.xz-uMapB.xy)*uMapB.zw;
 vec4 n1=texture2D(uNoise,gw.xz/1900.), n2=texture2D(uNoise,gw.xz/210.), n3=texture2D(uNoise,gw.xz/23.), n4=texture2D(uNoise,gw.xz/3.1);
 float near1=1.-smoothstep(20.,160.,dist), near2=1.-smoothstep(200.,1500.,dist);
 vec4 cov=texture2D(uCov, muv+(vec2(n2.g,n2.r)-.5)*uMapB.zw*46.);
 vec3 N=normalize(vWN); float slope=1.-N.y;
 float fine=mix(.5,n3.g,near2), grain=mix(.5,n4.g*.7+n4.a*.3,near1);
 vec3 grass=mix(vec3(.205,.31,.075),vec3(.36,.40,.13),clamp(n2.r*1.25-.2+ (n1.r-.5)*.9,0.,1.)); 
 grass=mix(grass,vec3(.44,.40,.19),smoothstep(.6,.82,n2.g*.6+n1.g*.45)*.6);
 vec3 col=grass;
 // rice paddies: crooked parcels with dikes, each at its own point in the season
 { vec2 p=gw.xz+ (vec2(n1.r,n1.g)-.5)*160.; float a=floor(n1.b*0.)+.35; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; vec2 g=p/vec2(58.,34.); g.x+=.5*mod(floor(g.y),2.)+ (n2.r-.5)*.25; vec2 id=floor(g), f=fract(g);
   float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5453); vec2 e=min(f,1.-f)*vec2(58.,34.); float dk=1.-smoothstep(.5,1.5+dist*.004,min(e.x,e.y));
   vec3 c= h<.42? vec3(.20,.36,.07) : h<.68? vec3(.36,.44,.10) : h<.86? vec3(.52,.46,.18) : vec3(.27,.23,.15); c*=.9+.2*fract(h*17.);
   float rows=sin(p.x*4.5)*near1*.08; c*=1.+rows; c=mix(c,vec3(.21,.29,.09),dk*.85*(1.-smoothstep(1500.,5000.,dist))); col=mix(col,c,smoothstep(.25,.7,cov.g)); }
 vec3 forest=mix(vec3(.075,.145,.035),vec3(.14,.225,.055),n3.r*.5+n2.g*.5); forest*=mix(1.,.72+.75*smoothstep(.1,.9,1.-n2.b),smoothstep(500.,3500.,dist)*.8);
 vec3 litter=mix(vec3(.15,.18,.06),vec3(.22,.19,.10),n3.g); col=mix(col,mix(litter,forest,smoothstep(250.,1400.,dist)),smoothstep(.25,.75,cov.r));
 vec3 yard=mix(vec3(.38,.33,.24),vec3(.30,.34,.13),smoothstep(.42,.62,n2.g+n3.g*.3-.12)); col=mix(col,yard,smoothstep(.2,.8,cov.b)*.85);
 col=mix(col,mix(vec3(.10,.15,.05),vec3(.17,.17,.09),n3.g),smoothstep(.3,.8,cov.a));
 // Chocolate Hills: grass that has dried brown, greener in the folds
 { vec3 ch=mix(vec3(.33,.185,.075),vec3(.47,.31,.13),n2.r*.55+n3.g*.45); ch=mix(ch,vec3(.25,.29,.09),smoothstep(.5,.85,n1.g*.55+n2.g*.55)*.55); col=mix(col,ch,smoothstep(.06,.3,vHill)); }
 float rk=smoothstep(.30,.50,slope+ (n3.r-.5)*.16)*(1.-smoothstep(.06,.3,vHill)); col=mix(col,mix(vec3(.33,.30,.25),vec3(.20,.21,.13),n3.g),rk*.75);
 // white coral sand on the shore
 float sand=(1.-smoothstep(1.0,2.3,gw.y+(n3.g-.5)*.9))*(1.-smoothstep(.3,.7,cov.a))*step(-20.,gw.y); vec3 sc=mix(vec3(.80,.74,.60),vec3(.90,.86,.75),n3.g);
 sc*=mix(.72,1.,smoothstep(.1,.75,gw.y)); col=mix(col,sc,sand); if(gw.y<0.) col=mix(col,mix(vec3(.62,.62,.46),vec3(.20,.26,.17),smoothstep(.45,.7,n2.g+ (n3.g-.5)*.4)),smoothstep(-.3,-2.,gw.y));
 col*=.72+.36*fine+.2*grain;
 #ifdef RICH
 { float veg=(1.-sand)*(1.-rk*.75)*(1.-smoothstep(.2,.8,cov.b)*.45), d1=texture2D(uDet,gw.xz/1.7).r, d2=texture2D(uDet,gw.zx/7.3).r, d3=texture2D(uDet,gw.xz/31.).r, st=texture2D(uDet,gw.xz/2.3).g, m1=1.-smoothstep(12.,70.,dist), m2=1.-smoothstep(60.,420.,dist);
  float l=mix(.5,d1,m1)*.6+mix(.5,d2,m2)*.6+mix(.5,d3,near2)*.4; col*=mix(1.,.38+l*.86,veg); col*=mix(1.,.72+.56*mix(.5,st,m1),1.-veg);
  float bare=smoothstep(.56,.72,n2.b*.45+n3.g*.6)*veg*(1.-smoothstep(.06,.3,vHill)); col=mix(col,vec3(.27,.21,.13)*(.75+.5*mix(.5,st,m1)),bare*.5);
  float lum=dot(col,vec3(.3,.59,.11)); col=mix(vec3(lum),col,.8)*vec3(1.05,.97,.93); gH=(d1*.009*veg+st*.004*(1.-veg))*m1+n3.g*.3*near2; }
 #endif
 diffuseColor.rgb=col*(1.-.3*uWet);`;

const MIN = 512, ROOT = 32768, SEG = 64;
export class Terrain {
  constructor(scene, opt) {
    this.scene = scene; this.opt = opt; this.map = new Map(); this.queue = []; this.live = new Set();
    makeTextures(opt.aniso);
    const V = s => s.replace('#include <common>', '#include <common>\nattribute float hill; varying float vHill; varying vec3 vWN;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvHill=hill; vWN=normal;');
    const F = s => s.replace('#include <common>', '#include <common>\nvarying float vHill; varying vec3 vWN; uniform sampler2D uCov,uNoise,uDet; uniform vec4 uMapB; uniform float uWet; float gH=0.;\n' + (RICH ? '#define RICH\n' : '')).replace('#include <color_fragment>', GROUND).replace('#include <normal_fragment_maps>', RICH ? 'normal=bump(normal,gH);' : '').replace('void main() {', (RICH ? BUMP : '') + 'void main() {');
    this.mat = dress(new THREE.MeshLambertMaterial(), V, F);
    this.wmat = waterMaterial();
    // index shared by every chunk; the skirt hides cracks between detail levels
    const S = SEG + 1, ix = [], e = [];
    for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const a = j * S + i; ix.push(a, a + S, a + 1, a + 1, a + S, a + S + 1); }
    for (let i = 0; i < S; i++) e.push(i); for (let j = 1; j < S; j++) e.push(j * S + SEG); for (let i = SEG - 1; i >= 0; i--) e.push(SEG * S + i); for (let j = SEG - 1; j > 0; j--) e.push(j * S);
    this.edge = e; const n = e.length; for (let k = 0; k < n; k++) { const a = e[k], b = e[(k + 1) % n], c = S * S + k, d = S * S + (k + 1) % n; ix.push(a, b, c, b, d, c); }
    this.index = new THREE.BufferAttribute(new Uint16Array(ix), 1);
    this.sea = this.makeSea(); scene.add(this.sea);
  }
  makeSea() {
    const g = new THREE.CircleGeometry(1, 96, 0, Math.PI * 2).rotateX(-Math.PI / 2); // rings, dense near the viewer
    const pos = [0, 0, 0], ix = [], R = [40, 120, 400, 1200, 4000, 12000, 40000, 160000], K = 64;
    for (const r of R) for (let i = 0; i < K; i++) pos.push(Math.cos(i / K * 6.28318) * r, 0, Math.sin(i / K * 6.28318) * r);
    for (let i = 0; i < K; i++) ix.push(0, 1 + (i + 1) % K, 1 + i);
    for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < K; i++) { const a = 1 + k * K + i, b = 1 + k * K + (i + 1) % K; ix.push(a, b, a + K, b, b + K, a + K); }
    g.dispose(); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); q.setIndex(ix);
    const m = new THREE.Mesh(q, this.wmat); m.frustumCulled = false; m.renderOrder = 1; return m;
  }
  build(c) {
    const S = SEG + 1, st = c.s / SEG, B = S + 2, hs = Terrain.buf ||= new Float32Array(B * B), P = new Float32Array((S * S + this.edge.length) * 3), Nn = new Int8Array((S * S + this.edge.length) * 4), hl = new Uint8Array(S * S + this.edge.length);
    let lo = 1e9, hi = -1e9;
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) hs[j * B + i] = height(c.x + (i - 1) * st, c.z + (j - 1) * st);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const p = j * S + i, b = (j + 1) * B + i + 1, y = hs[b]; P[p * 3] = i * st; P[p * 3 + 1] = y; P[p * 3 + 2] = j * st; if (y < lo) lo = y; if (y > hi) hi = y;
      const nx = hs[b - 1] - hs[b + 1], nz = hs[b - B] - hs[b + B], ny = 2 * st, l = 127 / Math.hypot(nx, ny, nz); Nn[p * 4] = nx * l; Nn[p * 4 + 1] = ny * l; Nn[p * 4 + 2] = nz * l;
      if (y > 60) hl[p] = Math.min(255, domeAt(c.x + i * st, c.z + j * st) * 12);
    }
    const dr = st * 1.5 + 2; this.edge.forEach((a, k) => { const q = S * S + k; P[q * 3] = P[a * 3]; P[q * 3 + 1] = P[a * 3 + 1] - dr; P[q * 3 + 2] = P[a * 3 + 2]; Nn.copyWithin(q * 4, a * 4, a * 4 + 3); hl[q] = hl[a]; });
    c.done = true; if (hi < -14) return; // open sea: the water hides it
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 4, true)); g.setAttribute('hill', new THREE.BufferAttribute(hl, 1, true)); g.setIndex(this.index);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(0, lo - dr, 0), new THREE.Vector3(c.s, hi, c.s)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = c.mesh = new THREE.Mesh(g, this.mat); m.position.set(c.x, 0, c.z); m.matrixAutoUpdate = false; m.updateMatrix(); m.receiveShadow = c.s <= 1024; m.castShadow = c.s <= 512; m.visible = false; this.scene.add(m);
    if (c.s <= 4096) this.river(c);
  }
  river(c) {
    const C = W.cell, i0 = Math.floor((c.x - W.x0) / C), j0 = Math.floor((c.z - W.z0) / C), n = c.s / C, pos = [], ix = [], id = new Map(), L = W.WL;
    const v = (i, j) => { const k = j * 4096 + i; let q = id.get(k); if (q === undefined) { q = pos.length / 3; id.set(k, q); pos.push((i - i0) * C, L[j * W.w + i] / 4, (j - j0) * C); } return q; };
    for (let j = j0; j < j0 + n; j++) for (let i = i0; i < i0 + n; i++) { if (i < 0 || j < 0 || i >= W.w - 1 || j >= W.h - 1) continue; const p = j * W.w + i; if (L[p] && L[p + 1] && L[p + W.w] && L[p + W.w + 1]) { const a = v(i, j), b = v(i + 1, j), d = v(i, j + 1), e = v(i + 1, j + 1); ix.push(a, d, b, b, d, e); } }
    if (!ix.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, this.rmat ||= waterMaterial(true)); m.renderOrder = 2; c.mesh.add(m); m.updateMatrix();
  }
  /** Picks detail by distance, builds a few chunks per frame, never leaves a hole. */
  update(cam, budget) {
    this.sea.position.set(Math.round(cam.x / 40) * 40, 0, Math.round(cam.z / 40) * 40);
    const want = [], k = this.opt.lod; this.queue.length = 0; const t0 = performance.now();
    const get = (x, z, s) => { const id = s + '_' + x + '_' + z; let c = this.map.get(id); if (!c) this.map.set(id, c = { x, z, s, done: false, mesh: null }); c.used = this.tick; return c; };
    this.tick = (this.tick || 0) + 1;
    const dist = (x, z, s) => { const dx = Math.max(x - cam.x, 0, cam.x - x - s), dz = Math.max(z - cam.z, 0, cam.z - z - s); return Math.hypot(dx, dz, Math.max(0, cam.y - 400) * .8); };
    const go = (x, z, s) => { // returns true when this square is fully covered by built chunks
      const c = get(x, z, s), d = dist(x, z, s);
      if (s > MIN && d < s * k) {
        const h = s / 2, kids = [[x, z], [x + h, z], [x, z + h], [x + h, z + h]], ok = kids.every(([a, b]) => { const q = get(a, b, h); if (!q.done) { q.d = d; this.queue.push(q); } return q.done; });
        if (ok || !c.done) { if (!c.done && !ok) { c.d = -s; this.queue.push(c); return; } for (const [a, b] of kids) go(a, b, h); return; }
      }
      if (!c.done) { c.d = -s; this.queue.push(c); } else want.push(c);
    };
    for (let x = -65536; x < 65536; x += ROOT) for (let z = -65536; z < 65536; z += ROOT) go(x, z, ROOT);
    this.queue.sort((a, b) => a.d - b.d); let n = 0; for (const c of this.queue) { if (c.done) continue; if (n && performance.now() - t0 > budget) break; this.build(c); n++; }
    for (const c of this.live) if (c.mesh) c.mesh.visible = false; this.live.clear(); for (const c of want) { if (c.mesh) c.mesh.visible = true; this.live.add(c); }
    if (this.map.size > 900) for (const [id, c] of this.map) if (this.tick - c.used > 240 && c.s < 8192) { if (c.mesh) { this.scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.children[0]?.geometry.dispose(); } this.map.delete(id); this.live.delete(c); }
    this.pending = this.queue.length - n; return this.pending;
  }
}
export function waterMaterial(river) {
  const F = s => s.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise,uDep; uniform vec4 uMapB; uniform float uTime,uNight,uWind,uWet;')
    .replace('#include <color_fragment>', `
 vec2 w=vFogW.xz; float dist=length(vFogW-cameraPosition);
 vec2 a=texture2D(uNoise,w/37.+uTime*vec2(.011,.007)).rg-.5, b=texture2D(uNoise,w/13.-uTime*vec2(.014,-.019)).gr-.5, c=texture2D(uNoise,w/190.+uTime*.0021).rg-.5;
 float k=1./(1.+dist/900.); vec2 nn=(a*.55*k+b*.38*k*k+c*.35); nn*=.6+.4*uWind; vec3 N=normalize(vec3(nn.x,2.6,nn.y)); vec3 V=normalize(cameraPosition-vFogW);
 float fr=.02+.98*pow(1.-max(0.,dot(N,V)),5.); fr*=.62; vec3 R=reflect(-V,N); vec3 sky=mix(uHaze,mix(uHaze*vec3(.42,.62,.92),vec3(.02,.03,.07),uNight),smoothstep(0.,.55,R.y));
 ${river ? `vec3 deep=vec3(.045,.16,.105); float al=.9; float foam=0.; sky*=vec3(.42,.52,.40); fr*=.8;` : `
 float dp=(texture2D(uDep,(w-uMapB.xy)*uMapB.zw).r*255.-128.)/6.; if(w.x<uMapB.x||w.y<uMapB.y||w.x>uMapB.x+1./uMapB.z||w.y>uMapB.y+1./uMapB.w) dp=21.;
 vec3 deep=mix(vec3(.10,.56,.52),vec3(.015,.30,.36),smoothstep(.6,4.,dp)); deep=mix(deep,vec3(.008,.085,.16),smoothstep(4.,18.,dp)); float al=mix(.34,.97,smoothstep(0.,5.,dp));
 float wv=sin(dp*9.-uTime*1.1+c.x*22.)*.5+.5; float foam=smoothstep(.62,.95,wv*(1.-smoothstep(.05,.75,dp))+(b.x+a.y)*.45)*step(-.6,dp)*.8*smoothstep(3500.,300.,dist);`}
 deep=mix(deep,vec3(dot(deep,vec3(.3,.59,.11)))*vec3(.62,.78,.82),uWet*.72); deep*=mix(1.,.08,uNight); float sp=pow(max(0.,dot(R,uSun)),mix(420.,90.,smoothstep(50.,6000.,dist)))*2.2; 
 sp*=${river ? '.3' : '1.'}; vec3 col=mix(deep,sky,fr)+uSunHaze*sp*(1.-uNight*.7)+foam*mix(1.,.1,uNight); diffuseColor=vec4(col,clamp(al+fr+foam+sp,0.,1.));`)
    .replace('#include <opaque_fragment>', 'gl_FragColor=diffuseColor;');
  const m = dress(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: true }), null, F); m.customProgramCacheKey = () => 'water' + !!river; return m;
}
