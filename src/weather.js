// Rain, wind and lightning.
import * as THREE from 'three';
import { U, RICH } from './world.js';

export const WEATHER = { sunny: { label: 'Sunny', rain: 0, wind: 1 }, rainy: { label: 'Rainy', rain: .55, wind: 1.7 }, stormy: { label: 'Stormy', rain: 1, wind: 3.4 } };
/** Bohol is mostly sunny. Never repeats the weather it already has. */
export const roll = not => { const K = ['sunny', 'sunny', 'sunny', 'rainy', 'rainy', 'stormy'].filter(k => k !== not); return K[Math.random() * K.length | 0]; };
export class Weather {
  constructor(scene, game) {
    this.g = game; this.w = WEATHER.sunny; const n = this.n = RICH ? 7000 : 2200, p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); this.u = { t: { value: 0 }, w: { value: new THREE.Vector2() }, col: { value: new THREE.Color() }, o: { value: 0 } };
    this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `attribute float e; uniform float t; uniform vec2 w; varying float a; void main(){ vec3 S=vec3(44.,26.,44.); float v=21.+position.x*7.; vec3 d=vec3(w.x,-v,w.y); vec3 p=position*S+d*t; p=mod(p-cameraPosition,S)-S*.5+cameraPosition; p+=d*e*.03; float l=length(p-cameraPosition); a=smoothstep(.6,3.,l)*(1.-smoothstep(14.,22.,l))*(1.-e*.7); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `uniform vec3 col; uniform float o; varying float a; void main(){ gl_FragColor=vec4(col,a*o);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.rain.frustumCulled = false; this.rain.renderOrder = 8; this.rain.visible = false; scene.add(this.rain);
    this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5.5, 8), side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false })); this.bolt.frustumCulled = false; this.bolt.visible = false; scene.add(this.bolt); this.next = 4; this.fl = 0; this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  }
  set(k) { this.w = WEATHER[k] || WEATHER.sunny; const { rain, wind } = this.w; this.rain.visible = rain > 0; this.rain.geometry.setDrawRange(0, Math.floor(this.n * rain) * 2); this.u.o.value = .16 + rain * .16; this.u.w.value.set((wind - 1) * 3.1, (wind - 1) * 1.4); U.uWind.value = wind; U.uWet.value = rain ? .7 + rain * .3 : 0; this.next = 3; this.fl = 0; this.bolt.visible = false; }
  strike(cam) {
    const a = Math.atan2(-cam.matrixWorld.elements[8], -cam.matrixWorld.elements[10]) + (Math.random() - .5) * 2.2, D = 1300 + Math.random() * 2600, c = cam.position, P = [], I = []; let n = 0; const go = (x, y, z, w, end) => { while (y > end) { const l = 40 + Math.random() * 70, nx = x + (Math.random() - .5) * 90, nz = z + (Math.random() - .5) * 90, ny = y - l, px = Math.cos(a) * w, pz = -Math.sin(a) * w; P.push(x - px, y, z - pz, x + px, y, z + pz, nx - px, ny, nz - pz, nx + px, ny, nz + pz); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 4; if (w > 3 && Math.random() < .22) go(nx, ny, nz, w * .4, ny - 260); x = nx; y = ny; z = nz; } };
    go(c.x + Math.sin(a) * D, 1500, c.z + Math.cos(a) * D, D / 420 + 1, 10); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.bolt.geometry.dispose(); this.bolt.geometry = g; this.bolt.visible = true; this.fl = 1; this.g.snd.thunder(D / 900);
  }
  update(dt, cam) {
    this.u.t.value = (this.u.t.value + dt) % 3600; this.u.col.value.copy(U.uHaze.value).multiplyScalar(1.5).addScalar(.06); if (this.w !== WEATHER.stormy) { U.uFlash.value = 0; return; } if ((this.next -= dt) < 0) { this.next = 5 + Math.random() * 10; this.strike(cam); } if (this.fl > 0) { this.fl -= dt * 2.4; const f = Math.max(0, this.fl); this.bolt.visible = f > .45; U.uFlash.value = this.calm ? 0 : f * (f > .7 || f < .5 ? 1 : .35); } else U.uFlash.value = 0;
  }
}
