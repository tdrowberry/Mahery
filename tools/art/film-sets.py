# Takes the people out of pieces of the film, so that the actors (film-cast.py) can stand there instead.
#   pip install numpy opencv-python-headless ; python3 tools/art/film-sets.py
import json, os, sys
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
loops = __import__('film-loops'); ART = loops.R; DATA = os.path.join(os.path.dirname(__file__), '../../src/data/footage.json')

def hole(shape, *polys, soft=9):
    m = np.zeros(shape[:2], np.uint8)
    for p in polys: cv2.fillPoly(m, [np.array(p, np.int32)], 255)
    return cv2.GaussianBlur(m, (0, 0), soft).astype(np.float32)[..., None] / 255
def mirror(im, about, dy=0):
    """the other side of the picture, turned over"""
    H, W = im.shape[:2]; x = np.arange(W); s = 2 * about - x; s = np.abs(s); s = np.where(s >= W, 2 * W - 2 - s, s).astype(int).clip(0, W - 1); return np.roll(im[:, s], dy, 0)

def fire(v):   # Yorrun's fire without Yorrun, and with the far tent the right way round
    f = np.median(v, 0); m = hole(f.shape, [(228,110),(350,96),(440,120),(520,300),(545,440),(500,512),(180,512),(206,360)], soft=12); return f, mirror(f, 612), m
def tree(v):
    f = np.median(v, 0); m = hole(f.shape, [(760,120),(900,110),(1010,250),(1040,430),(1010,512),(700,512),(690,400),(740,300)], soft=10); return f, mirror(f, 575), m
def path(v):   # each side of the field runs on until they meet, with the path between them
    f = np.median(v, 0); H, W = f.shape[:2]; x = np.arange(W); L = f[:, np.where(x > 452, 904 - x, x).clip(0, W - 1)]; R = f[:, np.where(x < 692, 1384 - x, x).clip(0, W - 1)]
    k = np.clip((x - 548) / 56, 0, 1)[None, :, None]; k = k * k * (3 - 2 * k); g = L * (1 - k) + R * k
    for lo, hi, frm in ((650, 800, 116), (386, 512, -112)):   # where a half meets its own reflection, a clump of the grass beside it grows over the join
        w = (np.clip((x - lo) / 26, 0, 1) * np.clip((hi - x) / 26, 0, 1))[None, :, None] * np.clip((np.arange(H) - 250) / 14, 0, 1)[:, None, None]; g = g * (1 - w) + np.roll(g, -frm, 1) * w
    # the path: the same earth from his feet up to where it is lost in the grass
    y = np.arange(H)[:, None]; mid = 590 + (np.clip((470 - y) / 230, 0, 1) ** 1.6) * 96; half = 6 + np.clip((y - 262) / 250, 0, 1) ** 1.5 * 118; wob = np.sin(y * .19) * 3 + np.sin(y * .071 + 1) * 5
    a = np.clip((half - np.abs(x[None] - mid - wob)) / 7, 0, 1) * np.clip((y - 262) / 20, 0, 1); earth = np.array([[58, 74, 122]], np.float32) * (1.42 - .72 * np.clip((y - 262) / 250, 0, 1)); n = cv2.GaussianBlur(np.random.default_rng(1).random((H, W)).astype(np.float32), (0, 0), sigmaX=9, sigmaY=1.6); n = (n - n.mean()) / n.std()
    rut = np.exp(-((np.abs(x[None] - mid - wob) - half * .5) / (half * .12 + 1)) ** 2); road = (earth[:, None] * (1 + n[..., None] * .07 - rut[..., None] * .13)); a = a[..., None]; rim = (a * (1 - a) * 4) ; g = (g * (1 - a) + road * a) * (1 - .45 * rim)
    m = np.clip((x - 440) / 10, 0, 1) * np.clip((740 - x) / 10, 0, 1); return f, g, np.repeat(np.maximum(m[None], a[..., 0])[..., None], 1, 2).astype(np.float32)
