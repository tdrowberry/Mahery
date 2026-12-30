# Corrections to who is in the picture, painted onto clips that were already drawn. Run once, on the
# clips as they were before the commit that added this file (`git log -- tools/art/film-people.py`).
#
#   platypus   Mahery keeps his own dark hair when his animal is the platypus (he was drawn grey and fifty)
#   clan       the two warriors at the edge of the camp have the ears of the wolf their tribe grew up around
#   yorrun     past the white rocks Yorrun is still half wolf: nobody changes back
#   skarrow    lying in the snow he has the same pink head and brown feathers as when he is standing
#   crowd      most of the clan round the fire have wolf ears too: a bond is common here
#   eyes       the four who were let live have brown eyes in the good ending, not burning red ones
#   web        Vethra's web is torn open where the sun comes in
#   edges      a branch and some grass that came and went at the edge of two cut-out animals
#   orren      Mahery's father is bonded to the wolf like his clan, so he has its ears (run on the clips `crowd` made)
#   stranger   the plain man who stood where the half animal Mahery now stands on Corvath's ridge
#
#   pip install numpy opencv-python-headless ; python3 tools/art/film-people.py outdir [what ...]
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
loops = __import__('film-loops')
ART = loops.ROOT + '/public/art/'
OUT = sys.argv[1]
WHAT = sys.argv[2:] or ['platypus', 'clan', 'yorrun', 'skarrow', 'crowd', 'eyes', 'web', 'edges', 'stranger', 'orren']


def ramp(v, a, b):
    return np.clip((v - a) / (b - a), 0, 1)


def save(name, frames, crf=17):
    loops.enc(np.stack(frames), f'{OUT}/{name}.mp4', crf)
    f = frames[0]
    if name.endswith('-cut'):
        f = np.dstack([f[:512], f[512:, :, 0]])
    cv2.imwrite(f'{OUT}/{name}.webp', f, [cv2.IMWRITE_WEBP_QUALITY, 90])


def darken(im, box, eyes, sat, to=(0.33, 0.3, 0.3), bright=225):
    """grey hair inside `box` (x0, x1, y0, y1), but not in `eyes`, becomes dark hair"""
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
    m = np.zeros(im.shape[:2], np.float32)
    m[box[2]:box[3], box[0]:box[1]] = 1
    if eyes:
        m[eyes[2]:eyes[3], eyes[0]:eyes[1]] = 0
    m = cv2.GaussianBlur(m, (0, 0), 3) * ramp(-hsv[..., 1], -sat - 25, -sat + 10) * ramp(-hsv[..., 2], -bright - 15, -bright)
    m = cv2.GaussianBlur(m, (0, 0), 0.8)[..., None]
    f = im.astype(np.float32)
    return (f * (1 - m) + f * np.float32(to) * m).clip(0, 255).astype(np.uint8)


def brown(im):
    """grey fur in the battle pictures becomes the platypus's own dark brown"""
    hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV).astype(np.float32)
    m = cv2.GaussianBlur(ramp(-hsv[..., 1], -75, -45), (0, 0), 0.7)[..., None]
    f = im[..., :3].astype(np.float32)
    o = im.copy()
    o[..., :3] = (f * (1 - m) + f * np.float32((0.36, 0.45, 0.58)) * m).clip(0, 255)
    return o


