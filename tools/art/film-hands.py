# The hands of the film. The fight sheets only ever show fists and hanging arms, and the whole story turns
# on an open hand, so these are modelled: every finger is a chain of round bones, seen from one side,
# and then inked and coloured like the sheets. One set of bones for everybody, so that the same hand is
# held out in the same way in the first scene and in the last.
#   python3 tools/art/film-hands.py [1 open and reaching | 2 clasped | 3 round a wrist | 4 with a knife]
# Writes public/art/cast/hand-<who>-f (open, palm up), -q (coming to take it), clasp-<a>-<b>-f and hold-<a>-<b>-f.
import os, sys, json
import cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); CAST = ROOT + '/public/art/cast/'; DATA = ROOT + '/src/data/filmCast.json'
S = 400  # pixels to the length of a hand
V = lambda *a: np.array(a, np.float32)
unit = lambda v: v / (np.linalg.norm(v) + 1e-9)
def rot(axis, deg):
    a = unit(np.array(axis, float)); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return (np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K).astype(np.float32)

class Hand:
    """bones: [a, b, radius a, radius b, group, part]. parts: 0 forearm, 1 palm, 2.. fingers (5 is the little one), 6 thumb, 7 claw"""
    def __init__(s, who=0): s.b, s.who, s.joints = [], who, []
    def add(s, a, b, ra, rb, g, p): s.b.append((np.array(a, np.float32), np.array(b, np.float32), ra, rb, g, p))
    def move(s, R, t=(0, 0, 0), k=1): s.b = [(R @ a * k + V(*t), R @ b * k + V(*t), ra * k, rb * k, g, p) for a, b, ra, rb, g, p in s.b]; s.joints = [(R @ a * k + V(*t), R @ d, r * k, R @ n) for a, d, r, n in s.joints]; return s

def flat(who=0, curl=(8, 12, 10), spread=1., thumb=((.27, .04, .33), (.42, .11, .45), (.55, .17, .52)), claws=0., arm=1.9, wrist=0., side=0.):
    """a right hand that lies palm up, fingers towards +x and the thumb towards us"""
    h = Hand(who); root = [(.50, 0, .165), (.535, .0, .055), (.51, .0, -.055), (.455, .0, -.155)]; L = [.39, .44, .40, .31]; yaw = [-7, -1, 5, 12]; w = [.053, .055, .052, .045]
    for i in range(4):
        m = V(*root[i]); h.add((.06, -.005, root[i][2] * .62), m, .085, .068, 0, 1)
        d = rot((0, 1, 0), yaw[i] * spread) @ V(1, 0, 0); ax = np.cross(d, V(0, 1, 0)); p = m; a = 0
        for j, (f, c) in enumerate(zip((.46, .30, .24), curl)):
            a += c * (1 + .12 * (i - 1)) if isinstance(c, (int, float)) else c[i]; dd = rot(ax, a) @ d; q = p + dd * L[i] * f; r0, r1 = w[i] * (1.06 - .09 * j), w[i] * (.98 - .1 * j); h.add(p, q, r0, r1, 1 + i, 2 + i)
            h.joints.append((p, dd, r0, rot(ax, a) @ V(0, 1, 0))); p = q
        if claws: h.add(p, p + dd * claws * .13 + rot(ax, a) @ V(0, 1, 0) * claws * .012, w[i] * .62, .008, 1 + i, 7)
    h.add((.1, .035, .12), (.27, .035, .2), .098, .082, 0, 1); h.add((.08, .02, -.09), (.32, .015, -.14), .085, .07, 0, 1)
    t0, t1, t2 = [V(*x) for x in thumb]; h.add((.14, .02, .17), t0, .095, .064, 0, 6); h.add(t0, t1, .064, .058, 5, 6); h.add(t1, t2, .06, .042, 5, 6)
    h.joints += [(t0, unit(t1 - t0), .06, V(0, 1, 0)), (t1, unit(t2 - t1), .054, V(0, 1, 0))]
    if claws: d = unit(t2 - t1); h.add(t2, t2 + d * .12 * claws, .032, .008, 5, 7)
    e = rot((0, 1, 0), side) @ rot((0, 0, 1), wrist) @ V(-1, 0, 0); h.add((.05, 0, .055), e * .1 + V(0, 0, .05), .085, .085, 0, 0); h.add((.05, 0, -.05), e * .1 + V(0, 0, -.045), .083, .083, 0, 0)
    h.add(e * .08 + V(0, 0, .035), e * .62 + V(0, 0, .05), .088, .15, 0, 0); h.add(e * .08 + V(0, 0, -.035), e * .72 + V(0, .02, -.05), .086, .165, 0, 0); h.add(e * .6 + V(0, 0, .06), e * 1.15 + V(0, 0, .03), .152, .2, 0, 0); h.add(e * .7 + V(0, .02, -.05), e * arm, .165, .19, 0, 0); h.add(e * 1.1 + V(0, 0, .03), e * arm, .2, .2, 0, 0)
    return h

