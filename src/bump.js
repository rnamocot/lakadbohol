// Walking into things that move: cars, people and tree trunks.
import { shove } from './drive.js';
/** Keeps the player out of vehicles, people and trees, and knocks them down when something fast arrives. */
export function foot(G, dt) {
  const h = G.hero, p = h.pos; if (!dt || h.mode !== 'walk' || G.ko > 0) return;
  for (const o of G.drive.solid || []) {
    if (!o.on || o.x === undefined || Math.abs(o.x - p.x) > 8 || Math.abs(o.z - p.z) > 8 || p.y > o.y + 1.15 || p.y < o.y - 2) continue; const q = { x: p.x, z: p.z }; if (!shove(q, .3, o)) continue; const s = o.lo || o.sl, v = s ? Math.hypot(s.vx, s.vz) : 0; p.x = q.x; p.z = q.z;
    if (v > 4) { G.hurt(Math.min(48, v * 3.2), s.vx / v, s.vz / v, true); h.vel.x += s.vx * .6; h.vel.z += s.vz * .6; s.vx *= .7; s.vz *= .7; }
  }
  for (const q of G.people.list) if (/walk|stop|idle|duck/.test(q.st || '')) apart(p, q.p, .3); for (const q of G.people.extra || []) if (!q.gone && !q.beat && !/down|run/.test(q.st) && !q.rider && !q.swim && q.pose !== 'lie') apart(p, q.p, .5);
  G.flora.push(p, .3);
}
/** Animals on the road: a hen goes down, a kalabaw stops you. */
export function road(G) {
  const c = G.drive.cur; if (!c || c.pass || /heli|boat|beast/.test(c.kind) || Math.abs(c.v) < 4) return; const e = Math.sign(c.v), S = Math.sin(c.yaw), C = Math.cos(c.yaw), s = c.s;
  for (const a of [...G.animals.near(c.pos.x, c.pos.z, s.hl + .4)]) { const dx = a.x - c.pos.x, dz = a.z - c.pos.z, u = dx * C - dz * S, w = (dx * S + dz * C) * e; if (a.rid || w < 0 || w > s.hl + a.s.r || Math.abs(u) > s.hw + a.s.r * .8 || Math.abs(a.y - c.pos.y) > 1.5) continue; const v = Math.abs(c.v), big = a.s.hp > 10; G.animals.hit(a, v * (s.two ? .5 : .9), S * e, C * e); G.snd.bump(); G.shake = big ? .4 : .15; c.v *= big ? .4 : a.s.hp > 3 ? .85 : .97; if (big) { G.drive.hitL = [Math.max(-s.hw, Math.min(s.hw, u)), s.hl * e]; G.wrecks.crash(c, v * .6); } }
}
/** Two bodies share the room between them. */
function apart(p, o, k) { const dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz); if (l > .62 || l < .01 || Math.abs(p.y - o.y) > 1.5) return; const e = .62 - l; p.x += dx / l * e * (1 - k); p.z += dz / l * e * (1 - k); o.x -= dx / l * e * k; o.z -= dz / l * e * k; }
