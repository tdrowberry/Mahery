# Every country of the story, painted in 3D by this script in Blender (free). The sky is left empty: sky.py paints it behind.
#   python places.py <place>-<light> <out.png> [width] [height] [samples]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world import *
NAME, OUT = sys.argv[1], sys.argv[2]; W_, H_, SAM = (int(x) for x in (sys.argv[3:] + ['2304', '1024', '12'][len(sys.argv) - 3:])); PLACE, TIME = NAME.split('-'); WIDE = W_ / H_; R = random.Random(7)
NIGHT = dict(sun=(.5, .5, .75), power=1.7, color='#a8ccff', amb=(.5, .74, 1.12))
def scatter(src, n, x, y, h, size, tip=.15, ok=None, power=1):
    for _ in range(n):
        p = (R.uniform(*x), lerp(y[0], y[1], R.random() ** power))
        if ok and not ok(*p): continue
        put(R.choice(src), (*p, h(*p)), R.random() * TAU, R.uniform(*size), (R.gauss(0, tip), R.gauss(0, tip)))
lib = lambda n, f, m, smooth=False: [mesh(*f(k), m, smooth, link=False) for k in range(n)]

def gulch():
    if TIME == 'day': light(sun=(-.3, .62, .8), power=3.3, color='#ffe0b0', amb=(1.05, .98, 1.1), mist='#f3b27c', glow='#ffe6b0', start=14, depth=120, low=.05)
    else: light(**{**NIGHT, 'sun': (.55, .2, .7)}, mist='#3f5f96', glow='#5f86b8', start=14, depth=130, low=.05); fire((.1, 7.2, 1.3), 420, '#ff8a30', .5)
    red = paint('#dd7c4a', '#8e4337', [(.22, (.35, .35, 5), .44, .56, '#ee9c62', '#a65543', .8), (.7, (.3, .3, 7), .55, .62, '#b85c3e', '#73352f', .7), (1.2, (2.2, 2.2, .25), .56, .66, '#f3b279', '#a8594a', .45)], .07); sand = paint('#eab077', '#a5624c', [(.22, (.7, 2.6, 1), .46, .58, '#f4c78d', '#b57458', .8), (1.6, (.4, 2.4, 1), .56, .64, '#d2895c', '#8f5243', .6)]); stone = paint('#d98a5c', '#8a4a3c', [(1.5, (1, 1, 3), .5, .6, '#eeaa76', '#a05c49', .7)], .12); sage = paint('#b6ad6a', '#6d6a4a', vary=.2, through='#8c7c3c')
    h = lambda x, y: .12 * nz(x * .25, y * .25) + .05 * nz(x, y, 4) + 1.9 * ss(4.5, 15, abs(x - 1.2 * math.sin(y * .05)) - y * .035)
    field(-70, 70, 0, 260, 240, 260, h, sand)
    bs = [butte(k, 1, 1, red, 4 + k % 3) for k in range(6)]
    for side in (-1, 1):
        for i, (x, y, r, t) in enumerate([(13, 12, 5.2, 15), (17, 24, 7, 21), (15.5, 38, 6.4, 17), (22, 55, 9, 27), (20, 80, 9, 22), (33, 115, 15, 34), (26, 165, 15, 26)]): put(bs[(i * 2 + (side > 0) * 3) % 6], (side * x + (1.5 if side > 0 else -1), y + side * 3, -1), i * 1.7 + side, (r, r, t * (1.08 if side > 0 else .94)))
    put(bs[2], (-9, 210, -2), 1, (11, 11, 17)); put(bs[5], (13, 240, -2), 2, (9, 9, 24))
    st = [rock(k, mat=stone) for k in range(6)]; clear = lambda x, y: abs(x) > 2.6 + y * .05
    scatter(st, 150, (-16, 16), (3, 60), h, (.12, .7), .3, clear, 1.5); scatter(st, 420, (-9, 9), (2, 40), h, (.02, .09), .3, None, 1.6); scatter(st, 14, (-12, 12), (7, 40), h, (.9, 1.9), .2, lambda x, y: abs(x) > 5 + y * .06)
    scatter(lib(4, lambda k: tuft(k, 40, .2, .55, .13, .012, .8), sage), 210, (-14, 14), (3, 60), h, (.5, 1.5), .1, clear, 1.5)
    return dict(at=(0, -1.5, 1.75), to=(0, 20, 2.55), lens=25, fires=[(.1, 7.2, .1)] if TIME == 'night' else ())

def grassland(h, green, n=9000, x=(-16, 16), y=(1.6, 55), size=(.6, 1.5), tall=(.16, .42), ok=None):
    scatter(lib(6, lambda k: tuft(k, 26, *tall, .16, .012), green), n, x, y, h, size, .1, ok, 1.9)
