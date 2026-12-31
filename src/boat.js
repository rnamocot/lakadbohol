// The bangka you can sail: its model, where it waits, and how it moves on the water.
import * as THREE from 'three';
import { ground, waterLevel, dress } from './world.js';
import { Geo, pushOut } from './geo.js';
import { bangka, MOORED } from './places.js';

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Metres of water here; negative on land. */
const depth = (x, z) => waterLevel(x, z) - ground(x, z);
// points that must float, [sideways, forward, water needed]: bow, stern, middle and the four float tips
const HULL = [[0, 5.2, .24], [0, -5, .34], [0, 2.5, .3], [0, 0, .3], [0, -2.5, .32], [2.7, 3.8, .1], [-2.7, 3.8, .1], [2.7, -3.8, .1], [-2.7, -3.8, .1]];
/** How badly the hull touches the bottom at this spot; 0 means it floats freely. */
export function aground(x, z, yaw) { const S = Math.sin(yaw), C = Math.cos(yaw), w0 = waterLevel(x, z); let n = 0; for (const [u, w, need] of HULL) { const X = x + C * u + S * w, Z = z - S * u + C * w, wl = waterLevel(X, Z); n += wl < -50 ? 1 + need : Math.max(0, need - wl + ground(X, Z)) + (Math.abs(wl - w0) > .7 ? 1 : 0); } return n; }