def platypus():
    for name, box, eyes, sat in [('h-platypus-cut', (462, 690, 0, 318), (536, 668, 112, 182), 70), ('h-platypus-dawn', (505, 652, 39, 222), (538, 622, 104, 142), 85), ('h-platypus-fire', (450, 705, 0, 350), (525, 665, 150, 208), 140)]:
        save(name, [np.vstack([darken(f[:512], box, eyes, sat), f[512:]]) for f in loops.read(loops.R + name + '.mp4')], 18)
    for name, cut in [('h-platypus-back', 0.142), ('h-platypus-sit', 0.19)]:
        im = cv2.imread(loops.R + name + '.webp', -1)
        h, w = im.shape[:2]
        im[..., :3] = darken(im[..., :3], (0, w, 0, int(h * cut)), None, 70)
        cv2.imwrite(f'{OUT}/{name}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 92])
    for d in ('portraits', 'stills', 'fighters'):
        im = cv2.imread(f'{ART}{d}/mahery-platypus.webp', -1)
        cv2.imwrite(f'{OUT}/{d}-mahery-platypus.webp', brown(im), [cv2.IMWRITE_WEBP_QUALITY, 90])


def ears(tint=(0.5, 0.47, 0.5)):
    """the two ears off Mahery's wolf clip, with their outline"""
    f = loops.read(loops.R + 'h-wolf-cut.mp4')[0]
    pic, a = f[:512].astype(np.float32), f[512:, :, 0].astype(np.float32) / 255
    out = []
    for x0, x1, edge in ((420, 530, [(434, 4), (522, 60), (486, 104), (464, 146), (444, 120), (430, 40)]), (612, 722, [(710, 4), (618, 66), (656, 104), (678, 146), (698, 120), (714, 40)])):
        m = np.zeros(a.shape, np.uint8)
        cv2.fillPoly(m, [np.int32(edge)], 255)
        m = cv2.GaussianBlur(m, (0, 0), 1.6).astype(np.float32) / 255 * cv2.erode(a, np.ones((3, 3)))
        m[pic.min(2) > 185] = 0
        out.append((pic[0:150, x0:x1] * np.float32(tint), m[0:150, x0:x1]))
    return out


def put(im, ear, x, y, size, turn=0, flip=False):
    """`x`, `y`: where the foot of the ear goes; `size`: its height"""
    p, a = ear
    if flip:
        p, a = p[:, ::-1], a[:, ::-1]
    h, w = a.shape
    s = size / h
    M = cv2.getRotationMatrix2D((w / 2, h * 0.86), turn, s)
    M[0, 2] += x - w / 2
    M[1, 2] += y - h * 0.86
    P = cv2.warpAffine(p, M, (im.shape[1], im.shape[0]), flags=cv2.INTER_AREA)
    A = cv2.warpAffine(a, M, (im.shape[1], im.shape[0]), flags=cv2.INTER_AREA)[..., None]
    return im * (1 - A) + P * A


def follow(frames, box):
    """how far a head has moved since the first frame, smoothed"""
    x0, x1, y0, y1 = box
    g = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames]
    t, r, o = g[0][y0:y1, x0:x1], 26, []
    for f in g:
        s = cv2.matchTemplate(f[max(0, y0 - r):y1 + r, x0 - r:x1 + r], t, cv2.TM_CCOEFF_NORMED)
        _, _, _, (mx, my) = cv2.minMaxLoc(s)
        dx = dy = 0.0
        if 0 < mx < s.shape[1] - 1 and 0 < my < s.shape[0] - 1:
            q = s[my, mx - 1:mx + 2]
            dx = (q[0] - q[2]) / (2 * (q[0] - 2 * q[1] + q[2]) - 1e-9)
            q = s[my - 1:my + 2, mx]
            dy = (q[0] - q[2]) / (2 * (q[0] - 2 * q[1] + q[2]) - 1e-9)
        o.append((mx - r + dx, my - min(r, y0) + dy))
    o = np.float32(o)
    n = len(o)
    k = cv2.getGaussianKernel(9, 2)[:, 0]
    return np.stack([np.convolve(np.r_[o[-4:, i], o[:, i], o[:4, i]], k, 'valid')[:n] for i in (0, 1)], 1)


def clan():
    L, R = ears()
    f = loops.read(loops.R + 'f04.mp4')
    a, b = follow(f, (325, 420, 125, 245)), follow(f, (785, 880, 125, 245))
    out = []
    for i, im in enumerate(f):
        im = im.astype(np.float32)
        (ax, ay), (bx, by) = a[i], b[i]
        im = put(im, L, 341 + ax, 146 + ay, 62, -4)
        im = put(im, R, 396 + ax, 139 + ay, 58, 8)
        im = put(im, L, 800 + bx, 139 + by, 58, -8)
        im = put(im, R, 860 + bx, 146 + by, 62, 4)
        out.append(im.clip(0, 255).astype(np.uint8))
    save('f04', out)