def hills():
    if TIME == 'day': light(sun=(.35, .75, .5), power=2.7, color='#fff0c8', mist='#b4cdc4', glow='#fff3c8', start=20, depth=300, low=.02); c = ('#a9c25a', '#4f7a48', '#c8d070', '#648a4a', '#7fa64e', '#3c6644')
    elif TIME == 'night': light(**NIGHT, mist='#5a86c2', glow='#8fb6e0', start=16, depth=260, low=.02); c = ('#7fa09a', '#3a6a78', '#9ab8a8', '#4a7a84', '#6a9090', '#305c70')
    else: light(sun=(-.12, 1, .17), power=4, color='#ffb566', amb=(1.05, .9, 1), mist='#f0a884', glow='#ffdf9c', start=20, depth=260, low=.02); c = ('#e0b455', '#7f6444', '#f3cd72', '#93734a', '#c08f48', '#6c5444')
    h = lambda x, y: .16 * nz(x * .2, y * .2) - .018 * y + 7 * ss(14, 85, abs(x - 6 * math.sin(y * .02)) - y * .05) + 2.4 * nz(x * .03, y * .025, 2) * ss(12, 60, y)
    gr = paint(c[0], c[1], [(.16, (1, 1.8, 1), .44, .58, c[2], c[3], .85), (1.1, (.4, 1.6, 1), .52, .62, c[4], c[5], .7)]); field(-190, 190, 0, 420, 260, 260, h, gr)
    far = paint(c[4], c[5], [(.02, (1, 1, 2), .45, .55, c[0], c[1], .8)]); mt = lambda x, y: -14 + 62 * max(0, 1 - abs(y - 560) / 210) * (.45 + .75 * (1 - abs(nz(x * .006, y * .006, 1))) ** 3 + .25 * nz(x * .02, y * .02, 5)) * (.55 + .45 * ss(0, 260, abs(x + 20))); field(-700, 700, 380, 700, 260, 60, mt, far, False, 1)
    pw = paint(c[0], c[1]); path = lambda y: 1.5 * math.sin(y * .09) * ss(3, 14, y); earth = paint(*(('#d9b98a', '#8a7258') if TIME == 'day' else ('#8fa6b4', '#48708c') if TIME == 'night' else ('#eeb884', '#97684f')), [(1.3, (1, .5, 1), .5, .6, c[2], c[3], .35)])
    P = [(path(y) + s * (.42 + .1 * nz(y * .7, s)), y, h(path(y), y) + .05) for y in [1 + 60 * (i / 90) ** 1.5 for i in range(91)] for s in (-1, 1)]; mesh(P, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(90)], earth, True)
    b = paint(c[0], c[3], vary=.16, through=c[4]); grassland(h, b, 15000, (-20, 20), (1.2, 60), (.7, 1.9), ok=lambda x, y: abs(x - path(y)) > .55)
    nd = paint(*(('#6f9648', '#2f5a42') if TIME == 'day' else ('#5f8890', '#2b566a') if TIME == 'night' else ('#a98a4a', '#5c4c42')), vary=.18, through=c[5]); bk = paint('#8a6a4c', '#4a3a34'); ps = lib(4, lambda k: pine(k, 8 + k, 2.2, .7), nd); tr = mesh(*tube([(0, 0, -.5), (0, 0, 4)], [.2, .1], 8), bk, link=False)
    for _ in range(260):
        y = R.uniform(13, 210); s = R.choice((-1, 1)); x = s * (7 + y * .17 + abs(R.gauss(0, 9 + y * .2))); z = h(x, y) - .2; q = R.uniform(.6, 1.15); put(R.choice(ps), (x, y, z), R.random() * 6, q); put(tr, (x, y, z), 0, q)
    return dict(at=(0, -1.6, 1.9), to=(0, 20, 1.95), lens=26)

