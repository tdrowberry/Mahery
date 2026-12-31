"""The ice of chapter four: the plates were a white sheet under a clean sky. This lays wind-carved snow, blue ice and
a storm on them, and a green light in the sky at night. Reads tools/art/footage/flat-n-*.webp, writes public/art/movie/n-*.webp.
    python3 tools/art/film-winter.py && python3 tools/art/film-places.py"""
import os, shutil
import cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(HERE, '../../public/art/movie/'); KEEP = os.path.join(HERE, 'footage/flat-')
rng = np.random.default_rng(4)
def noise(u, v, seed, oct=4):
    r = np.random.default_rng(seed); out = 0; amp = 1; tot = 0
    for o in range(oct):
        g = r.random((256, 256)).astype(np.float32); U, V = u * 2 ** o, v * 2 ** o; i, j = np.floor(U).astype(int), np.floor(V).astype(int); s, t = U - i, V - j; s, t = s * s * (3 - 2 * s), t * t * (3 - 2 * t); a = lambda y, x: g[y & 255, x & 255]
        out = out + amp * ((a(j, i) * (1 - s) + a(j, i + 1) * s) * (1 - t) + (a(j + 1, i) * (1 - s) + a(j + 1, i + 1) * s) * t); tot += amp; amp *= .5
    return out / tot
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bgr = lambda *c: np.array(c[::-1], np.float32)
def winter(im, night):
    H, W = im.shape[:2]; f = im.astype(np.float32); y, x = np.mgrid[0:H, 0:W].astype(np.float32); X, Y = x / W, y / H
    g = f.mean(2); rows = np.abs(np.diff(g[:, W // 3:W * 2 // 3].mean(1))); lo, hi = int(H * .3), int(H * .65); hz = lo + int(rows[lo:hi].argmax()) + 1
    # the sky
    c = noise(X * 5 + Y * 3, Y * 11, 1, 5); c2 = noise(X * 9 - Y * 2, Y * 20, 2, 4); up = 1 - np.clip(y / hz, 0, 1); cloud = smooth(.42, .72, c * .7 + c2 * .3 + up * .12)
    peaks = f.copy(); lum = cv2.GaussianBlur(g, (0, 0), 1.2)
    if night:
        col = X * 6 + 1.1 * np.sin(X * 7 + 1) + 1.4 * noise(X * 4, Y * 1.5, 7, 2); band = .30 + .09 * np.sin(X * 6.3 + .6) + .05 * np.sin(X * 15 + 2); d = (band - Y); ray = noise(X * 46 + Y * 3, Y * 1.2, 9, 3)
        a = np.where(d > 0, np.exp(-d * 7.5), np.exp(d * 38)) * (.35 + 1.1 * ray ** 1.6) * smooth(0, .12, up); sky = f * (1 - .35 * cloud[..., None]) + a[..., None] * (bgr(46, 190, 150) * (1 - np.clip(d * 4, 0, 1))[..., None] + bgr(70, 80, 190) * np.clip(d * 4, 0, 1)[..., None]) * .62
        for _ in range(170):
            sx, sy = rng.random() * W, rng.random() ** 1.5 * hz * .62; cv2.circle(sky, (int(sx), int(sy)), 1, tuple(float(v) for v in bgr(150, 176, 222) * (.5 + .5 * rng.random())), -1, cv2.LINE_AA)
    else:
        storm = bgr(70, 92, 112) * (1 - c[..., None] * .5) + bgr(172, 188, 198) * (c[..., None] * .75); sky = f * .34 + storm * .66; sky = sky * (1 - .42 * (cloud * up)[..., None]); sky += bgr(232, 214, 186) * (np.exp(-((X - .72) / .2) ** 2 - ((Y - hz / H + .1) / .1) ** 2) * .26)[..., None]
    # what stands in front of the sky keeps its own paint; it is darker than the sky it stands on, and lies low
    flat = cv2.GaussianBlur(f, (0, 0), 40); m = smooth(9, 26, np.abs(f - flat).max(2)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25))); m = cv2.GaussianBlur(m, (0, 0), 2) * smooth(.46, .30, up)
    haze = (bgr(20, 48, 96) if night else bgr(150, 168, 182)); far = np.exp(-((y - hz) / (H * .075)) ** 2) * .55
    out = sky * (1 - m[..., None]) + peaks * (.88 if night else .78) * m[..., None]; out = out * (1 - far[..., None]) + haze * far[..., None]
    # the ground: ridges the wind has cut, seen going away
    z = np.clip((y - hz) / (H - hz), .004, 1); q = z + .16; u = (X - .5) / q * 4.6; v = 2.6 / q; warp = noise(u * .5, v * .5, 11, 2) - .5
    def fn(du, dv):
        a, b = u + du, v + dv; p = a * .55 + b * 1.25 + warp * 3; t = noise(a * .34 + 5, p * .5, 12, 3) * 5 % 1; big = np.where(t < .8, t / .8, (1 - t) / .2); return big * .34 + noise(a * .9, b * 1.5 + warp, 13, 3) * .5 + noise(a * 2.6 + b, b * 5, 17, 2) * .10
    e = .06; h0 = fn(0, 0); shade = (h0 - fn(-e, 0)) * 3.2 + (fn(0, e) - h0) * 3.8
    near = smooth(0, .25, z); shade = cv2.GaussianBlur(np.clip(shade, -1, 1).astype(np.float32), (0, 0), 1.1) * (.3 + .6 * near); ice = smooth(.60, .67, noise(u * .55 + 9, v * .8, 14, 3)) * smooth(.02, .2, z)
    vein = np.maximum(1 - smooth(0, .016, np.abs(noise(u * .9, v * 1.3, 15, 3) - .5)), 1 - smooth(0, .012, np.abs(noise(u * 1.3 + 40, v * 1.1, 18, 2) - .45))); trough = smooth(.62, .34, h0)
    if night: lit, dark, blue, crack = bgr(122, 160, 226), bgr(26, 54, 118), bgr(40, 78, 146), bgr(150, 196, 240)
    else: lit, dark, blue, crack = bgr(238, 238, 234), bgr(126, 150, 178), bgr(104, 146, 170), bgr(212, 232, 238)
    k = np.clip(.74 + .60 * shade - .22 * trough, 0, 1)[..., None]; land = dark * (1 - k) + lit * k; bl = (ice * .72)[..., None]; land = land * (1 - bl) + (blue * (1 - vein[..., None] * .8) + crack * vein[..., None] * .8 + 14 * shade[..., None]) * bl
    if night: land += bgr(24, 120, 92) * (ice * .08 * np.exp(-((X - .45) / .35) ** 2))[..., None]
    land *= (1 - .34 * smooth(.35, 1, z) * (.55 + .45 * np.abs(X - .5) * 2))[..., None]; drift = (smooth(.55, .8, noise(u * .9 + v * .2, v * 1.6, 16, 4)) * .24 + np.exp(-z * 14) * .5)[..., None]; land = land * (1 - drift) + (haze * 1.15) * drift
    g_ = smooth(hz - 3, hz + 5, y)[..., None]; out = out * (1 - g_) + land * g_
    return np.clip(out + rng.normal(0, 1.6, out.shape), 0, 255).astype(np.uint8)
if __name__ == '__main__':
    for id, night in (('n-ice', False), ('n-snownight', True)):
        if not os.path.exists(KEEP + id + '.webp'): shutil.copy(ART + id + '.webp', KEEP + id + '.webp')
        cv2.imwrite(ART + id + '.webp', winter(cv2.imread(KEEP + id + '.webp'), night), [cv2.IMWRITE_WEBP_QUALITY, 86]); print(id)
