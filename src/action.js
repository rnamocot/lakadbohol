// Townspeople, the pistol and the samurai sword. Nobody gets hurt for good: they fall, get up and run.
import * as THREE from 'three';
import { ground, waterLevel } from './world.js';
import { Geo, pushOut, blocked } from './geo.js';
import { solidTint } from './tiles.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), M = () => new THREE.Matrix4(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const SHIRT = ['#c8382c', '#e0a526', '#2f7f93', '#6b3f8f', '#e9e4d6', '#2f6b46', '#3a6ea5', '#d98aa0', '#7d5a3c', '#f1f1ee'], SKIN = '#a8754f';
function parts() {
  const W = '#ffffff', b = new Geo(), l = new Geo(), a = new Geo(), h = new Geo();
  b.ball(0, .89, 0, .165, .12, .125, '#2c3550', 12); b.cyl(0, .9, 0, .155, .15, .14, W, 12); b.ball(0, 1.2, 0, .19, .25, .125, W, 14); b.ball(0, 1.02, .005, .165, .2, .12, W, 12); b.bar([0, 1.4, 0], [0, 1.5, 0], .055, SKIN, 7); b.ball(0, 1.6, .01, .1, .13, .115, SKIN, 10); b.ball(0, 1.65, -.018, .112, .105, .12, '#17110f', 10); for (const s of [-1, 1]) b.ball(s * .038, 1.61, .115, .013, .016, .01, '#120c0a', 6);
  l.bar([0, .02, 0], [0, -.44, .01], .08, '#2c3550', 7, .06); l.bar([0, -.42, .01], [0, -.8, 0], .05, SKIN, 6, .04); l.box(0, -.86, .05, .09, .06, .24, '#3a241a');
  a.bar([0, .02, 0], [0, -.22, 0], .058, W, 7, .06); a.bar([0, -.2, 0], [0, -.54, .03], .04, SKIN, 6, .032); a.ball(0, -.58, .035, .04, .055, .04, SKIN, 7);
  h.cyl(0, 1.67, 0, .27, .02, .17, '#d9b26a', 12); h.cyl(0, 1.655, 0, .2, .27, .016, '#a9823f', 12); return { b, l, a, h };
}
export class People {
  constructor(scene, game, n) {
    this.g = game; const P = parts(), mk = (geo, c) => { const m = new THREE.InstancedMesh(geo, solidTint, n * c); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; }; this.m = { b: mk(P.b.make(), 1), l: mk(P.l.make(), 2), a: mk(P.a.make(), 2), h: mk(P.h.make(), 1) };
    this.list = Array.from({ length: n }, (_, i) => ({ i, st: null, p: V(), c: new THREE.Color(SHIRT[i * 7 % SHIRT.length]), hat: i % 4 === 1, s: .95 + (i * 37 % 10) / 100, sp: 1 + (i * 13 % 7) / 12, ph: i })); this.t = 0; this.segs = []; this.fresh = true;
  }
  reset() { for (const q of this.list) q.st = null; this.fresh = true; this.t = 0; this.segs = []; }
  spawn(q, me) {
    const L = this.segs; if (!L.length) return; const [r, k] = L[Math.random() * L.length | 0], a = r.p[k], d = Math.hypot(a[0] - me.x, a[2] - me.z); if (d < (this.fresh ? 5 : 45)) return; q.r = r; q.k = k; q.dir = Math.random() < .5 ? 1 : -1; q.side = Math.random() < .5 ? 1 : -1; q.f = 0; q.st = 'walk'; q.tilt = 0; q.yaw = undefined; q.p.y = a[1];
  }
  /** Knocks someone over, pushed along dx,dz. */
  hit(q, dx, dz, power) { if (q.st === 'down') return false; const l = Math.hypot(dx, dz) || 1; q.st = 'down'; q.time = 0; q.yaw = Math.atan2(-dx, -dz); q.vx = dx / l * power; q.vz = dz / l * power; q.vy = 1.6 + power * .25; this.g.snd.oof(); return true; }
  scare(x, z, R) { this.g.animals?.scare(x, z, R); for (const q of this.list) if ((q.st === 'walk' || q.st === 'idle') && Math.hypot(q.p.x - x, q.p.z - z) < R) this.flee(q, x, z); }
  flee(q, x, z) { q.st = 'run'; q.time = 0; q.go = Math.atan2(q.p.x - x, q.p.z - z) + (Math.random() - .5) * .9; }
  floor(x, z, y) { return this.g.hero.floor(x, z, y + .3); }
  update(dt) {
    const me = this.g.hero.pos, m = this.m, D = this.g.drive; if ((this.t -= dt) < 0) { this.t = 1.2; this.segs = []; if (this.g.hero.agl < 150) D.scan(me.x, me.z, 130, (r, k) => { if (k < r.p.length - 1) this.segs.push([r, k]); }); if (this.segs.length && this.list.some(q => q.st)) this.fresh = false; }
    let nb = 0, nl = 0, na = 0, nh = 0; const car = D.cur;
    for (const q of this.list) {
      if (!q.st) { this.spawn(q, me); if (!q.st) continue; } const p = q.p; let v = 0, up = 0;
      if (q.st === 'walk') {
        const P = q.r.p, a = P[q.k], b = P[q.k + q.dir]; if (!b) { q.dir *= -1; q.side *= -1; if (!P[q.k + q.dir]) q.st = null; continue; } const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || .1, dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l; const hu = this.g.wx.w.rain ? 1.55 : 1; q.f += q.sp * hu * dt / l; v = q.sp * hu; const f = Math.min(1, q.f); if (q.f >= 1) { q.k += q.dir; q.f = 0; }
        const cx = a[0] + (b[0] - a[0]) * f, cz = a[2] + (b[2] - a[2]) * f, ry = a[1] + (b[1] - a[1]) * f, S = q.side * q.dir; let o = q.r.w + .9; if (Math.abs(ground(cx - dz * o * S, cz + dx * o * S) - ry) > 1 || waterLevel(cx - dz * o * S, cz + dx * o * S) > ry - 1) o = q.r.w - .45; const T = { x: cx - dz * o * S, y: ry, z: cz + dx * o * S }; pushOut(T, .35);
        if (q.yaw === undefined) { p.set(T.x, 0, T.z); q.yaw = Math.atan2(dx, dz); } const e = 1 - Math.exp(-6 * dt); p.x += (T.x - p.x) * e; p.z += (T.z - p.z) * e; p.y = Math.max(this.floor(p.x, p.z, ry), o < q.r.w ? ry : -99); q.yaw += wrap(Math.atan2(dx, dz) - q.yaw) * Math.min(1, dt * 5);
      } else if (q.st === 'run') {
        q.time += dt; v = 4.4; const nx = p.x + Math.sin(q.go) * v * dt, nz = p.z + Math.cos(q.go) * v * dt, sx = p.x + Math.sin(q.go) * 1.5, sz = p.z + Math.cos(q.go) * 1.5; if (waterLevel(sx, sz) - this.floor(sx, sz, p.y) > .3) q.go += 1.9; else { const ox = p.x, oz = p.z; p.x = nx; p.z = nz; if (pushOut(p, .35) && Math.hypot(p.x - ox, p.z - oz) < v * dt * .5) q.go += .9; } p.y = this.floor(p.x, p.z, p.y); q.yaw += wrap(q.go - q.yaw) * Math.min(1, dt * 9); if (q.time > 7) q.st = 'idle';
      } else if (q.st === 'down') {
        q.time += dt; p.x += q.vx * dt; p.z += q.vz * dt; pushOut(p, .4); q.vx *= Math.exp(-3 * dt); q.vz *= Math.exp(-3 * dt); q.vy -= 12 * dt; p.y += q.vy * dt; const g = this.floor(p.x, p.z, p.y); if (p.y < g) { p.y = g; q.vy = 0; } q.tilt = q.time < 5 ? Math.min(1, q.time * 3.2) : Math.max(0, 1 - (q.time - 5) * 1.3); if (q.time > 5.9) { q.tilt = 0; this.flee(q, me.x, me.z); }
      }
      if (q.st !== 'down') { q.tilt = 0; if (car) { const dx = p.x - car.pos.x, dz = p.z - car.pos.z, S = Math.sin(car.yaw), C = Math.cos(car.yaw), u = dx * C - dz * S, w = dx * S + dz * C; if (Math.abs(p.y - car.pos.y) < 2 && Math.abs(u) < car.s.hw + .28 && Math.abs(w) < car.s.hl + .28) { if (Math.abs(car.v) > 3) { this.hit(q, S * Math.sign(car.v) + C * u * .4, C * Math.sign(car.v) - S * u * .4, Math.min(9, Math.abs(car.v) * .6)); car.v *= .85; } else { const e = u < 0 ? -1 : 1; p.x += C * e * 2 * dt; p.z -= S * e * 2 * dt; if (q.st === 'walk') this.flee(q, car.pos.x, car.pos.z); } } else if (Math.abs(car.v) > 8 && Math.abs(u) < 1.6 && w * Math.sign(car.v) > 0 && w * Math.sign(car.v) < 9 && q.st !== 'run') this.flee(q, p.x - C * Math.sign(u || 1), p.z + S * Math.sign(u || 1)); } }
      const d = Math.hypot(p.x - me.x, p.z - me.z); if (d > 190 || q.st === 'idle' && d > 85) { q.st = null; continue; }
      q.ph += dt * v * (v > 3 ? 3 : 4.6); const s = v ? Math.sin(q.ph) : 0, A = v > 3 ? .95 : .5, dn = q.tilt; up = dn * .13; R0.makeRotationY(q.yaw); R1.makeRotationAxis(X, -1.5 * dn); B.makeTranslation(p.x, p.y + .04 + up, p.z).multiply(R0).multiply(R1).scale(S1.setScalar(q.s)); m.b.setMatrixAt(nb, B); m.b.setColorAt(nb++, q.c); if (q.hat && !dn) m.h.setMatrixAt(nh++, B);
      for (const e of [-1, 1]) { L.makeTranslation(e * .085, .87, 0).multiply(R1.makeRotationX(-e * s * A - dn * (.25 + e * .12))); m.l.setMatrixAt(nl++, L.premultiply(B)); L.makeTranslation(e * .225, 1.37, 0).multiply(R1.makeRotationZ(e * (.08 + dn * .9))).multiply(R0.makeRotationX(q.st === 'run' ? -2.5 + e * s * .4 : e * s * A * .8)); m.a.setMatrixAt(na, L.premultiply(B)); m.a.setColorAt(na++, q.c); }
    }
    m.b.count = nb; m.l.count = nl; m.a.count = na; m.h.count = nh; for (const k in m) { m[k].instanceMatrix.needsUpdate = true; if (m[k].instanceColor) m[k].instanceColor.needsUpdate = true; }
  }
}
const R0 = M(), R1 = M(), B = M(), L = M(), S1 = V();

