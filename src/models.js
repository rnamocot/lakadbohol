// Sculpted animals and seated townspeople, made by tools/beasts.py and tools/sitters.py.
import * as THREE from 'three';
import { gz } from './world.js';
import { col, Geo } from './geo.js';
export const BEASTS = {}, SIT = {}, RIDES = {};
export async function loadModels() {
  const js = f => fetch(import.meta.env.BASE_URL + `data/${f}.json`).then(r => r.json()), [a, A, b, B, d, D] = await Promise.all([js('beasts'), gz('beasts.bin'), js('sit'), gz('sit.bin'), js('rides'), gz('rides.bin')]);
  let r = 0; for (const k in d) { const [v, t] = d[k], get = (T, c) => { const q = new T(D.slice(r, r + c * T.BYTES_PER_ELEMENT)); r += q.byteLength; return q; }, P = get(Int16Array, v * 3), N = get(Int8Array, v * 3), C = get(Uint8Array, v * 4), I = get(Int32Array, t * 3), p = new Float32Array(v * 3), n = new Int8Array(v * 4), c = new Uint8Array(v * 4), i = new Uint32Array(t * 3); for (let q = 0; q < v; q++) { for (let z = 0; z < 3; z++) { p[q * 3 + z] = P[z * v + q] / 4000; n[q * 4 + z] = N[z * v + q] * 2; } for (let z = 0; z < 4; z++) c[q * 4 + z] = C[z * v + q]; } for (let q = 0, s = 0; q < i.length; q++) i[q] = s += I[q]; RIDES[k] = { v, p, n, c, i }; }
  let o = 0; for (const k in a) { const m = {}; for (const n in a[k].m) { const [v, t] = a[k].m[n], g = new THREE.BufferGeometry(), take = (T, c) => { const q = new T(A.slice(o, o + c * T.BYTES_PER_ELEMENT)); o += q.byteLength; return q; }; g.setAttribute('position', new THREE.BufferAttribute(take(Float32Array, v * 3), 3)); g.setIndex(new THREE.BufferAttribute(take(Uint32Array, t * 3), 1)); g.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, v * 4), 4, true)); g.setAttribute('tint', new THREE.BufferAttribute(take(Uint8Array, v * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(v * 2), 2)); m[n] = g; } BEASTS[k] = { ...a[k], m }; }
  o = 0; for (const [kind, who, v, t] of b) { const take = (T, c) => { const q = new T(B.slice(o, o + c * T.BYTES_PER_ELEMENT)); o += q.byteLength; return q; }; (SIT[kind] ||= []).push({ who, v, t, p: take(Float32Array, v * 3), i: take(Uint32Array, t * 3), n: take(Int8Array, v * 3), c: take(Uint8Array, v * 3), s: take(Uint8Array, v) }); }
}
/** A vehicle or weapon modelled by tools/rides.py, as a Geo. R and Y are the paint colours; without R the paint takes the colour of each car in traffic. */
export function made(k, R, Y) {
  const q = RIDES[k], g = new Geo(), c = q.c.slice(), paint = [, R && col(R), col(Y || '#f0b22d')]; for (let i = 0; i < c.length; i += 4) { const w = c[i + 3]; if (w > 2) continue; const s = c[i] / 255, P = paint[w]; if (!P) { c[i + 1] = c[i + 2] = c[i]; c[i + 3] = 29; continue; } for (let z = 0; z < 3; z++) c[i + z] = P[z] * s; c[i + 3] = 21; }
  for (const [b, a] of [['p', q.p], ['n', q.n], ['c', c], ['i', q.i], ['u', new Float32Array(q.v * 2)]]) { g[b].a = a; g[b].length = a.length; } g.v = q.v; g.gloss = 1; return g;
}
let turn = 0;
/** Adds a person to a mesh, hips at x,y,z (feet when standing). */
export function person(g, x, y, z, shirt, sit = 'sit') {
  const L = SIT[sit === true ? 'sit' : sit || 'stand'], q = L[turn++ % 2], S = col(shirt), s0 = g.v, C = [0, 0, 0]; for (let i = 0; i < q.v; i++) { for (let k = 0; k < 3; k++) C[k] = q.s[i] ? Math.min(250, S[k] * q.c[i * 3 + k] / 235) : q.c[i * 3 + k]; g.vert(x + q.p[i * 3], y + q.p[i * 3 + 1], z + q.p[i * 3 + 2], q.n[i * 3] / 127, q.n[i * 3 + 1] / 127, q.n[i * 3 + 2] / 127, C, 24, 0, 0); } for (const i of q.i) g.i.push(s0 + i);
}