def field(P, hands, only=None):
    """distance to the nearest skin; the bones of one hand run into each other softly"""
    best = np.full(len(P), 9, np.float32); who = np.zeros(len(P), np.int8); part = np.zeros(len(P), np.int8); along = np.zeros(len(P), np.float32)
    for h in hands:
        G = {}
        for a, b, ra, rb, g, p in h.b:
            ab = b - a; t = ((P - a) @ ab / (ab @ ab)).clip(0, 1); d = np.linalg.norm(P - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)
            if g in G:
                D, Q, U = G[g]; k = .05 if g == 0 else .016; m = np.clip(.5 + .5 * (D - d) / k, 0, 1); near = d < D; G[g] = (D * (1 - m) + d * m - k * m * (1 - m), np.where(near, p, Q), np.where(near, t, U))
            else: G[g] = (d, np.full(len(P), p, np.int8), t)
        D, Q, U = G[0]
        for g in G:
            if not g: continue
            d, q, u = G[g]; k = .035; # fingers grow out of the palm, but stay apart from each other
            m = np.clip(.5 + .5 * (D - d) / k, 0, 1) if g < 5 else np.clip(.5 + .5 * (D - d) / .03, 0, 1); near = d < D; base = G[0][0]
            s = d - np.clip(1 - np.abs(d - base) / k, 0, 1) ** 2 * k * .25; near = s < D; Q = np.where(near, q, Q); U = np.where(near, u, U); D = np.minimum(D, s)
        w = D < best; best = np.where(w, D, best); who = np.where(w, h.who, who); part = np.where(w, Q, part); along = np.where(w, U, along)
    return best, who, part, along

def outline(hands, box):
    """roughly where they are, so that no time is spent on empty paper"""
    x0, y0, x1, y1 = box; W, H = int((x1 - x0) * S), int((y1 - y0) * S); m = np.zeros((H, W), np.uint8); px = lambda p: (int((p[0] - x0) * S), int((y1 - p[1]) * S))
    for h in hands:
        for a, b, ra, rb, g, p in h.b: cv2.line(m, px(a), px(b), 255, int(2 * (max(ra, rb) + .05) * S), cv2.LINE_8)
    return m.ravel() > 0
def render(hands, box, pitch=38):
    """look at them from in front and from above; returns what each pixel sees"""
    R = rot((1, 0, 0), pitch); hands = [h.move(R) for h in hands]; x0, y0, x1, y1 = box; W, H = int((x1 - x0) * S), int((y1 - y0) * S)
    X, Y = np.meshgrid(x0 + (np.arange(W) + .5) / S, y1 - (np.arange(H) + .5) / S); P = np.stack([X.ravel(), Y.ravel(), np.full(W * H, 1.3)], 1).astype(np.float32); live = outline(hands, box); hit = np.zeros(len(P), bool); near = np.full(len(P), 9, np.float32)
    for _ in range(46):
        i = np.where(live)[0]
        if not len(i): break
        d, *_x = field(P[i], hands); near[i] = np.minimum(near[i], d); P[i, 2] -= np.maximum(d, .002) * .95; done = d < .003; hit[i[done]] = True; live[i[done]] = False; live[i[P[i, 2] < -1.5]] = False
    i = np.where(hit)[0]; Q = P[i]; d, who, part, along = field(Q, hands); n = np.zeros_like(Q)
    for k in range(3): e = np.zeros(3, np.float32); e[k] = .006; n[:, k] = field(Q + e, hands)[0] - field(Q - e, hands)[0]
    n /= np.linalg.norm(n, axis=1)[:, None] + 1e-6
    ao = np.ones(len(i), np.float32)
    for s in (.03, .07, .14): ao -= np.clip(s - field(Q + n * s, hands)[0], 0, 1) / s * .3
    L = unit(V(-.35, .8, .55)); sh = np.ones(len(i), np.float32); T = Q + n * .012; t = np.full(len(i), .02, np.float32)
    for _ in range(16): dd = field(T + L * t[:, None], hands)[0]; sh = np.minimum(sh, np.clip(dd * 14 / t, 0, 1)); t += np.clip(dd, .015, .09)
    crease = np.zeros(len(i), np.float32)
    for h in hands:
        for a, dr, r, up in h.joints:
            v = Q - a; q = v @ dr; off = np.linalg.norm(v - q[:, None] * dr, axis=1); crease = np.maximum(crease, np.exp(-(q / .0065) ** 2) * (off < r * 1.35) * np.clip(n @ up * 2.2, 0, 1) * (who == h.who))
    def img(v, fill=0): o = np.full((H * W,) + v.shape[1:], fill, np.float32); o[i] = v; return o.reshape((H, W) + v.shape[1:])
    return dict(a=np.where(hit.reshape(H, W), 1, np.clip(1 - near.reshape(H, W) * S * .8, 0, 1)), hit=hit.reshape(H, W), z=img(Q[:, 2], -9), n=img(n), who=img(who.astype(np.float32), -1), part=img(part.astype(np.float32), -1), t=img(along), ao=img(ao), sh=img(sh), cr=img(crease), P=img(Q))

