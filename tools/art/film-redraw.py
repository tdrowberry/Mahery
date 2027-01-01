# Makes the people in the older pieces of film act. Each is cut at the joints, as a cartoon is: a head turns on
# its neck, a body leans from the hips, a spear is a stiff rod. Nothing is squeezed or stretched. Eyes, lids, the
# lightning and the walker on the hill are drawn new. Every clip ends as it begins, so that it can go round.
#   pip install numpy opencv-python-headless ; python3 tools/art/film-redraw.py p03   (one clip for each run)
import json, math, os, sys
import cv2, numpy as np
cv2.setNumThreads(1); sys.path.insert(0, os.path.dirname(__file__))
loops = __import__('film-loops'); HERE = os.path.dirname(os.path.abspath(__file__)); J = f'{HERE}/../../src/data/footage.json'
H, W = 512, 1152; YY, XX = np.mgrid[0:H, 0:W].astype(np.float32); FPS = 48

def key(t, *ks):
    """[(seconds, value)...]: holds, and goes from one to the next with a soft start and a small settle"""
    if t <= ks[0][0]: return ks[0][1]
    for (a, u), (b, v) in zip(ks, ks[1:]):
        if t <= b: k = (t - a) / (b - a); return u + (v - u) * (k * k * (3 - 2 * k))
    return ks[-1][1]
def go(start, *moves):
    """moves: (at, how long it takes, to). Between moves it stands still."""
    ks = [(0, start)]; v = start
    for at, ms, to in moves: ks += [(at, v), (at + ms, to)]; v = to
    return ks
class Part:
    def __init__(s, poly, pivot, move, soft=5, on=None):
        m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 255); s.w = cv2.GaussianBlur(m, (0, 0), soft).astype(np.float32) / 255
        ys, xs = np.where(s.w > .004); s.box = (ys.min(), ys.max() + 1, xs.min(), xs.max() + 1); s.w = s.w[s.box[0]:s.box[1], s.box[2]:s.box[3]]; s.p, s.move, s.on = pivot, move, on
    def at(s, t):
        d, dx, dy = s.move(t); a = math.radians(d); c, n = math.cos(a), math.sin(a); px, py = s.p; m = np.array([[c, -n, px - c * px + n * py + dx], [n, c, py - n * px - c * py + dy], [0, 0, 1]]); return s.on.at(t) @ m if s.on else m
class Cut:
    """a stiff thing in front of everything else: lifted off the picture, and the picture mended behind it"""
    def __init__(s, poly, part): m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 255); s.m, s.part, s.back = m, part, None
    def off(s, im):
        s.im = im; hole = cv2.dilate(s.m, np.ones((7, 7), np.uint8))
        if s.back is None: s.back = cv2.inpaint(im, hole, 5, cv2.INPAINT_TELEA)
        k = cv2.GaussianBlur(hole, (0, 0), 1.5).astype(np.float32)[..., None] / 255; return (im * (1 - k) + s.back * k).astype(np.uint8)
    def put(s, out, t):
        M = s.part.at(t)[:2]; a = cv2.warpAffine(cv2.GaussianBlur(s.m, (0, 0), .8), M, (W, H), flags=cv2.INTER_LINEAR).astype(np.float32)[..., None] / 255; return (out * (1 - a) + cv2.warpAffine(s.im, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) * a).astype(np.uint8)
