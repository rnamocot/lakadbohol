// Helicopters flown by somebody else: the police one, and the gang's. They can be damaged and shot down.
import * as THREE from 'three';
import { ground, waterLevel } from './world.js';
import { solidTint } from './tiles.js';
import { rotor } from './craft.js';
import { made } from './models.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a = 1) => (Math.random() - .5) * 2 * a, T = V(), Q = V(), M = V();
export class Chopper {
  constructor(scene, game, color, police) {
    this.g3 = game; const h = this.g = new THREE.Group(); h.rotation.order = 'YXZ'; const m = new THREE.Mesh(made('heli', color, police ? '#1d4f9c' : '#8a2a22').make(), solidTint); m.castShadow = true; this.top = new THREE.Mesh(rotor(4.2, 3, .24).make(), solidTint); this.top.position.set(0, 2.66, -.4); h.add(m, this.top); h.visible = false; scene.add(h); this.p = V(); this.v = V(); this.yaw = 0; this.full = 26; this.hp = 0; this.color = color; this.rl = this.pt = 0;
    this.beam = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: '#fff4cf', transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); this.beam.visible = false; scene.add(this.beam); this.light = police;
    this.b = { h: 2.7, r: 1.9, hit: (n, x, y, z) => this.hit(n, x, y, z) };
  }
  get on() { return this.g.visible; }
  start(p, full = 26, R = 240) { const a = Math.random() * 6.28; this.p.set(p.x + Math.sin(a) * R, Math.max(ground(p.x, p.z), 0) + 70, p.z + Math.cos(a) * R); this.v.set(0, 0, 0); this.full = this.hp = full; this.dead = this.down = false; this.fc = 3; this.nb = 0; this.away = 0; this.rl = this.pt = 0; this.g.visible = true; this.place(); }
  hide() { this.g.visible = this.beam.visible = false; this.dead = false; }
  place() { this.g.position.copy(this.p); this.g.rotation.set(this.pt, this.yaw, this.rl); }
  /** In the shape the weapons expect. */
  target() { return Object.assign(this.b, { x: this.p.x, y: this.p.y, z: this.p.z }); }
  hit(n, x, y, z) {
    const G = this.g3; if (!this.on || this.dead) return; if (x !== undefined) { G.fx.hit(x, y, z, false); G.wrecks.sparks(x, y, z, 8); G.snd.clank(); } this.hp -= n; if (this.hp > 0) return; this.dead = true; this.sw = (Math.random() < .5 ? -1 : 1) * 1.2; this.beam.visible = false; const F = G.fx; F.one(0, this.p.x, this.p.y + 2, this.p.z, 0, 0, 0, .3, 3, 7, '#ffd45e', 1); G.wrecks.debris(this.p.x, this.p.y + 2, this.p.z, 6, this.color, 5); G.snd.boom(.5); G.ui.hitmark(true); this.onhit?.();
  }
  /** Circles over p. gun: also shoots at it. */
  fly(dt, p, o = {}) {
    const G = this.g3; if (!this.on) return; if (this.dead) return this.fall(dt); const R = o.R || 19, up = o.up || 15, a = G.time * .35, y = Math.max(p.y + up, Math.max(ground(this.p.x, this.p.z), 0) + 17), k = this.hp / this.full; T.set(p.x + Math.sin(a) * R, y, p.z + Math.cos(a) * R).sub(this.p); const l = T.length(); T.multiplyScalar(Math.min(58, l * .9) / (l || 1)); this.v.lerp(T, 1 - Math.exp(-1.6 * dt)); this.p.addScaledVector(this.v, dt); const e = wrap(Math.atan2(p.x - this.p.x, p.z - this.p.z) - this.yaw); this.yaw += e * Math.min(1, dt * 2.5); this.pt = Math.min(.3, this.v.length() * .006); this.rl = -e * .25 + (k < .4 ? Math.sin(G.time * 7) * .06 : 0); this.place(); this.top.rotation.y += dt * 34; this.smoke(dt, k);
    const b = this.beam, d = this.p.distanceTo(p); b.visible = !!this.light && d < 90; if (b.visible) { b.material.opacity = { night: .13, sunset: .08 }[G.set.time] || .025; b.position.copy(this.p); b.position.y += .3; T.copy(p).sub(b.position); const L = T.length(); b.scale.set(L * .11, L * 1.02, L * .11); b.quaternion.setFromUnitVectors(Q.set(0, -1, 0), T.normalize()); }
    if (!o.gun || G.ko > 0 || G.talking || d > 80) return; this.fc -= dt; if (this.fc > 0) return; const S = Math.sin(this.yaw), C = Math.cos(this.yaw); M.set(this.p.x + S * 1.6, this.p.y + .3, this.p.z + C * 1.6);
    if (!this.nb) { if (!G.law.sees(M, T.set(p.x, p.y + 1.3, p.z))) { this.fc = .8; return; } this.nb = 9; this.fc = .8; G.fx.one(1, M.x, M.y, M.z, 0, 0, 0, .7, .3, 1.6, '#ff3b2a', .9); G.snd.click(); return; } // the red flash comes before the burst
    this.nb--; this.fc = this.nb > 1 ? .11 : 2.6 + Math.random() * 1.6; if (this.nb === 1) this.nb = 0; const ok = G.law.sees(M, T.set(p.x, p.y + 1.1, p.z)), sp = G.hero.vel.length(), hit = ok && Math.random() < Math.max(.04, .34 - sp * .022), dx = p.x - M.x, dz = p.z - M.z, w = Math.hypot(dx, dz) || 1; G.law.fire(this, M, hit, dx / w, dz / w);
  }
  smoke(dt, k) { const F = this.g3.fx; if (k < .6 && Math.random() < dt * 24) F.one(0, this.p.x + rnd(.4), this.p.y + 2.1, this.p.z + rnd(.4), rnd(.6), 1, rnd(.6), 1.8, .5, 2.6, k < .3 ? '#2a2624' : '#77736c', .45, -.3, .8); if (k < .3 && Math.random() < dt * 20) F.one(0, this.p.x, this.p.y + 2, this.p.z, rnd(.8), 1, rnd(.8), .4, .8, .3, '#f2801d', .9, -1, 1); }
  /** The tail stops turning, it spins, and the ground does the rest. */
  fall(dt) {
    const G = this.g3, p = this.p; this.sw *= 1 + dt * .8; this.yaw += Math.max(-7, Math.min(7, this.sw * 2)) * dt; this.v.y = Math.max(-24, this.v.y - 7 * dt); this.v.x *= Math.exp(-.25 * dt); this.v.z *= Math.exp(-.25 * dt); p.addScaledVector(this.v, dt); this.rl += (.45 * Math.sign(this.sw) - this.rl) * dt; this.pt += (.35 - this.pt) * dt; this.place(); this.top.rotation.y += dt * 16; this.smoke(dt, .1); this.smoke(dt, .1);
    const wl = waterLevel(p.x, p.z), f = Math.max(G.hero.floor(p.x, p.z, p.y + 1), wl); if (p.y > f + .4) return; p.y = f; this.hide(); this.down = true; if (wl > ground(p.x, p.z) + .5) G.fx.splash(p.x, wl, p.z, 50, 3); G.wrecks.boom(p.x, p.y, p.z, 10, false); G.wrecks.debris(p.x, p.y + 1, p.z, 16, this.color, 9); if (!(wl > ground(p.x, p.z) + .5)) G.wrecks.hulk('heli', p.x, p.y, p.z, this.yaw, 3); this.ondown?.();
  }
  /** Climbs away. */
  leave(dt) { if (!this.on) return; if (this.dead) return this.fall(dt); this.v.y += 5 * dt; this.p.addScaledVector(this.v, dt); this.place(); this.top.rotation.y += dt * 34; this.beam.visible = false; if ((this.away += dt) > 9) this.hide(); }
}
