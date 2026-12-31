# Paints over the last flat cartoon pieces of the present (Yorrun's son, the kneeling clan, the old fire), so
# that they sit beside the painted people: rounder forms, a softer pen, and strokes laid along the shapes.
# Needs the originals: each run starts from tools/art/footage/flat-<clip>.mp4, which the first run saves.
#   pip install numpy opencv-python-headless ; python3 tools/art/film-paint.py [clip ...] ; python3 tools/art/film-sets.py n-kneel n-sit n-tree
import os, shutil, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
loops = __import__('film-loops'); ART = loops.R; KEEP = os.path.dirname(os.path.abspath(__file__)) + '/footage/flat-'
# clip: which way the light falls (x, y towards it), and how strong the strokes are
CLIPS = {'k02': ((0, .3), .2), 'n-son': ((-.9, .1), .22), 'f10': ((-.9, .1), .22), 'k04': ((-.9, .3), .22), 'k05': ((-.5, .5), .2), 'e07': ((-.9, .3), .22)}
EVERY = 12

def strokes(g):
    """a pen drawing of the forms: noise pulled along them"""
    b = cv2.GaussianBlur(g, (0, 0), 1.6); gx, gy = cv2.Sobel(b, cv2.CV_32F, 1, 0), cv2.Sobel(b, cv2.CV_32F, 0, 1); J = [cv2.GaussianBlur(q, (0, 0), 7) for q in (gx * gx, gy * gy, gx * gy)]
    th = .5 * np.arctan2(2 * J[2], J[0] - J[1]) + np.pi / 2; dx, dy = np.cos(th), np.sin(th); H, W = g.shape
    noise = np.random.default_rng(4).random((H, W)).astype(np.float32); y, x = np.mgrid[0:H, 0:W].astype(np.float32); out = np.zeros_like(g)
    for s in (1, -1):
        px, py = x.copy(), y.copy(); lx, ly = dx * s, dy * s
        for _ in range(9):
            out += cv2.remap(noise, px, py, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); vx, vy = cv2.remap(dx, px, py, cv2.INTER_NEAREST), cv2.remap(dy, px, py, cv2.INTER_NEAREST); f = np.sign(vx * lx + vy * ly) + 1e-6; lx, ly = vx * f, vy * f; px += lx; py += ly
    out -= cv2.GaussianBlur(out, (0, 0), 5); return np.clip(out / (out.std() + 1e-3), -1.8, 1.4) * np.clip((J[0] + J[1]) / 60 - .04, 0, 1)
def forms(im, g, light):
    """how round everything is: full in the middle of a shape, turning away towards its lines"""
    ink = cv2.morphologyEx(g, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))); line = np.clip((ink - 14) / 22, 0, 1)
    far = np.minimum(cv2.distanceTransform((line < .5).astype(np.uint8), cv2.DIST_L2, 5), 26); h = cv2.GaussianBlur(np.sqrt(np.clip(1 - (1 - far / 26) ** 2, 0, 1)) * 26, (0, 0), 3.2)
    gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=.125), cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=.125); n = np.sqrt(gx * gx + gy * gy + 1); return 1 + .3 * -(gx * light[0] + gy * -light[1]) / n - .16 * (1 - h / 26), line
def paint(im, k, tex, shape, line):
    f = im.astype(np.float32); g = f @ np.array([.114, .587, .299], np.float32); hot = np.clip((f[..., 2] - 205) / 40, 0, 1) * np.clip((f[..., 1] - 120) / 60, 0, 1) * np.clip((f[..., 2] - f[..., 0] - 40) / 40, 0, 1); white = np.clip((f.min(2) - 165) / 50, 0, 1); hot = cv2.GaussianBlur(hot, (0, 0), 3)
    body = cv2.dilate(f, np.ones((5, 5), np.uint8)); f = f + (body - f) * (line * .3 * (1 - hot))[..., None]          # a softer pen
    skin = cv2.GaussianBlur(np.clip((f[..., 2] - f[..., 0] * 1.25 - 18) / 30, 0, 1) * np.clip((g - 62) / 30, 0, 1) * np.clip((f[..., 1] - f[..., 2] * .5) / 14, 0, 1), (0, 0), 3); k = k * (1 - .6 * skin)   # faces keep a finer hand
    f = f * (1 - .24 * white[..., None] * np.array([1.25, 1.05, 1], np.float32))   # the whites of eyes are not lamps
    m = 1 + (shape - 1 + k * np.clip((215 - g) / 150, .2, 1) * tex * .62) * (1 - hot); f = f * m[..., None]
    l = (f @ np.array([.114, .587, .299], np.float32))[..., None]; return np.clip(l + (f - l) * (.86 + .14 * hot[..., None]), 0, 255).astype(np.uint8)