def hexc(c): return np.array([int(c[i:i + 2], 16) for i in (4, 2, 0)], np.float32)
# skin of the hand, what covers the forearm, how furred it is (0 bare, 1 fur, 2 scales), claws, and something at the wrist
WHO = {
 'man': ('c67c50', 'c67c50', 0, 0, 'cord'), 'orren': ('b9714a', 'b9714a', 0, 0, 'fringe'), 'stranger': ('b87850', 'b87850', 0, 0, 'wrap'),
 'mahery-bear': ('c67f58', '6d4d37', 1, .8, 0), 'mahery-moose': ('c0764c', '80563a', 1, .3, 0), 'mahery-boar': ('b87a5e', '5e473a', 1, .8, 0), 'mahery-elk': ('cb7c4e', 'b4703c', 1, .5, 0), 'mahery-platypus': ('b48468', '4a352a', 1, .5, 0),
 'mahery-mountainLion': ('cd9264', 'b38657', 1, .8, 0), 'mahery-bobcat': ('cb8558', 'c0804e', 1, .8, 'spots'), 'mahery-buffalo': ('c07a56', '5c4131', 1, .6, 0), 'mahery-wolf': ('c39272', '988a7c', 1, .8, 0), 'mahery-eagle': ('d6a13c', '94704e', 1, 1, 'spots'), 'mahery-falcon': ('d2a23a', '59616e', 1, 1, 'spots'),
 'yorrun': ('b98468', 'b4aca4', 1, .7, 0), 'drevik': ('8d8468', '7d7258', 2, .8, 0), 'skarrow': ('a8717a', '4c3a38', 1, .9, 0), 'warrior': ('b9714a', '7d5a40', 1, .5, 0),
}
def fbm(h, w, sx, sy, seed): sx, sy = sx * S / 300, sy * S / 300; r = np.random.default_rng(seed).random((h, w)).astype(np.float32); r = cv2.GaussianBlur(r, (0, 0), sigmaX=sx, sigmaY=sy); return (r - r.mean()) / (r.std() + 1e-6)

