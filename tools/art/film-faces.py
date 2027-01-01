"""Two small faces in the film that smiled at the wrong moment. The boy who sits down beside Mahery at dawn has just lost his father, and the young man who
sits down at the fire twenty years later has come to kill. Their mouths are let down, and the boy looks at the ground. The clips as they were are kept in footage/.
    python3 tools/art/film-faces.py"""
import importlib, os, shutil, sys
import cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); loops = importlib.import_module('film-loops'); ART = os.path.join(HERE, '../../public/art/movie/'); KEEP = os.path.join(HERE, 'footage/smile-')
g = lambda X, Y, c, r: np.exp(-(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2))
# where, how far around it, and how it moves; then what is shut a little: eye, size
FACES = {'n-bye': ((680, 235, 60, 65), [], []),
         'n-sit': ((835, 235, 65, 75), [], []),
         'k04': ((800, 160, 70, 80), [((832, 216), (7, 5), (.5, 4.2)), ((812, 189), (6, 4), (0, 2.2))], [])}
# and then what is drawn on them afresh: each eye (middle, size, how far the lid is down, where the iris is, its size), and a shut mouth (three points, and the box that is wiped first)
DRAWN = {'n-sit': ([((849, 265), (6.6, 7.8), .30, (846.8, 267), 4.2), ((879.5, 263), (9.2, 8.2), .30, (875.4, 265), 5.2)], [(858.5, 290.6), (866, 290.4), (874, 291)], (852, 281, 36, 15), 0),
         'n-bye': ([((699, 269.4), (7.8, 7.8), .17, (703, 267.6), 4.8), ((725.4, 269), (8.8, 8.2), .17, (730.2, 267.2), 5.2)], [(707.5, 291.2), (713, 290.8), (719, 291.8)], (702, 285, 22, 14), 1)}
S = 4
def drawn(q, id, dx, dy):
    eyes, mouth, (bx, by, bw, bh), warm = DRAWN[id]; x0, y0 = int(eyes[0][0][0] + dx) - 24, int(eyes[0][0][1] + dy) - 24; n = 88; p = q[y0:y0 + n, x0:x0 + n].clip(0, 255).astype(np.uint8); k = lambda c: ((c[0] + dx - x0 + .5) * S, (c[1] + dy - y0 + .5) * S)
    w = np.zeros((n, n), np.uint8); cv2.ellipse(w, ((bx + bw / 2 + dx - x0, by + bh / 2 + dy - y0), (bw, bh), 0), 255, -1); p = cv2.inpaint(p, w, 6, cv2.INPAINT_TELEA); b = cv2.resize(p, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC).astype(np.float32); Y, X = np.mgrid[0:n * S, 0:n * S].astype(np.float32); on = lambda m, c: b * (1 - m[..., None]) + np.array(c, np.float32) * m[..., None]
    for c, (rx, ry), lid, i, r in eyes:
        cx, cy = k(c); e = ((X - cx) / (rx * S)) ** 2; m = np.clip((1 - np.sqrt(e + ((Y - cy) / (ry * S)) ** 2)) * ry * S / 3 + .5, 0, 1); sx, sy = int(cx), int(cy + ry * S * 1.55); skin = np.median(b[sy:sy + 12, sx - 12:sx + 12].reshape(-1, 3), 0)
        b = on(m, (150, 176, 186) if warm else (172, 184, 186)); ix, iy = k(i); d = np.sqrt((X - ix) ** 2 + (Y - iy) ** 2) / S; b = on(m * np.clip((r - d) * 1.6 + .5, 0, 1), (54, 56, 50) if warm else (92, 84, 58)); b = on(m * np.clip((r * .52 - d) * 1.6 + .5, 0, 1), (16, 14, 14)); g0 = np.sqrt((X - ix + 1.4 * S) ** 2 + (Y - iy + 1.5 * S) ** 2) / S; b = on(m * np.clip((.95 - g0) * 2 + .5, 0, 1) * .85, (235, 240, 240))
        edge = cy + ry * S * (-1 + 2 * lid) + 5 * e; edge = edge + (.13 if c[0] == eyes[1][0][0] else -.13) * (X - cx); out = np.clip((1.12 - np.sqrt(e + ((Y - cy) / (ry * S)) ** 2)) * 7, 0, 1); b = on(np.clip((edge - Y) / 3 + .5, 0, 1) * out, skin * (.80 if warm else .86)); b = on(np.exp(-((Y - edge) / 4.2) ** 2) * np.clip((1.12 - np.sqrt(e)) * 8, 0, 1) * .9, (22, 20, 26))
    l = np.zeros((n * S, n * S), np.uint8); P = np.array([k(c) for c in mouth]); t = np.linspace(0, 1, 30)[:, None]; C = (1 - t) ** 2 * P[0] + 2 * t * (1 - t) * (2 * P[1] - (P[0] + P[2]) / 2) + t * t * P[2]; cv2.polylines(l, [np.int32(C * 8)], False, 255, 5, cv2.LINE_AA, 3); b = on(cv2.GaussianBlur(l, (0, 0), 1.6) / 255. * .85, (38, 40, 74)); under = np.zeros_like(l); cv2.polylines(under, [np.int32((C[8:22] + [0, 11]) * 8)], False, 255, 6, cv2.LINE_AA, 3); b = on(cv2.GaussianBlur(under, (0, 0), 4) / 255. * .3, (40, 50, 90))
    q[y0:y0 + n, x0:x0 + n] = cv2.resize(b.clip(0, 255).astype(np.uint8), (n, n), interpolation=cv2.INTER_AREA); return q
