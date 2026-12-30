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
    # the path: the same earth from his feet up to where it is lost in the grass
    y = np.arange(H)[:, None]; mid = 590 + (np.clip((470 - y) / 230, 0, 1) ** 1.6) * 96; half = 6 + np.clip((y - 262) / 250, 0, 1) ** 1.5 * 118; wob = np.sin(y * .19) * 3 + np.sin(y * .071 + 1) * 5
    a = np.clip((half - np.abs(x[None] - mid - wob)) / 7, 0, 1) * np.clip((y - 262) / 20, 0, 1); earth = np.array([[58, 74, 122]], np.float32) * (1.42 - .72 * np.clip((y - 262) / 250, 0, 1)); n = cv2.GaussianBlur(np.random.default_rng(1).random((H, W)).astype(np.float32), (0, 0), sigmaX=9, sigmaY=1.6); n = (n - n.mean()) / n.std()
    rut = np.exp(-((np.abs(x[None] - mid - wob) - half * .5) / (half * .12 + 1)) ** 2); road = (earth[:, None] * (1 + n[..., None] * .07 - rut[..., None] * .13)); a = a[..., None]; rim = (a * (1 - a) * 4) ; g = (g * (1 - a) + road * a) * (1 - .45 * rim)
    m = np.clip((x - 440) / 10, 0, 1) * np.clip((740 - x) / 10, 0, 1); return f, g, np.repeat(np.maximum(m[None], a[..., 0])[..., None], 1, 2).astype(np.float32)
def ridge(v):
    f = np.median(v, 0); W = f.shape[1]; x = np.arange(W); s = np.abs((822 - x) % 640 - 320) + 825; g = f[:, np.where(x < 822, s, x).clip(0, W - 1)]; g = np.where((x < 330)[None, :, None], f[:, (825 + np.abs(330 - x)).clip(0, W - 1)] * 0 + g, g); m = np.maximum(hole(f.shape, [(-40,-40),(810,-40),(790,120),(700,230),(560,320),(520,350),(330,350),(210,430),(170,330),(-40,250)], soft=10), 0)
    low = hole(f.shape, [(770,280),(1010,280),(1010,512),(770,512)], soft=14); g2 = np.roll(f, -330, 1); m = np.maximum(m, low); return f, shelf(f * (1 - m) + (g * (1 - low) + g2 * low) * m), np.ones_like(m)
def shelf(g):   # the rock goes on all the way across, so that everyone has something to stand on; the raven's foot goes
    H, W = g.shape[:2]; x = np.arange(W); g = g.copy()
    g[318:396, 380:452] = g[318:396, 380:452] * (1 - soft(78, 72)) + g[318:396, 470:542] * soft(78, 72)
    for d in range(90): k = 1 - d / 90; g[:, 822 + d] = g[:, 822 + d] * (1 - k) + g[:, 821 - d] * k
    src = 150 + np.abs((x * .9 + 40) % 400 - 200) * 1.05; edge = 436 - (src - 130) * .178 + 3; rng = np.random.default_rng(4); wob = cv2.GaussianBlur(rng.random((1, W)).astype(np.float32), (0, 0), 26)[0]; top = 396 + (wob - wob.mean()) / wob.std() * 5
    y = np.arange(H, dtype=np.float32)[:, None]; k = (y - top) / (H - top); my = edge + k * (508 - edge); rock = cv2.remap(g.astype(np.float32), np.repeat(src[None], H, 0).astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR)
    a = np.clip(y - top, 0, 1)[..., None]; line = np.exp(-((y - top) / 1.7) ** 2)[..., None]; g = g * (1 - a) + rock * (1 - .35 * np.clip(k, 0, 1)[..., None]) * a; return g * (1 - line * .85)
def soft(h, w): y, x = np.mgrid[0:h, 0:w]; return np.clip(np.minimum(np.minimum(x, w - 1 - x) / 14, np.minimum(y, h - 1 - y) / 10), 0, 1)[..., None]
def steps(v):   # the snow, before anybody has walked on it
    f = np.median(v, 0); a = hole(f.shape, [(535,212),(600,212),(640,400),(650,512),(520,512),(520,330)], soft=7); g = f.copy(); g[205:] = cv2.GaussianBlur(np.roll(f, 190, 1), (0, 0), 1)[205:]; return f, g, a

SETS = {'n-fire': ('f07', fire), 'n-tree': ('k04', tree), 'n-path': ('e04', path), 'n-ridge': ('c5h', ridge), 'n-snownight': ('n-snow', steps), 'n-ice': ('n-snow', steps)}
def night(f):
    g = f.astype(np.float32) / 255; l = (g @ np.array([.11, .59, .3], np.float32))[..., None]; g = l * .75 + g * .25; H = f.shape[0]; y = np.linspace(0, 1, H)[:, None, None]
    # blue above, and the snow holding what light there is
    sky = np.array([.66, .3, .1], np.float32); snow = np.array([.92, .56, .34], np.float32); k = np.clip((y - .4) / .1, 0, 1); fall = 1 - .38 * np.clip((y - .62) / .38, 0, 1); return (g ** 1.25 * (sky * (1 - k) * .95 + snow * k) * fall * 255).clip(0, 255)

if __name__ == '__main__':
    data = json.load(open(DATA)); only = sys.argv[1:]
    for id, (src, fn) in SETS.items():
        if only and id not in only: continue
        v = np.stack(loops.read(next(p for p in (f'{ART}{src}.mp4', f'{os.path.dirname(os.path.abspath(__file__))}/footage/{src}.mp4') if os.path.exists(p)))); f, g, m = fn(v[::6].astype(np.float32))
        out = np.stack([(night if id == 'n-snownight' else (lambda q: q))(x * (1 - m) + g * m) for x in v.astype(np.float32)]).clip(0, 255).astype(np.uint8)
        loops.enc(out, f'{ART}{id}.mp4', 21); cv2.imwrite(f'{ART}{id}.webp', out[0], [cv2.IMWRITE_WEBP_QUALITY, 88]); data[id] = {**data.get(src, data.get(id, {'w': 1152, 'h': 512, 'ms': 3000, 'at': [.5, .5], 'loop': True}))}; print(id)
    open(DATA, 'w').write('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in data.items()) + '\n}\n')
