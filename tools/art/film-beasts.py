"""The eleven animals from the side, cut up so that each leg can walk (public/art/cast/<animal>-s.webp).

The drawing is the first standing pose of the fight sheet. The joints below were read off that drawing,
in its own pixels. A leg goes hip, knee, hock, ankle, toe (in front: shoulder, elbow, wrist, ankle, toe);
the order is hind and fore on our side, then hind and fore on the far side. src/film/beasts.ts moves them.
Run: python3 tools/art/film-beasts.py [debug-folder]
"""
import json, os, sys
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
S = 2  # drawn at twice the size of the sheet
P = {
 'buffalo': dict(nh=[(95,205),(92,292),(56,372),(46,468),(62,508)], nf=[(320,230),(318,345),(324,425),(326,480),(338,515)], fh=[(175,225),(160,300),(138,372),(168,470),(192,500)], ff=[(400,240),(396,345),(390,425),(394,480),(410,508)],
   neck=[(385,190),(430,170),(470,175)], eye=(505,182,9,7), tail=[(62,165),(38,230),(22,310)], belly=(240,250,150,95)),
 'moose': dict(nh=[(70,265),(78,350),(40,430),(24,545),(36,580)], nf=[(245,290),(245,370),(240,455),(236,545),(248,583)], fh=[(150,290),(145,360),(108,440),(138,545),(160,575)], ff=[(320,290),(310,370),(308,460),(318,545),(342,575)],
   neck=[(290,250),(325,215),(352,190)], eye=(391,173,8,6), tail=None, belly=(170,300,130,80)),
 'boar': dict(nh=[(95,235),(85,325),(45,405),(33,460),(45,497)], nf=[(280,250),(278,345),(282,420),(283,470),(293,508)], fh=[(165,270),(165,340),(152,400),(173,458),(195,482)], ff=[(395,250),(388,350),(396,415),(409,460),(430,496)],
   neck=[(320,190),(355,170),(395,155)], eye=(443,134,8,6), tail=[(60,235),(36,275),(20,325)], belly=(200,240,140,85)),
 'elk': dict(nh=[(80,290),(75,380),(36,438),(20,535),(32,575)], nf=[(240,310),(242,390),(240,455),(231,535),(240,575)], fh=[(135,320),(135,390),(110,448),(138,535),(162,570)], ff=[(305,310),(298,395),(304,460),(316,535),(338,570)],
   neck=[(285,300),(325,255),(355,225)], eye=(393,212,7,5), tail=None, belly=(170,330,130,65)),
 'platypus': dict(nh=[(160,140),(165,168),(175,185),(178,198),(190,210)], nf=[(350,140),(355,172),(365,190),(370,205),(385,218)], fh=None, ff=[(410,150),(415,170),(425,182),(435,190),(450,198)],
   neck=[(340,95),(385,85),(420,80)], eye=(450,65,6,5), tail=[(150,120),(90,150),(20,168)], belly=(240,110,130,55)),
 'mountainLion': dict(nh=[(135,190),(130,290),(92,375),(98,415),(115,440)], nf=[(355,200),(355,300),(360,385),(364,415),(385,445)], fh=[(215,230),(218,300),(198,365),(214,408),(245,432)], ff=[(430,210),(422,300),(428,380),(434,408),(460,430)],
   neck=[(385,170),(415,130),(440,100)], eye=(496,76,8,6), tail=[(88,255),(75,340),(20,345)], belly=(245,205,130,60)),
 'bobcat': dict(nh=[(90,230),(95,350),(38,440),(33,505),(55,550)], nf=[(335,250),(335,380),(347,455),(352,510),(380,558)], fh=[(180,290),(172,370),(145,440),(164,505),(200,540)], ff=[(420,260),(408,375),(414,450),(425,505),(460,535)],
   neck=[(380,220),(415,180),(445,145)], eye=(515,126,9,8), tail=[(75,185),(45,175),(55,105)], belly=(220,260,130,75)),
 'wolf': dict(nh=[(115,220),(130,310),(92,395),(82,465),(100,505)], nf=[(335,230),(338,335),(337,410),(338,470),(355,510)], fh=[(200,260),(205,330),(182,400),(194,462),(225,495)], ff=[(410,240),(402,335),(404,405),(409,460),(438,498)],
   neck=[(385,195),(420,155),(450,125)], eye=(504,101,8,6), tail=[(100,245),(60,310),(22,385)], belly=(235,235,130,65)),
 'bear': dict(nh=[(95,260),(95,390),(66,475),(55,520),(70,560)], nf=[(300,260),(290,400),(295,480),(300,525),(340,565)], fh=[(200,330),(205,410),(222,470),(232,510),(245,545)], ff=[(440,260),(435,390),(445,475),(460,515),(500,550)],
   neck=[(345,190),(385,160),(425,135)], eye=(481,116,9,7), tail=None, belly=(190,260,140,110)),
}
TAIL = {'wolf': 0.55, 'mountainLion': 0.7, 'buffalo': 0.9, 'boar': 0.8, 'bobcat': 2}
KEYS = ['nh', 'nf', 'fh', 'ff']