def ink(b, names, seed=3):
    b = dict(b)
    H, W = b['z'].shape; out = np.zeros((H, W, 3), np.float32); n = b['n']; hit = b['hit']; L = unit(V(-.35, .8, .55)); lam = np.clip(n @ L, 0, 1) * (.35 + .65 * cv2.GaussianBlur(b['sh'], (0, 0), 1.6)); amb = .5 + .5 * n[..., 1]
    lit = cv2.GaussianBlur((lam * .95 + amb * .3) * (.45 + .55 * b['ao']), (0, 0), 1); fur_a = np.zeros((H, W), np.float32)
    for k, name in enumerate(names):
        skin, cover, kind, claw, extra = WHO[name]; me = b['who'] == k; part = b['part']; c = np.tile(hexc(skin), (H, W, 1)); arm = (part == 0) & me
        # the fur ends in a ragged line above the wrist
        x = b['reach'][k] if 'reach' in b else np.zeros((H, W)); rag = fbm(H, W, 7, 2.2, seed + k) * .035 + fbm(H, W, 2, 1.2, seed + 9 + k) * .02
        f = np.clip((x + rag - .17) / .07, 0, 1) * me if kind else np.zeros((H, W)); c = c * (1 - f[..., None]) + hexc(cover) * f[..., None]
        if kind == 1:
            hair = fbm(H, W, 9, .9, seed + 20) * .11 + fbm(H, W, 16, 2.2, seed + 21) * .1; c *= (1 + hair * f)[..., None]; fur_a = np.maximum(fur_a, f)
        if kind == 2:
            gx, gy = np.mgrid[0:H, 0:W][::-1].astype(np.float32); u, v = gx / (S / 20), gy / (S / 30); o = np.floor(v) % 2 * .5; s = np.hypot((u + o) % 1 - .5, v % 1 - .5); c *= (1 - .3 * np.clip((s - .36) / .12, 0, 1) * np.clip((x + .5) / .4, 0, 1))[..., None]
        if extra == 'spots': sp = np.clip((fbm(H, W, 7, 4, seed + 40) - .95) / .25, 0, 1) * f; c *= (1 - .55 * sp)[..., None]
        if extra in ('cord', 'wrap', 'fringe'):
            lo, hi = {'cord': (.14, .27), 'wrap': (.1, .5), 'fringe': (.42, 9)}[extra]; band = (x > lo) & (x < hi) & me; col = hexc({'cord': '5b3a26', 'wrap': '7d6a50', 'fringe': '6e4a2c'}[extra]); w = {'cord': 26, 'wrap': 17, 'fringe': 9}[extra]
            line = .5 + .5 * np.sin(x * w * 6.283 * (1 if extra != 'fringe' else .25) + (b['P'][..., 1] * 26 if extra != 'fringe' else 0)); c = np.where(band[..., None], col * (.62 + .5 * line[..., None]), c); b['band'] = b.get('band', 0) + (np.abs(x - lo) < .009) * me
        warm = np.where((part >= 2) & (part <= 6) & me, .06, 0)[..., None] * V(-.5, -.2, 1); c = c * (1 + warm * np.clip(b['t'], 0, 1)[..., None])
        c = np.where(((part == 7) & me)[..., None], hexc('2c2624'), c); c = np.where(((part == 8) & me)[..., None], hexc('b9bfc8'), c); c = np.where(((part == 9) & me)[..., None], hexc('5a3a24'), c); out = np.where(me[..., None], c, out)
    # three tones run into each other, cool in the dark and warm in the light, and the pen over them
    g = out @ V(.11, .59, .3); out = g[..., None] + (out - g[..., None]) * .84; tone = .26 + .30 * np.clip(lit / .3, 0, 1) + .34 * np.clip((lit - .28) / .55, 0, 1) + .16 * np.clip((lit - .86) / .3, 0, 1) ** 1.5; o = out * tone[..., None]; o += (1 - np.clip(lit / .35, 0, 1))[..., None] * V(16, 5, 6) * hit[..., None]
    o *= (1 - .5 * np.clip(b['cr'], 0, 1))[..., None]
    if 'lines' in b: o *= (1 - .42 * b['lines'])[..., None]
    z = np.where(hit, b['z'], -.6); jump = np.zeros((H, W), np.float32)
    for dx, dy in ((3, 0), (-3, 0), (0, 3), (0, -3), (2, 2), (-2, 2), (2, -2), (-2, -2)): jump = np.maximum(jump, np.roll(np.roll(z, dx, 1), dy, 0) - z if False else z * 0 + np.abs(np.roll(np.roll(z, dx, 1), dy, 0) - z))
    pen = np.clip((jump - .035) / .03, 0, 1); pen = np.maximum(pen, np.clip((np.abs(b['who'] - np.roll(b['who'], 1, 1)) + np.abs(b['who'] - np.roll(b['who'], 1, 0))), 0, 1)); pen = np.maximum(pen, np.asarray(b.get('band', np.zeros((H, W))), np.float32)); weight = np.clip(1.25 - lit, .55, 1)
    pen = np.clip(cv2.GaussianBlur(pen.astype(np.float32), (0, 0), 1.3) * 1.35 * weight, 0, 1)[..., None]; o = o * (1 - pen) + V(20, 17, 24) * pen
    hatch = np.clip(fbm(H, W, 7, .7, seed + 60) - .2, 0, 1.5) * np.clip((.62 - lit) / .3, 0, 1) * np.clip(lit / .16, 0, 1) * hit; o *= (1 - .26 * hatch)[..., None]
    a = b['a'] * 1.0
    if fur_a.any(): # tufts along the edge of the fur
        rim = cv2.GaussianBlur(fur_a * (hit > 0), (0, 0), 3); near = cv2.dilate((fur_a > .5).astype(np.uint8), np.ones((21, 21))) > 0; t = fbm(H, W, 3.2, 1.5, seed + 70); add = near & ~hit & (cv2.GaussianBlur(hit.astype(np.float32), (0, 0), 4) + t * .075 > .5)
        fill = cv2.inpaint(o.clip(0, 255).astype(np.uint8), (add).astype(np.uint8), 3, cv2.INPAINT_TELEA).astype(np.float32); o = np.where(add[..., None], fill * .62, o); a = np.maximum(a, cv2.GaussianBlur(add.astype(np.float32), (0, 0), .7))
    solid = hit.astype(np.uint8); rgb = o.clip(0, 255).astype(np.uint8); miss = ((a > .01) & ~hit).astype(np.uint8); edge = cv2.inpaint(rgb, miss, 2, cv2.INPAINT_TELEA) if miss.any() else rgb; rgb = np.where((miss > 0)[..., None] & (rgb.sum(2) < 9)[..., None], edge, rgb)
    return np.dstack([rgb, (a * 255).clip(0, 255).astype(np.uint8)])

