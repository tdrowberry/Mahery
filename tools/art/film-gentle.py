"""Rill as people first meet him: the drawing with the grin (rill), with his mouth closed on it, his brows level and his forehead smooth.
Run after film-cast.py.   python3 tools/art/film-gentle.py"""
import json, os
import cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); CAST, DATA = ROOT + '/public/art/cast/', ROOT + '/src/data/filmCast.json'
g = lambda X, Y, c, r: np.exp(-(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2))
im = cv2.imread(CAST + 'rill-f.webp', -1).astype(np.float32); H, W = im.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
# the lips meet on one shallow line, from corner to corner; what is above it comes down, what is below it goes up
L, R = (322, 512), (503, 486); t = (X - L[0]) / (R[0] - L[0]); line = L[1] + (R[1] - L[1]) * t + 11 * np.clip(1 - (2 * t - 1) ** 2, 0, 1)
up = np.interp(X, [322, 343, 380, 427, 480, 503], [512, 523, 521, 507, 495, 486]); lo = np.interp(X, [322, 340, 367, 407, 453, 493, 503], [512, 545, 567, 567, 555, 510, 486]); side = np.interp(X, [240, 322, 503, 580], [0, 1, 1, 0])
dn = (line - up) * np.interp(X, [318, 326, 498, 506], [0, 1, 1, 0]); rise = (lo - line) * np.interp(X, [318, 326, 498, 506], [0, 1, 1, 0]); far = cv2.GaussianBlur(rise, (0, 0), 26); fall = np.clip((760 - (Y + rise)) / (760 - lo), 0, 1); k = np.clip((Y - line) / 60, 0, 1)
my = np.where(Y >= line, Y + (rise * (1 - k) + far * k) * np.clip((740 - Y) / (740 - line), 0, 1), Y - dn * np.clip((Y - 455) / np.maximum(line - 455, 1), 0, 1)); mx = X.copy()
# the inner ends of the brows come down to the level of the outer ones, and the far eye opens as much as the near one
for c, r, d in (((318, 262), (34, 34), 17), ((236, 286), (26, 24), -9), ((378, 252), (36, 32), 15), ((505, 252), (34, 26), -5)): my -= d * g(X, Y, (c[0], c[1] + d * .5), r)
o = cv2.remap(im, mx, my.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
seam = np.exp(-((Y - line) / 2.6) ** 2) * np.clip((X - 324) / 26, 0, 1) * np.clip((501 - X) / 26, 0, 1); o[..., :3] *= (1 - .78 * seam)[..., None]
corner = np.maximum(g(X, Y, (326, 513), (8, 5)), g(X, Y, (500, 488), (9, 5))); o[..., :3] *= (1 - .3 * corner)[..., None]
# the furrows of worry go
q = o[..., :3]; calm = cv2.GaussianBlur(cv2.morphologyEx(q.clip(0, 255).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (27, 27))), (0, 0), 7).astype(np.float32); m = np.maximum(g(X, Y, (400, 200), (95, 34)), g(X, Y, (346, 258), (15, 34))) ; m = np.clip(m * 1.5, 0, 1) * np.clip((q.mean(2) - 52) / 40, 0, 1); m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 4)[..., None]; o[..., :3] = q * (1 - m * .85) + calm * .97 * m * .85
# brows of his hair's own brown, and thinner
q = o[..., :3].clip(0, 255).astype(np.uint8); zone = ((Y > 225) & (Y < 300) & (X > 215) & (X < 530)).astype(np.uint8); dark = cv2.morphologyEx(((q.max(2) < 74) & (zone > 0)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7))); bare = cv2.inpaint(q, cv2.dilate(dark, np.ones((13, 13))), 7, cv2.INPAINT_TELEA).astype(np.float32)
thin = cv2.erode(dark, np.ones((7, 3))); thin = cv2.GaussianBlur(thin.astype(np.float32), (0, 0), 2.2)[..., None]; hairs = np.array([30, 38, 58], np.float32) * (1 + .22 * np.sin((X * .8 + Y * 1.5) / 3.1))[..., None]; band = cv2.GaussianBlur(cv2.dilate(dark, np.ones((9, 9))).astype(np.float32), (0, 0), 2)[..., None]
o[..., :3] = (o[..., :3] * (1 - band) + bare * band) * (1 - thin * .92) + hairs * thin * .92
spot = ((g(X, Y, (357, 533), (17, 22)) > .3) & (Y > line + 5) & (o[..., :3].mean(2) > 150)).astype(np.uint8); o[..., :3] = cv2.inpaint(o[..., :3].clip(0, 255).astype(np.uint8), cv2.dilate(spot, np.ones((9, 9))) * (Y > line + 5).astype(np.uint8), 5, cv2.INPAINT_TELEA)
l = o[..., :3].mean(2, keepdims=True); o[..., :3] = l + (o[..., :3] - l) * .86 # nearer the colours of his other drawing
# the old picture cut off the top of his head: the hair grows on up, over a crown of its own
P = 104; J = 150; H2 = H + P; YY, XX = np.mgrid[0:H2, 0:W].astype(np.float32); src = np.where(YY < P + J, 14 + (J - 14) * np.clip(YY / (P + J), 0, 1) ** 1.25, YY - P); o = o.clip(0, 255)
hair = cv2.remap(np.dstack([cv2.inpaint(o[..., :3].astype(np.uint8), ((o[..., 3] < 250) & (Y < J + 20)).astype(np.uint8), 9, cv2.INPAINT_TELEA), o[..., 3]]).astype(np.float32), (XX + (430 - XX) * .13 * np.clip((P + 120 - YY) / 90, 0, 1)).astype(np.float32), src.astype(np.float32), cv2.INTER_CUBIC)
row = np.where(o[int(src[P + 70, 0]), :, 3] > 200)[0]; x0, x1 = row[row < 700].min() + 3, row[row < 760].max() - 3; cx, rx = (x0 + x1) / 2, (x1 - x0) / 2; e = np.clip(1 - np.abs((XX - cx) / rx) ** 2.1, 0, 1) ** (1 / 2.05); tuft = 5 * np.sin(XX / 11.) + 4 * np.sin(XX / 5.3 + 1) + 7 * np.sin(XX / 41 + 2); top = P + 70 - (P + 24) * e + tuft * (e > .05)
dome = np.clip((YY - top) / 3 + .5, 0, 1) * (np.abs(XX - cx) < rx); hair[..., 3] = np.where(YY < P + 70, dome * 255, hair[..., 3]); shade = np.clip((YY - top) / 46, 0, 1); hair[..., :3] *= np.where(YY < P + 110, .55 + .45 * shade, 1)[..., None]; el = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)); al = hair[..., 3]; z = al.copy(); z[:, :] = cv2.morphologyEx(cv2.morphologyEx((al > 128).astype(np.uint8), cv2.MORPH_CLOSE, el), cv2.MORPH_OPEN, el) * 255.; z = np.clip((cv2.GaussianBlur(z, (0, 0), 7) / 255 - .5) / .22 + .5, 0, 1) * 255; k = np.clip((YY - P - 20) / 24, 0, 1) * np.clip((P + 175 - YY) / 50, 0, 1); hair[..., 3] = al * (1 - k) + z * k # where the new hair meets the old, one round outline
gap = ((al < 200) & (hair[..., 3] > 20) & (k > 0)).astype(np.uint8); hair[..., :3] = np.where(gap[..., None] > 0, cv2.inpaint(hair[..., :3].clip(0, 255).astype(np.uint8), cv2.dilate(gap, np.ones((5, 5))), 5, cv2.INPAINT_TELEA), hair[..., :3])
o = hair; H = H2
o = o.clip(0, 255).astype(np.uint8); cv2.imwrite(CAST + 'rillwarm-f.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 90])
d = json.load(open(DATA)); rig = json.loads(json.dumps(d['rill']['f'])); rig.update(h=H, neck=[rig['neck'][0], rig['neck'][1] + P], waist=H * 1.2, hip=H * 1.5, eyes=[[e[0], e[1] + P, *e[2:]] for e in rig['eyes']], sheet=[rig['sheet'][0], H + 4]); rig['parts'][0][3] = H; print(rig, o.shape); rig['mouth'] = [L[0] + 833, L[1] + 8 + P, R[0] + 833, R[1] + 8 + P]; rig['chin'] = 660 + P; d['rillwarm'] = {'f': rig}; json.dump(d, open(DATA, 'w'), separators=(',', ':'))
b = o[..., 3:] / 255.; cv2.imwrite('/tmp/mahery-gentle.png', (o[..., :3] * b + 90 * (1 - b))[:760, 60:760].astype(np.uint8))
# the blanket that lies by the fire, large enough to lie over somebody's knees when he sits down behind it
v = cv2.imread(ROOT + '/public/art/movie/n-sit.webp'); x0, y0, w, h = 366, 388, 380, 112; c = cv2.resize(v[y0:y0 + h, x0:x0 + w], None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC); m = np.zeros((h, w), np.uint8); cv2.grabCut(v[y0:y0 + h, x0:x0 + w].copy(), m, (8, 6, w - 16, h - 12), np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_RECT); a = ((m == 1) | (m == 3)).astype(np.uint8); a = cv2.morphologyEx(cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((13, 13))), cv2.MORPH_OPEN, np.ones((9, 9))); n, l, st, _ = cv2.connectedComponentsWithStats(a); a = (l == 1 + np.argmax(st[1:, 4])).astype(np.float32)
a = np.clip((cv2.GaussianBlur(cv2.resize(a, None, fx=3, fy=3), (0, 0), 4) - .5) / .25, 0, 1); cv2.imwrite(CAST + 'fore-rug-f.webp', np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); W, H = w * 3, h * 3
d = json.load(open(DATA)); d['fore-rug'] = {'f': dict(h=H, w=W, face=1, neck=[W / 2, H / 2], waist=H / 2, hip=9e3, eyes=[], mouth=None, chin=H, arms=[], legs=[], head=H, parts=[[0, 0, W, H, 0, 0]], sheet=[W, H])}; json.dump(d, open(DATA, 'w'), separators=(',', ':'))
cv2.imwrite('/tmp/mahery-rug.png', (c * a[..., None] + 90 * (1 - a[..., None])).astype(np.uint8))
