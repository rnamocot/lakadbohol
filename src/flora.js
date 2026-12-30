// Trees, palms and grass, grown from the real land cover.
import * as THREE from 'three';
import { W, U, dress, ground, height, coverAt, rng, waterLevel, domeAt } from './world.js';

const G = 12.5, NEAR = 256, FAR = 1024;
export const groves = []; // {x,z,r,kind} planted on purpose, such as the Man-Made Forest
export const keepOut = [];
function build(parts) { // parts: [positions, normals, colours(sway in alpha)]
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(parts.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(parts.n, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(parts.c, 4)); g.setIndex(parts.i); return g;
}
const P0 = () => ({ p: [], n: [], c: [], i: [] });
function tube(o, pts, r, c, n = 5) { const s = o.p.length / 3; pts.forEach((q, k) => { for (let i = 0; i <= n; i++) { const a = i / n * 6.283; o.p.push(q[0] + Math.cos(a) * r[k], q[1], q[2] + Math.sin(a) * r[k]); o.n.push(Math.cos(a), .1, Math.sin(a)); o.c.push(...c, q[1] * .02); } }); for (let k = 0; k < pts.length - 1; k++) for (let i = 0; i < n; i++) { const a = s + k * (n + 1) + i, b = a + n + 1; o.i.push(a, b, a + 1, a + 1, b, b + 1); } }
function blob(o, x, y, z, rx, ry, c, det, R, wob = .22) {
  if (det) det = 2; const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, m = new Map(), s = o.p.length / 3; let n = 0; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map(q => q.toFixed(3)).join(); let id = m.get(k); if (id === undefined) { id = n++; m.set(k, id); const w = 1 + (det > 1 ? wob * (.55 * Math.sin(v[0] * 5.1 + x * 3) * Math.cos(v[2] * 4.7 + z) + .5 * Math.sin(v[1] * 7.3 + v[0] * 3.9 + x) + (R() - .5) * .5) : (R() - .5) * 2 * wob); o.p.push(x + v[0] * rx * w, y + v[1] * ry * w, z + v[2] * rx * w); o.n.push(v[0] * .8, v[1] * .8 + .35, v[2] * .8); const d = .5 + .5 * v[1], q = (.58 + .6 * d) * (.88 + R() * .24); o.c.push(c[0] * q, c[1] * q, c[2] * q, .25 + .2 * d); } o.i.push(s + id); }
}
function broad(det, R, h, sp, c, tall) {
  const o = P0(), tr = [.20, .14, .09]; if (det) { tube(o, [[0, -.6, 0], [.1, h * .3, .05], [.05, h * .62, 0]], [.3, .2, .13], tr); if (!tall) { tube(o, [[.05, h * .35, 0], [sp * .5, h * .62, sp * .2]], [.13, .06], tr, 4); tube(o, [[.05, h * .4, 0], [-sp * .45, h * .66, -sp * .25]], [.12, .06], tr, 4); } }
  if (tall) { blob(o, 0, h * .74, 0, sp * .5, h * .27, c, 1, R, .2); blob(o, sp * .16, h * .55, sp * .1, sp * .4, h * .16, c, det ? 1 : 0, R, .25); }
  else { blob(o, 0, h * .76, 0, sp * .5, h * .24, c, 1, R); const n = det ? 4 : 2; for (let k = 0; k < n; k++) { const a = k / n * 6.28 + R(); blob(o, Math.cos(a) * sp * .33, h * (.56 + R() * .12), Math.sin(a) * sp * .33, sp * .33, h * .17, c, det ? 1 : 0, R); } } return build(o);
}
function palm(det, R, h) {
  const o = P0(), b = 1.1, top = [b, h, .3]; tube(o, det ? [[0, -.5, 0], [.12, h * .3, 0], [.5, h * .68, .15], top] : [[0, -.5, 0], top], det ? [.24, .16, .13, .11] : [.18, .12], [.33, .27, .2], det ? 6 : 3);
  const n = det ? 15 : 8; for (let k = 0; k < n; k++) {
    const a = k / n * 6.283 * (det ? 1.62 * 3 : 1) + R() * .3, up = det ? .75 - (k / n) * 1.25 : .3 - (k % 2) * .5, L = 3.5 + R() * .9, seg = det ? 5 : 2, s = o.p.length / 3, dx = Math.cos(a), dz = Math.sin(a), c = k > n * .85 ? [.33, .26, .09] : [.16 + R() * .06, .30 + R() * .06, .07];
    for (let i = 0; i <= seg; i++) { const t = i / seg, r = L * t * (1 - .12 * t), y = up * L * t * .8 - 2.3 * t * t, w = (det ? .62 : .75) * Math.sin(Math.min(1, t * 1.25 + .12) * 2.75), dr = .32 * w * 1.4; for (const e of [-1, 0, 1]) { o.p.push(top[0] + dx * r - dz * w * e, h + y - Math.abs(e) * dr, top[2] + dz * r + dx * w * e); o.n.push(dx * .25 - dz * e * .5, .85, dz * .25 + dx * e * .5); const q = e ? .82 : 1.15; o.c.push(c[0] * q, c[1] * q, c[2] * q, .3 + t * .8); } if (i) { const p = s + (i - 1) * 3, q = p + 3; o.i.push(p, q, p + 1, p + 1, q, q + 1, p + 1, q + 1, p + 2, p + 2, q + 1, q + 2); } }
  }
  if (det) for (let k = 0; k < 5; k++) blob(o, top[0] + Math.cos(k * 1.3) * .24, h - .28, top[2] + Math.sin(k * 1.3) * .24, .15, .17, [.28, .33, .1], 0, R, 0); return build(o);
}
const mat = (sgn, key) => { const m = dress(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),
  s => s.replace('#include <common>', '#include <common>\nattribute vec4 tint; varying vec3 vT; varying vec3 vWn; varying vec4 vO; uniform float uTime; uniform vec2 uCut; uniform vec3 uMe;').replace('#include <begin_vertex>', `#include <begin_vertex>
 { vec3 ip=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float d=distance(ip.xz,uMe.xz); float h=fract(sin(dot(floor(ip.xz),vec2(12.98,78.2)))*43758.5); vT=tint.rgb*(.8+.42*h)*mix(vec3(1.),vec3(1.22,1.06,.72),fract(h*7.)*.8);
  float s=${sgn ? 'smoothstep(uCut.x-60.*h,uCut.x+8.-60.*h,d)*(1.-smoothstep(uCut.y*.8,uCut.y,d+h*400.))' : '1.-smoothstep(uCut.x-60.*h,uCut.x+8.-60.*h,d)'}; vO=vec4(position,tint.a); vWn=mat3(instanceMatrix)*normal; transformed*=s; transformed.xz+=tint.a*vec2(sin(uTime*1.3+ip.x*.13+position.y*.2),cos(uTime*1.05+ip.z*.11))*.16*s; }`),
  s => s.replace('#include <common>', '#include <common>\nvarying vec3 vT; varying vec4 vO; uniform sampler2D uNoise;').replace('#include <color_fragment>', `
 vec3 vv=normalize(cameraPosition-vFogW); float dd=length(cameraPosition-vFogW); vec3 q=vO.xyz+floor(vFogW/400.)*3.; vec4 l1=texture2D(uNoise,q.xy*.21+q.z*.13), l2=texture2D(uNoise,q.zy*.23-q.x*.11); float lf=l1.b*.5+l2.b*.5, cl=l1.g*.5+l2.g*.5; diffuseColor.rgb=vT;
 if(vO.w>.2&&vO.w<.5){ float e=abs(dot(normalize(vWn),vv)); float nr=1.-smoothstep(60.,420.,dd); if(lf*.75+cl*.5<mix(.0,.62,nr)*(1.-smoothstep(.12,.62,e))) discard; diffuseColor.rgb*=mix(1.,.45+1.15*lf*(.6+.8*cl),mix(.55,1.,nr)); }`).replace('varying vec4 vO;', 'varying vec4 vO; varying vec3 vWn;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'), { uCut: CUT }); m.customProgramCacheKey = () => key; return m; };