def yorrun():
    L, R = ears((1.75, 1.65, 1.6))
    f = loops.read(loops.R + 'g13.mp4')
    a = follow(f, (470, 555, 222, 300))
    out = []
    for i, im in enumerate(f):
        im = im.astype(np.float32)
        x, y = a[i]
        im = put(im, L, 484 + x, 252 + y, 46, 6)
        im = put(im, R, 535 + x, 250 + y, 46, -6)
        out.append(im.clip(0, 255).astype(np.uint8))
    save('g13', out)


def skarrow():
    out = []
    for f in loops.read(loops.R + 'c4n.mp4'):
        hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV).astype(np.float32)
        h, sat, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
        zone = np.zeros(f.shape[:2], np.float32)
        zone[175:, 640:] = 1
        im = f.astype(np.float32)
        red = zone * ((h < 13) | (h > 150)) * ramp(sat, 55, 95) * ramp(v, 45, 80)
        red = cv2.GaussianBlur(red.astype(np.float32), (0, 0), 0.8)[..., None]
        pink = im.mean(2, keepdims=True) * np.float32([1.5, 1.15, 1.9]) + np.float32([52, 34, 74])
        im = im * (1 - red) + pink * red
        out.append(im.clip(0, 255).astype(np.uint8))
    save('c4n', out)


# middle of the top of each head, how tall the ears are, how far the head is turned
HEADS = {
    'p06': [(46, 149, 38, 6), (128, 163, 36, 6), (185, 170, 33, 8), (292, 198, 27, 8), (335, 206, 25, 8), (434, 221, 19, 4),
            (1108, 164, 38, -6), (974, 172, 36, -6), (862, 202, 29, -8), (820, 208, 25, -6), (747, 221, 20, -4), (712, 224, 19, -4)],
    'k02': [(54, 203, 34, 4), (152, 205, 35, 14), (262, 220, 38, 18), (334, 226, 31, 10), (818, 230, 30, -8), (897, 217, 38, -14), (980, 220, 27, -8), (1024, 206, 37, -12), (1117, 196, 34, -6)],
    'n-son': [(56, 209, 28, 4), (265, 232, 24, 3), (346, 234, 23, 0), (459, 234, 24, 0), (538, 241, 21, 0), (616, 238, 23, 0), (713, 240, 23, -3)],
}


def crowd():
    for name, heads in HEADS.items():
        f = loops.read(loops.R + name + '.mp4')
        tint = (0.42, 0.44, 0.52) if name != 'n-son' else (0.36, 0.42, 0.55)
        L, R = ears(tint)
        moves = [follow(f, (max(26, x - 20), min(1126, x + 20), y - 4, y + 34)) for x, y, _, _ in heads]
        out = []
        for i, im in enumerate(f):
            im = im.astype(np.float32)
            for (x, y, size, lean), t in zip(heads, moves):
                dx, dy = np.clip(t[i], -14, 14)
                im = put(im, L, x - size * 0.34 + dx, y + size * (0.2 + lean * 0.006) + dy, size, -lean)
                im = put(im, R, x + size * 0.34 + dx, y + size * (0.2 + lean * 0.006) + dy, size, -lean)
            out.append(im.clip(0, 255).astype(np.uint8))
        save(name, out)