def eyes(v, box, r=4.3):
    """the boy in the doorway: one of his eyes was drawn with nothing in it"""
    x0, y0, x1, y1 = box; v = v.copy(); y, x = np.mgrid[0:y1 - y0, 0:x1 - x0].astype(np.float32); at = []
    for f in v:
        w = (f[y0:y1, x0:x1].min(2) > 120).astype(np.uint8); w = cv2.morphologyEx(w, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); n, l, s, c = cv2.connectedComponentsWithStats(w); big = sorted((i for i in range(1, n) if s[i][4] > 30), key=lambda i: s[i][0]); at.append([(s[i][0] + s[i][2] / 2 - 1.6, s[i][1] + s[i][3] / 2 + .3) for i in big] if len(big) == 2 else None)
    for n, f in enumerate(v):
        near = [a for a in at[max(0, n - 4):n + 5] if a]
        if not at[n]: continue
        q = f[y0:y1, x0:x1].astype(np.float32); open_ = np.clip((cv2.morphologyEx(q.min(2), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)) - 70) / 60, 0, 1)
        for ex, ey in np.mean(near, 0):
            d = np.hypot(x - ex, y - ey); a = (np.clip(r - d + .5, 0, 1) * open_)[..., None]; q = q * (1 - a) + np.array([22, 44, 78], np.float32) * a; a = (np.clip(r * .55 - d + .5, 0, 1) * open_)[..., None]; q = q * (1 - a) + np.array([8, 10, 14], np.float32) * a; a = (np.clip(1.3 - np.hypot(x - ex + 1.5, y - ey + 1.6), 0, 1) * open_)[..., None]; q = q * (1 - a) + 235 * a
        f[y0:y1, x0:x1] = q.clip(0, 255).astype(np.uint8)
    return v
TAN = {'k04': [(790, 160, 870, 262), (735, 330, 862, 418)], 'e07': [(835, 190, 935, 296), (790, 345, 860, 412)]}
def tan(im, boxes):
    """the son has his father's skin: from far away he was drawn as pale as paper"""
    im = im.astype(np.float32)
    for x0, y0, x1, y1 in boxes:
        q = im[y0:y1, x0:x1]; b, g, r = q[..., 0], q[..., 1], q[..., 2]; l = q @ np.array([.114, .587, .299], np.float32); y, x = np.mgrid[0:y1 - y0, 0:x1 - x0].astype(np.float32); edge = np.clip(np.minimum(np.minimum(x, x1 - x0 - 1 - x), np.minimum(y, y1 - y0 - 1 - y)) / 8, 0, 1)
        m = np.clip((l - 70) / 40, 0, 1) * np.clip((r - b - 6) / 14, 0, 1) * np.clip((g - r * .58) / (r * .12 + 1), 0, 1); m = cv2.GaussianBlur(m, (0, 0), 1) * edge; to = l[..., None] * np.array([.50, .70, 1.06], np.float32) * .86
        im[y0:y1, x0:x1] = q * (1 - m[..., None]) + to * m[..., None]
    return im.clip(0, 255).astype(np.uint8)
def one(id):
    keep = KEEP + id + '.mp4'
    if not os.path.exists(keep): shutil.copy(ART + id + '.mp4', keep)
    v = loops.read(keep); v = eyes(v, (688, 256, 738, 284)) if id == 'f10' else v; light, k = CLIPS[id]; keys = list(range(0, len(v), EVERY)); made = []
    for i in keys:
        im = np.median(v[max(0, i - 2):i + 3], 0).astype(np.uint8); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); made.append((strokes(g), *forms(im, g, light)))
    made.append(made[0]); out = []
    for n, im in enumerate(v):
        a, t = n // EVERY, (n % EVERY) / EVERY; p, q = made[min(a, len(made) - 1)], made[min(a + 1, len(made) - 1)]; out.append(paint(im, k, *(x * (1 - t) + y * t for x, y in zip(p, q))))
    out = np.stack([tan(q, TAN[id]) for q in out] if id in TAN else out); at = ART if os.path.exists(ART + id + '.mp4') else KEEP[:-5]; loops.enc(out, at + id + '.mp4', 20); cv2.imwrite(at + id + '.webp', out[0], [cv2.IMWRITE_WEBP_QUALITY, 88]); return id

if __name__ == '__main__':
    with ProcessPoolExecutor(4) as e:
        for r in e.map(one, sys.argv[1:] or CLIPS): print(r, flush=True)