def clip(id): return np.stack(loops.read(f'{os.path.dirname(os.path.abspath(__file__))}/footage/{id}.mp4')[::6]).astype(np.float32)
def ridge(v):   # one evening sky out of three pictures of it, with no half of it turned over
    f = np.median(v, 0); H, W = f.shape[:2]; a, c = np.median(clip('c5i'), 0), np.median(clip('c5k'), 0); out = np.zeros_like(f); wt = np.zeros((H, W, 1), np.float32)
    def put(src, x0, x1, at, dy=0, k=1., tone=1.):   # a stretch of it, moved to where it is wanted, soft at both ends
        w = int((x1 - x0) * k); p = cv2.resize(src[:, x0:x1], (w, H), interpolation=cv2.INTER_CUBIC); p = np.vstack([np.repeat(p[:1], dy, 0), p[:H - dy]]) if dy >= 0 else np.vstack([p[-dy:], np.repeat(p[-1:], -dy, 0)])
        l, r = max(0, at), min(W, at + w); q = p[:, l - at:r - at] * tone; x = np.arange(l, r); g = np.minimum(np.clip((x - at) / 70 + (at <= 0) * 9, 0, 1), np.clip((at + w - x) / 70 + (at + w >= W) * 9, 0, 1)) ** 2 + 1e-4; out[:, l:r] += q * g[None, :, None]; wt[:, l:r] += g[None, :, None]
    put(a, 0, 410, 0, 34); put(f, 712, 1152, 335, 0, 1.12); put(c, 0, 250, 770, -14, 1.55, 1.12)
    return f, shelf(out / wt), np.ones((H, W, 1), np.float32)
def shelf(g):   # the rock goes on all the way across, so that everyone has something to stand on; the raven's foot goes
    H, W = g.shape[:2]; x = np.arange(W); g = g.copy()
    f = np.median(clip('c5h'), 0)
    src = 150 + np.abs((x * .9 + 40) % 400 - 200) * 1.05; edge = 436 - (src - 130) * .178 + 3; rng = np.random.default_rng(4); wob = cv2.GaussianBlur(rng.random((1, W)).astype(np.float32), (0, 0), 26)[0]; top = 396 + (wob - wob.mean()) / wob.std() * 5
    y = np.arange(H, dtype=np.float32)[:, None]; k = (y - top) / (H - top); my = edge + k * (508 - edge); rock = cv2.remap(f.astype(np.float32), np.repeat(src[None], H, 0).astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR)
    a = np.clip(y - top, 0, 1)[..., None]; line = np.exp(-((y - top) / 1.7) ** 2)[..., None]; g = g * (1 - a) + rock * (1 - .35 * np.clip(k, 0, 1)[..., None]) * a; return g * (1 - line * .85)
def soft(h, w): y, x = np.mgrid[0:h, 0:w]; return np.clip(np.minimum(np.minimum(x, w - 1 - x) / 14, np.minimum(y, h - 1 - y) / 10), 0, 1)[..., None]
def steps(v):   # the snow, before anybody has walked on it
    f = np.median(v, 0); a = hole(f.shape, [(535,212),(600,212),(640,400),(650,512),(520,512),(520,330)], soft=7); g = f.copy(); g[205:] = cv2.GaussianBlur(np.roll(f, 190, 1), (0, 0), 1)[205:]; return f, g, a

def asleep(v):   # the grass at night, with nothing in it
    f = np.median(v, 0); return f, np.roll(f, 130, 0), hole(f.shape, [(430,190),(716,190),(716,306),(430,306)], soft=16)
def dawn(f, dark=None):   # the camp again, once the night is over
    g = f.astype(np.float32) / 255; H, W = g.shape[:2]; y = np.linspace(0, 1, H)[:, None]; l = g @ np.array([.11, .59, .3], np.float32); cold = np.clip((g[..., 0] - g[..., 2] + .03) / .1, 0, 1) * np.clip((.72 - y) / .1, 0, 1); cold = cv2.GaussianBlur(cold * (1 if dark is None else 1 - dark[..., 0]), (0, 0), 1.5)[..., None]
    sky = np.array([.62, .5, .62], np.float32) * (1 - y[..., None] / .55).clip(0, 1) + np.array([.5, .68, .96], np.float32) * (y[..., None] / .55).clip(0, 1); day = np.clip(g ** (.74 + .5 * np.clip((.13 - cv2.GaussianBlur(l, (0, 0), 2)) / .11, 0, 1))[..., None] * np.array([1.02, 1.0, .98], np.float32) + .035, 0, 1); day = day * .86 + (day @ np.array([.11, .59, .3], np.float32))[..., None] * np.array([.96, .92, 1.02], np.float32) * .14
    return (day * (1 - cold) + (sky * (.72 + cv2.GaussianBlur(l, (0, 0), 5)[..., None] * 1.5)) * cold).clip(0, 1) * 255
