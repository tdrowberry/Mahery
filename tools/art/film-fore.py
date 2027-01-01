# What stands between us and the people we are looking at: grass, reeds, a branch, a rock, the edge of a
# lodge, a bank of snow. Dark, soft, and close to the lens, each of them drawn once for the left of the picture.
#   python3 tools/art/film-fore.py            (writes public/art/cast/fore-*.webp and their entries in filmCast.json)
import json, os
import cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT, DATA, W, H, K = ROOT + '/public/art/cast/', ROOT + '/src/data/filmCast.json', 420, 420, 2
rng = np.random.default_rng(11)

def curve(a, b, c, n=26): t = np.linspace(0, 1, n)[:, None]; return (1 - t) ** 2 * np.array(a, float) + 2 * t * (1 - t) * np.array(b, float) + t ** 2 * np.array(c, float)
def new(): return np.zeros((H * K, W * K, 4), np.uint8)
def fill(im, pts, v): cv2.fillPoly(im, [np.int32(np.array(pts) * K * 8)], (v, v, v, 255), cv2.LINE_AA, 3)
def taper(im, line, w0, w1, v):
    d = np.gradient(line, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-6; n = np.stack([-d[:, 1], d[:, 0]], 1); w = np.linspace(w0, w1, len(line))[:, None] / 2
    fill(im, np.vstack([line + n * w, (line - n * w)[::-1]]), v)
def light(v, lo=60, hi=150): return int(lo + (hi - lo) * v)

def grass(tall=1.0, wide=.95, reeds=False):
    im = new()
    for i in range(95 if not reeds else 60):
        u = i / (94 if not reeds else 59); x = rng.uniform(-20, W * wide); up = H * tall * (1 - .72 * (max(0, x) / (W * wide)) ** .8) * rng.uniform(.55, 1); lean = rng.uniform(-30, 80)
        l = curve((x, H + 6), (x + lean * .2, H - up * .6), (x + lean, H - up)); taper(im, l, rng.uniform(5, 11) if not reeds else rng.uniform(4, 7), .6, light(u * rng.uniform(.5, 1)))
        if reeds and i % 4 == 0: taper(im, l[-7:-1] , 11, 9, light(.35))
    return im
def branch(im, a, ang, l, w, deep):
    c = a + np.array([np.cos(ang), np.sin(ang)]) * l; m = (a + c) / 2 + rng.normal(0, l * .1, 2); line = curve(a, m, c); taper(im, line, w, w * .6, light(rng.uniform(.1, .6)))
    if deep and w > 1: 
        for _ in range(2 if deep > 1 else 3): branch(im, line[int(rng.uniform(10, 25))], ang + rng.normal(0, .55), l * rng.uniform(.5, .78), w * .55, deep - 1)
def bare():
    im = new(); taper(im, curve((-6, -10), (34, H * .5), (-4, H + 10)), 74, 96, 70)
    for a, g, l, w in (((14, 60), .18, 170, 26), ((18, 20), .5, 140, 18), ((16, 150), -.35, 120, 15)): branch(im, np.array(a, float), g, l, w, 4)
    return im
def boughs():
    im = new()
    for a, g, l, w in (((-10, 20), .25, 190, 20), ((-10, 70), .55, 150, 16), ((60, -10), .7, 140, 14)):
        branch(im, np.array(a, float), g, l, w, 3)
    ys, xs = np.where(im[::9, ::9, 3] > 0); pick = rng.permutation(len(xs))[:260]
    for i in pick:
        p = np.array([xs[i], ys[i]], float) * 9 / K + rng.normal(0, 7, 2); g = rng.uniform(0, 6.3); q = p + np.array([np.cos(g), np.sin(g)]) * rng.uniform(12, 24); n = np.array([-(q - p)[1], (q - p)[0]]) * .28; fill(im, [p, (p + q) / 2 + n, q, (p + q) / 2 - n], light(rng.uniform(.2, 1)))
    return im
def rocks():
    im = new()
    for x, w, h, v in ((-60, 250, 330, 78), (90, 190, 170, 100), (210, 150, 84, 88)):
        top = [(x + w * t, H - h * (1 - abs(2 * t - .8) ** 1.7 * .8) + rng.normal(0, h * .035)) for t in np.linspace(0, 1, 9)]; fill(im, [(x - 10, H + 10), *top, (x + w + 14, H + 10)], v)
        fill(im, [top[3], top[5], (x + w * .74, H - h * .3), (x + w * .42, H - h * .36)], v + 34); fill(im, [top[5], top[7], (x + w * .96, H + 5), (x + w * .74, H - h * .3)], v - 24)
    return im
def lodge():
    im = new(); fill(im, [(-10, -10), (62, -10), (210, H + 10), (-10, H + 10)], 92); fill(im, [(-10, -10), (20, -10), (120, H + 10), (-10, H + 10)], 72)
    for a, b, w in (((50, -10), (206, H + 10), 9), ((92, -10), (30, 90), 8)): taper(im, curve(a, (np.array(a) + b) / 2, b), w, w + 4, 128)
    for y in (90, 190, 300): x = 62 + (y + 10) * .345; taper(im, curve((x - 34, y + 8), (x - 14, y + 14), (x + 5, y)), 5, 4, 140)
    for i in range(9): y = 40 + i * 42; x = 64 + (y + 10) * .345; taper(im, curve((x, y), (x + 9, y + 12), (x + rng.uniform(4, 16), y + 30)), 4, 1, 110)
    return im
def drift():
    im = new(); t = np.linspace(0, 1, 40); top = [(W * 1.0 * u, H - 150 * (1 - u) ** 1.5 - 16 * np.sin(u * 9) * (1 - u) - 6) for u in t]; fill(im, [(-10, H + 10), (-10, top[0][1]), *top, (W, H + 10)], 236)
    low = [(x, y + 26 + 20 * (x / W)) for x, y in top]; fill(im, [(-10, H + 10), (-10, low[0][1]), *low, (W, H + 10)], 206)
    for i in range(16): x = rng.uniform(0, 150); taper(im, curve((x, H - 90), (x + 6, H - 150), (x + rng.uniform(4, 46), H - rng.uniform(170, 260))), 4, .6, 60)
    return im

def main():
    data = json.load(open(DATA))
    for id, im in (('grass', grass()), ('reeds', grass(1.0, .7, True)), ('bare', bare()), ('boughs', boughs()), ('rocks', rocks()), ('lodge', lodge()), ('drift', drift())):
        a = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32); al = a[..., 3:] / 255; p = cv2.copyMakeBorder(a[..., :3] * al, 20, 20, 20, 20, cv2.BORDER_REPLICATE); q = cv2.copyMakeBorder(al, 20, 20, 20, 20, cv2.BORDER_REPLICATE)
        s = 3.2; p = cv2.GaussianBlur(p, (0, 0), s)[20:-20, 20:-20]; q = cv2.GaussianBlur(q, (0, 0), s)[20:-20, 20:-20]; c = p / np.maximum(q, .02)[..., None]
        cv2.imwrite(f'{OUT}fore-{id}-f.webp', np.dstack([c, q * 255]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
        data['fore-' + id] = {'f': dict(h=H, w=W, face=1, neck=[W / 2, H / 2], waist=H / 2, hip=9e3, eyes=[], mouth=None, chin=H, arms=[], legs=[], head=H, parts=[[0, 0, W, H, 0, 0]], sheet=[W, H])}
    # two lights in the grass, which is all that he sees of what follows him
    a = cv2.imread(ROOT + '/tools/art/footage/before-p17.webp').astype(np.float32); h, w = a.shape[:2]; l = a.max(2); ys, xs = np.where(l > 120); x0, x1, y0, y1 = xs.min() - 26, xs.max() + 26, ys.min() - 22, ys.max() + 22; c = a[y0:y1, x0:x1]; m = c.max(2, keepdims=True); al = np.clip((m - 12) / 110, 0, 1); h, w = c.shape[:2]
    cv2.imwrite(f'{OUT}eyes-f.webp', np.dstack([(c / np.maximum(al, .05)).clip(0, 255), al * 255]).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
    data['eyes'] = {'f': dict(h=h, w=w, face=0, neck=[w / 2, h / 2], waist=h / 2, hip=9e3, eyes=[], mouth=None, chin=h, arms=[], legs=[], head=h, parts=[[0, 0, w, h, 0, 0]], sheet=[w, h])}
    json.dump(data, open(DATA, 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
