// Sky, sun, stars and drifting clouds, for four times of day.
import * as THREE from 'three';
import { U, RICH, rng } from './world.js';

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
    this.u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, uHaze: U.uHaze, uSunHaze: U.uSunHaze, uSun: U.uSun, uNight: U.uNight, uNoise: U.uNoise, uTime: U.uTime, uFlash: U.uFlash, cv: { value: 0 }, env: { value: 0 }, cl: { value: new THREE.Color() }, cs: { value: new THREE.Color() } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u,
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,mid,uHaze,uSunHaze,uSun; uniform float uNight,uTime,env,uFlash,cv; uniform vec3 cl,cs; uniform sampler2D uNoise;
      float cd(vec2 p){ vec2 w=uTime*vec2(.0011,.0006); vec4 a=texture2D(uNoise,p*.045+w), b=texture2D(uNoise,p*.17+w*1.7), c=texture2D(uNoise,p*.61+w*2.6); return a.r*.62+b.r*.26+b.g*.10+c.g*.13; }
      float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
      void main(){ vec3 r=normalize(d); float y=max(r.y,0.); float s=max(0.,dot(r,uSun)); vec3 c=mix(uHaze,mid,smoothstep(0.,.22,y)); c=mix(c,top,smoothstep(.12,.85,y));
       c=mix(c,uSunHaze,pow(s,6.)*.75*(1.-smoothstep(0.,.5,y))); c+=uSunHaze*(pow(s,90.)*.28+smoothstep(.99955,.9998,s)*mix(${RICH ? '26.' : '9.'},1.2,uNight)*(1.-env));
       vec3 q=floor(r*210.); float st=step(.9965,h3(q))*smoothstep(.55,.0,length(fract(r*210.)-.5)); c+=st*(1.-step(.1,cv))*smoothstep(.3,1.,uNight)*smoothstep(.02,.3,y);
       ${RICH ? `if(r.y>.004){ vec2 p=r.xz/(r.y+.09)*3.2; float e=cd(p), k=smoothstep(.53-cv*.42,.74-cv*.34,e), t=cd(p+normalize(uSun.xz+.001)*.34); float li=clamp(.62+(e-t)*3.4,0.,1.); vec3 q2=mix(cs,cl,li)*mix(1.,.82,smoothstep(.62,.85,e)); q2+=uSunHaze*pow(s,10.)*.5*(1.-k*.6); float ci=smoothstep(.5,.8,texture2D(uNoise,p*vec2(.05,.16)+uTime*.0004).r)*.22; c=mix(c,cl,ci*smoothstep(.05,.4,y)*(1.-uNight*.8)); c=mix(c,mix(uHaze,q2,smoothstep(.02,.2,y)),k*.94*smoothstep(.004,.07,y)); }` : ''}
       c+=vec3(.55,.6,.8)*uFlash*(1.-env); gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }` })); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.makeClouds(opt.clouds); if (RICH) { this.clouds.visible = false; this.pm = new THREE.PMREMGenerator(renderer); }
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
  set(name, wx = 'sunny') {
    let t = TIMES[name] || TIMES.morning; const wet = { rainy: 1, stormy: 2 }[wx] || 0; if (wet) { const G = (c, k, m) => { const q = new THREE.Color(c), l = (q.r * .3 + q.g * .59 + q.b * .11) * m; return '#' + q.lerp(new THREE.Color(l * .94, l, l * 1.07), k).getHexString(); }, s = wet > 1; t = { ...t, si: t.si * (s ? .1 : .24), hi: t.hi * (s ? .95 : 1.35), sun: G(t.sun, .8, 1), sky: G(t.sky, .85, 1), gnd: G(t.gnd, .5, .8), top: G(t.top, .9, s ? 1 : 2), mid: G(t.mid, .9, s ? .38 : .75), haze: G(t.haze, .9, s ? .4 : .72), sh: G(t.sh, .95, s ? .3 : .6), cl: G(t.cl, .9, s ? .3 : .62), cs: G(t.cs, .9, s ? .3 : .75) }; } this.u.cv.value = wet ? (wet > 1 ? 1 : .8) : 0; U.uDens.value = (wet > 1 ? 4.6 : wet ? 2.6 : 1) / 26000;
    if (wet && t.night > .5) t.hi *= 2.2; this.t = t; this.hb = 0; const d = U.uSun.value.set(Math.cos(t.el) * Math.sin(t.az), Math.sin(t.el), Math.cos(t.el) * Math.cos(t.az)); d.normalize();
    this.sun.color.set(t.sun); this.sun.intensity = t.si; this.hemi.color.set(t.sky); this.hemi.groundColor.set(t.gnd); this.hemi.intensity = t.hi; this.u.top.value.set(t.top); this.u.mid.value.set(t.mid); U.uHaze.value.set(t.haze); U.uSunHaze.value.set(t.sh); U.uNight.value = t.night;
    this.cu.cl.value.set(t.cl); this.cu.cs.value.set(t.cs); this.renderer.toneMappingExposure = t.ex * (RICH ? { morning: 1.04, noon: .84, sunset: 1.0, night: 2.1 }[name] || 1.04 : 1); this.next = 0; this.u.cl.value.set(t.cl); this.u.cs.value.set(t.cs); if (RICH) { this.sun.intensity = t.si * 1.32; this.hemi.intensity = t.hi * (t.night > .5 ? 1 : .62); if (t.night) { this.hemi.color.lerp(new THREE.Color(t.night > .5 ? '#7f8cab' : '#b9a79c'), .65); if (t.night > .5) this.sun.color.lerp(new THREE.Color('#dfe6f5'), .5); } this.scene.environmentIntensity = t.night > .5 ? .7 : t.night ? .38 : .55; const s = new THREE.Scene(), m = this.dome.clone(); m.position.set(0, 0, 0); m.scale.setScalar(50); s.add(m); this.u.env.value = 1; const e = this.pm.fromScene(s, 0, .1, 200); this.u.env.value = 0; this.env?.dispose(); this.env = e; this.scene.environment = e.texture; }
  }
  update(cam, focus, time) {
    this.hb ??= 0; if (this.hb !== U.uFlash.value) { this.hemi.intensity += (U.uFlash.value - this.hb) * 5; this.hb = U.uFlash.value; }
    this.dome.position.copy(cam); const s = this.sun, step = this.span * 2 / s.shadow.mapSize.x * 4, f = this.f ||= new THREE.Vector3(); f.set(Math.round(focus.x / step) * step, Math.round(focus.y / step) * step, Math.round(focus.z / step) * step);
    s.target.position.copy(f); s.position.copy(f).addScaledVector(U.uSun.value, 420);
    if (!RICH && time > this.next) { // clouds wrap around the viewer; back to front so they blend properly
      this.next = time + .25; const L = [], w = 60000, dr = time * 5;
      for (const c of this.cl) { const x = ((c.x + dr - cam.x) % w + w * 1.5) % w - w / 2 + cam.x, z = ((c.z - cam.z) % w + w * 1.5) % w - w / 2 + cam.z; for (const p of c.p) { const a = x + p[0], b = c.y + p[1], d = z + p[2]; L.push([(a - cam.x) ** 2 + (b - cam.y) ** 2 + (d - cam.z) ** 2, a, b, d, p[3], p[4], p[5]]); } }
      L.sort((a, b) => b[0] - a[0]); L.forEach((l, i) => { this.a.setXYZW(i, l[1], l[2], l[3], l[4]); this.b.setXY(i, l[5], l[6]); }); this.a.needsUpdate = this.b.needsUpdate = true;
    }
  }
}
