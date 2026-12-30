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
def path(v):
    f = np.median(v, 0); g = cv2.inpaint(f.astype(np.uint8), (hole(f.shape, [(490,70),(640,70),(690,300),(680,470),(480,470),(470,200)], soft=1)[..., 0] > .1).astype(np.uint8), 9, cv2.INPAINT_TELEA).astype(np.float32); return f, g, hole(f.shape, [(496,78),(634,78),(684,300),(674,462),(486,462),(476,200)], soft=4)
def ridge(v):
    f = np.median(v, 0); W = f.shape[1]; x = np.arange(W); s = np.abs((822 - x) % 640 - 320) + 825; g = f[:, np.where(x < 822, s, x).clip(0, W - 1)]; g = np.where((x < 330)[None, :, None], f[:, (825 + np.abs(330 - x)).clip(0, W - 1)] * 0 + g, g); m = np.maximum(hole(f.shape, [(-40,-40),(810,-40),(790,120),(700,230),(560,320),(520,350),(330,350),(210,430),(170,330),(-40,250)], soft=10), 0)
    low = hole(f.shape, [(770,280),(1010,280),(1010,512),(770,512)], soft=14); g2 = np.roll(f, -330, 1); return f, g * (1 - low) + g2 * low, np.maximum(m, low)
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
        v = np.stack(loops.read(f'{ART}{src}.mp4')); f, g, m = fn(v[::6].astype(np.float32))
        out = np.stack([(night if id == 'n-snownight' else (lambda q: q))(x * (1 - m) + g * m) for x in v.astype(np.float32)]).clip(0, 255).astype(np.uint8)
        loops.enc(out, f'{ART}{id}.mp4', 21); cv2.imwrite(f'{ART}{id}.webp', out[0], [cv2.IMWRITE_WEBP_QUALITY, 88]); data[id] = {**data[src]}; print(id)
    open(DATA, 'w').write('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in data.items()) + '\n}\n')