export const GEAR = [{ id: 'none', name: 'Fists' }, { id: 'gun', name: 'Pistol', mag: 12 }, { id: 'sword', name: 'Samurai sword' }];
function pistol() { const g = new Geo(); g.gloss = 1; g.box(0, .02, .07, .034, .05, .23, '#2b2e33'); g.box(0, .066, .07, .028, .012, .22, '#4b5057'); g.box(0, -.1, -.015, .032, .13, .055, '#3b2418'); g.box(0, -.022, .05, .012, .03, .06, '#1a1b1e'); g.bar([0, .045, .18], [0, .045, .2], .012, '#0c0c0d', 6); return g; }
function katana() { const g = new Geo(); g.gloss = 1; g.bar([0, 0, -.12], [0, 0, .13], .017, '#2a1a3a', 7); for (let i = 0; i < 5; i++) g.box(0, -.02, -.1 + i * .05, .036, .04, .012, '#d9a441'); g.bar([0, 0, .13], [0, 0, .142], .045, '#c9992f', 12); for (let i = 0; i < 6; i++) { const z = .14 + i * .125, y = i * i * .0018, z1 = z + .125, y1 = (i + 1) ** 2 * .0018; g.bar([0, y, z], [0, y1, z1], .014, '#dfe6ea', 4, i === 5 ? .003 : .014); } return g; }
export class Gear {
  constructor(scene, game) {
    this.g = game; this.k = 0; this.ammo = 12; this.cool = this.re = this.sw = 0; this.side = 1; const mk = geo => { const m = new THREE.Mesh(geo.make(), solidTint); m.castShadow = true; m.visible = false; scene.add(m); return m; }; this.gun = mk(pistol()); this.blade = mk(katana());
    const glow = (geo, c, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; };
    this.flash = glow(new THREE.IcosahedronGeometry(.075, 0), '#ffe2a0', .95); this.trace = glow(new THREE.CylinderGeometry(.008, .014, 1, 5).rotateX(Math.PI / 2).translate(0, 0, .5), '#ffe9b8', .7); this.puff = glow(new THREE.IcosahedronGeometry(.12, 1), '#d8ccb8', .7);
    const n = this.n = 9, tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const I = []; for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(I); this.trail = glow(tg, '#f4f8ff', .34); game.hero.pose = (k, sp) => this.pose(k, sp);
  }
  get id() { return GEAR[this.k].id; }
  get ok() { const h = this.g.hero; if (!this.k) return h.mode === 'walk'; return h.mode !== 'swim' && !(this.id === 'sword' && this.g.drive.cur?.kind === 'jeepney'); }
  pick(k) { this.k = (k + 3) % 3; this.sw = 0; this.g.snd.click(); }
  label() { return this.k === 0 ? '' : this.id === 'gun' ? this.re > 0 ? 'Pistol, reloading' : `Pistol ${this.ammo}/12` : 'Samurai sword'; }
  /** Arm position on top of whatever the body is doing. Returns how quickly to move there. */
  pose(k, sp) {
    const h = this.g.hero; if (!this.ok) return k; if (!this.k) return this.fist(k, sp); if (this.id === 'gun') { if (h.aimT > 0) { h.arm('R', -1.52 - (h.mode === 'walk' ? this.g.cp + .1 : 0), .02, .04, .1); if (h.mode === 'walk') h.arm('L', -1.3 - this.g.cp, -.42, .35); return 26; } return k; }
    if (this.sw > 0) { const t = 1 - this.sw / .36, e = this.side, u = t < .3 ? 0 : Math.min(1, (t - .3) / .45); h.arm('R', -2.35 + 1.45 * u, e > 0 ? .55 - 1.05 * u : -.5 + 1.1 * u, .8 * (1 - u) + .1); h.tor('chest', .1 * u, e * (-.45 + .95 * u)); return 34; } h.arm('R', -.32, .16, .75); return k;
  }
  /** Boxing stance, left jab, right cross and a front kick. */
  fist(k, sp = 0) {
    const h = this.g.hero, m = this.mv; if (!m && !(h.aimT > 0)) return k; const still = sp < .6, t = m ? m.t / m.d : 0, ez = x => 1 - (1 - x) ** 3, sm = x => x * x * (3 - 2 * x), br = Math.sin(this.g.time * 5) * .02;
    const u = !m ? 0 : t < .16 ? -.3 * sm(t / .16) : t < .4 ? -.3 + 1.3 * ez((t - .16) / .24) : t < .54 ? 1 : 1 - sm((t - .54) / .46), w = Math.max(0, u), c = Math.max(0, -u), kick = m?.kick, cross = m && !kick && !m.left, jab = m && !kick && m.left;
    if (still && !kick) { h.leg('L', -.42 - (jab ? .16 : cross ? .1 : 0) * w, .5 + .18 * w, .1, -.1); h.leg('R', .26 + (cross ? .2 : .06) * w, .42 - (cross ? .22 : 0) * w, .12, .25 + (cross ? .45 : 0) * w); h.pdy = -.075 - .03 * w + br * .4; }
    if (kick) { const ch = t < .3 ? sm(t / .3) : t < .56 ? 1 : 1 - sm((t - .56) / .44), ex = t < .28 ? 0 : t < .44 ? ez((t - .28) / .16) : t < .54 ? 1 : 1 - sm(Math.min(1, (t - .54) / .2)); h.leg('R', .26 - 1.72 * ch - .16 * ex, .42 + 1.5 * ch * (1 - ex) - .36 * ex, .02, -.35 * ex); h.leg('L', .04 + .12 * ex, .24 - .1 * ex, .05, -.05); h.pdy = -.03; h.tor('hips', -.2 * ex, .32 * ch); h.tor('spine', .16 * ch - .34 * ex, -.08); h.tor('chest', .1, -.14 * ch); h.tor('neck', .1 * ex); h.arm('L', -.95, .2, 1.75, .2); h.arm('R', -.72 + .5 * ex, .22 + .2 * ex, 1.7 - .6 * ex, .15); return 34; }
    const turn = jab ? -.34 * w + .12 * c : cross ? .72 * w - .2 * c : 0, base = -.28; // left shoulder leads
    h.arm('L', jab ? -.98 - .56 * w + .1 * c : -.98 + br, jab ? .06 - .04 * w : .08, jab ? 1.9 * (1 - w) + .05 : 1.95, .12 * (1 - w)); h.arm('R', cross ? -.9 - .66 * w + .12 * c : -.9 + br, cross ? .1 - .06 * w : .1, cross ? 2.05 * (1 - w) + .04 : 2.08, .16 * (1 - w));
    h.tor('hips', 0, base * .5 + turn * .45); h.tor('spine', .1 + .06 * w, base * .25 + turn * .3); h.tor('chest', .1 + .05 * w, base * .25 + turn * .42, (jab ? -.05 : .05) * w); h.tor('neck', .06, -base * .5 - turn * .5); h.tor('head', .04, -base * .5 - turn * .55); return m ? 46 : 16;
  }
  melee(kick) { const h = this.g.hero, t = this.g.time; if (!this.ok || this.k || this.mv || this.cool > 0) return; this.combo = t - (this.last || 0) < .9 ? this.combo + 1 : 1; this.last = t; const k = kick || this.combo % 3 === 0; const left = this.combo % 3 === 1; this.mv = { t: 0, kick: k, left, d: k ? .68 : left ? .34 : .46 }; this.cool = this.mv.d + .02; h.aimT = 1.4; this.g.snd.swish(); }
  update(dt, I, go) {
    const h = this.g.hero, on = this.k > 0 && this.ok; if (go && !this.k && I) this.melee(); if (this.mv) { const m = this.mv; m.t += dt; if (!m.hit && m.t > m.d * (m.kick ? .4 : .34)) { m.hit = true; this.slash(m.kick ? 1.75 : 1.35, m.kick ? 5 : 2.4); } if (m.t > m.d || !this.ok) this.mv = null; } h.aimT = Math.max(0, (h.aimT || 0) - dt); this.cool -= dt; if (this.re > 0 && (this.re -= dt) <= 0) { this.ammo = 12; this.g.snd.click(); }
    if (go && on && I && this.cool <= 0) { h.aimT = 1.3; if (this.id === 'gun') { if (this.re > 0) { /* wait */ } else if (h.mode === 'walk' && !this.up) { this.up = 1; this.cool = .13; } else this.shoot(); } else { this.sw = .36; this.cool = .42; this.side *= -1; this.cut = false; this.g.snd.swish(); this.tn = 0; } } if (h.aimT <= 0) this.up = 0;
    this.gun.visible = on && this.id === 'gun'; this.blade.visible = on && this.id === 'sword'; if (on) this.hold(); if (this.sw > 0) { this.sw -= dt; if (!this.cut && this.sw < .2) { this.cut = true; this.slash(); } } this.trail.visible = this.sw > 0 && this.sw < .27 && this.tn > 1;
    for (const m of [this.flash, this.trace, this.puff]) if (m.visible && (m.t -= dt) <= 0) m.visible = false; if (this.puff.visible) this.puff.scale.setScalar(1 + (.3 - this.puff.t) * 6);
  }
  /** Puts the gun or the sword in his right hand. */
  hold() {
    const h = this.g.hero, H = h.b.handR.getWorldPosition(a), F = h.b.foreR.getWorldPosition(b), d = c.copy(H).sub(F).normalize(); if (this.id === 'gun') { const m = this.gun; m.position.copy(H).addScaledVector(d, .07); m.lookAt(T.copy(m.position).add(d)); m.updateMatrixWorld(); return; }
    const m = this.blade, S = Math.sin(h.yaw), C = Math.cos(h.yaw), W = (x, y, z) => T.set(x * C + z * S, y, -x * S + z * C); let D; if (this.sw > 0) { const t = 1 - this.sw / .36, u = Math.max(0, Math.min(1, (t - .3) / .45)), e = this.side, q = -1.5 + 3 * u; D = W(Math.sin(q) * e, .75 - 1.05 * u, Math.cos(q) * .95 + .1); } else D = W(-.12, .5, .85);
    D.normalize(); m.position.copy(H).addScaledVector(d, .06); m.lookAt(c.copy(m.position).add(D)); m.updateMatrixWorld(); const P = this.trail.geometry.attributes.position; if (this.sw > 0 && this.sw < .27) { const A = P.array; if (!this.tn) for (let i = 0; i < this.n; i++) this.edge(A, i, m, D); else { A.copyWithin(6, 0, (this.n - 1) * 6); this.edge(A, 0, m, D); } this.tn++; P.needsUpdate = true; }
  }
  edge(A, i, m, D) { const p = m.position; A.set([p.x + D.x * .4, p.y + D.y * .4, p.z + D.z * .4, p.x + D.x * .9, p.y + D.y * .9, p.z + D.z * .9], i * 6); }
  shoot() {
    const G = this.g, h = G.hero; this.cool = .24; this.ammo--; if (this.ammo <= 0) this.re = 1.3; G.snd.shot(); const o = G.cam.position, d = G.cam.getWorldDirection(V()), s0 = o.distanceTo(h.pos) * .6; let far = 140; for (let t = s0; t < 140; t += t < 40 ? .35 : 1) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < ground(x, z) || blocked(x, y, z)) { far = t; break; } }
    let best = null, bt = far + .5; const as = G.ui.touch ? .11 : .018; for (const q of G.people.list) { if (!q.st || q.st === 'down') continue; const dx = q.p.x - o.x, dy = q.p.y + .95 - o.y, dz = q.p.z - o.z, t = dx * d.x + dy * d.y + dz * d.z; if (t < s0 || t > bt) continue; const u = Math.hypot(dx - d.x * t, dz - d.z * t), w = Math.abs(dy - d.y * t); if (u < .38 + t * as && w < .95 + t * as) { best = q; bt = t; } }
    const E = best ? V(best.p.x, best.p.y + 1.1, best.p.z) : V(o.x + d.x * far, o.y + d.y * far, o.z + d.z * far); if (best) G.people.hit(best, E.x - h.pos.x, E.z - h.pos.z, 2.6); G.people.scare(h.pos.x, h.pos.z, 38);
    const m = V(0, .045, .22).applyMatrix4(this.gun.matrixWorld); this.flash.position.copy(m); this.flash.rotation.z = Math.random() * 6; this.flash.visible = true; this.flash.t = .05; this.trace.position.copy(m); this.trace.lookAt(E); this.trace.scale.set(1, 1, m.distanceTo(E)); this.trace.visible = true; this.trace.t = .06; if (far < 139 || best) { this.puff.position.copy(E); this.puff.visible = true; this.puff.t = .3; this.puff.scale.setScalar(1); }
  }
  slash(R = this.g.drive.cur ? 2.7 : 2.4, power = 3.4) { const G = this.g, h = G.hero, S = Math.sin(h.yaw), C = Math.cos(h.yaw); let n = 0; for (const q of G.people.list) { if (!q.st || q.st === 'down') continue; const dx = q.p.x - h.pos.x, dz = q.p.z - h.pos.z, l = Math.hypot(dx, dz); if (l < R && Math.abs(q.p.y - h.pos.y) < 1.8 && (l < .7 || (dx * S + dz * C) / l > .25 || G.drive.cur && l < 2.2)) { G.people.hit(q, dx, dz, power); n++; } } if (n) G.people.scare(h.pos.x, h.pos.z, 14); }
}
const a = V(), b = V(), c = V(), T = V();
