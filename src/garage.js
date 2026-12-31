// The garage: paint and upgrades for every ride, what they cost, what they change, and the little talyer where you look at them.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RICH } from './world.js';
import { Geo } from './geo.js';
import { solidTint } from './tiles.js';
import { KIND, Ride } from './drive.js';

export const PAINT = [['Original'], ['Red', '#c8281e'], ['Orange', '#e8701a'], ['Gold', '#e6ac1c'], ['Green', '#2c8747'], ['Teal', '#148089'], ['Blue', '#1c50b0'], ['Ube', '#6a32a6'], ['Pink', '#d9528c'], ['Cream', '#f3e6c8'], ['Silver', '#959ca3'], ['Black', '#1b1c20']];
/** What each ride looks like before any paint. */
const FIRST = { motor: '#d4452c', jeepney: '#c22f24', sport: '#d8371f', bike: '#2f8a78', boat: '#fbf6ea', heli: '#1f7a86' };
export const PAINT_COST = 100, UP_COST = [250, 500, 900];
export const RIDES = [['motor', 'Motorcycle'], ['sport', 'Sports car'], ['jeepney', 'Jeepney'], ['bike', 'Bicycle'], ['boat', 'Bangka'], ['heli', 'Helicopter']];
const PART = { engine: ['Engine', 'More speed and faster starts'], brakes: ['Brakes', 'Stops in less road'], grip: ['Tires', 'Holds tighter turns'], body: ['Body', 'Takes more damage'] };
const NAMES = { bike: { engine: ['Gears', 'More speed and faster starts'] }, boat: { grip: ['Rudder', 'Turns more sharply'], body: ['Hull', 'Takes more damage'] }, heli: { engine: ['Rotor', 'Flies faster'], grip: ['Tail rotor', 'Turns more sharply'] } };
/** The upgrades that make sense for this ride. */
export const parts = k => Object.keys(PART).filter(p => !(k === 'heli' && p === 'brakes' || k === 'boat' && p === 'brakes' || k === 'bike' && p === 'body')).map(p => [p, ...(NAMES[k]?.[p] || PART[p])]);
export const swatch = (k, i) => PAINT[i][1] || FIRST[k];

/** Reads a saved garage and drops anything that does not belong in it. */
export function tidyGarage(o) { const out = {}; for (const [k] of RIDES) { const q = o?.[k], own = [...new Set([0, ...(Array.isArray(q?.own) ? q.own : [])])].filter(i => Number.isInteger(i) && i >= 0 && i < PAINT.length), up = {}; for (const [p] of parts(k)) { const v = q?.up?.[p]; up[p] = Number.isInteger(v) ? Math.max(0, Math.min(UP_COST.length, v)) : 0; } out[k] = { c: own.includes(q?.c) ? q.c : 0, own, up }; } return out; }
/** The numbers a ride drives with, at these upgrade levels. */
export function tuned(k, up) { const b = KIND[k], e = up.engine || 0; return { cruise: b.cruise * (1 + e * .035), max: b.max * (1 + e * .055), acc: (b.acc || 0) * (1 + e * .12), brake: (b.brake || 0) * (1 + (up.brakes || 0) * .16), grip: 1 + (up.grip || 0) * (k === 'heli' || k === 'boat' ? .1 : .045), tough: 1 + (up.body || 0) * .35 }; }
/** Puts the saved paint and upgrades on one ride. */
export function fit(ride, q) { Object.assign(ride.s, tuned(ride.kind, q.up)); ride.paint(PAINT[q.c][1]); }

