"""Two small faces in the film that smiled at the wrong moment. The boy who sits down beside Mahery at dawn has just lost his father, and the young man who
sits down at the fire twenty years later has come to kill. Their mouths are let down, and the boy looks at the ground. The clips as they were are kept in footage/.
    python3 tools/art/film-faces.py"""
import importlib, os, shutil, sys
import cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); loops = importlib.import_module('film-loops'); ART = os.path.join(HERE, '../../public/art/movie/'); KEEP = os.path.join(HERE, 'footage/smile-')
g = lambda X, Y, c, r: np.exp(-(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2))
# where, how far around it, and how it moves; then what is shut a little: eye, size
FACES = {'n-sit': ((835, 235, 65, 75), [((880, 286), (8, 5.5), (0, 6)), ((857, 290), (6, 5), (0, 1.1)), ((849, 266), (4.5, 5), (-1.6, 2.6)), ((881, 264), (5.5, 5), (-2.4, 2.6))], [((849, 263), (7.5, 8)), ((881, 262), (9, 8.5))]),
         'k04': ((800, 160, 70, 80), [((832, 216), (7, 5), (.5, 4.2)), ((812, 189), (6, 4), (0, 2.2))], [])}
def one(id):
    if not os.path.exists(KEEP + id + '.mp4'): shutil.copy(ART + id + '.mp4', KEEP + id + '.mp4')
    v = loops.read(KEEP + id + '.mp4'); (x, y, w, h), pulls, lids = FACES[id]; ref = v[0][y:y + h, x:x + w]; H, W = v.shape[1:3]; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); out = []; at = []
    for f in v: r = cv2.matchTemplate(f[y - 14:y + h + 14, x - 14:x + w + 14], ref, cv2.TM_CCOEFF_NORMED); _, _, _, p = cv2.minMaxLoc(r); at.append((p[0] - 14, p[1] - 14))
    at = np.array(at, np.float32); at = np.stack([np.convolve(np.pad(at[:, i], 3, mode='edge'), np.ones(7) / 7, 'valid') for i in (0, 1)], 1)
    for f, (dx, dy) in zip(v, at):
        U, V = X - dx, Y - dy; mx, my = X.copy(), Y.copy()
        for c, r, (px, py) in pulls: k = g(U, V, (c[0] + px * .6, c[1] + py * .6), r); mx -= px * k; my -= py * k
        q = cv2.remap(f, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_CUBIC).astype(np.float32)
        for (cx, cy), (rx, ry) in lids: # the skin above the eye comes down over the top third of it, with a lash line under it
            e = ((U - cx) / rx) ** 2; top = cy - ry * np.sqrt(np.clip(1 - e, 0, 1)); edge = cy - ry * .30 - 1.2 * (1 - np.clip(e, 0, 1)); m = np.clip(edge - V + .5, 0, 1) * np.clip(V - top + .8, 0, 1) * (e < 1); sx, sy = int(cx + dx), int(cy + dy + ry * 1.5); skin = np.median(f[sy:sy + 4, sx - 3:sx + 4].reshape(-1, 3), 0); skin = (skin * .7 + skin.mean() * .3) * .7
            q = q * (1 - m[..., None]) + skin * m[..., None]; line = np.exp(-((V - edge) / .9) ** 2) * (e < 1.05); q *= (1 - .72 * line)[..., None]
        out.append(q.clip(0, 255).astype(np.uint8))
    out = np.stack(out); loops.enc(out, ART + id + '.mp4', 20); cv2.imwrite(ART + id + '.webp', out[0], [cv2.IMWRITE_WEBP_QUALITY, 88]); print(id); return v, out
if __name__ == '__main__':
    r = [one(i) for i in (sys.argv[1:] or FACES)]
    cv2.imwrite('/tmp/mahery-faces.png', np.vstack([np.hstack([cv2.resize(a[t][FACES[i][0][1] - 20:FACES[i][0][1] + 90, FACES[i][0][0] - 25:FACES[i][0][0] + 85], (440, 440), interpolation=cv2.INTER_CUBIC) for a in (v, o) for t in (0, len(v) // 2)]) for i, (v, o) in zip(FACES, r)]))