def camp():
    if TIME == 'dusk': light(sun=(.28, 1, .22), power=3.6, color='#ffc07a', amb=(1, .92, 1.1), mist='#e0a8a4', glow='#ffdf9e', start=18, depth=170, low=.03); g = ('#a6b45c', '#586a4a', '#c6c470', '#6a774c', '#86984e', '#4a5e48')
    elif TIME == 'dawn': light(sun=(-.5, .9, .3), power=3.4, color='#ffd8b0', amb=(1.02, .95, 1.08), mist='#ecc4b8', glow='#ffe8c4', start=8, depth=70, low=.06); g = ('#b9b070', '#6e6e58', '#d2c184', '#807b5e', '#96985e', '#5c6450')
    else: light(**{**NIGHT, 'sun': (-.4, .3, .8)}, mist='#35588e', glow='#5a84b8', start=16, depth=120, low=.03); g = ('#7d8a6a', '#3a5a5c', '#948f66', '#48686a', '#667a62', '#30505a'); fire((0, 9.5, 1.6), 1500, '#ff8c34', .6)
    h = lambda x, y: .1 * nz(x * .3, y * .3) * ss(3, 8, abs(x)) + 1.2 * nz(x * .03, y * .03, 3) * ss(25, 80, y)
    earth = ('#d9b283', '#7c5c4a') if TIME != 'night' else ('#c99a6c', '#4e5266'); gr = paint(*earth, [(.13, (1, 1.6, 1), .36, .5, g[0], g[1], .0 if TIME == 'night' else .95), (1.2, (.4, 1.8, 1), .52, .62, g[2] if TIME != 'night' else '#dcb07c', g[3] if TIME != 'night' else '#5c5c6c', .6)]); field(-120, 120, 0, 320, 220, 220, h, gr)
    hide = paint('#eccfa2', '#8f6c60', [(.8, (1, 1, .22), .5, .6, '#f8e2ba', '#a37d6a', .6, 'object'), (2.2, (1, 1, .5), .6, .68, '#c9a071', '#785850', .55, 'object')], .06); dark = paint('#4a2f2a', '#33232b'); pole = paint('#a87c54', '#5a4038'); band = paint('#b9503a', '#6f3034', vary=.1)
    spots = [(-7.6, 11, 5.6, 2.9), (7.9, 11.5, 5.9, 3.0), (-9.8, 20, 5.2, 2.6), (10.6, 21, 5.4, 2.7), (-6.6, 31, 5.2, 2.6), (6.2, 33, 5.0, 2.6), (-1.0, 44, 5.0, 2.5), (-17, 32, 5.4, 2.7), (18, 34, 5.4, 2.7), (12, 50, 5, 2.5), (-12, 52, 5, 2.5)]
    for k, (x, y, t, r) in enumerate(spots): V, F, M = tent(k, t, r, math.atan2(4 - y, -x * .9)); o = mesh(V, F, [hide, dark, pole, band], False, M); o.location = (x, y, h(x, y))
    far = paint('#8c8a78' if TIME != 'night' else '#56789a', '#6a6478' if TIME != 'night' else '#375a86', [(.03, (1, 1, 2), .45, .55, '#a89c80' if TIME != 'night' else '#6788a8', '#7c7084' if TIME != 'night' else '#43689a', .8)]); field(-260, 260, 130, 330, 200, 50, lambda x, y: -3 + 30 * max(0, 1 - abs(y - 230) / 95) * (.5 + .6 * nz(x * .013, y * .01, 7) + .15 * nz(x * .05, y * .05)), far, False, 1)
    if TIME != 'night': grassland(h, paint(g[0], g[3], vary=.16, through=g[4]), 9000, (-16, 16), (1.5, 50), (.4, 1.0), ok=lambda x, y: abs(x) > 1.1 + .6 * nz(y * .4) + y * .02)
    else: grassland(h, paint(g[0], g[3], vary=.16, through=g[4]), 2600, (-16, 16), (3, 50), (.4, 1.0), ok=lambda x, y: abs(x) > 4.6)
    st = [rock(k, mat=paint('#cdb69a', '#6f6060', vary=.1)) for k in range(4)]
    if TIME in ('night', 'dawn'):
        for i in range(13): a = i / 13 * TAU; put(st[i % 4], (math.cos(a) * 1.0, 9.5 + math.sin(a) * 1.0, .05), a, R.uniform(.17, .25))
        lg = paint('#8a5f44', '#3c2a2a')
        for i in range(7): a = i * .9; d = Vector((math.cos(a), math.sin(a), 0)); mesh(*tube([Vector((0, 9.5, .6)) - d * .05, Vector((0, 9.5, .06)) + d * .75], [.07, .09], 9), lg, True)
    scatter(st, 60, (-12, 12), (4, 40), h, (.05, .25), .2, lambda x, y: abs(x) > 3)
    return dict(at=(0, -1.5, 1.75), to=(0, 20, 2.35), lens=26, fires=[(0, 9.5, .12)] if TIME == 'night' else ())
PLACE_FIRE = TIME == 'fire'
def hearth(p, k=1): # stones and logs for a fire
    lg, sn = paint('#8a5f44', '#3c2a2a'), [rock(q, mat=paint('#cdb69a', '#6f6060', vary=.1)) for q in range(4)]; p = Vector(p)
    for i in range(11): a = i / 11 * TAU; put(sn[i % 4], p + Vector((math.cos(a) * .62 * k, math.sin(a) * .62 * k, 0)), a, R.uniform(.11, .17) * k)
    for i in range(7): a = i * .9; d = Vector((math.cos(a), math.sin(a), 0)) * k; mesh(*tube([p + Vector((0, 0, .36 * k)) - d * .05, p + d * .5 + Vector((0, 0, .03))], [.05 * k, .06 * k], 9), lg, True)

def web(c, r, k, n=11, rings=8, turn=0): # a spider's web: threads from the middle and a sagging spiral
    q = random.Random(k); a0 = [i / n * TAU + q.uniform(-.13, .13) for i in range(n)]; rr = [r * q.uniform(.75, 1.25) for _ in a0]; X = Vector((math.cos(turn), math.sin(turn), 0)); Z = Vector((0, 0, 1)); at = lambda a, d: Vector(c) + X * math.cos(a) * d + Z * math.sin(a) * d; out = [tube([at(a, 0), at(a, d)], [.007, .007], 4) for a, d in zip(a0, rr)]
    for j in range(1, rings): u = (j / rings) ** 1.1; out += [tube([at(a0[i], rr[i] * u), at((a0[i] + a0[(i + 1) % n] + (TAU if i == n - 1 else 0)) / 2, (rr[i] + rr[(i + 1) % n]) / 2 * u * .86), at(a0[(i + 1) % n], rr[(i + 1) % n] * u)], [.005] * 3, 4) for i in range(n) if q.random() > .08]
    return out
def wood():
    sunny = TIME == 'sun'
    if sunny: light(sun=(.02, 1, .5), power=4, color='#ffe09a', amb=(1.1, 1, .9), mist='#f0d48c', glow='#fff6cc', start=7, depth=34, low=.05); c = ('#b0905c', '#6b5040', '#c8a86c', '#806048', '#c4b45c', '#7a7440')
    else: light(sun=(.1, 1, .7), power=2.2, color='#e4f4e0', amb=(.95, 1.12, 1.1), mist='#b4cdbd', glow='#e4f2de', start=7, depth=32, low=.05); c = ('#8a9484', '#4c5f5a', '#a2ac94', '#5a6e64', '#93a67a', '#4c6a58')
    trees_(c, paint('#a5ac62' if sunny else '#8ca684', '#5f6238' if sunny else '#4a6c5c', [(.4, (1, 1.5, 1), .44, .58, '#d0b868' if sunny else '#a4b898', '#7c7042' if sunny else '#587a68', .8), (3, (.4, 1.6, 1), .5, .62, c[2], c[3], .6)]), paint(c[4], c[5], vary=.2, through=c[5]))
    silk = flat('#fffbea' if sunny else '#f2faf4', 1); W = []
    for k, (x, y, z, r, t) in enumerate([(-4.1, 7.6, 2.7, 1.7, .5), (4.4, 8.5, 3.1, 1.9, -.5), (-2.9, 13, 4.6, 2.0, .2), (3.2, 15, 4.9, 2.2, -.2), (.3, 20, 6.8, 2.6, 0), (-6, 16, 3, 2, .4), (6.4, 14, 2.2, 1.7, -.4)]): W += web((x, y, z), r, k, turn=t)
    many(W, silk); return dict(at=(0, -1.5, 1.7), to=(0, 20, 3.1), lens=25)