# Orren: the part of his head that is followed, then for each ear: which, foot x and y, height, turn; and the light on him
ORREN = {
    'p03': ((370, 430, 30, 95), [('R', 408, 40, 32, 0), ('L', 388, 44, 36, 4)], (0.5, 0.45, 0.45)),
    'p04': ((520, 700, 70, 200), [('L', 536, 38, 110, 4), ('R', 688, 38, 110, -4)], (0.6, 0.5, 0.48)),
    'p06': ((560, 594, 215, 275), [('L', 572, 219, 20, 4), ('R', 595, 219, 20, -4)], (0.4, 0.42, 0.5)),
    'p08': ((520, 660, 90, 210), [('L', 540, 76, 86, 4), ('R', 638, 76, 86, -4)], (0.5, 0.5, 0.58)),
    'p09': ((405, 490, 165, 235), [('L', 424, 178, 46, 6), ('R', 470, 178, 46, -10)], (0.2, 0.2, 0.26)),
}


# where he turns or walks, by hand: frame, then left foot, right foot and height of the ears
TURNS = {
    'p02': ([(0, 546, 82, 640, 82, 84), (30, 546, 82, 640, 82, 84), (52, 560, 80, 657, 82, 84), (79, 577, 64, 680, 80, 80), (105, 590, 62, 692, 78, 80), (158, 588, 62, 690, 78, 80), (185, 546, 82, 640, 82, 84)], (4, -4), (0.62, 0.52, 0.5)),
    'p05': ([(0, 326, 54, 374, 58, 42), (68, 336, 54, 386, 58, 42), (136, 370, 52, 420, 56, 42), (205, 378, 50, 428, 54, 42), (273, 374, 52, 424, 56, 42), (479, 374, 52, 424, 56, 42)], (4, -10), (0.36, 0.32, 0.34)),
    'c2c': ([(0, 340, 60, 400, 70, 62), (58, 356, 57, 416, 67, 62), (116, 362, 58, 422, 68, 62), (174, 366, 57, 426, 67, 62), (407, 368, 57, 428, 67, 62)], (4, -10), (0.42, 0.44, 0.52)),
    'c3c': ([(0, 650, 116, 712, 116, 58), (26, 645, 110, 708, 110, 58), (53, 657, 95, 724, 97, 60), (80, 674, 88, 744, 91, 62), (106, 682, 88, 752, 91, 62), (133, 682, 88, 752, 91, 62), (160, 672, 104, 740, 106, 60), (187, 650, 116, 712, 116, 58)], (4, -6), (0.42, 0.5, 0.62)),
}


def turning(keys, n):
    K = np.float32(keys)
    v = np.stack([np.interp(np.arange(n), K[:, 0], K[:, j]) for j in range(1, 6)], 1)
    k = cv2.getGaussianKernel(13, 3)[:, 0]
    return np.stack([np.convolve(np.pad(v[:, j], 6, 'edge'), k, 'valid') for j in range(5)], 1)


def orren():
    for name, (keys, (a, b), tint) in TURNS.items():
        L, R = ears(tint)
        f = loops.read(loops.R + name + '.mp4')
        out = []
        for im, (lx, ly, rx, ry, size) in zip(f, turning(keys, len(f))):
            im = put(put(im.astype(np.float32), L, lx, ly, size, a), R, rx, ry, size, b)
            out.append(im.clip(0, 255).astype(np.uint8))
        save(name, out)
    for name, (box, where, tint) in ORREN.items():
        E = dict(zip('LR', ears(tint)))
        f = loops.read(loops.R + name + '.mp4')
        out = []
        for im, (dx, dy) in zip(f, follow(f, box)):
            im = im.astype(np.float32)
            for side, x, y, size, turn in where:
                im = put(im, E[side], x + dx, y + dy, size, turn)
            out.append(im.clip(0, 255).astype(np.uint8))
        save(name, out)


