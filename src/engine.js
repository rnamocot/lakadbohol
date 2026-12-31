// Engine sounds. Each one is a short recording made on the spot, one burst per cylinder firing, then played faster as the revs rise.
const TAU = 6.2832;
// base: firings per second in the recording; ring: [Hz, decay, loudness]; idle/top: firings per second in use; gears: road speed (0..1) where each gear runs out
const E = {
  motor: { ring: [[92, 26, 1], [205, 40, .75], [430, 70, .5], [980, 130, .24]], hiss: .3, idle: 13, top: 82, gears: [.2, .36, .54, .76, 1.04], vol: .5, odd: .1 },
  jeepney: { ring: [[58, 20, 1], [128, 34, .8], [310, 80, .35], [1750, 240, .3], [2600, 330, .16]], hiss: .22, idle: 21, top: 88, gears: [.18, .36, .6, 1.05], vol: .5, odd: .16 },
  sport: { ring: [[74, 30, 1], [160, 46, .9], [340, 70, .7], [760, 120, .4], [1500, 210, .2]], hiss: .2, idle: 40, top: 330, gears: [.18, .32, .48, .67, .85, 1.04], vol: .42, odd: .05 },
  bus: { ring: [[46, 16, 1], [104, 30, .8], [260, 70, .35], [1500, 230, .24]], hiss: .25, idle: 26, top: 92, gears: [.2, .45, .75, 1.05], vol: .5, odd: .12 },
  boat: { ring: [[66, 30, 1], [150, 48, .8], [360, 90, .45], [820, 170, .2]], hiss: .34, idle: 7, top: 34, gears: [1.05], vol: .5, odd: .14 },
  heli: { slap: 1, idle: 4, top: 13.5, vol: .85 },
};
const made = {};
function record(c, k, base) {
  if (made[k + base]) return made[k + base]; const D = E[k], n = D.slap ? 6 : 16, sr = c.sampleRate, L = Math.round(sr * n / base), b = c.createBuffer(1, L, sr), d = b.getChannelData(0), per = L / n; let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 1073741823.5 - 1;
  for (let i = 0; i < n; i++) { const a = 1 + (D.odd || .06) * rnd() * 2, at = Math.round(i * per + (D.slap ? 0 : rnd() * per * .025)), len = Math.min(L, Math.round(sr * (D.slap ? .11 : .09))); let lp = 0;
    for (let q = 0; q < len; q++) { const t = q / sr, j = (at + q + L) % L; if (D.slap) { const e = Math.exp(-t * 34) * Math.min(1, t * 260), e2 = Math.exp(-t * 60) * Math.min(1, t * 700); lp += (rnd() - lp) * .16; d[j] += a * (Math.sin(TAU * (64 - t * 160) * t) * e * .95 + lp * e2 * 1.5 + Math.sin(TAU * 190 * t) * e2 * .3); } else { let v = 0; for (const [f, dc, g] of D.ring) v += Math.sin(TAU * f * t + .3) * Math.exp(-dc * t) * g; lp += (rnd() - lp) * .5; d[j] += a * (v + lp * D.hiss * 2.4 * Math.exp(-85 * t)) * Math.min(1, t * 900); } } }
  let m = 0; for (let i = 0; i < L; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < L; i++) d[i] = Math.tanh(d[i] / m * 1.5) * .8; return made[k + base] = b;
}
export class Engine {
  constructor(snd, k) {
    const c = this.c = snd.c, D = this.D = E[k] || E.motor; this.k = k; this.snd = snd; this.f = D.idle; this.gear = 0; this.cut = 0; this.pop = false; this.out = c.createGain(); this.out.gain.value = 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 900; this.lp.connect(this.out); this.pan = c.createStereoPanner?.(); if (this.pan) this.out.connect(this.pan).connect(snd.m); else this.out.connect(snd.m);
    this.src = []; const B = D.slap ? [D.top] : [D.idle * 1.5, D.top * .62]; this.L = B.map(b => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = record(c, E[k] ? k : 'motor', b); s.loop = true; g.gain.value = 0; s.connect(g).connect(this.lp); s.start(0, Math.random() * .4); this.src.push(s); return { s, g, b }; });
    if (D.slap) { const w = this.wh = c.createOscillator(), w2 = this.w2 = c.createOscillator(), g = this.wg = c.createGain(), n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = this.ng = c.createGain(); w.type = 'sine'; w2.type = 'triangle'; g.gain.value = 0; w.connect(g); w2.connect(g); g.connect(this.out); n.buffer = snd.nb; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 1500; nf.Q.value = .6; ng.gain.value = 0; n.connect(nf).connect(ng).connect(this.out); for (const s of [w, w2, n]) { s.start(); this.src.push(s); } }
  }
  /** v: speed 0..1, gas 0..1, dt; vol for engines heard from outside. */
  run(v, gas, dt = .016, vol = 1, pan = 0) { v = +v || 0; gas = +gas || 0; dt = +dt || .016;
    const D = this.D, t = this.c.currentTime; this.pop = false; if (this.pan) this.pan.pan.setTargetAtTime(pan, t, .1);
    if (D.slap) { const r = Math.max(.02, v), hz = D.idle + (D.top - D.idle) * r; this.L[0].s.playbackRate.setTargetAtTime(hz / this.L[0].b, t, .2); this.L[0].g.gain.setTargetAtTime(.35 + r * .5 + gas * .3, t, .12); this.lp.frequency.setTargetAtTime(500 + gas * 1500, t, .2); this.wh.frequency.setTargetAtTime(700 + r * 1750 + gas * 90, t, .3); this.w2.frequency.setTargetAtTime(42 + r * 62, t, .2); this.wg.gain.setTargetAtTime(.022 + r * .02, t, .3); this.ng.gain.setTargetAtTime(.1 + r * .35 + gas * .15, t, .3); this.out.gain.setTargetAtTime(D.vol * (.25 + r * .75) * vol, t, .12); return; }
    const G = D.gears, g0 = this.gear, lo = g => g ? G[g - 1] / G[g] : 0; let u = v / G[this.gear]; if (u > .97 && this.gear < G.length - 1) { this.gear++; this.cut = .13; } else if (this.gear && v < G[this.gear - 1] * .62) { this.gear--; this.cut = .06; } if (this.gear !== g0) { u = v / G[this.gear]; if (this.gear > g0) this.pop = true; } this.cut -= dt; if (this.cut > 0) gas *= .1;
    const want = D.idle + (D.top - D.idle) * Math.min(1.02, Math.max(u, v < .04 ? gas * .5 : 0)); this.f += (want - this.f) * (1 - Math.exp(-(want > this.f ? 9 : 7) * dt)); const r = (this.f - D.idle) / (D.top - D.idle), hi = Math.min(1, Math.max(0, (r - .12) / .45)), w = 1 + Math.sin(t * 31) * .006 + (r < .05 ? Math.sin(t * 7) * .02 : 0);
    this.L.forEach((q, i) => { q.s.playbackRate.setTargetAtTime(Math.max(.05, this.f * w / q.b), t, .03); q.g.gain.setTargetAtTime(i ? Math.sin(hi * 1.571) : Math.cos(hi * 1.571), t, .05); }); this.lp.frequency.setTargetAtTime(420 + r * 1700 + gas * 2600, t, .06); this.out.gain.setTargetAtTime(D.vol * (.34 + gas * .42 + r * .24) * vol, t, .06);
  }
  end() { const t = this.c.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, .12); for (const s of this.src) s.stop(t + .9); setTimeout(() => this.out.disconnect(), 1200); }
}
