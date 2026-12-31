"""The knife in his fist: a blade of dark worked steel with a curved belly and one bright edge, where film-hands.py leaves a plain grey wedge. Run after film-hands.py.
    python3 tools/art/film-blade.py"""
import glob, os
import cv2, numpy as np
CAST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/art/cast/')
def blade(im):
    b = im[..., :3].astype(np.float32); H, W = b.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(np.float32); sat = b.max(2) - b.min(2)
    grey = ((b[..., 0] > b[..., 2] + 2) & (sat < 60) & (b.max(2) > 90) & (im[..., 3] > 200) & (x > W * .55)).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(grey); grey = lab == 1 + st[1:, 4].argmax()
    ys, xs = np.nonzero(grey); far = xs.argmax(); tip = np.array([xs[far], ys[far]], np.float32); d = np.hypot(xs - tip[0], ys - tip[1]); L = d.max(); near = d > L * .93; base = np.array([xs[near].mean(), ys[near].mean()], np.float32)
    v = (tip - base); L = np.hypot(*v); v /= L; n = np.array([-v[1], v[0]], np.float32) # n points to the cutting edge, below
    s = ((x - base[0]) * v[0] + (y - base[1]) * v[1]) / L; t = ((x - base[0]) * n[0] + (y - base[1]) * n[1]) / L
    old = cv2.dilate(grey.astype(np.uint8), np.ones((15, 15))) > 0; im[old & (s > .05) & (sat < 60), 3] = 0
    im[(s > .16) & (abs(t) < .25), 3] = 0; e = 1.1 / L
    # the outline of it, along its length: the back runs straight and then dips to the point, and the belly swells before it rises
    u = np.clip((s + .06) / 1.02, 0, 1); back = -.098 + .02 * np.sin(u * 3.1) + .118 * np.clip((u - .62) / .38, 0, 1) ** 1.6; edge = .108 + .034 * np.sin(np.clip(u / .8, 0, 1) * 3.1) - .088 * np.clip((u - .55) / .45, 0, 1) ** 2.4
    inside = np.clip((t - back) / e, 0, 1) * np.clip((edge - t) / e, 0, 1) * np.clip((s + .02) / e, 0, 1) * np.clip((.98 - s) / e, 0, 1)
    k = (t - back) / np.maximum(edge - back, 1e-3); grind = .56 + .05 * np.sin(u * 3); rng = np.random.default_rng(4); streak = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.2); streak = cv2.warpAffine(streak, np.float32([[1, 0, 0], [0, 1, 0]]), (W, H)) * 7
    c = np.where(k[..., None] < grind[..., None], np.array([88, 78, 70], np.float32) * (1.2 - .5 * k[..., None]), np.array([176, 166, 156], np.float32) * (.72 + .5 * k[..., None])); c += streak[..., None]
    c += 120 * np.exp(-((k - grind) / .035) ** 2)[..., None] * np.clip(1 - abs(u - .45) / .5, 0, 1)[..., None]; c += 95 * np.exp(-((k - .97) / .05) ** 2)[..., None]
    c += 90 * (np.exp(-((u - .36 + k * .1) / .05) ** 2) * (k < grind))[..., None]; nick = rng.random((H // 9 + 1, W // 9 + 1)) > .93; c *= 1 - .28 * (cv2.resize(nick.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1) * (k < grind))[..., None]
    line = np.clip(1 - np.minimum(np.minimum(abs(t - back), abs(edge - t)), abs(.98 - s)) / (2.6 / L), 0, 1); c *= (1 - .93 * line)[..., None]
    keep = ((sat > 26) & (s < .12) & (im[..., 3] > 150) & (b.max(2) < 100)) | ((s < .03) & (im[..., 3] > 150)); m = inside * (1 - cv2.GaussianBlur(keep.astype(np.float32), (0, 0), .8)); im[..., :3] = (b * (1 - m[..., None]) + c.clip(0, 255) * m[..., None]).astype(np.uint8); im[..., 3] = np.maximum(im[..., 3], (m * 255).astype(np.uint8)); return im
if __name__ == '__main__':
    for f in sorted(glob.glob(CAST + 'knife-*.webp')): cv2.imwrite(f, blade(cv2.imread(f, -1)), [cv2.IMWRITE_WEBP_QUALITY, 92]); print(os.path.basename(f))
