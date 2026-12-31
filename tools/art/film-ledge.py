"""Two long edges that lie across the bottom of a picture and hide the feet of whoever stands behind them: the lip of a cliff in evening light, and a bank of blown snow.
And the grass at night, wide and high enough to stand behind the animals on a phone.
    python3 tools/art/film-ledge.py"""
import json, os
import cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); OUT, DATA, W, H = ROOT + '/public/art/cast/', ROOT + '/src/data/filmCast.json', 1900, 260; rng = np.random.default_rng(5); Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
def noise(w, s): return np.interp(np.arange(W), np.arange(0, W + s, s), rng.normal(0, w, W // s + 2))
def smooth(a, s): return cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
def edge(top, soft): return np.clip((Y - top[None]) / soft + .5, 0, 1)
def ledge():
    top = 70 + smooth(noise(16, 90)[None], 9)[0] + noise(5, 34) + noise(1.6, 9); a = edge(top, 1.4); d = Y - top[None]
    grain = smooth(rng.normal(0, 1, (H, W)), 1.1); grain /= grain.std(); slab = cv2.resize(rng.random((9, 46)).astype(np.float32), (W, H), interpolation=cv2.INTER_NEAREST); slab = smooth(slab, 5)
    v = .5 + .5 * np.exp(-np.clip(d, 0, None) / 26) + .22 * (slab - .5) + .05 * grain; c = np.array([46, 44, 66], np.float32) * v[..., None]; c += np.array([38, 104, 176], np.float32) * np.exp(-(np.clip(d - 3, 0, None) / 7) ** 1.2)[..., None]
    ink = np.exp(-((d - 1.2) / 1.5) ** 2); lay = np.zeros((H, W), np.uint8)
    for _ in range(34):
        x = rng.uniform(0, W); y = top[min(W - 1, int(x))] + 4; p = [(x, y)]
        for _ in range(rng.integers(3, 7)): x += rng.normal(0, 9); y += rng.uniform(9, 30); p.append((x, y))
        cv2.polylines(lay, [np.int32(np.array(p) * 8)], False, 255, int(rng.integers(1, 3)), cv2.LINE_AA, 3)
    ink = np.maximum(ink, lay / 255 * .5); c *= (1 - .88 * ink)[..., None]; im = np.dstack([c, a * 255])
    for _ in range(300): # tufts of dry grass along the lip, where the sun is on them
        k = rng.integers(0, 17); x = (k * 113 + 40 + rng.normal(0, 17)) % W; y = top[int(x)] + 7; h = rng.uniform(12, 42); l = rng.normal(4, 9); m = np.zeros((H, W), np.uint8); cv2.polylines(m, [np.int32(np.array([(x, y), (x + l * .3, y - h * .6), (x + l, y - h)]) * 8)], False, 255, int(rng.integers(1, 4)), cv2.LINE_AA, 3); m = (m / 255.)[..., None]; g = np.array([30, 60, 88], np.float32) * rng.uniform(.4, 1.5); im[..., :3] = im[..., :3] * (1 - m) + g * m; im[..., 3:] = np.maximum(im[..., 3:], m * 255)
    return im
def bank():
    top = 80 + 26 * np.sin(np.arange(W) / 260 + .7) + 9 * np.sin(np.arange(W) / 97) + smooth(noise(3, 40)[None], 8)[0]; a = edge(top, 5); d = np.clip(Y - top[None], 0, None); lines = np.sin((d * 1.0 + 12 * np.sin(X / 170) + X * .06) / 11) * np.exp(-d / 70); grain = smooth(rng.normal(0, 1, (H, W)), 1); grain /= grain.std()
    v = .72 + .30 * np.exp(-d / 12) - .20 * np.clip(d / 180, 0, 1) + .035 * lines + .014 * grain; c = np.array([246, 236, 226], np.float32) * v[..., None]; c = c * (1 - .13 * np.exp(-((d - 22) / 14) ** 2))[..., None]; return np.dstack([c, a * 255])
data = json.load(open(DATA))
for id, im in (('ledge', ledge()), ('bank', bank())):
    cv2.imwrite(f'{OUT}fore-{id}-f.webp', im.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86]); data['fore-' + id] = {'f': dict(h=H, w=W, face=1, neck=[W / 2, H / 2], waist=H / 2, hip=9e3, eyes=[], mouth=None, chin=H, arms=[], legs=[], head=H, parts=[[0, 0, W, H, 0, 0]], sheet=[W, H])}
json.dump(data, open(DATA, 'w'), separators=(',', ':'))
g = cv2.imread(ROOT + '/public/art/movie/p13.webp'); h, w = g.shape[:2]; g = g[int(h * .50):, :int(w * .37)]; g = np.hstack([g[:, ::-1], g]); k = max(1152 / g.shape[1], 512 / g.shape[0]); g = cv2.resize(g, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC); y, x = (g.shape[0] - 512) // 2, (g.shape[1] - 1152) // 2; cv2.imwrite(ROOT + '/public/art/movie/n-eyes.webp', g[y:y + 512, x:x + 1152], [cv2.IMWRITE_WEBP_QUALITY, 86])
