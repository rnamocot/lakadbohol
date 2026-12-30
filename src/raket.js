// Everyday jobs, "raket": deliveries, jeepney trips, a street food stall and fishing. Free to start anywhere, any time.
import { ground, waterLevel } from './world.js';
import { blocked } from './geo.js';
import { PLACES } from './places.js';

export const RAKET = [
  { id: 'hatod', name: 'Delivery rider', blurb: 'Pick up an order and bring it before it gets cold. Crash and the tip gets smaller.' },
  { id: 'pasada', name: 'Jeepney driver', blurb: 'Drive the jeepney, stop for passengers and bring them where they want to go.' },
  { id: 'tinda', name: 'Street food seller', blurb: 'Serve five customers and give the right change. Be quick for a tip.' },
  { id: 'isda', name: 'Fishing', blurb: 'Cast five times and pull at the right moment. Rare fish sell for more.' }
];
const MENU = [['fishball cup', 15], ['kwek-kwek', 18], ['banana cue', 12], ['kikiam cup', 16], ['buko juice', 25], ['puto', 10]], FISH = [['Tamban', 12, .3], ['Anduhaw', 20, .25], ['Bangus', 25, .22], ['Danggit', 30, .18], ['Lapu-lapu', 55, .12], ['Tangigue', 65, .1]], GOODS = ['pandesal', 'hot lomi', 'calamay', 'lechon manok', 'medicine', 'cold buko juice'];
const pick = L => L[Math.random() * L.length | 0], rnd = (a, b) => a + Math.random() * (b - a), clock = t => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;