def reach_of(b, frames):
    """how far up its own arm each pixel is, counted from the wrist, in hands"""
    b['reach'] = [(b['P'] - w) @ d for w, d in frames]; return b
def creases(b, k, R, t):
    """the three lines of a palm"""
    p = (b['P'] - t) @ R; x, z = p[..., 0], p[..., 2]; up = (b['n'] @ (R @ V(0, 1, 0))) > .25; m = np.zeros(x.shape, np.float32)
    for pts in (((.06, .03), (.17, .045), (.3, .1), (.36, .2)), ((.38, .2), (.3, .06), (.24, -.08), (.2, -.17)), ((.47, .1), (.42, .0), (.36, -.1), (.35, -.2))):
        q = np.array(pts); u = np.linspace(0, 1, 40); c = np.stack([np.polyval(np.polyfit(np.linspace(0, 1, 4), q[:, i], 3), u) for i in (0, 1)], 1)
        d = np.min([np.hypot(x - a, z - e) for a, e in c], 0); m = np.maximum(m, np.exp(-(d / .008) ** 2))
    b['lines'] = np.maximum(b.get('lines', 0), m * up * (b['who'] == k) * (b['part'] <= 1)); return b

# ---- what the story needs of them ----
P = 38; C = rot((1, 0, 0), P); I = V(0, 0, 0); MID = .35  # the middle of a palm
BONDS = [w for w in WHO if w.startswith('mahery-')]
def crop(im, at):
    y, x = np.where(im[..., 3] > 8); x0, x1, y0, y1 = max(0, x.min() - 4), x.max() + 5, max(0, y.min() - 4), y.max() + 5; im = im[y0:y1, x0:x1].copy(); return im, (at[0] - x0, at[1] - y0)
def soften(im, sides):
    """an arm goes out of sight before its drawing ends"""
    H, W = im.shape[:2]; y, x = np.mgrid[0:H, 0:W]; k = np.ones((H, W)); n = 90
    if 'l' in sides: k *= np.clip(x / n, 0, 1)
    if 'r' in sides: k *= np.clip((W - 1 - x) / n, 0, 1)
    if 'b' in sides: k *= np.clip((H - 1 - y) / n, 0, 1)
    im[..., 3] = (im[..., 3] * k).astype(np.uint8); return im
