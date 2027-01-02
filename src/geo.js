// Small mesh builder and the solid things you can bump into or stand on.
import * as THREE from 'three';
import { dress, U, RICH, BUMP } from './world.js';
const Mat = o => RICH ? new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0, ...o }) : new THREE.MeshLambertMaterial(o);

const cc = {}, tmp = new THREE.Color();
export const col = c => Array.isArray(c) ? c : cc[c] ||= (tmp.set(c), [tmp.r, tmp.g, tmp.b].map(v => Math.round(Math.sqrt(v) * 255))); // stored as sqrt, squared in the shader
/** A typed array that grows, so a whole town can be built without filling the memory. */
class Buf {
  constructor(T, n = 256) { this.T = T; this.a = new T(n); this.length = 0; }
  push(...v) { let L = this.length; if (L + v.length > this.a.length) this.room(v.length); for (let i = 0; i < v.length; i++) this.a[L++] = v[i]; this.length = L; }
  room(k) { const b = new this.T(Math.max(this.a.length * 2, this.length + k)); b.set(this.a); this.a = b; }
  add(b, o = 0) { const k = b.length; if (this.length + k > this.a.length) this.room(k); for (let i = 0; i < k; i++) this.a[this.length + i] = b.a[i] + o; this.length += k; }
  done(T = this.T) { const r = new T(this.length); r.set(this.a.subarray(0, this.length)); return r; }
}
export class Geo {
  constructor() { this.p = new Buf(Float32Array); this.n = new Buf(Int8Array); this.c = new Buf(Uint8Array); this.u = new Buf(Float32Array); this.i = new Buf(Uint32Array); this.v = 0; this.at(0, 0, 0, 0); }
  at(x, y, z, a = 0) { this.ox = x; this.oy = y; this.oz = z; this.ca = Math.cos(a); this.sa = Math.sin(a); this.ang = a; return this; }
  vert(x, y, z, nx, ny, nz, c, k, u, v) { // writes straight into the arrays: this runs millions of times while a town is built
    const r = c[0], g = c[1], b = c[2]; if (this.gloss && !k) { const lo = Math.min(r, g, b), hi = Math.max(r, g, b); k = hi - lo < 16 && lo > 180 && hi < 250 ? 20 : hi < 75 ? 22 : 21; } // chrome, rubber, paint
    const { ca, sa, p, n, c: q, u: w } = this; let o = p.length; if (o + 3 > p.a.length) p.room(3); p.a[o] = this.ox + x * ca - z * sa; p.a[o + 1] = this.oy + y; p.a[o + 2] = this.oz + x * sa + z * ca; p.length = o + 3;
    o = n.length; if (o + 4 > n.a.length) n.room(4); n.a[o] = (nx * ca - nz * sa) * 127; n.a[o + 1] = ny * 127; n.a[o + 2] = (nx * sa + nz * ca) * 127; n.a[o + 3] = 0; n.length = o + 4;
    o = q.length; if (o + 4 > q.a.length) q.room(4); q.a[o] = r; q.a[o + 1] = g; q.a[o + 2] = b; q.a[o + 3] = k; q.length = o + 4;
    o = w.length; if (o + 2 > w.a.length) w.room(2); w.a[o] = u; w.a[o + 1] = v; w.length = o + 2; return this.v++;
  }
  quad(a, b, c, d, color, k = 0, us = 1, vs = 1) { // corners counter-clockwise seen from outside
    const C = col(color), x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2]; let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    const i = this.vert(a[0], a[1], a[2], nx, ny, nz, C, k, 0, 0); this.vert(b[0], b[1], b[2], nx, ny, nz, C, k, us, 0); this.vert(c[0], c[1], c[2], nx, ny, nz, C, k, us, vs); this.vert(d[0], d[1], d[2], nx, ny, nz, C, k, 0, vs);
    const q = this.i, o = q.length; if (o + 6 > q.a.length) q.room(6); q.a[o] = q.a[o + 3] = i; q.a[o + 1] = i + 1; q.a[o + 2] = q.a[o + 4] = i + 2; q.a[o + 5] = i + 3; q.length = o + 6; return this;
  }
  /** Adds another mesh to this one. */
  join(f) { const o = this.v; for (const k of ['p', 'n', 'c', 'u']) this[k].add(f[k]); this.i.add(f.i, o); this.v += f.v; return this; }
  tri(a, b, c, color, k = 0) { return this.quad(a, b, c, c, color, k); }
  /** box standing on y; k marks walls that get windows, with nu cells and nv floors */
  box(x, y, z, sx, sy, sz, color, o = {}) {
    const a = sx / 2, b = sz / 2, k = o.k || 0, f = o.nv || 1, nx = k ? Math.max(1, Math.round(sx / (o.cw || 2.9))) : 1, nz = k ? Math.max(1, Math.round(sz / (o.cw || 2.9))) : 1, r = o.r || 0, cr = Math.cos(r), sr = Math.sin(r), t = o.taper || 1, tp = o.top || color;
    const P = (px, py, pz) => { const q = py ? t : 1; px *= q; pz *= q; return [x + px * cr - pz * sr, y + py * sy, z + px * sr + pz * cr]; };
    this.quad(P(-a, 0, b), P(a, 0, b), P(a, 1, b), P(-a, 1, b), color, k, nx, f); this.quad(P(a, 0, -b), P(-a, 0, -b), P(-a, 1, -b), P(a, 1, -b), color, k, nx, f);
    this.quad(P(a, 0, b), P(a, 0, -b), P(a, 1, -b), P(a, 1, b), color, k, nz, f); this.quad(P(-a, 0, -b), P(-a, 0, b), P(-a, 1, b), P(-a, 1, -b), color, k, nz, f);
    this.quad(P(-a, 1, b), P(a, 1, b), P(a, 1, -b), P(-a, 1, -b), tp, 0); if (o.bottom) this.quad(P(-a, 0, -b), P(a, 0, -b), P(a, 0, b), P(-a, 0, b), color, 0); return this;
  }
  /** pitched roof, ridge along x; hip pulls the ridge in */
  roof(x, y, z, sx, rise, sz, color, o = {}) {
    const a = sx / 2, b = sz / 2, h = a - (o.hip || 0), g = o.wall || color, L = [x - a, y, z + b], R = [x + a, y, z + b], l = [x - a, y, z - b], r = [x + a, y, z - b], A = [x - h, y + rise, z], B = [x + h, y + rise, z];
    this.quad(L, R, B, A, color, o.k ?? 12, sx, b * 1.2); this.quad(r, l, A, B, color, o.k ?? 12, sx, b * 1.2); const hk = o.hip ? o.k ?? 12 : 0, hc = o.hip ? color : g; this.quad(R, r, B, B, hc, hk, sz, b); this.quad(l, L, A, A, hc, hk, sz, b);
    this.quad(l, r, R, L, o.under || g, 0); return this;
  }
  cyl(x, y, z, r0, r1, h, color, n = 10, o = {}) {
    const C = col(color), k = o.k || 0, s = this.v, sl = (r0 - r1) / h, q = Math.hypot(1, sl), a0 = o.a0 || 0;
    if (o.flat) { const pt = (i, r, yy) => { const a = a0 + i / n * Math.PI * 2; return [x + Math.sin(a) * r, y + yy, z + Math.cos(a) * r]; }; for (let i = 0; i < n; i++) this.quad(pt(i, r0, 0), pt(i + 1, r0, 0), pt(i + 1, r1, h), pt(i, r1, h), color, k, o.nu || 1, o.nv || 1); }
    else { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, X = Math.sin(a), Z = Math.cos(a); this.vert(x + X * r0, y, z + Z * r0, X / q, sl / q, Z / q, C, k, i, 0); this.vert(x + X * r1, y + h, z + Z * r1, X / q, sl / q, Z / q, C, k, i, 1); } for (let i = 0; i < n; i++) { const a = s + i * 2; this.i.push(a, a + 2, a + 3, a, a + 3, a + 1); } }
    if (r1 > .01) { const T = col(o.top || color), c = this.vert(x, y + h, z, 0, 1, 0, T, 0, 0, 0); for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI * 2; this.vert(x + Math.sin(a) * r1, y + h, z + Math.cos(a) * r1, 0, 1, 0, T, 0, 0, 0); } for (let i = 0; i < n; i++) this.i.push(c, c + 1 + i, c + 2 + i); } return this;
  }
  ball(x, y, z, rx, ry, rz, color, n = 10, wob = 0) {
    const C = col(color), s = this.v, m = Math.max(4, n >> 1); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m * Math.PI, a = i / n * Math.PI * 2, X = Math.sin(t) * Math.sin(a), Y = Math.cos(t), Z = Math.sin(t) * Math.cos(a), w = wob ? 1 + wob * Math.sin(X * 7.3 + x) * Math.cos(Z * 6.1 + Y * 5.7 + z) : 1, l = Math.hypot(X / rx, Y / ry, Z / rz); this.vert(x + X * rx * w, y + Y * ry * w, z + Z * rz * w, X / rx / l, Y / ry / l, Z / rz / l, C, 0, 0, 0); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = s + j * (n + 1) + i, b = a + n + 1; this.i.push(a, b, b + 1, a, b + 1, a + 1); } return this;
  }
  /** a round bar between two points */
  bar(a, b, r, color, n = 6, r2 = r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, D = d.map(v => v / l), C = col(color), s = this.v; let u = Math.abs(D[1]) < .9 ? [D[2], 0, -D[0]] : [1, 0, 0]; const ul = Math.hypot(...u); u = u.map(v => v / ul); const v = [D[1] * u[2] - D[2] * u[1], D[2] * u[0] - D[0] * u[2], D[0] * u[1] - D[1] * u[0]];
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, N = u.map((q, k) => q * Math.cos(t) + v[k] * Math.sin(t)); this.vert(a[0] + N[0] * r, a[1] + N[1] * r, a[2] + N[2] * r, ...N, C, 0, 0, 0); this.vert(b[0] + N[0] * r2, b[1] + N[1] * r2, b[2] + N[2] * r2, ...N, C, 0, 0, 0); }
    for (let i = 0; i < n; i++) { const q = s + i * 2; this.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } return this;
  }
  make() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p.done(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n.done(), 4, true)); g.setAttribute('tint', new THREE.BufferAttribute(this.c.done(), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(this.u.done(), 2)); g.setIndex(this.v > 65535 ? new THREE.BufferAttribute(this.i.done(), 1) : new THREE.BufferAttribute(this.i.done(Uint16Array), 1)); g.computeBoundingSphere(); return g;
  }
}
// kinds: 0 plain, 1 house wall, 2 shop/office wall, 3 school wall, 4 warehouse wall, 5 coral stone, 6 nipa thatch, 7 capiz/church window wall, 12 corrugated roof, 9 glow
const V = s => s.replace('#include <common>', '#include <common>\nattribute vec4 tint; varying vec4 vT; varying vec2 vQ; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=tint; vT.a*=255.; vQ=uv; vL=position;');
const F = s => s.replace('#include <common>', '#include <common>\nvarying vec4 vT; varying vec2 vQ; varying vec3 vL; uniform sampler2D uNoise; uniform float uNight; float gW=0., gB=0.;\nfloat bx(float v,float a,float b,float w){ return smoothstep(a-w,a+w,v)-smoothstep(b-w,b+w,v); }')
  .replace('#include <color_fragment>', `
 vec3 c=vT.rgb*vT.rgb; float k=floor(vT.a+.5); vec3 glow=vec3(0.); float dist=length(vFogW-cameraPosition); vec2 fw=fwidth(vQ)*.75+.001; vec3 gn=abs(normalize(cross(dFdx(vFogW),dFdy(vFogW)))); vec4 nz=texture2D(uNoise,gn.y>.7?vFogW.xz/9.:vec2(vFogW.x+vFogW.z,vFogW.y*1.7)/9.); float cl=1.-smoothstep(60.,500.,dist);
 c*=mix(1.,.84+.32*nz.g,cl);
 if(k>.5&&k<4.5){ vec2 f=fract(vQ), id=floor(vQ); float h=fract(sin(dot(id+floor(vT.rg*255.+.5),vec2(12.98,78.23)))*43758.5); float fade=1.-smoothstep(.25,.7,max(fw.x,fw.y)); float win,fr;
  if(k<1.5){ float door=step(.8,h)*step(vQ.y,1.); win=mix(bx(f.x,.27,.73,fw.x)*bx(f.y,.36,.74,fw.y),bx(f.x,.33,.68,fw.x)*bx(f.y,-.1,.7,fw.y),door); fr=mix(bx(f.x,.23,.77,fw.x)*bx(f.y,.32,.78,fw.y),win,door); vec3 gl=mix(vec3(.05,.065,.075),vec3(.16,.09,.045),door); gl=mix(gl,vec3(.45,.42,.36),(1.-door)*(1.-smoothstep(.015,.03+fw.x,abs(f.x-.5)))*cl); c=mix(c,mix(vec3(.62,.58,.5),vec3(.2,.12,.07),step(.5,h)),fr*fade); c=mix(c,gl,win*fade); glow=vec3(1.,.62,.25)*win*(1.-door)*step(.45,h);
   ${RICH ? `float hb=fract(sin(dot(vT.rgb,vec3(91.7,37.3,63.1)))*4371.3+floor(vL.y*0.)); float nr=1.-smoothstep(25.,80.,dist), lo2=1.-smoothstep(.31,.31+fw.y,vQ.y); if(door<.5){ float ja=smoothstep(.25,.5,abs(fract(vQ.y*26.)-.5)); c=mix(c,mix(c,vec3(.32,.38,.38),ja*.7),win*step(.5,fract(h*7.))*nr); float gr=max(1.-smoothstep(.006,.012+fw.x,abs(fract(f.x*9.)-.5)/9.),1.-smoothstep(.006,.012+fw.y,abs(fract(f.y*7.)-.5)/7.)); c=mix(c,vec3(.75,.73,.68),win*gr*step(.45,fract(h*13.))*nr*.85); float sill=bx(f.x,.2,.8,fw.x)*bx(f.y,.295,.33,fw.y); c=mix(c,vec3(.7,.68,.62),sill*fade); c*=1.-.45*bx(f.x,.22,.78,fw.x)*bx(f.y,.76,.80,fw.y)*fade; c*=1.-.35*win*smoothstep(.6,.74,f.y); } else { float pn=bx(fract(f.x*5.7-.4),.12,.88,.04)*bx(fract(f.y*2.6+.1),.1,.9,.03); c*=mix(.72,1.12,pn*nr+.5*(1.-nr)); } c=mix(c,c*mix(vec3(.52,.60,.56),vec3(.74,.55,.46),step(.5,hb)),lo2*(1.-win)*(1.-fr*fade)*step(.35,hb)*.85);` : ''} }
  else if(k<2.5){ float g=step(vQ.y,1.); win=mix(bx(f.x,.16,.84,fw.x)*bx(f.y,.3,.8,fw.y),bx(f.x,.07,.93,fw.x)*bx(f.y,-.1,.74,fw.y),g); c=mix(c,vec3(.75,.74,.70),bx(f.y,.93,1.1,fw.y)*fade*.7); c=mix(c,mix(vec3(.05,.08,.1),vec3(.12,.13,.13),g*step(.5,h)),win*fade); glow=vec3(1.,.8,.5)*win*step(.35,h); }
  else if(k<3.5){ win=bx(f.x,.12,.88,fw.x)*bx(f.y,.38,.8,fw.y); float j=smoothstep(.4,.5,abs(fract(vQ.y*14.)-.5)); c=mix(c,mix(vec3(.10,.13,.14),vec3(.35,.42,.42),j*cl),win*fade); c=mix(c,vec3(.10,.28,.13),bx(f.y,-.1,.14,fw.y)*fade); }
  else { c*=.9+.1*sin(vQ.x*60.)*cl; win=bx(f.x,.3,.7,fw.x)*bx(f.y,-.1,.6,fw.y)*step(.86,h); c=mix(c,c*.4,win*fade); }
  c*=mix(.72,1.,smoothstep(0.,.12,vQ.y)); gW=win*fade*(k<3.5?1.:0.); ${RICH ? 'float ds=texture2D(uNoise,vec2((vFogW.x+vFogW.z)*.9,vFogW.y*.07)).g; c*=1.-.12*smoothstep(.52,.8,ds)*cl*(1.-gW); c=mix(c,c*vec3(.86,.83,.78),nz.r*.8);' : ''} gB=nz.g*.02*cl*(1.-gW)+fr*fade*.03; }
 else if(k>4.5&&k<5.5||k>6.5&&k<7.5){ vec2 b=vec2(vFogW.x+vFogW.z,vFogW.y)/vec2(1.1,.55); b.x+=.5*mod(floor(b.y),2.); vec2 f=min(fract(b),1.-fract(b)); float h=fract(sin(dot(floor(b),vec2(41.3,289.1)))*4375.5); float mo=1.-smoothstep(.02,.09,min(f.x*2.,f.y)); vec4 st=texture2D(uNoise,vec2(vFogW.x+vFogW.z,vFogW.y*.35)/21.); c*=mix(1.,(.86+.26*h)*(1.-.35*mo),cl); c*=.72+.5*st.r; c=mix(c,c*vec3(.42,.46,.40),smoothstep(.55,.78,st.g)*.7);
  if(k>6.){ vec2 q=(fract(vQ)-.5)*vec2(1.,1.); float ar=min(smoothstep(.17,.16,abs(q.x)),max(step(q.y,.12)*step(-.28,q.y),smoothstep(.17,.16,length(q-vec2(0.,.12))))); c=mix(c,vec3(.06,.07,.08),ar); glow=vec3(1.,.7,.3)*ar*.6; } }
 else if(k>5.5&&k<6.5){ c*=.72+.5*texture2D(uNoise,vec2((vFogW.x+vFogW.z)*1.3,vFogW.y*.5)/2.).a*cl+.2; }
 else if(k>11.5){ float w=vQ.x*4., af=1.-smoothstep(.12,.42,fwidth(w)); c*=1.+.16*sin(w*6.283)*af; gB=.022*sin(w*6.283)*af; float sh=fract(vQ.y/1.9); c*=1.-.22*(1.-smoothstep(.01,.03+fwidth(vQ.y),sh))*cl; c*=.86+.28*texture2D(uNoise,vec2(floor(vQ.x/.8)*.137,floor(vQ.y/1.9)*.31)).g; vec4 ru=texture2D(uNoise,vFogW.xz/31.); c=mix(c,vec3(.21,.095,.05),smoothstep(.56,.8,ru.g)*.6); }
 else if(k>8.5&&k<9.5){ glow=c*2.; }
 ${RICH ? 'float gl0=dot(c,vec3(.3,.59,.11)); c=mix(vec3(gl0),c,.94);' : ''} diffuseColor.rgb=c;`)
  .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.07,gW); if(vT.a>11.5&&vT.a<12.5) roughnessFactor=.62;').replace('#include <normal_fragment_maps>', RICH ? 'normal=bump(normal,gB);' : '').replace('void main() {', (RICH ? BUMP : '') + 'void main() {')
  .replace('#include <opaque_fragment>', 'outgoingLight+=glow*(k>8.5&&k<9.5?1.:uNight*.75);\n#include <opaque_fragment>');
