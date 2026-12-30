// Fists, the pistol and the samurai sword.
import * as THREE from 'three';
import { ground } from './world.js';
import { Geo, blocked } from './geo.js';
import { solidTint } from './tiles.js';
import { MOVES, CHAIN, poseAt, strike } from './moves.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1, 0, 0);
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
    const h = this.g.hero; if (!this.ok) return k; if (!this.k) return this.fist(k, sp); h.grip(h.aimT > 0 && this.id === 'gun' ? 1.1 : .35, 1.2); if (this.id === 'gun') { if (h.aimT > 0) { this.kick = (this.kick || 0) * .82; h.arm('R', -1.52 - this.kick * .3 - (h.mode === 'walk' ? this.g.cp + .1 : 0), .02, .04, .1); if (h.mode === 'walk') h.arm('L', -1.3 - this.kick * .26 - this.g.cp, -.42, .35 + this.kick * .2); h.tor('chest', -.1 * this.kick, -.1); return 26; } return k; }
    if (this.sw > 0) { const t = 1 - this.sw / .36, e = this.side, u = t < .3 ? 0 : Math.min(1, (t - .3) / .45); h.arm('R', -2.35 + 1.45 * u, e > 0 ? .55 - 1.05 * u : -.5 + 1.1 * u, .8 * (1 - u) + .1); h.tor('chest', .1 * u, e * (-.45 + .95 * u)); return 34; } h.arm('R', -.32, .16, .75); return k;
  }
  /** Guard, or the move being thrown. */
  fist(k, sp = 0) { const h = this.g.hero, m = this.mv; if (!m && !(h.aimT > 0)) return k; strike(h, poseAt(m?.M, m ? m.t / m.M.time : 0), sp < .8 || m?.M.hard, Math.sin(this.g.time * 5) * .02); return m ? 44 : 15; }
  /** Who is close enough in front to turn to. */
  foe(R) { const h = this.g.hero, S = -Math.sin(this.g.cy), C = -Math.cos(this.g.cy); let b = null, bd = R; for (const q of this.g.people.all) { if (!q.st || q.st === 'down') continue; const dx = q.p.x - h.pos.x, dz = q.p.z - h.pos.z, l = Math.hypot(dx, dz); if (l < bd && Math.abs(q.p.y - h.pos.y) < 1.6 && (l < 1 || (dx * S + dz * C) / l > .1)) { bd = l; b = q; } } return b && [b, bd]; }
  melee(kick) {
    const h = this.g.hero, t = this.g.time; if (!this.ok || this.k) return; if (this.mv || this.cool > 0) { this.queue = kick ? 'kick' : 'go'; return; } this.combo = t - (this.last || 0) < 1 ? this.combo + 1 : 0; if (kick) this.combo = -1; const M = MOVES[kick ? 'kick' : CHAIN[this.combo % CHAIN.length]]; this.mv = { t: 0, M }; this.last = t + M.time; this.cool = M.time * .86; h.aimT = 1.6; const f = this.foe(3); h.face = f ? Math.atan2(f[0].p.x - h.pos.x, f[0].p.z - h.pos.z) : undefined; if (h.grounded) { const a = h.face ?? this.g.cy + Math.PI, v = f ? Math.max(0, Math.min(9, (f[1] - .85) * 8)) : 2; h.vel.x += Math.sin(a) * v; h.vel.z += Math.cos(a) * v; } this.g.snd.swish();
  }
  update(dt, I, go) {
    const h = this.g.hero, on = this.k > 0 && this.ok; if (go && !this.k && I) this.melee(); if (this.mv) { const m = this.mv; m.t += dt; if (!m.hit && m.t > m.M.time * m.M.at * .92) { m.hit = true; this.slash(m.M.reach, m.M.power, m.M.hard); } if (m.t > m.M.time || !this.ok) this.mv = null; } h.aimT = Math.max(0, (h.aimT || 0) - dt); if (h.aimT <= 0 || this.k) h.face = undefined; this.cool -= dt; if (this.queue && this.cool <= 0 && !this.mv) { const q = this.queue; this.queue = null; this.melee(q === 'kick'); } if (this.re > 0 && (this.re -= dt) <= 0) { this.ammo = 12; this.g.snd.click(); }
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
    const G = this.g, h = G.hero; this.cool = .2; this.ammo--; if (this.ammo <= 0) this.re = 1.3; G.snd.shot(); const o = G.cam.position, d = G.cam.getWorldDirection(V()), s0 = o.distanceTo(h.pos) * .6; let far = 140; for (let t = s0; t < 140; t += t < 40 ? .35 : 1) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < h.floor(x, z, y + .2) || blocked(x, y, z)) { far = t; break; } }
    let best = null, bt = far + .5; const as = G.ui.touch ? .11 : .018; for (const q of G.people.all) { if (!q.st || q.st === 'down' || q.beat) continue; const dx = q.p.x - o.x, dy = q.p.y + .95 - o.y, dz = q.p.z - o.z, t = dx * d.x + dy * d.y + dz * d.z; if (t < s0 || t > bt) continue; const u = Math.hypot(dx - d.x * t, dz - d.z * t), w = Math.abs(dy - d.y * t); if (u < .38 + t * as && w < .95 + t * as) { best = q; bt = t; } }
    const ty = best ? Math.max(best.p.y + .3, Math.min(best.p.y + 1.5, o.y + d.y * bt)) : 0, E = best ? V(best.p.x - d.x * .1, ty, best.p.z - d.z * .1) : V(o.x + d.x * far, o.y + d.y * far, o.z + d.z * far), F = G.fx; if (best) { const side = (o.x + d.x * bt - best.p.x) * d.z - (o.z + d.z * bt - best.p.z) * d.x; G.people.hit(best, d.x, d.z, 2.6, 1, { zone: ty - best.p.y < .72 ? 'leg' : 'body', side: side < 0 ? -1 : 1 }); F.blood(E.x, E.y, E.z, d.x, d.y, d.z, 18); G.ui.hitmark(best.beat); } G.people.scare(h.pos.x, h.pos.z, 38);
    const m = V(0, .045, .22).applyMatrix4(this.gun.matrixWorld), r = V(1, 0, 0).transformDirection(this.gun.matrixWorld); this.kick = 1; G.shake = Math.max(G.shake || 0, .1); G.cp = Math.min(1.2, G.cp + .011); G.cy += (Math.random() - .5) * .008;
    F.one(2, m.x + d.x * .1, m.y, m.z + d.z * .1, 0, 0, 0, .055, .75, .5, '#fff1c4', 1); F.one(0, m.x, m.y, m.z, d.x * 2, 0, d.z * 2, .07, .3, .5, '#ffb347', .95); for (let i = 0; i < 6; i++) F.one(0, m.x, m.y, m.z, d.x * (6 + i * 2) + (Math.random() - .5) * 3, (Math.random() - .3) * 2, d.z * (6 + i * 2) + (Math.random() - .5) * 3, .1, .035, .01, '#ffd27a', 1); for (let i = 0; i < 3; i++) F.one(0, m.x, m.y, m.z, d.x * (.8 + i * .5), .35, d.z * (.8 + i * .5), .7 + i * .2, .08, .5, '#d9d6d0', .22, -.2, 2.4); F.one(3, m.x - d.x * .2, m.y + .02, m.z - d.z * .2, -r.x * 1.6, 2.1, -r.z * 1.6, .8, .022, .02, '#d9a441', 1, 9);
    this.trace.position.copy(m); this.trace.lookAt(E); this.trace.scale.set(1, 1, m.distanceTo(E)); this.trace.visible = true; this.trace.t = .05; if (far < 139 && !best) { F.dust(E.x, E.y - .05, E.z, 5, 1.2, '#cfc6b4'); for (let i = 0; i < 7; i++) F.one(0, E.x, E.y, E.z, (Math.random() - .5) * 5 - d.x * 2, Math.random() * 3.5, (Math.random() - .5) * 5 - d.z * 2, .25, .04, .01, '#ffcf70', 1, 9); }
  }
  slash(R = this.g.drive.cur ? 2.7 : 2.4, power = 3.4, hard = 1) {
    const G = this.g, h = G.hero, S = Math.sin(h.yaw), C = Math.cos(h.yaw); let n = 0; for (const q of G.people.all) { if (!q.st || q.st === 'down') continue; const dx = q.p.x - h.pos.x, dz = q.p.z - h.pos.z, l = Math.hypot(dx, dz); if (l < R && Math.abs(q.p.y - h.pos.y) < 1.8 && (l < .7 || (dx * S + dz * C) / l > .25 || G.drive.cur && l < 2.2)) { G.people.hit(q, dx, dz, power, hard); G.fx.hit(q.p.x - dx / l * .22, q.p.y + (hard ? 1.2 : 1.38), q.p.z - dz / l * .22, hard); n++; if (!this.k && n > 0 && !hard) break; } }
    if (n) { G.people.scare(h.pos.x, h.pos.z, 14); G.shake = hard ? .32 : .13; G.stop = hard ? .085 : .045; G.snd.punch(hard); }
  }
}
const a = V(), b = V(), c = V(), T = V();
