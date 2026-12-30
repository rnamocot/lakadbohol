// Fighting moves as key poses. Each part: y torso turn, p lean forward, z lean sideways, s hip spin, L/R arms (swing, out, bend, twist), l/r legs (swing, knee, out, foot), d height.
const G = { y: -.28, p: .2, z: 0, s: 0, L: [-.98, .08, 1.95, .12], R: [-.9, .1, 2.08, .16], l: [-.42, .5, .1, -.1], r: [.26, .42, .12, .25], d: -.075 };
const M = (time, reach, power, hard, wind, hit, at = .42) => ({ time, reach, power, hard, at, K: [[0, G], [at * .5, { ...G, ...wind }], [at, { ...G, ...hit }], [at + .13, { ...G, ...hit }], [1, G]] });
export const MOVES = {
  jab: M(.34, 1.45, 1.6, 0, { y: -.12, L: [-.85, .14, 2.1, .12] }, { y: -.72, p: .28, L: [-1.55, .0, .04, 0], l: [-.6, .68, .1, -.05], d: -.1 }),
  cross: M(.42, 1.5, 2.2, 0, { y: -.5, p: .16, R: [-.7, .2, 2.2, .2], d: -.1 }, { y: .55, p: .32, R: [-1.57, .02, .03, 0], L: [-.9, .05, 2.15, .12], l: [-.56, .66, .1, 0], r: [.5, .22, .12, .75], d: -.1 }),
  hook: M(.44, 1.35, 2.6, 0, { y: .3, p: .26, z: .06, L: [.15, .85, 1.75, 0], d: -.14 }, { y: -1.05, p: .2, z: -.08, L: [-.55, 1.42, 1.5, 0], R: [-.85, .06, 2.2, .1], l: [-.4, .5, .12, .5], r: [.3, .4, .14, .3], d: -.1 }),
  upper: M(.52, 1.35, 4.2, 1, { y: -.7, p: .48, R: [.42, .2, 1.45, 0], l: [-.72, 1.05, .12, -.25], r: [-.1, 1.0, .14, .3], d: -.24 }, { y: .62, p: -.12, R: [-1.72, .0, 1.35, 0], L: [-.8, .16, 2.0, .1], l: [-.18, .16, .1, .1], r: [.32, .1, .1, .7], d: .03 }),
  round: M(.66, 1.95, 5.4, 1, { y: -.35, s: -.25, p: .15, r: [-.55, 1.9, .55, .3], l: [-.1, .28, .06, 0], d: -.06 }, { y: -.35, s: 1.15, p: -.05, z: -.62, r: [-.22, .06, 1.42, .55], l: [.05, .2, .1, 0], L: [-.7, .35, 1.9, .1], R: [.35, .5, .7, 0], d: -.02 }, .46),
  kick: M(.6, 1.85, 5, 1, { y: -.15, p: .22, r: [-1.5, 2.0, .04, 0], l: [.0, .22, .05, 0], d: -.03 }, { y: .1, p: -.34, r: [-1.62, .06, .02, -.35], l: [.16, .12, .05, -.05], L: [-.9, .3, 1.7, .2], R: [-.2, .42, 1.1, .1], d: -.01 }, .46),
};
export const CHAIN = ['jab', 'cross', 'hook', 'upper', 'round'];
const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
/** The pose at t (0 to 1) of a move, or the guard when there is none. */
export function poseAt(m, t) { if (!m) return G; const K = m.K; let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const [a, A] = K[i], [b, B] = K[i + 1], u = Math.max(0, Math.min(1, (t - a) / (b - a))), e = i === 1 ? 1 - (1 - u) ** 3 : u * u * (3 - 2 * u), o = {}; for (const k in G) o[k] = mix(A[k], B[k], e); return o; }
/** Puts a pose on a body that has arm(), leg() and tor(). */
export function strike(h, o, legs, br = 0) {
  if (legs) { h.leg('L', o.l[0] + .15 * o.d, o.l[1], o.l[2], o.l[3]); h.leg('R', ...o.r); h.pdy = o.d + br * .3; } h.arm('L', o.L[0] + br, ...o.L.slice(1)); h.arm('R', o.R[0] - br, ...o.R.slice(1));
  h.grip?.(1.5); h.tor('hips', -o.p * .12, o.y * .4 + o.s, o.z * .55); h.tor('spine', o.p * .5, o.y * .28 - o.s * .3, o.z * .3); h.tor('chest', o.p * .45, o.y * .32 - o.s * .3, o.z * .15); h.tor('neck', -o.p * .3, -(o.y + o.s * .4) * .5, -o.z * .4); h.tor('head', -o.p * .25, -(o.y + o.s * .4) * .5, -o.z * .4);
}