export function boatModel(R = '#fbf6ea', g = new Geo()) {
  bangka(g, 0, 0, 0, Math.PI / 2, R); const W = '#8a6236', D = '#26282b';
  for (const z of [-3.1, -1.1, .7]) g.box(0, .34, z, z < -2 ? .86 : 1.06, .06, .34, W, { top: '#b98a52' });
  g.box(0, .3, -4.15, .4, .3, .46, '#b8402f', { top: '#8f2f22' }); g.cyl(0, .6, -4.15, .11, .11, .12, D, 10); g.bar([.12, .5, -4.1], [.3, .86, -4.2], .035, '#777', 6); g.bar([0, .5, -4.35], [0, -.32, -6], .035, '#9aa0a4', 6); g.bar([-.13, -.32, -6], [.13, -.32, -6], .045, '#c9a24a', 5);
  g.bar([-.16, .62, -4.15], [-.3, .82, -3.25], .022, D, 6); g.bar([0, .95, 5.35], [0, 1.75, 5.35], .018, '#ddd', 5); g.quad([0, 1.74, 5.33], [0, 1.44, 5.33], [0, 1.5, 4.8], [0, 1.68, 4.8], '#f2b233'); g.quad([0, 1.68, 4.8], [0, 1.5, 4.8], [0, 1.44, 5.33], [0, 1.74, 5.33], '#f2b233');
  return g;
}
/** Pushes q off another bangka, along its whole length; true if it was too close. */
function fend(q, b, r) { const dx = q.x - b.x, dz = q.z - b.z; if (Math.abs(dx) > 9 + r || Math.abs(dz) > 9 + r) return false; const c = Math.cos(b.a || 0), s = Math.sin(b.a || 0), u = clamp(dx * c + dz * s, -4.6, 4.6), x = b.x + c * u, z = b.z + s * u, e = Math.hypot(q.x - x, q.z - z) || .01; if (e >= r) return false; q.x = x + (q.x - x) / e * r; q.z = z + (q.z - z) / e * r; return true; }
/** Shallow water near p with open water ahead, close enough to shore to wade out to. */
export function mooring(p, boats = []) {
  const near = [...MOORED, ...boats].filter(b => Math.abs(b.x - p.x) < 420 && Math.abs(b.z - p.z) < 420);
  for (let r = 7; r < 330; r += r < 60 ? 5 : 11) { const n = Math.min(30, 10 + (r / 8 | 0)); for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + r, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, d = depth(x, z); if (d < .42 || d > 2.4) continue;
    let best = -1, yaw = 0, land = false; for (let k = 0; k < 16; k++) { const t = k * .3927, S = Math.sin(t), C = Math.cos(t); let m = 0; const N = near.filter(b => Math.abs(b.x - x) < 70 && Math.abs(b.z - z) < 70); while (m < 60 && !N.some(b => fend({ x: x + S * (m + 3.6), z: z + C * (m + 3.6) }, b, 5)) && depth(x + S * (m + 6), z + C * (m + 6)) > .4) m += 6; if (m > best) { best = m; yaw = t; } for (const q of [6, 12, 20, 30, 42]) if (depth(x + S * q, z + C * q) < .15) land = true; }
    if (!land || best < 24 || aground(x, z, yaw) > 0) continue; const y = waterLevel(x, z); if (near.some(b => [-4, 0, 4].some(w => fend({ x: x + Math.sin(yaw) * w, z: z + Math.cos(yaw) * w }, b, 5)))) continue; let ok = true; for (const w of [-4, 0, 4, 9]) if (pushOut({ x: x + Math.sin(yaw) * w, y, z: z + Math.cos(yaw) * w }, 2.9, 3)) ok = false; if (ok) return { x, y, z, yaw };
  } } return null;
}
/** Rocks the boat on the waves. */
export function bob(c, dt) { c.bt = (c.bt || 0) + dt; const t = c.bt, wl = waterLevel(c.pos.x, c.pos.z), sea = wl === 0 ? 1 : .3, f = clamp(Math.abs(c.v) / 26, 0, 1), y = (wl > -50 ? wl : c.pos.y) + (Math.sin(t * 1.25) * .05 + Math.sin(t * (3 + f * 4)) * .07 * f) * sea; c.pos.y = damp(c.pos.y, y, 7, dt); c.whl = 0; c.pt = Math.sin(t * 1.05) * .016 * sea - f * .055 + Math.sin(t * (3 + f * 4) + 1) * .028 * f * sea; c.rl = damp(c.rl, Math.sin(t * 1.5) * .022 * sea + (c.st || 0) * f * .16, 5, dt); }
/** Nudges a hull that touches the bottom to the nearest spot where it floats, so it slides along the shore instead of sticking. */
function refloat(p, yaw) { if (!aground(p.x, p.z, yaw)) return true; for (const r of [.08, .2, .45, .8]) for (let i = 0; i < 12; i++) { const x = p.x + Math.sin(i * .5236) * r, z = p.z + Math.cos(i * .5236) * r; if (!aground(x, z, yaw)) { p.x = x; p.z = z; return true; } } return false; }
/** One step at sea. It keeps sliding when it turns, and slows down by itself. */
export function sail(D, dt, i) {
  const c = D.cur, s = c.s, p = c.pos, h = D.h, V = c.vel ||= new THREE.Vector3(); let hit = 0; D.gas = Math.abs(i.y); D.skid = 0; D.thud = 0; D.road = false;
  let S = Math.sin(c.yaw), C = Math.cos(c.yaw), f = V.x * S + V.z * C, l = V.x * C - V.z * S; const top = i.fast ? s.max : s.cruise;
  if (i.up) f -= Math.sign(f) * Math.min(Math.abs(f), s.brake * dt); else if (i.y > .05) f += f < top ? s.acc * i.y * (1 - .8 * Math.max(0, f / top) ** 2) * dt : -Math.min(f - top, 5 * dt); else if (i.y < -.05) f += f > .3 ? -s.brake * .8 * dt : f > -3.5 ? -2 * dt : 0; f *= Math.exp(-(Math.abs(i.y) > .05 ? .02 : .3) * dt); l *= Math.exp(-1.7 * dt);
  c.st = damp(c.st, -i.x, 3.2, dt); const av = Math.abs(f), dir = f < -.3 ? -1 : 1, yr = c.st * dir * (.22 * Math.min(1, D.gas + av) + .62 * (s.grip || 1) * clamp(av / 7, 0, 1)) * (1 - clamp(av / 60, 0, .45)), ny = wrap(c.yaw + yr * dt), a0 = aground(p.x, p.z, c.yaw); if (refloat(p, ny) || aground(p.x, p.z, ny) <= a0) c.yaw = ny;
  V.set(S * f + C * l, 0, C * f - S * l); S = Math.sin(c.yaw); C = Math.cos(c.yaw); const sp = V.length(), n = Math.max(1, Math.ceil(sp * dt / .4)), q = {};
  for (let k = 0; k < n; k++) {
    const ox = p.x, oz = p.z; p.x += V.x * dt / n; p.z += V.z * dt / n;
    for (const m of [3.6, 0, -3.6]) { const X = q.x = p.x + S * m, Z = q.z = p.z + C * m; q.y = p.y; let t = pushOut(q, m ? 1 : 2.4, 2); for (const b of [...MOORED, ...(D.boats || [])]) { if (b.on !== false && fend(q, b, 3.1)) t = true; } if (!t) continue; const dx = q.x - X, dz = q.z - Z, e = Math.hypot(dx, dz); if (e < 1e-4) continue; p.x += dx; p.z += dz; const into = -(dx * V.x + dz * V.z) / e; if (into > 0) { hit = Math.max(hit, into); V.x += dx / e * into; V.z += dz / e * into; } }
    if (aground(p.x, p.z, c.yaw) && aground(p.x, p.z, c.yaw) > aground(ox, oz, c.yaw) - 1e-9) { const bx = p.x, bz = p.z, ok = refloat(p, c.yaw), dx = p.x - bx, dz = p.z - bz, e = Math.hypot(dx, dz), into = ok && e ? -(dx * V.x + dz * V.z) / e : 0; if (into > 0) { V.x += dx / e * into; V.z += dz / e * into; hit = Math.max(hit, into * .5); } if (!ok || (p.x - ox) * V.x + (p.z - oz) * V.z < 0) { p.x = ox; p.z = oz; hit = Math.max(hit, sp * .5); V.multiplyScalar(.2); break; } }
  }
  c.v = V.x * S + V.z * C; bob(c, dt); c.show(); h.pos.copy(p); h.yaw = c.yaw; h.vel.copy(V); h.agl = 0; h.stat.driven = (h.stat.driven || 0) + sp * dt; h.animate(dt, 0, 0); D.slam = hit; return hit > 4 ? 'hit' : null;
}
/** Where to step out: onto the nearest shore, or into the water beside the boat. */
export function ashore(h, c) { const p = c.pos, S = Math.sin(c.yaw), C = Math.cos(c.yaw); let best = null, bd = 1e9; for (let i = 0; i < 24; i++) for (const r of [2, 3.5, 5, 6.5, 8]) { const a = i * .2618, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (Math.abs((x - p.x) * C - (z - p.z) * S) < 1.1 && Math.abs((x - p.x) * S + (z - p.z) * C) < 5.8) continue; const y = h.floor(x, z, p.y + .4), d = depth(x, z); if (y > p.y + 1.4 || pushOut({ x, y: Math.max(y, p.y - .8), z }, .34)) continue; const w = r + Math.max(0, Math.min(d, 1.4)) * 6; if (w < bd) { bd = w; best = { x, y: d > 1.15 ? p.y - 1.28 : y, z, swim: d > 1.15 }; } } return best; }
/** White water left on the surface: one broad trail behind the hull and a thin one behind each float. */
export class Trail {
  constructor(scene, n = 64) {
    this.n = n; this.L = []; this.t = 0; const N = n * 6, g = this.g = new THREE.BufferGeometry(), I = []; this.P = new Float32Array(N * 3); this.C = new Float32Array(N * 4).fill(1); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.C, 4)); const uv = new Float32Array(N * 2); for (let i = 0; i < N; i++) uv[i * 2] = i & 1; g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); for (let k = 0; k < n - 1; k++) for (let s = 0; s < 3; s++) { const a = k * 6 + s * 2, b = a + 6; I.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(I);
    this.m = new THREE.Mesh(g, dress(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), s => s.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=vec3(position.xz,uv.x);'), s => s.replace('#include <common>', '#include <common>\nvarying vec3 vQ; uniform sampler2D uNoise; uniform float uNight;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat e=1.-abs(vQ.z*2.-1.), q=texture2D(uNoise,vQ.xy*.21).r*.55+texture2D(uNoise,vQ.xy*.67).g*.45; diffuseColor.rgb*=mix(1.,.16,uNight); diffuseColor.a*=smoothstep(0.,.55,e)*smoothstep(.3,.68,q+e*.12)*1.25;'))); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 3; scene.add(this.m);
  }
  update(dt, c) {
    const L = this.L; for (const q of L) q.t += dt; while (L.length && L[L.length - 1].t > 5) L.pop(); if (c) { const S = Math.sin(c.yaw), C = Math.cos(c.yaw), v = Math.abs(c.v), x = c.pos.x - S * 4.9, z = c.pos.z - C * 4.9, y = waterLevel(c.pos.x, c.pos.z), h = L[0]; if (h && Math.hypot(h.x - x, h.z - z) > 40) L.length = 0; this.t -= dt; const q = this.t < 0 || !L.length ? {} : L.shift(); if (this.t < 0) { this.t = .08; q.r = .6 + Math.random() * .4; if (L.length > this.n - 2) L.pop(); } Object.assign(q, { x, y, z, S, C, t: 0, k: Math.min(1, Math.max(0, v - 1) / 14) }); q.r ??= .8; L.unshift(q); }
    this.m.visible = L.length > 1; if (!this.m.visible) return; const P = this.P, A = this.C; for (let k = 0; k < this.n; k++) { const q = L[Math.min(k, L.length - 1)], u = 1 - q.t / 5; for (let s = 0; s < 3; s++) { const o = s ? (s === 1 ? 2.7 : -2.7) * (1 + q.t * .05) : 0, w = s ? .22 + q.t * .2 : .5 + q.t * .55, f = s ? 2.2 : 0, a = q.k * u * u * q.r * (s ? .5 : .75); for (const e of [0, 1]) { const i = k * 6 + s * 2 + e, r = o + (e ? w : -w); P[i * 3] = q.x + q.C * r + q.S * f; P[i * 3 + 1] = q.y + .09; P[i * 3 + 2] = q.z - q.S * r + q.C * f; A[i * 4 + 3] = a; } } } this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true;
  }
}
