# The title screen's endless line: the hill they walk over, and everybody who walks, small.
#   pip install numpy opencv-python-headless ; python3 tools/art/film-march.py [hill] [cast]
# hill: takes the lone figure and the old rock out of the p15 sunset and paints a long, even hill, whose
#       edge is RIDGE below. src/film/march.ts walks them along the same line, so change both together.
#       Writes public/art/movie/n-hill.mp4 and .webp.
# cast: the jointed sheets again at a third of the size (they are seen small, twenty at once), and the two
#       birds on the wing, cut from their fight sheets into a body and a wing that beats.
#       Writes public/art/cast/march-*.webp.
import json, os, subprocess, sys
import numpy as np, cv2
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); MOVIE, CAST = ROOT + '/public/art/movie/', ROOT + '/public/art/cast/'
W, H = 1728, 768
RIDGE = lambda x: .752 + .62 * (x - .5) ** 2 + .0035 * np.sin(x * 23 + .6) + .002 * np.sin(x * 51)

def hill():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', MOVIE + '../../../tools/art/footage/before-p15.mp4', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
    f = np.frombuffer(raw, np.uint8).reshape(-1, 512, 1152, 3)
    # the sky where he stood, and where the old top was higher than the new one: the evening goes on behind it
    x0, x1, y0, y1 = 440, 770, 290, 420; m = f.astype(np.float32).mean(0).astype(np.uint8)[y0:y1, x0:x1]; hole = np.zeros(m.shape[:2], np.uint8)
    old = np.interp(np.arange(x0, x1), [440, 486, 510, 560, 600, 660, 712, 745, 770], [392, 370, 358, 353, 350, 350, 358, 372, 384])
    for i, y in enumerate(old): hole[int(y) - y0:, i] = 255
    hole[312 - y0:, 588 - x0:632 - x0] = 255
    known = hole == 0; fill = m.astype(np.float32); ys, xs = np.nonzero(~known)
    for x in np.unique(xs):  # straight down from the last clean row, going on the way it was going
        top = ys[xs == x].min(); fill[top - 1:, x] = fill[max(0, top - 5):top - 1, x].mean(0)
    soft = np.where(known[..., None], fill, cv2.GaussianBlur(fill, (0, 0), sigmaX=26, sigmaY=5)); hole = cv2.dilate(hole, np.ones((9, 9), np.uint8)); k = cv2.GaussianBlur((hole > 0).astype(np.float32), (0, 0), 4)[..., None]; k = np.maximum(k, (hole > 0)[..., None])
    # paint the hill twice as large, and bring it down for clean lines
    S = 2; w, h = W * S, H * S; rng = np.random.default_rng(11); X = np.arange(w); top = RIDGE(X / w) * h
    tooth = np.interp(X, np.arange(0, w + 40, 40), rng.uniform(-1, 1, w // 40 + 2)[:len(np.arange(0, w + 40, 40))]) * 2.2; top = top + tooth
    Y = np.arange(h)[:, None]; mask = np.clip(Y - top[None] + .5, 0, 1).astype(np.float32); deep = np.clip((Y - top[None]) / (h * .25), 0, 1)
    rock = np.array([46, 31, 40], np.float32) * (1 - .55 * deep[..., None]); ink = np.zeros((h, w), np.uint8); lit = np.zeros((h, w), np.uint8)
    at = lambda x: RIDGE(x / w) * h
    def shard(x, d, size, img, v):  # a slab of rock lying down the slope, wide above and pointed below
        side = np.sign(x - w / 2) or 1; run = side * (.35 + 1.5 * abs(x / w - .5)); y = at(x) + d; L = size; j = lambda s: rng.uniform(-s, s)
        p = [(x, y), (x + L * .16 + j(8), y + L * .05), (x + run * L * .55 + L * .1 + j(10), y + L * .42 + j(8)), (x + run * L + j(14), y + L), (x + run * L * .5 - L * .02 + j(8), y + L * .55)]
        cv2.fillPoly(img, [np.array(p, np.int32)], v, cv2.LINE_AA)
    x = -200
    while x < w + 200: shard(x, rng.uniform(8, 60), rng.uniform(260, 760), ink, int(rng.uniform(90, 215))); x += rng.uniform(120, 330)
    ink = cv2.GaussianBlur(ink, (0, 0), 1.2)
    for _ in range(70):  # cracks: one thin line, broken twice, down the slope
        x = rng.uniform(0, w); side = np.sign(x - w / 2) or 1; q = [(x, at(x) + rng.uniform(6, 260))]
        for _ in range(3): L = rng.uniform(18, 80); q.append((q[-1][0] + side * L * rng.uniform(.3, 1.5), q[-1][1] + L))
        cv2.polylines(ink, [np.array(q, np.int32)], False, 235, int(rng.integers(2, 5)), cv2.LINE_AA)
    for _ in range(46): x = rng.uniform(0, w); shard(x, rng.uniform(3, 12), rng.uniform(40, 150), lit, int(rng.uniform(90, 220)))
    rock = rock * (1 - ink[..., None] / 255. * .72)
    near = np.exp(-((X / w - .5) / .34) ** 2)[None, :, None]; rock += np.array([30, 78, 170], np.float32) * (lit[..., None] / 255.) * .5 * near * (1 - deep[..., None]) ** 2
    edge = np.exp(-np.maximum(Y - top[None] - 2, 0) / 3.2)[..., None] * (.35 + .65 * near); rock += np.array([50, 120, 225], np.float32) * edge * .75
    line = np.exp(-((Y - top[None]) / 1.8) ** 2)[..., None]; rock = rock * (1 - line)
    # grass and stones along the top: low, so that nobody wades in them
    a = (mask * 255).astype(np.uint8); dark = np.zeros((h, w), np.uint8)
    for _ in range(150):
        x = rng.uniform(0, w); n = rng.integers(3, 7)
        for _ in range(n): X0 = x + rng.uniform(-9, 9); q = rng.uniform(7, 22); b = rng.uniform(-9, 9); y = at(X0) + 4; cv2.fillPoly(dark, [np.array([(X0 - 2, y), (X0 + 2, y), (X0 + b, y - q)], np.int32)], 255, cv2.LINE_AA)
    for _ in range(26): x = rng.uniform(0, w); r = rng.uniform(5, 13); cv2.ellipse(dark, (int(x), int(at(x) + 2)), (int(r * 1.5), int(r)), 0, 0, 360, 255, -1, cv2.LINE_AA)
    outside = np.maximum(a, dark); rock = np.where((a > 128)[..., None], rock, np.array([14, 9, 13], np.float32))
    prem = cv2.resize(rock * (outside[..., None] / 255.), (W, H), interpolation=cv2.INTER_AREA); al = cv2.resize(outside.astype(np.float32) / 255, (W, H), interpolation=cv2.INTER_AREA)[..., None]
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '48', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '5M', '-bufsize', '10M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', MOVIE + 'n-hill.mp4'], stdin=subprocess.PIPE)
    # the sun itself, half down behind the hill, so that everybody crosses it
    sy, sx = np.mgrid[0:H, 0:W].astype(np.float32); d = np.hypot(sx - W * .52, sy - H * .765); disc = np.clip((H * .165 - d) / 1.6 + .5, 0, 1)[..., None]
    halo = (.8 * np.exp(-np.maximum(d - H * .165, 0) / (H * .13)))[..., None]; GOLD, SUN = np.array([70, 178, 250], np.float32), np.array([120, 216, 255], np.float32)
    for i, g in enumerate(f):
        g = g.astype(np.float32); c = g[y0:y1, x0:x1]; g[y0:y1, x0:x1] = c * (1 - k) + soft * k
        g = np.clip(cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC), 0, 255); g = g + (GOLD - g) * halo; g = g + (SUN - g) * disc; g = np.clip(g * (1 - al) + prem, 0, 255).astype(np.uint8)
        if i == 0: cv2.imwrite(MOVIE + 'n-hill.webp', g, [cv2.IMWRITE_WEBP_QUALITY, 90])
        p.stdin.write(g.tobytes())
    p.stdin.close(); p.wait(); print('n-hill', len(f), os.path.getsize(MOVIE + 'n-hill.mp4') // 1000, 'kB')

ANIMALS = ['bear', 'moose', 'boar', 'elk', 'platypus', 'mountainLion', 'bobcat', 'buffalo', 'wolf', 'eagle', 'falcon']
# which drawing of the fight sheet is on the wing, and the line its wing is cut along, from the tail to the neck
BIRDS = {'eagle': (23, (100, 540), (278, 452)), 'falcon': (23, (140, 622), (440, 486))}
def cast():
    def small(name, im, k):
        a = im[..., 3:].astype(np.float32) / 255; pre = np.dstack([im[..., :3] * a, a * 255]); s = cv2.resize(pre, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); al = np.maximum(s[..., 3:], 1e-3) / 255
        cv2.imwrite(CAST + f'march-{name}.webp', np.dstack([np.clip(s[..., :3] / al, 0, 255), s[..., 3]]).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
    for a in ANIMALS:
        small(f'mahery-{a}', cv2.imread(CAST + f'mahery-{a}-q.webp', cv2.IMREAD_UNCHANGED), .36)
        if a not in BIRDS: small(a, cv2.imread(CAST + f'{a}-s.webp', cv2.IMREAD_UNCHANGED), .3)
    atlas = json.load(open(ROOT + '/src/data/fighterAtlas.json')); out = {}
    for b, (n, p, q) in BIRDS.items():
        x, y, w, h = atlas[b]['poses'][n][:4]; im = cv2.imread(ROOT + f'/public/art/fighters/{b}.webp', cv2.IMREAD_UNCHANGED)[y:y + h, x:x + w]
        Y, X = np.mgrid[0:h, 0:w].astype(np.float32); t = (X - p[0]) / (q[0] - p[0]); over = p[1] + (q[1] - p[1]) * t - Y  # above 0: over the line
        round_ = 16 * np.clip(1 - (2 * t - 1) ** 2, 0, 1)  # the back is a little rounded under the wing
        body = im.copy(); body[..., 3] = (im[..., 3] * np.clip(round_ - over + .5, 0, 1)).astype(np.uint8)
        wing = im.copy(); wing[..., 3] = (im[..., 3] * np.clip(over + 14.5, 0, 1) * np.clip((q[0] - 2 - X) / 8, 0, 1)).astype(np.uint8)
        small(b, np.hstack([body, wing]), .6); out[b] = dict(w=w, h=h, root=[*p, *q])
    print(json.dumps(out))
for job in sys.argv[1:] or ['hill', 'cast']: dict(hill=hill, cast=cast)[job]()
