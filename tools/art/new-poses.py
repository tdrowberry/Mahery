# New drawings for the fights: a wounded stance, a braced guard and a roar of victory for every fighter on two legs, coils or
# eight. Each takes the body of one painted drawing and the legs of another, joined at the belt, so they are in
# the same hand as the rest. They go below the others in the same sheet, and are named hurt, guard and win.
#   python3 tools/art/new-poses.py && node tools/art/new-links.mjs
#   (once, after `npm run art`, loincloth.py, old-chief.py and fight-legs.py)
#   LOOK=/tmp/x.jpg python3 tools/art/new-poses.py     only makes a picture of them
import os, json, sys
from multiprocessing import Pool
import cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); D = ROOT + '/tools/art/painted/fights/fighters/'; F = ROOT + '/src/data/fighterAtlas.json'
# The middle of the belt from the point a fighter stands on, right and up, and how far it slopes down to the right.
HERO = ('cast', 1), ('sweep', 1), ('bite', 2), ('idle', 0)
WAIST = {
    'bear': [(-10, 281, 13), (0, 226, -1), (10, 285, 10), (0, 280, 6)], 'moose': [(-18, 256, 7), (-12, 199, -2), (25, 258, 8), (-15, 273, 5)],
    'boar': [(-8, 281, 9), (-22, 226, 3), (25, 283, 12), (-5, 285, 2)], 'wolf': [(20, 274, 10), (15, 228, 5), (88, 279, 20), (12, 277, 9)],
    'elk': [(-12, 245, 6), (-20, 199, 2), (22, 240, 13), (-15, 244, 4)], 'mountainLion': [(8, 284, 8), (-5, 212, 2), (58, 284, 14), (5, 291, 7)],
    'bobcat': [(2, 277, 14), (-20, 243, 15), (30, 274, 16), (-8, 294, 3)], 'buffalo': [(0, 271, 8), (-22, 216, 3), (30, 272, 17), (4, 271, 5)],
    'eagle': [(-12, 262, 9), (0, 211, 3), (40, 260, 12), (-2, 271, 5)], 'platypus': [(-10, 274, 8), (-10, 229, 5), (22, 288, 13), (-8, 283, 3)],
    'falcon': [(18, 291, 9), (12, 213, 4), (80, 288, 18), (20, 293, 5)],
}
PLAN = {f'mahery-{a}': (HERO, w) for a, w in WAIST.items()}
PLAN['mahery-mountainLion'] = ((HERO[0], HERO[1], ('bite', 1), HERO[3]), WAIST['mountainLion'][:2] + [(28, 254, 9)] + WAIST['mountainLion'][3:])
PLAN['mahery-platypus'] = ((HERO[0], HERO[1], ('sweep', 4), HERO[3]), WAIST['platypus'][:2] + [(18, 275, 15)] + WAIST['platypus'][3:])
PLAN['oldChief'] = PLAN['mahery-wolf']
PLAN['enemy-snake'] = ((('cast', 1), ('sweep', 1), ('bite', 1), ('sweep', 0)), [(-8, 296, -6), (0, 285, -14), (-20, 298, -16), (-5, 303, -7)])
PLAN['enemy-spider'] = ((('cast', 1), ('cast', 1), ('bite', 1), ('cast', 1)), [(-35, 316, -12), (-35, 316, -12), (-20, 305, -22), (-35, 316, -12)])
PLAN['enemy-crocodile'] = ((('cast', 1), ('bite', 1), ('bite', 1), ('cast', 1)), [(-35, 297, -9), (-40, 295, -8), (-40, 295, -8), (-35, 297, -9)])
PLAN['enemy-vulture'] = ((('cast', 1), ('sweep', 1), ('bite', 1), ('cast', 1)), [(-45, 290, -13), (-40, 290, -9), (-38, 291, -13), (-45, 290, -13)])
PLAN['enemy-raven'] = ((('cast', 1), ('sweep', 0), ('bite', 1), ('idle', 0)), [(-38, 282, -3), (0, 245, -12), (-30, 278, 0), (-25, 281, -5)])
R = 640; S = 2 * R  # a square to work in: he stands at its middle, near the bottom
FEET = S - 200

def take(im, m, at):
    x, y, w, h, ax, ay = m['poses'][m['anims'][at[0]]['at'] + at[1]]; o = np.zeros((S, S, 4), np.float32); X, Y = R - ax, FEET - ay
    p = im[y:y + h, x:x + w].astype(np.float32); p[..., :3] *= p[..., 3:] / 255; o[Y:Y + h, X:X + w] = p; return o