def trees_(c, ground, grass, n=120, gap=3.4, twist=1.25):
    h = lambda x, y: .22 * nz(x * .2, y * .2) + .1 * nz(x * .9, y * .9) + .05 * max(0, abs(x) - 3)
    field(-60, 60, 0, 130, 200, 200, h, ground); bark = paint(c[0], c[1], [(3, (1, 1, .16), .46, .56, c[2], c[3], .8, 'object'), (5, (1, 1, .12), .58, .64, c[1], c[1], .55, 'object'), (.8, (1, 1, 1), .56, .64, c[4], c[5], .6, 'object')], .1)
    ts = [many(tree(k, 11 + k, .42 + .07 * k, twist, 7, 3, 6), bark, True, link=False) for k in range(5)]; big = [(-5.0, 6.2, 1.5), (5.3, 6.8, 1.6), (-7.5, 11, 1.5), (7.2, 12.5, 1.4), (-4.4, 15, 1.1), (4.7, 17.5, 1.15)]
    for i, (x, y, s) in enumerate(big): put(ts[i % 5], (x, y, h(x, y)), i * 2.1, s)
    for _ in range(n):
        y = R.uniform(14, 78); x = R.choice((-1, 1)) * (gap + y * .03 + abs(R.gauss(0, 9 + y * .25))); put(ts[R.randrange(5)], (x, y, h(x, y)), R.random() * 6, R.uniform(.75, 1.2))
    for i in range(6): y = 44 + i * 6; x = R.uniform(-5, 5); put(ts[i % 5], (x, y, 0), i, 1)
    scatter(lib(5, lambda k: tuft(k, 26, .14, .5, .15, .012), grass), 2600, (-15, 15), (1.5, 45), h, (.5, 1.3), .1, lambda x, y: abs(x) > 1.2 + .9 * nz(y * .5, x * .3) + y * .01, 1.7)
    st = [rock(k, mat=paint(c[2], c[3], top=(c[4], c[5], .55), vary=.1)) for k in range(5)]; scatter(st, 70, (-12, 12), (3, 40), h, (.1, .55), .2, lambda x, y: abs(x) > 2.4, 1.4)
    for i in range(16): # roots that run over the path
        x = R.choice((-1, 1)) * R.uniform(1.2, 5); y = R.uniform(3, 16); a = R.uniform(-.6, .6) + (math.pi if x > 0 else 0); mesh(*tube([(x + math.cos(a) * u * 2.6, y + math.sin(a) * u * 2.6, h(x + math.cos(a) * u * 2.6, y + math.sin(a) * u * 2.6) + .09 * math.sin(u * 9 + i) * (1 - u)) for u in [j / 11 for j in range(12)]], [.12 * (1 - j / 12) + .015 for j in range(12)], 8), bark, True)
def black():
    if TIME == 'dusk': light(sun=(.1, 1, .8), power=2.3, color='#e8dcff', amb=(1.02, .98, 1.2), mist='#b3a2dc', glow='#e6daf8', start=8, depth=36, low=.05); c = ('#7c7090', '#473f68', '#958aa6', '#584f7c', '#8c86a8', '#544c7c'); g = ('#8f86a8', '#544c78', '#a89cc0', '#645a8c')
    else: light(**{**NIGHT, 'power': 1.3}, mist='#4a70b0', glow='#7aa0d4', start=8, depth=40, low=.05); c = ('#6f7a98', '#3c4a78', '#8490a8', '#48588a', '#6c84a0', '#3e5684'); g = ('#7c88a0', '#3e5080', '#8f9ab0', '#4a5e90'); fire((.1, 7.4, 1.4), 760, '#ff8a30', .5)
    trees_(c, paint(g[0], g[1], [(.4, (1, 1.5, 1), .44, .58, g[2], g[3], .8), (3, (.4, 1.6, 1), .52, .62, c[2], c[3], .5)]), paint(c[4], c[5], vary=.2), 130, 3.2, 1.7)
    return dict(at=(0, -1.5, 1.7), to=(0, 20, 3.0), lens=25, fires=[(.1, 7.4, .05)] if TIME == 'night' else ())
