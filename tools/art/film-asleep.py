"""The boy asleep in camp, the night of the fight: his face from the clip where he lies down in the grass, on brown hides, with a fire outside the lodge.
    python3 tools/art/film-asleep.py"""
import os
import cv2, numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/art/movie/'); im = cv2.imread(A + '../../../tools/art/footage/before-p16.webp'); H, W = im.shape[:2]; f = im.astype(np.float32)
m = np.full((H, W), cv2.GC_BGD, np.uint8); s = lambda *p: np.array([(int(x * W / 900), int(y * H / 400)) for x, y in p], np.int32)
cv2.fillPoly(m, [s((195, 290), (225, 180), (300, 100), (345, 100), (400, 130), (440, 100), (600, 85), (670, 130), (840, 140), (830, 210), (690, 240), (600, 300), (480, 355), (430, 300), (400, 365), (230, 340))], cv2.GC_PR_FGD)
cv2.fillPoly(m, [s((250, 210), (330, 185), (420, 190), (440, 230), (385, 290), (330, 290), (260, 260))], cv2.GC_FGD); cv2.fillPoly(m, [s((440, 130), (590, 120), (620, 200), (520, 250), (450, 190))], cv2.GC_FGD)
hair = np.zeros((H, W), np.uint8); cv2.fillPoly(hair, [s((200, 285), (225, 185), (300, 165), (375, 170), (330, 200), (300, 230), (330, 290), (420, 300), (400, 350), (300, 345), (225, 325))], 1); m[(hair > 0) & (f.max(2) < 74)] = cv2.GC_FGD
cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK); a = ((m == 1) | (m == 3)).astype(np.uint8); a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((7, 7))); a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((15, 15)))
n, l, st, _ = cv2.connectedComponentsWithStats(a); a = cv2.erode((l == 1 + np.argmax(st[1:, 4])).astype(np.float32), np.ones((5, 5))); a = cv2.GaussianBlur(a, (0, 0), 2)[..., None]
blade = (((f[..., 0] >= f[..., 2] - 4) & (f.max(2) > 78) & (f.max(2) - f.min(2) < 74) & (a[..., 0] > .02)) * 255).astype(np.uint8); f = cv2.inpaint(im, cv2.dilate(blade, np.ones((5, 5))), 5, cv2.INPAINT_TELEA).astype(np.float32); dark = (hair > 0)[..., None] & (f[..., 2:] < f[..., :1] + 30); f = np.where(dark, np.minimum(f, 26 + f * .22), f) # no blade of grass left on him
# the hides: fur, laid in long soft strokes, instead of grass
r = np.random.default_rng(3); n1 = r.random((H, W)).astype(np.float32); k = np.zeros((41, 41), np.float32); cv2.line(k, (2, 30), (38, 10), 1, 1); fur = cv2.filter2D(n1, -1, k / k.sum()); fur = cv2.GaussianBlur(fur, (0, 0), 3); fur = (fur - fur.mean()) / fur.std(); y, x = np.mgrid[0:H, 0:W].astype(np.float32); fold = np.sin((x * .35 + y) / 74 + 1.4 * np.sin(x / 190)) * .5 + .5
hide = np.array([34, 58, 88], np.float32) * ((.58 + .46 * fold) * (1 + .06 * fur))[..., None]; lit = np.exp(-(((x - W * .30) / (W * .42)) ** 2 + ((y - H * .5) / (H * .62)) ** 2))[..., None]; under = 1 - .55 * cv2.GaussianBlur(np.roll(a[..., 0], 16, 0), (0, 0), 15)[..., None]
warm = f * np.array([.52, .84, 1.16], np.float32); out = (hide * under) * (1 - a) + warm * a; out = out * (.40 + .85 * lit) + np.array([0, 10, 24], np.float32) * lit
# and a hide pulled up to his shoulder
X, Y = x / W * 900, y / H * 400; edge = 455 + (Y - 210) * .42 + 9 * np.sin(Y / 23) + 3 * fur * .3; c = np.clip((X - edge) / 2.2, 0, 1); body = cv2.GaussianBlur((a[..., 0] > .5).astype(np.float32), (0, 0), 26); gy, gx = np.gradient(body); round_ = 1 + (-gy * 9 - gx * 9) + .22 * np.sin((X + Y * .5) / 27 + 2 * np.sin(Y / 60)); lip = np.exp(-np.clip(X - edge, 0, None) / 8)
band = np.clip(1 - np.abs(X - edge - 42) / 9, 0, 1) ** .3 + np.clip(1 - np.abs(X - edge - 66) / 3, 0, 1) ** .3
cloth = ((np.array([44, 78, 122], np.float32) * (1 - band[..., None] * .75) + np.array([30, 34, 150], np.float32) * band[..., None] * .75) * (round_ * (1 + .05 * fur) * (.92 + .5 * lip))[..., None]) * (.22 + .95 * lit); shade = 1 - .5 * np.exp(-np.clip(edge - X, 0, None) / 12) * (X < edge); out = out * shade[..., None] * (1 - c[..., None]) + cloth * c[..., None]
cv2.imwrite(A + 'n-asleep.webp', np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