def riverfire(v):   # the river after dark, with a fire on its bank: the ground and the flames are those of the gulch
    f = np.median(v, 0); return f, f, np.zeros(f.shape[:2] + (1,), np.float32)
def bank(out):
    fire = np.stack(loops.read(f'{ART}c2a.mp4')).astype(np.float32); H, W = fire.shape[1:3]; y, x = np.mgrid[0:H, 0:W].astype(np.float32); n = cv2.GaussianBlur(np.random.default_rng(7).random((1, W)).astype(np.float32), (0, 0), 14)[0]; n = (n - n.mean()) / n.std()
    ground = np.clip((y - (424 + n[x.astype(int)] * 6)) / 5, 0, 1); near = np.exp(-(((x - 565) / 110) ** 2 + ((y - 400) / 120) ** 2) ** 2); res = []
    for i in range(min(len(out), len(fire))):
        q, r = fire[i], night(out[i]) * np.array([.8, .92, .9]); hot = np.clip((q[..., 2] - q[..., 0] - 62) / 60, 0, 1) * near; m = np.maximum(ground, hot)[..., None]; glow = np.exp(-(((x - 565) / 330) ** 2 + ((y - 400) / 150) ** 2))[..., None] * np.array([12, 40, 88]) * .55
        res.append(r * (1 - m) + glow * (1 - m) * (r / 255 * 2.2 + .25) + q * m)
    return np.stack(res)
def sunrise(o):   # the two sides of the field are one hill turned over: the sun comes up where they meet, and hides it
    H, W = o[0].shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = np.sqrt(((x - 575) / 300) ** 2 + ((y - 176) / 120) ** 2); a = np.clip(1.12 * np.exp(-(d * 1.15) ** 2), 0, 1) * np.clip((262 - y) / 60, 0, 1); a = a[..., None]; c = np.array([176, 222, 252], np.float32)
    return np.stack([q * (1 - a) + c * a for q in o])
BOY = [(822,170),(817,150),(824,133),(842,116),(868,108),(900,108),(925,119),(940,140),(946,165),(944,200),(936,214),(962,222),(966,245),(976,262),(984,300),(992,340),(1002,375),(1010,400),(1018,438),(1078,448),(1060,470),(990,480),(960,472),(880,466),(850,480),(818,498),(795,478),(750,477),(722,465),(718,445),(735,435),(735,395),(750,370),(790,360),(795,335),(812,310),(820,270),(830,255),(832,235),(826,215),(824,190)]
def smaller(o, k=.74, at=(890, 494)):
    """Yorrun's son was drawn as large as a man: he is a boy of eight, and he comes up to Mahery's shoulder. The tent behind him is put back first"""
    H, W = o[0].shape[:2]; f = np.median(o[::9], 0).astype(np.float32); y, x = np.mgrid[0:H, 0:W].astype(np.float32); line = lambda *p: np.interp(y, [q[1] for q in p], [q[0] for q in p]).astype(np.float32)
    edge, door, far = line((868, 80), (766, 300), (738, 372)), line((952, 80), (936, 125), (823, 240), (786, 372)), line((966, 90), (1042, 230), (1060, 372))
    sky = cv2.GaussianBlur(np.repeat(np.median(f[:, 762:796], 1)[:, None], W, 1), (0, 0), 4); row = np.stack([np.median(f[j, 962:max(970, int(far[j, 0]) - 8)], 0) for j in range(H)]); dark = cv2.GaussianBlur(np.repeat(row[:, None], W, 1), (0, 0), 9) * .9
    canvas = cv2.remap(f, far + 12 + (door - x) * .8, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); earth = cv2.remap(f, 1088 + np.abs((x - 1088) % 116 - 58), y, cv2.INTER_LINEAR)
    side = lambda a: np.clip((x - a) / 2 + .5, 0, 1)[..., None]; back = sky * (1 - side(edge)) + canvas * side(edge); back = back * (1 - side(door)) + dark * side(door)
    for a in (edge, door): back *= 1 - .8 * np.exp(-((x - a) / 1.8) ** 2)[..., None] * (y < 372)[..., None]
    g = np.clip((y - 366) / 6, 0, 1)[..., None]; back = back * (1 - g) + earth * g
    old = hole(f.shape, BOY, [(800,100),(860,92),(935,98),(964,150),(964,222),(800,222)], soft=.1); old = cv2.GaussianBlur(cv2.dilate(old, np.ones((13, 13), np.float32)), (0, 0), 3)[..., None]; me = hole(f.shape, BOY, soft=1)
    M = np.array([[k, 0, at[0] * (1 - k)], [0, k, at[1] * (1 - k)]], np.float32); m = cv2.warpAffine(me, M, (W, H), flags=cv2.INTER_AREA)[..., None]; sh = cv2.GaussianBlur(np.roll(m, (6, 14), (0, 1)), (0, 0), 9)[..., None] * .5; res = []
    for q in o: q = q.astype(np.float32); b = q * (1 - old) + back * old; b = b * (1 - sh); res.append(b * (1 - m) + cv2.warpAffine(q, M, (W, H), flags=cv2.INTER_AREA) * m)
    return np.stack(res)
