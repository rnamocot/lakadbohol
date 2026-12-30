// Sculpted animals and seated townspeople, made by tools/beasts.py and tools/sitters.py.
import * as THREE from 'three';
import { gz } from './world.js';
import { col } from './geo.js';
export const BEASTS = {}, SIT = {};
export async function loadModels() {
  const js = f => fetch(import.meta.env.BASE_URL + `data/${f}.json`).then(r => r.json()), [a, A, b, B] = await Promise.all([js('beasts'), gz('beasts.bin'), js('sit'), gz('sit.bin')]);
  let o = 0; for (const k in a) { const m = {}; for (const n in a[k].m) { const [v, t] = a[k].m[n], g = new THREE.BufferGeometry(), take = (T, c) => { const q = new T(A.slice(o, o + c * T.BYTES_PER_ELEMENT)); o += q.byteLength; return q; }; g.setAttribute('position', new THREE.BufferAttribute(take(Float32Array, v * 3), 3)); g.setIndex(new THREE.BufferAttribute(take(Uint32Array, t * 3), 1)); g.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, v * 4), 4, true)); g.setAttribute('tint', new THREE.BufferAttribute(take(Uint8Array, v * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(v * 2), 2)); m[n] = g; } BEASTS[k] = { ...a[k], m }; }
  o = 0; for (const [kind, who, v, t] of b) { const take = (T, c) => { const q = new T(B.slice(o, o + c * T.BYTES_PER_ELEMENT)); o += q.byteLength; return q; }; (SIT[kind] ||= []).push({ who, v, t, p: take(Float32Array, v * 3), i: take(Uint32Array, t * 3), n: take(Int8Array, v * 3), c: take(Uint8Array, v * 3), s: take(Uint8Array, v) }); }
}
let turn = 0;
/** Adds a person to a mesh, hips at x,y,z (feet when standing). */
export function person(g, x, y, z, shirt, sit = 'sit') {
  const L = SIT[sit === true ? 'sit' : sit || 'stand'], q = L[turn++ % 2], S = col(shirt), s0 = g.v, C = [0, 0, 0]; for (let i = 0; i < q.v; i++) { for (let k = 0; k < 3; k++) C[k] = q.s[i] ? Math.min(250, S[k] * q.c[i * 3 + k] / 235) : q.c[i * 3 + k]; g.vert(x + q.p[i * 3], y + q.p[i * 3 + 1], z + q.p[i * 3 + 2], q.n[i * 3] / 127, q.n[i * 3 + 1] / 127, q.n[i * 3 + 2] / 127, C, 24, 0, 0); } for (const i of q.i) g.i.push(s0 + i);
}