def river():
    sky = {'mist': ('#eef0dc', '#9fb8b4'), 'gold': ('#fff0bc', '#8cc4c0'), 'night': ('#86b0d8', '#1d4080'), 'storm': ('#86a8c0', '#22385e')}[TIME]
    if TIME == 'mist': light(sun=(.3, .9, .6), power=2.4, color='#f6f0d4', amb=(1, 1.08, 1.05), mist='#c4d4c6', glow='#f2f2dc', start=9, depth=52, low=.06, sky=sky); c = ('#9aa67c', '#566a58', '#b4b88c', '#687c64', '#a4b070', '#5c7458'); deep = '#3f6660'
    elif TIME == 'gold': light(sun=(-.35, .9, .5), power=4, color='#ffdc8c', amb=(1.08, 1, .9), mist='#f0dc94', glow='#fff4c4', start=10, depth=70, low=.06, sky=sky); c = ('#c8bc58', '#6e7840', '#e0cc6c', '#86884a', '#c4c04c', '#6c8040'); deep = '#3c8078'
    elif TIME == 'night': light(**NIGHT, mist='#5682ba', glow='#90b6de', start=10, depth=70, low=.05, sky=sky); c = ('#7c98a0', '#36607c', '#90aab0', '#44708a', '#7098a0', '#346480'); deep = '#1c4a72'; fire((.6, 6.2, 1.2), 420, '#ff8a30', .5)
    else: light(sun=(.3, .7, .8), power=1.5, color='#b4d0f0', amb=(.62, .8, .98), mist='#6a889e', glow='#90b0c8', start=10, depth=60, low=.05, sky=sky); c = ('#7e9aa0', '#40647c', '#94aeb4', '#4e7488', '#7a9c9a', '#3c6878'); deep = '#20486a'
    shore = lambda x, y: (y - 8.6 - 2.6 * nz(x * .22, 3) - 1.1 * nz(x * .8, 7) - .035 * x * x)
    def h(x, y): near = -ss(-3.5, .8, shore(x, y)) * .95 + .42 + .1 * nz(x * .6, y * .6); side = 2.1 * ss(7.5, 17, abs(x - 1.5 * math.sin(y * .06)) + .9 * nz(y * .2, x * .1)); far = 1.6 * ss(62, 74, y + 5 * nz(x * .05, 2)); return max(near, -.55 + side + .12 * nz(x * .5, y * .5), -.55 + far) if y > 6 else near + max(0, side - .6)
    field(-90, 90, 0, 190, 260, 240, h, paint(c[0], c[1], [(.5, (1, 1.6, 1), .44, .58, c[2], c[3], .8), (2, (.4, 1.6, 1), .54, .62, '#cbb58c' if TIME in ('mist', 'gold') else c[2], c[3], .6)])); mesh([(-200, 2, -.12), (200, 2, -.12), (200, 400, -.12), (-200, 400, -.12)], [(0, 1, 2, 3)], water(deep, .035 if TIME != 'storm' else .09, .74))
    bark = paint(*{'mist': ('#8a8674', '#4e5450'), 'gold': ('#a8845a', '#5c4a3a')}.get(TIME, ('#6f8290', '#34506c')), [(3, (1, 1, .16), .48, .58, c[2], c[3], .7, 'object')], .1); lf = paint(c[4], c[5], vary=.2, through=c[4]); bare = TIME in ('mist', 'storm', 'night')
    ts = [many(tree(k + 9, 9 + k, .3 + .05 * k, 1.1, 8, 3, 6), bark, True, link=False) for k in range(4)]; cr = [mesh(*leaves(k, 3.1, 1500, .3), lf, link=False) for k in range(3)]
    spots = [(-8.4, 12, 1.1), (9.2, 11, 1.15), (-10.5, 20, 1), (11.5, 24, 1.1), (-13, 33, 1.1), (13, 40, 1.1)] + [(R.choice((-1, 1)) * R.uniform(13, 42), R.uniform(24, 80), R.uniform(.8, 1.3)) for _ in range(60)] + [(R.uniform(-40, 40), R.uniform(74, 92), R.uniform(.8, 1.3)) for _ in range(40)]
    for i, (x, y, s) in enumerate(spots):
        z = h(x, y) - .1; put(ts[i % 4], (x, y, z), i * 1.7, s)
        if not bare or i % 3 == 0 and i > 5: put(cr[i % 3], (x, y, z + 8.6 * s), i, s * 1.15); put(cr[(i + 1) % 3], (x + 1.8 * s, y, z + 6.8 * s), i + 2, s * .8)
    reed = lib(5, lambda k: tuft(k, 24, .5, 1.5, .22, .014, .28), paint(c[4], c[5], vary=.18, through=c[5])); scatter(reed, 900, (-22, 22), (7, 70), lambda x, y: max(h(x, y), -.2), (.6, 1.25), .06, lambda x, y: abs(x) > 4.5 + .03 * y and -.4 < h(x, y) < .5)
    grassland(h, paint(c[2], c[3], vary=.16, through=c[5]), 3600, (-14, 14), (1.4, 13), (.4, 1.0), ok=lambda x, y: h(x, y) > .12 and abs(x) > 2.2 + 3 * nz(y * .45, x * .3))
    st = [rock(k, mat=paint('#c4bca4' if TIME in ('mist', 'gold') else '#8ea4b4', '#6e7468' if TIME in ('mist', 'gold') else '#456684', vary=.1)) for k in range(5)]; scatter(st, 130, (-14, 14), (3.5, 14), h, (.06, .4), .2, lambda x, y: -.35 < h(x, y) < .5); scatter(st, 30, (-7, 7), (10, 32), lambda x, y: -.2, (.2, .55), .2, lambda x, y: abs(x) > 3)
    return dict(at=(0, -1.5, 1.75), to=(0, 20, 1.95), lens=26, fires=[(.6, 6.2, .35)] if TIME == 'night' else ())