def dist(px, py, a, b):
    ax, ay, bx, by = *a, *b
    t = np.clip(((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / max(1e-6, (bx - ax) ** 2 + (by - ay) ** 2), 0, 1)
    return np.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay))


def smooth(a, b, v):
    k = np.clip((v - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def cut(name, atlas, dbg):
    d, v = P[name], atlas[name]
    sheet = cv2.imread(f'{ROOT}/tools/art/painted/fights/fighters/{name}.webp', -1)
    x, y, w, h = v['poses'][0][:4]
    im = cv2.resize(sheet[y:y + h, x:x + w].astype(np.float32), None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC).clip(0, 255)
    soft = cv2.GaussianBlur(im, (0, 0), 1.6); im[..., :3] = (im[..., :3] + (im[..., :3] - soft[..., :3]) * 0.55).clip(0, 255)
    a = smooth(60, 200, im[..., 3]) * 255; im[..., 3] = a
    H, W = a.shape; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    legs = {k: [(p[0] * S, p[1] * S) for p in d[k]] for k in KEYS if d[k]}
    # whose is each pixel below the belly
    near = np.stack([np.min([dist(xx, yy, p[i], p[i + 1]) for i in range(1, 4)], axis=0) * (0.8 if k[0] == 'n' else 1) for k, p in legs.items()])
    who = near.argmin(0); names = list(legs)
    if d['tail'] and name != 'platypus':  # a tail that hangs beside a leg is not part of it
        t = [(q[0] * S, q[1] * S) for q in d['tail']]; t = t + [(2 * t[-1][0] - t[-2][0], 2 * t[-1][1] - t[-2][1])]
        who[np.min([dist(xx, yy, q, r) for q, r in zip(t, t[1:])], axis=0) * TAIL.get(name, 1) < near.min(0)] = 99
    parts, unit = {}, H * 0.05
    body = a.copy()
    for i, k in enumerate(names):
        p, mine = legs[k], who == i
        cutline = p[1][1] - unit * 0.1
        m = cv2.GaussianBlur((mine).astype(np.float32), (0, 0), 1.2)
        # over the body, a leg on our side comes in softly; one on the far side goes on up behind it
        top = smooth(cutline - unit * 1.9, cutline - unit * 0.1, yy) if k[0] == 'n' else (yy > cutline - unit * 2.4).astype(np.float32)
        # no wider than the leg is a little further down, and a little more towards the top: the rest is belly
        far = near[i] / (0.8 if k[0] == 'n' else 1); band = mine & (a > 128) & (yy > p[1][1] + (p[2][1] - p[1][1]) * 0.45) & (yy < p[2][1])
        half = np.percentile(far[band], 97) if band.any() else unit
        if name == 'platypus': half = unit * 1.9
        lim = half * 1.12 + np.maximum(0, p[2][1] - yy) * (0.22 if k[1] == 'h' else 0.12); reach = 1 - smooth(lim, lim + unit * 0.35, far)
        leg = im.copy(); leg[..., 3] = a * m * top * reach
        if name == 'bear' and k == 'fh':  # half of it is behind the foreleg: carry the dark fur on underneath
            want = (dist(xx, yy, p[1], p[3]) < 62) | (dist(xx, yy, p[3], p[4]) < 40); want &= yy < 552 * S; hole = want & (leg[..., 3] < 128)
            known = (leg[..., 3] > 200); mean = leg[known & (yy > cutline + unit)][:, :3].mean(0); noise = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (H, W)).astype(np.float32), (0, 0), 2, sigmaY=9) * 26
            for c in range(3): leg[..., c][hole] = (mean[c] * 0.8 + noise[hole]).clip(8, 255)
            leg[..., 3] = np.maximum(leg[..., 3], cv2.GaussianBlur(want.astype(np.float32), (0, 0), 1.5) * 255 * (yy > cutline - unit * 2.4))
        parts[k] = leg
        gone = m * (smooth(cutline + unit * 0.2, cutline + unit * 1.3, yy) if k[0] == 'n' else smooth(cutline - unit * 0.6, cutline + unit * 0.2, yy))
        body = body * (1 - gone * reach)
    trunk = im.copy(); trunk[..., 3] = body
    order = [('body', trunk)] + [(k, parts[k]) for k in names]
    boxes, tiles, cx, rowh = [], [], 0, 0
    for k, t in order:
        ys, xs = np.nonzero(t[..., 3] > 3); x0, x1, y0, y1 = max(0, xs.min() - 2), min(W, xs.max() + 3), max(0, ys.min() - 2), min(H, ys.max() + 3)
        tiles.append(t[y0:y1, x0:x1]); boxes.append([cx, 0, int(x1 - x0), int(y1 - y0), int(x0), int(y0)]); cx += x1 - x0 + 4; rowh = max(rowh, y1 - y0)
    out = np.zeros((int(rowh), int(cx), 4), np.uint8)
    for t, b in zip(tiles, boxes): out[:t.shape[0], b[0]:b[0] + t.shape[1]] = t.round().astype(np.uint8)
    cv2.imwrite(f'{ROOT}/public/art/cast/{name}-s.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 90])
    up = lambda p: [round(c * S) for c in p]
    e = up(d['eye'])
    rig = dict(h=H, w=W, face=1, neck=up(d['neck'][0]), waist=H * .5, hip=H * .6, eyes=[e], mouth=None, chin=up(d['neck'][0])[1], arms=[], legs=[], head=round(H * .3), parts=[[int(q) for q in b] for b in boxes], sheet=[int(cx), int(rowh)],
               beast=dict(legs=[[up(p) for p in d[k]] if d[k] else None for k in KEYS], neck=[up(p) for p in d['neck']], tail=[up(p) for p in d['tail']] if d['tail'] else None, belly=up(d['belly'])))
    if dbg:
        g = np.full((H, W, 3), 110, np.float32)
        spread = {'fh': 0, 'ff': 0, 'body': 0, 'nh': 0, 'nf': 0}
        cols = {'fh': (60, 60, 255), 'ff': (60, 255, 60), 'nh': (255, 160, 0), 'nf': (0, 220, 255)}
        for k in ['fh', 'ff', 'body', 'nh', 'nf']:
            t = trunk if k == 'body' else parts.get(k)
            if t is None: continue
            c = t[..., :3] if k == 'body' else t[..., :3] * .55 + np.array(cols[k], np.float32) * .45
            al = t[..., 3:] / 255; g = g * (1 - al) + c * al
        g = g.astype(np.uint8).copy()
        for k, p in legs.items():
            for q, r in zip(p, p[1:]): cv2.line(g, (int(q[0]), int(q[1])), (int(r[0]), int(r[1])), (255, 255, 255), 2)
        for q, r in zip(d['neck'], d['neck'][1:]): cv2.line(g, tuple(up(q)), tuple(up(r)), (255, 0, 255), 3)
        cv2.ellipse(g, (e[0], e[1]), (e[2], e[3]), 0, 0, 360, (0, 255, 0), 1)
        for q, r in zip(d['tail'] or [], (d['tail'] or [])[1:]): cv2.line(g, tuple(up(q)), tuple(up(r)), (0, 255, 255), 3)
        cv2.imwrite(f'{dbg}/{name}.jpg', g)
    return rig


if __name__ == '__main__':
    atlas = json.load(open(f'{ROOT}/src/data/fighterAtlas.json')); path = f'{ROOT}/src/data/filmCast.json'; cast = json.load(open(path))
    for n in P: cast[n]['s'] = cut(n, atlas, sys.argv[1] if len(sys.argv) > 1 else None)
    json.dump(cast, open(path, 'w'), separators=(',', ':'))