def below(w):  # how far under the belt every pixel lies
    y, x = np.mgrid[0:S, 0:S].astype(np.float32); t = np.radians(w[2]); return (y - (FEET - w[1])) * np.cos(t) - (x - (R + w[0])) * np.sin(t)
def along(w):  # and how far to the side of its middle
    y, x = np.mgrid[0:S, 0:S].astype(np.float32); t = np.radians(w[2]); return (x - (R + w[0])) * np.cos(t) + (y - (FEET - w[1])) * np.sin(t)
def split(p, w, spider=False):
    """what belongs to the body, and what to the legs: a hand that hangs lower than the belt is still the body's, and a tail that stands higher is still the legs'"""
    d = below(w); solid = p[..., 3] > 90; up = np.zeros((S, S), np.uint8)
    for side, far in ((d < 0, 'body'), (d >= 0, 'legs')):
        n, l, st, c = cv2.connectedComponentsWithStats((solid & side).astype(np.uint8)); big = 1 + int(np.argmax(st[1:, 4]))
        for i in range(1, n): up[l == i] = (i == big) if far == 'body' else (i != big and st[i, 4] > 60)
    # a hip, a thigh or the root of a tail that stands a little higher than the belt, beside it, is the legs'
    t = along(w)
    for side in (t > (54 if w[2] > 0 else 44), t < -44):
        n, l, st, c = cv2.connectedComponentsWithStats((solid & side & (d < 0) & (up > 0)).astype(np.uint8))
        for i in range(1, n):
            q = l == i
            if d[q].max() > -4 and d[q].min() > -62: up[q] = 0
        n, l, st, c = cv2.connectedComponentsWithStats((solid & side & (d < 0) & (d > -30) & (up > 0)).astype(np.uint8))
        for i in range(1, n):
            q = l == i
            if d[q].max() > -4 and d[q].min() > -27: up[q] = 0
    if spider:  # his body is pale and the spider under it is dark
        v = cv2.GaussianBlur(p[..., :3].max(2) / np.maximum(p[..., 3], 1) * 255, (0, 0), 5); up[solid & (d > -46) & (np.abs(t) > 40) & (v < 92)] = 0
    # scraps too thin to have been counted go with whatever is next to them
    a = cv2.GaussianBlur(np.where(solid, up, (d < 0)).astype(np.float32), (0, 0), .7); return np.clip(a, 0, 1)[..., None]
def over(a, b): return b + a * (1 - b[..., 3:] / 255)
def join(im, m, A, wa, B, wb, tilt, sp=False):
    a, b = take(im, m, A), take(im, m, B); up, low = split(a, wa, sp), 1 - split(b, wb, sp); da = below(wa); ta = along(wa); f = m['facing']
    M = cv2.getRotationMatrix2D((R + wa[0], FEET - wa[1]), -(wb[2] - wa[2] + tilt), 1); M[0, 2] += wb[0] - wa[0]; M[1, 2] += wa[1] - wb[1]
    move = lambda q: cv2.warpAffine(q, M, (S, S), flags=cv2.INTER_CUBIC).clip(0, 255)
    under = move(a * (np.clip((34 - da) / 4, 0, 1) * np.clip((44 - ta * f) / 6, 0, 1) * np.clip(((36 if f > 0 else 72) + ta * f) / 6, 0, 1))[..., None]); body = move(a * up); legs = b * low
    # where the body leans over the belt it throws a little shade on it
    sh = cv2.GaussianBlur(np.roll(body[..., 3], 7, 0), (0, 0), 6)[..., None] / 255 * .34; legs[..., :3] *= 1 - sh * np.clip(1 - below(wb) / 40, 0, 1)[..., None]
    # threads of outline left hanging from the body beside the belt
    top = over(under, body); k = lambda n: np.ones((n, n), np.uint8); thick = cv2.dilate(cv2.morphologyEx((top[..., 3] > 90).astype(np.uint8), cv2.MORPH_OPEN, k(13)), k(9))
    keep = np.where((np.abs(along(wb)) > 40) & (np.abs(below(wb)) < 90) & (thick == 0), 0, 1)[..., None]
    out = over(over(under * keep, legs), body * keep); n, l, st, c = cv2.connectedComponentsWithStats((out[..., 3] > 20).astype(np.uint8))
    crumbs = np.isin(l, [i for i in range(1, n) if st[i, 4] < 700]); return out * np.where(cv2.dilate(crumbs.astype(np.uint8), k(5)) > 0, 0, 1)[..., None] if crumbs.any() else out

