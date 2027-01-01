"""Draws the platypus as a cartoon. He came as a photograph, and a photograph put through the pen (film-ink.py) is
still one, so here only his shape and where the light falls are kept: the fur is wiped away, and flat colours, a
pen line, tufts, a clean bill and a drawn eye are put in its place.

film-ink.py calls view() for the story and pose() for the fights.
"""
import json, os
import cv2, numpy as np

INK = np.array([.085, .055, .09])
def bgr(x): return np.array([int(x[i:i + 2], 16) / 255 for i in (4, 2, 0)], np.float32)
FUR = [bgr(x) for x in ('4b2b1e', '6f4329', '8f5b35', 'ad7744')]; BELLY = [bgr('b98a58'), bgr('dbb380')]
PAW = [bgr('35211d'), bgr('513630'), bgr('6f4d43')]; BILL = [bgr('3a3a4c'), bgr('555a70'), bgr('757d95'), bgr('a3adc0')]

def st(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(x, s): return cv2.GaussianBlur(x.astype(np.float32), (0, 0), s)
def odd(x, top=255): return min(int(round(x)) | 1, top)
def within(x, m, s): return blur(x * m, s) / (blur(m, s) + 1e-3)
def crisp(m, s, soft=.06):   # a shape with its edge drawn in one sweep
    return st(.5 - soft, .5 + soft, blur(m, s))
def parts(m): return cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
def disc(r): r = max(1, int(round(r))); return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))

def find(a, u, leg=False):
    """bill, eye and paws in the photograph (a: BGRA float, already at its final size)"""
    m = (a[..., 3] > 127).astype(np.float32); rgb = a[..., :3] * m[..., None] + 110 * (1 - m[..., None])
    lab = cv2.cvtColor((rgb / 255).astype(np.float32), cv2.COLOR_BGR2LAB); b = within(lab[..., 2], m, 1.6 * u)
    if leg: return m, lab[..., 0], b, m * 0, (0, 0), 0
    n, lb, s, c = parts((b < 6.5) & (m > 0)); h = a.shape[0]
    score = [0] + [s[i, 4] * (1.6 - c[i][1] / h) for i in range(1, n)]; bill = (lb == int(np.argmax(score))).astype(np.float32)
    bill = cv2.morphologyEx(bill, cv2.MORPH_CLOSE, disc(5 * u)); bill = (blur(bill, 1.6 * u) > .5).astype(np.float32) * m
    # his lower lip is pink: whatever lies between the bill and the air is bill too
    pts = cv2.findNonZero(bill.astype(np.uint8)); hull = np.zeros(m.shape, np.uint8)
    if pts is not None: cv2.fillConvexPoly(hull, cv2.convexHull(pts), 1)
    bill = np.maximum(bill, hull * m); fur = m * (1 - bill); thin = fur - cv2.morphologyEx(fur, cv2.MORPH_OPEN, disc(6 * u))
    bill = np.maximum(bill, thin * cv2.dilate(bill, disc(9 * u)) * (b < 17)); bill = (blur(bill, 1.4 * u) > .5).astype(np.float32) * m
    n, lb, s, c = parts(bill > 0); bill = (lb == 1 + int(np.argmax(s[1:, 4]))).astype(np.float32) if n > 1 else bill
    near = cv2.dilate(bill, disc(34 * u)) * (1 - cv2.dilate(bill, disc(2.5 * u))) * cv2.erode(m, disc(6 * u))
    L = blur(lab[..., 0], 1.5 * u); ring = blur(lab[..., 0], 7 * u); dark = (ring - L) * near
    y, x = np.unravel_index(int(np.argmax(dark)), dark.shape); return m, lab[..., 0], b, bill, (x, y), float(dark.max())

