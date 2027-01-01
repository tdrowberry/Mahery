# Paints the sky behind a country made by places.py, then goes over the whole picture with a brush: small flat strokes that follow the shapes.
#   python3 sky.py <place>-<light> <in.png> <out.png|.webp> [only the land's own alpha to <mask.png>]
import cv2, numpy as np, sys
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
def noise(w, h, cell, seed, oct=5, stretch=1.0): # soft noise, 0..1
    r = np.random.default_rng(seed); a = np.zeros((h, w), np.float32); k = 1; t = 0
    for _ in range(oct):
        cx, cy = max(2, int(w / cell / stretch) + 3), max(2, int(h / cell) + 3); g = r.random((cy, cx)).astype(np.float32); a += k * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); t += k; k *= .5; cell /= 2
    return a / t
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def over(a, col, m): return a * (1 - m[..., None]) + np.asarray(col, np.float32) * m[..., None]
def gradient(w, h, stops):
    y = np.linspace(0, 1, h); return np.repeat(np.stack([np.interp(y, [p for p, _ in stops], [hx(c)[i] for _, c in stops]) for i in range(3)], -1)[:, None], w, 1).astype(np.float32)
def puffs(a, seed, lit, body, dark, sun, n=7, y=(.12, .4), size=(.05, .12), alpha=.95, flatness=.55): # heaped clouds: a flat lit top, a flat body, a darker belly
    h, w = a.shape[:2]; r = np.random.default_rng(seed); Y, X = np.mgrid[0:h, 0:w].astype(np.float32); wob = (noise(w, h, h / 9, seed + 5, 4) - .5) * h * .11; wob2 = (noise(w, h, h / 7, seed + 6, 4) - .5) * h * .11
    for _ in range(n):
        cx, cy, s = r.uniform(-.05, 1.05) * w, r.uniform(*y) * h, r.uniform(*size) * h * 1.9; L = s * r.uniform(1.8, 3.6); f = np.full((h, w), -9., np.float32); g = f.copy()
        for i in range(13):
            u = r.uniform(-1, 1); q = s * (1 - .72 * abs(u)) * r.uniform(.55, 1.05); px, py = cx + u * L, cy - q * r.uniform(.1, .75)
            d = 1 - np.hypot((X + wob - px) / q, (Y + wob2 - py) / (q * .85)); f = np.maximum(f, d * q); g = np.maximum(g, (1 - np.hypot((X + wob - px - sun[0] * q * .3) / q, (Y + wob2 - py - sun[1] * q * .3) / (q * .8))) * q)
        base = np.clip((cy - Y + wob2 * .6) / (s * .12), 0, 1); m = S(0, s * .05, f) * base * alpha; fade = S(cy - s * .9, cy, Y)
        a[:] = over(a, hx(body), m); a[:] = over(a, hx(dark), m * fade * .8); a[:] = over(a, hx(lit), m * S(s * .02, s * .07, g) * (1 - fade * flatness))
    return a
def streaks(a, seed, col, y=(.1, .6), amount=.5, cell=.12, stretch=7):
    h, w = a.shape[:2]; n = noise(w, h, h * cell, seed, 5, stretch); Y = np.linspace(0, 1, h)[:, None]; b = S(y[0] - .12, y[0] + .1, Y) * (1 - S(y[1] - .1, y[1] + .1, Y)); return over(a, hx(col), S(.54, .62, n) * b * amount)
def ball(a, x, y, r, col, halo, k=.8): # sun or moon with its glow
    h, w = a.shape[:2]; Y, X = np.mgrid[0:h, 0:w].astype(np.float32); d = np.hypot(X - x * w, Y - y * h) / h; a = a + (hx(halo) / 255 * 200)[None, None] * (np.exp(-(d / (max(r, .03) * 5)) ** 1.2) * k)[..., None] * (1 - a / 300); return over(a, hx(col), 1 - S(r * .97, r * 1.03, d)) if r > .01 else a
def stars(a, seed, n=420, top=.75):
    h, w = a.shape[:2]; r = np.random.default_rng(seed)
    for _ in range(n): x, y = r.integers(0, w), int(r.random() ** 1.5 * top * h); q = r.random(); cv2.circle(a, (int(x), y), int(round(h / 1024 * (1 + 2 * q ** 9))), tuple(float(v) for v in hx('#f4f6ff') * (.55 + .45 * q)), -1, cv2.LINE_AA)
    return a