export class Garage {
  constructor(game) { this.g = game; this.on = false; this.R = {}; this.spin = .7; this.v = 0; this.cam = new THREE.PerspectiveCamera(34, 1, .1, 200); }
  build() {
    const s = this.scene = new THREE.Scene(), g = new Geo(), G = this.g; s.background = new THREE.Color('#2a1a13'); s.fog = new THREE.FogExp2('#2a1a13', 1e-9);
    if (RICH) { const p = new THREE.PMREMGenerator(G.r), room = new RoomEnvironment(); s.environment = p.fromScene(room, .04).texture; s.environmentIntensity = .5; p.dispose(); room.dispose?.(); }
    const L = this.sun = new THREE.DirectionalLight('#fff1da', RICH ? 2.6 : 2.4); L.position.set(5, 9, 7); L.castShadow = G.opt.shadow > 0; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); L.shadow.bias = -.0006; L.shadow.normalBias = .04; s.add(L, new THREE.HemisphereLight('#ffe9cf', '#6b4a38', RICH ? .9 : 1.7));
    // a round concrete floor with a painted edge, a tin wall that always stands behind the ride
    g.cyl(0, -.3, 0, 7.6, 7.6, .3, '#6f6a64', 48, { top: '#8b857d' }); for (let i = 0; i < 48; i++) if (i % 4 < 2) { const a = i / 48 * 6.2832, b = (i + 1) / 48 * 6.2832, P = (t, r) => [Math.sin(t) * r, .008, Math.cos(t) * r]; g.quad(P(a, 7.35), P(b, 7.35), P(b, 7.0), P(a, 7.0), '#e6ac1c'); }
    this.floor = this.mesh(g, s); const w = new Geo(), D = -9; w.box(0, -.4, D + 25, 90, .3, 80, '#59534d'); for (let i = 0; i < 96; i++) w.box(-24 + i * .5, 0, D - .1, .5, 8, i % 2 ? .1 : .2, i % 2 ? '#7d8c8c' : '#93a3a2'); w.box(0, 0, D + .1, 48, 1.1, .1, '#b3402c'); w.box(0, 1.1, D + .12, 48, .1, .1, '#f0b22d');
    for (const x of [-14, -7, 0, 7, 14]) w.box(x, 0, D + .12, .22, 8, .22, '#4a3528');
    // tool board, tires, drums and a work table
    w.box(3.6, 2.2, D + .2, 3.6, 2, .08, '#a9793f'); for (let i = 0; i < 7; i++) { const x = 2.15 + i * .48, h = .5 + (i * 7 % 4) * .16; w.bar([x, 3.9, D + .3], [x, 3.9 - h, D + .3], .035, '#c4cacf', 6); w.box(x, 3.88, D + .3, .16, .14, .05, i % 2 ? '#c8281e' : '#2a62b0'); }
    for (const [x, n] of [[-3.4, 4], [-4.8, 3]]) for (let i = 0; i < n; i++) { w.cyl(x, i * .3, D + 1, .55, .55, .27, '#1d1d20', 20, { top: '#1d1d20' }); w.cyl(x, i * .3 + .2, D + 1, .3, .3, .08, '#8d949a', 14); }
    for (const [x, c] of [[-6.4, '#1c50b0'], [-7.5, '#c8281e']]) { w.cyl(x, 0, D + 1, .42, .42, 1.2, c, 18); w.cyl(x, .55, D + 1, .435, .435, .07, '#f3e6c8', 18); } w.box(3.6, 0, D + 1.1, 3.4, .95, .9, '#5d4029', { top: '#8a6236' }); w.box(2.7, .95, D + 1.1, .7, .3, .4, '#c8281e'); w.box(4.4, .95, D + 1.1, .4, .36, .4, '#2c8747');
    this.wall = this.mesh(w, s);
  }
  mesh(g, s) { const m = new THREE.Mesh(g.make(), solidTint); m.castShadow = m.receiveShadow = true; s.add(m); return m; }
  open() { if (!this.scene) this.build(); this.on = true; this.ex = this.g.r.toneMappingExposure; this.g.r.toneMappingExposure = 1; }
  close() { this.on = false; this.g.r.toneMappingExposure = this.ex; }
  /** Shows one ride in a paint colour. */
  show(k, c) { for (const q in this.R) this.R[q].g.visible = false; let r = this.R[k]; if (!r) { r = this.R[k] = new Ride(this.scene, k, false); r.pos.set(0, k === 'boat' ? .32 : .01, 0); r.st = r.s.two ? .22 : 0; r.rl = r.s.two ? -.1 : 0; r.show(); } if (r.c !== c) { r.paint(PAINT[c][1]); r.c = c; } r.g.visible = true; this.k = k; }
  /** Keeps the ride in the part of the screen that the panel leaves free. */
  frame(dt, panel) {
    const G = this.g, C = this.cam, W = innerWidth, H = innerHeight, b = panel.getBoundingClientRect(), tall = W <= H, fw = tall ? W : W - b.right, fh = tall ? b.top : H; if (!this.drag) { this.v *= Math.exp(-3 * dt); this.spin += this.v * dt * 12 + (Math.abs(this.v) < .002 ? dt * .16 * (this.calm ? 0 : 1) : 0); }
    const [R, h] = { motor: [1.35, .62], bike: [1.25, .6], sport: [2.65, .55], jeepney: [3.5, 1.15], boat: [6, .7], heli: [6.1, 1.35] }[this.k]; C.aspect = W / H; const t = Math.tan(C.fov * Math.PI / 360), want = Math.max(R / (t * fw / H), (R * .55 + h * .4) / (t * fh / H)) * 1.06; this.d = this.d && this.dk === this.k ? this.d + (want - this.d) * (1 - Math.exp(-6 * dt)) : want; this.dk = this.k;
    C.setViewOffset(W, H, W / 2 - (tall ? W / 2 : b.right + fw / 2), H / 2 - (tall ? fh / 2 : H / 2), W, H); const y = h + this.d * .23; C.position.set(0, y, this.d); C.lookAt(0, h, 0); C.updateMatrixWorld(); this.R[this.k].g.rotation.y = this.spin; this.wall.position.z = Math.min(0, 7.6 - R - 2) - (R > 5 ? 2 : 0); this.floor.scale.setScalar(R > 5 ? 1.05 : 1); const S = this.sun; S.position.set(R, 4 + R * 1.5, R * 1.3 + 2);
    if (G.post) G.post.render(this.scene, C, 0, G.time); else G.r.render(this.scene, C);
  }
}