const CUT = { value: new THREE.Vector2(500, 3400) };
export class Flora {
  constructor(scene, tiles, opt) {
    this.scene = scene; this.tiles = tiles; this.opt = opt; this.cells = new Map(); CUT.value.set(opt.near, opt.far); const R = rng(5);
    const c1 = [.15, .27, .065], c2 = [.105, .205, .06], c3 = [.16, .25, .08];
    this.near = [broad(1, R, 9.5, 10, c1), palm(1, R, 11), broad(1, R, 17, 5.2, c2, true), broad(1, R, 4.2, 5, c3)]; this.far = [broad(0, R, 9.5, 10.4, c1), palm(0, R, 11), broad(0, R, 17, 5.6, c2, true), broad(0, R, 4.2, 5.5, c3)]; this.mn = mat(0, 'treeN'); this.mf = mat(1, 'treeF'); this.grass = new Grass(scene, opt.grass, tiles);
  }
  /** What grows at one spot: [type, size] or null. Same answer near and far. */
  spot(i, j) {
    let s = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); s = Math.imul(s ^ (s >>> 13), 1274126177); s ^= s >>> 16; const r = k => ((Math.imul(s ^ (k * 0x9E3779B9), 2246822519) >>> 8) & 65535) / 65536;
    let x = (i + .15 + r(1) * .7) * G, z = (j + .15 + r(2) * .7) * G; const q = r(3), c = coverAt(x + (r(7) - .5) * 24, z + (r(8) - .5) * 24); let ty = 0, pr = 0;
    for (const g of groves) if (Math.hypot(x - g.x, z - g.z) < g.r) { if (this.tiles.busy(x, z) || keepOut.some(k => Math.hypot(x - k.x, z - k.z) < k.r)) return null; return [g.kind, .85 + r(4) * .4, x, z, r(5) * 6.28]; }
    if (c === 1) pr = .86; else if (c === 4) pr = .8; else if (c === 3) pr = .3; else if (c === 0) pr = .1; else if (c === 2) pr = .035; else return null; if (q > pr) return null;
    const y = height(x, z); if (y < .5 && c !== 4 || y < -.4) return null; const hill = y > 60 && domeAt(x, z) > 2.5; if (hill && q > .02) return null;
    if (waterLevel(x, z) > y - .3 && c !== 4) return null; if (this.tiles.busy(x, z)) return null; for (const k of keepOut) if (Math.hypot(x - k.x, z - k.z) < k.r) return null;
    const t = r(6); if (c === 4) ty = 3; else if (y < 7) ty = t < .8 ? 1 : 0; else if (c === 1) ty = t < .24 ? 1 : t < .36 ? 2 : 0; else ty = t < .5 ? 1 : 0; return [ty, (ty === 3 ? .8 : .7) + r(4) * .65, x, z, r(5) * 6.28, y];
  }
  *grow(c) {
    const n = Math.floor(c.s / G) + 1, a = Math.floor(c.x / G), b = Math.floor(c.z / G), out = [[], [], [], []], far = c.s === FAR; let k = 0;
    for (let j = b; j <= b + n; j++) for (let i = a; i <= a + n; i++) { if (far && (i + j & 1)) continue; const x = i * G, z = j * G; if (x < c.x || z < c.z || x >= c.x + c.s || z >= c.z + c.s) continue; const q = this.spot(i, j); if (q) out[q[0]].push(q); if (++k % 250 === 0) yield; }
    const o = Flora.o ||= new THREE.Object3D(); c.g = new THREE.Group(); let lo = 1e9, hi = -1e9;
    for (let t = 0; t < 4; t++) { const L = out[t]; if (!L.length) continue; const m = new THREE.InstancedMesh((far ? this.far : this.near)[t], far ? this.mf : this.mn, L.length); L.forEach((q, i) => { const y = far ? q[5] ?? height(q[2], q[3]) : ground(q[2], q[3]), s = q[1] * (far ? 1.22 : 1); lo = Math.min(lo, y); hi = Math.max(hi, y); o.position.set(q[2] - c.x, y - .15, q[3] - c.z); o.rotation.set(0, q[4], 0); o.scale.set(s, s * (far ? .86 : 1), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = !far; m.receiveShadow = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(c.s / 2, (lo + hi) / 2, c.s / 2), c.s * .72 + (hi - lo) / 2 + 20); c.g.add(m); yield; }
    c.g.position.set(c.x, 0, c.z); c.g.updateMatrixWorld(); this.scene.add(c.g);
  }
  update(p, budget, time) {
    U.uMe.value.copy(p); const { near, far } = this.opt, high = p.y - Math.max(0, height(p.x, p.z)); this.want = [];
    for (const [S, R] of [[NEAR, near + 30], [FAR, far]]) { if (S === NEAR && high > 450) continue; for (let i = Math.floor((p.x - R) / S); i <= Math.floor((p.x + R) / S); i++) for (let j = Math.floor((p.z - R) / S); j <= Math.floor((p.z + R) / S); j++) { const x = i * S, z = j * S, d = Math.hypot(Math.max(x - p.x, 0, p.x - x - S), Math.max(z - p.z, 0, p.z - z - S)); if (d > R) continue; const id = S + '_' + i + '_' + j; if (!this.cells.has(id)) { if (!this.tiles.state(x + S / 2, z + S / 2)) continue; this.want.push([d * (S === NEAR ? 1 : .6), id, { x, z, s: S }]); } } }
    const t0 = performance.now(); if (!this.job && this.want.length) { this.want.sort((a, b) => a[0] - b[0]); const [, id, c] = this.want[0]; this.cells.set(id, c); this.job = this.grow(c); }
    while (this.job && performance.now() - t0 < budget) if (this.job.next().done) { this.job = null; break; }
    if (time > (this.sw || 0)) { this.sw = time + 1; for (const [id, c] of this.cells) { const R = (c.s === NEAR ? near : far) + 500; if (Math.hypot(c.x + c.s / 2 - p.x, c.z + c.s / 2 - p.z) > R + c.s && c.g) { this.scene.remove(c.g); c.g.children.forEach(m => m.dispose()); this.cells.delete(id); } } }
    this.grass.update(p, high);
  }
}
class Grass {
  constructor(scene, n, tiles) {
    this.n = n; if (!n) return; this.tiles = tiles; const o = P0(), R = rng(3); for (let k = 0; k < 7; k++) { const a = R() * 6.28, x = (R() - .5) * .5, z = (R() - .5) * .5, h = .22 + R() * .3, w = .028, dx = Math.cos(a), dz = Math.sin(a), s = o.p.length / 3, b = .12 + R() * .1; o.p.push(x - dx * w, 0, z - dz * w, x + dx * w, 0, z + dz * w, x - dz * b, h, z + dx * b); for (let i = 0; i < 3; i++) { o.n.push(0, 1, 0); const q = i < 2 ? .7 : 1.3; o.c.push(.25 * q, .33 * q, .10 * q, i < 2 ? 0 : 1); } o.i.push(s, s + 1, s + 2); }
    const m = this.m = new THREE.InstancedMesh(build(o), dress(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), s => s.replace('#include <common>', '#include <common>\nattribute vec4 tint; varying vec3 vT; uniform float uTime; uniform vec3 uMe;').replace('#include <begin_vertex>', `#include <begin_vertex>
 { vec3 ip=instanceMatrix[3].xyz; float d=distance(ip,uMe); vT=tint.rgb*instanceColor.rgb; transformed*=1.-smoothstep(22.,34.,d); transformed.xz+=tint.a*(vec2(sin(uTime*2.1+ip.x*.6),cos(uTime*1.7+ip.z*.5))*.06+normalize(ip.xz-uMe.xz+.001)*.25*(1.-smoothstep(.1,.8,d))); }`), s => s.replace('#include <common>', '#include <common>\nvarying vec3 vT;').replace('#include <color_fragment>', 'diffuseColor.rgb=vT;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')), n); m.frustumCulled = false; m.receiveShadow = true; m.setColorAt(0, new THREE.Color()); scene.add(m); this.x = 1e9;
  }
  update(p, high) {
    if (!this.n) return; this.m.visible = high < 30; if (high > 30 || Math.hypot(p.x - this.x, p.z - this.z) < 7) return; this.x = p.x; this.z = p.z; const o = new THREE.Object3D(), c = new THREE.Color(), R = 33, st = R * 2 / Math.sqrt(this.n * 1.27); let k = 0;
    for (let a = Math.floor((p.x - R) / st); a <= (p.x + R) / st; a++) for (let b = Math.floor((p.z - R) / st); b <= (p.z + R) / st; b++) { const h = Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5) % 1, h2 = (h * 97) % 1, x = (a + h) * st, z = (b + h2) * st; if (k >= this.n || Math.hypot(x - p.x, z - p.z) > R || this.tiles.busy(x, z) || keepOut.some(q => Math.abs(q.x - x) < q.r && Math.hypot(q.x - x, q.z - z) < q.r)) continue; const cv = coverAt(x, z); if (cv === 6 || cv === 5 || cv === 3 && h > .4) continue; const y = ground(x, z); if (y < 1.9 || waterLevel(x, z) > y - .1) continue; const hill = y > 60 && domeAt(x, z) > 1.5, s = .8 + h2 * .8; o.position.set(x, y - .02, z); o.rotation.y = h * 40; o.scale.set(s, s * (hill ? 1.15 : cv === 2 ? 1.35 : 1), s); o.updateMatrix(); this.m.setMatrixAt(k, o.matrix); if (hill) c.setRGB(1.9, 1.02, 1.2); else if (cv === 1) c.setRGB(.6, .72, .6); else c.setRGB(1 + h * .4, 1.05, .9); this.m.setColorAt(k++, c); }
    this.m.count = k; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
  }
}