def poses(id, im, m):
    (h1, h2, w1, w2), w = PLAN[id]; f = m['facing']; return {'hurt': join(im, m, h1, w[0], h2, w[1], 15 * f, 'spider' in id), 'guard': join(im, m, h1, w[0], *((h2, w[1]) if 'spider' in id else (w1, w[2])), 5 if f > 0 else 5, 'spider' in id), 'win': join(im, m, w1, w[2], w2, w[3], -20 * f, 'spider' in id)}

def room(m, w, h):
    """the highest empty place on the sheet, which has to stay under 4096 for older phones"""
    G = 8; used = np.zeros((600, m['w'] // G), np.int32)
    for x, y, a, b, *_ in m['poses']: used[max(0, y - 4) // G:(y + b + 4) // G + 1, max(0, x - 4) // G:(x + a + 4) // G + 1] = 1
    I = np.pad(used.cumsum(0).cumsum(1), ((1, 0), (1, 0))); a, b = -(-w // G) + 1, -(-h // G) + 1
    free = I[b:, a:] - I[:-b, a:] - I[b:, :-a] + I[:-b, :-a]; y, x = np.argwhere(free == 0)[0]; return int(x) * G + 4, int(y) * G + 4

def one(job):
    id, m = job; cv2.setNumThreads(1); im = cv2.imread(f'{D}{id}.webp', cv2.IMREAD_UNCHANGED); made = poses(id, im, m)
    if os.environ.get('LOOK'):
        near = os.environ.get('NEAR'); cut = [p[FEET - 460:FEET - 130, R - 165:R + 165] if near else p[FEET - 620:FEET + 40, R - 330:R + 330] for p in made.values()]
        return id, m, [(c[..., :3] + np.array([140, 120, 90]) * (1 - c[..., 3:] / 255)).clip(0, 255).astype(np.uint8) for c in cut]
    if m['h'] > 3680: m['w'] = 4096  # a full sheet grows sideways
    cells = []
    for n, p in made.items():
        ys, xs = np.where(p[..., 3] > 6); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; c = p[y0:y1, x0:x1].copy(); a = np.maximum(c[..., 3:], 1) / 255; c[..., :3] = (c[..., :3] / a).clip(0, 255)
        x, y = room(m, int(x1 - x0), int(y1 - y0)); at = len(m['poses']); m['poses'].append([x, y, int(x1 - x0), int(y1 - y0), int(R - x0), int(FEET - y0)])
        m['anims'][n] = {'at': at, 'hit': 0, 'front': int(x1 - R if m['facing'] > 0 else R - x0)}; cells.append((x, y, c))
        m['reach'][0] = max(m['reach'][0], int(FEET - y0)); m['reach'][2] = max(m['reach'][2], int(max(x1 - R, R - x0)))
    H = -(-max([im.shape[0]] + [y + c.shape[0] + 4 for _, y, c in cells]) // 4) * 4; out = np.zeros((H, m['w'], 4), np.uint8); out[:im.shape[0], :im.shape[1]] = im
    assert H <= 4096, id
    for x, y, c in cells: out[y:y + c.shape[0], x:x + c.shape[1]] = c.round().astype(np.uint8)
    m['h'] = H; ok, buf = cv2.imencode('.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 88]); return id, m, buf.tobytes()

if __name__ == '__main__':
    A = json.load(open(F)); look = os.environ.get('LOOK'); jobs = [(id, A[id]) for id in sys.argv[1:] or PLAN if 'hurt' not in A[id]['anims']]
    with Pool(4) as pool: done = pool.map(one, jobs, 1)
    if look:
        rows = [c for _, _, r in done for c in r]; cv2.imwrite(look, np.vstack([np.hstack((rows + [np.zeros_like(rows[0])] * 8)[i:i + 6]) for i in range(0, len(rows), 6)]))
    else:  # nothing is written until every fighter has worked
        for id, m, data in done: open(f'{D}{id}.webp', 'wb').write(data); A[id] = m; print(id, m['w'], m['h'])
        open(F, 'w').write(json.dumps(A, separators=(',', ':')))
