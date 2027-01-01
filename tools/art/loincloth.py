# Two of the eleven Maherys were drawn without a stitch on. Every fighter is drawn over the same forty-two
# poses, so they borrow the boar's loincloth, pose by pose. Run it once after `npm run art`.
#   python3 tools/art/loincloth.py
import os, json
import cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); D = ROOT + '/tools/art/painted/fights/fighters/'; A = json.load(open(ROOT + '/src/data/fighterAtlas.json'))
read = lambda w: cv2.imread(f'{D}{w}.webp', cv2.IMREAD_UNCHANGED)
src = read('mahery-boar')

def cloth(p):
    """the red-brown hide between his waist and his knees"""
    b = p[..., :3].astype(np.float32); hsv = cv2.cvtColor(p[..., :3], cv2.COLOR_BGR2HSV); hue, sat, v = [hsv[..., i].astype(np.float32) for i in range(3)]; H, W = p.shape[:2]; y = np.mgrid[0:H, 0:W][0]
    m = ((hue < 9) | (hue > 172)) & (sat > 112) & (v > 28) & (v < 190) & (p[..., 3] > 200); m = m.astype(np.uint8)
    m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3))), cv2.MORPH_CLOSE, np.ones((13, 13))); n, l, st, c = cv2.connectedComponentsWithStats(m); best, at = 0, 0
    for i in range(1, n):
        if st[i, 4] > best and c[i][1] > H * .3 and c[i][1] < H * .93: best, at = st[i, 4], i
    if best < 500: return None
    keep = l == at
    for i in range(1, n): # the belt can be cut from the rest by an arm
        if i != at and st[i, 4] > 120 and np.hypot(*(c[i] - c[at])) < 95: keep |= l == i
    return cv2.dilate(keep.astype(np.uint8), np.ones((5, 5)))

def onto(small, H, W, x, y, k):
    M = np.array([[k, 0, x], [0, k, y]], np.float32); return cv2.warpAffine(small, M, (W, H), flags=cv2.INTER_LINEAR)

for who in ('mahery-bear', 'mahery-moose'):
    im = read(who); done = 0; made = {}
    for i, (P, Q) in enumerate(zip(A[who]['poses'], A['mahery-boar']['poses'])):
        x, y, W, H = P[:4]; X, Y, w, h = Q[:4]
        if (x, y) in made: continue
        made[x, y] = 1; q = src[Y:Y + h, X:X + w]; m = cloth(q); p = im[y:y + H, x:x + W]
        if m is None: print(who, i, 'no cloth'); continue
        # stand the one on the other: the legs and the trunk have to cover each other
        ta, tb = (p[..., 3] > 128).astype(np.float32), (q[..., 3] > 128).astype(np.float32); half = lambda a: cv2.resize(a, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); a, b = half(ta), half(tb); low = np.clip((np.mgrid[0:a.shape[0], 0:a.shape[1]][0] / a.shape[0] - .25) / .2, .15, 1)
        ox, oy = P[4] - Q[4], H - h; best = None
        for k in (.97, 1.0, 1.03):
            for dx in range(-28, 29, 4):
                for dy in range(-24, 25, 4):
                    tx, ty = ox + dx + (1 - k) * Q[4], oy + dy + (1 - k) * h; g = onto(b, *a.shape, tx / 4, ty / 4, k); s = (np.abs(g - a) * low).sum() + .15 * (abs(dx) + abs(dy)) / 4
                    if best is None or s < best[0]: best = (s, tx, ty, k)
        _, tx, ty, k = best; c = onto(q[..., :3], H, W, tx, ty, k).astype(np.float32); g = cv2.GaussianBlur(onto(m * 255, H, W, tx, ty, k), (0, 0), .8).astype(np.float32)[..., None] / 255
        body = p[..., 3:].astype(np.float32) / 255; shade = cv2.GaussianBlur(np.roll(g[..., 0], 4, 0), (0, 0), 4)[..., None] * (1 - g) * .35
        p[..., :3] = (p[..., :3] * (1 - shade) * (1 - g) + c * g).clip(0, 255); p[..., 3] = np.maximum(p[..., 3], (g[..., 0] * 255 * (cv2.dilate((body[..., 0] > .5).astype(np.uint8), np.ones((9, 9))) > 0)).astype(np.uint8)); done += 1
    cv2.imwrite(f'{D}{who}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 90]); print(who, done)
