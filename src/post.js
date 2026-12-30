// The camera's finish on Medium and High: contact shadows, glow, film colour.
import * as THREE from 'three';

const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  constructor(r, high) {
    this.r = r; this.high = high; const H = THREE.HalfFloatType, t = o => new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false, ...o }); this.main = t({ samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.ao = t({ type: THREE.UnsignedByteType }); this.b = Array.from({ length: 5 }, () => t());
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera(); const m = (f, u, o) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + f, uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), depthTest: false, depthWrite: false, toneMapped: false, ...o });
    this.mAO = m(`uniform sampler2D d; uniform mat4 ip; uniform vec2 px; uniform float ps; 
     vec3 P(vec2 u){ vec4 q=ip*vec4(vec3(u,texture2D(d,u).r)*2.-1.,1.); return q.xyz/q.w; }
     void main(){ vec3 p=P(v); float z=-p.z; if(z>140.){ gl_FragColor=vec4(1.); return; } vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,e=p-P(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float R=.9+z*.018, rp=min(.22,R*ps/z), an=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))), o=0.; const float N=${high ? 14 : 8}.;
      for(float i=0.;i<N;i++){ float t=(i+.5)/N, g=an+i*2.39996; vec2 u=v+vec2(cos(g)*px.x/px.y,sin(g))*rp*t; vec3 w=P(u)-p; float l=dot(w,w); o+=max(0.,dot(w,n)-.012*z*.12-.02)/(l+.06)*max(0.,1.-l/(R*R))*sqrt(l); }
      gl_FragColor=vec4(mix(clamp(1.-o*2.3/N,0.,1.),1.,smoothstep(70.,140.,z))); }`, { d: null, ip: new THREE.Matrix4(), px: new THREE.Vector2(), ps: 1 });
    this.mD = m('uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 s=min(texture2D(t,v+px*(vec2(i&1,i>>1)*2.-1.)).rgb,vec3(14.)); if(th>0.){ float l=max(s.r,max(s.g,s.b)); s*=max(0.,l-th)/max(l,.001); } c+=s; } gl_FragColor=vec4(c*.25,1.); }', { t: null, px: new THREE.Vector2(), th: 0 });
    this.mU = m('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) c+=texture2D(t,v+px*vec2(i,j)).rgb*(i==0?2.:1.)*(j==0?2.:1.); gl_FragColor=vec4(c/16.*.8,1.); }', { t: null, px: new THREE.Vector2() }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mC = m(`uniform sampler2D t,o,b,d; uniform vec2 px; uniform float night,ti,nr,fr;
     float lz(vec2 u){ float z=texture2D(d,u).r*2.-1.; return 2.*nr*fr/(fr+nr-z*(fr-nr)); }
     void main(){ vec3 c=texture2D(t,v).rgb; float z=lz(v), a=0., w=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ vec2 u=v+px*vec2(i,j)*1.3; float k=max(.001,1.-abs(lz(u)-z)/(z*.04+.05)); a+=texture2D(o,u).r*k; w+=k; } a/=w; c*=mix(vec3(.10,.12,.17),vec3(1.),a)*.0+mix(a,1.,.12); c+=texture2D(b,v).rgb*mix(.10,.2,night);
      vec2 q=v-.5; c*=1.-dot(q,q)*.5; c*=.93; gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 g=gl_FragColor.rgb; float l=dot(g,vec3(.3,.59,.11)); g=mix(vec3(l),g,1.02); g=mix(g,g*g*(3.-2.*g),.5); g+=mix(vec3(-.004,.002,.012),vec3(.012,.004,-.012),smoothstep(.15,.8,l)); g+=(fract(sin(dot(gl_FragCoord.xy+ti,vec2(12.9898,78.233)))*43758.5)-.5)*.014; gl_FragColor=vec4(g,1.); }`, { t: null, o: null, b: null, d: null, px: new THREE.Vector2(), night: 0, ti: 0, nr: 1, fr: 2 }, { toneMapped: true });
  }
  size(w, h) { w = Math.max(8, w | 0); h = Math.max(8, h | 0); this.w = w; this.h = h; this.main.setSize(w, h); this.ao.setSize(w >> 1, h >> 1); this.b.forEach((t, i) => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); }
  pass(m, to, set) { for (const k in set) m.uniforms[k].value?.set && set[k].length ? m.uniforms[k].value.set(...set[k]) : m.uniforms[k].value = set[k]; this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  render(scene, cam, night, time) {
    const { r, main, w, h } = this, ac = r.autoClear; r.setRenderTarget(main); r.clear(); r.render(scene, cam); this.info = { tri: r.info.render.triangles, calls: r.info.render.calls }; const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    this.mAO.uniforms.ip.value.copy(cam.projectionMatrixInverse); this.pass(this.mAO, this.ao, { d: main.depthTexture, px: [1 / w, 1 / h], ps: cam.projectionMatrix.elements[5] / 2 });
    let s = main.texture; this.b.forEach((t, i) => { this.pass(this.mD, t, { t: s, px: [.5 / t.width, .5 / t.height], th: i ? 0 : 1.05 }); s = t.texture; }); r.autoClear = false; for (let i = 4; i > 0; i--) this.pass(this.mU, this.b[i - 1], { t: this.b[i].texture, px: [1 / this.b[i].width, 1 / this.b[i].height] });
    this.pass(this.mC, null, { t: main.texture, o: this.ao.texture, b: this.b[0].texture, d: main.depthTexture, px: [2 / w, 2 / h], night, ti: time % 10, nr: cam.near, fr: cam.far }); r.autoClear = ac; r.shadowMap.autoUpdate = sh;
  }
}
