"""Models the motorcycle and the wheels, and refines the other vehicles and the weapons, in Blender.
node tools/rides_export.mjs, then: blender -b -P tools/rides.py  -> public/data/rides.bin/.json
Everything is in game space: metres, y up, +z forward. A face keeps one colour and one material code
(20 chrome, 21 paint, 22 rubber, 23 glass); magenta is the paint, green the second paint, white the colour of a car in traffic."""
import bpy, json, gzip, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); N = np.array; pi = math.pi
def lin(h): v = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
def col(h, k): return tuple(round(math.sqrt(x) * 255) for x in lin(h)) + (k,)
PAINT = (255, 0, 255, 21); CHR = col('#d5dade', 20); STEEL = col('#8d949b', 20); DARKM = col('#4a4f55', 20); BLK = col('#141518', 22); PLA = col('#1d1f23', 22); GOLD = col('#d3a03a', 20); BRZ = col('#9c7a4a', 20); RED = col('#c22a20', 21); AMB = col('#ff9d2e', 21); LAMP = col('#fdfaf0', 21); GLS = col('#1c272d', 23); WHT = col('#f1ede2', 21)
nrm = lambda v: N(v, float) / (np.linalg.norm(v) or 1)

class Part:
    def __init__(s): s.v = []; s.f = []; s.t = []; s.sm = []   # vertices, faces, tint per face, smooth-all flag per face
    def add(s, V, F, t, sm=False):
        o = len(s.v); s.v += [tuple(map(float, p)) for p in V]; s.f += [[i + o for i in q] for q in F]; s.t += [t] * len(F) if isinstance(t, tuple) else t; s.sm += [sm] * len(F); return s
    def mir(s, fn): fn(1); fn(-1); return s
    def lathe(s, prof, c, ax, t, n=28, e=None, disp=None, cap=True):
        """prof: (along, radius) pairs from one end to the other, turned round the axis ax through c."""
        ax = nrm(ax); u = nrm(np.cross(ax, [0, 1, 0]) if abs(ax[1]) < .9 else np.cross(ax, [1, 0, 0])); w = np.cross(ax, u); e = e or (1, 1); V = []; m = len(prof)
        for j, (a, r) in enumerate(prof):
            for i in range(n): q = 2 * pi * i / n; R = max(r, 1e-4) + (disp(j, i) if disp else 0); V.append(N(c) + ax * a + u * math.cos(q) * R * e[0] + w * math.sin(q) * R * e[1])
        F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(m - 1) for i in range(n)]; T = [t[min(j, len(t) - 1)] if isinstance(t, list) else t for j in range(m - 1) for i in range(n)]
        F = [q if prof[-1][0] >= prof[0][0] else q[::-1] for q in F]
        for j, rev in ((0, 1), (m - 1, 0)):
            if cap and prof[j][1] > 1e-3: q = [j * n + i for i in range(n)]; F.append(q[::-1] if rev == (prof[-1][0] >= prof[0][0]) else q); T.append(t[0 if j == 0 else -1] if isinstance(t, list) else t)
        return s.add(V, F, T)
    def tube(s, P, r, t, n=12, res=6, r2=None, flat=1):
        P = [N(p, float) for p in P]
        if len(P) > 2 and res > 1:
            Q = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; P = [.5 * (2 * b + (c - a) * x + (2 * a - 5 * b + 4 * c - d) * x * x + (-a + 3 * b - 3 * c + d) * x ** 3) for a, b, c, d in zip(Q, Q[1:], Q[2:], Q[3:]) for x in np.arange(res) / res] + [P[-1]]
        m = len(P); D = [nrm(P[min(i + 1, m - 1)] - P[max(i - 1, 0)]) for i in range(m)]; u = nrm(np.cross(D[0], [0, 1, 0]) if abs(D[0][1]) < .9 else np.cross(D[0], [1, 0, 0])); V = []
        for i in range(m):
            u = nrm(u - D[i] * (u @ D[i])); w = np.cross(D[i], u); R = r + ((r2 if r2 is not None else r) - r) * i / (m - 1)
            V += [P[i] + (u * math.cos(2 * pi * k / n) + w * math.sin(2 * pi * k / n) * flat) * R for k in range(n)]
        F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(m - 1) for i in range(n)]; s.add(V, F, t, True); return s.add([V[i] for i in range(n)] + V[-n:], [list(range(n))[::-1], list(range(n, 2 * n))], t)
    def loft(s, S, t, n=28, res=5, ax=None):
        """S: (z, half width, y0, y1, power, width at the top) along z, on a smooth curve."""
        S = [tuple(q) + (2.6, 1)[len(q) - 4:] for q in S]; S = [N(q[:6], float) for q in S]; Q = [2 * S[0] - S[1]] + S + [2 * S[-1] - S[-2]]; O = []
        for a, b, c, d in zip(Q, Q[1:], Q[2:], Q[3:]):
            for x in np.arange(res) / res: O.append(np.where(True, .5 * (2 * b + (c - a) * x + (2 * a - 5 * b + 4 * c - d) * x * x + (-a + 3 * b - 3 * c + d) * x ** 3), 0))
        O.append(S[-1]); V = []
        for z, hw, y0, y1, p, tw in O:
            for i in range(n):
                q = 2 * pi * i / n; C, Z = math.cos(q), math.sin(q); y = math.copysign(abs(Z) ** (2 / p), Z); V.append(((max(hw, .004)) * math.copysign(abs(C) ** (2 / p), C) * (1 + (tw - 1) * (y + 1) / 2), (y0 + y1) / 2 + y * (y1 - y0) / 2, z))
        m = len(O); F = [[j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n] for j in range(m - 1) for i in range(n)]; up = O[-1][0] > O[0][0]; F = [q[::-1] if up else q for q in F]
        s.add(V, F, t, True); a = list(range(n)); b = [(m - 1) * n + i for i in range(n)]; return s.add(V, [a[::-1] if up else a, b if up else b[::-1]], t, True)
    def box(s, c, d, t, rx=0, ry=0, rz=0, tp=1):
        x, y, z = [q / 2 for q in d]; P = N([[a * x * (tp if b > 0 else 1), b * y, e * z * (tp if b > 0 else 1)] for a in (-1, 1) for b in (-1, 1) for e in (-1, 1)]); cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
        R = N([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ N([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ N([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]); return s.add(P @ R.T + N(c), [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], t)
    def plate(s, P, x, th, t, lean=0):
        """An outline of (z, y) points, th thick, standing at x."""
        P = P if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) > 0 else P[::-1]; n = len(P); ym = min(p[1] for p in P); V = [(x + e * th / 2 + lean * (y - ym), y, z) for e in (-1, 1) for z, y in P]
        return s.add(V, [list(range(n)), list(range(2 * n))[:n - 1:-1]] + [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)], t)
    def fender(s, cy, cz, r, w, a0, a1, t, th=.007, m=22):
        X = [-1, -.96, -.7, -.35, 0, .35, .7, .96, 1]; dr = [-.03, -.01, .006, .013, .016, .013, .006, -.01, -.03]; V = []; k = len(X)
        for e in (0, 1):
            for j in range(m + 1):
                a = a0 + (a1 - a0) * j / m; W = w * (1 - .35 * abs(2 * j / m - 1) ** 3)
                for q, d in zip(X, dr): R = r + d + (th if e else 0); V.append((q * W / 2, cy + math.sin(a) * R, cz + math.cos(a) * R))
        o = (m + 1) * k; F = []
        for j in range(m):
            for i in range(k - 1): q = [j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i]; F += [q, [x + o for x in q[::-1]]]
            for i, r_ in ((0, 0), (k - 1, 1)): q = [j * k + i, (j + 1) * k + i, (j + 1) * k + i + o, j * k + i + o]; F.append(q if not r_ else q[::-1])
        for j, r_ in ((0, 1), (m, 0)):
            for i in range(k - 1): q = [j * k + i, j * k + i + 1, j * k + i + 1 + o, j * k + i + o]; F.append(q if not r_ else q[::-1])
        return s.add(V, F, t)
    def ball(s, c, r, t, n=18): p = [(-math.cos(pi * i / (n // 2)), math.sin(pi * i / (n // 2))) for i in range(n // 2 + 1)]; V0 = len(s.v); s.lathe(p, (0, 0, 0), (0, 0, 1), t, n); s.v[V0:] = [(c[0] + x * r[0], c[1] + y * r[1], c[2] + z * r[2]) for x, y, z in s.v[V0:]]; return s
    def bolts(s, c, ax, R, k, r=.0055, t=STEEL, a0=0):
        ax = nrm(ax); u = nrm(np.cross(ax, [0, 1, 0]) if abs(ax[1]) < .9 else np.cross(ax, [1, 0, 0])); w = np.cross(ax, u)
        for i in range(k): q = a0 + 2 * pi * i / k; s.lathe([(0, r), (.005, r), (.006, r * .5), (.006, 0)], N(c) + (u * math.cos(q) + w * math.sin(q)) * R, ax, t, 6)
        return s

# ---------- the motorcycle
def moto():
    g, f = Part(), Part()
    def frame(s):
        g.tube([(s*.045,.83,.41),(s*.115,.72,.24),(s*.135,.58,0),(s*.115,.40,-.16)], .022, DARKM, 14); g.tube([(s*.04,.77,.41),(s*.075,.54,.31),(s*.09,.29,.2),(s*.09,.235,.02),(s*.1,.3,-.13)], .0145, DARKM, 12)
        g.tube([(s*.1,.68,-.1),(s*.09,.735,-.38),(s*.055,.85,-.74)], .0115, DARKM, 10); g.tube([(s*.115,.44,-.17),(s*.105,.6,-.34),(s*.085,.75,-.48)], .010, DARKM, 10); g.plate([(-.09,.47),(-.12,.31),(-.2,.3),(-.21,.4),(-.16,.5)], s*.118, .012, STEEL)
        # clutch and generator covers, with their bolts
        z, r = (-.03, .082) if s > 0 else (.05, .07); g.lathe([(0,r+.012),(.02,r+.012),(.022,r),(.040,r*.94),(.050,r*.72),(.050,r*.3),(.046,r*.26),(.046,0)], (s*.095,.365,z), (s,0,0), [STEEL,STEEL,DARKM,DARKM,STEEL,STEEL,GOLD], 36); g.bolts((s*.115,.365,z), (s,0,0), r+.004, 8); g.lathe([(0,.04),(.03,.04),(.036,.03),(.036,0)], (s*.095,.35,.155), (s,0,0), STEEL, 24); g.bolts((s*.131,.35,.155), (s,0,0), .022, 3, .004)
        # tank side cover
        g.plate([(.47,.80),(.43,.66),(.33,.535),(.24,.53),(.12,.62),(.02,.715),(.06,.79),(.28,.84)], s*.160, .016, PAINT, s*-.02); g.plate([(.36,.60),(.28,.575),(.15,.66),(.08,.725),(.17,.71),(.30,.66)], s*.170, .005, BLK, s*-.02); g.plate([(.40,.79),(.365,.70),(.345,.70),(.375,.80)], s*.170, .004, WHT, s*-.02); g.plate([(.36,.80),(.325,.71),(.313,.71),(.343,.80)], s*.170, .004, WHT, s*-.02)
        # grab rail, lights, pegs
        g.tube([(s*.10,.80,-.50),(s*.142,.865,-.58),(s*.125,.925,-.76),(s*.045,.945,-.86),(0,.947,-.865)], .0095, DARKM, 10); g.tube([(s*.03,.80,-.84),(s*.12,.785,-.87)], .006, BLK, 8); g.ball((s*.14,.785,-.872), (.03,.014,.019), AMB, 14)
        g.tube([(s*.115,.36,-.19),(s*.15,.352,-.195)], .011, STEEL, 10); g.lathe([(0,.012)]+[(.004+i*.0065, .0155 if i % 2 else .013) for i in range(13)]+[(.09,.012),(.09,0)], (s*.15,.352,-.195), (s,0,0), BLK, 14); g.tube([(s*.1,.515,-.42),(s*.185,.515,-.44)], .009, STEEL, 10); g.tube([(s*.115,.45,-.2),(s*.11,.515,-.42),(s*.095,.62,-.4)], .008, DARKM, 8)
        # swing arm, axle and its adjusters
        g.plate([(-.12,.395),(-.13,.325),(-.40,.285),(-.655,.282),(-.665,.338),(-.42,.352),(-.25,.405)], s*.088, .026, STEEL); g.plate([(-.24,.375),(-.25,.33),(-.40,.31),(-.42,.33)], s*.102, .004, DARKM); g.lathe([(0,.024),(.012,.024),(.016,.016),(.03,.016),(.03,0)], (s*.1,.31,-.62), (s,0,0), CHR, 6 if s > 0 else 20); g.box((s*.102,.31,-.655), (.012,.026,.03), DARKM)
        # headers
        g.tube([(s*.048,.61,.17),(s*.052,.60,.27),(s*.06,.50,.365),(s*.06,.33,.355),(s*.045,.205,.24),(-.02+s*.022,.175,.06),(-.06,.185,-.06)], .0185, BRZ, 14, 7); g.lathe([(0,.027),(.012,.027),(.012,.019)], (s*.048,.61,.175), (0,0,1), CHR, 20)
        g.tube([(s*.105,.66,.28),(s*.13,.6,.30),(s*.12,.47,.29)], .011, BLK, 10)
    g.mir(frame)
    g.box((0,.355,.05), (.20,.17,.33), DARKM); g.box((0,.385,-.10), (.18,.15,.14), DARKM); g.box((0,.262,.04), (.15,.04,.24), STEEL, tp=1.12); g.box((0,.53,.105), (.15,.21,.155), DARKM, -.06)
    for i in range(9): g.box((0,.452+i*.0195,.118-i*.0014), (.198,.0075,.202), STEEL if i % 2 else DARKM, -.06)
    g.box((0,.652,.10), (.188,.062,.19), STEEL, -.06); g.box((0,.692,.098), (.15,.03,.15), DARKM, -.06, tp=.92)
    for x in (-.062,.062):
        for z in (.04,.155): g.bolts((x,.704,z), (0,1,0), 0, 1, .007)
    for x in (-.045,.045): g.lathe([(0,.01),(.03,.01),(.034,.006),(.034,0)], (x,.705,.10), (0,1,0), BLK, 10); g.tube([(x,.735,.1),(x*1.4,.75,.05),(x*1.2,.73,-.04)], .0045, RED, 8)
    g.lathe([(0,.036),(.05,.036),(.055,.03),(.055,0)], (0,.325,.21), (0,0,1), GOLD, 24)
    g.box((0,.555,.335), (.235,.215,.028), BLK); g.box((0,.671,.335), (.25,.022,.036), STEEL); g.box((0,.439,.335), (.25,.022,.036), STEEL)
    for i in range(17): g.box((0,.455+i*.0125,.35), (.215,.0035,.006), STEEL)
    g.loft([(.445,.03,.79,.835),(.41,.085,.755,.885,2.5,.85),(.33,.142,.722,.945,2.6,.84),(.21,.164,.705,.975,2.7,.82),(.07,.155,.703,.962,2.7,.8),(-.04,.118,.708,.905,2.6,.8),(-.11,.08,.715,.85,2.4,.85),(-.15,.05,.735,.825,2.2,.9)], PAINT, 40, 7)
    g.lathe([(0,.043),(.006,.043),(.008,.037),(.012,.035),(.015,.028),(.012,.024),(.012,0)], (0,.968,.2), (0,1,-.05), [CHR,CHR,DARKM,CHR,CHR,DARKM], 32); g.bolts((0,.975,.2), (0,1,-.05), .037, 6, .003)
    g.loft([(-.055,.05,.775,.815),(-.12,.10,.768,.826,3,.86),(-.26,.136,.757,.815,3,.86),(-.38,.132,.768,.826,3,.86),(-.46,.118,.80,.868,3,.86),(-.53,.112,.832,.90,3,.84),(-.68,.09,.868,.928,3,.84),(-.765,.055,.885,.922,2.6,.9)], BLK, 36, 6)
    for z, y, w in ((-.2,.8215,.105),(-.27,.8165,.112),(-.34,.8205,.112),(-.6,.9135,.082),(-.66,.923,.076)): g.tube([(-w,y-.012,z),(-w*.6,y,z),(0,y+.0025,z),(w*.6,y,z),(w,y-.012,z)], .0022, DARKM, 6, 4)
    g.loft([(-.12,.085,.675,.765),(-.32,.124,.69,.772,3,1.04),(-.54,.118,.745,.835,3,1.02),(-.74,.088,.81,.895,2.8,1),(-.90,.056,.862,.916,2.6,1),(-.955,.03,.88,.908,2.4,1)], PAINT, 32, 6); g.mir(lambda s: g.plate([(-.36,.745),(-.42,.735),(-.66,.80),(-.72,.835),(-.6,.812)], s*.118, .006, WHT, 0))
    g.box((0,.868,-.94), (.092,.026,.045), RED, .25); g.box((0,.868,-.957), (.075,.012,.02), col('#ff5a48', 21), .25)
    g.tube([(0,.80,-.80),(0,.72,-.90),(0,.60,-.965)], .011, BLK, 8); g.box((0,.575,-.985), (.20,.135,.006), WHT, .18); g.box((0,.575,-.9795), (.215,.15,.008), BLK, .18); g.box((0,.628,-.993), (.15,.012,.003), col('#1d4f9c', 21), .18); g.box((0,.566,-.989), (.14,.042,.003), col('#23262b', 22), .18); g.ball((0,.675,-.945), (.024,.024,.009), RED, 14)
    # shock absorber
    a, b = N([0,.375,-.285]), N([0,.665,-.225]); d = nrm(b - a); L = np.linalg.norm(b - a); g.tube([a, b], .012, CHR, 12); g.lathe([(L*.62,.022),(L*.95,.022),(L*.95,0)], a, d, DARKM, 18); u = nrm(np.cross(d, [1,0,0])); K = 150; g.tube([a + d * (.035 + (L - .085) * i / K) + (u * math.cos(i / K * 7.5 * 2 * pi) + N([1.,0,0]) * math.sin(i / K * 7.5 * 2 * pi)) * .034 for i in range(K + 1)], .0062, GOLD, 8, 1)
    for q in (.03, L - .045): g.lathe([(0,.041),(.008,.041),(.008,.01)], a + d * q, d, STEEL, 24)
    # chain, sprockets and guards
    def cog(c, r, k, t, th=.007): g.plate([(c[2] + math.cos(2*pi*i/(k*4)) * (r + (.005 if i % 4 in (1, 2) else 0)), c[1] + math.sin(2*pi*i/(k*4)) * (r + (.005 if i % 4 in (1, 2) else 0))) for i in range(k*4)], c[0], th, t)
    cog((.074,.365,-.10), .031, 14, STEEL)
    for y0, y1 in ((.398,.372),(.333,.248)):
        for i in range(36): t = i / 35; g.box((.074,y0+(y1-y0)*t,-.10-.52*t), (.013 if i % 2 else .009,.0115,.0125), DARKM if i % 2 else STEEL, math.atan2(y1-y0, .52))
    g.plate([(-.17,.425),(-.17,.41),(-.60,.388),(-.62,.40),(-.58,.408)], .083, .022, BLK); g.fender(.31, -.62, .322, .115, .55, 1.65, BLK)
    # silencer
    g.tube([(-.06,.185,-.06),(-.10,.22,-.18),(-.155,.33,-.36),(-.168,.37,-.42)], .024, BRZ, 16); c, d = N([-.166,.362,-.405]), nrm([-.055,.30,-.95]); g.lathe([(0,.026),(.012,.036),(.05,.050),(.10,.054),(.36,.056),(.40,.054),(.405,.057),(.43,.057),(.455,.046),(.462,.030),(.44,.028),(.44,0)], c, d, [CHR,CHR,CHR,DARKM,DARKM,DARKM,STEEL,STEEL,STEEL,STEEL,BLK], 36, (1,.94)); m = c + d * .2; g.box(m + N([-.056,.005,0]), (.006,.062,.21), STEEL, .3); g.bolts(m + N([-.059,.03,.07]), (-1,0,0), 0, 1); g.bolts(m + N([-.059,-.025,-.06]), (-1,0,0), 0, 1); g.tube([(-.112,.60,-.42),(-.15,.52,-.55)], .008, DARKM, 8)
    g.loft([(.32,.035,.27,.36),(.24,.10,.185,.35,3),(.08,.135,.155,.30,3),(-.08,.12,.165,.26,3),(-.19,.06,.20,.255)], PAINT, 30, 5)
    g.tube([(.13,.33,-.12),(.15,.30,-.02),(.155,.305,.03)], .007, STEEL, 8); g.tube([(.155,.305,.03),(.20,.307,.03)], .010, BLK, 10); g.tube([(-.13,.33,-.12),(-.16,.29,-.03),(-.165,.30,.02)], .007, STEEL, 8); g.box((-.18,.303,.025), (.045,.012,.03), STEEL)
    # ---- what turns with the bars
    ax = nrm([0,.5,-.21]); P = lambda s, t: N([s*.088,.30,.14]) + ax * t
    def side(s):
        f.lathe([(.0,.022),(.02,.026),(.03,.0205),(.24,.0205)], P(s,0), ax, [DARKM,DARKM,CHR], 24); f.lathe([(.19,.0),(.19,.026),(.20,.030),(.225,.030),(.235,.0275),(.60,.0275),(.605,.024),(.62,.024),(.62,.012),(.612,.012),(.612,0)], P(s,0), ax, [BLK,BLK,BLK,BLK,GOLD,GOLD,GOLD,CHR,CHR,RED], 28); f.box(P(s,.0) + N([0,.012,.006]), (.046,.07,.055), DARKM, -.4); f.lathe([(0,.017),(.012,.017),(.012,0)], (s*.108,.31,.14), (s,0,0), CHR, 6)
        # brake caliper and hose
        f.box((s*.081,.385,.045), (.034,.10,.052), RED, -.42); f.box((s*.099,.385,.045), (.006,.066,.034), GOLD, -.42); f.bolts((s*.101,.41,.034), (s,0,0), 0, 1, .006); f.bolts((s*.101,.36,.056), (s,0,0), 0, 1, .006); f.tube([(s*.09,.44,.03),(s*.12,.55,.045),(s*.112,.70,.0),(s*.06,.84,-.03),(s*.16,.96,-.09),(s*.23,.985,-.13)], .0042, BLK, 7, 5)
        # grips, levers, switches, mirrors
        e0, e1 = N([s*.245,.993,-.152]), N([s*.392,1.003,-.217]); d = nrm(e1 - e0); f.lathe([(0,.013),(0,.021),(.006,.022)]+[(.01+i*.0055, .0182 if i % 2 else .0165) for i in range(23)]+[(.142,.019),(.146,.019),(.146,.013)], e0, d, BLK, 18); f.lathe([(0,.016),(.004,.019),(.02,.018),(.026,.011),(.026,0)], e0 + d * .148, d, CHR, 20)
        f.box((s*.218,.988,-.14), (.05,.042,.046), BLK, 0, -s*.4); f.box((s*.212,.998,-.166), (.012,.012,.008), RED if s > 0 else AMB, 0, -s*.4); f.tube([(s*.21,.99,-.118),(s*.25,.991,-.105),(s*.32,.992,-.118),(s*.385,.99,-.163)], .0058, STEEL, 8, 5, .0042, 1.5)
        f.tube([(s*.215,1.0,-.14),(s*.245,1.07,-.115),(s*.30,1.16,-.105),(s*.335,1.195,-.115)], .0065, BLK, 8); f.ball((s*.355,1.215,-.118), (.078,.046,.021), PLA, 26); f.ball((s*.355,1.215,-.1335), (.070,.039,.009), CHR, 26)
        f.tube([(s*.09,.80,.0),(s*.16,.80,.0)], .0065, BLK, 8); f.ball((s*.18,.80,.0), (.03,.015,.020), AMB, 14); f.plate([(.16,.33),(.13,.33),(.05,.55),(.02,.62),(.055,.625),(.09,.56)], s*.069, .005, BLK)
    f.mir(side)
    f.tube([(-.392,1.003,-.217),(-.25,.993,-.153),(-.17,.972,-.118),(-.09,.925,-.102),(0,.915,-.10),(.09,.925,-.102),(.17,.972,-.118),(.25,.993,-.153),(.392,1.003,-.217)], .0118, DARKM, 12); f.tube([(-.145,.962,-.11),(.145,.962,-.11)], .007, DARKM, 8)
    f.box((0,.70,-.03), (.225,.034,.074), STEEL, -.4); f.box((0,.872,-.10), (.225,.026,.07), STEEL, -.4); f.lathe([(0,.022),(.01,.022),(.01,0)], (0,.883,-.105), ax, CHR, 6); f.tube([(0,.70,-.03),(0,.87,-.10)], .02, DARKM, 14); f.mir(lambda s: f.box((s*.045,.90,-.10), (.03,.045,.035), DARKM, -.2))
    f.loft([(.115,.078,.725,.868,2.8),(.09,.104,.698,.90,2.8,.9),(.03,.125,.685,.945,2.9,.86),(-.03,.12,.695,.965,2.9,.84),(-.075,.09,.745,.955,2.8,.86)], PAINT, 36, 6)
    f.lathe([(-.03,.086),(.012,.086),(.02,.080),(.018,.074),(.006,.070)], (0,.795,.106), (0,-.08,1), [BLK,CHR,CHR,CHR], 44, (1,.80)); f.lathe([(.0,.0735),(.006,.071),(.017,.05),(.022,.025),(.0235,0)], (0,.795,.106), (0,-.08,1), LAMP, 40, (1,.80)); f.lathe([(.0225,.021),(.0265,.018),(.0265,0)], (0,.795,.106), (0,-.08,1), CHR, 24); f.mir(lambda s: f.tube([(s*.012,.872,.108),(s*.05,.868,.103),(s*.088,.85,.085)], .0055, LAMP, 8, 5))
    V = []; W = 14; H = 8 # a small smoked screen
    for e in (0, 1):
        for j in range(H + 1):
            for i in range(W + 1): x = 2 * i / W - 1; t = j / H; w = .098 * (1 - .32 * t * t); V.append((x * w, .895 + .165 * t - .02 * abs(x) ** 3 * t, .085 - .10 * t - .05 * x * x - (.003 if e else 0)))
    q = (W + 1) * (H + 1); F = [];
    for j in range(H):
        for i in range(W): a = j * (W + 1) + i; F += [[a, a + 1, a + W + 2, a + W + 1], [a + W + 1 + q, a + W + 2 + q, a + 1 + q, a + q]]
    f.add(V, F, col('#33444d', 23), True)
    f.box((0,.975,-.075), (.125,.075,.022), BLK, -.62); f.box((0,.980,-.0875), (.108,.06,.004), col('#0d3a40', 23), -.62); f.box((-.018,.985,-.0905), (.05,.022,.002), col('#5fe0ee', 21), -.62); f.box((.034,.98,-.0895), (.02,.034,.002), col('#f2b233', 21), -.62)
    f.fender(.31, .14, .322, .118, .35, 2.35, PAINT); return g, f

def tyre(r, w, rim, tread, n=72):
    """A tyre with a bulging side and cut tread, on the x axis."""
    H = w / 2; sh = r - rim; mc = tread == 'moto'; g = Part()
    pr = [(-H*.80,rim-.004),(-H*.92,rim+sh*.18),(-H,rim+sh*.48),(-H*.96,rim+sh*.72),(-H*.80,rim+sh*(.87 if mc else .95)),(-H*.52,rim+sh*(.955 if mc else .992)),(-H*.2,rim+sh*(.993 if mc else 1)),(0,r)]; pr = pr + [(-a, b) for a, b in pr[-2::-1]]
    def cut(j, i):
        if mc: return -.006 if 3 <= j <= 6 and (i + j) % 8 == 0 or 8 <= j <= 11 and (i - j + 4) % 8 == 0 else 0
        return -.010 if (3 <= j <= 5 or 9 <= j <= 11) and (i + j // 2) % 4 == 0 else -.009 if j in (7,) else 0
    return g.lathe(pr, (0,0,0), (1,0,0), BLK, n, None, cut, False)
def spoke(g, x, a, r0, r1, w0, w1, th, t):
    C, S = math.cos(a), math.sin(a); V = []
    for r, w, k in ((r0, w0, 1), ((r0 + r1) / 2, (w0 * .4 + w1 * .6), .8), (r1, w1, 1.05)):
        for u, e in ((-1,-1),(1,-1),(1,1),(-1,1)): V.append((x + e * th / 2 * k, C * r - S * u * w / 2, S * r + C * u * w / 2))
    F = [[0,3,2,1],[8,9,10,11]] + [[j*4+i, j*4+(i+1)%4, (j+1)*4+(i+1)%4, (j+1)*4+i] for j in (0,1) for i in range(4)]; return g.add(V, F, t)
def wheel_moto():
    g = tyre(.31, .118, .222, 'moto'); g.lathe([(-.050,.228),(-.046,.214),(-.030,.202),(-.012,.194),(.012,.194),(.030,.202),(.046,.214),(.050,.228)], (0,0,0), (1,0,0), DARKM, 56, cap=False); g.lathe([(.050,.228),(.046,.214),(.030,.200),(.012,.191),(-.012,.191),(-.030,.200),(-.046,.214),(-.050,.228)][::-1], (0,0,0), (-1,0,0), DARKM, 56, cap=False)
    for s in (-1, 1): g.lathe([(0,.2275),(.0016,.2275),(.0016,.2225),(0,.2225)], (s*.0495,0,0), (s,0,0), RED, 56, cap=False); g.lathe([(0,.092),(0,.128),(.005,.128),(.005,.092)], (s*.058,0,0), (1,0,0), CHR, 48, cap=False); g.lathe([(0,.052),(.012,.045),(.02,.03),(.02,0)], (s*.04,0,0), (s,0,0), STEEL, 28)
    for s in (-1, 1):
        for i in range(24): a = 2 * pi * i / 24; r = .102 if i % 2 else .117; g.lathe([(0,.0042),(.0006,.0042),(.0006,0)], (s*.0632 if s > 0 else -.0583,math.cos(a)*r,math.sin(a)*r), (s,0,0), BLK, 7)
        for i in range(6): spoke(g, s*.0605, i * pi / 3 + .2, .035, .096, .018, .011, .005, GOLD)
    g.lathe([(-.045,.040),(.045,.040)], (0,0,0), (1,0,0), DARKM, 28)
    for i in range(5):
        for d in (-.13, .13): spoke(g, 0, i * 2 * pi / 5 + d * .55, .034, .198, .024, .017, .026, DARKM)
    return g
def wheel_car():
    g = tyre(.335, .24, .238, 'car', 88); g.lathe([(-.105,.243),(-.10,.228),(-.06,.216),(.06,.216),(.10,.228),(.105,.243)], (0,0,0), (1,0,0), STEEL, 60, cap=False); g.lathe([(-.10,.243),(-.06,.213),(.06,.213),(.10,.243)], (0,0,0), (-1,0,0), DARKM, 60, cap=False); g.lathe([(-.02,.165),(.02,.165),(.02,0)], (0,0,0), (1,0,0), DARKM, 44)
    for s in (-1, 1):
        g.lathe([(0,.245),(.006,.245),(.006,.232),(-.004,.226)], (s*.104,0,0), (s,0,0), CHR, 60, cap=False); g.lathe([(0,.165),(.004,.165),(.004,.0)], (s*.022,0,0), (s,0,0), CHR, 44); g.lathe([(0,.068),(.02,.064),(.028,.05),(.03,.034),(.036,.03),(.036,0)], (s*.066,0,0), (s,0,0), [STEEL,STEEL,STEEL,CHR,RED], 36); g.bolts((s*.09,0,0), (s,0,0), .048, 5, .008, CHR); g.box((s*.045,.03,.125), (.045,.11,.05), RED)
        for i in range(5):
            for d in (-.16, .16): spoke(g, s*.088, i * 2 * pi / 5 + d * .8, .052, .232, .034, .026, .022, STEEL)
    return g
def wheel_jeep():
    g = tyre(.42, .26, .262, 'car', 80); g.lathe([(-.11,.268),(-.10,.25),(-.05,.236),(.05,.236),(.10,.25),(.11,.268)], (0,0,0), (1,0,0), CHR, 56, cap=False)
    for s in (-1, 1):
        g.lathe([(0,.268),(.008,.266),(.004,.25),(-.03,.238),(-.05,.215),(-.02,.16),(-.012,.12),(-.03,.09),(0,.085),(.03,.075),(.045,.05),(.05,0)], (s*.108,0,0), (s,0,0), [CHR,CHR,RED,RED,CHR,CHR,CHR,CHR,CHR,CHR,RED], 52, cap=False); g.bolts((s*.095,0,0), (s,0,0), .122, 6, .012, CHR)
        for i in range(8): a = i * pi / 4 + .2; g.lathe([(0,.02),(.006,.02),(.006,0)], (s*.073,math.cos(a)*.19,math.sin(a)*.19), (s,0,0), BLK, 12)
    return g

def wheel_bike():
    g = Part(); ring = lambda r, q, t, n, m, x=0: g.tube([(x, math.cos(2*pi*i/n)*r, math.sin(2*pi*i/n)*r) for i in range(n + 1)], q, t, m, 1)
    ring(.3235, .0165, BLK, 64, 10); ring(.306, .0095, CHR, 56, 8); g.lathe([(-.045,.012),(-.032,.013),(-.030,.024),(-.026,.024),(-.024,.012),(.024,.012),(.026,.024),(.030,.024),(.032,.013),(.045,.012)], (0,0,0), (1,0,0), CHR, 18); g.lathe([(-.052,.008),(.052,.008)], (0,0,0), (1,0,0), STEEL, 6)
    for i in range(32): a = 2*pi*i/32; e = 1 if i % 2 else -1; b = a + (.42 if i % 4 < 2 else -.42); g.tube([(e*.028, math.cos(b)*.022, math.sin(b)*.022), (0, math.cos(a)*.302, math.sin(a)*.302)], .0013, CHR, 3, 1)
    g.box((0,.31,0), (.006,.02,.006), STEEL); g.ball((0,.16,.0), (.004,.02,.035), AMB, 10); return g
def bicycle():
    g, f = Part(), Part(); S, K, H, A = (0,.80,-.20), (0,.30,-.08), (0,.74,.375), (0,.34,-.52); P = PAINT
    g.tube([S, K], .0165, P, 14); g.tube([(0,.765,-.193),(0,.80,.355)], .0155, P, 14); g.tube([K, H], .019, P, 14); g.lathe([(-.075,.021),(-.065,.0245),(.06,.0245),(.07,.021)], (0,.765,.368), (0,.82,-.17), P, 20); g.lathe([(-.036,.024),(.036,.024)], K, (1,0,0), STEEL, 20)
    def m(s):
        g.tube([(s*.022,.302,-.10),(s*.05,.325,-.34),(s*.056,.34,-.515)], .0095, P, 10); g.tube([(s*.014,.765,-.20),(s*.04,.60,-.33),(s*.056,.345,-.515)], .0075, P, 10); g.plate([(-.50,.365),(-.545,.35),(-.545,.325),(-.50,.33)], s*.057, .006, STEEL); g.lathe([(0,.010),(.008,.010),(.010,.006),(.010,0)], (s*.060,.34,-.52), (s,0,0), CHR, 6)
        g.tube([(s*.058,.35,-.525),(s*.062,.55,-.60),(s*.062,.708,-.62)], .0045, STEEL, 8); g.tube([(s*.025,.70,-.27),(s*.062,.715,-.36),(s*.066,.715,-.70),(s*.045,.715,-.745),(0,.715,-.75)], .0052, STEEL, 8)
        f.tube([(s*.032,.70,-.115),(s*.046,.56,-.075),(s*.052,.42,-.015),(s*.055,.34,.02)], .0115, P, 12, 6, .008); f.lathe([(0,.010),(.008,.010),(.010,.006),(.010,0)], (s*.058,.34,.02), (s,0,0), CHR, 6); f.lathe([(0,.0125),(0,.018),(.006,.0185)] + [(.01+i*.006, .0168 if i % 2 else .0155) for i in range(18)] + [(.122,.0165),(.124,.010)], (s*.20,1.012,-.222), nrm([s*.12,.006,-.05]), BLK, 16); f.tube([(s*.17,1.0,-.19),(s*.21,.998,-.175),(s*.29,1.0,-.205)], .0045, CHR, 7); f.tube([(s*.17,1.0,-.19),(s*.10,1.02,-.05),(s*.02,.9,-.08),(0,.7,-.06)], .0026, BLK, 6)
        for i in range(4): f.tube([(s*(.125+.0+i*.012),.745+i*.062,.0-.01*i),(s*(.125+i*.012),.745+i*.062,.21+.008*i)], .003, WIC, 6, 1)
    g.mir(m); WICK = None
    g.lathe([(0,.0125),(.10,.0125)], (0,.79,-.198), (0,.97,-.23), CHR, 14); g.loft([(-.42,.03,.872,.90,2.3),(-.40,.075,.868,.918,2.5,.7),(-.34,.098,.862,.925,2.5,.7),(-.26,.075,.862,.912,2.5,.7),(-.18,.032,.868,.905,2.4,.75),(-.10,.02,.872,.898,2.2,.8)], BLK, 28, 5)
    for x in (-.05, .05): g.lathe([(0,.012),(.05,.012)], (x,.835,-.34), (0,1,0), CHR, 10)
    for i in range(5): g.box((0,.712,-.40-i*.075), (.125,.006,.012), STEEL)
    g.fender(.34, -.52, .352, .05, .75, 2.75, P, .003); g.box((0,.60,-.858), (.042,.05,.02), RED, .2); f.fender(.34, .02, .352, .05, .35, 1.95, P, .003)
    n = 40; g.plate([(-.08 + math.cos(2*pi*i/(n*2)) * (.088 + (.004 if i % 2 else 0)), .30 + math.sin(2*pi*i/(n*2)) * (.088 + (.004 if i % 2 else 0))) for i in range(n*2)], .048, .003, CHR); g.lathe([(0,.045),(.004,.045),(.006,.02),(.006,0)], (.05,.30,-.08), (1,0,0), BLK, 24); g.lathe([(0,.036),(.004,.036)], (.046,.34,-.52), (1,0,0), STEEL, 20)
    for y0, y1 in ((.389,.377),(.211,.303)): g.tube([(.048,y0,-.08),(.048,y1,-.52)], .0042, DARKM, 5, 1)
    g.plate([(-.05,.408),(.01,.36),(-.01,.33),(-.05,.385),(-.10,.40),(-.50,.387),(-.50,.40)], .058, .004, P)
    f.tube([(-.265,1.018,-.249),(-.20,1.012,-.222),(-.13,1.0,-.18),(-.05,.985,-.165),(0,.985,-.163),(.05,.985,-.165),(.13,1.0,-.18),(.20,1.012,-.222),(.265,1.018,-.249)], .0105, CHR, 12); f.tube([(0,.84,-.143),(0,.985,-.163)], .0125, CHR, 12); f.tube([(0,.835,-.142),(0,.69,-.115)], .014, P, 12); f.box((0,.70,-.112), (.085,.028,.034), P); f.ball((.085,1.012,-.17), (.024,.017,.024), CHR, 16); f.lathe([(0,.012),(.02,.03),(.05,.034),(.055,.03),(.05,.026),(.05,0)], (0,.72,-.075), (0,-.05,1), [CHR,CHR,CHR,CHR,LAMP], 24)
    for i in range(13): x = -.12 + i * .02; f.tube([(x,.745,.21),(x*1.3,.932,.234)], .0028, WIC, 5, 1); f.tube([(x,.745,.0),(x*1.3,.932,-.03)], .0028, WIC, 5, 1); f.tube([(x,.745,.0),(x,.745,.21)], .0028, WIC, 5, 1)
    for i in range(4): w = .125 + i*.012; y = .745 + i*.062; f.tube([(-w,y,.21+.008*i),(w,y,.21+.008*i)], .003, WIC, 6, 1); f.tube([(-w,y,-.01*i),(w,y,-.01*i)], .003, WIC, 6, 1)
    f.mir(lambda s: [f.tube([(s*.125,.745,.03+.045*i),(s*.161,.932,.02+.05*i)], .0028, WIC, 5, 1) for i in range(5)]); return g, f
def helmet():
    g = Part(); q = Part(); q.ball((0,0,0), (1,1,1), PAINT, 60); V = N(q.v)[:, [0, 2, 1]] * [1, 1, 1]; F = [x[::-1] for x in q.f]; c = N([0,.098,.036]); R = N([.150,.160,.182])
    def shape(k): W = V * R * k; low = np.clip((.02 - W[:, 1]) / .12, 0, 1); W[:, 2] += low * .028 * (W[:, 2] > 0) * np.clip(W[:, 2] / .12, 0, 1); W[:, 0] *= 1 - .10 * low; return W + c
    def keep(W, fn): return [x for x in F if fn(W[x].mean(0))]
    a = shape(1); front = lambda p: abs(math.atan2(p[0], p[2] - .036)); shell = keep(a, lambda p: p[1] > -.052); o = PAINT; g.add(a, shell, o, True); b = shape(.95); g.add(b, [x[::-1] for x in keep(b, lambda p: p[1] > -.052)], BLK, True)
    v = shape(1.028); g.add(v, keep(v, lambda p: .062 < p[1] < .172 and front(p) < 1.22), GLS, True); e = shape(1.016); g.add(e, keep(e, lambda p: .05 < p[1] < .184 and front(p) < 1.30), BLK, True)
    n = 48; g.tube([(math.sin(2*pi*i/n)*.108, -.054, .046 + math.cos(2*pi*i/n)*.140) for i in range(n + 1)], .011, BLK, 10, 1); g.mir(lambda s: (g.lathe([(0,.024),(.006,.022),(.008,.012),(.008,0)], (s*.150,.115,.075), (s,0,.12), CHR, 24), g.box((s*.045,.012,.236), (.040,.012,.012), BLK, 0, s*.25))); g.box((0,.225,.135), (.05,.010,.05), BLK, .75); return g
def cut(A, tools):
    """Takes shapes out of a closed body; the cut faces keep the tool's colour."""
    bpy.ops.wm.read_factory_settings(use_empty=True); pal = sorted({t for q in [A] + tools for t in q.t})
    def ob(q):
        me = bpy.data.meshes.new('q'); me.from_pydata(q.v, [], q.f); me.attributes.new('tid', 'INT', 'FACE').data.foreach_set('value', [pal.index(t) for t in q.t]); o = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(o); import bmesh; B = bmesh.new(); B.from_mesh(me); bmesh.ops.remove_doubles(B, verts=B.verts, dist=1e-5); bmesh.ops.recalc_face_normals(B, faces=B.faces); B.to_mesh(me); B.free(); return o
    a = ob(A); bpy.context.view_layer.objects.active = a
    for t in tools: m = a.modifiers.new('x', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = ob(t); bpy.ops.object.modifier_apply(modifier='x')
    me = a.data; T = np.zeros(len(me.polygons), 'i4'); me.attributes['tid'].data.foreach_get('value', T); r = Part(); r.add([tuple(v.co) for v in me.vertices], [list(p.vertices) for p in me.polygons], [pal[i] for i in T]); return r
def sportscar():
    S = [(2.15,.24,(.42,.24),(.60,.27),(.68,.36),(.58,.455),(.33,.492),.50),(2.08,.19,(.58,.19),(.76,.24),(.84,.38),(.72,.52),(.42,.54),.548),(1.88,.155,(.72,.155),(.88,.23),(.945,.42),(.85,.625),(.52,.60),.61),(1.38,.15,(.78,.15),(.92,.25),(.985,.48),(.90,.752),(.58,.672),.675),(.92,.15,(.80,.15),(.90,.25),(.955,.5),(.872,.765),(.58,.735),.748),(.55,.15,(.82,.15),(.905,.25),(.938,.5),(.868,.782),(.62,.79),.80),(0,.15,(.82,.15),(.91,.25),(.93,.5),(.88,.795),(.62,.80),.80),(-.6,.15,(.82,.15),(.92,.25),(.95,.52),(.905,.83),(.62,.835),.84),(-1.32,.16,(.78,.16),(.93,.27),(1.0,.52),(.915,.868),(.6,.865),.868),(-1.80,.20,(.72,.20),(.88,.31),(.95,.55),(.855,.83),(.55,.868),.875),(-2.06,.28,(.64,.28),(.78,.36),(.86,.55),(.79,.775),(.5,.83),.838),(-2.15,.36,(.54,.36),(.68,.42),(.76,.55),(.70,.70),(.44,.765),.772)]
    C = lambda a, b, c, d, x: .5 * (2 * b + (c - a) * x + (2 * a - 5 * b + 4 * c - d) * x * x + (-a + 3 * b - 3 * c + d) * x ** 3)
    G = []
    for z, yb, *m, yc in S:
        H = [(0, yb)] + m + [(0, yc)]; full = [(x, y, z) for x, y in H] + [(-x, y, z) for x, y in H[-2:0:-1]]; n = len(full); G.append([C(*[N(full[(i + k) % n]) for k in (-1, 0, 1, 2)], t / 6) for i in range(n) for t in range(6)])
    G = [2 * N(G[0]) - N(G[1])] + [N(q) for q in G] + [2 * N(G[-1]) - N(G[-2])]; O = [C(*q, t / 7) for q in zip(G, G[1:], G[2:], G[3:]) for t in range(7)] + [G[-2]]; n = len(O[0]); m = len(O); b = Part(); b.add([p for r in O for p in r], [[j*n+i, (j+1)*n+i, (j+1)*n+(i+1)%n, j*n+(i+1)%n] for j in range(m-1) for i in range(n)] + [list(range(n)), [(m-1)*n+i for i in range(n)][::-1]], PAINT); T = []
    def q(fn): p = Part(); fn(p); T.append(p)
    for s in (-1, 1):
        for z in (1.38, -1.32): q(lambda p: p.lathe([(0,.405),(.7,.405)], (s*.60,.335,z), (s,0,0), BLK, 56))
        for z in (.52, -.56): q(lambda p: p.box((s*.94,.6,z), (.16,.64,.007), BLK))
        q(lambda p: p.box((s*.94,.285,-.02), (.16,.007,1.08), BLK)); q(lambda p: p.box((s*.60,.78,1.30), (.006,.28,1.02), BLK)); q(lambda p: p.box((s*.58,.86,-1.45), (.006,.12,.82), BLK)); q(lambda p: p.box((s*.97,.56,-.80), (.13,.19,.17), BLK, 0, 0, 0, 1.25)); q(lambda p: p.box((s*.56,.285,2.14), (.17,.09,.22), BLK, 0, s*.25))
    q(lambda p: p.box((0,.76,.795), (1.206,.25,.006), BLK)); q(lambda p: p.box((0,.70,1.81), (1.206,.25,.006), BLK)); q(lambda p: p.box((0,.88,-1.04), (1.166,.1,.006), BLK)); q(lambda p: p.box((0,.275,2.12), (.74,.10,.25), BLK)); q(lambda p: p.loft([(-.64,.70,.24,1.3,8),(-.6,.76,.24,1.3,8),(.45,.76,.24,1.3,8),(.60,.70,.24,1.3,8)], BLK, 44, 3)); q(lambda p: p.box((0,.24,-2.12), (1.0,.13,.3), BLK, .3))
    g = cut(b, T); g.sm = [False] * len(g.f)
    def m2(s):
        g.ball((s*.665,.548,1.945), (.155,.030,.125), BLK, 26); g.ball((s*.668,.556,1.952), (.138,.028,.108), LAMP, 26); g.tube([(s*.53,.545,2.035),(s*.67,.562,2.022),(s*.80,.575,1.93)], .008, CHR, 8)
        g.tube([(s*.22,.645,-2.158),(s*.48,.640,-2.150),(s*.70,.625,-2.108),(s*.80,.62,-2.03)], .017, RED, 12); g.tube([(s*.24,.60,-2.158),(s*.48,.596,-2.150),(s*.70,.585,-2.108)], .008, AMB, 10); g.lathe([(0,.045),(.07,.052),(.075,.048),(.02,.042),(.02,0)], (s*.27,.30,-2.05), (0,.03,-1), [CHR,CHR,CHR,BLK], 28); g.lathe([(0,.045),(.07,.052),(.075,.048),(.02,.042),(.02,0)], (s*.38,.30,-2.05), (0,.03,-1), [CHR,CHR,CHR,BLK], 28)
        g.box((s*.938,.665,-.40), (.016,.022,.13), CHR); g.loft([(.95,.02,.115,.15),(.90,.05,.105,.17,4),(-.86,.05,.105,.17,4),(-.92,.02,.115,.15)], PLA, 12, 2); V = g.v
        # mirrors, pillars, hoops, wing posts
        g.tube([(s*.86,.80,.50),(s*.95,.86,.49)], .013, BLK, 10); g.ball((s*1.02,.895,.475), (.092,.055,.055), PAINT, 24); g.ball((s*1.02,.895,.434), (.078,.044,.018), CHR, 22); g.tube([(s*.755,.785,.66),(s*.70,.95,.45),(s*.645,1.115,.235)], .017, BLK, 12)
        g.tube([(s*.20,.80,-.70),(s*.20,1.02,-.715),(s*.25,1.075,-.72),(s*.55,1.075,-.72),(s*.60,1.02,-.715),(s*.60,.80,-.70)], .020, CHR, 14, 5); g.plate([(-1.90,.85),(-1.80,.85),(-1.92,1.0),(-2.03,1.0)], s*.60, .014, BLK); g.box((s*.86,.985,-1.995), (.012,.09,.30), PAINT)
        # seats
        o = len(g.v); g.loft([(.32,.17,.27,.38,3),(.26,.215,.25,.42,3.4,.94),(-.26,.22,.25,.40,3.4,.94),(-.40,.20,.25,.40,3)], BLK, 28, 4); e = len(g.v); g.loft([(.36,.18,-.07,.05,3),(.42,.215,-.075,.055,3.4),(.72,.205,-.07,.05,3.2),(.94,.15,-.06,.035,3),(1.10,.10,-.055,.02,2.8),(1.15,.05,-.045,.01,2.4)], BLK, 28, 4); g.v[e:] = [(x, z - .02, -.42 - .20 * (z - .4) - y) for x, y, z in g.v[e:]]
        for i in range(5): g.box((0,.47+i*.075,-.362-.015*i), (.22,.055,.02), RED, -.2)
        g.v[o:] = [(x + s * .4, y, z) for x, y, z in g.v[o:]]
    g.mir(m2)
    g.box((0,.785,.50), (1.46,.05,.26), BLK, .06); g.box((0,.70,.42), (1.42,.14,.10), BLK); g.box((.4,.845,.44), (.30,.085,.10), BLK, -.3, 0, 0, .8); g.lathe([(0,.036),(.004,.036)], (.345,.845,.388), (0,.3,-1), col('#5fe0ee', 21), 24); g.lathe([(0,.036),(.004,.036)], (.455,.845,.388), (0,.3,-1), LAMP, 24); g.box((0,.44,-.05), (.17,.16,1.0), BLK); g.tube([(0,.52,.1),(0,.62,.08)], .009, CHR, 10); g.ball((0,.635,.077), (.026,.026,.026), BLK, 16); g.box((0,.775,.367), (.24,.09,.012), col('#0d3a40', 23), -.1)
    P = [(.4 + math.cos(2*pi*i/36)*.172, .86 + math.sin(2*pi*i/36)*.165, .27 + math.sin(2*pi*i/36)*.05) for i in range(37)]; g.tube(P, .0165, BLK, 10, 1); g.tube([(.4,.855,.265),(.4,.80,.42)], .024, BLK, 12); g.ball((.4,.86,.268), (.045,.042,.02), BLK, 18)
    for a in (0, pi, -pi/2): g.tube([(.4,.86,.268),(.4+math.cos(a)*.165,.86+math.sin(a)*.158,.27+math.sin(a)*.048)], .011, STEEL, 8, 1)
    g.tube([(-.645,1.115,.235),(-.35,1.135,.215),(0,1.14,.21),(.35,1.135,.215),(.645,1.115,.235)], .017, BLK, 12)
    V = []; W = 16
    for e in (0, 1):
        for t in (0, .5, 1):
            for i in range(W + 1): x = 2*i/W - 1; V.append((x*(.75-.105*t), .787+.34*t+.02*(1-x*x)*t, .665-.43*t+(.05-.025*t)*(1-x*x)-.006*e))
    k = W + 1; F = []
    for j in (0, 1):
        for i in range(W): a = j*k+i; F += [[a,a+1,a+k+1,a+k],[a+k+3*k,a+k+1+3*k,a+1+3*k,a+3*k]]
    g.add(V, F[W*4:] , col('#4f6a74', 23), True) # only the upper band, so the view stays open
    g.box((0,1.03,-1.995), (1.72,.022,.27), PAINT, -.10); g.box((0,.155,2.02), (1.42,.022,.26), PLA); g.mir(lambda s: [g.box((s*x,.235,-2.02), (.012,.09,.18), PLA) for x in (.08,.18)]); g.box((0,.46,-2.152), (.44,.125,.010), WHT, .12); g.box((0,.46,-2.158), (.34,.05,.004), BLK, .12); g.ball((0,.60,2.105), (.045,.012,.03), CHR, 18)
    for i in range(5): g.box((0,.245+i*.016,2.02), (.72,.004,.03), STEEL)
    return g
WIC = col('#a9793a', 22)
# ---------- shapes drawn by the game's own code
def taken(q):
    P = N(q['p']).reshape(-1, 3); Nn = N(q['n']).reshape(-1, 4)[:, :3] / 127; C = N(q['c']).reshape(-1, 4); I = N(q['i']).reshape(-1, 3); K = np.round(P * 2e4).astype(int); _, first, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); g = Part(); T = inv[I]; ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); I, T = I[ok], T[ok]
    V = P[first]; seen = set(); extra = []; F = []; t = []; En = {}
    for a, b in zip(T, I):
        k = tuple(sorted(a)); c = tuple(int(x) for x in C[b[0]])
        if k in seen: extra.append((V[a], c)); continue
        seen.add(k); F.append([int(x) for x in a]); t.append(c)
        for i in range(3): e = (int(a[i]), int(a[(i + 1) % 3])); En.setdefault(tuple(sorted(e)), []).append({e[0]: Nn[b[i]], e[1]: Nn[b[(i + 1) % 3]]})
    g.add(V, F, t); g.soft = {e for e, L in En.items() if len(L) == 2 and all(L[0][x] @ L[1][x] > .985 for x in e)}
    for p, c in extra: g.add(p, [[0, 1, 2]], c)
    return g

# ---------- Blender: rounded edges, smooth shading, baked shade
def bake(name, g, width, ground, ratio=1, seg=2, reach=.5):
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 48; S.cycles.device = 'CPU'; W = S.world = bpy.data.worlds.new('w'); W.light_settings.distance = reach
    me = bpy.data.meshes.new(name); me.from_pydata(g.v, [], g.f); nf = len(me.polygons); me.validate(); T = g.t
    if len(me.polygons) != nf: raise SystemExit(f'{name}: {nf - len(me.polygons)} bad faces')
    pal = sorted(set(T)); me.attributes.new('tid', 'INT', 'FACE').data.foreach_set('value', [pal.index(t) for t in T]); me.update(); fn = [N(p.normal) for p in me.polygons]; E = {}; soft = getattr(g, 'soft', set())
    for p in me.polygons:
        for k in p.edge_keys: E.setdefault(k, []).append(p.index)
    V = N(g.v); near = np.full(len(V), 9.)
    for p in me.polygons:
        for a, b in p.edge_keys: L = np.linalg.norm(V[a] - V[b]); near[a] = min(near[a], L); near[b] = min(near[b], L)
    bw = np.zeros(len(me.edges), 'f4'); sh = np.zeros(len(me.edges), bool)
    for e in me.edges:
        k = tuple(sorted(e.vertices)); L = E.get(k, [])
        if len(L) != 2: sh[e.index] = True; continue
        a, b = L; ang = math.degrees(math.acos(max(-1, min(1, fn[a] @ fn[b]))))
        if g.sm[a] and g.sm[b] or k in soft or ang < 28: continue
        if ang > 170: sh[e.index] = True; continue
        q = min(1, .28 * min(near[k[0]], near[k[1]]) / width)
        if q < .12: sh[e.index] = True
        else: bw[e.index] = q
    me.attributes.new('bevel_weight_edge', 'FLOAT', 'EDGE').data.foreach_set('value', bw); me.attributes.new('sharp_edge', 'BOOLEAN', 'EDGE').data.foreach_set('value', sh); me.polygons.foreach_set('use_smooth', [True] * nf); ob = bpy.data.objects.new(name, me); S.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    m = ob.modifiers.new('b', 'BEVEL'); m.limit_method = 'WEIGHT'; m.width = width; m.segments = seg; m.use_clamp_overlap = False; m.harden_normals = True; m.miter_outer = 'MITER_ARC' if seg > 1 else 'MITER_SHARP'; bpy.ops.object.modifier_apply(modifier='b')
    if ratio < 1: m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; bpy.ops.object.modifier_apply(modifier='d')
    m = ob.modifiers.new('t', 'TRIANGULATE'); m.keep_custom_normals = True; bpy.ops.object.modifier_apply(modifier='t'); me = ob.data
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=12, rotation=(-pi / 2, 0, 0)); bpy.context.object.select_set(False); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    mt = bpy.data.materials.new('m'); me.materials.clear(); me.materials.append(mt); A = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = A; S.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
    nv, nl, np_ = len(me.vertices), len(me.loops), len(me.polygons); ao = np.zeros(nv * 4, 'f4'); me.color_attributes['ao'].data.foreach_get('color', ao); ao = ao.reshape(-1, 4)[:, 0]; P = np.zeros(nv * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); vi = np.zeros(nl, 'i4'); me.loops.foreach_get('vertex_index', vi); Q = np.zeros(nl * 3, 'f4'); me.corner_normals.foreach_get('vector', Q); Q = Q.reshape(-1, 3); td = np.zeros(np_, 'i4'); me.attributes['tid'].data.foreach_get('value', td)
    ti = np.repeat(td, 3); C = N(pal, float)[ti]; sh = np.sqrt(.30 + .70 * np.clip(ao, 0, 1))[vi]; glass = C[:, 3] == 23; sh[glass] = 1; rgb = C[:, :3].copy(); code = C[:, 3].copy()
    for mark, c in (((255,0,255), 1), ((0,255,0), 2)): h = (rgb == mark).all(1) & (code != 23); rgb[h] = 0; rgb[h, 0] = 255; code[h] = c
    if name in TRAFFIC: h = (rgb >= 253).all(1); code[h] = 29
    rgb = np.round(rgb * sh[:, None]); X = np.c_[np.round(P[vi] * 4000), np.round(Q * 63), rgb, code].astype('i4'); U, inv = np.unique(X, axis=0, return_inverse=True); I = inv.reshape(-1, 3); _, order = np.unique(I.reshape(-1), return_index=True); order = I.reshape(-1)[np.sort(order)]; re = np.empty(len(U), 'i4'); re[order] = np.arange(len(U)); U = U[order]; I = re[I]
    print(f'{name:9s}{len(U):7d} points{len(I):7d} triangles', flush=True); D = np.diff(np.r_[0, I.reshape(-1)]).astype('<i4'); return U, D
TRAFFIC = {'car', 'van', 'bus', 'side', 'moto2'}
src = json.load(open(HERE + '/raw/rides_in.json')); J = {}; B = []
def put(name, g, *a, **k):
    if ONLY and name not in ONLY: return
    U, D = bake(name, g, *a, **k); J[name] = [len(U), len(D) // 3]; B.extend([U[:, :3].astype('<i2').T.tobytes(), U[:, 3:6].astype('i1').T.tobytes(), U[:, 6:10].astype('u1').T.tobytes(), D.tobytes()])
ONLY = set(sys.argv[sys.argv.index('--') + 1:]) if '--' in sys.argv else None
g, f = moto(); put('moto', g, .0032, True, ratio=.58); put('motof', f, .0026, False, ratio=.62)
h = Part(); h.add(g.v, g.f, [(255,255,255,21) if t == PAINT else t for t in g.t]); h.sm = list(g.sm); h.add([(x, y, z + .52) for x, y, z in f.v], f.f, [(255,255,255,21) if t == PAINT else t for t in f.t]); h.sm = g.sm + f.sm; put('moto2', h, .003, True, ratio=.2, seg=1)
put('wmoto', wheel_moto(), .0022, False, reach=.12); put('wcar', wheel_car(), .003, False, ratio=.6, reach=.2); put('wjeep', wheel_jeep(), .003, False, ratio=.6, reach=.2)
for k, w in dict(jeepney=.012, heli=.014, patrol=.012).items(): put(k, taken(src[k]), w, True, ratio=.55 if k == 'patrol' else 1)
g, f = bicycle(); put('bike', g, .0016, True, ratio=.8); put('bikef', f, .0016, False, ratio=.8); put('wbike', wheel_bike(), .001, False, reach=.03); put('helmet', helmet(), .002, False, reach=.05); q = sportscar(); put('sport', q, .006, True, ratio=.62); put('sport2', q, .006, True, ratio=.16, seg=1); put('jeep2', taken(src['jeepney']), .012, True, ratio=.45, seg=1)
for k in ('pistol', 'rifle', 'shotgun', 'carbine', 'bomb'): put(k, taken(src[k]), .0028 if k != 'bomb' else .002, False, reach=.06)
for k in ('car', 'van', 'bus', 'side'): put(k, taken(src[k]), .012, True, ratio=.6, seg=1)
out = HERE + ('/raw/rides_test' if ONLY else '/../public/data/rides'); z = gzip.compress(b''.join(B), 9, mtime=0); open(out + '.bin', 'wb').write(z); json.dump(J, open(out + '.json', 'w')); print(len(z) // 1024, 'KB')
