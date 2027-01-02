// Gun models, grenades, bullet marks and the ammunition rivals leave behind.
import * as THREE from 'three';
import { ground, waterLevel } from './world.js';
import { Geo, pushOut } from './geo.js';
import { solidTint } from './tiles.js';
import { made } from './models.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1) => (Math.random() - .5) * 2 * a, ST = '#2b2e33', DK = '#17181b', LT = '#4b5057', WD = '#5a3a22', PL = '#22252a';
// ---------- models: the grip is at the origin and the barrel points along +z
export function pistol() {
  const g = new Geo(); g.gloss = 1; g.box(0, .024, .07, .03, .05, .225, ST); g.box(0, .062, .07, .026, .012, .22, LT); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) g.box(s * .0155, .03, -.025 + i * .009, .002, .036, .004, DK); g.box(.0155, .048, .085, .002, .016, .045, DK);
  g.box(0, .0, .085, .026, .026, .17, PL); g.bar([0, -.005, -.02], [0, -.105, -.045], .019, '#3b2418', 8, .021); g.bar([0, -.105, -.045], [0, -.116, -.047], .024, DK, 8); g.bar([0, -.03, .02], [0, -.034, .06], .004, DK, 5); g.bar([0, -.034, .06], [0, .0, .075], .004, DK, 5); g.bar([0, -.004, .036], [0, -.028, .042], .004, LT, 5);
  g.bar([0, .045, .18], [0, .045, .2], .011, '#0c0c0d', 8); g.box(0, .074, -.025, .02, .008, .008, DK); g.box(0, .074, .172, .005, .009, .008, '#e9e4d6'); return g;
}
export function rifle() {
  const g = new Geo(); g.gloss = 1; g.box(0, -.075, -.27, .036, .1, .2, WD); g.box(0, -.078, -.375, .038, .108, .02, DK); g.box(0, .024, -.25, .032, .02, .14, '#6b4a2c'); g.box(0, -.03, -.12, .036, .06, .16, WD); g.box(0, -.1, -.01, .032, .12, .05, '#3b2418'); g.box(0, .0, .1, .042, .062, .32, ST); g.box(0, -.022, .3, .04, .04, .24, WD);
  g.bar([0, .045, .2], [0, .045, .82], .012, '#1d1f23', 8); g.bar([0, .045, .82], [0, .045, .9], .019, '#0c0c0d', 8); g.box(0, -.07, .11, .026, .08, .06, '#1a1b1e'); g.bar([.02, .035, -.02], [.062, .02, -.03], .006, LT, 6); g.ball(.066, .018, -.031, .011, .011, .011, DK, 7);
  g.bar([0, .112, -.02], [0, .112, .24], .021, DK, 10); g.bar([0, .112, .24], [0, .112, .3], .03, DK, 10); g.bar([0, .112, -.07], [0, .112, -.02], .026, DK, 10); g.bar([0, .13, .1], [0, .15, .1], .012, DK, 8); for (const z of [.04, .18]) g.box(0, .055, z, .016, .05, .02, ST); for (const s of [-1, 1]) g.bar([s * .012, .02, .4], [s * .05, 0, .62], .007, ST, 5); return g;
}
export function shotgun() {
  const g = new Geo(); g.gloss = 1; g.box(0, -.07, -.27, .036, .1, .22, WD); g.box(0, -.073, -.385, .038, .106, .018, DK); g.box(0, -.035, -.12, .036, .062, .14, WD); g.bar([0, -.02, -.03], [0, -.1, -.06], .02, WD, 8); g.box(0, .0, .06, .042, .07, .24, ST); g.box(.0215, .03, .07, .002, .026, .08, '#0c0c0d');
  g.bar([0, .045, .16], [0, .045, .72], .0135, '#1d1f23', 10); g.bar([0, .01, .16], [0, .01, .6], .0125, '#26282c', 10); g.bar([0, .01, .6], [0, .01, .615], .016, LT, 10); g.bar([0, .01, .27], [0, .01, .46], .024, '#6b4a2c', 10); for (let i = 0; i < 7; i++) g.bar([0, .01, .285 + i * .025], [0, .01, .293 + i * .025], .0252, '#4b3020', 10); g.ball(0, .063, .71, .004, .004, .004, '#e9b44a', 6); g.bar([0, -.03, .0], [0, -.05, .05], .004, DK, 5); return g;
}
export function carbine() {
  const g = new Geo(); g.gloss = 1; g.box(0, -.035, -.3, .036, .11, .05, PL, { taper: .9 }); g.box(0, .005, -.24, .034, .05, .12, PL); g.bar([0, .03, -.2], [0, .03, -.06], .015, ST, 8); g.bar([0, -.01, -.02], [0, -.105, -.055], .019, PL, 8); g.box(0, .0, .07, .036, .055, .22, ST); g.box(0, .055, .07, .032, .03, .24, ST); g.box(.0185, .045, .09, .002, .02, .07, '#0c0c0d');
  g.box(0, -.09, .115, .024, .1, .05, DK); g.box(0, -.15, .125, .024, .08, .048, DK); for (let i = 0; i < 4; i++) g.box(0, -.145 + i * .03, .143, .026, .006, .012, ST); g.box(0, .018, .31, .044, .058, .24, PL); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.box(s * .0225, .038, .22 + i * .044, .002, .014, .026, '#0c0c0d'); g.box(0, .078, .2, .018, .01, .42, DK); for (let i = 0; i < 12; i++) g.box(0, .088, .02 + i * .033, .02, .005, .014, ST);
  g.bar([0, .05, .43], [0, .05, .57], .0105, '#1d1f23', 8); g.bar([0, .05, .57], [0, .05, .62], .0155, '#0c0c0d', 8); g.box(0, .095, .12, .03, .035, .05, DK); g.bar([0, .128, .09], [0, .128, .15], .019, DK, 12); g.bar([0, .128, .149], [0, .128, .151], .015, '#5a1c18', 12); g.bar([0, -.03, .3], [0, -.095, .29], .014, PL, 8); return g;
}
export function bomb() { const g = new Geo(); g.gloss = 1; g.ball(0, 0, 0, .034, .042, .034, '#4a5634', 12); for (let i = 0; i < 3; i++) g.bar([0, -.018 + i * .016, 0], [0, -.014 + i * .016, 0], .036, '#3a4429', 12); g.bar([0, .036, 0], [0, .062, 0], .013, '#8a8f94', 8); g.bar([.012, .062, 0], [.036, .0, 0], .005, '#9aa0a5', 5); for (let i = 0; i < 8; i++) { const a = i * .785, b = a + .785; g.bar([-.026 + Math.cos(a) * .012, .055 + Math.sin(a) * .012, 0], [-.026 + Math.cos(b) * .012, .055 + Math.sin(b) * .012, 0], .002, '#d5dade', 4); } return g; }
function ammoBox() { const g = new Geo(); g.box(0, 0, 0, .34, .2, .18, '#4a5634'); g.box(0, .2, 0, .36, .03, .2, '#3a4429'); g.box(0, .07, .092, .2, .06, .004, '#e9b44a'); g.bar([-.07, .235, 0], [.07, .235, 0], .01, '#9aa0a5', 6); return g; }

