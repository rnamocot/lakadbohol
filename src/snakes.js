// Snakes in the grass: cobras that rear up, and calmer pythons. Walk slowly or keep away.
import * as THREE from 'three';
import { ground, waterLevel, dress } from './world.js';
import { pushOut } from './geo.js';

const N = 30, M = 8, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const KINDS = [{ name: 'cobra', len: 1.5, r: .03, c: ['#4a3a26', '#7a6440'], belly: '#d8c79a', hood: 1, bite: 14 }, { name: 'python', len: 3.0, r: .062, c: ['#8a6a35', '#3a2a18'], belly: '#e0d0a0', bite: 7 }, { name: 'green viper', len: .95, r: .022, c: ['#4f9a3a', '#3a7a2c'], belly: '#d9e08a', bite: 16 }];
export class Snakes {
  constructor(scene, game, n) {
    this.g = game; this.scene = scene; this.t = 2; this.mat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42 })); this.list = Array.from({ length: n }, (_, i) => this.make(i)); this.sick = 0;
  }
  make(i) {
    const K = KINDS[i % 3], g = new THREE.BufferGeometry(), n = N * M, P = new Float32Array(n * 3 + 6), Q = new Float32Array(n * 3 + 6), C = new Float32Array(n * 3 + 6), I = []; for (let j = 0; j < N - 1; j++) for (let k = 0; k < M; k++) { const a = j * M + k, b = j * M + (k + 1) % M; I.push(a, a + M, b, b, a + M, b + M); } const A = new THREE.Color(K.c[0]), B = new THREE.Color(K.c[1]), Y = new THREE.Color(K.belly), c = new THREE.Color();
    for (let j = 0; j < N; j++) for (let k = 0; k < M; k++) { const u = k / M * 6.283, up = Math.sin(u); c.copy(up < -.35 ? Y : K.name === 'python' ? (Math.sin(j * 1.35) * 1.2 + Math.cos(u * 2 + j) > .25 ? A : B) : K.hood ? (j % 5 < 1 ? B : A) : up > .6 ? B : A); if (j < 2 && Math.abs(up) < .75 && Math.abs(up) > .5 && k % 2) c.set('#0a0a0a'); C.set([c.r, c.g, c.b], (j * M + k) * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, this.mat); m.castShadow = true; m.frustumCulled = false; m.visible = false; this.scene.add(m); const tn = new THREE.Mesh(new THREE.ConeGeometry(.004, .06, 3).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c01f2a' })); m.add(tn); return { i, K, m, tn, on: false, p: V(), a: 0, v: 0, ph: 0, st: 'go', t: 0, up: 0, tr: [] };
  }
  put(s, x, z) { s.on = s.m.visible = true; s.p.set(x, ground(x, z), z); s.a = Math.random() * 6.28; s.st = 'go'; s.t = 3; s.up = 0; s.cool = 0; s.tr = Array.from({ length: 60 }, (_, i) => [x - Math.sin(s.a) * i * .06, z - Math.cos(s.a) * i * .06]); }
  off(s) { s.on = s.m.visible = false; s.job = 0; }
  reset() { for (const s of this.list) this.off(s); }
  update(dt) {
    const G = this.g, h = G.hero, p = h.pos; if (!dt) return; if (this.sick > 0 && G.playing && !G.paused) { this.sick -= dt; G.hp = Math.max(8, G.hp - dt * 2.2); G.safe = 0; if (this.sick <= 0) G.ui.toast('The venom has worn off', '', 1.6); }
    if ((this.t -= dt) < 0) { this.t = 3; for (const s of this.list) if (s.on && !s.job && Math.hypot(s.p.x - p.x, s.p.z - p.z) > 85) this.off(s); const s = h.agl < 20 && this.list.find(q => !q.on); if (s && Math.random() < .5) { const a = Math.random() * 6.28, r = 18 + Math.random() * 34, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (G.animals.free(x, z) && this.wild(x, z)) this.put(s, x, z); } }
    for (const s of this.list) if (s.on) this.live(s, dt, p, h);
  }
  /** Only away from houses. */
  wild(x, z) { let n = 0; for (let i = 0; i < 8; i++) if (this.g.tiles.busy(x + Math.sin(i * .785) * 13, z + Math.cos(i * .785) * 13)) n++; return n < 2; }
  live(s, dt, p, h) {
    const G = this.g, K = s.K, dx = p.x - s.p.x, dz = p.z - s.p.z, d = Math.hypot(dx, dz) || 1, on = h.mode === 'walk' && Math.abs(p.y - s.p.y) < 1.5, sp = h.vel.length(), to = Math.atan2(dx, dz); s.cool -= dt; s.t -= dt; let v = 0;
    if (s.st === 'strike') { s.k += dt * 4.4; if (s.k > .5 && !s.bit) { s.bit = true; if (on && d < 1.75) { G.hurt(K.bite, dx / d, dz / d, false, true); if (K.name !== 'python') { this.sick = 7; G.ui.toast(`Bitten by a ${K.name}!`, 'Food stops the venom', 3); } else G.ui.toast('A python snapped at you', 'Give it room', 2.2); } } if (s.k >= 1) { s.st = 'flee'; s.t = 3; s.cool = 5; } }
    else if (on && !s.job && d < 2.6 && s.cool < 0 && !(G.ko > 0)) { s.a += wrap(to - s.a) * Math.min(1, dt * 6); s.warn = (s.warn || 0) + dt * (sp > 3 ? 1.6 : 1); if (s.st !== 'rear') { s.st = 'rear'; s.warn = 0; G.snd.hiss(); } if (d < 1.55 && s.warn > .55 || s.warn > 2.4 && d < 1.9) { s.st = 'strike'; s.k = 0; s.bit = false; G.snd.hiss(true); } }
    else if (s.st === 'rear' && d > 3.4) { s.st = 'flee'; s.t = 2; }
    else if (on && s.job && d < 6 && sp > 2.6) { s.st = 'flee'; s.t = 2.5; }
    else if (s.st !== 'rear' && s.t < 0) { s.st = Math.random() < .3 ? 'rest' : 'go'; s.t = 2 + Math.random() * 5; s.to = s.a + (Math.random() - .5) * 2; }
    if (s.st === 'flee') { v = 2.5; s.to = to + Math.PI + Math.sin(G.time * 2) * .4; } else if (s.st === 'go') v = .38; if (v) { s.a += Math.max(-1, Math.min(1, wrap((s.to ?? s.a) - s.a) * 2)) * dt * (v > 1 ? 3.4 : 1.1); const nx = s.p.x + Math.sin(s.a) * v * dt, nz = s.p.z + Math.cos(s.a) * v * dt, q = { x: nx, y: s.p.y, z: nz }; if (pushOut(q, .15, .5) || waterLevel(nx + Math.sin(s.a), nz + Math.cos(s.a)) > ground(nx, nz)) s.to = (s.to ?? s.a) + 1.9; else { s.p.x = nx; s.p.z = nz; } s.ph += v * dt * 7; }
    s.v = v; s.p.y = ground(s.p.x, s.p.z); const L = s.tr[0]; if (Math.hypot(L[0] - s.p.x, L[1] - s.p.z) > .06) { s.tr.unshift([s.p.x, s.p.z]); s.tr.length = 60; } s.up += ((s.st === 'rear' || s.st === 'strike' ? 1 : 0) - s.up) * Math.min(1, dt * 7); if (Math.hypot(G.cam.position.x - s.p.x, G.cam.position.z - s.p.z) < 70) this.shape(s);
  }
  /** Lays the tube along the path the head took. */
  shape(s) {
    const K = s.K, P = s.m.geometry.attributes.position, Q = s.m.geometry.attributes.normal, A = P.array, B = Q.array, step = K.len / (N - 1), C = [], lunge = s.st === 'strike' ? Math.sin(Math.min(1, s.k) * Math.PI) * .8 : 0; let sg = 0, acc = Math.hypot(s.tr[0][0] - s.p.x, s.tr[0][1] - s.p.z), px = s.p.x, pz = s.p.z; const at = q => { let a = [s.p.x, s.p.z], r = q; for (const b of s.tr) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l >= r && l > 0) return [a[0] + (b[0] - a[0]) * r / l, a[1] + (b[1] - a[1]) * r / l, Math.atan2(a[0] - b[0], a[1] - b[1])]; r -= l; a = b; } return [a[0], a[1], s.a]; };
    for (let j = 0; j < N; j++) { const u = j * step, [x, z, a] = at(u), w = Math.sin(u * (6.2 / Math.max(.9, K.len * .55)) + s.ph) * K.len * .062 * Math.min(1, u / (K.len * .16) + .1) * (1 - s.up * .5 * (j < 9 ? 1 : 0)), X = x + Math.cos(a) * w, Z = z - Math.sin(a) * w, rise = s.up * Math.max(0, 1 - u / (K.len * .33)), H = K.len * .3 * rise * (2 - rise); C.push([X + Math.sin(s.a) * (lunge * rise - rise * (1 - rise) * .1), ground(X, Z) + K.r * .8 + H * (1 - lunge * .35), Z + Math.cos(s.a) * lunge * rise]); }
    for (let j = 0; j < N; j++) { const a = C[Math.max(0, j - 1)], b = C[Math.min(N - 1, j + 1)]; let tx = a[0] - b[0], ty = a[1] - b[1], tz = a[2] - b[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; let rx = Math.cos(s.a), rz = -Math.sin(s.a); if (Math.abs(ty) < .8) { rx = tz; rz = -tx; const m = Math.hypot(rx, rz) || 1; rx /= m; rz /= m; } const ux = ty * rz, uy = tz * rx - tx * rz, uz = -ty * rx, t = j / (N - 1); let r = K.r * (j === 0 ? .32 : j === 1 ? 1.15 : j === 2 ? 1.2 : j === 3 ? .8 : Math.min(1, .8 + (j - 3) * .06) * Math.max(.1, 1 - Math.max(0, t - .55) ** 1.5 * 3.1)), wd = 1; if (j < 3) wd = 1.25; if (K.hood && j > 2 && j < 8) wd = 1 + s.up * 1.9 * Math.sin((j - 2) / 6 * Math.PI); for (let k = 0; k < M; k++) { const q = k / M * 6.283, c = Math.cos(q), n = Math.sin(q), i = (j * M + k) * 3; A[i] = C[j][0] + (rx * c * wd + ux * n) * r; A[i + 1] = C[j][1] + uy * n * r; A[i + 2] = C[j][2] + (rz * c * wd + uz * n) * r; B[i] = rx * c + ux * n; B[i + 1] = uy * n; B[i + 2] = rz * c + uz * n; } }
    P.needsUpdate = Q.needsUpdate = true; const f = Math.sin(this.g.time * 14 + s.i) > .3 && Math.sin(this.g.time * 1.9 + s.i) > .1; s.tn.visible = f; s.tn.position.set(C[0][0] + Math.sin(s.a) * .03, C[0][1], C[0][2] + Math.cos(s.a) * .03); s.tn.rotation.y = s.a;
  }
}