def eyes():
    for name, (x0, x1, y0, y1) in {'g01': (210, 390, 120, 180), 'g02': (225, 375, 95, 175), 'g03': (305, 410, 75, 140), 'g04': (260, 320, 95, 150)}.items():
        out = []
        for f in loops.read(loops.R + name + '.mp4'):
            z = f[y0:y1, x0:x1].astype(np.float32)
            b, g, r = z[..., 0], z[..., 1], z[..., 2]
            lim = 1.9 if name != 'g04' else 2.3
            m = cv2.GaussianBlur((ramp(r / (b + 1), lim, lim + 0.5) * ramp(r, 90, 140) * ramp(r / (g + 1), 1.35, 1.6)).astype(np.float32), (0, 0), 0.7)[..., None]
            brown_ = (z.mean(2, keepdims=True) * np.float32([0.42, 0.78, 1.12]))
            f = f.copy()
            f[y0:y1, x0:x1] = (z * (1 - m) + brown_ * m).clip(0, 255)
            out.append(f)
        save(name, out)


def web():
    """the threads are thin, so what is behind them is what most of the picture round them is"""
    ring = [(590, 40), (655, 95), (700, 60), (760, 150), (742, 215), (800, 270), (735, 330), (742, 410), (660, 440), (600, 512), (500, 505), (478, 420), (400, 395), (432, 300), (372, 235), (440, 190), (430, 110), (520, 120), (560, 50), (575, 0), (596, 0)]
    m = np.zeros((512, 1152), np.uint8)
    cv2.fillPoly(m, [np.int32(ring)], 255)
    m = cv2.GaussianBlur(m, (0, 0), 5).astype(np.float32)[..., None] / 255
    out = []
    for f in loops.read(loops.R + 'n-web.mp4'):
        small = cv2.resize(f, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
        bare = cv2.resize(cv2.GaussianBlur(cv2.medianBlur(cv2.medianBlur(small, 21), 13), (0, 0), 4), (1152, 512), interpolation=cv2.INTER_CUBIC)
        im = f * (1 - m) + bare * m
        out.append(im.clip(0, 255).astype(np.uint8))
    save('n-web', out)


def edges():
    """two cut-out animals: the branch the falcon stood on, and the grass behind the mountain lion"""
    for name, away in (('m-falcon-cut', [[(644, 512), (644, 484), (704, 412), (762, 330), (762, 0), (1152, 0), (1152, 512)], [(0, 300), (262, 440), (247, 512), (0, 512)]]), ('m-mountainLion-cut', [[(0, 0), (97, 0), (97, 512), (0, 512)]])):
        keep = np.full((512, 1152), 255, np.uint8)
        for e in away:
            cv2.fillPoly(keep, [np.int32(e)], 0)
        keep = cv2.GaussianBlur(keep, (0, 0), 1).astype(np.float32)[..., None] / 255
        f = loops.read(loops.R + name + '.mp4').copy()
        f[:, 512:] = (f[:, 512:] * keep).astype(np.uint8)
        save(name, f, 18)


def stranger():
    """a plain man with feathers in his hair was drawn where the half animal Mahery now stands; he goes, all but what is hidden"""
    for name, shape in (('c5k', [(150, 330), (215, 190), (300, 110), (285, 40), (330, 20), (440, 40), (500, 130), (500, 460), (150, 460)]), ('c5l', [(70, 380), (150, 190), (225, 110), (225, 40), (290, 10), (400, 30), (440, 130), (440, 470), (70, 470)])):
        f = loops.read(loops.R + name + '.mp4')
        base = np.median(f[::8], 0).astype(np.uint8)
        hole = np.zeros(base.shape[:2], np.uint8)
        cv2.fillPoly(hole, [np.int32(shape)], 255)
        small = cv2.inpaint(cv2.resize(base, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA), cv2.resize(cv2.dilate(hole, np.ones((9, 9))), None, fx=0.25, fy=0.25), 4, cv2.INPAINT_NS)
        patch = cv2.GaussianBlur(cv2.resize(small, (1152, 512), interpolation=cv2.INTER_CUBIC), (0, 0), 3).astype(np.float32)
        m = cv2.GaussianBlur(hole, (0, 0), 4).astype(np.float32)[..., None] / 255
        save(name, [(im * (1 - m) + patch * m).astype(np.uint8) for im in f])


for w in WHAT:
    globals()[w]()