def one(id):
    if id != 'n-bye' and not os.path.exists(KEEP + id + '.mp4'): shutil.copy(ART + id + '.mp4', KEEP + id + '.mp4')
    v = loops.read(os.path.join(HERE, 'footage/before-f10.mp4') if id == 'n-bye' else KEEP + id + '.mp4') # his goodbye is the picture of him in the doorway, once he is no longer afraid
    (x, y, w, h), pulls, lids = FACES[id]; ref = v[0][y:y + h, x:x + w]; H, W = v.shape[1:3]; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); out = []; at = []
    for f in v: r = cv2.matchTemplate(f[y - 14:y + h + 14, x - 14:x + w + 14], ref, cv2.TM_CCOEFF_NORMED); _, _, _, p = cv2.minMaxLoc(r); at.append((p[0] - 14, p[1] - 14))
    at = np.array(at, np.float32); at = np.stack([np.convolve(np.pad(at[:, i], 3, mode='edge'), np.ones(7) / 7, 'valid') for i in (0, 1)], 1)
    for f, (dx, dy) in zip(v, at):
        U, V = X - dx, Y - dy; mx, my = X.copy(), Y.copy()
        for c, r, (px, py) in pulls: k = g(U, V, (c[0] + px * .6, c[1] + py * .6), r); mx -= px * k; my -= py * k
        q = cv2.remap(f, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_CUBIC).astype(np.float32)
        for (cx, cy), (rx, ry) in lids: # the skin above the eye comes down over the top third of it, with a lash line under it
            e = ((U - cx) / rx) ** 2; top = cy - ry * np.sqrt(np.clip(1 - e, 0, 1)); edge = cy - ry * .30 - 1.2 * (1 - np.clip(e, 0, 1)); m = np.clip(edge - V + .5, 0, 1) * np.clip(V - top + .8, 0, 1) * (e < 1); sx, sy = int(cx + dx), int(cy + dy + ry * 1.5); skin = np.median(f[sy:sy + 4, sx - 3:sx + 4].reshape(-1, 3), 0); skin = (skin * .7 + skin.mean() * .3) * .7
            q = q * (1 - m[..., None]) + skin * m[..., None]; line = np.exp(-((V - edge) / .9) ** 2) * (e < 1.05); q *= (1 - .72 * line)[..., None]
        if id in DRAWN: q = drawn(q, id, dx, dy)
        out.append(q.clip(0, 255).astype(np.uint8))
    out = np.stack(out); loops.enc(out, ART + id + '.mp4', 20); cv2.imwrite(ART + id + '.webp', out[0], [cv2.IMWRITE_WEBP_QUALITY, 88]); print(id); return v, out
if __name__ == '__main__':
    r = [one(i) for i in (sys.argv[1:] or FACES)]
    cv2.imwrite('/tmp/mahery-faces.png', np.vstack([np.hstack([cv2.resize(a[t][FACES[i][0][1] - 20:FACES[i][0][1] + 90, FACES[i][0][0] - 25:FACES[i][0][0] + 85], (440, 440), interpolation=cv2.INTER_CUBIC) for a in (v, o) for t in (0, len(v) // 2)]) for i, (v, o) in zip(FACES, r)]))