def look(a, like, bill_right=True):
    """where his eye is in a pose: the spot most like the eye in `like` (grey, square), turned as far as it takes"""
    m = a[..., 3] > 127; g = cv2.cvtColor(a[..., :3], cv2.COLOR_BGR2GRAY); g[~m] = 90; n = like.shape[0]; best = (-1, 0, 0)
    lab = cv2.cvtColor(a[..., :3], cv2.COLOR_BGR2LAB); near = (cv2.medianBlur(lab[..., 2], 7) < 135) & m; near[int(a.shape[0] * .8):] = False
    n_, lb, s, _ = parts(near); near = lb == 1 + int(np.argmax(s[1:, 4])) if n_ > 1 else near; near = cv2.dilate(near.astype(np.uint8), disc(40)) > 0
    for turn in range(-60, 61, 10):
        for size in (.88, 1, 1.12):
            t = cv2.warpAffine(like, cv2.getRotationMatrix2D((n / 2, n / 2), turn, size), (n, n))[n // 5:-(n // 5), n // 5:-(n // 5)]; k = t.shape[0]
            q = cv2.matchTemplate(g, t, cv2.TM_CCOEFF_NORMED); q = np.where(near[k // 2:k // 2 + q.shape[0], k // 2:k // 2 + q.shape[1]], q, -1); i = int(np.argmax(q)); v = q.flat[i]
            if v > best[0]: y, x = divmod(i, q.shape[1]); best = (v, x + k / 2, y + k / 2)
    return best

def draw(a, scale=2, u=1., eye=None, ahead=None, sheet=False, leg=False, lids=1., size=1., paper=0, bill_at=None, paws_at=None, gone=None, head=None):
    """a: BGRA. u: how many of its pixels make one of the fight sheet's. eye: (x, y) in a's pixels, or several"""
    h, w = a.shape[:2]; W, H = round(w * scale), round(h * scale); u = u * scale
    if not sheet:   # scraps of the next drawing
        n, lb, st_, _ = parts(a[..., 3] > 20); a = a.copy(); a[lb != 1 + int(np.argmax(st_[1:, 4]))] = 0
        cols = np.nonzero((a[..., 3] > 127).any(0))[0]
        for left, x in ((True, cols[0] + 1), (False, cols[-1] - 1)):   # a bill or a tail that the sheet cut off gets a round end
            run = lambda q: int((a[:, q, 3] > 127).sum()); n = run(x); way = 1 if left else -1
            if n < 14 or n < .8 * run(x + 7 * way): continue
            if left: a[:, :x - 1, 3] = 0
            else: a[:, x + 2:, 3] = 0
            deep = max(6, int(n * .45))
            for d in range(deep):
                q = x + way * (d - 1); col = np.nonzero(a[:, q, 3] > 127)[0]; half = len(col) / 2 * np.sqrt(max(0, 1 - (1 - d / deep) ** 2)) if len(col) else 0
                if len(col): a[:, q, 3] = (a[:, q, 3] * np.clip(half - np.abs(np.arange(h) - col.mean()) + 1, 0, 1)).astype(a.dtype)
    big = cv2.resize(a.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 255); al = big[..., 3] / 255
    m, L, b, bill, guess, _ = find(big, u, leg); eyes = [guess] if eye is None else [(x * scale, y * scale) for x, y in eye]
    if paper:   # the sheet he was photographed on, and his shadow on it
        k = (b < 8) * (yy0 := np.mgrid[0:H, 0:W][0] > paper * H) * m * (1 - cv2.dilate(bill, disc(4 * u))) * (L > 33); k = cv2.morphologyEx(k.astype(np.float32), cv2.MORPH_OPEN, disc(2.5 * u)); k = cv2.dilate(k, disc(3 * u)) * (b < 10)
        al = al * (1 - blur(k, .8 * u).clip(0, 1)); m = (al > .5).astype(np.float32); n, lb, s, _ = parts(m > 0); m = (lb == 1 + int(np.argmax(s[1:, 4]))).astype(np.float32); al = al * cv2.dilate(m, disc(2)); bill = bill * m
    def drawn(polys):
        k = np.zeros((H, W), np.float32)
        for q in polys: cv2.fillPoly(k, [np.round(np.array(q, np.float32) * scale * 8).astype(np.int32)], 1., cv2.LINE_AA, 3)
        return k
    if gone: al = al * (1 - drawn(gone)); m = (al > .5).astype(np.float32)
    if bill_at: bill = (blur(drawn([bill_at]), 2.5 * u) > .5).astype(np.float32) * m
    if leg: eyes = []
    fur = m * (1 - bill); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    def calm(x, mask, k, s):   # the light without the hair
        f = x.copy(); f[mask < .5] = within(x, mask, 6 * u)[mask < .5]; f = f.clip(0, 100) * 2.55
        f = f.astype(np.uint8)
        for _ in range(2): f = cv2.medianBlur(f, odd(k * u))
        return blur(f, s * u) / 2.55
    tone = calm(L, fur, 21, 4.5)
    # paws: greyer than the fur, under him, and not his tail
    bottom = H - 1 - np.argmax(m[::-1], 0); has = m.max(0) > 0
    P = int(30 * u)
    my, mx = np.nonzero(m); by, bx = np.argwhere(bill > 0).mean(0) if bill.any() else (0, W / 2); far = np.argmax(np.hypot(mx - bx, my - by)); tip = np.hypot(xx - mx[far], yy - my[far])
    hue = calm(b * 2, fur, 9, 1.5) / 2; dark = (hue < np.median(hue[fur > 0]) - 1.1) * fur * (yy > bottom - 36 * u) * (1 if leg else tip > 125 * u * size) * (1 - cv2.dilate(bill, disc(12 * u))); dark = cv2.morphologyEx(dark.astype(np.float32), cv2.MORPH_OPEN, disc(4.5 * u))
    toes = m - cv2.morphologyEx(cv2.copyMakeBorder(m, P, P, P, P, cv2.BORDER_CONSTANT), cv2.MORPH_OPEN, disc(13 * u))[P:-P, P:-P]
    n, lb, s, _ = parts(dark > 0); paw = np.isin(lb, [i for i in range(1, n) if s[i, 4] > 230 * u * u and toes[lb == i].mean() > .012]).astype(np.float32)
    paw = cv2.morphologyEx(cv2.copyMakeBorder(paw, P, P, P, P, cv2.BORDER_CONSTANT), cv2.MORPH_CLOSE, disc(9 * u))[P:-P, P:-P] * fur; paw = np.maximum(paw, cv2.dilate(paw, disc(7 * u)) * fur * (yy > bottom - 9 * u))
    if paws_at: paw = drawn(paws_at) * fur; paw = (blur(paw, 1.5 * u) > .5) * fur
    body = tone[fur > 0]; lo, hi = np.percentile(body, [6, 96])
    t = (tone - lo) / max(hi - lo, 6)
    if head: hx, hy, rx, ry = (v * scale for v in head); hr = np.hypot((xx - hx) / rx, (yy - hy) / ry); t = t + .16 * (hr < 1) - .2 * st(1.14, 1, hr) * (hr >= 1)
    c = np.zeros((H, W, 3), np.float32) + FUR[0]
    def plain(m, least):   # a cartoon has large, simple patches of light and shade
        for v in (1, 0):
            n, lb, s, _ = parts(m == v); m = np.where(np.isin(lb, [i for i in range(1, n) if s[i, 4] < least * u * u]), 1 - v, m)
        return m
    def lay(shape, col):
        nonlocal c; shape = plain(shape.astype(np.float32), 420); k = crisp(shape.astype(np.float32), 1.5 * u)[..., None]; c = c * (1 - k) + col * k
    lay(t > .24, FUR[1]); lay(t > .47, FUR[2]); lay(t > .7, FUR[3])
    under = np.where(has, yy / np.maximum(bottom, 1), 0)
    lay((t > .8) & (under > .55) | (t > .92), BELLY[0]); lay((t > .97) & (under > .6), BELLY[1])
    # tufts: short strokes that lie along him, from the bill back
    dist = cv2.distanceTransform((m > 0).astype(np.uint8), cv2.DIST_L2, 5); ds = blur(dist, 9 * u); gx, gy = cv2.Sobel(ds, cv2.CV_32F, 1, 0), cv2.Sobel(ds, cv2.CV_32F, 0, 1)
    ys, xs = np.nonzero(bill); by, bx = (ys.mean(), xs.mean()) if len(ys) else (H / 2, W)
    rnd = np.random.RandomState(7); tuft = np.zeros((H, W), np.float32); glint = np.zeros((H, W), np.float32); step = 19 * u
    for j, gy0 in enumerate(np.arange(step * .5, H, step * .72)):
        for gx0 in np.arange(step * (.5 + .5 * (j % 2)), W, step):
            x, y = gx0 + rnd.uniform(-.3, .3) * step, gy0 + rnd.uniform(-.25, .25) * step; i, k = int(y), int(x)
            if not (0 <= i < H and 0 <= k < W) or fur[i, k] < .5 or paw[i, k] > .5 or dist[i, k] < 5 * u or rnd.rand() < .45: continue
            if eyes and min(np.hypot(x - ex, y - ey) for ex, ey in eyes) < 20 * u or np.hypot(x - bx, y - by) < 30 * u: continue
            away = np.array([x - bx, y - by]); away /= np.hypot(*away) + 1e-6; tan = np.array([-gy[i, k], gx[i, k]]); n = np.hypot(*tan)
            if n > 1e-3: tan /= n; tan *= np.sign(tan @ away) or 1; d = away * .6 + tan * .7
            else: d = away
            d = d / np.hypot(*d) + np.array([0, .18]); d /= np.hypot(*d); side = np.array([-d[1], d[0]]); ln = rnd.uniform(11, 18) * u
            for q in range(rnd.randint(1, 4)):
                p0 = np.array([x, y]) + side * q * 6 * u + d * q * 5 * u; mid = p0 + d * ln * .5 + side * ln * .14; end = p0 + d * ln; wd = 1.6 * u
                pts = np.array([p0, mid + side * wd * .5, end, mid - side * wd * .5]); cv2.fillPoly(tuft if t[i, k] > .2 else glint, [np.round(pts * 8).astype(np.int32)], 1., cv2.LINE_AA, 3)
    keep = (fur * (1 - paw))[..., None]; c = c * (1 - tuft[..., None] * keep * .62) + FUR[0] * .8 * tuft[..., None] * keep * .62; c = c * (1 - glint[..., None] * keep * .8) + FUR[1] * 1.1 * glint[..., None] * keep * .8
    # paws
    pt = calm(L, paw, 5, 1) if paw.any() else L; pv = pt[paw > 0]; pl, ph = np.percentile(pv, [10, 92]) if len(pv) else (0, 1)
    k = crisp(paw, .9 * u)[..., None]; q = ((pt - pl) / max(ph - pl, 4))[..., None]; pc = PAW[0] + (PAW[1] - PAW[0]) * st(.34, .42, q) + (PAW[2] - PAW[1]) * st(.72, .8, q); c = c * (1 - k) + pc * k
    # the bill: smooth, with one clean light on it
    bt = calm(L, bill, 9, 2) if bill.any() else L; bv = bt[bill > 0]; l0, l1 = np.percentile(bv, [5, 97]) if len(bv) else (0, 1); q = ((bt - l0) / max(l1 - l0, 5))[..., None]
    bc = BILL[0] + (BILL[1] - BILL[0]) * st(.2, .26, q) + (BILL[2] - BILL[1]) * st(.52, .58, q) + (BILL[3] - BILL[2]) * st(.86, .92, q); k = crisp(bill, 1.2 * u)[..., None]; c = c * (1 - k) + bc * k
    # the pen: where a leg lies over the body, the mouth, the toes, and round everything
    def lines(x, s, thr):
        d = blur(x, s) - blur(x, s * 2.4); return st(-thr * .5, -thr * 1.6, d)
    def solid(x, least):   # no specks
        n, lb, s, _ = parts(x > .3); return x * np.isin(lb, [i for i in range(1, n) if s[i, 4] > least * u * u])
    pen = np.zeros((H, W), np.float32)
    fine = L.copy(); fine[m < .5] = within(L, m, 4 * u)[m < .5]
    pen = np.maximum(pen, solid(lines(fine, 1.5 * u, 3.6) * cv2.erode(bill, disc(1.5 * u)), 40)); pen = np.maximum(pen, solid(lines(fine, 1.3 * u, 3) * paw, 8))
    def rim(shape, r): e = blur(shape, 1.1 * u); g = np.hypot(cv2.Sobel(e, cv2.CV_32F, 1, 0), cv2.Sobel(e, cv2.CV_32F, 0, 1)); return st(.35, .6, g / (g.max() + 1e-6)) if shape.any() else shape
    if head:   # the cheeks stand out from the body behind them
        side = np.abs((xx - hx) / rx); wob = hr + .012 * np.sin(np.arctan2(yy - hy, xx - hx) * 23); k = (st(1.3 * u, .5 * u, np.abs(wob - 1) * (rx + ry) / 2 / np.maximum(.25, st(.45, .95, side) * 1.6)) * st(.45, .75, side) * fur)[..., None]; c = c * (1 - k) + FUR[0] * .7 * k
    pen = np.maximum(pen, rim(bill, 1)); edge = st(.72, .2, cv2.erode(blur(al, .5 * u), disc(1.9 * u))); steep = cv2.dilate(al, np.ones((3, 3))) - cv2.erode(al, np.ones((3, 3)))
    if sheet: edge *= st(.2, .6, blur(cv2.dilate((steep > .3).astype(np.float32), disc(3 * u)), u))
    pen = np.maximum(pen, edge)[..., None]; c = c * (1 - pen) + INK * pen
    # the eye
    for ex, ey in eyes:
        d = np.array([ex - bx, ey - by]); f = 1 if bx > ex else -1; r = 5.2 * u
        def oval(cx, cy, rx, ry): return st(1.08, .92, np.hypot((xx - cx) / rx, (yy - cy) / ry))[..., None]
        def put(k, col): nonlocal c; c = c * (1 - k) + np.asarray(col, np.float32) * k
        put(oval(ex, ey, r * 2.1, r * 1.75), BELLY[0]); put(oval(ex, ey, r * 1.42, r * 1.32 * lids), INK); put(oval(ex + f * .1 * r, ey + .08 * r, r * 1.08, r * 1.0 * lids), bgr('7a3f16')); put(oval(ex + f * .2 * r, ey, r * .66, r * .7 * lids), INK)
        put(oval(ex + f * .5 * r - .15 * r, ey - .42 * r * lids, r * .32, r * .32 * lids), (1, 1, 1))
        brow = np.array([[ex - f * 2.3 * r, ey - 1.3 * r], [ex - f * .6 * r, ey - 2.15 * r], [ex + f * 1.7 * r, ey - 1.0 * r], [ex - f * .4 * r, ey - 1.55 * r]]); k = np.zeros((H, W), np.float32); cv2.fillPoly(k, [np.round(brow * 8).astype(np.int32)], 1., cv2.LINE_AA, 3); put(k[..., None], INK)
    return np.dstack([(c * 255).clip(0, 255), al * 255]).astype(np.uint8)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); M = 12
FRONT = dict(u=1.5, eye=[(231, 231), (373, 231)], head=(302, 268, 148, 138),
  bill_at=[(250, 240), (262, 218), (300, 212), (338, 217), (356, 240), (380, 258), (390, 285), (392, 300), (402, 315), (403, 335), (393, 350), (395, 365), (385, 382), (350, 392), (330, 402), (290, 404), (262, 398), (240, 388), (215, 378), (208, 355), (198, 335), (200, 310), (212, 297), (215, 270), (228, 252)],
  paws_at=[[(0, 500), (45, 466), (100, 455), (165, 456), (232, 498), (232, 525), (40, 530)], [(355, 510), (385, 466), (425, 457), (490, 452), (530, 462), (587, 505), (420, 530)], [(-5, 445), (20, 400), (82, 386), (92, 420), (98, 452)], [(595, 445), (560, 400), (508, 390), (490, 450)]],
  gone=[[(166, 434), (200, 446), (300, 452), (385, 438), (392, 466), (360, 494), (345, 525), (229, 525), (224, 492), (200, 474), (170, 458)]])
SIDE = dict(u=1.9, eye=[(244, 167)], paper=.6)

def moved(d):   # the numbers above are the drawing's own; it is drawn with a margin round it
    go = lambda p: (p[0] + M, p[1] + M); o = dict(d)
    for k in ('eye', 'bill_at'): o[k] = [go(p) for p in d[k]] if k in d else None
    for k in ('paws_at', 'gone'): o[k] = [[go(p) for p in q] for q in d[k]] if k in d else None
    if 'head' in d: o['head'] = (*go(d['head'][:2]), *d['head'][2:])
    return o
def room(a): return cv2.copyMakeBorder(a, M, M, M, M, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))

def pose(sheet, atlas, i, scale=2):
    """pose i of his fight sheet, drawn `scale` times as large"""
    def cut(k): x, y, w, h = atlas['poses'][k][:4]; return room(sheet[y:y + h, x:x + w])
    eye = cut(14)[92 - 20:92 + 21, 488 - 20:488 + 21]; a = cut(i); _, x, y = look(a, cv2.cvtColor(eye[..., :3], cv2.COLOR_BGR2GRAY)); k = round(M * scale)
    return draw(a, scale, eye=[(x, y)])[k:-k, k:-k]

def view(name, painted, scale=1.7):
    """f, q and s of the film's figure, in the size film-ink.py gives the others"""
    if name in 'fq':
        k = round(M * scale); h, w = painted.shape[:2]; o = draw(room(painted), scale, **moved(FRONT if name == 'f' else SIDE)); return o[k:k + round(h * scale), k:k + round(w * scale)]
    atlas = json.load(open(ROOT + '/src/data/fighterAtlas.json'))['platypus']; whole = pose(cv2.imread(ROOT + '/tools/art/painted/fights/fighters/platypus.webp', -1), atlas, 0, 2 * scale)
    h, w = painted.shape[:2]; W, H = round(w * scale), round(h * scale); out = np.zeros((H, W, 4), np.uint8); al = cv2.resize(painted[..., 3], (W, H), interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
    for bx, by, bw, bh, ox, oy in json.load(open(ROOT + '/src/data/filmCast.json'))['platypus']['s']['parts']:   # one drawing, cut where the painted one was
        X, Y, BW, BH, OX, OY = (round(v * scale) for v in (bx, by, bw, bh, ox, oy)); got = cv2.copyMakeBorder(whole, 0, 20, 0, 20, cv2.BORDER_REPLICATE)[OY:OY + BH, OX:OX + BW]
        h2, w2 = min(got.shape[0], H - Y), min(got.shape[1], W - X); out[Y:Y + h2, X:X + w2] = got[:h2, :w2]; out[Y:Y + h2, X:X + w2, 3] = np.minimum(al[Y:Y + h2, X:X + w2], got[:h2, :w2, 3])
    return out