def bend(im, parts, t, extra=None):
    X, Y = XX.copy(), YY.copy()
    for p in parts:
        i = np.linalg.inv(p.at(t)); a, b, c, d = p.box; x, y = XX[a:b, c:d], YY[a:b, c:d]; w = p.w
        X[a:b, c:d] += (i[0, 0] * x + i[0, 1] * y + i[0, 2] - X[a:b, c:d]) * w; Y[a:b, c:d] += (i[1, 0] * x + i[1, 1] * y + i[1, 2] - Y[a:b, c:d]) * w
    if extra: dx, dy = extra(t); X += dx; Y += dy
    return cv2.remap(im, X, Y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def ring(x, y, rx, ry=None, n=20): return [(x + rx * math.cos(i * math.tau / n), y + (ry or rx) * math.sin(i * math.tau / n)) for i in range(n)]
def rod(x0, y0, x1, y1, r): d = math.hypot(x1 - x0, y1 - y0); a, b = (x1 - x0) / d, (y1 - y0) / d; return [(x0 - b * r - a * 6, y0 + a * r - b * 6), (x0 + b * r - a * 6, y0 - a * r - b * 6), (x1 + b * r, y1 - a * r), (x1 - b * r, y1 + a * r)]
def ink(im, box, draw, S=6):
    """draws at six times the size, so that small eyes have clean edges. draw(canvas, place, size)"""
    x0, y0, x1, y1 = box; big = cv2.resize(im[y0:y1, x0:x1], None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC); raw = big.copy()
    draw(big, lambda x, y: (int((x - x0 + .5) * S * 16), int((y - y0 + .5) * S * 16)), S); d = cv2.resize(big.astype(np.float32) - raw, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA); im[y0:y1, x0:x1] = (im[y0:y1, x0:x1] + d).clip(0, 255).astype(np.uint8)
def shape(c, at, pts, col): cv2.fillPoly(c, [np.array([at(*p) for p in pts], np.int32)], col, cv2.LINE_AA, 4)
def line(c, at, pts, col, w, S): cv2.polylines(c, [np.array([at(*p) for p in pts], np.int32)], False, col, max(1, int(w * S)), cv2.LINE_AA, 4)
def curve(a, b, c, n=12): return [tuple((1 - k) ** 2 * p + 2 * k * (1 - k) * q + k * k * r for p, q, r in zip(a, b, c)) for k in np.linspace(0, 1, n)]
rng = np.random.default_rng(3)

def p01(t, T):   # two lines of men, and the storm over them. They beat the ground with their spears.
    men = [(75,218,300,1),(165,220,305,1),(235,230,300,1),(280,240,300,1),(345,246,300,1),(378,258,305,1),(415,268,300,1),(765,266,300,-1),(808,260,310,-1),(838,253,310,-1),(875,245,305,-1),(925,238,310,-1),(1000,226,305,-1),(1060,228,300,-1)]
    rods = [(163,150,148,374,155,272),(231,162,212,368,222,270),(303,195,295,360,300,270),(392,205,383,345,0,0),(434,232,424,350,428,293),(368,236,356,345,0,0),(467,248,450,345,0,0),(745,235,752,350,751,288),(858,208,864,365,862,290),(902,185,913,360,909,290),(969,172,980,262,0,0),(1038,185,1060,378,1043,285)]
    parts = []
    for i, (x, top, hip, s) in enumerate(men):
        h = hip - top; w = h * .46; d = (i % 7) * .05
        ks = go(0, (.28 + d, .16, -4 * s), (.95 + d, .5, 1.5 * s), (2.5 + d, .2, 5 * s), (3.0 + d, .35, 2 * s), (3.3 + d, .2, 6 * s), (3.8 + d, .35, 2.5 * s), (4.1 + d, .2, 6.5 * s), (5.0 + d, .9, 0)); b = Part([(x - w, top - 8), (x + w, top - 8), (x + w, hip - 4), (x - w, hip - 4)], (x, hip), lambda t, ks=ks: (key(t, *ks), 0, 0), 5)
        hk = go(0, (.3 + d, .14, 7 * s), (1.2 + d * 2, .4, -3 * s), (2.2 + d, .3, -6 * s), (5.0 + d, .7, 0)); r = h * .24; parts += [b, Part(ring(x + s * 2, top + r * .8, r * 1.15, r * 1.2), (x, top + r * 2), lambda t, hk=hk: (key(t, *hk), 0, 0), 3, b)]
    for i, (x0, y0, x1, y1, hx, hy) in enumerate(rods):
        d = (i % 7) * .05; big = (y1 - y0) / 220; ks = [(0, 0)]
        for at in (2.3, 3.1, 3.9): ks += [(at + d, 0), (at + d + .22, -15 * big), (at + d + .34, 2 * big), (at + d + .44, 0)]
        mv = lambda t, ks=ks: (0, 0, key(t, *ks)); parts.append(Part(rod(x0, y0, x1, y1, 5), (x0, y0), mv, 2.2))
        if hx: parts.append(Part(ring(hx, hy, 10, 9), (hx, hy), mv, 4))
    sky = {}
    def after(im, t):   # the lightning strikes, flickers, and is gone; then it strikes again
        a = im.astype(np.float32)
        if not sky:
            y = a @ np.array([.3, .5, .2], np.float32); near = np.clip(1 - np.abs(XX - 585) / 190, 0, 1) * (YY < 318); bolt = ((y > 168) & (near > 0) & (YY < 312)).astype(np.uint8) * 255; bolt = cv2.dilate(bolt, np.ones((9, 9), np.uint8))
            sky['m'] = cv2.GaussianBlur(bolt, (0, 0), 3).astype(np.float32)[..., None] / 255; sky['glow'] = (np.exp(-(((XX - 590) / 210) ** 2 + ((YY - 130) / 190) ** 2)) * .62 + np.exp(-(((XX - 585) / 60) ** 2 + ((YY - 370) / 90) ** 2)) * .5)[..., None].astype(np.float32); sky['bolt'] = bolt
            sky['dark'] = cv2.GaussianBlur(cv2.inpaint(im, bolt, 7, cv2.INPAINT_TELEA), (0, 0), 2).astype(np.float32)
        L = key(t, (0, 1), (.08, .35), (.14, 1), (.3, .8), (.36, .3), (.42, .9), (1.15, 0), (2.05, 0), (2.09, 1), (2.17, .2), (2.23, 1), (2.5, .7), (3.1, 0), (4.72, 0), (4.75, .8), (4.84, .1), (4.9, .9), (5.5, .1), (6.1, .15), (6.3, 1))
        off = a * (1 - sky['m']) + sky['dark'] * sky['m']; off = off * (1 - sky['glow'] * .8) * .8; warm = np.clip((a[..., 2:] - a[..., :1]) / 60, 0, 1); off = off * (1 - warm) + a * warm; return (off + (a - off) * L).clip(0, 255).astype(np.uint8)
    return 2, parts, None, after, None

def p03(t, T):   # the spear goes in to his throat, and stops
    body = Part([(235,60),(300,20),(440,10),(460,120),(450,215),(400,250),(330,255),(215,262),(225,190)], (345, 268), lambda t: (key(t, *go(0, (1.05, .22, 4.5), (1.5, .5, 3.6), (8.2, 1, 0))), 0, 0), 9)
    push = lambda t: (key(t, *go(0, (1.1, .2, .6), (8.2, .9, 0))), key(t, *go(0, (1.1, .2, 15), (1.5, .5, 12), (8.2, 1, 0))) + math.sin(t * 31) * .7 * key(t, (1.5, 0), (2, 1), (7.8, 1), (8.2, 0)), key(t, *go(0, (1.1, .2, 1), (8.2, 1, 0))))
    spear = Part(rod(196, 201, 800, 272, 9), (440, 232), push, 4); h1, h2 = Part(ring(342, 226, 26, 20), (342, 226), push, 8), Part(ring(478, 234, 27, 20), (478, 234), push, 7)
    head = Part([(268,20),(430,8),(450,90),(420,125),(368,120),(300,100),(250,90)], (372, 125), lambda t: (key(t, *go(0, (1.05, .22, 2), (2.6, .7, 7), (8.2, .9, 0))), 0, 0), 6, body)
    man = Part([(775,160),(890,160),(935,240),(985,330),(900,385),(815,380),(800,340),(792,290)], (880, 392), lambda t: (key(t, *go(0, (1.14, .2, 6.5), (1.55, .5, 5.4), (8.2, 1.1, 0))), 0, 0), 11)
    face = Part([(775,160),(880,155),(900,230),(850,262),(780,262)], (845, 262), lambda t: (key(t, *go(0, (1.16, .2, 9), (2.3, .5, 4), (3.3, .6, -7), (5.0, .5, 6), (6.3, .4, 3), (8.2, 1, 0))), 0, 0), 6, man)
    arm = Part([(640,300),(700,285),(790,320),(840,350),(810,375),(650,365)], (815, 362), lambda t: (key(t, *go(0, (1.14, .2, 9), (1.8, .5, 6), (3.3, .6, -4), (5.1, .5, 3), (8.2, 1, 0))) + math.sin(t * 23) * .35, 0, 0), 7, man)
    def before(im, t):
        shut = key(t, *go(0, (1.12, .06, 1), (1.34, .1, 0), (3.2, .2, 1), (4.95, .25, 0), (6.1, .07, 1), (6.22, .1, 0)))
        def draw(c, at, S):
            if shut > .05: shape(c, at, [(798, 205), (814, 205), (815, 205 + 9 * shut), (798, 206 + 9 * shut)], (66, 98, 158)); line(c, at, curve((798, 206 + 7 * shut), (806, 209 + 7 * shut), (815, 205 + 7 * shut)), (18, 14, 20), 1.5, S)
        ink(im, (785, 195, 830, 225), draw); return im
    return 3, [body, head, h1, h2, man, face, spear], before, None, None, [Cut([(497,233),(640,249),(686,254),(700,251),(760,262),(806,270),(806,274),(690,273),(682,266),(638,263),(497,245)], spear), Cut([(647,352),(650,332),(687,330),(676,316),(681,307),(692,309),(704,322),(718,334),(737,341),(775,342),(800,336),(826,342),(818,368),(790,373),(758,370),(735,362),(718,366),(690,368),(656,362)], arm)]

def p06(t, T):   # the whole clan is there. Some lean to each other; he lifts his head.
    L = [(60,185,46,230),(135,185,42,232),(190,182,38,226),(250,202,36,244),(295,212,29,246),(338,224,27,252),(392,230,25,254),(434,236,23,257),(474,242,21,260)]; R = [(680,242,20,260),(710,236,21,256),(740,234,22,256),(778,230,25,256),(815,222,27,250),(865,214,30,248),(905,202,36,242),(975,200,40,240),(1045,190,44,232),(1118,185,46,232)]
    parts = []
    for i, (x, y, r, ny) in enumerate(L + R):
        s = 1 if x < 576 else -1; d = float(rng.uniform(0, .9)); k = (-1) ** i; big = 3.2 if r > 30 else 4.5
        bk = go(0, (.5 + d, .5, 1.6 * k), (2.3 + d, .5, -1.2 * k), (4.3 + d * .5, .7, 0)); b = Part([(x - r * 1.15, y - r * 1.2), (x + r * 1.15, y - r * 1.2), (x + r * 1.15, ny + r * 1.3), (x - r * 1.15, ny + r * 1.3)], (x, ny + r * 1.6), lambda t, ks=bk: (key(t, *ks), 0, 0), 5)
        hk = go(0, (.4 + d, .28, -big * k), (1.55 + d * .25, .22, big * 1.5 * s), (2.9 + d, .3, big * k), (4.5 + d * .5, .6, 0)); parts += [b, Part(ring(x, y - r * .1, r * .95, r * 1.15), (x - s * r * .1, ny), lambda t, ks=hk: (key(t, *ks), 0, 0), 3.5, b)]
    down = lambda t: key(t, *go(1, (2.2, .55, -.25), (5.1, .5, 1))); parts += [o := Part([(530,215),(625,215),(645,300),(620,345),(535,345),(508,300)], (577, 352), lambda t: (0, 0, 2.5 * down(t)), 8), Part([(545,205),(606,205),(612,262),(590,272),(560,272),(538,262)], (577, 266), lambda t: (1.5 * down(t), 0, 6.5 * down(t)), 4, o)]
    def before(im, t):
        k = key(t, *go(1, (2.35, .2, 0), (3.5, .07, 1), (3.64, .09, 0), (5.1, .3, 1)))
        def draw(c, at, S):
            for x in (568, 585):
                if k > .05: shape(c, at, ring(x, 236, 5.5, 3.2 * k), (62, 88, 134)); line(c, at, [(x - 5, 236 + 2 * k), (x, 237 + 2 * k), (x + 5, 236 + 2 * k)], (16, 14, 20), 1.2, S)
        ink(im, (555, 225, 600, 248), draw); return im
    return 2, parts, before, None, None

def p15(t, T):   # one boy, walking, and clouds that go by
    st = {}
    left = np.clip((520 - XX) / 300, 0, 1) * np.clip((400 - YY) / 90, 0, 1); right = np.clip((XX - 640) / 300, 0, 1) * np.clip((380 - YY) / 90, 0, 1); high = .55 + .45 * np.clip((300 - YY) / 300, 0, 1)
    drift = lambda t: (-left * high * (t * 5.5 - 18) - right * high * (t * 4.2 - 14), 0 * left)
    def after(im, t):
        a = im.astype(np.float32)
        if not st:
            g = a.copy(); x0, x1 = 566, 634; k = ((np.arange(x0, x1) - x0) / (x1 - x0))[None, :, None]; rows = slice(305, 372); sky = a[:, :].copy(); sky[345:372] = a[344:345]; under = g[rows, x0:x1].copy(); g[rows, x0:x1] = sky[rows, x0 - 6:x0].mean(1, keepdims=True) * (1 - k) + sky[rows, x1:x1 + 6].mean(1, keepdims=True) * k
            lum = a[300:420].sum(2); top = np.array([300 + int(np.argmax(lum[:, x] < 210)) for x in range(W)], np.float32); top = cv2.medianBlur(top[None], 5)[0]; top[x0 - 6:x1 + 6] = np.linspace(np.median(top[x0 - 11:x0 - 6]), np.median(top[x1 + 6:x1 + 11]), x1 - x0 + 12); st['top'] = cv2.GaussianBlur(top[None], (31, 1), 4)[0]
            for x in range(x0, x1): y = np.arange(305, 372) - st['top'][x]; w = np.clip(y + .5, 0, 1)[:, None]; g[rows, x] = g[rows, x] * (1 - w) + under[:, x - x0] * w
            hill = g.clip(0, 255).astype(np.uint8); ink(hill, (x0 - 12, 340, x1 + 12, 385), lambda c, at, S: line(c, at, [(x, st['top'][x] + 1.6) for x in range(x0 - 8, x1 + 8)], (22, 15, 22), 3.8, S)); st['g'] = hill[rows, x0 - 2:x1 + 2].astype(np.float32)
        a[305:372, 564:636] = st['g']; im = a.clip(0, 255).astype(np.uint8); step = .74; L = 15.; x = 508 + t / step * L; u = t / step; h = 46.; sh = (22, 14, 26); warm = (52, 78, 170)
        # a foot stays where it was put until the other has passed it
        feet = []
        for side in (0, 1):
            v = (u + side) / 2; n = math.floor(v); f = v - n; down = f < .6; a0 = 508 + (2 * n - side) * L + L * .6; fx = a0 if down else a0 + 2 * L * (lambda k: k * k * (3 - 2 * k))((f - .6) / .4); feet.append((fx, 0 if down else 4.2 * math.sin((f - .6) / .4 * math.pi)))
        ground = lambda x: float(np.interp(x, np.arange(W), st['top'])) + 1.2; hipx = x; bob = .9 * math.cos(u * math.tau); hy = ground(x) - h * .478 - bob * .4
        def draw(c, at, S):
            def leg(fx, up, col):
                fy = ground(fx) - up; dx, dy = fx - hipx, fy - 1.5 - hy; d = min(math.hypot(dx, dy), h * .464); k = math.sqrt(max(0, (h * .233) ** 2 - (d / 2) ** 2)); kx, ky = hipx + dx / 2 + k * dy / max(d, 1), hy + dy / 2 - k * dx / max(d, 1)
                line(c, at, [(hipx, hy), (kx, ky)], col, 5, S); line(c, at, [(kx, ky), (fx, fy - 1.5)], col, 3.6, S); line(c, at, [(fx - 1, fy - 1), (fx + 4, fy - .6)], col, 2.6, S)
            leg(*feet[1], (34, 20, 40)); lean = 3.4; sx, sy = hipx + lean, hy - h * .31 - bob * .3; sw = math.sin(u * math.pi) * 3
            line(c, at, [(sx, sy + 1), (sx + 2 + sw * .5, sy + 8), (sx + 3 + sw, sy + 15)], (34, 20, 40), 3, S); leg(*feet[0], sh)
            shape(c, at, [(hipx - 5, hy + 2), (sx - 6, sy + 1), (sx - 1, sy - 2.5), (sx + 4, sy), (hipx + 5, hy + 2), (hipx + 1, hy + 4)], sh)   # shirt
            bl = math.sin(u * math.tau + .6) * 1.2; shape(c, at, curve((sx - 5, sy), (sx - 11, sy + 9), (hipx - 11 - bl, hy + 5)) + curve((hipx - 11 - bl, hy + 5), (hipx - 6, hy + 3), (sx + 1, sy + 1)), (30, 22, 74))   # his blanket
            line(c, at, [(sx, sy + 1), (sx - 1 - sw * .5, sy + 8), (sx + 1 - sw, sy + 15)], sh, 3.2, S); hx, hyy = sx + 2.6, sy - 6.4; shape(c, at, ring(hx, hyy, 4.6, 5.2), sh); shape(c, at, curve((hx - 1, hyy - 5.4), (hx - 8, hyy - 1), (sx - 7 - bl, sy + 5)) + curve((sx - 7 - bl, sy + 5), (sx - 2, sy + 2), (hx + 2, hyy + 2)), sh)
            shape(c, at, curve((hx - 2, hyy - 2), (hx - 8, hyy - 9), (hx - 14, hyy - 6 - bl)) + curve((hx - 14, hyy - 6 - bl), (hx - 9, hyy - 3.4), (hx - 2, hyy - 1)), sh); line(c, at, curve((hx + 1, hyy - 5.4), (hx + 5.4, hyy - 4), (hx + 4.8, hyy + 1)), warm, .9, S); line(c, at, [(sx + 3.6, sy + 1), (hipx + 4.6, hy)], warm, .9, S)
        ink(im, (int(x) - 45, 290, int(x) + 50, 385), draw); return im
    return 336, [], None, after, drift

def p16(t, T, wake=False):   # he lies down. His eyes close; or, the second time, they open.
    breath = lambda t: .5 - .5 * math.cos(t * math.tau / (T / (2 if wake else 3)))
    arm = Part([(545,150),(640,125),(740,100),(790,115),(880,165),(870,200),(780,190),(700,215),(560,225)], (800, 180), lambda t: (.9 * breath(t), 0, -2.6 * breath(t)), 15)
    head = Part([(250,250),(330,200),(470,200),(540,240),(570,330),(520,400),(400,420),(260,420)], (540, 290), lambda t: (key(t, *(go(-1.6, (.9, 1.5, 0), (T - .9, .8, -1.6)) if not wake else go(0, (1.5, .9, -4), (T - .9, .8, 0)))), 0, 0), 14)
    feather = Part([(385,120),(445,130),(455,215),(420,220)], (428, 222), lambda t: (math.sin(t * math.tau / T * 3) * 1.3, 0, 0), 6, head)
    hand = Part([(560,385),(620,365),(690,370),(680,440),(610,470),(560,440)], (690, 395), lambda t: (key(t, *go(0, (3.1, .35, -3), (3.9, .8, 0))), 0, 0), 8)
    tips = np.clip((150 - YY) / 150, 0, 1); gust = lambda t: (tips * 7 * np.sin(XX * .012 - t * math.tau / T * 2) + np.clip((300 - XX) / 300, 0, 1) * 3 * math.sin(t * math.tau / T * 2), 0 * tips)
    lids = (lambda t: key(t, *go(0, (.95, .14, .42), (1.25, .1, .1), (1.5, .5, .75), (3.0, .07, 0), (3.12, .1, .85), (T - .8, .4, 0)))) if wake else (lambda t: key(t, *go(.62, (.5, .07, 0), (.66, .25, .5), (3.5, .9, .12), (4.5, .5, 0), (T - .5, .4, .62))))
    def before(im, t):
        o = lids(t); look = key(t, *go(0, (2.0, .25, 1), (T - .9, .2, 0))) if wake else .4
        if o < .04: return im
        def draw(c, at, S):
            for x, y0, y1, k in ((469, 262, 296, 1.), (464, 338, 368, .9)):
                g = 15 * o * k; lower = curve((x - 4, y0), (x + 5, (y0 + y1) / 2), (x - 4, y1)); upper = curve((x - 4, y1), (x - 4 - g * 1.5, (y0 + y1) / 2), (x - 4, y0)); m = np.zeros(c.shape[:2], np.uint8); shape(m, at, lower + upper, 255); m = m[..., None].astype(np.float32) / 255; e = np.full_like(c, (205, 196, 186)); my = (y0 + y1) / 2 - 1 + look * 3
                shape(e, at, [(x - 30, y0 - 4), (x - 4 - g * .5, y0 - 4), (x - 4 - g * .5, y1 + 4), (x - 30, y1 + 4)], (150, 138, 130)); shape(e, at, ring(x - 3, my, 7.6), (26, 34, 52)); shape(e, at, ring(x - 2.4, my, 5.2), (34, 62, 104)); shape(e, at, ring(x - 3, my, 3.2), (8, 6, 10)); shape(e, at, ring(x - 6, my - 2.6, 1.7), (250, 246, 240)); c[:] = (c * (1 - m) + e * m).astype(np.uint8)
                line(c, at, upper, (14, 10, 12), 2.6, S); line(c, at, lower, (30, 30, 46), 1.1, S)
        ink(im, (425, 245, 490, 385), draw); return im
    return 2, [arm, head, feather, hand], before, None, gust

def p17(t, T):   # it blinks, slowly, as a friend does; then it makes up its mind
    shut = lambda t: key(t, *go(0, (1.25, .13, 1), (1.48, .2, 0), (3.55, .1, 1), (3.72, .14, .1), (4.4, .35, .38), (5.35, .3, 0)))
    def after(im, t):
        k = shut(t)
        if k < .01: return im
        a = im.astype(np.float32)
        for x, s in ((510, 1), (640, -1)):
            b = np.abs(XX - x) < 48; r = (XX - x) * s; top = 231 + r * .18 + (r / 24) ** 2 * 4; edge = top + 30 * k - (1 - k) * 6; m = np.clip((edge - YY) / 1.6, 0, 1) * np.clip((44 - np.hypot(XX - x, (YY - 246) * 1.5)) / 10, 0, 1) * b; a = a * (1 - m[..., None]) + np.array([9, 6, 8], np.float32) * m[..., None]
            glow = np.exp(-(((XX - x) / 44) ** 2 + ((YY - 246) / 30) ** 2)) * (YY > edge) * k ** 2 * .9; a *= (1 - glow)[..., None]
        return a.clip(0, 255).astype(np.uint8)
    mv = lambda t: (key(t, *go(0, (2.2, .5, 2), (4.3, .5, -1.5), (5.3, .4, 0))), key(t, *go(0, (2.2, .5, 7), (4.3, .5, -3), (5.3, .4, 0))), key(t, *go(0, (2.2, .5, 5), (4.3, .5, 2), (5.3, .4, 0))))
    return 2, [Part([(440,200),(710,200),(710,295),(440,295)], (575, 290), mv, 16)], None, after, None

def c3d(t, T):   # young Yorrun, and what he is thinking of doing
    head = Part([(630,35),(700,20),(840,0),(880,90),(905,160),(905,240),(880,330),(800,345),(730,345),(690,345),(645,290),(640,170)], (770, 335), lambda t: (key(t, *go(-3.6, (2.7, .28, 1.2), (3.1, .4, 0), (6.3, .7, -1.4), (7.1, .7, -3.6))), key(t, *go(-1, (2.7, .28, 0), (7.1, .7, -1))), key(t, *go(5, (2.7, .28, 0), (7.1, .7, 5)))), 15)
    knife = Part([(445,390),(490,370),(560,385),(625,395),(650,430),(780,425),(780,450),(640,482),(560,500),(540,495),(460,490)], (520, 500), lambda t: (key(t, *go(0, (.5, .7, -7), (1.5, .6, 2), (2.75, .2, -4), (5.0, .25, -6.5), (7.1, .7, 0))), 0, key(t, *go(0, (2.75, .2, -6), (7.1, .7, 0)))), 5)
    def before(im, t):
        k = key(t, *go(.55, (2.75, .12, 0), (4.9, .07, 1), (5.02, .1, .25), (7.2, .4, .55)))
        def draw(c, at, S):
            for (x0, y0, x1, y1), col in (((700, 189, 721, 199), (62, 92, 150)), ((753, 189, 788, 177), (38, 26, 168))):
                if k > .04: u = lambda b: curve((x0 - 1, y0 - 1), ((x0 + x1) / 2, (y0 + y1) / 2 - 7 + b), (x1 + 1, y1 - 2)); shape(c, at, u(-2) + u(1 + 15 * k)[::-1], col); line(c, at, u(1 + 15 * k), (16, 10, 18), 2.2, S)
        ink(im, (690, 165, 800, 212), draw); return im
    return 2, [head, knife], before, None, None

def f10(t, T, bye=False):   # Yorrun's son in the doorway. He looks from one of them to the other, and wants to step back.
    body = Part([(672,235),(765,235),(790,330),(800,425),(665,425),(662,330)], (735, 470), lambda t: (key(t, *go(0, (2.45, .18, 3.2), (3.2, .5, 2.2), (5.2, .8, 0))), 0, 0), 9)
    head = Part([(676,232),(755,228),(762,290),(738,306),(700,306),(676,290)], (722, 308), lambda t: (key(t, *go(0, (.8, .2, -4), (1.75, .25, 5), (2.45, .15, -5), (3.9, .4, 3), (5.2, .7, 0))), key(t, *go(0, (2.45, .15, 2), (5.2, .8, 0))), key(t, *go(0, (2.45, .15, 2.5), (5.2, .8, 0)))), 5, body)
    arm = Part([(556,238),(592,235),(620,275),(680,315),(660,338),(600,300),(565,268)], (672, 326), lambda t: (key(t, *go(0, (2.4, .2, -3.5), (3.3, .6, -2), (5.2, .8, 0))), key(t, *go(0, (2.4, .2, 3), (5.2, .8, 0))), 0), 6)
    if bye:   # his father is beside him, and says something; he looks up at him, down, and up again
        body = Part([(672,235),(765,235),(790,330),(800,425),(665,425),(662,330)], (735, 470), lambda t: (key(t, *go(0, (1.3, .6, 1.8), (5.0, .8, 0))), 0, 0), 9); arm.on = body
        head = Part([(676,232),(755,228),(762,290),(738,306),(700,306),(676,290)], (722, 308), lambda t: (key(t, *go(3, (1.2, .5, 7), (3.0, .6, -3), (4.6, .5, 5), (5.5, .6, 3))), 0, key(t, *go(0, (3.0, .6, 2.5), (4.6, .5, 0)))), 5, body); arm.move = lambda t: (key(t, *go(0, (3.1, .6, 2), (5.2, .8, 0))), 0, 0)
    def before(im, t):
        gx, gy = key(t, *go(-.9, (.75, .08, -1), (1.7, .08, 1), (2.4, .07, -.6), (3.8, .1, .7), (5.2, .15, -.9))), key(t, *go(0, (1.7, .08, .3), (3.8, .1, .5), (5.2, .15, 0))); k = key(t, *go(0, (1.66, .05, 1), (1.76, .09, 0), (4.5, .06, 1), (4.62, .1, 0)))
        if bye: gx, gy, k = key(t, *go(.9, (2.95, .12, -.2), (4.5, .1, .9))), key(t, *go(-.3, (2.95, .12, .9), (4.5, .1, -.4))), key(t, *go(.06, (1.0, .07, 1), (1.12, .1, .02), (2.95, .2, .36), (4.3, .08, 1), (4.45, .12, 0), (5.6, .3, .06)))
        def draw(c, at, S):
            for x, y, r in ((697.5, 269, 8.4), (725, 269, 8.4)):
                shape(c, at, ring(x, y, r, r * .98), (196, 214, 226)); shape(c, at, ring(x + gx * 3, y + gy * 2.4, 5), (28, 44, 70)); shape(c, at, ring(x + gx * 3, y + gy * 2.4, 2.7), (8, 6, 10)); shape(c, at, ring(x + gx * 3 - 1.7, y + gy * 2.4 - 1.9, 1.4), (255, 255, 255)); line(c, at, ring(x, y, r, r * .98)[10:] + [(x + r, y)], (20, 14, 22), 1.5, S)
                if k > .04: shape(c, at, [(x - r - .5, y)] + ring(x, y, r + .5, r)[10:] + [(x + r + .5, y)] + curve((x + r, y), (x, y + r * (2.1 * k - 1) * 1.1), (x - r, y)), (52, 104, 176)); line(c, at, curve((x + r, y), (x, y + r * (2.1 * k - 1) * 1.1), (x - r, y)), (20, 14, 22), 1.5, S)
        ink(im, (684, 255, 740, 284), draw); return im
    return 2, [body, head, arm], before, None, None

CLIPS = dict(p01=p01, p03=p03, p06=p06, p15=p15, p16=p16, p17=p17, c3d=c3d, f10=f10)
if __name__ == '__main__':
    id = sys.argv[1]; src = 'p16' if id == 'p16w' else id; v = loops.read(f'{HERE}/footage/before-{src}.mp4'); n = 336 if src == 'p15' else len(v) * (3 if id in ('p03', 'p16') else 2); T = n / FPS
    fn = CLIPS['f10' if src == 'n-bye' else src]; _, parts, before, after, extra, *cuts = fn(0, T, True) if id in ('p16w', 'n-bye') else fn(0, T); cuts = cuts[0] if cuts else []; out = np.empty((n, H, W, 3), np.uint8)
    for i in range(n):
        t = i / FPS; im = v[i % len(v)].copy()
        if before: im = before(im, t)
        whole = im
        for c in cuts: im = c.off(im); c.im = whole
        im = bend(im, parts, t, extra) if parts or extra else im
        for c in cuts: im = c.put(im, t)
        out[i] = after(im, t) if after else im
    to = f'{HERE}/../../public/art/movie/{id}'; loops.enc(out, f'{to}.mp4', 19); cv2.imwrite(f'{to}.webp', loops.read(f'{to}.mp4')[0], [cv2.IMWRITE_WEBP_QUALITY, 88])
    print(id, n, round(T * 1000), os.path.getsize(f'{to}.mp4') // 1000, 'KB')
