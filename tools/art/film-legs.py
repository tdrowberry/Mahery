"""Give the film's people two legs of their own, so that one can pass the other when they walk.

film-cast.py leaves both legs on the body. This cuts them off below the thigh and lays them beside the
rest on the same sheet (public/art/cast/<who>-<view>.webp), with hip, knee, ankle and toe for each in
src/data/filmCast.json. src/film/limbs.ts moves them. Run once after film-cast.py; a figure that has
its legs already is left alone. Run: python3 tools/art/film-legs.py [debug-folder]
"""
import json, os, sys
import cv2
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib import import_module
fb = import_module('film-beasts'); dist, smooth, ROOT = fb.dist, fb.smooth, fb.ROOT

WHO = [f'mahery-{a}' for a in 'bear moose boar elk platypus mountainLion bobcat buffalo wolf eagle falcon'.split()] + ['man', 'yorrun', 'warrior', 'drevik', 'skarrow', 'corvath']
# where a tail or a wing hides which shape is the leg: middle of the shin at 78 and 85 hundredths of the height
HAND = {('drevik', 'f'): [(172, 171), (475, 500)], ('mahery-mountainLion', 'f'): [(211, 206), (412, 428)], ('mahery-mountainLion', 'b'): [(235, 234), (412, 418)], ('mahery-wolf', 'b'): [(245, 238), (548, 547)], ('mahery-falcon', 'b'): None, ('yorrun', 'b'): None, ('warrior', 'b'): None, ('drevik', 'b'): None, ('skarrow', 'b'): None, ('corvath', 'b'): None}

# a leg that a tail hangs in front of is only its own from below the tail: a share of the height
TOP = {('mahery-wolf', 'b'): (0.835, 0.7), ('mahery-mountainLion', 'b'): (0.7, 0.86)}
SCRAPS = 'buffalo moose boar elk platypus bear bobcat mountainLion eagle'.split()
TAILED = ('wolf', 'falcon', 'mountainLion', 'yorrun', 'warrior', 'drevik', 'skarrow', 'corvath')


def runs(row):
    d = np.flatnonzero(np.diff(np.r_[0, row.astype(int), 0])); return [(int(s), int(e)) for s, e in zip(d[::2], d[1::2]) if e - s > 40]


