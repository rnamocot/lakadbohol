// The jeepney and the motorcycle: their models, how they drive, and where they wait for you.
import * as THREE from 'three';
import { traffic, loft, slice, flat, arch } from './cars.js';
import { ground, waterLevel, dress } from './world.js';
import { Geo, addBox, dropBoxes, pushOut } from './geo.js';
import { solidTint, person } from './tiles.js';

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// speeds in m/s; wb wheelbase; r and at: circles that touch walls; seat: where John's feet would be if he stood
export const KIND = {
  jeepney: { name: 'jeepney', cruise: 15, max: 24, acc: 5, brake: 13, wb: 3.5, steer: .56, hw: 1.02, hl: 2.75, tall: 2.2, r: 1, at: [1.75, 0, -1.6], seat: [.45, .16, .42], cam: 9.6, eye: 2.5, wheel: .42 },
  motor: { name: 'motorcycle', cruise: 19, max: 32, acc: 8, brake: 15, wb: 1.28, steer: .6, hw: .36, hl: 1.02, tall: 1.2, r: .42, at: [.6, -.55], seat: [0, .03, -.2], cam: 5.4, eye: 1.6, wheel: .31, two: 1 },
  bike: { name: 'bicycle', cruise: 6.5, max: 11, acc: 3.6, brake: 9, wb: 1.05, steer: .6, hw: .3, hl: .88, tall: 1.1, r: .38, at: [.5, -.5], seat: [0, .07, -.2], cam: 4.8, eye: 1.6, wheel: .34, two: 1 },
};
// half sizes of the other traffic
const TRAFFIC = { jeepney: [1, 2.7], bus: [1.25, 5.3], car: [.9, 2.1], van: [.95, 2.4], motor: [.4, 1], tricycle: [1, 1.2] };

