// Sky, sun, stars and drifting clouds, for four times of day.
import * as THREE from 'three';
import { U, rng } from './world.js';

export const TIMES = {
  morning: { label: 'Morning', az: 1.9, el: .5, sun: '#fff0d6', si: 3.0, sky: '#9fc4ec', gnd: '#8a8f63', hi: 2.1, top: '#2c66b4', mid: '#7fb0dd', haze: '#c3d9e6', sh: '#ffe9c4', cl: '#ffffff', cs: '#8fa3b8', ex: .92, night: 0 },
  noon: { label: 'Midday', az: .7, el: 1.12, sun: '#fffaf0', si: 3.4, sky: '#a9cdf2', gnd: '#8f9566', hi: 2.1, top: '#1f5cb0', mid: '#6ea8de', haze: '#bdd6e8', sh: '#f4f0dc', cl: '#ffffff', cs: '#93a6ba', ex: .86, night: 0 },
  sunset: { label: 'Sunset', az: -1.75, el: .13, sun: '#ffb066', si: 3.1, sky: '#a58fc0', gnd: '#7d6552', hi: 1.7, top: '#2f3f7c', mid: '#c98a86', haze: '#e3a884', sh: '#ffb45e', cl: '#ffd9b4', cs: '#7e6684', ex: 1.0, night: .12 },
  night: { label: 'Night', az: 2.4, el: .8, sun: '#a9bfff', si: .75, sky: '#4a5f9c', gnd: '#23283a', hi: 1.7, top: '#050a1c', mid: '#0e1a38', haze: '#1b2a4a', sh: '#31446f', cl: '#5a6b94', cs: '#1c2542', ex: 1.15, night: 1 },
};
export class Sky {
  constructor(scene, renderer, opt) {
    this.scene = scene; this.renderer = renderer;
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = opt.shadow > 0; const s = this.sun.shadow; s.mapSize.set(opt.shadow || 512, opt.shadow || 512); s.bias = -.0006; s.normalBias = .05; s.camera.near = 1; s.camera.far = 900; this.setSpan(60);
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1.5); scene.add(this.sun, this.sun.target, this.hemi); scene.fog = new THREE.FogExp2('#fff', 1e-9);
    this.u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, uHaze: U.uHaze, uSunHaze: U.uSunHaze, uSun: U.uSun, uNight: U.uNight };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u,
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,mid,uHaze,uSunHaze,uSun; uniform float uNight;
      float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
      void main(){ vec3 r=normalize(d); float y=max(r.y,0.); float s=max(0.,dot(r,uSun)); vec3 c=mix(uHaze,mid,smoothstep(0.,.22,y)); c=mix(c,top,smoothstep(.12,.85,y));
       c=mix(c,uSunHaze,pow(s,6.)*.75*(1.-smoothstep(0.,.5,y))); c+=uSunHaze*(pow(s,90.)*.28+smoothstep(.99955,.9998,s)*mix(9.,1.2,uNight));
       vec3 q=floor(r*210.); float st=step(.9965,h3(q))*smoothstep(.55,.0,length(fract(r*210.)-.5)); c+=st*smoothstep(.3,1.,uNight)*smoothstep(.02,.3,y);
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }` })); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.makeClouds(opt.clouds);
  }
  setSpan(r) { const c = this.sun.shadow.camera; if (this.span === r) return; this.span = r; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); }
  makeClouds(n) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), R = rng(11);
    for (let i = 0; i < 90; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * 74, r = 16 + R() * 34 * (1 - q / 110), x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q * .8, h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, 'rgba(255,255,255,.34)'); h.addColorStop(.6, 'rgba(255,255,255,.16)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.fillRect(0, 0, 256, 256); }
    const t = new THREE.CanvasTexture(cv); const P = 24; this.K = n * P; const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
    this.cl = []; for (let i = 0; i < n; i++) { const w = 380 + R() * 900, c = { x: (R() - .5) * 60000, y: 1250 + R() * 750, z: (R() - .5) * 60000, p: [] }; for (let k = 0; k < P; k++) { const a = R() * 6.28, d = Math.sqrt(R()), up = Math.pow(R(), 1.6) * (1 - d * .75); c.p.push([Math.cos(a) * d * w, up * w * .62, Math.sin(a) * d * w * .7, w * (.24 + .24 * R()) * (1 - .35 * d), up, R() * 6.28]); } this.cl.push(c); }
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(this.K * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(this.K * 2), 2); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('a', this.a); geo.setAttribute('b', this.b);
    this.cu = { t: { value: t }, cl: { value: new THREE.Color() }, cs: { value: new THREE.Color() }, uHaze: U.uHaze, uSunHaze: U.uSunHaze, uSun: U.uSun };
    this.clouds = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.cu,
      vertexShader: 'attribute vec4 a; attribute vec2 b; varying vec2 v; varying float up,ds; varying vec3 rd; void main(){ vec4 m=viewMatrix*vec4(a.xyz,1.); float c=cos(b.y),s=sin(b.y); m.xy+=mat2(c,s,-s,c)*position.xy*a.w; v=uv; up=b.x+position.y*c*.28+position.x*s*.28; ds=length(m.xyz); rd=a.xyz-cameraPosition; gl_Position=projectionMatrix*m; }',
      fragmentShader: `uniform sampler2D t; uniform vec3 cl,cs,uHaze,uSunHaze,uSun; varying vec2 v; varying float up,ds; varying vec3 rd;
      void main(){ float al=texture2D(t,v).a; al=smoothstep(.12,.85,al); al*=smoothstep(60.,700.,ds)*(1.-smoothstep(24000.,31000.,ds)); if(al<.004) discard; float s=pow(max(0.,dot(normalize(rd),uSun)),8.);
      vec3 c=mix(cs,cl,smoothstep(-.12,.5,up)); c+=uSunHaze*s*.35; c=mix(c,uHaze,1.-exp(-ds/21000.)); gl_FragColor=vec4(c,al*.92);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.clouds.frustumCulled = false; this.clouds.renderOrder = 5; this.scene.add(this.clouds); this.next = 0;
  }
  set(name) {
    const t = this.t = TIMES[name] || TIMES.morning, d = U.uSun.value.set(Math.cos(t.el) * Math.sin(t.az), Math.sin(t.el), Math.cos(t.el) * Math.cos(t.az)); d.normalize();
    this.sun.color.set(t.sun); this.sun.intensity = t.si; this.hemi.color.set(t.sky); this.hemi.groundColor.set(t.gnd); this.hemi.intensity = t.hi; this.u.top.value.set(t.top); this.u.mid.value.set(t.mid); U.uHaze.value.set(t.haze); U.uSunHaze.value.set(t.sh); U.uNight.value = t.night;
    this.cu.cl.value.set(t.cl); this.cu.cs.value.set(t.cs); this.renderer.toneMappingExposure = t.ex; this.next = 0;
  }
  update(cam, focus, time) {
    this.dome.position.copy(cam); const s = this.sun, step = this.span * 2 / s.shadow.mapSize.x * 4, f = this.f ||= new THREE.Vector3(); f.set(Math.round(focus.x / step) * step, Math.round(focus.y / step) * step, Math.round(focus.z / step) * step);
    s.target.position.copy(f); s.position.copy(f).addScaledVector(U.uSun.value, 420);
    if (time > this.next) { // clouds wrap around the viewer; back to front so they blend properly
      this.next = time + .25; const L = [], w = 60000, dr = time * 5;
      for (const c of this.cl) { const x = ((c.x + dr - cam.x) % w + w * 1.5) % w - w / 2 + cam.x, z = ((c.z - cam.z) % w + w * 1.5) % w - w / 2 + cam.z; for (const p of c.p) { const a = x + p[0], b = c.y + p[1], d = z + p[2]; L.push([(a - cam.x) ** 2 + (b - cam.y) ** 2 + (d - cam.z) ** 2, a, b, d, p[3], p[4], p[5]]); } }
      L.sort((a, b) => b[0] - a[0]); L.forEach((l, i) => { this.a.setXYZW(i, l[1], l[2], l[3], l[4]); this.b.setXY(i, l[5], l[6]); }); this.a.needsUpdate = this.b.needsUpdate = true;
    }
  }
}