def ice():
    if TIME == 'day': light(sun=(.6, .6, .42), power=2.1, color='#fff2dc', amb=(1, 1, 1), mist='#d4e4ea', glow='#fbf6e8', start=25, depth=420, low=.012, sky=('#f2f4ec', '#7fb2d4')); c = ('#f4f6f4', '#a9c8de', '#ffffff', '#bcd8e8', '#dcebf2', '#94b8d4'); rk = ('#9aa6b4', '#60789a')
    else: light(**{**NIGHT, 'power': 1.1, 'amb': (.62, .8, 1.02)}, mist='#6a98b8', glow='#86c0d8', start=25, depth=420, low=.012, sky=('#6fa8cc', '#173a78')); c = ('#b8d4e6', '#7ba4cc', '#cce4ee', '#8cb6d8', '#a0c4dc', '#6890bc'); rk = ('#6c88a8', '#3c608e'); fire((.2, 7.0, 1.3), 420, '#ff8a30', .5) if PLACE_FIRE else None
    h = lambda x, y: .10 * nz(x * .22, y * .5) + .5 * ss(3, 14, abs(x)) * (.5 + nz(x * .12, y * .2, 4)) + .05 * nz(x * .9, y * 2.2)
    field(-300, 300, 0, 620, 300, 300, h, paint(c[0], c[1], [(.25, (.5, 2.6, 1), .46, .56, c[2], c[3], .85), (.9, (.3, 2.8, 1), .55, .63, c[4], c[5], .8)]), ease=2.2); mesh([(-9, 7.5, .02), (9, 7.5, .02), (16, 60, .02), (-12, 60, .02)], [(0, 1, 2, 3)], water('#7fb4d0' if TIME == 'day' else '#3a78ac', .02, .5, ice=1))
    R2 = random.Random(3); pk = [(x + R2.uniform(-25, 25), 360 + R2.uniform(-50, 90), R2.uniform(38, 92) * (.5 + .6 * ss(0, 200, abs(x)))) for x in range(-420, 421, 46)]
    def mt(x, y):
        z = -6
        for a, b, t in pk: d = math.hypot(x - a, (y - b) * .9); z = max(z, t * (1 - d / (t * 1.35)) + 9 * (1 - abs(nz(x * .035, y * .035, a))) + 4 * nz(x * .11, y * .11) - 9)
        return z
    field(-460, 460, 260, 500, 330, 90, mt, paint(*rk, [(.05, (1, 1, 2), .5, .6, c[4], c[5], .5)], top=(c[0], c[1], .42)), False, 1)
    st = [rock(k, mat=paint('#8f9cae' if TIME == 'day' else '#5f7ea4', '#5a7296' if TIME == 'day' else '#3a5f92', top=(c[0], c[1], .35))) for k in range(5)]; scatter(st, 46, (-26, 26), (5, 70), lambda x, y: h(x, y) - .05, (.25, 1.3), .1, lambda x, y: abs(x) > 4.5 + y * .09)
    sh = [rock(k + 9, mat=paint('#d6ecf4' if TIME == 'day' else '#9cc8e2', '#7fb0d4' if TIME == 'day' else '#5a8cc0', vary=.06)) for k in range(4)]
    for i in range(26): y = R.uniform(9, 90); x = R.choice((-1, 1)) * (5 + y * .08 + abs(R.gauss(0, 8))); put(sh[i % 4], (x, y, h(x, y)), R.random() * 6, (R.uniform(.3, .9), R.uniform(.3, .8), R.uniform(.6, 2.2)), (R.gauss(0, .35), R.gauss(0, .35)))
    return dict(at=(0, -1.5, 1.8), to=(0, 20, 2.3), lens=26, fires=[(.2, 7.0, .05)] if PLACE_FIRE else ())