export class Raket {
  constructor(g) { this.g = g; this.k = null; this.npc = null; this.old = null; }
  async start(id) {
    const G = this.g; this.stop(true); G.story.quit(); G.story.stop(); G.save.tut = 4; const near = [...PLACES].filter(p => p.go);
    if (id === 'isda' || !G.playing || !this.point(80, 700)) { const p = G.playing ? G.hero.pos : PLACES.find(q => q.id === 'market').go; const L = id === 'isda' ? near.filter(q => q.kind === 'beach' || q.kind === 'river') : [PLACES.find(q => q.id === 'market')]; await G.travel(L.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]); }
    if (!G.playing) return; this.k = id; this.n = 0; this.pay = 0; this.leg = null; this.t = 0; this.v0 = 0; this.tries = 0; G.snd.chime('town'); G.ui.chapter('Raket', RAKET.find(r => r.id === id).name);
  }
  /** Stops the job. quiet: say nothing. */
  stop(quiet) { if (!this.k) return; if (this.pan) { this.pan = null; this.g.ui.closeSheet(); this.g.resume(); } this.free(this.npc); this.free(this.old); this.npc = this.old = null; cancelAnimationFrame(this.raf); this.k = null; this.leg = null; if (!quiet) this.g.ui.toast('Job stopped', this.pay ? `You keep ₱${this.pay}` : '', 2.4); }
  free(q) { if (q) this.g.people.gone(q); }
  earn(n, a, b) { const G = this.g; this.pay += n; G.save.cash += n; G.snd.coin(); if (a) G.ui.toast(a, `${b ? b + '. ' : ''}+₱${n}`, 2.8); G.store(); }
  done() { const G = this.g, r = RAKET.find(q => q.id === this.k), s = G.save.rk; s[this.k] = (s[this.k] || 0) + 1; const P = G.hero.pos; G.fx.party(P.x, P.y + 1.8, P.z, 24); G.snd.chime('done'); G.ui.toast('Job done!', `${r.name}: you earned ₱${this.pay}`, 5); this.free(this.npc); this.npc = null; this.k = null; G.store(); }
  /** A free, dry spot beside a road, between a and b metres away. */
  point(a, b) {
    const p = this.g.hero.pos, L = []; this.g.drive.scan(p.x, p.z, b, (r, k, d) => { if (r.c < 4 && k < r.p.length) { const q = r.p[k], e = Math.hypot(q[0] - p.x, q[2] - p.z); if (e > a && e < b) L.push([r, k]); } });
    for (let i = 0; i < 60 && L.length; i++) { const [r, k] = pick(L), A = r.p[k - 1], C = r.p[k], l = Math.hypot(C[0] - A[0], C[2] - A[2]) || 1, s = Math.random() < .5 ? 1 : -1, nx = -(C[2] - A[2]) / l * s, nz = (C[0] - A[0]) / l * s, o = r.w + 1.3, x = C[0] + nx * o, z = C[2] + nz * o, y = ground(x, z); if (Math.abs(y - C[1]) > 1 || waterLevel(x, z) > y - .3 || blocked(x, y + 1, z)) continue; return { x, y, z, yaw: Math.atan2(-nx, -nz), d: Math.hypot(x - p.x, z - p.z) }; }
    return null;
  }
  person(q, name) { this.free(this.old); this.old = this.npc; return this.npc = this.g.people.actor({ x: q.x, y: q.y, z: q.z, w: Math.random() < .5 ? 1 : 0, o: Math.random() * 6 | 0, yaw: q.yaw, name }); }
  next(a, b, name) { const q = this.point(a, b) || this.point(60, 900); if (!q) { this.stop(); return null; } this.person(q, name); this.hits = 0; this.hold = 0; this.t = 0; return this.leg = { ...q, name }; }
  update(dt) {
    if (!this.k) return false; const G = this.g, ui = G.ui, h = G.hero, p = h.pos, c = G.drive.cur, t = ui.touch, title = RAKET.find(r => r.id === this.k).name; if (this.pan) { if (!ui.sh) { this.pan = null; this.stop(); } return true; }
    const v = c ? Math.abs(c.v) : 0; if (this.v0 > 7 && this.v0 - v > 5) { this.hits++; if (this.leg?.drop) ui.toast('Careful!', this.k === 'hatod' ? 'The order got shaken' : 'Your passenger is scared', 1.8); } this.v0 = v;
    if (this.k === 'tinda') { let s = G.stalls.on.slice().sort((a, b) => a.d - b.d)[0]; if (!s) { this.wait = (this.wait || 0) + dt; ui.task(title, 'Looking for a food stall', 'Walk around town'); if (this.wait > 25) { this.wait = 0; ui.toast('No stall nearby', 'Try this job in a town', 3); this.stop(true); } return true; } this.wait = 0; const x = s.x + Math.sin(s.a) * 1.1, z = s.z + Math.cos(s.a) * 1.1, d = Math.hypot(x - p.x, z - p.z); G.goal = { name: 'Your stall', x, y: s.y, z }; ui.task(title, 'Go to your stall', 'Five customers are waiting'); if (d < 2.4 && !c && h.mode === 'walk') this.sell(); return true; }
    if (this.k === 'isda') { if (!this.leg) { let b = null; for (let r = 4; r < 420 && !b; r += 6) for (let i = 0; i < 24 && !b; i++) { const a = i * .2618, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, y = ground(x, z), w = Math.max(0, waterLevel(x, z)); if (y > w + .1 && y < w + 1.4 && !blocked(x, y + 1, z)) for (const e of [6, 10]) { const X = x + Math.sin(a) * e, Z = z + Math.cos(a) * e; if (ground(X, Z) < Math.max(0, waterLevel(X, Z)) - .5) { b = { x, y, z }; break; } } } if (!b) { ui.toast('No water here', 'Try a beach or a river', 3); this.stop(true); return true; } this.leg = b; } const q = this.leg; G.goal = { name: 'Fishing spot', ...q }; ui.task(title, 'Go to the water', 'You have five casts'); if (Math.hypot(q.x - p.x, q.z - p.z) < 3.4 && !c && h.mode !== 'fly') this.fish(); return true; }
    if (this.k === 'pasada' && c?.kind !== 'jeepney') { const j = G.drive.fleet.find(q => q.kind === 'jeepney'); if (j.on) G.goal = { name: 'Your jeepney', x: j.pos.x, y: j.pos.y, z: j.pos.z }; ui.task(title, 'Get in the jeepney', c ? 'Get off this ride first' : j.on ? (t ? 'Walk up, then tap Ride' : 'Walk up, then press E') : 'One is being parked nearby'); return true; }
    if (!this.leg) { if (this.k === 'hatod') { this.item = pick(GOODS); if (!this.next(60, 260, 'Order pick-up')) return true; } else if (!this.next(90, 420, 'Passenger')) return true; }
    const L = this.leg, d = Math.hypot(L.x - p.x, L.z - p.z), ok = d < (c ? 9 : 3.2) && v < 2.6 && h.mode !== 'fly'; G.goal = L; this.hold = ok ? this.hold + dt : 0; if (d > 3200) { this.stop(); return true; }
    if (!L.drop) { ui.task(title, this.k === 'hatod' ? `Pick up the ${this.item}` : 'Pick up a passenger', `${this.n + 1} of 3. ${d < 40 ? 'Stop beside them' : Math.round(d) + ' m'}`); if (this.hold > .8) { G.snd.chime('place'); const q = this.next(250, 800, this.k === 'hatod' ? 'Customer' : 'Drop-off'); if (!q) return true; q.drop = 1; if (this.k === 'pasada') { this.free(this.old); this.old = null; } q.time = 35 + q.d * (c ? .19 : .42); ui.toast(this.k === 'hatod' ? `You have the ${this.item}` : 'Sakay na!', this.k === 'hatod' ? 'Deliver it before the time runs out' : 'Drive safely to the drop-off', 2.6); } return true; }
    this.t += dt; const left = L.time - this.t; ui.task(title, this.k === 'hatod' ? `Deliver the ${this.item}` : 'Bring your passenger to the drop-off', `${left > 0 ? 'Tip time ' + clock(left) : 'Late, but keep going'}. ${Math.round(d)} m`);
    if (this.hold > .8) { const tip = Math.max(0, (left > 0 ? 25 : 0) - this.hits * 10); this.earn(Math.round(25 + L.d * .06) + tip, this.k === 'hatod' ? 'Salamat!' : 'Bayad po!', tip ? `Includes a ₱${tip} tip` : this.hits ? 'No tip, that was a rough ride' : ''); this.n++; this.leg = null; if (this.n >= 3) this.done(); } return true;
  }
  panel(html) { const G = this.g; G.pause(true); G.ui.closeSheet(); const e = document.createElement('div'); e.className = 'sheet'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.innerHTML = `<div class="rk">${html}</div>`; document.body.append(e); G.ui.sh = this.pan = e; e.querySelector('[data-x]').onclick = () => this.shut(true); return s => e.querySelector(s); }
  shut(quit) { cancelAnimationFrame(this.raf); this.pan = null; this.g.ui.closeSheet(); this.g.resume(); if (quit) this.stop(); else this.done(); }
  // ---------- giving change
  sell() {
    const $ = this.panel('<h2>Your stall</h2><p class="ask" aria-live="polite"></p><div class="sum"><span>Total <b class="tot"></b></span><span>Paid <b class="paid"></b></span><span>Your change <b class="chg"></b></span></div><div class="coins"></div><div class="tm"><i></i></div><p class="msg" aria-live="polite"></p><div class="row"><button class="btn" data-ok>Give change</button><button class="btn alt" data-clr>Start over</button><button class="btn alt" data-x>Close stall</button></div>');
    let n = 0, tot, paid, chg, t0, lock = false; const show = () => $('.chg').textContent = '₱' + chg, coins = $('.coins'); for (const c of [1, 5, 10, 20, 50, 100]) { const b = document.createElement('button'); b.type = 'button'; b.className = c < 20 ? 'coin' : 'bill v' + c; b.textContent = '₱' + c; b.setAttribute('aria-label', `Add ${c} pesos`); b.onclick = () => { if (lock) return; chg += c; this.g.snd.click(); show(); }; coins.append(b); }
    const serve = () => { lock = false; const a = pick(MENU), qa = 1 + (Math.random() * 3 | 0), b = Math.random() < .3 + n * .15 ? pick(MENU.filter(m => m !== a)) : null; tot = a[1] * qa + (b ? b[1] : 0); paid = pick([20, 50, 100, 200, 500].filter(x => x > tot).slice(0, 2)); chg = 0; t0 = performance.now(); $('.ask').textContent = `Customer ${n + 1} of 5: "${qa} ${a[0]}${b ? ' and 1 ' + b[0] : ''}, please."`; $('.tot').textContent = '₱' + tot; $('.paid').textContent = '₱' + paid; $('.msg').textContent = `${a[0]} is ₱${a[1]} each${b ? `, ${b[0]} is ₱${b[1]}` : ''}`; show(); };
    $('[data-clr]').onclick = () => { if (!lock) { chg = 0; show(); } }; $('[data-ok]').onclick = () => { if (lock) return; lock = true; const quick = performance.now() - t0 < 15000, right = chg === paid - tot; if (right) this.earn(Math.round(tot * .5) + (quick ? 10 : 0)); else this.g.snd.thud?.(); $('.msg').textContent = right ? quick ? 'Correct and quick! ₱10 tip.' : 'Correct, salamat!' : `Wrong change. It should be ₱${paid - tot}.`; n++; setTimeout(() => { if (this.pan) n < 5 ? serve() : this.shut(); }, right ? 1100 : 2200); };
    const tick = () => { if (!this.pan) return; $('.tm i').style.transform = `scaleX(${Math.max(0, 1 - (performance.now() - t0) / 15000)})`; this.raf = requestAnimationFrame(tick); }; serve(); tick(); this.dbg = () => ({ tot, paid, chg });
  }
  // ---------- pulling at the right moment
  fish() {
    const $ = this.panel('<h2>Fishing</h2><p class="ask" aria-live="polite"></p><div class="reel"><i class="zone"></i><i class="hook"></i></div><p class="msg" aria-live="polite"></p><div class="row"><button class="btn" data-ok>Pull!</button><button class="btn alt" data-x>Stop fishing</button></div>');
    let n = 0, f, z, t0, lock = false, u = 0, sp; const cast = () => { lock = false; const r = Math.random(); f = FISH[r < .26 ? 0 : r < .48 ? 1 : r < .67 ? 2 : r < .84 ? 3 : r < .93 ? 4 : 5]; z = rnd(.12, .88 - f[2]); sp = rnd(.75, 1.05) + (1 - f[2]) * .5; t0 = performance.now(); $('.zone').style.cssText = `left:${z * 100}%;width:${f[2] * 100}%`; $('.ask').textContent = `Cast ${n + 1} of 5. Pull when the hook is in the green.`; $('.msg').textContent = f[1] > 50 ? 'Something big is biting!' : 'A bite!'; };
    const pull = () => { if (lock) return; lock = true; const hit = u >= z && u <= z + f[2]; if (hit) this.earn(f[1]); else this.g.snd.click(); $('.msg').textContent = hit ? `${f[0]}! Sold for ₱${f[1]}.` : 'It got away.'; n++; setTimeout(() => { if (this.pan) n < 5 ? cast() : this.shut(); }, 1300); }; $('[data-ok]').onclick = pull;
    const tick = () => { if (!this.pan) return; if (!lock) { const q = (performance.now() - t0) / 1000 * sp % 2; u = q > 1 ? 2 - q : q; $('.hook').style.left = u * 100 + '%'; } this.raf = requestAnimationFrame(tick); }; cast(); tick(); $('[data-ok]').focus({ preventScroll: true }); this.dbg = () => ({ u, z, w: f[2] });
  }
}