def limb(im, who, wrist, alone=False):
    """the arm that reaches down: it bends a little and swells below the elbow, is dark along its under side, and is lost in the murk before it ends"""
    H, W = im.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(np.float32); m = (cv2.dilate((who == 0).astype(np.uint8), np.ones((5, 5))) * (who != 1)).astype(np.float32); mine = im.astype(np.float32); mine[..., 3] *= m; rest = im.astype(np.float32); rest[..., 3] *= 1 - m
    d = unit(V(-1, -1, 0))[:2]; n = np.array([-d[1], d[0]]); px, py = x - wrist[0], y - wrist[1]; s = (px * d[0] + py * d[1]) / S; t = px * n[0] + py * n[1]; k = np.clip((s - .75) / 1.6, 0, 1.6); off = 46 * np.sin(np.clip((s - .6) / 2.0, 0, 1) * np.pi) - 40 * k ** 2
    wide = 1 + .16 * np.exp(-((s - 1.25) / .42) ** 2) - .10 * np.exp(-((s - 2.0) / .25) ** 2); far = np.clip((s - .5) / .25, 0, 1); mid = -20.; T = (t - off - mid) / (1 + (wide - 1) * far) + mid; dt = (T - t) * far
    p = mine.copy(); p[..., :3] *= p[..., 3:] / 255; p = cv2.remap(p, x + dt.astype(np.float32) * n[0], y + dt.astype(np.float32) * n[1], cv2.INTER_LINEAR); a = p[..., 3:] / 255; c = p[..., :3] / np.maximum(a, .02)
    under = np.clip((-T + 6) / 60, -1, 1) if (n[1] < 0) else np.clip((T - 6) / 60, -1, 1); c = c * (1 - .42 * np.clip(under, 0, 1) * far + .10 * np.clip(-under, 0, 1) * far)[..., None]; murk = 1 - np.clip((s - 1.5) / 1.5, 0, 1); c = c * (.45 + .55 * murk)[..., None]; a = a * np.clip(murk * 1.7, 0, 1)[..., None]
    if alone: return np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8)
    ra = rest[..., 3:] / 255; A = a + ra * (1 - a); C = (c * a + rest[..., :3] * ra * (1 - a)) / np.maximum(A, .004); return np.dstack([C, A * 255]).clip(0, 255).astype(np.uint8)