def cut(who, view, rig, dbg):
    path = f'{ROOT}/public/art/cast/{who}-{view}.webp'; sheet = cv2.imread(path, -1); x, y, w, h, ox, oy = rig['parts'][0]; im = sheet[y:y + h, x:x + w].astype(np.float32); a = im[..., 3]; H = rig['h']
    old = rig['legs'] or [[[rig['neck'][0] - 85, H * .56], [rig['neck'][0] - 85, H * .73], [rig['neck'][0] - 85, H * .89]], [[rig['neck'][0] + 85, H * .56], [rig['neck'][0] + 85, H * .73], [rig['neck'][0] + 85, H * .89]]]
    hand = HAND.get((who, view)); legs = []
    for i, l in enumerate(old):
        def at(f, near):  # the middle of the shape at this height that is closest to where the leg should be
            r = [q for q in runs(a[int(H * f) - oy] > 110) if q[1] - q[0] < H * 0.17]; return min(((s + e) / 2 + ox for s, e in r), key=lambda c: abs(c - near), default=near)
        near_shin = lambda c, k: c if abs(c - k) < H * .05 else k
        shin = hand[i][1] if hand else at(.85, l[2][0]); knee = hand[i][0] if hand else at(.76, shin); ankle = near_shin(at(.885, shin), shin)
        if abs(knee - shin) > H * .07: knee = shin
        hip = (old[i][0][0] * .6 + knee * .4)
        legs.append([[hip, H * .56], [knee, H * .74], [ankle, H * .9]])
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); yy += oy; xx += ox
    d = np.stack([np.min([dist(xx, yy, l[0], l[1]), dist(xx, yy, l[1], l[2]), dist(xx, yy, l[2], (l[2][0], H))], axis=0) for l in legs]); mine = d.argmin(0); unit = H * .02
    for i in range(2):  # a claw that reaches across to the other foot still belongs to its own
        n, lb, st, _ = cv2.connectedComponentsWithStats(((mine == i) & (a > 110) & (yy > H * .86)).astype(np.uint8))
        for j in range(1, n):
            if j != 1 + st[1:, 4].argmax() and st[j, 4] < 5000: g = cv2.dilate((lb == j).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0; mine[g] = 1 - i; d[1 - i][g] = np.minimum(d[1 - i][g], 20)
    tops = TOP.get((who, view), (.7, .7)); grow = .1 if who.split('-')[-1] in TAILED else .3; parts, body = [], a.copy()
    for i, l in enumerate(legs):
        top = H * tops[i]; foot = yy > H * .9; ok = (mine == i) & (a > 110)
        band = ok & (yy > H * .83) & (yy < H * .87); half = np.percentile(d[i][band], 96) if band.any() else 50
        half = min(half, H * (.044 if grow < .2 else .065)); lim = np.where(foot, H * .125, half * 1.2 + np.clip(H * .87 - yy, 0, H * .17) * grow); lim = np.where((yy > H * .87) & ~foot, half * 1.2 + (yy - H * .87) / (H * .03) * (H * .125 - half * 1.2), lim)
        inside = cv2.GaussianBlur(((mine == i) & (d[i] < lim)).astype(np.float32), (0, 0), 1.4)
        leg = im.copy(); leg[..., 3] = a * inside * smooth(top - unit * 1.6, top + unit * .2, yy); parts.append(leg)
        body *= 1 - inside * smooth(top + unit * .4, top + unit * 2, yy)
        low = ok & foot & (d[i] < H * .125); nn, lb, stt, _ = cv2.connectedComponentsWithStats(low.astype(np.uint8)); low = lb == (1 + stt[1:, 4].argmax()) if nn > 1 else low; fy = np.nonzero(low.any(1))[0].max() if low.any() else h - 1; fx = np.nonzero(low[max(0, fy - 14)])[0]; l.append([float(fx.mean() + ox) if len(fx) else l[2][0], float(fy + oy - 8)])
    body[body < 26] = 0
    # crumbs that belonged to a leg's outline
    n, lab, st, _ = cv2.connectedComponentsWithStats((body > 60).astype(np.uint8)); big = {j for j in range(1, n) if st[j, 4] > 2600}
    keep = np.isin(lab, list(big)); body = np.where((yy > H * max(tops) + unit * 2) & ~cv2.dilate(keep.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool), 0, body)
    sh = sheet.astype(np.float32); sh[y:y + h, x:x + w, 3] = body; cx = sheet.shape[1]; tiles = []
    for t in parts:
        ys, xs = np.nonzero(t[..., 3] > 3); b = (max(0, xs.min() - 2), max(0, ys.min() - 2), min(w, xs.max() + 3), min(h, ys.max() + 3)); tiles.append((t[b[1]:b[3], b[0]:b[2]], b))
    out = np.zeros((max([sheet.shape[0]] + [t.shape[0] for t, _ in tiles]), cx + sum(t.shape[1] + 4 for t, _ in tiles), 4), np.float32); out[:sheet.shape[0], :cx] = sh; cx += 4 if sheet.shape[1] == cx and sheet[:, -1, 3].any() else 0
    if out.shape[1] < cx + sum(t.shape[1] + 4 for t, _ in tiles): out = np.pad(out, ((0, 0), (0, 8), (0, 0)))
    while len(rig['parts']) < 3: rig['parts'].append([0, 0, 0, 0, 0, 0])
    for t, b in tiles: out[:t.shape[0], cx:cx + t.shape[1]] = t; rig['parts'].append([int(cx), 0, int(t.shape[1]), int(t.shape[0]), int(b[0] + ox), int(b[1] + oy)]); cx += t.shape[1] + 4
    cv2.imwrite(path, out.clip(0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90]); rig['sheet'] = [int(out.shape[1]), int(out.shape[0])]
    rig['limbs'] = [[[round(c) for c in p] for p in l] for l in legs]
    if dbg:
        g = np.full((h, w, 3), 110, np.float32)
        for t, al, c in [(im, body, None), (parts[0], parts[0][..., 3], (255, 160, 0)), (parts[1], parts[1][..., 3], (60, 255, 60))]:
            k = al[..., None] / 255; col = t[..., :3] if c is None else t[..., :3] * .55 + np.array(c, np.float32) * .45; g = g * (1 - k) + col * k
        g = g.astype(np.uint8).copy()
        for l in legs:
            for p, q in zip(l, l[1:]): cv2.line(g, (int(p[0] - ox), int(p[1] - oy)), (int(q[0] - ox), int(q[1] - oy)), (255, 255, 255), 3)
        cv2.imwrite(f'{dbg}/{who}-{view}.jpg', g)


def tidy(cast):
    """crumbs of outline that came away with a leg and would float beside it"""
    for who, views in cast.items():
        for view, rig in views.items():
            if 'limbs' not in rig: continue
            path = f'{ROOT}/public/art/cast/{who}-{view}.webp'; sheet = cv2.imread(path, -1); hit = False
            for n in (3, 4):
                x, y, w, h, ox, oy = rig['parts'][n]; a = sheet[y:y + h, x:x + w, 3]; c, lab, st, _ = cv2.connectedComponentsWithStats((a > 30).astype(np.uint8))
                for j in range(1, c):
                    if st[j, 4] < 150 or (st[j, 4] < 1700 and st[j, 1] + oy < rig['h'] * .8): a[cv2.dilate((lab == j).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = 0; hit = True
            # what film-cast.py left of the far thumb and forearm beside the far thigh
            if view == 'q' and rig['face'] and who.split('-')[-1] in SCRAPS:
                x, y, w, h, ox, oy = rig['parts'][0]; a = sheet[y:y + h, x:x + w, 3]; on = (a > 30).astype(np.uint8); H = rig['h']; core = cv2.morphologyEx(on, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (75, 75)))
                yy, xx = np.mgrid[0:h, 0:w]; side = (xx + ox > rig['limbs'][1][0][0] + 20) & (yy + oy > H * .42) & (yy + oy < H * .7); c, lab, st, _ = cv2.connectedComponentsWithStats(((on > 0) & (core == 0) & side).astype(np.uint8))
                for j in range(1, c):
                    if st[j, 4] > 90: a[(cv2.dilate((lab == j).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & (core == 0) & side] = 0; hit = True
            if who in ('mahery-buffalo', 'mahery-boar', 'mahery-platypus'):  # white paper that shone through at the tips of the dark fur
                for n in (0, 3, 4):
                    x, y, w, h, ox, oy = rig['parts'][n]; t = sheet[y:y + h, x:x + w]; far = cv2.distanceTransform((t[..., 3] > 200).astype(np.uint8), cv2.DIST_L2, 3)
                    pale = (t[..., 3] > 8) & (far < 11) & (t[..., :3].min(2) > 92) & (np.arange(h)[:, None] + oy > rig['h'] * .47) & (np.arange(h)[:, None] + oy < rig['h'] * .9)
                    if pale.any(): t[..., :3][cv2.dilate(pale.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = (30, 34, 40); hit = True
            if hit: cv2.imwrite(path, sheet, [cv2.IMWRITE_WEBP_QUALITY, 92])


if __name__ == '__main__':
    path = f'{ROOT}/src/data/filmCast.json'; cast = json.load(open(path)); dbg = sys.argv[1] if len(sys.argv) > 1 else None
    for who in WHO:
        for view in ('q', 'f', 'b'):
            rig = cast.get(who, {}).get(view)
            if rig and 'limbs' not in rig and not ((who, view) in HAND and HAND[(who, view)] is None): cut(who, view, rig, dbg)
    tidy(cast); json.dump(cast, open(path, 'w'), separators=(',', ':'))