def aurora(a, seed):
    h, w = a.shape[:2]; X = np.arange(w) / w; Y = np.linspace(0, 1, h)[:, None]; r = np.random.default_rng(seed)
    for k, (b, amp, col, s) in enumerate(((.42, .07, '#58e6b0', .6), (.33, .09, '#62d8d8', .42), (.27, .06, '#a08cf0', .3))):
        line = b + amp * np.sin(X * 5.2 + k * 2.1) + amp * .5 * np.sin(X * 12 + k) ; ray = np.interp(X * 60, np.arange(62), r.random(62)) * .5 + .5; ray = cv2.GaussianBlur(ray[None].astype(np.float32), (0, 0), w / 220)[0]; d = line[None] - Y; m = np.where(d > 0, np.exp(-d / (.16 + .05 * ray)), np.exp(d / .012)) * ray * s; a = a + hx(col)[None, None] * m[..., None] * .8
    return a

def gulch_day(a): a = streaks(a, 3, '#ffe9c4', (.1, .5), .5); a = ball(a, .5, .47, .05, '#fffbe6', '#ffdf9a', .9); return puffs(a, 4, '#fff3d8', '#fbd3a2', '#eea982', (0, .6), 4, (.2, .42), (.03, .06))
def night(a, moon=None): a = stars(a, 2); a = streaks(a, 8, '#6f9ad0', (.25, .6), .3); return ball(a, *moon, '#fdf9e6', '#9cc4f4', .6) if moon else a
def dusk(a): a = ball(a, .6, .5, .045, '#fffbe2', '#ffd58c', .9); a = puffs(a, 5, '#ffd9a6', '#d893a4', '#93689c', (.1, .7), 8, (.1, .4), (.03, .075)); return streaks(a, 3, '#ffd8a0', (.3, .52), .55)
def fair(a): a = ball(a, .6, .16, .0, '#fff', '#fff0c0', .55); return puffs(a, 12, '#fffdf2', '#dbe6e6', '#a9c0cc', (.2, -.8), 9, (.12, .5), (.05, .12))
SKY = {
 'gulch-day': ([(0, '#e89a68'), (.3, '#f8c284'), (.55, '#ffe2ac')], gulch_day), 'gulch-night': ([(0, '#1d3f7c'), (.35, '#3a6cae'), (.6, '#7ba6d2')], night),
 'hills-day': ([(0, '#5ea6cc'), (.3, '#94c8d8'), (.6, '#e0ecd4')], fair), 'hills-night': ([(0, '#20488c'), (.35, '#4379bc'), (.6, '#93bade')], lambda a: night(a, (.7, .2, .06))),
 'hills-sunset': ([(0, '#c8607c'), (.25, '#ee8f74'), (.55, '#ffd890')], lambda a: streaks(puffs(ball(a, .46, .5, .07, '#fffbe0', '#ffd580', .9), 6, '#ffd59a', '#e88a78', '#b3607c', (0, .7), 9, (.08, .42), (.03, .08)), 3, '#ffe0a4', (.3, .55), .5)),
 'camp-dusk': ([(0, '#77669c'), (.22, '#c0829e'), (.42, '#f8b48c'), (.56, '#ffe2a2')], dusk), 'camp-dawn': ([(0, '#8f9cc4'), (.3, '#dfb4bc'), (.55, '#ffe2c0')], lambda a: streaks(a, 9, '#fff0da', (.1, .5), .6)),
 'cave-day': ([(0, '#fff6d8'), (.5, '#e6efd2')], lambda a: a), 'wood-mist': ([(0, '#a9c4b6'), (.5, '#dcebdc')], lambda a: a), 'wood-sun': ([(0, '#f2d58a'), (.5, '#fff4c8')], lambda a: a),
 'river-mist': ([(0, '#9fb8b4'), (.3, '#c8d8cc'), (.5, '#eef0dc')], lambda a: streaks(a, 4, '#f4f4e2', (.05, .45), .5)), 'river-gold': ([(0, '#8cc4c0'), (.3, '#f6dc9a'), (.5, '#fff0bc')], lambda a: streaks(a, 4, '#fff8dc', (.05, .4), .5)), 'river-night': ([(0, '#1d4080'), (.35, '#3b6fb0'), (.5, '#86b0d8')], lambda a: night(a, (.66, .17, .05))), 'river-storm': ([(0, '#22385e'), (.3, '#446690'), (.5, '#86a8c0')], lambda a: puffs(a, 21, '#7f9cbc', '#4f6c94', '#2f4870', (.1, -.7), 15, (.1, .5), (.07, .16))),
 'ice-day': ([(0, '#7fb2d4'), (.3, '#b6d6e6'), (.5, '#f2f4ec')], lambda a: streaks(a, 4, '#ffffff', (.05, .45), .6)), 'ice-night': ([(0, '#173a78'), (.3, '#2f66a4'), (.5, '#6fa8cc')], lambda a: aurora(stars(a, 3), 4)),
 'ice-fire': ([(0, '#173a78'), (.3, '#2f66a4'), (.5, '#6fa8cc')], lambda a: aurora(stars(a, 3), 4)), 'black-dusk': ([(0, '#9d8cd0'), (.5, '#ded0f4')], lambda a: a), 'black-night': ([(0, '#33529a'), (.5, '#6f94cc')], lambda a: stars(a, 5)),
 'valley-day': ([(0, '#6fa4c8'), (.25, '#f0c08c'), (.45, '#ffe6ae')], lambda a: streaks(puffs(ball(a, .42, .4, .05, '#fffbe2', '#ffdc96', .9), 8, '#fff0cc', '#f0b898', '#c08c94', (0, .6), 9, (.06, .3), (.03, .07)), 3, '#fff0c4', (.2, .44), .5)), 'valley-dusk': ([(0, '#4d4f94'), (.25, '#a46aa8'), (.45, '#f4a48c')], lambda a: streaks(puffs(a, 8, '#f4b0a0', '#8f68a8', '#5d4e90', (0, .7), 11, (.06, .34), (.03, .08)), 3, '#ffc49c', (.25, .46), .5)),
 'tree-night': ([(0, '#1f4686'), (.35, '#4278b8'), (.6, '#8fb8dc')], lambda a: night(a, (.84, .24, .055))), 'deep-day': ([(0, '#d8f8d4'), (.2, '#8cd8b0'), (.5, '#459f8a')], lambda a: a),
 'camp-night': ([(0, '#1b3a76'), (.35, '#3565a6'), (.6, '#6f9ccc')], night),
}
BEAMS = {'cave-day': [(.34, .56, .27, .7, .3, '#fff8d8'), (.4, .47, .36, .52, .25, '#fffbe6')], 'deep-day': [(.2, .27, .05, .2, .28, '#e4ffdc'), (.42, .53, .38, .6, .3, '#e4ffdc'), (.7, .75, .78, .93, .26, '#e4ffdc')], 'wood-sun': [(.3, .36, .1, .3, .2, '#fff6cc'), (.52, .6, .56, .82, .22, '#fff6cc')], 'black-dusk': [(.5, .58, .4, .6, .14, '#f0e6ff')]}
def brush(a, r=3): # the calmest of the four corners round each point: detail becomes strokes, edges stay hard
    a = a.astype(np.float32); g = a.mean(-1); k = 2 * r + 1; pick = None
    for dx, dy in ((-r, -r), (r, -r), (-r, r), (r, r)):
        M = lambda i: cv2.blur(i, (k, k), anchor=(r - dx, r - dy) if 0 <= r - dx < k and 0 <= r - dy < k else (-1, -1), borderType=cv2.BORDER_REPLICATE)
        m, v = M(a), M(g * g) - M(g) ** 2
        if pick is None: pick, best = m, v
        else: q = v < best; pick[q] = m[q]; best = np.minimum(best, v)
    return pick