LAST = {'n-path': sunrise, 'n-kneel': lambda o: np.stack([dawn(q) for q in o]), 'n-sit': lambda o: (lambda hair: smaller(np.stack([dawn(q, hair) for q in o])))(hole(o[0].shape, [(812,210),(806,150),(830,112),(880,100),(925,114),(948,150),(950,205),(936,236),(900,236)], soft=2)), 'n-bank': bank}
same = lambda v: (np.median(v, 0), np.median(v, 0), np.zeros(v.shape[1:3] + (1,), np.float32))
SETS = {'n-grass': ('p17', asleep), 'n-kneel': ('k02', same), 'n-sit': ('n-son', same), 'n-bank': ('c3a', riverfire), 'n-fire': ('f07', fire), 'n-tree': ('k04', tree), 'n-path': ('e04', path), 'n-ridge': ('c5h', ridge), 'n-snownight': ('n-snow', steps), 'n-ice': ('n-snow', steps)}
def night(f):
    g = f.astype(np.float32) / 255; l = (g @ np.array([.11, .59, .3], np.float32))[..., None]; g = l * .75 + g * .25; H = f.shape[0]; y = np.linspace(0, 1, H)[:, None, None]
    # blue above, and the snow holding what light there is
    sky = np.array([.66, .3, .1], np.float32); snow = np.array([.92, .56, .34], np.float32); k = np.clip((y - .4) / .1, 0, 1); fall = 1 - .38 * np.clip((y - .62) / .38, 0, 1); return (g ** 1.25 * (sky * (1 - k) * .95 + snow * k) * fall * 255).clip(0, 255)

if __name__ == '__main__':
    data = json.load(open(DATA)); only = sys.argv[1:]
    for id, (src, fn) in SETS.items():
        if only and id not in only: continue
        v = np.stack(loops.read(next(p for p in (f'{ART}{src}.mp4', f'{os.path.dirname(os.path.abspath(__file__))}/footage/{src}.mp4') if os.path.exists(p))))   # his eyes roll out of the picture in the first half of it: only the second is used, there and back
        v = np.concatenate([v[80:133], v[132:80:-1]]) if id == 'n-sit' else v; f, g, m = fn(v[::6].astype(np.float32))
        out = np.stack([(night if id == 'n-snownight' else (lambda q: q))(x * (1 - m) + g * m) for x in v.astype(np.float32)]); out = LAST.get(id, lambda o: o)(out).clip(0, 255).astype(np.uint8)
        loops.enc(out, f'{ART}{id}.mp4', 21); cv2.imwrite(f'{ART}{id}.webp', out[0], [cv2.IMWRITE_WEBP_QUALITY, 88]); data[id] = {**data.get(src, data.get(id, {'w': 1152, 'h': 512, 'ms': 3000, 'at': [.5, .5], 'loop': True}))}; print(id)
    open(DATA, 'w').write('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in data.items()) + '\n}\n')
