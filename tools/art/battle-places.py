"""The ground each chapter's fights happen on, drawn from the film's own pictures of that country, so that a fight
is in the same cartoon place as the scene before it. Writes public/art/backdrops/ch1..ch6.webp and the small maps
beside them (red: inside the sky, green: open sky, blue: water), which the stage uses to make them move.

    python3 tools/art/battle-places.py [ch3 ...]
"""
import os, sys
import cv2, numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); MOVIE, OUT = ROOT + '/public/art/movie/', ROOT + '/public/art/backdrops/'
W, H, SRC = 2560, 1397, 1080   # SRC: how many of the picture's 1152 columns are used
# more: where the ground begins to be drawn out towards us, as a share of the picture's height; dx: what is left off on the left
PLACES = {'ch1': dict(src='c1a', more=.72, dx=36), 'ch2': dict(src='c2e', more=.66, dx=36), 'ch3': dict(src='c3a', more=.9, dx=36, bank=.555),
          'ch4': dict(src='n-ice', more=.5, dx=36), 'ch5': dict(src='c5a', more=.6, dx=36), 'ch6': dict(src='f01', more=.74, dx=36)}

def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def lay(src, more, dx):
    """the picture at the size of a battlefield: the sky and the distance as they are, the near ground drawn out"""
    im = cv2.imread(MOVIE + src + '.webp'); h, w = im.shape[:2]; tall = SRC * H / W; y = np.arange(H, dtype=np.float32) / H * tall; s = more * h
    k = np.clip((y - s) / (tall - s), 0, 1); a = h - 1 - s; b = tall - s; slow = a / b   # one to one where it begins, slower and slower below
    e = (1 / slow); yy = np.where(y < s, y, s + a * (1 - (1 - k) ** e) if e >= 1 else s + a * k); xx = dx + np.arange(W, dtype=np.float32) / W * SRC
    mx, my = np.meshgrid(xx, yy.astype(np.float32)); return cv2.remap(im, mx, my, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)

def crisp(a):
    """enlarged, a pen line is soft: flatten what lies between the lines and draw them tight again"""
    for _ in range(2): a = cv2.bilateralFilter(a, 9, 22, 6)
    f = a.astype(np.float32); f = f + (f - cv2.GaussianBlur(f, (0, 0), 2.6)) * 1.1; lo, hi = cv2.erode(a, np.ones((5, 5), np.uint8)), cv2.dilate(a, np.ones((5, 5), np.uint8))
    return np.clip(f, lo, hi)   # no halos

def bank(a, top):
    """firm ground to stand on at the edge of the water"""
    g = lay('c1a', .72, 36).astype(np.float32); l = g @ np.array([.11, .59, .3], np.float32) / 255; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); x = xx / W
    edge = (top + .012 * np.sin(x * 9 + 1) + .007 * np.sin(x * 23) + .004 * np.sin(x * 61 + 2) + .05 * np.abs(x - .5) ** 1.5) * H
    low = np.roll(l, int(.02 * H), 0); q = st(.16, .62, low)[..., None]; mud = np.array([30, 40, 36], np.float32) * (1 - q) + np.array([72, 98, 88], np.float32) * q
    mud *= (1.12 - .5 * st(0, .3 * H, yy - edge))[..., None]; lip = st(.03 * H, .006 * H, yy - edge)[..., None]; mud = mud * (1 - lip * .35) + np.array([104, 138, 122], np.float32) * lip * .35
    k = st(-1.5, 1.5, yy - edge)[..., None]; out = a * (1 - k) + mud * k; pen = st(5, 2.5, np.abs(yy - edge))[..., None]; out = out * (1 - pen) + np.array([20, 16, 20], np.float32) * pen
    shade = st(.03 * H, 0, edge - yy)[..., None] * (yy < edge)[..., None] * .4; out = out * (1 - shade)
    rnd = np.random.RandomState(4)   # tufts of reed along it, and a few in front
    for cx in [*rnd.uniform(0, .3, 16), *rnd.uniform(.7, 1, 16), *rnd.uniform(.3, .7, 6)]:
        by = edge[0, int(cx * (W - 1))] + rnd.uniform(4, 26)
        for _ in range(rnd.randint(4, 9)):
            x0 = cx * W + rnd.uniform(-22, 22); ln = rnd.uniform(34, 92); tip = x0 + rnd.uniform(-34, 34); pts = np.array([[x0 - 4.5, by], [(x0 * 2 + tip) / 3 - 3, by - ln * .55], [tip, by - ln], [(x0 * 2 + tip) / 3 + 3.5, by - ln * .5], [x0 + 4.5, by]])
            p = np.round(pts * 8).astype(np.int32); cv2.fillPoly(out, [p], [(44, 66, 48), (52, 84, 62), (36, 52, 40)][rnd.randint(3)], cv2.LINE_AA, 3); cv2.polylines(out, [p], False, (20, 18, 18), 2, cv2.LINE_AA, 3)
    return out

def chart(id, a):
    w, h = 640, 349; s = cv2.resize(a.clip(0, 255).astype(np.uint8), (w, h), interpolation=cv2.INTER_AREA).astype(np.float32); l = s @ np.array([.11, .59, .3], np.float32); yy, xx = np.mgrid[0:h, 0:w] / np.array([h, w]).reshape(2, 1, 1)
    rough = cv2.dilate(l, np.ones((3, 3))) - cv2.erode(l, np.ones((3, 3))); sky = np.zeros((h, w), np.float32); glow = sky.copy(); wet = sky.copy()
    def down(ok):   # from the top of the picture to the first thing that is not sky
        m = ok.copy(); miss = np.cumsum(~m, 0); return (miss <= 2).astype(np.float32)
    if id == 'ch1': sky = down((s[..., 1] > 118) & (yy < .5))
    if id == 'ch3': sky = down((l > 88) & (yy < .3)); wet = ((yy > .36) & (yy < .56) & (s[..., 1] >= s[..., 2] + 6) & (rough < 16) & (np.abs(xx - .5) < .15 + .75 * (yy - .36))).astype(np.float32)
    if id == 'ch4': sky = down((l > 60) & (rough < 44) & (yy < .36))
    if id == 'ch6': sky = down((rough < 40) & (l > 58) & (yy < .44))
    if id in ('ch2', 'ch5'): glow = ((l > (150 if id == 'ch2' else 128)) & (yy < .5)).astype(np.float32) * .7
    sky = cv2.morphologyEx(sky, cv2.MORPH_OPEN, np.ones((5, 5))); soft = ((cv2.GaussianBlur(sky, (0, 0), 9) - .5) * 2).clip(0, 1); open_ = np.maximum(cv2.GaussianBlur(sky, (0, 0), .8), cv2.GaussianBlur(glow, (0, 0), 3))
    cv2.imwrite(f'{OUT}{id}-map.webp', (np.dstack([cv2.GaussianBlur(wet, (0, 0), 1.2), open_, soft]) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])

if __name__ == '__main__':
    for id, p in PLACES.items():
        if sys.argv[1:] and id not in sys.argv[1:]: continue
        a = crisp(lay(p['src'], p['more'], p['dx']))
        if 'bank' in p: a = bank(a, p['bank'])
        chart(id, a); cv2.imwrite(f'{OUT}{id}.webp', a.clip(0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84]); print(id, os.path.getsize(f'{OUT}{id}.webp') // 1024, 'KB')