def lens(a, bloom=.22): b = cv2.GaussianBlur(np.maximum(a - 190, 0), (0, 0), a.shape[0] / 38) * 1.6 + cv2.GaussianBlur(np.maximum(a - 170, 0), (0, 0), a.shape[0] / 11); return 255 - (255 - a) * (1 - np.clip(b * bloom / 255, 0, .9))
def paint(name, src, stroke=None):
    p = cv2.imread(src, cv2.IMREAD_UNCHANGED).astype(np.float32); h, w = p.shape[:2]; al = p[..., 3:] / 255; stops, more = SKY[name]; np.random.seed(1); s = more(gradient(w, h, stops)).clip(0, 255); s = brush(s, max(2, h // 190)); p = p[..., :3] * 1. * (al > 0); a = s * (1 - al) + p * al
    for x0, x1, x2, x3, k, c in BEAMS.get(name, ()): # light falling in
        m = np.zeros((h, w), np.float32); cv2.fillPoly(m, [np.int32([(x0 * w, 0), (x1 * w, 0), (x3 * w, h * .93), (x2 * w, h * .93)])], 1); m = cv2.GaussianBlur(m, (0, 0), h / 45) * k * np.linspace(1, .35, h)[:, None]; a = over(a, hx(c), m)
    r = stroke or max(1, round(h / 420)); a = brush(a, r) * .8 + a * .2; grain = noise(w, h, h / 90, 77, 3)[..., None] - .5; return lens(a * (1 + grain * .045)).clip(0, 255).astype(np.uint8), al[..., 0]
if __name__ == '__main__':
    im, al = paint(*sys.argv[1:3]); cv2.imwrite(sys.argv[3], im, [cv2.IMWRITE_WEBP_QUALITY, 88])
    if len(sys.argv) > 4: cv2.imwrite(sys.argv[4], (al * 255).astype(np.uint8))