def save(cast, id, view, im, at, box, sides):
    px = ((at[0] - box[0]) * S, (box[3] - at[1]) * S); im, (ax, ay) = crop(soften(im, sides), px); H, W = im.shape[:2]
    cv2.imwrite(f'{CAST}{id}-{view}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 86])
    cast.setdefault(id, {})[view] = dict(h=H, w=W, face=1, neck=[round(ax), round(ay)], waist=round(ay), hip=9000, eyes=[], mouth=None, chin=round(ay + S / 2), arms=[], legs=[], head=S, parts=[[0, 0, W, H, 0, 0]], sheet=[W, H])
def main(part):
    cast = {} if part else {k: v for k, v in json.load(open(DATA)).items() if not k.startswith(('hand-', 'clasp-', 'hold-', 'grip-', 'sunk-', 'knife-'))}
    mid = lambda R, t: (R @ V(MID, 0, 0) + t)
    seen = {}
    def geo(key, make):
        if key not in seen: seen[key] = make()
        return dict(seen[key])
    claw = lambda w: .5 * WHO[w][3]
    for w in (['man', 'orren', 'skarrow'] + BONDS) * (part == 1):
        box = (-1.75, -.8, 1.2, .62)
        def make(): b = render([flat(claws=claw(w))], box, P); creases(b, 0, C, I); return reach_of(b, [(I, C @ V(-1, 0, 0))])
        save(cast, 'hand-' + w, 'f', ink(geo(('f', claw(w)), make), [w]), C @ V(MID, 0, 0), box, 'l')
    for w in (['stranger', 'yorrun'] + BONDS) * (part == 1):
        box = (-1.2, -.62, 1.75, .8); Z = rot((0, 0, 1), 180)
        make = lambda: reach_of(render([flat(claws=claw(w), curl=(10, 16, 14), thumb=((.29, .05, .31), (.44, .14, .36), (.56, .22, .36))).move(Z)], box, P), [(I, C @ V(1, 0, 0))])
        save(cast, 'hand-' + w, 'q', ink(geo(('q', claw(w)), make), [w]), C @ Z @ V(MID, 0, 0), box, 'r')
    grip = dict(curl=((26, 28, 30, 32), 34, 26), thumb=((.27, .1, .3), (.36, .25, .25), (.42, .33, .13)))
    for a, b_ in ([('orren', 'stranger')] + [(w, 'yorrun') for w in BONDS]) * (part == 2):
        box = (-1.8, -.95, 1.8, .85); ta, tb = V(-.3, -.1, .02), V(.3, .115, .02)
        def make():
            A = flat(0, claws=claw(a), **grip).move(rot((0, 1, 0), -12), ta); B = flat(1, claws=claw(b_), **grip).move(rot((0, 1, 0), 12) @ rot((0, 0, 1), 180), tb)
            return reach_of(render([A, B], box, P), [(C @ ta, C @ V(-1, 0, 0)), (C @ tb, C @ V(1, 0, 0))])
        save(cast, f'clasp-{a}-{b_}', 'f', ink(geo(('c', claw(a), claw(b_)), make), [a, b_]), C @ V(0, 0, 0), box, 'lr')
    # a hand closed round the wrist of somebody who is going down
    ax = unit(V(.22, 1, 0)); p = V(ax[1], -ax[0], 0); z = V(0, 0, 1); wv = V(.1, -.1, 0); wg = wv - ax * .16 - p * .36 + z * .2
    for w in BONDS * (part == 3):
        box = (-2.5, -1.7, 1.0, 2.5)
        def make():
            vic = flat(1, curl=(16, 20, 16), claws=.4, arm=1.9).move(np.stack([ax, z, np.cross(ax, z)], 1).astype(np.float32) @ rot((1, 0, 0), 35), wv)
            g = flat(0, curl=((38, 40, 42, 44), 52, 40), thumb=((.3, .08, .3), (.42, .2, .3), (.5, .32, .24)), claws=claw(w), side=34, arm=3.2).move(np.stack([p, -z, np.cross(p, -z)], 1).astype(np.float32), wg)
            return reach_of(render([g, vic], box, 0), [(wg, unit(-p * .8 + ax * .55)), (wv, -ax)])
        b = geo(('h', claw(w)), make); both = ink(b, [w, 'drevik']); save(cast, f'hold-{w}-drevik', 'f', limb(both.copy(), b['who'], ((wv[0] - box[0]) * S, (box[3] - wv[1]) * S)), wv, box, 'lb')
        mine = limb(both.copy(), b['who'], ((wv[0] - box[0]) * S, (box[3] - wv[1]) * S), True); save(cast, f'grip-{w}', 'f', mine, wv, box, 'l')
        if w == BONDS[0]: # and the wrist, before anybody has hold of it
            vic = geo('v', lambda: reach_of(render([flat(1, curl=(16, 20, 16), claws=.4, arm=1.9).move(np.stack([ax, z, np.cross(ax, z)], 1).astype(np.float32) @ rot((1, 0, 0), 35), wv)], box, 0), [(wv, -ax), (wv, -ax)])); save(cast, 'sunk-drevik', 'f', ink(vic, [w, 'drevik']), wv, box, 'b')
    # and a fist with a knife in it
    for w in BONDS * (part == 4):
        box = (-1.6, -1.1, 1.5, 1.2); tilt = rot((0, 0, 1), -52)
        def make():
            g = flat(0, curl=((74, 76, 78, 80), 82, 48), thumb=((.3, .1, .27), (.4, .23, .2), (.42, .3, .06)), claws=claw(w) * .6, wrist=0, side=-34, arm=1.9); c = V(.43, .16, 0); up = V(0, 0, 1)
            g.add(c - up * .3, c + up * .27, .042, .04, 8, 9); g.add(c + up * .27 - V(.07, 0, 0), c + up * .27 + V(.07, 0, 0), .03, .03, 8, 9)
            for q in range(5): g.add(c + up * .3 + V(-.055 + q * .025, 0, 0), c + up * (1.02 - abs(q - 1.3) * .09) + V(.02, 0, 0), .017, .004, 9, 8)
            return reach_of(render([g.move(tilt @ np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], np.float32))], box, 8), [(I, unit(V(-.86, .1, 0)))])
        save(cast, 'knife-' + w, 'f', ink(geo(('k', claw(w)), make), [w]), V(.3, -.2, 0), box, 'l')
    return cast
if __name__ == '__main__':
    from multiprocessing import Pool
    cv2.setNumThreads(1); only = [int(a) for a in sys.argv[1:]] or [1, 2, 3, 4]; cast = main(0) if len(only) == 4 else json.load(open(DATA))
    with Pool(4) as p:
        for c in p.map(main, only): cast.update(c)
    json.dump(cast, open(DATA, 'w'), separators=(',', ':')); print(len(cast), 'in the cast')