/** Holes and scorch marks that stay for a while. */
class Marks {
  constructor(scene, n) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#000f'); g.addColorStop(.3, '#0a0806f0'); g.addColorStop(.45, '#5a544caa'); g.addColorStop(1, '#5a544c00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.n = n; this.k = 0; this.used = 0; this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), n); this.m.count = 0; this.m.frustumCulled = false; scene.add(this.m); this.o = new THREE.Object3D(); this.t = V();
  }
  add(x, y, z, nx, ny, nz, s) { const o = this.o; o.position.set(x + nx * .012, y + ny * .012, z + nz * .012); o.up.set(0, Math.abs(ny) > .9 ? 0 : 1, Math.abs(ny) > .9 ? 1 : 0); o.lookAt(this.t.set(nx, ny, nz).add(o.position)); o.scale.setScalar(s); o.updateMatrix(); this.m.setMatrixAt(this.k, o.matrix); this.k = (this.k + 1) % this.n; this.used = Math.min(this.n, this.used + 1); this.m.count = this.used; this.m.instanceMatrix.needsUpdate = true; }
  clear() { this.k = this.used = this.m.count = 0; }
}
const GRAV = 11;
export class Arms {
  constructor(scene, game, low) {
    this.g = game; this.scene = scene; this.live = []; this.drops = []; this.marks = new Marks(scene, low ? 30 : 90); this.bg = made('bomb').make(); this.dg = ammoBox().make(); this.N = 46; const L = new THREE.BufferGeometry(); L.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.N * 3), 3));
    this.line = new THREE.Points(L, new THREE.PointsMaterial({ color: '#ffe2a0', size: .09, transparent: true, opacity: .85, depthWrite: false, fog: false })); this.ring = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: .7, depthWrite: false, side: THREE.DoubleSide, fog: false })); for (const m of [this.line, this.ring]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
  }
  /** One small step of flight. Returns true when it touched something. */
  step(p, v, dt) {
    v.y -= GRAV * dt; p.addScaledVector(v, dt); let hit = false; const q = { x: p.x, y: p.y - .75, z: p.z }; if (pushOut(q, .07, .85)) { const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, s = (v.x * dx + v.z * dz) / l; if (s < 0) { v.x -= dx / l * s * 1.4; v.z -= dz / l * s * 1.4; } p.x = q.x; p.z = q.z; hit = true; } const f = this.g.hero.floor(p.x, p.z, p.y + .1) + .04; if (p.y < f) { p.y = f; if (v.y < 0) v.y *= -.34; if (Math.abs(v.y) < .7) v.y = 0; v.x *= .62; v.z *= .62; hit = true; } return hit;
  }
  /** Shows where a throw would land. */
  aim(p, v) { const P = this.line.geometry.attributes.position, a = V().copy(p), b = V().copy(v); let end = false; for (let i = 0; i < this.N; i++) { P.setXYZ(i, a.x, a.y, a.z); if (!end) for (let k = 0; k < 2 && !end; k++) end = this.step(a, b, .03); } P.needsUpdate = true; this.line.visible = this.ring.visible = true; this.ring.position.copy(a); this.ring.position.y += .06; this.ring.scale.setScalar(1 + Math.sin(this.g.time * 8) * .08); }
  calm() { this.line.visible = this.ring.visible = false; }
  throw(p, v, mine, fuse = 2.5) { const m = new THREE.Mesh(this.bg, solidTint); m.castShadow = true; m.scale.setScalar(1.35); m.position.copy(p); this.scene.add(m); this.live.push({ m, p: V().copy(p), v: V().copy(v), t: fuse, mine, w: rnd(9) }); this.g.snd.swish(); }
  /** A rival's throw, timed to land at your feet. */
  lob(a, b) { const T = 1.1, v = V((b.x - a.x) / T + rnd(.8), (b.y - a.y) / T + GRAV * T / 2, (b.z - a.z) / T + rnd(.8)); this.throw(a, v, false, 2.7); const t = this.g.time; if (t - (this.warn || -9) > 6) { this.warn = t; this.g.ui.toast('Grenade!', 'Run, or get behind a wall', 1.7); } }
  /** What a beaten gunman was carrying. */
  drop(p) { if (this.drops.length > 11) this.take(this.drops[0]); const m = new THREE.Mesh(this.dg, solidTint); m.castShadow = true; m.position.set(p.x + rnd(.5), 0, p.z + rnd(.5)); m.position.y = this.g.hero.floor(m.position.x, m.position.z, p.y + .5) + .01; m.rotation.y = Math.random() * 6; this.scene.add(m); this.drops.push({ m, t: 75 }); }
  take(d) { this.scene.remove(d.m); this.drops = this.drops.filter(q => q !== d); }
  reset() { for (const b of this.live) this.scene.remove(b.m); this.live = []; for (const d of this.drops) this.scene.remove(d.m); this.drops = []; this.marks.clear(); this.calm(); }
  update(dt) {
    if (!dt) return; const G = this.g, h = G.hero, F = G.fx;
    for (const b of [...this.live]) {
      const n = Math.max(1, Math.ceil(dt / .012)); let hit = false; const v0 = b.v.length(); for (let i = 0; i < n; i++) hit = this.step(b.p, b.v, dt / n) || hit; if (hit && v0 > 2.5) { const d = b.p.distanceTo(h.pos); if (d < 40) G.snd.tone(1500 + Math.random() * 500, 0, .07, .12 * (1 - d / 40), 'triangle'); } const wl = waterLevel(b.p.x, b.p.z); if (b.p.y < wl) { if (!b.wet) { b.wet = true; F.splash(b.p.x, wl, b.p.z, 10, .7); } b.v.multiplyScalar(Math.exp(-3 * dt)); }
      b.m.position.copy(b.p); b.m.rotation.x += b.v.length() * dt * 3; b.m.rotation.z += b.w * dt * Math.min(1, b.v.length()); if (Math.random() < dt * 20) F.one(0, b.p.x, b.p.y + .08, b.p.z, 0, .4, 0, .5, .03, .16, '#c9c8c4', .4, -.2, 1); if (!b.mine) { b.bl = (b.bl || 0) - dt; if (b.bl < 0) { b.bl = .28; F.one(1, b.p.x, b.p.y + .1, b.p.z, 0, 0, 0, .3, .2, 1.7, '#ff3b2a', .9); } } if ((b.t -= dt) > 0) continue;
      this.scene.remove(b.m); this.live = this.live.filter(q => q !== b); const deep = wl - b.p.y > .6; if (deep) { F.splash(b.p.x, wl, b.p.z, 60, 3.2); G.snd.boom(.35); if (Math.hypot(b.p.x - h.pos.x, b.p.z - h.pos.z) < 5) G.hurt(25, 0, 0, true); } else G.wrecks.boom(b.p.x, b.p.y, b.p.z, 8, b.mine);
    }
    for (const d of [...this.drops]) { const p = d.m.position; if ((d.t -= dt) < 0) { this.take(d); continue; } if (Math.random() < dt * 1.5) F.spark(p.x, p.y + .3, p.z); if (!(G.ko > 0) && Math.hypot(p.x - h.pos.x, p.z - h.pos.z) < 1.5 && Math.abs(p.y - h.pos.y) < 1.8) { this.take(d); G.gear.found(); } }
  }
}