def valley(): # from the edge of the cliff, the whole valley and the chief's camp far down in it
    if TIME == 'day': light(sun=(-.2, 1, .28), power=3.6, color='#ffd69a', amb=(1.05, .96, 1.06), mist='#eebd98', glow='#ffe6b0', start=60, depth=900, low=.008); c = ('#bcb45c', '#6c7450', '#d6c470', '#84845a', '#98a456', '#566a50'); rk = ('#d8a074', '#8a5c54')
    else: light(sun=(.3, 1, .2), power=2.2, color='#ffb4a0', amb=(.98, .88, 1.25), mist='#a878b0', glow='#f0a8a0', start=60, depth=900, low=.008); c = ('#8c80a0', '#514c80', '#a892a8', '#645a8c', '#7c7898', '#48487c'); rk = ('#a07c9c', '#5a4a80')
    low = lambda x, y: -34 + 2 * nz(x * .03, y * .03) + 40 * ss(60, 190, abs(x - 30 * math.sin(y * .008)) + 18 * nz(x * .02, y * .02, 4)) + 60 * ss(430, 620, y) * (.5 + .7 * abs(nz(x * .008, y * .008)))
    field(-420, 420, 20, 760, 280, 240, low, paint(c[0], c[1], [(.03, (1, 1.4, 2), .44, .56, c[2], c[3], .85), (.1, (.6, 1.6, 2), .54, .62, c[4], c[5], .8)]), True, 1.5)
    R3 = random.Random(2); riv = [(14 * math.sin(y * .022) + 8, y, low(14 * math.sin(y * .022) + 8, y) + .6) for y in range(60, 430, 6)]; mesh([(x + s * (2.6 + y * .008), y, z) for x, y, z in riv for s in (-1, 1)], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(riv) - 1)], flat('#ffe9b4' if TIME == 'day' else '#e8b0b8', .95))
    hide = paint('#f2d6aa', '#9c7868'); dk = paint('#4a2f2a', '#3a2830'); pole = paint('#a87c54', '#5a4038'); band = paint('#b9503a', '#6f3034'); tv = [mesh(V, F, [hide, dk, pole, band], False, M, link=False) for V, F, M in (tent(k, 5.4, 2.8) for k in range(3))]
    for i in range(44): a = R3.random() * TAU; d = R3.uniform(3, 30); x, y = 34 + math.cos(a) * d, 150 + math.sin(a) * d * 1.3; put(tv[i % 3], (x, y, low(x, y)), R3.random(), 1.7)
    nd = paint(c[4], c[5], vary=.2); ps = lib(3, lambda k: pine(k, 9, 2.4, .6, 12), nd)
    for _ in range(900): x, y = R3.uniform(-230, 230), R3.uniform(40, 420); (abs(x - 14 * math.sin(y * .022) - 8) > 9 and math.hypot(x - 34, (y - 150) / 1.3) > 34 and nz(x * .02, y * .02, 8) > -.02) and put(ps[_ % 3], (x, y, low(x, y) - .3), R3.random() * 6, R3.uniform(.7, 1.3))
    h = lambda x, y: .1 * nz(x * .5, y * .5) + .25 * ss(3, 9, abs(x)) - 30 * ss(0, 1.6, y - 7.6 - .9 * nz(x * .5, 2) - .05 * abs(x)); field(-26, 26, 0, 13, 200, 120, h, paint(*rk, [(.6, (1, 1.6, 3), .44, .56, '#ecb98a' if TIME == 'day' else '#b48cac', '#a06c5e' if TIME == 'day' else '#68548c', .8), (.5, (1, 1, 1), .56, .64, c[0], c[1], .7)]), True, 1)
    bm = paint(*rk, [(.5, (.5, .5, 5), .44, .56, '#ecb98a' if TIME == 'day' else '#b48cac', '#a06c5e' if TIME == 'day' else '#68548c', .8)], top=(c[0], c[1], .7)); put(butte(3, 1, 1, bm), (-36, 36, -40), 1, (13, 13, 44)); put(butte(1, 1, 1, bm), (-48, 62, -40), 3, (15, 15, 50)); put(butte(4, 1, 1, bm), (50, 52, -40), 2, (15, 15, 41)); put(butte(2, 1, 1, bm), (72, 84, -40), 4, (19, 19, 52))
    grassland(lambda x, y: h(x, y), paint(c[0], c[3], vary=.16, through=c[4]), 1500, (-14, 14), (1.4, 7), (.4, 1.0), ok=lambda x, y: abs(x) > 1.8 + 1.5 * nz(y * .6, x * .4)); st = [rock(k, mat=bm) for k in range(4)]; scatter(st, 40, (-12, 12), (3, 7.4), h, (.08, .5), .2, lambda x, y: abs(x) > 2.5)
    for x, y, s in ((-9, 5.5, 1), (11, 6.5, .9)): put(ps[0], (x, y, 0), x, s * .55)
    return dict(at=(0, -1.5, 1.8), to=(0, 20, .5), lens=25)
def tree_():
    light(**NIGHT, mist='#5884be', glow='#90b6de', start=14, depth=110, low=.03); fire((0, 6.6, 1.4), 760, '#ff8a30', .5); c = ('#7e9c90', '#386478', '#98b4a0', '#487688', '#6c9088', '#305c74'); h = lambda x, y: .14 * nz(x * .25, y * .25) + .5 * math.exp(-((x + .4) ** 2 + (y - 12) ** 2) / 10) + .8 * nz(x * .04, y * .04, 2) * ss(15, 50, y)
    field(-90, 90, 0, 220, 220, 220, h, paint(c[0], c[1], [(.25, (1, 1.8, 1), .44, .58, c[2], c[3], .85), (1.1, (.4, 1.6, 1), .52, .62, c[4], c[5], .7)])); bark = paint('#a08a78', '#4a5674', [(1.6, (1, 1, .16), .46, .56, '#b89c80', '#5a6680', .8, 'object'), (2.6, (1, 1, .12), .57, .64, '#705c5c', '#36466a', .7, 'object')]); lf = paint('#7ca08a', '#2f5c70', vary=.25, through='#4c7c80')
    o = many(tree(31, 9, 1.25, .9, 11, 3, 8), bark, True); o.location = (-.4, 12, 0); cr = [mesh(*leaves(k, 3.4, 3200, .24), lf, link=False) for k in range(3)]
    for i, (x, y, z, s) in enumerate([(-5.5, 12, 7.2, 1), (4.8, 12, 7.4, 1.05), (-1, 13, 9.6, 1.3), (-9.5, 13, 7.6, 1.0), (9, 13, 7.8, 1.0), (-3, 10, 8.2, .9), (3, 10, 8.4, .9), (-12.5, 14, 6.7, .8), (12.6, 14, 6.9, .8)]): put(cr[i % 3], (x, y, z), i, s)
    far = [many(tree(k, 8, .3, 1, 5, 2), bark, True, link=False) for k in range(2)]
    for _ in range(60): y = R.uniform(34, 130); x = R.choice((-1, 1)) * R.uniform(4, 60); put(far[_ % 2], (x, y, h(x, y)), _, 1); put(cr[_ % 3], (x, y, h(x, y) + 7), _, R.uniform(.9, 1.4))
    grassland(h, paint(c[2], c[3], vary=.16, through=c[4]), 8500, (-18, 18), (1.3, 50), (.45, 1.2), ok=lambda x, y: math.hypot(x, y - 6.6) > 1.5 and math.hypot(x + .4, y - 12) > 2); return dict(at=(0, -1.5, 1.75), to=(0, 20, 3.2), lens=25, fires=[(0, 6.6, .05)])
