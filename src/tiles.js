// Roads and houses, streamed in 4 km tiles from real map data, and the traffic on them.
import * as THREE from 'three';
import { W, U, RICH, BUMP, gz, ground, waterLevel, height, dress, rng } from './world.js';
import { Geo, solid, addBox, dropBoxes, floorAt, pushOut } from './geo.js';
import { civicIn, hall, barangay, school, chapel, station } from './civic.js';
import { Signs, side, shopIn, shopfront, mall } from './shops.js';

const TS = 4096, RW = [8, 7, 6, 4.4, 3.4, 2.6];
const WALL = ['#e9dfc8', '#d9d4c6', '#bfc9b8', '#e6c9a4', '#b7ccd3', '#d8b0a0', '#cfcdc4', '#a59c8b', '#f0ece0', '#c9b48e', '#9db8a4', '#d9c1cf'], ROOF = ['#8c3b2c', '#a7a49b', '#3f6b4c', '#75412f', '#9c9b95', '#3d5f84', '#b1593c', '#8d8b84', '#5a4a40', '#b9b6ad'];
export const clear = []; // places where a landmark stands instead of the mapped building
const SF = .75; // the ribbon is a little above the ground
const roadMat = dress(new (RICH ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ ...(RICH ? { roughness: .82, metalness: 0 } : {}), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }),
  s => s.replace('#include <common>', '#include <common>\nattribute vec3 rd; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rd; { vec3 w=(modelMatrix*vec4(position,1.)).xyz; transformed.y+=max(0.,distance(w,cameraPosition)-60.)*.0022; }'),
  s => s.replace('#include <common>', '#include <common>\nvarying vec3 vR; uniform sampler2D uNoise,uDet; uniform float uWet; float gR=.85, gH=0.;').replace('#include <color_fragment>', `
 float k=floor(vR.z+.5), hw=k<.5?4.:k<1.5?3.5:k<2.5?3.:k<3.5?2.2:k<4.5?1.7:1.3; float a=abs(vR.x)*hw; vec4 n=texture2D(uNoise,vFogW.xz/7.), m=texture2D(uNoise,vFogW.xz/61.); float d=length(vFogW-cameraPosition), aa=.03+fwidth(vR.x)*hw;
 vec3 c; if(k>5.5){ c=vec3(.52,.50,.46)*(.85+.2*n.g); } else if(k>4.5){ c=mix(vec3(.42,.32,.20),vec3(.27,.30,.12),smoothstep(.3,.0,abs(a-.0))*.6+smoothstep(1.,1.3,a)); c*=.8+.4*n.g; }
 else { c=mix(vec3(.36,.355,.34),vec3(.47,.46,.43),m.g)*(.86+.2*n.g+.08*n.a); float j=1.-smoothstep(.03,.06+aa,abs(fract(vR.y/4.5)-.5)*4.5); c*=1.-.25*j*(1.-smoothstep(20.,90.,d)); 
  if(k<2.5){ float dash=k<.5?1.:step(.5,fract(vR.y/9.)); c=mix(c,vec3(.86,.70,.22),(1.-smoothstep(.07,.07+aa,a))*dash*(1.-smoothstep(300.,900.,d))); c=mix(c,vec3(.82),(1.-smoothstep(.06,.06+aa,abs(a-hw+.45)))*(1.-smoothstep(200.,700.,d))*step(k,1.5)); } }
 ${RICH ? `{ float m1=1.-smoothstep(10.,60.,d), m2=1.-smoothstep(40.,260.,d); vec4 s1=texture2D(uDet,vFogW.xz/1.15), s2=texture2D(uDet,vFogW.xz/9.7), s3=texture2D(uDet,vFogW.zx/14.3+.3); c*=vec3(.74,.75,.77); c*=mix(1.,.55+.9*s1.g,m1); float cr=s2.b*smoothstep(.56,.66,m.r*.6+n.g*.4)*m2; c*=1.-.38*cr; float tr=1.-smoothstep(.0,.55,abs(a-hw*.5)); c*=1.-.13*tr; float oil=smoothstep(.62,.8,texture2D(uNoise,vFogW.xz/17.+.4).g); c*=1.-.28*oil; float ed=smoothstep(hw-.55,hw,a+(n.g-.5)*.9); c=mix(c,vec3(.33,.28,.20)*(.6+.7*s1.g),ed*.7*step(k,5.5)); gR=mix(.92,.74,oil)-.05*tr; gH=s1.g*.007*m1; }` : ''}
 { float pu=smoothstep(.5,.62,texture2D(uNoise,vFogW.xz/23.+.17).g*.7+n.g*.3); c*=1.-uWet*(.34+.2*pu); gR=mix(gR,mix(.42,.04,pu),uWet); gH*=1.-uWet*pu; }
 diffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', RICH ? 'normal=bump(normal,gH);' : '').replace('void main() {', (RICH ? BUMP : '') + 'void main() {'));
export class Tiles {
  constructor(scene, opt) { this.scene = scene; this.opt = opt; this.map = new Map(); this.has = new Set(W.meta.tiles); this.jobs = []; this.cars = new Cars(scene, this, opt.cars); }
  state(x, z) { const i = Math.floor((x - W.x0) / TS), j = Math.floor((z - W.z0) / TS); if (i < 0 || j < 0 || i > 27 || j > 21 || !this.has.has(i + j * 28)) return 1; const t = this.map.get(i + j * 28); return t?.occ ? 1 : 0; }
  /** Height of the road you see at x,z, or -1e9 where there is none within reach of y. */
  road(x, z, y) {
    let m = -1e9; const i = Math.floor((x - W.x0) / TS), j = Math.floor((z - W.z0) / TS), t = this.map.get(i + j * 28); if (!t?.rs) return m; const X = x - t.x, Z = z - t.z, L = t.rs.get((X >> 4) * 4096 + (Z >> 4)), P = t.P; if (!L) return m;
    for (const c of L) for (let e = 0; e < 4; e++) { const a = (e < 2 ? c : c + 1) * 3, b = (e & 1 ? c + (e < 2 ? 1 : 2) : c + (e < 2 ? 1 : 2)) * 3, d = (e & 1 ? c + (e < 2 ? 4 : 5) : c + (e < 2 ? 3 : 4)) * 3, q = e & 1 ? (c + (e < 2 ? 3 : 4)) * 3 : a; const ax = P[q], az = P[q + 2], ux = P[b] - ax, uz = P[b + 2] - az, vx = P[d] - ax, vz = P[d + 2] - az, D = ux * vz - uz * vx; if (Math.abs(D) < 1e-6) continue; const px = X - ax, pz = Z - az, s = (px * vz - pz * vx) / D, r = (ux * pz - uz * px) / D; if (s < -.01 || r < -.01 || s + r > 1.01) continue; const h = P[q + 1] + (P[b + 1] - P[q + 1]) * s + (P[d + 1] - P[q + 1]) * r; if (h > m && h <= y + .75) m = h; }
    return m;
  }
  busy(x, z) { const i = Math.floor((x - W.x0) / TS), j = Math.floor((z - W.z0) / TS), t = this.map.get(i + j * 28); if (!t?.occ) return false; return t.occ[Math.floor((z - W.z0 - j * TS) / 8) * 512 + Math.floor((x - W.x0 - i * TS) / 8)]; }
  update(p, budget) {
    const R = this.opt.town; for (let i = Math.floor((p.x - R - W.x0) / TS); i <= Math.floor((p.x + R - W.x0) / TS); i++) for (let j = Math.floor((p.z - R - W.z0) / TS); j <= Math.floor((p.z + R - W.z0) / TS); j++) {
      const k = i + j * 28; if (i < 0 || j < 0 || i > 27 || j > 21 || !this.has.has(k) || this.map.has(k)) continue; const t = { i, j, k, x: W.x0 + i * TS, z: W.z0 + j * TS, group: new THREE.Group(), box: [], roads: [] }; this.map.set(k, t);
      gz(`t/${i}_${j}.bin`).then(b => { if (this.map.get(k) === t) this.jobs.push({ t, g: this.make(t, b) }); }).catch(() => setTimeout(() => this.map.delete(k), 4000));
    }
    const far = q => Math.hypot(Math.max(q.x - p.x, 0, p.x - q.x - TS), Math.max(q.z - p.z, 0, p.z - q.z - TS));
    if (this.jobs.length) { this.jobs.sort((a, b) => far(a.t) - far(b.t)); const t0 = performance.now(); while (this.jobs.length && performance.now() - t0 < budget) if (this.jobs[0].g.next().done) this.jobs.shift(); }
    for (const [k, t] of this.map) if (far(t) > R + 2500) { this.map.delete(k); this.jobs = this.jobs.filter(q => q.t !== t); this.scene.remove(t.group); t.group.traverse(o => o.geometry?.dispose()); dropBoxes(t.box); }
  }
  *make(t, buf) {
    const u = new Uint16Array(buf), nr = u[0], nb = u[1], R = rng(t.k * 97 + 5); let o = 2 + nr * 2; const occ = new Uint8Array(512 * 512), mark = (x, z, r) => { for (let a = Math.floor((x - r) / 8); a <= Math.floor((x + r) / 8); a++) for (let b = Math.floor((z - r) / 8); b <= Math.floor((z + r) / 8); b++) if (a >= 0 && b >= 0 && a < 512 && b < 512) occ[b * 512 + a] = 1; };
    const raw = []; for (let i = 0; i < nr; i++) { const c = u[2 + i * 2], n = u[3 + i * 2], p = []; for (let k = 0; k < n; k++, o += 2) p.push([u[o] / 8, u[o + 1] / 8]); raw.push({ c, p }); }
    const B = Array.from({ length: 7 }, (_, k) => u.subarray(o + k * nb, o + (k + 1) * nb));
    for (const r of raw) for (let k = 1; k < r.p.length; k++) { const [a, b] = r.p[k - 1], [c, d] = r.p[k], l = Math.hypot(c - a, d - b), n = Math.ceil(l / 5); for (let q = 0; q <= n; q++) mark(a + (c - a) * q / n, b + (d - b) * q / n, RW[r.c] / 2 + 1); }
    for (let i = 0; i < nb; i++) mark(B[0][i] / 8, B[1][i] / 8, Math.min(B[2][i], B[3][i]) / 20 + 1.5); t.occ = occ; this.scene.add(t.group); yield;
    // houses, in 1 km cells
    const near = t.near = new Map(); t.signs = new Signs(); for (const r of raw) if (r.c < 5) for (let k = 1; k < r.p.length; k++) { const [a, b] = r.p[k - 1], [c, d] = r.p[k], n = Math.ceil(Math.hypot(c - a, d - b) / 6) || 1; for (let q = 0; q < n; q++) { const x = a + (c - a) * q / n, z = b + (d - b) * q / n, h = (x >> 5) * 256 + (z >> 5); let L = near.get(h); if (!L) near.set(h, L = []); L.push([x, z, r.c]); } }
    const cells = new Map();
    for (let i = 0; i < nb; i++) { const k = (B[0][i] >> 13) + (B[1][i] >> 13) * 8; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(i); }
    for (const [k, l] of cells) {
      const g = new Geo(), cx = (k & 7) * 1024, cz = (k >> 3) * 1024; let n = 0; g.bx = cx; g.bz = cz;
      for (const i of l) { this.house(t, g, B, i, cx, cz); if (++n % 60 === 0) yield; }
      if (g.v) this.put(t, g.make(), cx, cz, solid); yield;
    }
    t.signs.put((g, m) => this.put(t, g, 0, 0, m)); t.signs = t.near = null; yield;
    // roads
    const P = [], N = [], D = [], I = [], g2 = new Geo(), rs = t.rs = new Map(); let v = 0, cnt = 0; t.P = P;
    for (const r of raw) {
      const w = RW[r.c] / 2, q = [], pts = r.p; for (let k = 0; k < pts.length - 1; k++) { const [a, b] = pts[k], [c, d] = pts[k + 1], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 7)); for (let s = 0; s < n; s++) q.push([a + (c - a) * s / n, b + (d - b) * s / n]); } q.push(pts[pts.length - 1]);
      const n = q.length, y = new Float32Array(n), wet = new Uint8Array(n); let any = false;
      for (let k = 0; k < n; k++) { const X = t.x + q[k][0], Z = t.z + q[k][1], gy = ground(X, Z), wl = waterLevel(X, Z); y[k] = gy; if (wl > -50 && gy < wl + .7) { y[k] = wl + 2; wet[k] = 1; any = true; } }
      if (any) { for (let s = 0; s < 6; s++) for (let k = 1; k < n - 1; k++) y[k] = Math.max(y[k], (y[k - 1] + y[k + 1]) / 2 - .12); for (let k = 0; k < n; k++) if (y[k] > ground(t.x + q[k][0], t.z + q[k][1]) + .2) wet[k] = 1; } // the ramps up to a bridge are solid too
      let run = 0; const s0 = v;
      for (let k = 0; k < n; k++) {
        const a = q[Math.max(0, k - 1)], b = q[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, X = q[k][0], Z = q[k][1]; if (k) run += Math.hypot(X - q[k - 1][0], Z - q[k - 1][1]);
        for (const e of [-1, 0, 1]) { const x = X + nx * w * e, z = Z + nz * w * e, gy = Math.max(e ? ground(t.x + x, t.z + z) : y[k], y[k] - (any && y[k] > ground(t.x + X, t.z + Z) + .3 ? 0 : 9)); P.push(x, gy + (r.c > 4 ? .1 : .16), z); N.push(0, 1, 0); D.push(e, run, r.c); }
        if (k) { const c = v - 3, p0 = q[k - 1]; for (let i = Math.min(X, p0[0]) - w >> 4; i <= Math.max(X, p0[0]) + w >> 4; i++) for (let j = Math.min(Z, p0[1]) - w >> 4; j <= Math.max(Z, p0[1]) + w >> 4; j++) { const h = i * 4096 + j; let L = rs.get(h); if (!L) rs.set(h, L = []); L.push(c); } I.push(c, c + 1, v, c + 1, v + 1, v, c + 1, c + 2, v + 1, c + 2, v + 2, v + 1);
          if (wet[k] || wet[k - 1]) { const p = q[k - 1], h0 = y[k - 1] + .16, h1 = y[k] + .16, L = Math.hypot(X - p[0], Z - p[1]), an = Math.atan2(Z - p[1], X - p[0]); t.box.push(addBox({ x: t.x + (X + p[0]) / 2, z: t.z + (Z + p[1]) / 2, hw: L / 2 + .3, hl: w + .3, a: an, y0: Math.min(h0, h1) - .8, y1: (h0 + h1) / 2, slope: (h1 - h0) / L }));
            for (const e of [-1, 1]) { const A = [p[0] + nx * w * e, 0, p[1] + nz * w * e], E = [X + nx * w * e, 0, Z + nz * w * e], pt = (Q, h) => [Q[0], h, Q[2]]; const f = [pt(A, h0 - .9), pt(E, h1 - .9), pt(E, h1 + (r.c < 5 ? .75 : 0)), pt(A, h0 + (r.c < 5 ? .75 : 0))]; g2.quad(...f, '#c9c4b6'); g2.quad(f[1], f[0], f[3], f[2], '#c9c4b6'); }
            if (k % 3 === 0) g2.box(X, h1 - 7, Z, 1, 6.3, w * 1.6, '#a9a598', { r: an }); } }
        v += 3; if (++cnt % 80 === 0) yield;
      }
      if (r.c < 4 && n > 5) { t.roads.push({ c: r.c, w, p: q.map((e, k) => [t.x + e[0], y[k] + .16, t.z + e[1]]) }); }
      if (r.c < 3) for (let k = 3; k < n; k += 6) if (!wet[k]) { const a = q[k - 1], b = q[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = b[0] - (b[1] - a[1]) / l * (w + 1.6), z = b[1] + (b[0] - a[0]) / l * (w + 1.6), h = ground(t.x + x, t.z + z); g2.cyl(x, h - .3, z, .16, .11, 8.6, '#9a958a', 5); g2.box(x, h + 7.6, z, 1.7, .12, .12, '#6f665a', { r: Math.atan2(b[0] - a[0], -(b[1] - a[1])) }); }
    }
    if (v) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('rd', new THREE.Float32BufferAttribute(D, 3)); g.setIndex(I); const m = this.put(t, g, 0, 0, roadMat); m.castShadow = false; m.renderOrder = -1; }
    t.stalls = []; for (const r of raw) if (r.c < 4 && t.stalls.length < 34) for (let k = 2; k < r.p.length - 1; k += 1) {
      const [a, b] = r.p[k - 1], [c, d] = r.p[k], l = Math.hypot(c - a, d - b); if (l < 6) continue; const hs = Math.imul((a * 8 | 0) * 73 + (b * 8 | 0) * 911, 2654435761) >>> 0; if (hs % 100 > 26) continue; const e = hs & 256 ? 1 : -1, nx = -(d - b) / l * e, nz = (c - a) / l * e, o = RW[r.c] / 2 + 2.1, x = (a + c) / 2 + nx * o, z = (b + d) / 2 + nz * o; let ok = true, homes = 0; for (let i = 0; i < nb && ok; i++) { const D = Math.hypot(B[0][i] / 8 - x, B[1][i] / 8 - z); if (D < Math.hypot(B[2][i], B[3][i]) / 20 + 1.7) ok = false; else if (D < 60) homes++; } if (!ok || homes < 6 || t.stalls.some(s => Math.hypot(s.x - t.x - x, s.z - t.z - z) < 38)) continue; const X = t.x + x, Z = t.z + z, y = ground(X, Z); if (y < .8 || waterLevel(X, Z) > y - .3 || Math.abs(ground(X + 1.2, Z) - ground(X - 1.2, Z)) > .35 || Math.abs(ground(X, Z + 1.2) - ground(X, Z - 1.2)) > .35 || this.road(X, Z, y + 1) > -1e8 || clear.some(c => Math.hypot(X - c.x, Z - c.z) < c.r)) continue; t.stalls.push({ x: X, y, z: Z, a: Math.atan2(-nx, -nz), k: (hs >>> 10) % 8 }); }
    if (g2.v) this.put(t, g2.make(), 0, 0, solid); t.ready = true;
  }
  put(t, g, x, z, mat) { g.computeBoundingSphere(); if (RICH) for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(function () { this.array = null; }); // the graphics card has its own copy now
    const m = new THREE.Mesh(g, mat); m.position.set(t.x + x, 0, t.z + z); m.castShadow = m.receiveShadow = true; m.updateMatrixWorld(); m.matrixAutoUpdate = false; t.group.add(m); return m; }
  /** The small things that make a house look lived in. */
  trim(g, F, wide, w, l, top, rise, s, R) {
    const e = w / 2 + .56, o = l / 2 + .6, y = top - .05; for (const m of [1, -1]) { const a = [-m * e, y - .16, m * (o + .02)], b = [m * e, y - .16, m * (o + .02)]; g.quad(a, b, [b[0], y + .05, b[2]], [a[0], y + .05, a[2]], '#ddd8cb'); }
    if (R(5) > .8) { const [X, Z] = F(wide / 2 + .9, -1.2); g.box(X, -.2, Z, 1, 1.7, 1, '#8b8577'); g.cyl(X, 1.5, Z, .5, .5, 1.15, s & 1 ? '#2c62a8' : '#c3c8cb', 10); }
    if (R(3) > .66) { const [X, Z] = F(wide * .3, .22); g.box(X, 1.9, Z, .75, .5, .75, '#dcdedd'); }
    if (R(4) > .4) for (let q = 0; q < 3; q++) { const [X, Z] = F(-wide * .1 + q * .55 - .5, .7); g.cyl(X, -.1, Z, .13, .18, .38, '#a5512f', 6); g.ball(X, .5, Z, .26, .3, .26, q & 1 ? '#3f6b2a' : '#5a7f35', 6, .2); }
    if (R(1) < .3 && wide > 6) { const [X, Z] = F(0, 1.1), [A, C] = F(1, 1.1), a = Math.atan2(C - Z, A - X); g.box(X, -.35, Z, 2.2, .4, 1.8, '#a8a398', { r: a }); }
  }
  /** Boards under the eaves, a gutter with its downpipe, front steps, and a fence with a gate. */
  extra(g, F, wide, w, l, top, rise, s, R, gap, wc) {
    const fc = '#efe9da', ex = w / 2 + .56, ez = l / 2 + .6, yy = top - .1; for (const q of [-1, 1]) { g.bar([-ex, yy, q * ez], [ex, yy, q * ez], .055, '#d6d9d8', 6); g.bar([ex * q, yy + .02, ez], [ex * q, yy + rise, 0], .05, fc, 4); g.bar([ex * q, yy + .02, -ez], [ex * q, yy + rise, 0], .05, fc, 4); } g.bar([w / 2 + .03, yy, ez], [w / 2 + .07, yy - .5, l / 2 + .07], .035, '#d6d9d8', 5); g.bar([w / 2 + .07, yy - .5, l / 2 + .07], [w / 2 + .07, -.2, l / 2 + .07], .035, '#d6d9d8', 5);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.box(a * (w / 2 - .02), -.1, b * (l / 2 - .02), .17, top + .1, .17, fc);
    if (gap > 4 && gap < 26 && wide > 5 && R(5) > .35) { const d = Math.min(gap - 2.6, 4.2), n = Math.max(3, Math.round(wide / 1.5)), hw = wide / 2 + .8, kind = (s >>> 9) % 3, gate = (s >>> 11) % (n - 1), P = (u, v) => F(u, v), c = ['#efe9da', '#7a5a3c', '#cfd3d3'][kind], low = kind === 1 ? .1 : .55; for (let q = 0; q < n; q++) { const a = P(-hw + q * 2 * hw / n, d), b = P(-hw + (q + 1) * 2 * hw / n, d), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; g.box(a[0], -.9, a[1], .18, 2.05, .18, c, { r: ang }); if (q === n - 1) g.box(b[0], -.9, b[1], .18, 2.05, .18, c, { r: ang }); if (q === gate) continue; g.box(mx, -.9, mz, L, .9 + low, .1, kind === 1 ? c : wc, { r: ang }); for (const y of [.62, 1.0]) g.box(mx, y, mz, L, .05, .04, kind === 2 ? '#33383b' : c, { r: ang }); for (let e = 1; e < 5; e++) g.box(a[0] + (b[0] - a[0]) * e / 5, low - .02, a[1] + (b[1] - a[1]) * e / 5, kind === 1 ? .16 : .035, 1.05 - low, .035, kind === 2 ? '#33383b' : c, { r: ang }); }
      if (R(3) > .4) { const p = P(hw * .55, d - 1.2); g.cyl(p[0], -.5, p[1], .1, .07, 1.9, '#6d4c33', 6); g.ball(p[0], 2.0, p[1], .95, .8, .95, '#4d7a34', 8, .22); g.ball(p[0] + .4, 2.35, p[1], .5, .42, .5, (s >>> 13) % 2 ? '#d8507a' : '#5d8a3c', 7, .25); } }
    const e = F(wide * .02, .34), e2 = F(wide * .02 + 1, .34), an = Math.atan2(e2[1] - e[1], e2[0] - e[0]); g.box(e[0], -.7, e[1], 1.7, .62, .7, '#b3ada0', { r: an });
  }
  house(t, g, B, i, cx, cz) {
    const x = B[0][i] / 8, z = B[1][i] / 8, w = Math.max(2.5, B[2][i] / 10), l = Math.max(2.5, B[3][i] / 10), a = B[4][i] / 10000, lev = B[5][i], k = B[6][i], X = t.x + x, Z = t.z + z;
    for (const c of clear) if (Math.hypot(X - c.x, Z - c.z) < c.r) return;
    const ca = Math.cos(a), sa = Math.sin(a); let lo = 1e9, hi = -1e9; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const h = height(X + (p * w * ca - q * l * sa) / 2, Z + (p * w * sa + q * l * ca) / 2); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (hi < -1) return; if (hi - lo > 5) hi = lo + 5; const y = Math.max(hi, .6) + .12, s = (Math.imul(B[0][i] * 31 + B[1][i], 2654435761) >>> 0), R = n => (s >>> (n * 5)) % 32 / 32, wc = WALL[s % WALL.length], rc = ROOF[(s >>> 8) % ROOF.length];
    let rd = 1e9, rx = 0, rz = 0, rs = 1e9; const cv = civicIn(X, Z, w, l, ca, sa), ck = cv ? cv[3] : k === 3 ? 3 : -1, F0 = R(0) > .4; /* public buildings face the bigger road */ for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (const [X1, Z1, C1] of t.near.get(((x >> 5) + p) * 256 + (z >> 5) + q) || []) { const d = Math.hypot(X1 - x, Z1 - z); const m = ck < 0 ? d : d + C1 * 14; if (m < rs) { rs = m; rd = d; rx = X1 - x; rz = Z1 - z; } }
    const pu = rx * ca + rz * sa, pv = rz * ca - rx * sa, sd = rd > 1e8 ? 0 : Math.abs(pu) - w / 2 > Math.abs(pv) - l / 2 ? pu > 0 ? 2 : 3 : pv > 0 ? 0 : 1, F = side(sd, w, l), wide = sd < 2 ? w : l, gap = rd - (sd < 2 ? l : w) / 2, shop = k === 5 || ck >= 0 ? null : shopIn(X, Z, w, l, ca, sa), isMall = shop && (shop[3] === 'mall' || w * l > 1500 && /supermarket|department_store/.test(shop[3]));
    g.at(x - cx, y, z - cz, a); let top, rise = 0; const fh = 2.9, big = k === 4 || w * l > 700;
    if (y - lo > .35) g.box(0, lo - y - .4, 0, w + .2, y - lo + .4, l + .2, '#8f8a7e');
    if (ck === 0) top = hall(g, t.signs, F, sd, wide, w, l, cv[2], s >>> 4, gap); else if (ck === 1 && k !== 5) top = barangay(g, t.signs, F, sd, wide, w, l, cv[2], s >>> 4, gap); else if (ck === 3 && w * l > 24) top = chapel(g, t.signs, w, l, pu, pv, s >>> 4, cv?.[2])[0]; else if (ck > 3 && ck < 7) top = station(g, t.signs, F, wide, w, l, cv[2], ck);
    else if (isMall) { top = shop[3] === 'mall' ? 13 : 9; g.box(0, 0, 0, w, top, l, '#e4e1d8', { k: 0 }); g.box(0, top, 0, w, .9, l, '#d2cec4', { top: '#a7a398' }); top += .9; mall(g, t.signs, F, wide, top, s >>> 3, shop[2]); for (let q = 0; q < 6; q++) g.box((q % 3 - 1) * w * .28, top, (q > 2 ? 1 : -1) * l * .22, 3.2, 1.5, 2.4, '#b9bdbf'); }
    else if (k === 5) { top = 3.4; for (const p of [-1, 1]) for (const q of [-1, 1]) g.box(p * (w / 2 - .3), 0, q * (l / 2 - .3), .22, top, .22, '#8b8577'); rise = Math.min(1.6, l * .14); g.roof(0, top, 0, w + .6, rise, l + .6, rc); }
    else if (k === 3) { top = 5.2 + Math.min(4, l * .15); rise = l * .42; g.box(0, 0, 0, w, top, l, '#efe6d2', { k: 7, cw: 4.2 }); g.roof(0, top, 0, w + 1, rise, l + 1.2, '#8a4a36', { wall: '#efe6d2' }); g.box(w / 2 + .1, top + rise, 0, .25, 1.8, .25, '#f4f1e8'); g.box(w / 2 + .1, top + rise + 1, 0, .22, .25, 1.1, '#f4f1e8'); }
    else if (big) { top = k === 4 ? 6.5 + R(2) * 2 : Math.max(2, lev) * 3.4; g.box(0, 0, 0, w, top, l, k === 4 ? ['#b9bdb9', '#a8b4bb', '#c9c2b2'][s % 3] : wc, { k: k === 4 ? 4 : 2, nv: k === 4 ? 1 : Math.max(2, lev), cw: k === 4 ? 6 : 3.6 }); rise = k === 4 ? Math.min(4, l * .12) : 0; if (rise) g.roof(0, top, 0, w + .6, rise, l + .6, ['#9aa3a6', '#5d7d92', '#8c4a3a', '#a9a79f'][(s >>> 4) % 4], { wall: '#a8aeb0' }); }
    else if (k === 2) { const f = Math.max(1, lev); top = f * 3.3; g.box(0, 0, 0, w, top, l, '#eee3c4', { k: 3, nv: f, cw: 3 }); rise = Math.min(3.2, l * .3); g.roof(0, top, 0, w + 1.6, rise, l + 2, ['#3f7050', '#8c3b2c', '#3f7050'][s % 3], { hip: Math.min(l * .4, w * .3), under: '#d9d0b6' }); if (wide > 6) school(g, t.signs, F, wide, Math.min(top, 3.2), ck === 2 ? cv[2] : null, gap); }
    else if (k === 1 || lev > 2) { const f = Math.max(1, lev); top = f * 3.2; g.box(0, 0, 0, w, top, l, wc, { k: 2, nv: f, cw: 3.2 }); if (f > 1 || R(1) > .5) { g.box(0, top, 0, w, .7, l, wc, { top: '#a7a398' }); top += .7; } else { rise = l * .2; g.roof(0, top, 0, w + .8, rise, l + .8, rc, { wall: wc }); } }
    else { const f = lev, nipa = f === 1 && w * l < 55 && R(3) > .72; top = f * fh; const c = nipa ? '#a5865a' : R(4) > .7 ? '#a8a398' : wc; if (nipa) { g.box(0, .0, 0, w, top, l, c, { k: 1, nv: 1 }); rise = l * .5; g.roof(0, top - .3, 0, w + 1.2, rise, l + 1.3, '#8d7448', { k: 6, hip: l * .2 }); } else { g.box(0, 0, 0, w, top, l, c, { k: 1, nv: f }); rise = l * (.2 + R(2) * .16); const hip = R(5) > .55 && w > l * 1.05 ? l * .45 : 0; g.roof(0, top - .05, 0, w + 1.1, rise, l + 1.2, rc, { wall: c, hip, under: '#8b8375' }); if (w * l > 60 && R(1) > .4) { g.box(w * .1, 0, l / 2 + 1, .16, 2.4, .16, '#d8d2c2'); g.box(-w * .3, 0, l / 2 + 1, .16, 2.4, .16, '#d8d2c2'); g.quad([-w * .4, 2.35, l / 2 + 1.5], [w * .2, 2.35, l / 2 + 1.5], [w * .2, 2.7, l / 2 - .02], [-w * .4, 2.7, l / 2 - .02], rc, 12, w * .6, 1); g.quad([w * .2, 2.33, l / 2 + 1.5], [-w * .4, 2.33, l / 2 + 1.5], [-w * .4, 2.68, l / 2 - .02], [w * .2, 2.68, l / 2 - .02], '#8b8375'); } } }
    if (!isMall && k !== 5 && k !== 3 && k !== 2 && (ck < 0 || ck === 2 || ck === 7)) { const tall = top > 4.2 || k === 1; if (shop || k === 1 && wide > 3.5 || k === 0 && w * l < 260 && gap < 15 && wide > 4 && R(2) > .8 && F0) shopfront(g, t.signs, F, wide, top, s >>> 6, shop?.[2], tall && !(k === 0 && lev < 2), shop?.[3]); else if (RICH && k === 0 && w * l < 400) { this.trim(g, F, wide, w, l, top, rise, s, R); if (!(lev === 1 && w * l < 55 && R(3) > .72)) this.extra(g, F, wide, w, l, top, rise, s, R, rd > 1e8 ? 99 : gap, wc); } }
    t.box.push(addBox({ x: X, z: Z, hw: w / 2, hl: l / 2, a, y0: k === 5 ? y + top : lo - 1, y1: y + top, rise }));
  }
}
export { person } from './models.js';
class Cars {
  constructor(scene, tiles, n) {
    this.tiles = tiles; this.K = ['tricycle', 'motor', 'jeepney', 'car', 'van', 'tricycle', 'bus', 'motor', 'car', 'jeepney', 'sport']; this.sp = { sport: 19, van: 12, tricycle: 7, motor: 12, jeepney: 10, car: 13, bus: 12 }; this.m = {}; const pal = ['#c8382c', '#e0a526', '#2f7f93', '#6b3f8f', '#e9e4d6', '#2f6b46', '#2d4a86', '#b9bcc0'];
    for (const k of new Set(this.K)) { const q = this.m[k] = new THREE.InstancedMesh(new THREE.BufferGeometry(), solidTint, n); q.castShadow = true; q.receiveShadow = true; q.frustumCulled = false; q.count = 0; q.userData.c = pal; scene.add(q); q.setColorAt(0, new THREE.Color()); }
    this.pal = pal.map(c => new THREE.Color(c)); this.list = Array.from({ length: n }, (_, i) => ({ k: this.K[i % this.K.length], r: null, c: this.pal[i * 5 % pal.length] })); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.next = 0;
  }
  spawn(c, p, first) {
    const L = this.near; if (!L?.length) return; const r = L[Math.floor(Math.random() * L.length)], n = r.p.length, i = Math.floor(Math.random() * (n - 1)), q = r.p[i], d = Math.hypot(q[0] - p.x, q[2] - p.z); if (d > 650 || !first && d < 160 || r.c === 3 && (c.k === 'bus' || c.k === 'jeepney')) return; c.r = r; c.dir = Math.random() < .5 ? 1 : -1; c.i = i; c.t = 0; c.x = undefined; c.y = q[1]; c.fr = first;
  }
  /** Where a road ends, carry on along one that touches it. Works for anything with r, i and dir. */
  join(c) {
    const e = c.r.p[c.i], T = this.tiles.map, L = []; for (const t of T.values()) if (t.ready && e[0] > t.x - 9 && e[2] > t.z - 9 && e[0] < t.x + 4105 && e[2] < t.z + 4105) for (const r of t.roads) { if (r === c.r || r.c > 3) continue; const b = r.bb ||= r.p.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[2]), Math.max(b[2], q[0]), Math.max(b[3], q[2])], [1e9, 1e9, -1e9, -1e9]); if (e[0] < b[0] - 5 || e[2] < b[1] - 5 || e[0] > b[2] + 5 || e[2] > b[3] + 5) continue; let k = -1, bd = 5; r.p.forEach((q, i) => { const d = Math.hypot(q[0] - e[0], q[2] - e[2]); if (d < bd) { bd = d; k = i; } }); if (k < 0) continue; for (const dir of [1, -1]) if (r.p[k + dir * 2] || r.p[k + dir] && r.p.length < 4) L.push([r, k, dir, (3 - r.c) + Math.random() * 1.6]); }
    if (!L.length) return false; const w = L.sort((a, b) => b[3] - a[3])[0]; c.r = w[0]; c.i = w[1]; c.dir = w[2]; c.t = 0; return true;
  }
  /** Someone or something is in the way ahead. */
  held(c) {
    if (c.x === undefined) return false; for (const o of this.block || []) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * c.fx + dz * c.fz; if (f > 0 && f < 6 + (c.k === 'bus' ? 5 : 2) + (o.r || 0) && Math.abs(dx * c.fz - dz * c.fx) < 1.7 + (o.w || 0) && Math.abs(o.y - c.y) < 3) return true; }
    for (const o of this.list) if (o !== c && o.on && o.stop && o.fx * c.fx + o.fz * c.fz > .5) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * c.fx + dz * c.fz; if (f > .3 && f < 8 + (c.k === 'bus' || o.k === 'bus' ? 4 : 0) && Math.abs(dx * c.fz - dz * c.fx) < 1.5) return true; } return false;
  }
  /** Rammed off its line: it slides, spins and stops, and after a while the driver finds the lane again. */
  loose(c, p, dt) {
    const L = c.lo, q = { x: c.x + L.vx * dt, y: c.y, z: c.z + L.vz * dt }, v = Math.hypot(L.vx, L.vz), hl = c.k === 'bus' ? 2.4 : 1; if (pushOut(q, hl, 1.6)) { L.vx *= -.2; L.vz *= -.2; L.w *= .5; } c.x = q.x; c.z = q.z; c.ya += L.w * dt; L.w *= Math.exp(-2.1 * dt); const k = Math.max(0, v - 7.5 * dt) / (v || 1); L.vx *= k; L.vz *= k; L.t += dt; const g = Math.max(ground(c.x, c.z), floorAt(c.x, c.z, c.y), this.tiles.road(c.x, c.z, c.y + .6)); c.y += (g - c.y) * Math.min(1, dt * 12); L.r += (Math.max(-.16, Math.min(.16, L.w * .07)) - L.r) * Math.min(1, dt * 6); c.fx = Math.sin(c.ya); c.fz = Math.cos(c.ya); c.on = true; c.stop = true; c.go = 0;
    const o = this.o; o.position.set(c.x, c.y + .02, c.z); o.rotation.set(0, c.ya, L.r); o.updateMatrix(); const m = this.m[c.k]; m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count++, c.c); if (L.t > 6 && v < .2) { c.lo = null; c.off = { x: c.x, z: c.z, k: 1 }; } if (Math.hypot(c.x - p.x, c.z - p.z) > 800) { c.lo = null; c.r = null; }
  }
  update(p, dt, time) {
    if (time > this.next) { this.next = time + 1.5; this.near = []; for (const t of this.tiles.map.values()) if (t.ready && Math.abs(t.x + 2048 - p.x) < 2800 && Math.abs(t.z + 2048 - p.z) < 2800) for (const r of t.roads) { const m = r.p[r.p.length >> 1]; if (Math.hypot(m[0] - p.x, m[2] - p.z) < 700) this.near.push(r); } }
    for (const k in this.m) this.m[k].count = 0; const hi = p.y - ground(p.x, p.z) > 500;
    for (const c of this.list) {
      c.on = false; if (!c.r) c.lo = c.off = null; if (c.lo && c.x !== undefined) { this.loose(c, p, dt); continue; } if (!c.r) { this.spawn(c, p, !c.once); if (c.r) c.once = true; else continue; }
      const P = c.r.p, a = P[c.i], b = P[c.i + c.dir]; if (!b) { if (!this.join(c)) { c.dir *= -1; if (!P[c.i + c.dir]) c.r = null; } continue; }
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || .1; c.stop = !c.fare && this.held(c) || c.hold > 0; c.hold = Math.max(0, (c.hold || 0) - dt); c.go = Math.max(0, Math.min(1, (c.go ?? 1) + (c.stop ? -2.5 : 1) * dt)); c.wait = c.stop ? (c.wait || 0) + dt : 0; if (c.wait > 9) { c.wait = 0; c.i += c.dir; c.dir *= -1; c.t = 1 - c.t; c.x = undefined; continue; } c.t += this.sp[c.k] * c.go * (c.r.c === 3 ? .55 : 1) * dt / l; const f = Math.min(1, c.t), dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l, O = c.off, X = a[0] + (b[0] - a[0]) * f - dz * c.r.w * .48, Z = a[2] + (b[2] - a[2]) * f + dx * c.r.w * .48, x = O ? X + (O.x - X) * O.k : X, z = O ? Z + (O.z - Z) * O.k : Z, y = a[1] + (b[1] - a[1]) * f;
      if (O && (O.k -= dt / 2.4) <= 0) c.off = null; if (c.t >= 1) { c.i += c.dir; c.t = 0; } if (Math.hypot(x - p.x, z - p.z) > 800) { c.r = null; continue; } if (hi) continue; c.on = true; c.x = x; c.y = y; c.z = z; c.fx = dx; c.fz = dz;
      const o = this.o, ya = Math.atan2(dx, dz); c.ya = c.ya === undefined ? ya : c.ya + Math.atan2(Math.sin(ya - c.ya), Math.cos(ya - c.ya)) * Math.min(1, dt * 5); o.position.set(x, y + .02, z); o.rotation.set(-Math.atan2(b[1] - a[1], l), c.ya, 0); o.updateMatrix(); const m = this.m[c.k]; m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count++, c.c);
    }
    for (const k in this.m) { const m = this.m[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
}
// white paint takes the vehicle's own colour
export const solidTint = dress(RICH ? new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, envMapIntensity: 1.5 }) : new THREE.MeshLambertMaterial(), s => s.replace('#include <common>', '#include <common>\nattribute vec4 tint; varying vec3 vT; varying float vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=tint.a*255.; vT=tint.rgb*tint.rgb;\n#ifdef USE_INSTANCING_COLOR\n if(vK>28.5&&vK<30.5) vT*=instanceColor.rgb; else if(min(tint.r,min(tint.g,tint.b))>.99) vT=instanceColor.rgb;\n#endif'),
  s => s.replace('#include <common>', '#include <common>\nvarying vec3 vT; varying float vK;').replace('#include <color_fragment>', 'diffuseColor.rgb=vT;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vK>28.5&&vK<29.5?.26:vK>23.5?roughness:vK>22.5?.05:vK>21.5?.75:vK>20.5?.26:vK>19.5?.16:roughness;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vK>19.5&&vK<20.5?.9:0.;'));
