// The story: Lola's banig was torn into seven strips by the Tulisan crew. Win them back before the fiesta.
import * as THREE from 'three';
import { ground, waterLevel, height } from './world.js';
import { blocked } from './geo.js';
import { PLACES, RUNS } from './places.js';

const P = id => PLACES.find(p => p.id === id);
export const CHAPTERS = [
  { title: 'The torn banig', at: 'panangatan', gives: 'The river strip', steps: [
    { t: 'talk', who: 'Tita Sela', f: 1, o: 5, lines: ['{me}! Thank goodness you are here. Come closer.', 'Your lola wove one great banig. Every strip tells a part of Bohol, and we hang it at the fiesta each year.', 'Last night the Tulisan crew took it. They tore it into seven strips and ran.', 'I saved only this one, the river strip. You look pale. Eat something first, then we will talk.'] },
    { t: 'eat', task: 'Buy something at a food stall' },
    { t: 'talk', who: 'Tita Sela', f: 1, o: 5, lines: ['Better! Food gives you strength. Remember that before a fight.', 'Six strips are still out there. Mang Tonyo in Loay saw something on the road. Start with him.'] }] },
  { title: 'Special delivery', at: 'loay', gives: 'The church strip', steps: [
    { t: 'talk', who: 'Mang Tonyo', f: 0, o: 1, lines: ['You are looking for the banig? Kapitana Rosa in Loboc has a strip. She found it by the church.', 'She will want her lunch, though. Take this basket to her.', 'Use any ride you like, but do not fly. The soup will spill!'] },
    { t: 'go', at: 'loboc', r: 60, time: 300, task: 'Drive the lunch to Loboc Church' },
    { t: 'talk', at: 'loboc', who: 'Kapitana Rosa', f: 1, o: 3, lines: ['Still hot! You drive better than the bus drivers.', 'Here is the church strip. The bells are woven in gold, see?', 'One of the crew ran to Corella with a sack. The ranger there is worried about her tarsiers.'] }] },
  { title: 'Big eyes in the trees', at: 'tarsier', gives: 'The tarsier strip', steps: [
    { t: 'talk', who: 'Ranger Luz', f: 1, o: 4, lines: ['Shhh. They cut our fence last night and three tarsiers got out.', 'They are close, holding on to low branches. Follow the golden light.', 'Please walk near them. Running scares them.'] },
    { t: 'find', n: 3, kind: 'tarsier', task: 'Find the lost tarsiers' },
    { t: 'talk', who: 'Ranger Luz', f: 1, o: 4, lines: ['All three, safe and sleepy. Salamat!', 'The thief dropped this on the fence: the tarsier strip.', 'The rest of the crew went up to the Chocolate Hills. Be careful there.'] }] },
  { title: 'Trouble on the hills', at: 'choc', gives: 'The hills strip', steps: [
    { t: 'talk', who: 'Kuya Ben', f: 0, o: 2, lines: ['Those four are scaring the visitors away. They wear red bands.', 'Click or tap Punch to hit, and keep going for a combo. Press V for a kick.', 'Eat at a stall if you get hurt. Ready?'] },
    { t: 'fight', n: 4, task: 'Beat the Tulisan crew' },
    { t: 'talk', who: 'Kuya Ben', f: 0, o: 2, lines: ['Did you see them run? Ha!', 'They left the hills strip behind. It is the brown of the dry season.', 'I heard them talk about a race on the Loboc River.'] }] },
  { title: 'The river race', at: 'cruise', gives: 'The green strip', steps: [
    { t: 'talk', who: 'Kapitan Isko', f: 0, o: 0, lines: ['The crew bet me a strip of banig that nobody can fly the river in three minutes.', 'Go through every hoop down to the Loboc River bridge upstream.', 'Win it, and the strip is yours. Go!'] },
    { t: 'race', run: 'river', time: 180, task: 'Fly the river in under 3 minutes' },
    { t: 'talk', who: 'Kapitan Isko', f: 0, o: 0, lines: ['I have never seen anyone fly like that!', 'Here, the green strip, fair and square.', 'There is a farmer in Candijay asking about you. Tatay Andoy, by the rice terraces.'] }] },
  { title: 'The slow road', at: 'cadapdapan', gives: 'The harvest strip', steps: [
    { t: 'talk', who: 'Tatay Andoy', f: 0, o: 4, lines: ['Everybody is in a hurry these days. My kalabaw never is.', 'Ride her with me for a bit, and I will tell you where the harvest strip is.', 'She is right here in the field. Be gentle.'] },
    { t: 'beast', dist: 120, task: 'Ride the kalabaw' },
    { t: 'talk', who: 'Tatay Andoy', f: 0, o: 4, lines: ['You see? You notice more when you go slowly.', 'The strip was under her saddle all along!', 'The last one is with Boss Kardo himself. He hides at the Punta Cruz watchtower.'] }] },
  { title: 'Boss Kardo', at: 'punta', gives: 'The sea strip', steps: [
    { t: 'talk', who: 'Boss Kardo', f: 0, o: 0, foe: 1, lines: ['So you are the one who has been beating my crew.', 'This old mat will make me rich in the city. Who needs a fiesta?', 'Get them!'] },
    { t: 'fight', n: 4, boss: 1, task: 'Beat Boss Kardo and his crew' },
    { t: 'talk', who: 'Boss Kardo', f: 0, o: 0, foe: 1, lines: ['Enough, enough! You win.', 'My own lola had a banig like this. I had forgotten how it smelled, like home.', 'Take the sea strip. And maybe... save me a plate at the fiesta?'] }] },
  { title: 'Fiesta', at: 'panangatan', gives: 'The whole banig', steps: [
    { t: 'talk', who: 'Tita Sela', f: 1, o: 5, lines: ['All seven! Give them here, quickly.', 'Look. The river, the bells, the tarsier, the hills, the green water, the harvest and the sea.', 'You did not just bring back a mat, {me}. You brought Bohol home. Now, let us dance!'] },
    { t: 'fest', task: 'Enjoy the fiesta' }] },
];
export const STRIPS = ['#2f7f93', '#d9a02c', '#a5703c', '#6b4a2a', '#2f8a5a', '#e6c65a', '#1f5f9a'];
export class Story {
  constructor(scene, game, finds) {
    this.g = game; this.scene = scene; this.npc = null; this.items = []; const D = game.save.story ||= { ch: 0, st: 0, on: false }; this.d = D; const g = this.mark = new THREE.Group(); g.add(new THREE.Mesh(finds.beam, finds.bm)); this.gem = new THREE.Mesh(new THREE.OctahedronGeometry(.24), new THREE.MeshBasicMaterial({ color: '#ffc23c' })); this.gem.scale.y = 1.4; g.add(this.gem); g.visible = false; scene.add(g); this.tg = finds.geo;
    this.roll = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .7, 14).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9a02c' }));
  }
  get ch() { return CHAPTERS[this.d.ch]; }
  get step() { return this.ch?.steps[this.d.st]; }
  get done() { return this.d.ch >= CHAPTERS.length; }
  place(s = this.step) { return P(s?.at || (s === this.ch?.steps[2] && this.ch.steps[1]?.at) || this.ch.at); }
  /** Start or continue from the lobby or the album. */
  async begin() { if (this.done) { this.d.ch = 0; this.d.st = 0; } this.d.on = true; this.g.save.tut = 4; this.clear(); await this.g.travel(this.place()); this.title(); }
  stop() { this.d.on = false; this.clear(); this.g.store(); }
  title() { this.g.ui.chapter(`Chapter ${this.d.ch + 1}`, this.ch.title); this.g.snd.chime('town'); }
  clear() { this.g.people.drop(); this.npc = null; for (const i of this.items) this.scene.remove(i.m); this.items = []; this.begun = false; this.mark.visible = false; this.wait = 0; this.left = 0; this.clock = 0; this.beast = null; this.base = null; }
  next() {
    const c = this.ch, s = this.d; this.clear(); s.st++; if (s.st >= c.steps.length) { s.st = 0; s.ch++; const G = this.g, pay = 100 + s.ch * 25; G.save.cash += pay; G.snd.chime('done'); const p = G.hero.pos; G.fx.party(p.x, p.y + 1.6, p.z, 70); G.store(); setTimeout(() => G.ui.sheet('chapter', { c, n: s.ch, pay, last: this.done }), 1400); if (this.done) s.on = false; return; } this.g.store();
  }
  /** Finds standing room near a spot: d metres away, on the same level. */
  spot(pl, d, a = 0, R = 1) { const G = this.g, go = pl.go, y = go.y ?? Math.max(ground(go.x, go.z), waterLevel(go.x, go.z)); for (let k = 0; k < 90; k++) { const r = Math.max(1.5, d + (k % 6 - 2) * .8 * (k > 5 ? 1 : 0) * R), b = go.look + a + (k & 1 ? 1 : -1) * (k >> 1) * .17, x = go.x + Math.sin(b) * r, z = go.z + Math.cos(b) * r, f = G.hero.floor(x, z, y + .5); if (Math.abs(f - y) < .7 && waterLevel(x, z) < f - .05 && !blocked(x, f + .9, z)) return { x, y: f, z }; } return { x: go.x, y, z: go.z }; }
  update(dt) {
    const s = this.step, G = this.g, ui = G.ui; if (!this.d.on || !s) { this.mark.visible = false; return false; } const h = G.hero, p = h.pos, pl = this.place(), go = pl.go, far = Math.hypot(go.x - p.x, go.z - p.z), t = ui.touch, on = far < 170 && G.tiles.state(go.x, go.z); let goal = { name: s.who || pl.name, x: go.x, z: go.z }, sub = '';
    this.gem.position.y = 2.6 + Math.sin(G.time * 2.5) * .12; this.gem.rotation.y = G.time * 2;
    if (s.t === 'talk') {
      if (on && !this.npc) { const q = this.spot(pl, 4.6); this.npc = G.people.actor({ ...q, w: s.f, o: s.o, hat: s.who === 'Tatay Andoy', name: s.who, foe: s.foe }); this.npc.yaw = Math.atan2(go.x - q.x, go.z - q.z); } if (this.npc) goal = { name: s.who, x: this.npc.p.x, y: this.npc.p.y, z: this.npc.p.z }; ui.task(this.ch.title, `Talk to ${s.who}`, far > 900 ? `${pl.name}. Open the map to travel fast` : G.drive.cur ? 'Get off your ride first' : t ? 'Walk up, then tap Talk' : 'Walk up, then press E');
    } else if (s.t === 'eat') { const q = G.stalls.on[0]; if (q) goal = { name: 'Food stall', x: q.x + Math.sin(q.a) * 1.3, y: q.y, z: q.z + Math.cos(q.a) * 1.3 }; ui.task(this.ch.title, s.task, t ? 'Walk up, then tap Eat' : 'Walk up, then press E'); }
    else if (s.t === 'go') { if (G.drive.cur && G.drive.cur.kind !== 'beast') this.clock += dt; const c = G.drive.cur, rest = Math.max(0, s.time - this.clock); goal = { name: pl.name, x: go.x, z: go.z }; if (!c) { const r = G.drive.fleet.filter(q => q.on).sort((a, b) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - Math.hypot(b.pos.x - p.x, b.pos.z - p.z))[0]; if (r && h.mode === 'walk') goal = { name: 'Your ride', x: r.pos.x, y: r.pos.y, z: r.pos.z }; } ui.task(this.ch.title, s.task, !c ? h.mode === 'fly' ? 'No flying! Land and find a ride' : 'Get on a ride' : rest > 0 ? `Hot lunch bonus: ${Math.floor(rest / 60)}:${String(Math.floor(rest % 60)).padStart(2, '0')}` : 'The soup is cold, but keep going'); if (c && far < s.r) { if (rest > 0) { G.save.cash += 100; ui.toast('Still hot!', 'Bonus: ₱100'); } G.snd.chime('place'); this.next(); return true; } }
    else if (s.t === 'find') {
      if (on && !this.begun) { this.begun = true; for (let i = 0; i < s.n; i++) { const q = this.spot(pl, 16 + i * 7, i * 2.2 + .7), m = new THREE.Group(); const a = new THREE.Mesh(this.tg, G.finds.list && G.findMat); m.add(a, new THREE.Mesh(G.finds.beam, G.finds.bm)); m.position.set(q.x, q.y, q.z); this.scene.add(m); this.items.push({ ...q, m }); } } let b = null, bd = 1e9; for (const i of this.items) { const d = Math.hypot(i.x - p.x, i.z - p.z); i.m.children[0].rotation.y = Math.atan2(p.x - i.x, p.z - i.z); if (d < bd) { bd = d; b = i; } } if (b) goal = { name: 'Lost tarsier', x: b.x, y: b.y, z: b.z, soft: 1 }; const run = h.vel.length() > 4 && bd < 12; ui.task(this.ch.title, `${s.task}: ${this.begun ? s.n - this.items.length : 0} of ${s.n}`, run ? 'Too fast! Walk slowly' : 'Follow the golden light'); if (b && bd < 2.4 && h.mode === 'walk' && !run) { this.scene.remove(b.m); this.items = this.items.filter(i => i !== b); G.fx.party(b.x, b.y + 1.5, b.z, 26); G.snd.chime('find'); if (!this.items.length) { this.next(); return true; } }
    } else if (s.t === 'fight') {
      if (on && !this.begun) { this.begun = true; for (let i = 0; i < s.n + (s.boss ? 1 : 0); i++) { const B = s.boss && i === s.n, q = this.spot(pl, 7 + i % 3 * 1.5, (i - s.n / 2) * .55); G.people.actor({ ...q, w: 0, o: B ? 0 : [2, 4, 1, 3][i % 4], foe: 1, fight: 1, boss: B, hp: B ? 14 : 5, name: B ? 'Boss Kardo' : 'Tulisan' }); } } const L = G.people.foes.filter(q => !q.beat), b = L.sort((a, b) => Math.hypot(a.p.x - p.x, a.p.z - p.z) - Math.hypot(b.p.x - p.x, b.p.z - p.z))[0]; if (b) goal = { name: b.name, x: b.p.x, y: b.p.y, z: b.p.z, soft: 1 }; ui.task(this.ch.title, s.task, this.begun ? `${L.length} still standing` : 'Go to ' + pl.name); if (this.begun && !L.length) { this.wait += dt; if (this.wait > 1.6) { this.next(); return true; } }
    } else if (s.t === 'race') { const H = G.hoops; if (H.run) { this.begun = true; const q = H.pts[H.k], T = G.time - H.t0; goal = { name: `Hoop ${H.k + 1} of ${H.pts.length}`, x: q[0], z: q[2], soft: 1 }; ui.task(this.ch.title, `Hoop ${H.k + 1} of ${H.pts.length}`, T < s.time ? `${Math.ceil(s.time - T)} seconds left` : 'Too slow. Go back to Kapitan Isko to try again'); if (T > s.time + 3) { H.stop(); ui.toast('Too slow', 'Go back to the start and try again'); this.cool = 2; } } else { ui.task(this.ch.title, s.task, 'Go to the start'); this.cool = Math.max(0, (this.cool || 0) - dt); if (far < 30 && !this.cool) { H.start(RUNS.find(r => r.id === s.run), G.time); ui.toast('Go!', t ? 'Tap Jump / Fly twice' : 'Press Space twice to fly'); } } }
    else if (s.t === 'beast') { if (on && !this.beast) { const q = this.spot(pl, 9, .5); this.beast = G.animals.put('carabao', q.x, q.z); this.base = 0; } const c = G.drive.cur; if (c?.kind === 'beast') { this.base += Math.abs(c.v) * dt; goal = null; } else if (this.beast) goal = { name: 'Kalabaw', x: this.beast.x, y: this.beast.y, z: this.beast.z }; ui.task(this.ch.title, s.task, c?.kind === 'beast' ? `${Math.floor(this.base)} of ${s.dist} m` : t ? 'Walk up, then tap Ride' : 'Walk up, then press E'); if (this.base > s.dist) { G.snd.chime('place'); if (G.drive.cur) G.drive.exit(); this.next(); return true; } }
    else if (s.t === 'fest') { if (!this.begun) { this.begun = true; for (let i = 0; i < 7; i++) { const q = this.spot(pl, 5 + i % 2 * 2, (i - 3) * .42); const a = G.people.actor({ ...q, w: i % 2, o: i % 6, name: '', dance: 1 }); a.yaw = Math.atan2(go.x - q.x, go.z - q.z); } } this.wait += dt; if (Math.random() < dt * 2.6) { const a = Math.random() * 6.28, r = 6 + Math.random() * 14; G.fx.party(go.x + Math.cos(a) * r, (go.y ?? p.y) + 7 + Math.random() * 7, go.z + Math.sin(a) * r, 40); G.snd.pop?.(); } goal = null; ui.task('Fiesta!', 'Viva! The banig is whole again', ''); if (this.wait > 14) { this.next(); return true; } }
    const near = goal && Math.hypot(goal.x - p.x, goal.z - p.z) < 1500; this.mark.visible = !!(near && !goal.soft); this.mark.children[0].visible = near && Math.hypot(goal.x - p.x, goal.z - p.z) > 22; if (near) this.mark.position.set(goal.x, goal.y ?? h.floor(goal.x, goal.z, 1e4), goal.z); G.goal = goal; return true;
  }
  /** The person close enough to talk to. */
  near() { const n = this.npc, p = this.g.hero.pos; return n && this.g.hero.mode === 'walk' && Math.hypot(n.p.x - p.x, n.p.z - p.z) < 3 && Math.abs(n.p.y - p.y) < 1.6 ? n : null; }
  talk() { const s = this.step, G = this.g, me = G.set.who === 'girl' ? 'Mary' : 'John', n = this.npc; G.hero.face = undefined; const a = Math.atan2(n.p.x - G.hero.pos.x, n.p.z - G.hero.pos.z); G.hero.yaw = a; n.talk = true; G.ui.talk(s.who, s.lines.map(l => l.replaceAll('{me}', me)), () => { n.talk = false; this.next(); }); }
  ate() { if (this.d.on && this.step?.t === 'eat') setTimeout(() => this.step?.t === 'eat' && this.next(), 900); }
}