export const solid = dress(Mat(), V, F);
export const solid2 = dress(Mat({ side: THREE.DoubleSide }), V, F); solid2.customProgramCacheKey = () => 'solid2';
/** Indoors: the same paint, with a warm lamp light that grows at night. */
export const uHome = { value: .2 }, solidIn = dress(Mat(), V, s => F(s).replace('uniform float uNight;', 'uniform float uNight; uniform float uHome;').replace('outgoingLight+=glow*(', 'outgoingLight+=c*vec3(1.,.87,.70)*uHome;\noutgoingLight+=glow*('), { uHome }); solidIn.customProgramCacheKey = () => 'solidIn';
export function mesh(geo, x = 0, y = 0, z = 0, two) { const m = new THREE.Mesh(geo.make ? geo.make() : geo, two ? solid2 : solid); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; return m; }

// ---------- colliders, in a grid of 64 m cells
const cells = new Map(), K = (i, j) => i * 8192 + j;
export function addBox(b) { // x,z centre; hw,hl half sizes; a angle; y0 bottom; y1 top; rise = pitched roof on top
  b.c = Math.cos(b.a || 0); b.s = Math.sin(b.a || 0); b.rise ||= 0; const r = Math.hypot(b.hw, b.hl) + 1; b.k = [];
  for (let i = Math.floor((b.x - r) / 64); i <= Math.floor((b.x + r) / 64); i++) for (let j = Math.floor((b.z - r) / 64); j <= Math.floor((b.z + r) / 64); j++) { const k = K(i, j); b.k.push(k); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(b); } return b;
}
export function dropBoxes(list) { const ks = new Set(), s = new Set(list); for (const b of list) for (const k of b.k) ks.add(k); for (const k of ks) { const l = cells.get(k)?.filter(b => !s.has(b)); if (l?.length) cells.set(k, l); else cells.delete(k); } }
const at = (x, z) => cells.get(K(Math.floor(x / 64), Math.floor(z / 64)));
const topAt = (b, x, z, m) => { const dx = x - b.x, dz = z - b.z, p = dx * b.c + dz * b.s, q = -dx * b.s + dz * b.c; if (Math.abs(p) > b.hw + m || Math.abs(q) > b.hl + m) return null; return b.y1 + (b.slope ? b.slope * p : 0) + b.rise * Math.max(0, 1 - Math.abs(q) / b.hl); };
/** Highest thing under the feet, not above y+step. */
export function floorAt(x, z, y, step = .75) { let m = -1e9; const l = at(x, z); if (l) for (const b of l) { const t = topAt(b, x, z, .1); if (t !== null && t > m && t <= y + step) m = t; } return m; }
/** Pushes a standing body (radius r, feet at p.y) out of walls. Returns true on contact. */
export function pushOut(p, r, tall = 1.7) {
  let hit = false; const l = at(p.x, p.z); if (l) for (const b of l) { const t = topAt(b, p.x, p.z, r); if (t === null || t <= p.y + .75 || b.y0 > p.y + tall) continue; const dx = p.x - b.x, dz = p.z - b.z; let u = dx * b.c + dz * b.s, v = -dx * b.s + dz * b.c; const a = b.hw + r - Math.abs(u), e = b.hl + r - Math.abs(v); if (a < 0 || e < 0) continue; if (a < e) u += (u < 0 ? -a : a); else v += (v < 0 ? -e : e); p.x = b.x + u * b.c - v * b.s; p.z = b.z + u * b.s + v * b.c; hit = true; }
  return hit;
}
/** The face of the wall nearest to a point: where a mark belongs and which way it looks. */
export function wallAt(x, y, z) { let r = null, bd = .7; const l = at(x, z); if (l) for (const b of l) { const t = topAt(b, x, z, .45); if (t === null || y > t + .45 || y < b.y0) continue; const dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.s, v = -dx * b.s + dz * b.c, a = Math.abs(b.hw - Math.abs(u)), e = Math.abs(b.hl - Math.abs(v)), h = Math.abs(t - y), m = Math.min(a, e, h); if (m >= bd) continue; bd = m; if (m === h) { r = { x, y: t, z, nx: 0, ny: 1, nz: 0 }; continue; } const U = m === a ? Math.sign(u) * b.hw : u, W = m === a ? v : Math.sign(v) * b.hl, s = m === a ? Math.sign(u) : Math.sign(v); r = { x: b.x + U * b.c - W * b.s, y, z: b.z + U * b.s + W * b.c, nx: m === a ? s * b.c : -s * b.s, ny: 0, nz: m === a ? s * b.s : s * b.c }; } return r; }
/** Is the camera inside something? */
export function blocked(x, y, z) { const l = at(x, z); if (l) for (const b of l) { const t = topAt(b, x, z, .25); if (t !== null && y < t + .2 && y > b.y0) return true; } return false; }
