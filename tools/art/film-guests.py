# Two corrections to drawn people, straight on the footage: the man Orren spares wears brown hide and no mask (he is
# not of the raven tribe), and Yorrun has his wolf ears at the river too. Starts from tools/art/footage/flat-<clip>.mp4.
#   pip install numpy opencv-python-headless ; python3 tools/art/film-guests.py [p03 c3c]
import os, shutil, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
loops = __import__('film-loops'); ART = loops.R; KEEP = os.path.dirname(os.path.abspath(__file__)) + '/footage/flat-'
def poly(shape, pts, soft): m = np.zeros(shape[:2], np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 255, cv2.LINE_AA); return cv2.GaussianBlur(m, (0, 0), soft).astype(np.float32) / 255
def track(v, box, reach=14):
    """how far one patch of the picture has moved in every frame"""
    x0, y0, x1, y1 = box; t = v[0][y0:y1, x0:x1]; out = []
    for f in v:
        r = cv2.matchTemplate(f[y0 - reach:y1 + reach, x0 - reach:x1 + reach], t, cv2.TM_CCOEFF_NORMED); _, _, _, (x, y) = cv2.minMaxLoc(r); out.append((x - reach, y - reach))
    o = np.array(out, np.float32); k = np.ones(7) / 7; return np.stack([np.convolve(np.pad(o[:, i], 3, mode='edge'), k, 'valid') for i in (0, 1)], 1)
def shift(m, d): return cv2.warpAffine(m, np.float32([[1, 0, d[0]], [0, 1, d[1]]]), (m.shape[1], m.shape[0]))

def spared(v):
    H, W = v.shape[1:3]; off = np.array([560, 100]); P = lambda pts: [tuple(np.array(p) + off) for p in pts]
    coat = poly(v[0].shape, P([(262,176),(250,205),(262,206),(276,190),(300,240),(296,262),(330,290),(395,330),(445,352),(462,384),(556,396),(536,372),(492,340),(466,308),(430,250),(396,192),(352,137),(322,142),(300,152),(282,160)]), 1.4); eye = poly(v[0].shape, P([(233,92),(243,90),(256,95),(262,103),(262,112),(250,120),(240,125),(231,118)]), .8)
    d = track(v, (780, 160, 900, 260)); out = []
    for f, s in zip(v.astype(np.float32), d):
        g = f @ np.array([.114, .587, .299], np.float32); m = shift(coat, s) * np.clip((22 - (f[..., 2] - f[..., 0])) / 14, 0, 1); hide = np.array([40, 66, 104], np.float32) * (.16 + np.clip(g / 46, 0, 1.5) * .72)[..., None]; f = f * (1 - m[..., None]) + hide * m[..., None]
        e = shift(eye, s) * np.clip((88 - g) / 24, 0, 1); skin = np.array([52, 84, 128], np.float32); f = f * (1 - e[..., None]) + skin * e[..., None]
        o = np.zeros((H, W, 3), np.float32); a = np.zeros((H, W), np.uint8); q = lambda p: tuple(int(round(c * 16)) for c in np.array(p, np.float32) + off + s)
        cv2.polylines(a, [np.array([q((236, 98)), q((245, 96)), q((256, 101))], np.int32)], False, 255, 3, cv2.LINE_AA, 4); cv2.polylines(a, [np.array([q((238, 108)), q((245, 106)), q((252, 109))], np.int32)], False, 235, 2, cv2.LINE_AA, 4); cv2.circle(a, q((242, 109)), 26, 255, -1, cv2.LINE_AA, 4)
        a = (a / 255.)[..., None]; out.append(f * (1 - a) + np.array([16, 16, 20], np.float32) * a)
    return np.stack(out)
def swimmers(v):
    f0 = v[0].astype(np.float32); x0, y0, x1, y1 = 692, 70, 734, 118; ear = f0[y0:y1, x0:x1]; g = ear.max(2); a = np.clip((150 - g) / 50, 0, 1) * poly(ear.shape, [(4,48),(6,26),(38,1),(41,4),(38,48)], .7); a = cv2.GaussianBlur(cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((3, 3))), (0, 0), .5)
    d = track(v, (500, 130, 570, 210)); X, Y = 519, 92; out = []; S = np.zeros_like(f0); A = np.zeros(f0.shape[:2], np.float32); h, w = a.shape; S[Y:Y + h, X:X + w] = ear; A[Y:Y + h, X:X + w] = a
    for f, s in zip(v.astype(np.float32), d): m = shift(A, s)[..., None]; out.append(f * (1 - m) + shift(S, s) * m)
    return np.stack(out)
CLIPS = {'p03': spared, 'c3c': swimmers}
def one(id):
    keep = KEEP + id + '.mp4'
    if not os.path.exists(keep): shutil.copy(ART + id + '.mp4', keep)
    out = CLIPS[id](loops.read(keep)).clip(0, 255).astype(np.uint8); loops.enc(out, ART + id + '.mp4', 20); cv2.imwrite(ART + id + '.webp', out[0], [cv2.IMWRITE_WEBP_QUALITY, 88]); return id
if __name__ == '__main__':
    with ProcessPoolExecutor(2) as e:
        for r in e.map(one, sys.argv[1:] or CLIPS): print(r, flush=True)
