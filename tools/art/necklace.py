# Draws the necklace of the menu: Mahery's own turquoise beads, with five silver settings for the stones.
#   pip install numpy opencv-python-headless ; python3 tools/art/necklace.py   (prints where the settings are)
import os
import cv2, numpy as np
W, H, K = 720, 330, 2; rng = np.random.default_rng(6); im = np.zeros((H * K, W * K, 4), np.float32); Y, X = np.mgrid[0:H * K, 0:W * K].astype(np.float32) / K
def at(t):   # the curve it hangs in, from the left of the neck to the right
    a = np.pi * (1.06 - 1.12 * t); return W / 2 + np.cos(a) * 318, 26 + np.sin(a) * 232 + 10 * np.sin(a) ** 3
def over(rgb, a): im[..., :3] = im[..., :3] * (1 - a[..., None]) + rgb * a[..., None]; im[..., 3] = im[..., 3] * (1 - a) + a
def lump(x, y, rx, ry, turn, col, ink=1.7, shine=.55, vein=0., hollow=False):
    c, s = np.cos(turn), np.sin(turn); u, v = ((X - x) * c + (Y - y) * s) / rx, (-(X - x) * s + (Y - y) * c) / ry; r = np.sqrt(u * u + v * v); px = min(rx, ry)
    over(np.array([12, 14, 18], np.float32), np.clip((1 + ink / px - r) * px, 0, 1)); z = np.sqrt(np.clip(1 - r * r, 0, 1)); nx, ny = u * c - v * s, u * s + v * c
    lit = np.clip(nx * -.42 + ny * -.62 + z * .66, 0, 1) * (1 if not hollow else -.55) + (0 if not hollow else .75); q = np.array(col, np.float32) * (.32 + .86 * lit)[..., None]
    if vein: n = cv2.GaussianBlur(rng.random(im.shape[:2]).astype(np.float32), (0, 0), 3.2 * K); n = np.abs((n - n.mean()) / n.std()); q *= (1 - vein * np.exp(-(n / .1) ** 2))[..., None]
    q += (np.exp(-(((nx + .36) / .2) ** 2 + ((ny + .42) / .15) ** 2)) * shine * 200)[..., None]; hatch = np.sin((u * 1.4 + v * 3) * px * .9) * np.clip(r - .45, 0, 1); q *= (1 - .2 * hatch)[..., None]
    over(q.clip(0, 255), np.clip((1 - r) * px, 0, 1))
T = np.linspace(0, 1, 400); P = np.array([at(t) for t in T]); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; where = lambda d: (np.interp(d, L, P[:, 0]), np.interp(d, L, P[:, 1]))
def turn(d): a, b = where(max(0, d - 3)), where(min(L[-1], d + 3)); return np.arctan2(b[1] - a[1], b[0] - a[0])
cord = np.zeros((H * K, W * K), np.uint8); cv2.polylines(cord, [(P * K).astype(np.int32)], False, 255, 5 * K, cv2.LINE_AA); over(np.array([26, 42, 66], np.float32), cord / 255.)
sockets = [L[-1] * f for f in (.17, .335, .5, .665, .83)]; ends = [2.] + sockets + [L[-1] - 2]
for i, (a, b) in enumerate(zip(ends, ends[1:])):   # the beads between two settings share the room evenly, a bone one in the middle
    a, b = a + (36 if i else 0), b - (36 if i < 5 else 0); n = max(3, int((b - a) / 21)) | 1; step = (b - a) / n
    for j in range(n): bone = j == n // 2; lump(*where(a + step * (j + .5)), step * (.4 if bone else .53), 11 + rng.normal(0, .4), turn(a + step * (j + .5)), (150, 192, 214) if bone else np.array([166, 172, 38]) * rng.uniform(.88, 1.1) + [0, rng.uniform(-10, 10), 0], vein=0 if bone else .5)
for s in sockets:
    x, y = where(s); lump(x, y, 37, 37, 0, (172, 180, 186), 2.4, .5); lump(x, y, 29, 29, 0, (58, 52, 50), 1.4, 0, hollow=True)
    for a in np.linspace(0, 2 * np.pi, 13)[:-1]: lump(x + np.cos(a) * 33, y + np.sin(a) * 33, 3.6, 3.6, 0, (196, 204, 210), .9, .6)
    print(f'{{ xPct: {x / W * 100:.1f}, yPct: {y / H * 100:.1f}, rotateDeg: {np.degrees(turn(s)) * .5:.0f} }},')
out = cv2.resize(np.dstack([im[..., :3], im[..., 3] * 255]).clip(0, 255).astype(np.uint8), (W, H), interpolation=cv2.INTER_AREA); cv2.imwrite(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/art/necklace-band.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, 90])