const CH = '#dfe3e6', DK = '#1b1b1e';
function wheel(r, w, spokes, g = new Geo(), n = 18) {
  g.gloss = 1;  const disc = (x, r, c, s) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = [x, Math.cos(a) * r, Math.sin(a) * r], Q = [x, Math.cos(b) * r, Math.sin(b) * r]; s > 0 ? g.tri([x, 0, 0], P, Q, c) : g.tri([x, 0, 0], Q, P, c); } };
  g.bar([-w / 2, 0, 0], [w / 2, 0, 0], r, DK, n); for (const s of [-1, 1]) { disc(s * w / 2, r, '#26262a', s); disc(s * (w / 2 + .006), r * .66, spokes ? '#3a3c40' : '#c9ced2', s); for (let i = 0; i < (spokes ? 6 : 5); i++) { const a = i / (spokes ? 6 : 5) * 6.2832, x = s * (w / 2 + .014); g.bar([x, 0, 0], [x, Math.cos(a) * r * .62, Math.sin(a) * r * .62], spokes ? .014 : .045, spokes ? CH : '#7d858b', 4); } disc(s * (w / 2 + .03), r * .2, '#d4452c', s); }
  return g;
}
function sign(text, w, h, bg, fg) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, c.height); g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(8, 8, 496, c.height - 16); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.round(c.height * .6)}px "Bricolage Grotesque Variable",sans-serif`; g.fillText(text, 256, c.height * .53, 470); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), dress(new THREE.MeshLambertMaterial({ map: t }))); }
function jeepney(R = '#c22f24') {
  const g = Object.assign(new Geo(), { gloss: 1 }), Y = '#f0b22d', B = '#1f5f86';
  g.box(0, .48, -.15, 1.6, .16, 4.9, DK); g.box(0, .62, -.72, 1.9, .06, 3.75, '#5a5d61');
  loft(g, [slice(1.02, .80, .6, 1.3, .2), slice(1.3, .74, .6, 1.29, .22), slice(1.8, .67, .6, 1.24, .24), slice(2.3, .6, .6, 1.17, .22), slice(2.52, .57, .6, 1.12, .18)], () => R); g.bar([0, 1.305, 1.1], [0, 1.15, 2.5], .028, CH, 8); // hood
  loft(g, [slice(2.5, .64, .54, 1.19, .16), slice(2.56, .65, .53, 1.2, .16), slice(2.62, .62, .55, 1.17, .16)], () => [CH, 20]); g.box(0, .64, 2.6, 1.0, .46, .04, '#101214'); for (let i = -5; i <= 5; i++) g.box(i * .092, .64, 2.615, .026, .46, .035, CH); g.box(0, .86, 2.63, 1.0, .03, .03, CH); g.box(0, 1.09, 2.63, .5, .07, .02, Y);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.box(s * (.735 - i * .012), .86, 1.36 + i * .13, .012, .2, .05, '#14161a'); // louvres
  for (const s of [-1, 1]) { arch(g, s * .82, .42, 1.9, .5, .44, .05, Y, .0, 3.0); arch(g, s * .82, .42, 1.9, .55, .46, .018, CH, .05, 2.95, 20); arch(g, s * .9, .42, -1.6, .49, .24, .05, Y, .05, 3.09); g.box(s * .82, .42, 1.02, .4, .06, .8, Y); g.box(s * .82, .485, 1.02, .36, .012, .74, '#26282b');
    g.bar([s * .72, 1.0, 2.36], [s * .72, 1.0, 2.6], .13, CH, 16, .155); g.bar([s * .72, 1.0, 2.6], [s * .72, 1.0, 2.625], .155, CH, 16, .14); g.ball(s * .72, 1.0, 2.6, .128, .128, .06, '#f8f5e6', 14); g.bar([s * .72, .74, 2.5], [s * .72, .74, 2.62], .055, CH, 10); g.ball(s * .72, .74, 2.62, .046, .046, .03, '#ff9d2e', 10); }
  loft(g, [-1.02, -.9, 0, .9, 1.02].map((x, i) => { const z = 2.86 - (i % 4 ? 0 : .12), r = .085; return Array.from({ length: 8 }, (_, q) => [x, .5 + Math.sin(q / 8 * 6.283) * r, z + Math.cos(q / 8 * 6.283) * r * .7]); }), () => [CH, 20]); for (const s of [-1, 1]) g.box(s * .5, .36, 2.9, .09, .32, .06, CH);
  g.bar([0, 1.2, 2.3], [0, 1.36, 2.38], .025, CH); g.ball(0, 1.42, 2.42, .05, .06, .13, CH, 8); g.ball(0, 1.5, 2.52, .035, .05, .07, CH, 8); // small chrome horse
  for (const s of [-1, 1]) { // painted sides with bands and diamonds
    g.box(s * .95, .6, -.72, .06, .74, 3.76, R); g.box(s * .975, .66, -.72, .03, .1, 3.76, Y); g.box(s * .975, 1.22, -.72, .03, .1, 3.76, Y); g.box(s * .975, .8, -.72, .025, .38, 3.5, B);
    for (let i = 0; i < 6; i++) { const z = .78 - i * .6, x = s * .992, q = [[x, .99, z + .17], [x, 1.14, z], [x, .99, z - .17], [x, .84, z]]; s > 0 ? g.quad(q[3], q[2], q[1], q[0], i % 2 ? Y : '#f7efe0') : g.quad(q[0], q[1], q[2], q[3], i % 2 ? Y : '#f7efe0'); }
    for (const z of [1.14, .1, -.85, -1.75, -2.56]) g.box(s * .93, 1.33, z, .07, .82, .07, CH);
    g.box(s * .66, .98, -1.35, .48, .1, 2.3, '#7c2f22'); g.box(s * .9, 1.12, -1.35, .06, .3, 2.3, '#7c2f22'); g.box(s * .66, .66, -1.35, .4, .32, 2.3, '#474a4e');
    g.bar([s * .5, 2.02, .2], [s * .5, 2.02, -2.5], .018, CH, 5); g.box(s * .82, .74, -2.62, .16, .12, .04, '#d01f1a'); g.bar([s * .98, 1.45, 1.2], [s * 1.2, 1.5, 1.3], .014, DK, 4); g.box(s * 1.2, 1.4, 1.3, .2, .26, .04, CH);
    g.bar([s * .8, 2.36, .7], [s * .8, 2.36, -2.4], .022, CH, 5); for (const z of [.7, -.8, -2.4]) g.bar([s * .8, 2.2, z], [s * .8, 2.36, z], .02, CH, 5);
  }
  for (const z of [.7, -.1, -.9, -1.7, -2.4]) g.bar([-.8, 2.36, z], [.8, 2.36, z], .018, CH, 5);
  loft(g, [flat(2.1, 1.05, 1.42, -2.78, .22), flat(2.15, 1.08, 1.47, -2.82, .24), flat(2.2, 1.06, 1.44, -2.8, .24), flat(2.25, .98, 1.3, -2.7, .26), flat(2.275, .8, 1.05, -2.5, .26)], j => j === 0 ? R : j === 1 ? [CH, 20] : j === 'start' ? '#e6e2d6' : Y); g.box(0, 2.14, 1.4, 1.74, .36, .08, R, { taper: .97 }); g.bar([-.86, 2.5, 1.4], [.86, 2.5, 1.4], .02, CH, 6); // roof
  for (const s of [-1, 1]) { g.bar([s * .9, 1.34, 1.12], [s * .87, 2.12, 1.02], .035, CH, 7); g.bar([s * .62, 1.36, 1.17], [s * .3, 1.75, 1.13], .007, DK, 4); g.bar([s * .62, 2.32, 1.5], [s * .62, 2.32, 1.72], .02, CH, 8, .055); g.bar([s * .28, .5, -2.8], [s * .28, 2.3, -2.8], .017, CH, 6); g.quad(...(s > 0 ? [[.99, .16, -2.12], [.62, .16, -2.12], [.62, .46, -2.12], [.99, .46, -2.12]] : [[-.62, .16, -2.12], [-.99, .16, -2.12], [-.99, .46, -2.12], [-.62, .46, -2.12]]), '#1b1b1e'); } for (let i = 0; i < 6; i++) g.bar([-.28, .7 + i * .28, -2.8], [.28, .7 + i * .28, -2.8], .013, CH, 5); g.bar([0, 1.74, 1.12], [0, 2.1, 1.05], .02, CH, 6); g.box(0, 1.95, 1.02, .26, .07, .03, '#1b1b1e'); g.bar([.95, .4, -.6], [.98, .36, -2.6], .035, CH, 8);
  g.box(0, .92, .4, 1.72, .14, .52, '#7c2f22'); g.box(0, 1.02, .1, 1.72, .52, .09, '#7c2f22'); g.box(0, .64, .4, 1.6, .28, .4, '#474a4e'); g.box(0, 1.08, 1.12, 1.84, .28, .12, '#3b2a22'); g.box(0, 1.34, 1.16, 1.84, .05, .06, CH);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832, P = a => [.45 + Math.cos(a) * .19, 1.36 + Math.sin(a) * .16, .88 + Math.sin(a) * .1]; g.bar(P(a), P(b), .016, DK, 5); } g.bar([.45, 1.36, .88], [.45, 1.2, 1.1], .022, DK, 5); g.bar([.27, 1.36, .88], [.63, 1.36, .88], .013, DK, 4);
  g.box(0, .44, -2.72, 1.7, .08, .26, CH); for (let i = 0; i < 7; i++) g.box(-.75 + i * .25, 1.93, 1.17, .1, .12, .02, i % 2 ? Y : B); // step and fringe
  return g;
}
function motor(R = '#d4452c', f = new Geo()) {
  const g = new Geo(); g.gloss = f.gloss = 1;
  g.bar([0, .72, .42], [0, .42, .12], .035, '#2a2a2e'); g.bar([0, .72, .42], [0, .74, -.6], .03, '#2a2a2e'); g.bar([0, .42, .12], [0, .33, -.2], .03, '#2a2a2e');
  g.box(0, .3, .04, .2, .28, .34, '#8b9095'); g.bar([-.14, .42, .06], [.14, .42, .06], .09, '#6a6f74', 10); g.bar([0, .5, .16], [0, .62, .24], .07, '#a7acb1', 8);
  g.ball(0, .82, .2, .15, .13, .3, R, 14); g.ball(0, .86, .2, .1, .11, .25, '#f7efe0', 12); g.box(0, .79, -.36, .25, .1, .82, '#17171a', { taper: .88 }); g.box(0, .74, -.36, .22, .06, .78, '#3a3a3e');
  for (const s of [-1, 1]) { g.box(s * .1, .55, -.28, .035, .2, .36, R, { taper: .8 }); g.bar([s * .07, .33, -.2], [s * .085, .31, -.62], .028, '#4a4d52', 6); g.bar([s * .12, .72, -.42], [s * .12, .34, -.62], .032, CH, 6); g.bar([s * .06, .28, .02], [s * .3, .28, .02], .02, DK, 5); g.bar([s * .08, .36, -.5], [s * .24, .36, -.5], .016, DK, 5); }
  g.bar([-.14, .34, .1], [-.17, .27, -.2], .03, CH, 7); g.bar([-.17, .27, -.2], [-.18, .37, -.86], .05, CH, 9, .06); // exhaust
  g.box(0, .68, -.74, .16, .05, .34, R); g.box(0, .66, -.92, .13, .08, .05, '#d01f1a'); g.box(0, .5, -.95, .2, .13, .015, '#f4f1e6'); g.bar([.1, .3, -.05], [.2, .02, -.12], .014, DK, 4);
  // f turns with the handlebar; origin on the steering axis at z .52
  for (const s of [-1, 1]) { f.bar([s * .075, 0, .14], [s * .075, .74, -.06], .022, CH, 6); f.bar([s * .02, .98, -.1], [s * .36, 1.0, -.2], .015, DK, 5); f.bar([s * .25, .995, -.17], [s * .39, 1.0, -.21], .024, '#111', 6); f.bar([s * .24, 1.0, -.16], [s * .3, 1.2, -.13], .009, DK, 4); f.ball(s * .31, 1.24, -.13, .07, .05, .015, '#2a2d31', 8); f.ball(s * .15, .84, .02, .03, .03, .04, '#ff9d2e', 6); }
  f.bar([0, .7, -.05], [0, .98, -.1], .03, '#2a2a2e', 6); f.box(0, .325, .14, .13, .03, .42, R); f.ball(0, .86, .02, .11, .115, .1, R, 10); f.ball(0, .86, .07, .085, .09, .07, '#fff7dc', 10);
  return [g, f];
}
function bike() {
  const g = new Geo(), f = new Geo(); g.gloss = f.gloss = 1; const R = '#2f8a78', b = (p, q, r = .018, c = R) => g.bar(p, q, r, c, 7); const S = [0, .84, -.2], K = [0, .3, -.08], H = [0, .82, .36], A = [0, .34, -.52];
  b(S, K); b([0, .76, -.19], H, .02); b(K, [0, .7, .39], .022); for (const s of [-1, 1]) { b([s * .045, .3, -.1], [s * .05, .34, -.52], .01); b([s * .03, .74, -.19], [s * .05, .34, -.52], .009); }
  g.box(0, .84, -.24, .14, .05, .25, '#1b1b1e', { taper: .7 }); g.bar([.05, .3, -.08], [.062, .3, -.08], .085, '#c9ced2', 14); g.bar([.05, .385, -.08], [.05, .375, -.52], .005, DK, 4); g.bar([.05, .215, -.08], [.05, .305, -.52], .005, DK, 4); g.box(0, .7, -.56, .12, .015, .34, '#9aa0a5'); g.box(0, .55, -.87, .05, .05, .02, '#d01f1a');
  f.bar([0, .92, -.16], [0, .68, -.11], .02, R, 7); for (const s of [-1, 1]) { f.bar([s * .045, .68, -.11], [s * .05, .34, .02], .012, CH, 6); f.bar([0, .98, -.17], [s * .27, 1.02, -.24], .012, CH, 6); f.bar([s * .2, 1.01, -.22], [s * .3, 1.02, -.27], .019, '#1b1b1e', 6); } f.bar([0, .9, -.16], [0, .98, -.17], .014, CH, 6);
  f.box(0, .74, .1, .34, .2, .24, '#a9823f', { taper: 1.12, top: '#6e5226' }); f.ball(.12, 1.04, -.2, .025, .02, .025, CH, 7); return [g, f]; // basket and bell
}
function hoop(r) { const g = new Geo(), P = (a, q) => [0, Math.cos(a) * q, Math.sin(a) * q]; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832; g.bar(P(a, r - .018), P(b, r - .018), .018, DK, 6); g.bar(P(a, r - .04), P(b, r - .04), .009, CH, 4); if (i % 2) g.bar(P(a, .02), P(a, r - .04), .003, CH, 3); } g.bar([-.04, 0, 0], [.04, 0, 0], .022, CH, 7); return g; }
const put = (geo, p) => { const m = new THREE.Mesh(geo, solidTint); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
/** The same models for the traffic, in one piece; white paint takes each vehicle's own colour. */
function trafficModels(cars) {
  const moto = () => { const [b, f] = motor('#ffffff', new Geo().at(0, 0, .52)); b.join(f); for (const z of [.66, -.62]) wheel(.31, .1, true, b.at(0, .31, z), 10); b.at(0, 0, 0); person(b, 0, .93, -.3, '#3a6ea5', 'ride'); return b; }; for (const k of ['car', 'van', 'bus', 'tricycle']) cars.m[k].geometry = traffic(k, moto, person);
  const W = '#ffffff', j = jeepney(W); for (const x of [-.8, .8]) for (const z of [1.9, -1.6]) wheel(.42, .26, false, j.at(x, .42, z), 10); j.at(0, 0, 0); person(j, .45, 1.12, .3, '#e9e4d6'); for (const [x, z, a, c] of [[.6, -.7, Math.PI / 2, '#3a6ea5'], [-.6, -1.3, -Math.PI / 2, '#d9a02c'], [.6, -1.8, Math.PI / 2, '#8a4a9a']]) { j.at(x, 0, z, a); person(j, 0, 1.14, -.02, c); }
  for (const [k, g] of [['jeepney', j], ['motor', moto()]]) { cars.m[k].geometry.dispose(); cars.m[k].geometry = g.make(); }
}
class Ride {
  constructor(scene, kind, fake) {
    this.kind = kind; this.s = KIND[kind]; const g = this.g = new THREE.Group(), s = this.s; g.rotation.order = 'YXZ'; g.visible = false; this.wheels = []; this.turn = []; scene.add(g);
    const wh = (geo, x, z, front, p = g) => { const t = new THREE.Group(); t.position.set(x, s.wheel, z); p.add(t); this.wheels.push(put(geo, t)); if (front) this.turn.push(t); };
    if (kind === 'jeepney') { put(jeepney().make(), g); const W = wheel(.42, .26).make(); for (const x of [-.8, .8]) { wh(W, x, 1.9, true); wh(W, x, -1.6); } const a = sign('CARMEN - TAGBILARAN', 1.6, .26, '#f7efe0', '#c22f24'); a.position.set(0, 2.31, 1.42); g.add(a); for (const x of [-1, 1]) { const b = sign('LAKAD BOHOL', 1.9, .24, '#1f5f86', '#f7efe0'); b.position.set(x * 1.056, 2.0, -.7); b.rotation.y = x * Math.PI / 2; g.add(b); } }
    else { const bk = kind === 'bike', [b, f] = bk ? bike() : motor(), W = bk ? hoop(.34).make() : wheel(.31, .1, true).make(), F = new THREE.Group(); put(b.make(), g); F.position.set(0, 0, .52); put(f.make(), F); g.add(F); this.turn.push(F); const t = new THREE.Group(); t.position.set(0, s.wheel, bk ? .02 : .14); F.add(t); this.wheels.push(put(W, t)); wh(W, 0, bk ? -.52 : -.62); if (bk) { const c = new Geo(); for (const e of [-1, 1]) { c.bar([e * .07, 0, 0], [e * .07, e * .16, 0], .011, CH, 5); c.box(e * .12, e * .16 - .01, 0, .09, .02, .07, DK); } this.crank = put(c.make(), g); this.crank.position.set(0, .3, -.08); } }
    if (fake) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s.hw * 2.2, s.hl * 2.05), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 })); m.rotation.x = -Math.PI / 2; m.position.y = .07; g.add(m); }
    this.pos = new THREE.Vector3(); this.on = false; this.yaw = this.v = this.vy = this.st = this.pt = this.rl = this.spin = 0;
  }
  park() { this.v = this.vy = 0; this.free(); const s = this.s, p = this.pos; this.box = addBox({ x: p.x, z: p.z, hw: s.hw, hl: s.hl, a: -this.yaw, y0: p.y - .5, y1: p.y + s.tall }); }
  free() { if (this.box) dropBoxes([this.box]); this.box = null; }
  hide() { this.free(); this.on = this.g.visible = false; }
  show() { const g = this.g; g.position.copy(this.pos); g.rotation.set(this.pt, this.yaw, this.rl); for (const w of this.wheels) w.rotation.x = this.spin; if (this.crank) this.crank.rotation.x = this.spin * .42; for (const t of this.turn) t.rotation.y = this.st; g.updateMatrixWorld(true); }
}
export class Drive {
  constructor(scene, tiles, hero) { trafficModels(tiles.cars); this.tiles = tiles; this.h = hero; this.cur = null; this.near = null; this.fleet = [new Ride(scene, 'motor', hero.fake), new Ride(scene, 'jeepney', hero.fake), new Ride(scene, 'bike', hero.fake)]; this.t = 0; this.road = true; this.fresh = true; }
  /** Calls f(road, segment, distance, x, z) for every road piece within R metres. */
  scan(x, z, R, f) {
    for (const t of this.tiles.map.values()) if (t.ready && x > t.x - R && z > t.z - R && x < t.x + 4096 + R && z < t.z + 4096 + R) for (const r of t.roads) {
      const b = r.bb ||= r.p.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[2]), Math.max(b[2], q[0]), Math.max(b[3], q[2])], [1e9, 1e9, -1e9, -1e9]); if (x < b[0] - R || z < b[1] - R || x > b[2] + R || z > b[3] + R) continue;
      for (let k = 1; k < r.p.length; k++) { const a = r.p[k - 1], c = r.p[k], dx = c[0] - a[0], dz = c[2] - a[2], u = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1), 0, 1), X = a[0] + dx * u, Z = a[2] + dz * u, d = Math.hypot(x - X, z - Z); if (d < R) f(r, k, d, X, Z); }
    }
  }
  /** Finds a free spot beside a road. */
  spot(s, min, not) {
    const p = this.h.pos, L = []; this.scan(p.x, p.z, 380, (r, k, d) => { if (k % 6 < 2 && k < r.p.length - 1 && d > min) L.push([d, r, k]); }); L.sort((a, b) => a[0] - b[0]);
    for (const [, r, k] of L.slice(0, 160)) for (const e of [1, -1]) {
      const a = r.p[k - 1], b = r.p[k], l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l < 2) continue; const dx = (b[0] - a[0]) / l * e, dz = (b[2] - a[2]) / l * e, o = r.w + s.hw + .45, x = b[0] - dz * o, z = b[2] + dx * o, y = ground(x, z), F = m => ground(x + dx * m, z + dz * m);
      if (Math.abs(b[1] - y) > .9 || waterLevel(x, z) > y - .4 || Math.abs(F(2) - F(-2)) > .7 || Math.abs(ground(x + dz, z - dx) - ground(x - dz, z + dx)) > .4 || not.some(q => { const d = Math.hypot(q.x - x, q.z - z); return d < 6 || d < 60 && Math.abs((q.x - x) * dz - (q.z - z) * dx) < 2.4; })) continue;
      let ok = true; for (const m of [-2, 0, 2, 4.5, 7, 9.5, 12, 14.5, 17, 19.5, 22, 24.5, 27]) if (ok && pushOut({ x: x + dx * m, y, z: z + dz * m }, s.hw + .5, 2)) ok = false; if (ok) this.scan(x, z, 9, (q, _, d) => { if (d < q.w + s.hw + .2) ok = false; }); if (ok) return { x, y, z, yaw: Math.atan2(dx, dz) };
    }
  }
  /** Keeps both rides waiting somewhere near John, and finds the one in reach. */
  tick(dt) {
    const p = this.h.pos; if ((this.t -= dt) < 0) { this.t = 1; if (!this.cur && this.h.agl < 70) for (const c of this.fleet) if (!c.on || Math.hypot(c.pos.x - p.x, c.pos.z - p.z) > 420) { const q = this.spot(c.s, this.fresh ? 7 : 40, this.fleet.filter(q => q !== c && q.on).map(q => q.pos)); if (q) { c.hide(); c.pos.set(q.x, q.y, q.z); c.yaw = q.yaw; c.st = c.s.two ? .35 : 0; this.settle(c); c.on = c.g.visible = true; c.park(); } } if (this.fleet.every(c => c.on)) this.fresh = false; }
    this.near = null; if (!this.cur && this.h.mode !== 'swim') { let bd = 2.4; for (const c of this.fleet) if (c.on && Math.abs(c.pos.y - p.y) < 3.2) { const dx = p.x - c.pos.x, dz = p.z - c.pos.z, S = Math.sin(c.yaw), C = Math.cos(c.yaw), d = Math.hypot(Math.max(0, Math.abs(dx * S + dz * C) - c.s.hl), Math.max(0, Math.abs(dx * C - dz * S) - c.s.hw)); if (d < bd) { bd = d; this.near = c; } } if (!this.near && this.h.mode === 'walk') this.near = this.beasts?.mount(p) || null; }
  }
  /** New place: both rides are parked again nearby. */
  reset() { if (this.cur) this.leave(); for (const c of this.fleet) c.hide(); this.fresh = true; this.t = 0; }
  enter(c) { c.free(); this.cur = c; c.v = c.vy = 0; const h = this.h; h.mode = 'drive'; h.ride = this; h.grounded = true; h.vel.set(0, 0, 0); h.landT = 0; h.pos.copy(c.pos); h.yaw = c.yaw; h.agl = 0; h.capeReset = true; h.cm.visible = c.s.two; this.near = null; }
  leave() { const c = this.cur; this.cur = null; c.rl = c.s.two ? -.13 : c.rl; c.park(); c.show(); this.h.ride = null; this.h.mode = 'walk'; this.h.cm.visible = true; this.h.capeReset = true; return c; }
  /** Step out beside the door; fly = straight up into the air. */
  exit(fly) {
    const h = this.h, c = this.leave(), s = c.s, S = Math.sin(c.yaw), C = Math.cos(c.yaw); let P = null;
    for (const [a, b] of [[1, 0], [-1, 0], [1, -1], [-1, -1], [0, -1.3], [0, 1.3]]) { const u = a * (s.hw + .6), w = b * s.hl + (a ? s.seat[2] : 0), q = { x: c.pos.x + C * u + S * w, y: c.pos.y, z: c.pos.z - S * u + C * w }; if (!pushOut({ ...q }, .32) && Math.abs(h.floor(q.x, q.z, q.y) - q.y) < 1) { P = q; break; } }
    if (P && !fly) h.place(P.x, h.floor(P.x, P.z, P.y), P.z, c.yaw); else { h.place(c.pos.x, c.pos.y + s.tall + .1, c.pos.z, c.yaw); if (fly) h.takeoff(); }
  }
  /** Rests the wheels on the ground. */
  settle(c, dt) {
    const s = c.s, p = c.pos, S = Math.sin(c.yaw), C = Math.cos(c.yaw), b = s.wb / 2, F = (u, w) => this.h.floor(p.x + C * u + S * w, p.z - S * u + C * w, p.y + .1), f = F(0, b), r = F(0, -b), up = .02, g = (f + r) / 2 + up; let pt = -Math.atan((f - r) / s.wb), rl = c.s.two ? dt ? c.lean : -.13 : Math.atan((F(.8, 0) - F(-.8, 0)) / 1.6) + (c.lean || 0);
    if (!dt) { p.y = g - up + .08; c.pt = pt; c.rl = rl; c.show(); return; }
    const y0 = p.y, y = p.y + (c.vy - 15 * dt) * dt; if (y > g + .02) { c.vy -= 15 * dt; p.y = y; c.air = (c.air || 0) + dt; pt = c.pt; } else { if (c.air > .35) this.thud = Math.min(1, c.air); c.air = 0; p.y = g - y0 > .4 ? y0 + .4 : g; c.vy = clamp((p.y - y0) / dt, -14, 5); }
    c.slope = -pt; c.pt = damp(c.pt, clamp(pt, -.8, .8), 12, dt); c.rl = damp(c.rl, clamp(rl, -.75, .75), 9, dt);
  }
  move(dt, i) {
    if (this.cur.kind === 'beast') { this.gas = 0; this.thud = 0; return this.beasts.ridden(this.cur, this.h, dt, i); }
    const c = this.cur, s = c.s, p = c.pos, h = this.h, y = i.y; let hit = 0; c.flat = i.fast && c.v > 9; if (c.v < 3) c.stand = false; this.gas = Math.abs(y); this.thud = 0;
    if ((this.rt = (this.rt || 0) - dt) < 0) { this.rt = .12; let on = false; this.scan(p.x, p.z, 7, (r, _, d) => { if (d < r.w + .5) on = true; }); this.road = on; }
    const top = (i.fast ? s.max : s.cruise) * (this.road ? 1 : .55), dir = Math.sign(c.v);
    if (i.up) c.v -= dir * Math.min(Math.abs(c.v), s.brake * dt);
    else if (y > .05) c.v += c.v < 0 ? s.brake * dt : c.v < top ? s.acc * y * (1 - .75 * (c.v / top) ** 2) * dt : -Math.min(c.v - top, 6 * dt);
    else if (y < -.05) c.v += c.v > .4 ? -s.brake * -y * dt : c.v > -5 ? -s.acc * .6 * dt : 0;
    else { c.v -= dir * Math.min(Math.abs(c.v), (1.3 + Math.abs(c.v) * .13) * dt); }
    if (!c.air && (Math.abs(c.v) > .4 || Math.abs(y) > .05)) c.v -= 4.2 * Math.sin(c.slope || 0) * dt;
    c.st = damp(c.st, -i.x * s.steer / (1 + Math.abs(c.v) * .11), c.s.two ? 7 : 5.5, dt); const yr = clamp(c.v / s.wb * Math.tan(c.st), -9 / Math.max(3, Math.abs(c.v)), 9 / Math.max(3, Math.abs(c.v))); if (!(c.air > .1)) c.yaw = Math.atan2(Math.sin(c.yaw + yr * dt), Math.cos(c.yaw + yr * dt)); c.lean = c.s.two ? -Math.atan(c.v * yr / 9.8) * .7 : c.v * yr * .006;
    const n = Math.max(1, Math.ceil(Math.abs(c.v) * dt / .4)), S = Math.sin(c.yaw), C = Math.cos(c.yaw), q = {};
    for (let k = 0; k < n; k++) {
      const ox = p.x, oz = p.z, w = c.v * dt / n, e = Math.sign(c.v) || 1; p.x += S * w; p.z += C * w;
      const nx = p.x + S * s.wb / 2 * e, nz = p.z + C * s.wb / 2 * e, fl = h.floor(nx, nz, p.y + .1), wl = waterLevel(nx, nz), back = h.floor(p.x, p.z, p.y + .1); if (wl - fl > .55 || (fl - back) / (s.wb / 2) > .95 && fl > p.y + .5) { p.x = ox; p.z = oz; hit = Math.max(hit, Math.abs(c.v)); c.v *= -.15; break; }
      for (const m of s.at) {
        const X = q.x = p.x + S * m, Z = q.z = p.z + C * m; q.y = p.y; let t = pushOut(q, s.r, s.tall); for (const o of this.tiles.cars.list) if (o.on && Math.abs(o.x - q.x) < 8 && Math.abs(o.z - q.z) < 8 && Math.abs(o.y - p.y) < 3) t = shove(q, s.r, o) || t; if (!t) continue;
        const dx = q.x - X, dz = q.z - Z, l = Math.hypot(dx, dz); if (l < 1e-4) continue; p.x += dx; p.z += dz; const into = -(dx * S + dz * C) / l * Math.sign(c.v); c.yaw += clamp((dx * C - dz * S) * m * .12, -.03, .03); if (into > .15) { hit = Math.max(hit, Math.abs(c.v) * into); c.v *= 1 - Math.min(1, into * 1.1); }
      }
    }
    this.settle(c, dt); c.spin += c.v * dt / s.wheel; c.show(); h.pos.copy(p); h.yaw = c.yaw; h.vel.set(S * c.v, 0, C * c.v); h.agl = 0; h.stat.driven = (h.stat.driven || 0) + Math.abs(c.v) * dt; h.animate(dt, 0, 0); return hit > 3 ? 'hit' : this.thud ? 'land' : null;
  }
  /** Puts John's body in the seat. */
  sit(root) { const c = this.cur; root.position.set(...c.s.seat).applyMatrix4(c.g.matrixWorld); root.quaternion.copy(c.g.quaternion); }
}
function shove(q, r, o) { const [hw, hl] = TRAFFIC[o.k], dx = q.x - o.x, dz = q.z - o.z; let u = dx * o.fz - dz * o.fx, v = dx * o.fx + dz * o.fz; const a = hw + r - Math.abs(u), b = hl + r - Math.abs(v); if (a < 0 || b < 0) return false; if (a < b) u += u < 0 ? -a : a; else v += v < 0 ? -b : b; q.x = o.x + u * o.fz + v * o.fx; q.z = o.z - u * o.fx + v * o.fz; return true; }