def cave():
    light(sun=(-.15, .5, 1), power=4.4, color='#fff4cc', amb=(.95, 1.05, 1.1), mist='#8fb0ac', glow='#dcecd0', start=9, depth=46, low=.03); m = paint('#a4b0a4', '#4e6c74', [(.5, (.6, .6, 3), .44, .56, '#bcc4b0', '#5e7e84', .8), (1.6, (.6, .6, 3), .56, .63, '#84948c', '#40606c', .7)]); gr = paint('#b4b49c', '#5a767a', [(.6, (1, 1.6, 1), .46, .58, '#ccc8a8', '#6c888a', .8)])
    h = lambda x, y: .15 * nz(x * .4, y * .4) + 1.5 * ss(4.5, 9, abs(x)); field(-20, 20, 0, 60, 120, 140, h, gr); V = []; n, q = 120, 110
    for j in range(q):
        y = -4 + j / (q - 1) * 40
        for i in range(n):
            a = math.pi * (i / (n - 1)) * 1.1 - .05 * math.pi; r = 1 + .22 * noise.cell(Vector((math.cos(a) * 3 + 9, math.sin(a) * 3, y * .45))) + .1 * noise.cell(Vector((math.cos(a) * 7 + 9, math.sin(a) * 7, y))) + .2 * nz(math.cos(a) * 2, math.sin(a) * 2, y * .2); V.append((math.cos(a) * 9.4 * r, y, math.sin(a) * 8.4 * r - .4))
    hole = lambda p: math.hypot(p[0] + .6, (p[1] - 13.5) * .8) < 3.6 + .9 * nz(p[0], p[1], 3) and p[2] > 5; mesh(V, [f for f in ((j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(q - 1) for i in range(n - 1)) if not hole(V[f[0]])], m, False); b = blob((0, 36, 3), (16, 4, 12), 60, 3, .3); mesh(*b, m)
    st = [rock(k, mat=m) for k in range(5)]; scatter(st, 90, (-9, 9), (3, 30), h, (.1, .9), .2, lambda x, y: abs(x) > 2.8)
    vine = lib(3, lambda k: tuft(k, 30, .3, .9, .2, .012, .5), paint('#9cb46c', '#4a7464', vary=.2, through='#7c9c4c')); scatter(vine, 120, (-4, 3), (8, 16), h, (.4, .9), .1); return dict(at=(0, -1.5, 1.7), to=(0, 20, 3.4), lens=25)
def deep(): # the bottom of the river
    light(sun=(.15, .5, 1), power=2.6, color='#d8ffd8', amb=(.9, 1.1, 1.05), mist='#3f9c88', glow='#a8e4c0', start=4, depth=17, low=.0); h = lambda x, y: .25 * nz(x * .3, y * .3) + .08 * nz(x, y * 2) + .3 * ss(4, 9, abs(x)); field(-50, 50, 0, 90, 200, 200, h, paint('#a4bc84', '#356e64', [(.9, (.5, 2.2, 1), .48, .56, '#c4d498', '#478072', .8)])); wd = paint('#86a884', '#2f6460', vary=.3, through='#4c9c74'); st = [rock(k, mat=paint('#8cac90', '#34686a', vary=.15, top=('#a0c488', '#3c7c68', .5))) for k in range(5)]
    scatter(st, 130, (-12, 12), (2.5, 40), h, (.12, 1.0), .2, lambda x, y: abs(x) > 1.6 + y * .05); w = lib(4, lambda k: tuft(k, 15, 1.0, 2.1, .2, .035, .12), wd)
    scatter(w, 210, (-13, 13), (3, 40), h, (.7, 1.9), .08, lambda x, y: abs(x) > 2.2 + y * .05)
    bt = paint('#a08058', '#4c5c50', [(2, (1, 1, 1), .5, .6, '#8ca070', '#3c6c5c', .7, 'object')]); lace = paint('#d0c89c', '#6c8c74')
    for i in range(20): # everyone who tried to cross
        y = 3.6 + (i // 2) * 2.1 + R.uniform(-.4, .4); x = (-1 if i % 2 else 1) * (1.5 + R.uniform(0, 1.9) + y * .06); o = many([(*tube([(0, 0, .1), (0, -.01, .25), (0, -.03, .5), (.0, -.03, .62)], [.15, .14, .17, .19], 18), 0), (*blob((0, .17, .1), (.14, .3, .13), 18, i, .04), 0), (*tube([(0, .12, .02), (0, .16, -.01)], [.17, .2], 16), 0), *[(*tube([(-.08, .13 - j * .035, .2 + j * .09), (.08, .13 - j * .035, .22 + j * .09)], [.014, .014], 5), 1) for j in range(4)]], [bt, lace], True); o.location = (x, y, h(x, y) + .04); o.rotation_euler = (R.gauss(0, .14), R.gauss(0, .2), R.uniform(-1, 1) + math.pi); o.scale = (1.35,) * 3
    return dict(at=(0, -1.2, 1.1), to=(0, 20, 2.4), lens=25)

c = globals()[PLACE if PLACE != 'tree' else 'tree_'](); c['horizon'] = float(os.environ.get('HORIZON', 0)) or None # a battle looks down a little, for more ground to stand on
[hearth(f) for f in c.get('fires', ()) if PLACE != 'camp']; shoot(OUT, W_, H_, SAM, **c)
