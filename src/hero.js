// John and Mary: the skinned models, how they move (walk, run, jump, swim, fly) and their woven cape.
import * as THREE from 'three';
import { gz, ground, waterLevel, dress, U } from './world.js';
import { floorAt, pushOut } from './geo.js';

const Q = () => new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// hip bend, knee bend and foot lift in degrees at every tenth of a stride, from heel strike
export const WALK = [[29, 25, 16, 6, -3, -10, -2, 15, 28, 32], [4, 17, 15, 8, 5, 11, 36, 60, 45, 12], [0, -5, 3, 7, 10, 4, -18, -6, 1, 2]], RUN = [[38, 31, 14, -2, -12, -4, 17, 40, 52, 47], [14, 38, 41, 24, 16, 42, 84, 102, 72, 28], [4, 18, 22, 6, -20, -22, -8, 0, 4, 6]];
export const gait = (A, u) => { const x = (u - Math.floor(u)) * 10, i = Math.floor(x), f = x - i, q = n => A[(i + n + 10) % 10], a = q(-1), b = q(0), c = q(1), d = q(2); return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
const q0 = Q();
/** Each finger joint's turn in a closed fist. */
export const fists = m => Object.entries(m.fist).map(([n, q]) => [n, new THREE.Quaternion(...q), n.endsWith('L')]);
const once = {};
const load = (k, f) => once[k] ||= f().catch(e => { delete once[k]; throw e; });
/** Fetches a body once: hero (John), girl (Mary) or the townspeople. */
export const loadBody = f => load(f, async () => {
  const [buf, m] = await Promise.all([gz(f + '.bin'), fetch(import.meta.env.BASE_URL + `data/${f}.json`).then(r => r.json())]); let o = 0; const take = (T, n) => { const a = new T(buf, o, n); o += a.byteLength; return a; };
  const g = new THREE.BufferGeometry(), A = (n, a, k, nz) => g.setAttribute(n, new THREE.BufferAttribute(a, k, nz)); A('position', take(Float32Array, m.v * 3), 3); g.setIndex(new THREE.BufferAttribute(take(Uint32Array, m.t * 3), 1)); A('normal', take(Int8Array, m.v * 3), 3, true); A('color', take(Uint8Array, m.v * 3), 3, true); A('skinIndex', take(Uint8Array, m.v * 4), 4); A('skinWeight', take(Uint8Array, m.v * 4), 4, true); A('uv', take(m.v % 2 && o % 2 ? Uint8Array : Uint16Array, m.v * 2), 2, true); return { g, m };
});
export const loadSkin = f => load(f + '.webp', async () => { const t = await new THREE.TextureLoader().loadAsync(import.meta.env.BASE_URL + `data/${f}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; });
export class Hero {
  body(who) { const f = who === 'girl' ? 'girl' : 'hero'; return Promise.all([loadBody(f), loadSkin(f)]).then(([b, tx]) => ({ ...b, tx })); }
  async wear(who) { const { g, m, tx } = await this.body(who); this.fist = fists(m); this.mesh.geometry = g; this.mesh.material.map = tx; this.cm.material.color.set(who === 'girl' ? '#ffb9a2' : '#ffffff'); this.root.scale.setScalar(who === 'girl' ? .955 : 1); }
  async load(scene, who) {
    const { g, m, tx } = await this.body(who);
    this.fist = fists(m); const bones = [], b = this.b = {}; for (const [n, p, x, y, z] of m.bones) { const q = new THREE.Bone(); q.name = n; q.position.set(x, y, z); bones.push(q); b[n] = q; if (p >= 0) bones[p].add(q); }
    const mat = dress(new THREE.MeshStandardMaterial({ map: tx, vertexColors: true, roughness: .72 }), null, s => s.replace('#include <opaque_fragment>', '{ vec3 vd=normalize(vViewPosition); float rim=pow(1.-max(0.,dot(normal,vd)),3.); outgoingLight+=uHaze*rim*.09; }\n#include <opaque_fragment>'));
    const s = this.mesh = new THREE.SkinnedMesh(g, mat); s.add(bones[0]); s.updateMatrixWorld(true); s.bind(new THREE.Skeleton(bones)); s.castShadow = s.receiveShadow = true; s.frustumCulled = false;
    this.root = new THREE.Group(); this.piv = new THREE.Group(); this.piv.position.y = .95; s.position.y = -.95; this.root.add(this.piv); this.piv.add(s); scene.add(this.root); this.scene = scene; this.hipY = b.hips.position.y;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.mode = 'walk'; this.yaw = 0; this.pitch = 0; this.roll = 0; this.ph = 0; this.grounded = true; this.boost = 0; this.air = 0; this.landT = 0; this.stat = { flown: 0, walked: 0 };
    this.tq = {}; for (const n in b) this.tq[n] = Q(); this.hL = Q().setFromAxisAngle(Z, -Math.PI / 4); this.hR = Q().setFromAxisAngle(Z, Math.PI / 4); this.cape();
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false })); scene.add(this.blob);
  }
  place(x, y, z, yaw, mode = 'walk') { this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.yaw = yaw; this.mode = mode; this.boost = 0; this.grounded = mode === 'walk'; this.capeReset = true; }
  floor(x, z, y) { return Math.max(ground(x, z), floorAt(x, z, y), this.road ? this.road(x, z, y) : -1e9); }
  /** i: x,y move -1..1, up, down, fast, jump (pressed now), toggle; yaw,pitch of the camera */
  move(dt, i, cy, cp) {
    const p = this.pos, v = this.vel, mag = Math.min(1, Math.hypot(i.x, i.y)), fx = -Math.sin(cy), fz = -Math.cos(cy), rx = -fz, rz = fx; let ev = null; this.act = mag;
    if (i.toggle) { if (this.mode === 'fly') { this.mode = 'walk'; this.grounded = false; } else { this.takeoff(); ev = 'fly'; } }
    if (this.mode === 'fly') {
      this.air += dt; this.boost = i.fast && mag > .3 ? Math.min(1, this.boost + dt / 5) : Math.max(0, this.boost - dt * 1.5); const sp = i.fast ? 80 + 240 * this.boost * this.boost : 24;
      const c = Math.cos(cp), s = Math.sin(cp), tx = (fx * c * i.y + rx * i.x) * sp, tz = (fz * c * i.y + rz * i.x) * sp, ty = s * i.y * sp + ((i.up ? 1 : 0) - (i.down ? 1 : 0)) * (i.fast ? 45 : 16), k = mag > .05 ? 2.6 : 2.2;
      v.x = damp(v.x, tx, k, dt); v.y = damp(v.y, ty, k * 1.2, dt); v.z = damp(v.z, tz, k, dt); const n = Math.min(8, Math.max(1, Math.ceil(v.length() * dt / 1.2)));
      for (let q = 0; q < n; q++) { p.addScaledVector(v, dt / n); if (pushOut(p, .5)) { v.x *= .6; v.z *= .6; } const wl = waterLevel(p.x, p.z), f = this.floor(p.x, p.z, p.y), g = Math.max(f, wl > -50 ? wl + .35 : -99); if (p.y < g) { p.y = g; if (f >= wl && this.air > .5 && (i.down || v.length() < 12)) { this.mode = 'walk'; this.grounded = true; this.landT = .45; v.y = 0; ev = 'land'; break; } if (v.y < 0) v.y = 0; } }
      if (p.y > 3500) { p.y = 3500; v.y = Math.min(0, v.y); } this.stat.flown += v.length() * dt;
    } else {
      const wl = waterLevel(p.x, p.z), gy = ground(p.x, p.z), swim = wl > -50 && p.y < wl - 1.0 && gy < wl - 1.15; if (swim !== (this.mode === 'swim')) this.mode = swim ? 'swim' : 'walk';
      const sp = swim ? (i.fast ? 4 : 2.2) : (i.fast ? 8.5 : 2.6) * (this.quick || 1), k = this.grounded || swim ? 9 : 2, tx = (fx * i.y + rx * i.x) * sp, tz = (fz * i.y + rz * i.x) * sp; let sl = 1;
      if (this.grounded && mag > .1) { const l = Math.hypot(tx, tz) || 1, up = (ground(p.x + tx / l * 1.5, p.z + tz / l * 1.5) - gy) / 1.5; if (up > .5) sl = Math.max(.35, 1.35 - up * .7); }
      v.x = damp(v.x, tx * sl, k, dt); v.z = damp(v.z, tz * sl, k, dt);
      if (swim) { v.y = 0; p.y = damp(p.y, wl - 1.28, 6, dt); this.grounded = false; if (i.jump) { this.takeoff(); ev = 'fly'; } } else v.y -= 15 * dt;
      if (i.jump && !swim) { if (this.grounded) { v.y = 6.4; this.grounded = false; this.jt = 0; ev = 'jump'; } else { this.takeoff(); ev = 'fly'; } }
      const ox = p.x, oz = p.z; p.x += v.x * dt; p.z += v.z * dt; pushOut(p, .32); if (!swim) p.y += v.y * dt; const f = this.floor(p.x, p.z, p.y);
      if (this.mode !== 'fly' && !swim) { if (p.y <= f || this.grounded && v.y <= 0 && p.y < f + .55) { if (!this.grounded && v.y < -7) { this.landT = .4; ev = 'land'; } p.y = f; v.y = 0; this.grounded = true; } else this.grounded = false; }
      this.stat.walked += Math.hypot(p.x - ox, p.z - oz);
    }
    this.agl = p.y - Math.max(this.floor(p.x, p.z, p.y), waterLevel(p.x, p.z)); this.animate(dt, mag, cy); return ev;
  }
  takeoff() { this.mode = 'fly'; this.grounded = false; this.air = 0; this.vel.y = Math.max(this.vel.y, 9); }
  arm(s, swing, out, bend, k = 0) { const q = this.tq['arm' + s], h = s === 'L' ? this.hL : this.hR, sg = s === 'L' ? 1 : -1; q.setFromAxisAngle(Z, out * sg).multiply(q1.setFromAxisAngle(Y, k * sg)).multiply(q1.setFromAxisAngle(X, swing)).multiply(h); this.tq['fore' + s].copy(h).invert().multiply(q1.setFromAxisAngle(X, -bend)).multiply(h); }
  leg(s, swing, knee, out = 0, foot = 0) { (this.la ||= {})[s] = [swing, knee, out, foot]; const sg = s === 'L' ? 1 : -1; this.tq['thigh' + s].setFromAxisAngle(Z, out * sg).multiply(q1.setFromAxisAngle(X, swing)); this.tq['shin' + s].setFromAxisAngle(X, knee); this.tq['foot' + s].setFromAxisAngle(X, foot); }
  /** Bends each leg to the ground under that foot, so slopes, kerbs and stairs carry him properly. */
  plant(dt, h) {
    const on = this.grounded && this.mode === 'walk', S = Math.sin(this.yaw), C = Math.cos(this.yaw), p = this.pos, f = {}, k = 1 - Math.exp(-(h > .3 ? 16 : 11) * dt); this.lift ||= { L: 0, R: 0, d: 0 };
    for (const s of ['L', 'R']) { const [a, b, o] = this.la[s], u = (s === 'L' ? 1 : -1) * (.1 + Math.sin(o) * .8), w = -Math.sin(a) * .42 - Math.sin(a + b) * .42 + .05; f[s] = on && Math.abs(o) < .5 && b < 1.3 ? Math.max(-.42, Math.min(.45, this.floor(p.x + C * u + S * w, p.z - S * u + C * w, p.y) - p.y)) : 0; }
    const d = h > .3 ? Math.min(0, Math.max(f.L, f.R)) : Math.min(0, f.L, f.R); this.lift.d += (d - this.lift.d) * k; const slope = on ? Math.atan2(this.floor(p.x + S * .22, p.z + C * .22, p.y) - this.floor(p.x - S * .18, p.z - C * .18, p.y), .4) : 0; this.slope = (this.slope || 0) + (Math.max(-.6, Math.min(.6, slope)) - (this.slope || 0)) * k;
    for (const s of ['L', 'R']) { this.lift[s] += (f[s] - this.lift[s]) * k; const e = Math.max(0, this.lift[s] - this.lift.d); if (e < .004 && Math.abs(this.slope) < .02) continue; const [a, b, o, t] = this.la[s], c = Math.acos(Math.max(.35, Math.min(1, Math.cos(b / 2) - e / .86))) * 2 - b, L = this.la[s]; this.leg(s, a - c / 2, b + c, o, t - c / 2 - this.slope); this.la[s] = L; }
    return this.lift.d;
  }
  /** 0 is an open hand, 1.5 a fist. */
grip(l, r = l) { for (const [n, q, left] of this.fist) this.tq[n].slerpQuaternions(q0, q, (left ? l : r) / 1.5); }
  tor(n, x, y = 0, z = 0) { this.tq[n].setFromEuler(e1.set(x, y, z)); }
  animate(dt, mag, cy) {
    const v = this.vel, h = Math.hypot(v.x, v.z), sp = v.length(), t = U.uTime.value, br = Math.sin(t * 1.7) * .02; let pitch = 0, roll = 0, k = 11, dy = 0, want = this.yaw;
    if (this.mode === 'drive') want = this.yaw; else if (this.mode === 'fly' ? h > 2 : h > .25) want = Math.atan2(v.x, v.z); else if (this.mode === 'fly') want = cy + Math.PI; if (this.aimT > 0 && this.mode === 'walk') want = this.face ?? cy + Math.PI; const d = wrap(want - this.yaw), turn = d * (1 - Math.exp(-(this.mode === 'fly' ? 4 : 10) * dt)); this.yaw = wrap(this.yaw + turn); this.tr = damp(this.tr || 0, turn / Math.max(dt, .001), 5, dt);
    this.tor('handL', 0); this.tor('handR', 0); const grip = this.mode === 'drive' ? this.aimT > 0 ? 1.1 : 1.15 : this.mode === 'fly' && sp > 45 ? 1.45 : this.mode === 'swim' ? .05 : h > 4 ? 1 : .32; this.grip(grip);
    if (this.mode === 'fly') {
      const f = Math.min(1, Math.max(0, (h - 3) / 16)), up = Math.atan2(v.y, Math.max(h, .01)); pitch = f > .05 ? lerp(.12, 1.42 - up * .85, f) : .04; roll = Math.max(-.9, Math.min(.9, -this.tr * .55 * f)); k = 6; const w = Math.sin(t * 2.1) * .06, fast = Math.min(1, Math.max(0, (sp - 45) / 40));
      this.tor('spine', -.04 * f + br); this.tor('chest', -.12 * f); this.tor('neck', -.42 * f); this.tor('head', -.42 * f + .08 * (1 - f));
      if (f < .3) { this.arm('L', -.18 + w, .42 + w, .35); this.arm('R', -.12 - w, .42 + w, .3); this.leg('L', -.32 + w, .62, .04, .5); this.leg('R', .04 - w, .22, .05, .55); dy = Math.sin(t * 1.9) * .06; }
      else { this.arm('R', lerp(-2.9, -3.05, fast), .06, .06); this.arm('L', lerp(.18, .12, fast), lerp(.5, .16, fast), .12); this.leg('L', .06 + w * .6, .1, .03, .95); this.leg('R', -.08 - w * .6, .34 * (1 - fast) + .06, .02, .95); this.tor('chest', -.12, -.16, 0); }
    } else if (this.mode === 'swim') {
      this.ph += dt * (2 + h * 1.6); const p = this.ph, m = h > .4 ? 1 : 0; pitch = m ? 1.2 : .15; dy = m ? .28 : 0; k = 7; this.tor('neck', -.5 * m); this.tor('head', -.45 * m); this.tor('spine', 0, Math.sin(p) * .12); this.tor('chest', 0, Math.sin(p) * .2);
      if (m) { this.arm('L', -((p % 6.283 + 6.283) % 6.283), .22, .35); this.arm('R', -(((p + 3.14) % 6.283 + 6.283) % 6.283), .22, .35); k = 14; } else { this.arm('L', -.6 + Math.sin(t * 3) * .25, .9, .5); this.arm('R', -.6 - Math.sin(t * 3) * .25, .9, .5); } const a = Math.sin(p * 3) * .28; this.leg('L', a, .2, .05, .8); this.leg('R', -a, .2, .05, .8);
    } else if (this.mode === 'drive') {
      const c = this.ride.cur, s = c.st; k = 14; const kam = c.kind === 'motor' && !(this.aimT > 0) ? c.stand ? 2 : c.flat ? 1 : 0 : 0; this.back = damp(this.back || 0, kam === 1 ? -.42 : kam === 2 ? -.1 : 0, 7, dt);
      if (kam === 1) { pitch = 1.36; dy = .1; k = 8; this.arm('L', -1.62 - s * .3, .2, .5); this.arm('R', -1.62 + s * .3, .2, .5); const w = Math.sin(t * 9) * .05; this.leg('L', .1 + w, .06, .1, .9); this.leg('R', .1 - w, .06, .1, .9); this.tor('spine', -.08); this.tor('chest', -.1); this.tor('neck', -.55, s * .3); this.tor('head', -.5, s * .3); }
      else if (kam === 2) { const w = Math.sin(t * 2.6) * .1; pitch = .04; dy = .8; roll = -s * .5 + w * .4; k = 8; this.arm('L', -.15, 1.42 + w, .12); this.arm('R', -.15, 1.42 - w, .12); this.leg('L', -.42, .5, .06, -.08); this.leg('R', .06, .42, .06, -.4); this.tor('spine', .06, 0, w * .5); this.tor('chest', .02, s * .3); this.tor('neck', 0, s * .4); this.tor('head', 0, s * .3); }
      else if (c.kind === 'motor') { pitch = .2; this.arm('L', -.92 - s * .35, .2, .34); this.arm('R', -.92 + s * .35, .2, .34); this.leg('L', -1.12, 1.32, .2, .1); this.leg('R', -1.12, 1.32, .2, .1); this.tor('spine', .12); this.tor('chest', .08); this.tor('neck', -.16, s * .5); this.tor('head', -.18, s * .5); }
      else if (c.kind === 'beast') { const w = Math.sin(c.a.ph * 2), g = Math.min(1, Math.abs(c.v) / 5); k = 10; pitch = .05 + g * .16; dy = w * (.02 + g * .05); const o = c.wide; this.arm('L', -.78 - g * .2, .08, .62, .25); this.arm('R', -.78 - g * .2, .08, .62, .25); this.leg('L', -.92, 1.02, o, .15); this.leg('R', -.92, 1.02, o, .15); this.tor('spine', .06 + w * .03, 0, Math.sin(c.a.ph) * .05); this.tor('chest', .04); this.tor('neck', -.06, s * .5); this.tor('head', -.04, s * .5); }
      else if (c.kind === 'bike') { const q = c.spin * .42; pitch = .16; this.arm('L', -.86 - s * .3, .14, .22); this.arm('R', -.86 + s * .3, .14, .22); for (const [e, o] of [['L', Math.PI], ['R', 0]]) { const u = Math.cos(q + o), w = Math.sin(q + o); this.leg(e, -.86 + u * -.36 - w * .12 + .06, 1.0 - u * -.5 + w * .1, .05, .1); } this.tor('spine', .14); this.tor('chest', .08); this.tor('neck', -.16, s * .5); this.tor('head', -.16, s * .5); }
      else { pitch = -.06; this.arm('L', -1.02 - s * .5, .04, .62); this.arm('R', -1.02 + s * .5, .04, .62); this.leg('L', -1.36, 1.12, .1, .1); this.leg('R', -1.36, 1.12, .02, .1); this.tor('spine', .03 + br); this.tor('chest', .03); this.tor('neck', 0, s * .5); this.tor('head', .02, s * .5); }
    } else if (!this.grounded) { this.arm('L', -.7, .75, .7); this.arm('R', .4, .75, .7); this.leg('L', -.85, 1.1, .05, .4); this.leg('R', .1, .5, .05, .5); this.tor('spine', .08); this.tor('chest', .05); this.tor('neck', 0); this.tor('head', .05); }
    else if (h > .3) {
      // joint angles of a real walk and run over one stride, feet kept on the ground
      const r = Math.min(1, Math.max(0, (h - 2.6) / 3.2)); this.ph += dt * h / lerp(1.5, 2.9, r) * 6.283; const u = this.ph / 6.2832, G = (n, o) => lerp(gait(WALK[n], u + o), gait(RUN[n], u + o), r) * Math.PI / 180, hl = G(0, 0), hr = G(0, .5), kl = G(1, 0), kr = G(1, .5), S = Math.cos(this.ph), S2 = Math.cos(this.ph * 2); k = 38; pitch = lerp(.03, .17, r); roll = -this.tr * .05 * (1 + r);
      this.leg('L', -hl - pitch * .4, kl, .02, -G(2, 0)); this.leg('R', -hr - pitch * .4, kr, .02, -G(2, .5)); const len = (a, c) => .43 * Math.cos(a) + .43 * Math.cos(a - c); dy = Math.max(len(hl, kl), len(hr, kr)) - .86 + r * .045 * (1 - Math.cos(this.ph * 2 - 1.2)) * .5;
      const aw = lerp(.42, .85, r); this.arm('L', S * aw + lerp(.02, .12, r), lerp(.1, .17, r), lerp(.3 - S * .16, 1.55 - S * .2, r), lerp(0, .22, r)); this.arm('R', -S * aw + lerp(.02, .12, r), lerp(.1, .17, r), lerp(.3 + S * .16, 1.55 + S * .2, r), lerp(0, .22, r));
      this.tor('hips', 0, -S * lerp(.09, .13, r), Math.sin(this.ph) * lerp(.045, .03, r)); this.tor('spine', .02 + S2 * .012, S * lerp(.08, .14, r), -Math.sin(this.ph) * .035); this.tor('chest', .02, S * lerp(.09, .17, r), -Math.sin(this.ph) * .02); this.tor('neck', -.03 - r * .07, -S * lerp(.04, .1, r)); this.tor('head', -.02 - r * .07, -S * lerp(.03, .08, r));
    } else { const g = Math.tanh(Math.sin(t * .45) * 3), w = g * .045, eL = Math.max(0, -g), eR = Math.max(0, g); this.arm('L', .03 + br, .1 + .02 * g, .22); this.arm('R', .03 - br, .1 - .02 * g, .24); this.leg('L', -.03 - .1 * eL, .05 + .2 * eL, .05 - w, -.04 * eL); this.leg('R', -.03 - .1 * eR, .05 + .2 * eR, .05 + w, -.04 * eR); this.tor('hips', 0, .05 * g, w); this.tor('spine', br, 0, -w); this.tor('chest', br * 1.5, 0, 0); this.tor('neck', 0, Math.sin(t * .37) * .18); this.tor('head', .02, Math.sin(t * .37) * .2); }
    if (this.mode !== 'walk' || !this.grounded) this.tor('hips', 0);
    if (this.landT > 0) { this.landT -= dt; const s = Math.sin(Math.max(0, this.landT) / .45 * Math.PI); dy -= .22 * s; this.leg('L', -.95 * s, 1.55 * s, .08, -.6 * s); this.leg('R', -.75 * s, 1.35 * s, .08, -.6 * s); this.arm('L', -.3 * s, .11 + .7 * s, .2 + .4 * s); this.arm('R', -.3 * s, .11 + .7 * s, .2 + .4 * s); this.tor('spine', .3 * s); }
    this.pdy = 0; if (this.pose) k = this.pose(k, h); if (this.flinch > .02) { const e = this.flinch; this.flinch *= Math.exp(-6 * dt); this.tor('spine', -.3 * e, .25 * e); this.tor('neck', -.3 * e, .3 * e); k = Math.max(k, 24); } if (this.down) { this.leg('L', -1.5, 1.6, .12); this.leg('R', -.2, 1.9, .1, .6); this.pdy = -.44; this.arm('L', -.7, .25, .3); this.arm('R', -.6, .1, 1.1, .4); this.tor('spine', .45); this.tor('chest', .3); this.tor('neck', .3); this.tor('head', .2); k = 12; } else this.pdy += this.plant(dt, h); const f = 1 - Math.exp(-k * dt); for (const n in this.b) this.b[n].quaternion.slerp(this.tq[n], f);
    this.pitch = damp(this.pitch, pitch, 5, dt); this.roll = damp(this.roll, roll, 5, dt); this.dy = damp(this.dy || 0, dy + this.pdy, h > .3 && this.grounded ? 30 : 14, dt); this.root.position.copy(this.pos); this.root.rotation.set(0, this.yaw, 0); if (this.mode === 'drive') this.ride.sit(this.root); this.piv.rotation.set(this.pitch, 0, this.roll); this.piv.position.y = .95 + this.dy; this.piv.position.z = this.mode === 'drive' ? this.back || 0 : 0; this.root.updateMatrixWorld(true); this.simCape(dt);
    const g = Math.max(this.pos.y - this.agl, -99), sh = Math.max(0, 1 - this.agl / 14); this.blob.visible = this.fake && sh > .02 && this.mode !== 'swim' && this.mode !== 'drive'; this.blob.position.set(this.pos.x, g + .06, this.pos.z); this.blob.scale.setScalar(.38 + this.agl * .05); this.blob.material.opacity = .3 * sh;
  }
  cape() {
    const C = this.C = 11, R = this.R = 13, g = new THREE.PlaneGeometry(1, 1, C - 1, R - 1), cv = document.createElement('canvas'); cv.width = 512; cv.height = 768; const c = cv.getContext('2d'), P = ['#5b2a86', '#f2e3c2', '#d99a26', '#5b2a86', '#2f7f6d']; // banig: diagonal diamonds of dyed strips
    c.fillStyle = '#5b2a86'; c.fillRect(0, 0, 512, 768); const s = 16; for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) { const a = Math.abs(((x + y) % 16) - 8), b = Math.abs(((x - y + 64) % 16) - 8), m = Math.max(a, b); c.fillStyle = m > 7 ? P[2] : m > 5 ? P[0] : m > 4 ? P[1] : m > 2 ? '#75409f' : m > 1 ? P[4] : P[2]; c.fillRect(x * s, y * s, s, s); c.fillStyle = (x + y) % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.09)'; c.fillRect(x * s, y * s, s, s); c.fillStyle = 'rgba(0,0,0,.18)'; if ((x + y) % 2) c.fillRect(x * s, y * s + s - 2, s, 2); else c.fillRect(x * s + s - 2, y * s, 2, s); }
    c.fillStyle = '#d99a26'; c.fillRect(0, 0, 10, 768); c.fillRect(502, 0, 10, 768); c.fillRect(0, 742, 512, 26); c.fillStyle = '#3a1b57'; for (let x = 0; x < 512; x += 16) c.fillRect(x, 748, 8, 20);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = this.cm = new THREE.Mesh(g, dress(new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }))); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.scene.add(m); this.cp = Array.from({ length: C * R }, () => ({ p: new THREE.Vector3(), o: new THREE.Vector3() })); this.capeReset = true;
  }
  simCape(dt) {
    const { C, R, cp } = this, v = this.vel, ch = this.b.chest, V = v1, W = v2, len = .93, sl = len / (R - 1), wid = r => lerp(.27, .66, Math.pow(r / (R - 1), .75)) / (C - 1), inv = this.pos, S = this.sph ||= Array.from({ length: 9 }, () => new THREE.Vector4());
    const sp = (i, b, x, y, z, r) => { V.set(x, y, z); this.b[b].localToWorld(V).sub(inv); S[i].set(V.x, V.y, V.z, r); }; sp(0, 'chest', 0, .06, .0, .155); sp(1, 'chest', 0, .13, -.005, .14); sp(2, 'spine', 0, .04, 0, .15); sp(3, 'hips', 0, -.03, 0, .165); sp(4, 'thighL', 0, -.2, 0, .115); sp(5, 'thighR', 0, -.2, 0, .115); sp(6, 'shinL', 0, -.06, -.01, .08); sp(7, 'shinR', 0, -.06, -.01, .08); sp(8, 'head', 0, .1, 0, .135);
    const pin = i => { const u = i / (C - 1) * 2 - 1; V.set(u * .165, .20 - u * u * .012, -.118 + Math.abs(u) ** 3 * .07); return ch.localToWorld(V).sub(inv); };
    if (this.capeReset) { this.capeReset = false; const q = this.root.quaternion; for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) { const a = cp[r * C + i]; a.p.copy(pin(i)); W.set((i - (C - 1) / 2) * (wid(r) - wid(0)), -r * sl, -r * .012).applyQuaternion(q); a.p.add(W); a.o.copy(a.p); } }
    const t = U.uTime.value, sv = v.length(), n = 3, h = Math.min(dt, .034) / n, ws = Math.min(sv, 26) / Math.max(sv, .01); for (let q = 0; q < n; q++) {
      for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) { const a = cp[r * C + i]; if (r === 0) { a.p.copy(pin(i)); a.o.copy(a.p); continue; } const f = r / R, fl = (.5 + Math.min(sv, 40) * .22) * f; W.set(-v.x * ws + .8 + Math.sin(t * 9 + r * .8 + i * .5) * fl, -v.y * ws + Math.sin(t * 11 - r * .95 + i * .7) * fl, -v.z * ws + .4 + Math.cos(t * 8 + r * .9 - i * .6) * fl); V.copy(a.p).sub(a.o).multiplyScalar(.965); a.o.copy(a.p); a.p.add(V); a.p.x += W.x * 2.4 * h * h * 1.6; a.p.y += (W.y * 3.8 - 9.8) * h * h; a.p.z += W.z * 2.4 * h * h * 1.6; }
      for (let it = 0; it < 4; it++) { const lk = (a, b, d, wa) => { V.copy(b.p).sub(a.p); const l = V.length() || 1e-4; V.multiplyScalar((l - d) / l); a.p.addScaledVector(V, wa); b.p.addScaledVector(V, wa - 1); }; for (let r = 1; r < R; r++) for (let i = 0; i < C; i++) { lk(cp[(r - 1) * C + i], cp[r * C + i], sl, r === 1 ? 0 : .5); if (i) lk(cp[r * C + i - 1], cp[r * C + i], wid(r), .5); } for (let r = 1; r < R; r++) for (let i = 0; i < C; i++) { const p = cp[r * C + i].p; for (const s of S) { V.set(p.x - s.x, p.y - s.y, p.z - s.z); const l = V.length(); if (l < s.w && l > 1e-4) p.addScaledVector(V, (s.w - l) / l); } if (p.y + this.agl < .03) p.y = .03 - this.agl; } }
    }
    const P = this.cm.geometry.attributes.position; for (let i = 0; i < cp.length; i++) P.setXYZ(i, cp[i].p.x, cp[i].p.y, cp[i].p.z); P.needsUpdate = true; this.cm.geometry.computeVertexNormals(); this.cm.position.copy(inv);
  }
}
const q1 = Q(), e1 = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
