# The cast of the film: the same model sheets the fights are drawn from (public/art/mahery, enemies,
# companions), taken apart into a body and two arms and marked up so that they can act.
#   python3 tools/art/film-cast.py [id ...]
# Writes public/art/cast/<id>-<view>.webp and src/data/filmCast.json (read by src/film/puppets.ts).
import os, sys, json
import cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ART, OUT, DATA = ROOT + '/public/art/', ROOT + '/public/art/cast/', ROOT + '/src/data/filmCast.json'

# ---- marks, in pixels of the sheets ----
# f: from the front. q: three quarters on. b: from behind. eyes: x, y, half width, half height.
# mouth: its two corners, or for a snout or beak ('h') the hinge and the tip.
E = lambda *a: [list(e) + ([14, 7] if len(e) == 2 else []) for e in a]
FACES = {
 'mahery/bear': {'f': (E((290,113),(355,113)), (292,184,353,184), 234), 'q': (E((329,113),(384,113,11,7)), (327,184,381,184), 232)},
 'mahery/moose': {'f': (E((330,197),(392,197)), (332,269,392,269), 308), 'q': (E((360,204),(415,204,11,7)), (363,275,412,273), 319)},
 'mahery/boar': {'f': (E((289,118),(350,118)), (283,196,356,196), 233), 'q': (E((352,117),(395,118,10,6)), (345,200,398,199), 233)},
 'mahery/elk': {'f': (E((339,233),(399,233)), (340,295,398,295), 337), 'q': (E((373,227),(420,227,10,7)), (373,294,418,290), 328)},
 'mahery/platypus': {'f': (E((281,133),(344,133)), (284,196,343,196), 239), 'q': (E((318,125),(371,126,11,7)), (320,193,370,189), 234)},
 'mahery/mountainLion': {'f': (E((279,122),(345,122)), (284,193,345,193), 232), 'q': (E((367,122),(415,125,11,7)), (369,190,421,189), 232)},
 'mahery/bobcat': {'f': (E((285,118),(346,118)), (288,180,343,180), 216), 'q': (E((339,116),(384,118,10,6)), (340,177,381,174), 215)},
 'mahery/buffalo': {'f': (E((292,150),(352,150)), (289,214,356,214), 255), 'q': (E((352,153),(394,154,10,6)), (344,219,396,217), 260)},
 'mahery/wolf': {'f': (E((294,151),(358,151)), (298,214,353,214), 257), 'q': (E((254,152),(203,155,10,7)), (208,214,252,217), 257)},
 'mahery/eagle': {'f': (E((299,218),(361,218)), (302,284,359,284), 322), 'q': (E((395,201)), (398,263,430,253), 297)},
 'mahery/falcon': {'f': (E((298,129),(364,129)), (304,193,358,193), 236), 'q': (E((260,124),(209,126,10,7)), (213,184,257,190), 231)},
 'mahery/default': {'f': (E((230,111),(290,111)), (232,180,286,180), 216), 'q': (E((280,111),(330,112,11,7)), (284,179,326,176), 215)},
 'enemies/snake': {'f': (E((387,132,15,9),(454,132,15,9)), (390,195,450,195), 236), 'q': (E((455,122,17,9),(515,124,9,9)), (460,181.5,509,179.5), 228)},
 'enemies/spider': {'f': (E((412,130,16,10),(476,130,16,10)), (424,192,464,192), 222), 'q': (E((367,122,16,10),(314,126,7,9)), (324,183,358,184), 220)},
 'enemies/crocodile': {'f': (E((291,105,14,9),(371,105,14,9)), (300,196,363,196), 235), 'q': (E((255,103,15,9),(184,107,5,9)), (268,150,142,199,'h'), 226)},
 'enemies/vulture': {'f': (E((289,129,13,11),(372,129,13,11)), None, 240), 'q': (E((256,108,15,11)), (269,154,158,190,'h'), 200)},
 'enemies/raven': {'f': (E((288,132,13,12),(373,132,13,12)), None, 232), 'q': (E((253,110,12,11)), (251,146,128,180,'h'), 192)},
}
# joints of the two ways the sheets are posed. arm: shoulder, elbow, wrist, finger tips. leg: hip, knee, ankle
A_F = dict(chin=234, mid=320, neck=(320,245), waist=600, hip=720, near=[(110,320),(62,560),(66,715),(100,890)], far=[(532,320),(588,560),(580,715),(545,890)], legs=[[(220,760),(205,985),(215,1210)],[(420,760),(440,985),(435,1210)]], face=1)
A_Q = dict(chin=232, mid=350, neck=(330,250), waist=600, hip=720, near=[(120,325),(66,560),(100,715),(170,880)], far=[(468,330),(510,560),(560,700),(560,880)], legs=[[(215,760),(205,985),(200,1210)],[(400,760),(420,985),(395,1200)]], face=1)
B_F = dict(chin=257, mid=326, neck=(326,280), waist=650, hip=760, near=[(120,360),(62,600),(66,760),(90,930)], far=[(545,360),(605,600),(592,760),(565,930)], legs=[[(220,810),(205,1030),(190,1280)],[(450,810),(470,1030),(490,1280)]], face=1)
B_Q = dict(chin=257, mid=235, neck=(260,280), waist=650, hip=760, near=[(465,365),(548,610),(505,775),(480,930)], far=[(150,390),(95,610),(66,770),(40,900)], legs=[[(400,810),(490,1020),(490,1290)],[(190,810),(230,1030),(180,1290)]], face=-1)
C_F = dict(chin=236, mid=420, neck=(420,250), waist=590, hip=700, near=[(205,330),(130,560),(130,710),(150,870)], far=[(640,330),(700,560),(700,710),(680,870)], legs=[], face=1)
C_Q = dict(chin=228, mid=470, neck=(450,250), waist=590, hip=700, near=[(215,335),(175,560),(200,720),(270,880)], far=[(575,335),(650,560),(690,720),(670,880)], legs=[], face=1)
POSE = {k: (A_F, A_Q) for k in FACES}
for k in ('mahery/wolf', 'mahery/falcon', 'enemies/crocodile', 'enemies/vulture', 'enemies/raven'): POSE[k] = (B_F, B_Q)
POSE['enemies/snake'] = (C_F, C_Q)
SP_Q = dict(C_Q, face=-1, mid=330, neck=(350,250), near=[(520,330),(545,540),(450,690),(400,850)], far=[(270,340),(250,540),(210,690),(180,840)])
POSE['enemies/spider'] = (C_F, SP_Q)
MAN_F = dict(chin=216, mid=260, neck=(260,228), waist=560, hip=660, near=[(82,315),(46,520),(40,650),(58,780)], far=[(425,315),(468,520),(476,650),(466,780)], legs=[[(180,780),(165,980),(150,1230)],[(345,780),(350,980),(372,1230)]], face=1)
MAN_Q = dict(chin=215, mid=305, neck=(280,232), waist=560, hip=660, near=[(78,315),(42,520),(58,640),(92,770)], far=[(362,320),(398,520),(430,660),(455,780)], legs=[[(170,780),(150,980),(140,1230)],[(320,780),(325,980),(320,1230)]], face=1)
POSE['mahery/default'] = (MAN_F, MAN_Q)
# where a face in profile would throw the joints off
SHIFT = {('mahery/eagle', 'q'): (10, 65), ('enemies/crocodile', 'q'): (0, -70), ('enemies/crocodile', 'f'): (4, -50), ('enemies/vulture', 'q'): (0, -15), ('enemies/raven', 'q'): (0, -15), ('enemies/vulture', 'f'): (4, -15), ('enemies/raven', 'f'): (4, -15)}
# thick of an arm at shoulder, elbow, wrist, hand
THICK = (84, 62, 56, 74)
LEADERS = {'snake': 'sessik', 'spider': 'vethra', 'crocodile': 'drevik', 'vulture': 'skarrow', 'raven': 'corvath'}
BEASTS = 'bear moose boar elk platypus mountainLion bobcat buffalo wolf eagle falcon'.split()
only = sys.argv[1:]

def clean(im, paper=True):
    """the sheets were cut from white paper: take off what is left of it, inside and along the edge"""
    b, a = im[..., :3].astype(np.float32), im[..., 3].copy()
    paper = ((b.min(2) > 243) & (a > 0) & paper).astype(np.uint8)
    n, l, st, _ = cv2.connectedComponentsWithStats(paper, connectivity=4)
    for i in range(1, n):
        if st[i, 4] > 900: a[cv2.dilate((l == i).astype(np.uint8), np.ones((5, 5))) > 0] = 0
    a = cv2.erode(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    a = np.where(a > 128, 255, a).astype(np.uint8); a = cv2.GaussianBlur(a, (0, 0), .7)
    n, l, st, _ = cv2.connectedComponentsWithStats((a > 40).astype(np.uint8))
    keep = np.isin(l, [i for i in range(1, n) if st[i, 4] > 500]); a[~keep] = 0
    # colour of the pixels just outside comes from just inside, so that no pale thread shows
    solid = cv2.erode((a > 250).astype(np.uint8), np.ones((3, 3))); rgb = b.astype(np.uint8)
    for _ in range(4):
        d = cv2.dilate(solid, np.ones((3, 3))); f = cv2.blur(rgb * solid[..., None], (3, 3)).astype(np.float32); w = cv2.blur(solid.astype(np.float32), (3, 3))[..., None]
        rgb = np.where((d > solid)[..., None], (f / np.maximum(w, 1e-3)).clip(0, 255), rgb).astype(np.uint8); solid = d
    return np.dstack([rgb, a])

def capsule(shape, pts, r):
    """how far inside an arm each pixel is, 1 in the middle, 0 at its edge"""
    h, w = shape; y, x = np.mgrid[0:h, 0:w].astype(np.float32); best = np.full((h, w), -9, np.float32)
    for (p, q, r0, r1) in zip(pts, pts[1:], r, r[1:]):
        d = np.array(q, np.float32) - p; t = (((x - p[0]) * d[0] + (y - p[1]) * d[1]) / (d @ d)).clip(0, 1)
        rr = r0 + (r1 - r0) * t; best = np.maximum(best, 1 - np.hypot(x - p[0] - d[0] * t, y - p[1] - d[1] * t) / rr)
    return best

def quieter_mouth(im, src, at, ref):
    """Mahery of the bear snarls on his sheet; for talking he borrows the closed mouth of the moose, who is drawn from the same head"""
    s = cv2.imread(ART + src, cv2.IMREAD_UNCHANGED); (x, y), (u, v), (w, h) = at, ref, (84, 78)
    patch = np.full_like(im[..., :3], 0); patch[y - h // 2:y + h // 2, x - w // 2:x + w // 2] = s[v - h // 2:v + h // 2, u - w // 2:u + w // 2, :3]
    m = np.zeros(im.shape[:2], np.uint8); cv2.ellipse(m, (x, y), (w // 2 - 3, h // 2 - 3), 0, 0, 360, 255, -1)
    box = im[..., :3].copy(); r = cv2.seamlessClone(patch, box, m, (x, y), cv2.NORMAL_CLONE)
    im[..., :3] = r; return im

# two of the eleven Maherys were drawn without a stitch on: they get the elk's loincloth. polygon on the elk's sheet, and where its navel goes
CLOTH = {'front': [(222,700),(231,696),(300,728),(400,735),(440,728),(512,695),(514,752),(480,740),(465,770),(452,840),(447,850),(437,960),(435,968),(415,960),(388,1005),(372,1036),(355,1008),(332,975),(302,972),(300,880),(285,862),(278,800),(270,760),(250,748),(218,745)],
 'left': [(208,692),(213,688),(300,718),(370,735),(410,733),(472,705),(474,725),(462,760),(460,835),(455,830),(449,860),(447,965),(430,960),(418,985),(385,1020),(355,982),(340,985),(332,960),(328,890),(318,885),(312,830),(305,780),(290,755),(250,745),(208,740)]}
WORN = {('mahery/bear','f'): (328, 590, 1.1), ('mahery/bear','q'): (378, 590, 1.1), ('mahery/bear','b'): (323, 600, 1.06), ('mahery/moose','f'): (358, 672, 1.1), ('mahery/moose','q'): (407, 672, 1.08), ('mahery/moose','b'): (309, 680, 1.12),
 ('mahery/boar','b'): (314, 556, 1.1), ('mahery/bobcat','b'): (288, 560, 1.12), ('mahery/elk','b'): (356, 674, 1.12), ('mahery/platypus','b'): (301, 590, 1.1), ('mahery/platypus','f'): (312, 590, 1.1), ('mahery/platypus','q'): (372, 590, 1.1), ('mahery/buffalo','b'): (316, 578, 1.1)}
def dress(im, src, view):
    if (src, view) not in WORN: return im
    x, y, k = WORN[src, view]; side = 'left' if view == 'q' else 'front'; e = cv2.imread(f'{ART}mahery/elk/{side}.png', cv2.IMREAD_UNCHANGED); H, W = im.shape[:2]
    m = np.zeros(e.shape[:2], np.uint8); cv2.fillPoly(m, [np.array(CLOTH[side], np.int32)], 255, cv2.LINE_AA); nx, ny = (399, 668) if side == 'left' else (372, 676)
    M = np.array([[k, 0, x - nx * k], [0, k, y - ny * k]], np.float32); c = cv2.warpAffine(e[..., :3], M, (W, H), flags=cv2.INTER_AREA).astype(np.float32); m = cv2.warpAffine(m, M, (W, H)).astype(np.float32) / 255
    skin = 0
    if view == 'q': # his hand hangs in front of the cloth
        hand = capsule((H, W), [(x - 185, y + 60), (x - 170, y + 190), (x - 168, y + 260)], (52, 58, 46)) > 0; skin = cv2.GaussianBlur(hand.astype(np.float32), (0, 0), 1)
    m = m * (1 - skin); shade = cv2.GaussianBlur(np.roll(m, 9, 0), (0, 0), 7) * (1 - m) * .4; o = im[..., :3].astype(np.float32) * (1 - shade[..., None])
    im[..., :3] = (o * (1 - m[..., None]) + c * m[..., None]).clip(0, 255); im[..., 3] = np.maximum(im[..., 3], (m * 255).astype(np.uint8)); return im

# what is left of a cloth or a thigh on a hand once the arm is cut away. u runs from the shoulder (0) to the last joint (1), v across it, in lengths of the arm
_wf0 = [[(.9,-.13),(1.4,-.13),(1.4,.0),(1.02,-.0),(1.006,-.036),(.985,-.018),(.93,-.022),(.905,-.036)]]
_wf1 = [[(.88,.02),(.97,.03),(1.006,.05),(1.012,.02),(1.0,-.0),(1.05,-.1),(1.4,-.1),(1.4,.14),(.87,.14)]]
_wq0 = [[(.9,-.24),(.935,-.1),(.985,-.05),(1.0,.0),(1.0,.05),(1.4,.05),(1.4,-.24)]]
_wq1 = [[(.86,-.24),(.88,-.083),(1.4,-.083),(1.4,-.24)]]
_hq0 = [[(.76,-.12),(.78,.0),(.92,.022),(1.0,-.04),(1.02,-.12)], [(1.025,-.2),(1.025,-.03),(1.0,.03),(1.02,.06),(1.4,.1),(1.4,-.2)]]
_nq0 = [[(.76,-.12),(.78,.0),(.93,.03),(.985,.0),(1.03,-.02),(1.4,.1),(1.4,-.2)]]
SCRAPS = {**{f'{n}': {'f0': _wf0, 'f1': _wf1, 'q0': _wq0, 'q1': _wq1} for n in ('mahery/wolf', 'enemies/vulture', 'enemies/raven')}, 'enemies/crocodile': {'f0': _wf0, 'f1': _wf1},
 'mahery/falcon': {'f0': _wf0, 'f1': _wf1, 'q0': _wq0, 'q1': [[(.76,-.24),(.76,-.075),(1.4,-.075),(1.4,-.24)]]},
 'mahery/eagle': {'f0': [[(.96,-.14),(.96,-.055),(1.01,-.06),(1.4,.02),(1.4,-.14)]], 'f1': [[(1.0,.055),(1.0,.12),(1.4,.12),(1.4,-.0),(1.02,.03)]], 'q0': [[(1.015,-.2),(1.015,.0),(.98,.05),(.93,.1),(.9,.2),(1.4,.2),(1.4,-.2)]], 'q1': [[(.9,.095),(1.0,.06),(1.4,.06),(1.4,.24),(.9,.24)]]},
 'mahery/default': {'f0': [[(.7,.078),(1.4,.078),(1.4,.2),(.7,.2)]], 'f1': [[(.7,-.2),(.7,-.095),(1.4,-.095),(1.4,-.2)]], 'q0': [[(.75,-.2),(.75,-.09),(.9,-.066),(1.4,-.04),(1.4,-.2)]]},
 'enemies/snake': {'q0': [[(.72,-.2),(.72,-.06),(.8,-.04),(.92,-.036),(1.0,-.05),(1.03,-.01),(1.4,.02),(1.4,-.2)]]},
 **{f'mahery/{n}': {'q0': _hq0} for n in ('bear',)}, **{f'mahery/{n}': {'q0': _nq0} for n in ('moose', 'boar', 'elk', 'platypus', 'mountainLion', 'bobcat', 'buffalo')}}
def trim(arm_im, arm, polys):
    s, e = np.array(arm[0], np.float32), np.array(arm[-1], np.float32); d = e - s; n = np.array([-d[1], d[0]]); cut = np.zeros(arm_im.shape[:2], np.uint8)
    for p in polys: cv2.fillPoly(cut, [np.array([s + d * u + n * v for u, v in p], np.int32)], 255, cv2.LINE_AA)
    arm_im[..., 3] = (arm_im[..., 3] * (1 - cut / 255.)).astype(np.uint8)
    m, l, st, _ = cv2.connectedComponentsWithStats((arm_im[..., 3] > 30).astype(np.uint8)); arm_im[..., 3][l != (1 + np.argmax(st[1:, 4]))] = 0; return arm_im

def lower_face(im):
    """the same for his side face, seen from behind: everything under the nose"""
    s = clean(cv2.imread(ART + 'mahery/moose/right.png', cv2.IMREAD_UNCHANGED)).astype(np.float32); s[..., :3] *= s[..., 3:] / 255
    p = cv2.resize(s[249:315, 150:268], (118, 79), interpolation=cv2.INTER_CUBIC).clip(0, 255); y, x = np.mgrid[0:79, 0:118]
    k = (np.clip(y / 7, 0, 1) * np.clip((78 - y) / 4, 0, 1) * np.clip((104 - x + (y - 40) * .1) / 14, 0, 1))[..., None]; d = im[156:235, 150:268].astype(np.float32); d[..., :3] *= d[..., 3:] / 255
    o = d * (1 - k) + p * k; a = np.maximum(o[..., 3:], 1); o[..., :3] = o[..., :3] * 255 / a; im[156:235, 150:268] = o.clip(0, 255).astype(np.uint8); return im
def POSE_NECK(src, view):
    eyes, mouth, chin = FACES[src][view]; T = POSE[src][view == 'q']; m = np.mean([e[0] for e in eyes]) if view == 'f' else None
    dx = (m - T['mid']) if m is not None else ((mouth[0] + mouth[2]) / 2 - T['mid'] if mouth and len(mouth) < 5 else 0); return T['neck'][0] + SHIFT.get((src, view), (dx, 0))[0]
def young(im, view):
    """the platypus's Mahery was drawn grey. He is the same age as all the others, and in the fights he is dark"""
    b = im[..., :3].astype(np.float32); hi, lo = b.max(2), b.min(2); grey = np.clip(1 - ((hi - lo) / (hi + 1) - .16) / .14, 0, 1); y = np.mgrid[0:im.shape[0], 0:im.shape[1]][0]
    grey = cv2.GaussianBlur(grey, (0, 0), 1.6); L = b @ np.array([.11, .59, .3], np.float32); hair = np.clip((262 - y) / 40, 0, 1)[..., None]
    to = (L[..., None] * np.array([.36, .37, .4], np.float32)) * hair + (L[..., None] * np.array([.46, .58, .74], np.float32) * .92) * (1 - hair)
    im[..., :3] = (b * (1 - grey[..., None]) + to * grey[..., None]).clip(0, 255); return im
def beads(im, x, chin, face, over=True):
    """his father's turquoise, on every one of the eleven"""
    H, W = im.shape[:2]; K = 4; x0, y0, w, h = int(x - 100), int(chin - 10), 200, 130; big = cv2.resize(im[y0:y0 + h, x0:x0 + w, :3], None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC); before = big.copy()
    cx, rx, top, ry = (100 + face * 12) * K, (64 if not face else 56) * K, 26 * K, 48 * K; n = 15; r = 7.2 * K
    pts = [(cx - np.cos(t) * rx, top + np.sin(t) * ry) for t in np.linspace(.12, np.pi - .12, n)]
    for i, (a, b) in enumerate(pts): cv2.circle(big, (int(a), int(b + 5 * K)), int(r * 1.05), tuple(float(v) * .5 for v in big[min(h * K - 1, int(b)), min(w * K - 1, max(0, int(a)))]), -1, cv2.LINE_AA)
    tx, ty = pts[n // 2]
    cv2.fillPoly(big, [np.array([(tx - 7 * K, ty + 4 * K), (tx + 7 * K, ty + 4 * K), (tx + 5 * K, ty + 20 * K), (tx - 1 * K, ty + 33 * K), (tx - 5 * K, ty + 18 * K)], np.int32)], (176, 206, 222), cv2.LINE_AA)
    cv2.polylines(big, [np.array([(tx - 7 * K, ty + 4 * K), (tx + 7 * K, ty + 4 * K), (tx + 5 * K, ty + 20 * K), (tx - 1 * K, ty + 33 * K), (tx - 5 * K, ty + 18 * K)], np.int32)], True, (24, 28, 36), 6, cv2.LINE_AA)
    for a, b in pts:
        cv2.circle(big, (int(a), int(b)), int(r), (24, 26, 20), -1, cv2.LINE_AA); cv2.circle(big, (int(a), int(b)), int(r - 6), (118, 112, 34), -1, cv2.LINE_AA); cv2.circle(big, (int(a - 2), int(b - 4)), int(r - 11), (166, 160, 58), -1, cv2.LINE_AA); cv2.circle(big, (int(a - 8), int(b - 9)), 5, (222, 226, 170), -1, cv2.LINE_AA)
    # his braids hang over it
    v = cv2.GaussianBlur(before, (0, 0), 5).max(2).astype(np.float32); hair = np.clip((74 - v) / 14, 0, 1); hair = cv2.GaussianBlur(cv2.morphologyEx(cv2.morphologyEx(hair, cv2.MORPH_OPEN, np.ones((25, 25))), cv2.MORPH_CLOSE, np.ones((21, 21))), (0, 0), 2)[..., None] * over
    big = big * (1 - hair) + before * hair; im[y0:y0 + h, x0:x0 + w, :3] = cv2.resize(big.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA).clip(0, 255); return im

def person(src, id, view, file, post=None):
    im = cv2.imread(f'{ART}{src}/{file}.png', cv2.IMREAD_UNCHANGED); im = dress(clean(im), src, view)
    if src == 'mahery/platypus': im = young(im, view)
    if src == 'mahery/bear' and view == 'b': im = lower_face(im)
    if src == 'mahery/bear' and view != 'b':
        im = quieter_mouth(im, 'mahery/moose/front.png', (322, 186), (362, 270)) if view == 'f' else quieter_mouth(im, 'mahery/moose/left.png', (356, 186), (390, 274))
    if post:
        im = post(im)
        if view == 'b' and id == 'yorrun': g = im[..., :3] @ np.array([.11, .59, .3]); im[..., :3] = (im[..., :3] * .45 + (g * 1.22 + 14)[..., None] * np.array([1.0, .98, .95]) * .55).clip(0, 255)
        if view != 'b': im = paint(im, FACES[src][view][0], FACES[src][view][2], id == 'yorrun')
    if src.startswith('mahery/') and src != 'mahery/default' and view != 'b' and not post: im = beads(im, POSE_NECK(src, view), FACES[src][view][2], 0 if view == 'f' else POSE[src][1]['face'], src != 'mahery/platypus')
    H, W = im.shape[:2]; rig = {'h': H, 'w': W}
    if view == 'b':
        crown = int(np.argmax(im[..., 3].max(1) > 60)); face = POSE[src][1]['face']
        rig.update(face=-face if POSE[src][0] is A_F else 0, neck=[W * .5, crown + 235], waist=H * .45, hip=H * .54, eyes=[], mouth=None, chin=crown + 230, arms=[], legs=[])
        parts = [im]
    else:
        eyes, mouth, chin = FACES[src][view]; T = POSE[src][view == 'q']; m = np.mean([e[0] for e in eyes]) if view == 'f' else None
        dx = (m - T['mid']) if m is not None else ((mouth[0] + mouth[2]) / 2 - T['mid'] if mouth and len(mouth) < 5 else 0); dy = chin - T['chin']
        dx, dy = SHIFT.get((src, view), (dx, dy))
        mv = lambda p: [round(p[0] + dx), round(p[1] + dy)]
        arms = [[mv(p) for p in T['near']], [mv(p) for p in T['far']]]; legs = [[mv(p) for p in l] for l in T['legs']]
        rig.update(face=0 if view == 'f' else T['face'], neck=mv(T['neck']), waist=T['waist'] + dy, hip=T['hip'] + dy, eyes=eyes, mouth=mouth, chin=chin, arms=arms, legs=legs)
        parts, body = [im], im.copy()
        # which pixels are whose: start from the middle of each limb, and let the ink lines decide the rest
        n = rig['neck']; hips = np.mean([l[0] for l in legs], 0) if legs else np.array([n[0], rig['hip']]); hx = hips[0]
        q = view == 'q'; k = .9 if src == 'mahery/default' else 1
        trunk = capsule((H, W), [n, (n[0] * .6 + hx * .4, n[1] + 200), (hx, rig['waist']), (hx, rig['hip'] + 90)], [95 * k, (150 if q else 172) * k, (122 if q else 138) * k, 132 * k])
        for l in legs: trunk = np.maximum(trunk, capsule((H, W), l, (96, 74, 60)))
        if not legs: trunk = np.maximum(trunk, capsule((H, W), [(hx, rig['hip']), (hx, H - 60)], (150, 200)))
        arm_c = [capsule((H, W), arm, [t * k for t in THICK]) for arm in arms]; seen = im[..., 3] > 30
        mark = np.zeros((H, W), np.int32); mark[~seen] = 4
        mark[seen & (trunk > .3) & (trunk > np.maximum(*arm_c) + .12)] = 1
        for i, c in enumerate(arm_c): mark[seen & (c > .38) & (c > trunk + .05) & (c >= arm_c[1 - i])] = 2 + i
        y = np.mgrid[0:H, 0:W][0]
        far_off = seen & (np.maximum(trunk, np.maximum(*arm_c)) < -.35); mark[far_off & (mark == 0)] = 1
        look = im[..., :3].copy(); look[~seen] = 128; own = cv2.watershed(cv2.GaussianBlur(look, (0, 0), 1.2), mark.copy())
        for i, arm in enumerate(arms):
            c, hold = arm_c[i], cv2.morphologyEx(((own == 2 + i) & (arm_c[i] > -.22)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5)))
            hold = cv2.dilate(hold, np.ones((3, 3)))   # the ink line belongs to the arm
            m, l, st, _ = cv2.connectedComponentsWithStats(hold); hold = (l == 1 + np.argmax(st[1:, 4])).astype(np.uint8) if m > 1 else hold
            sy = arm[0][1]; cap = np.clip(capsule((H, W), arm[:2], (80 * k, 62 * k)) / .25, 0, 1)
            top = np.clip((y - (sy + 10)) / 60, 0, 1); soft = cv2.GaussianBlur(hold.astype(np.float32), (0, 0), .8)
            take = np.where(y < sy + 70, soft * top + cap * (1 - top) * (trunk < .75), soft); arm_im = im.copy(); arm_im[..., 3] = (im[..., 3] * take).astype(np.uint8)
            gone = soft * np.clip((y - (sy + 30)) / 50, 0, 1); behind = ((gone > .02) & seen & (trunk > .02)).astype(np.uint8)
            if behind.any(): body[..., :3] = np.where(behind[..., None] > 0, cv2.inpaint(body[..., :3], (cv2.dilate(behind, np.ones((25, 25))) & (cv2.dilate((own != 1).astype(np.uint8), np.ones((3, 3))))).astype(np.uint8), 4, cv2.INPAINT_TELEA), body[..., :3])
            edge = np.clip(trunk / .06, 0, 1); body[..., 3] = (body[..., 3] * (1 - gone * (1 - edge * (behind > 0)))).astype(np.uint8)
            if f'{view}{i}' in SCRAPS.get(src, {}): arm_im = trim(arm_im, arm, SCRAPS[src][f'{view}{i}'])
            parts.append(arm_im)
        m, l, st, _ = cv2.connectedComponentsWithStats((body[..., 3] > 30).astype(np.uint8)); body[..., 3][np.isin(l, [i for i in range(1, m) if st[i, 4] < 6000])] = 0
        parts[0] = body
    return pack(id, view, parts, rig)

# the animals act with their heads. eyes, neck, the length of the head, and which way the side view looks
ANIMALS = {
 'bear': {'f': (E((278,288,17,10),(430,288,17,10)), (355,520), 480), 'q': (E((783,263,13,9),(905,265,10,8)), (640,400), 430, 1)},
 'moose': {'f': (E((402,448,14,11),(569,448,14,11)), (485,640), 500), 'q': (E((263,382,15,11)), (390,450), 340, -1)},
 'boar': {'f': (E((201,280,17,13),(394,280,17,13)), (300,540), 520), 'q': (E((631,265,17,13)), (480,390), 440, 1)},
 'elk': {'f': (E((297,547,14,11),(449,547,14,11)), (371,680), 400), 'q': (E((220,500,14,11)), (345,570), 260, -1)},
 'platypus': {'f': (E((232,233,9,9),(376,233,9,9)), (300,330), 330), 'q': (E((244,167,11,8)), (340,230), 240, -1)},
 'mountainLion': {'f': (E((137,214,21,14),(281,214,21,14)), (210,430), 400), 'q': (E((177,210,15,11),(66,212,7,11)), (310,330), 360, -1)},
 'bobcat': {'f': (E((157,275,23,16),(300,275,23,16)), (228,470), 420), 'q': (E((167,287,17,12),(64,287,7,12)), (290,400), 380, -1)},
 'buffalo': {'f': (E((145,392,14,12),(403,392,14,12)), (275,600), 540), 'q': (E((241,379,15,12)), (400,430), 440, -1)},
 'wolf': {'f': (E((168,265,21,14),(307,265,21,14)), (240,480), 440), 'q': (E((176,245,15,11),(78,249,6,10)), (300,380), 400, -1)},
 'eagle': {'f': (E((341,117,19,17),(481,117,19,17)), (410,330), 270), 'q': (E((659,86,19,16)), (560,280), 260, 1)},
 'falcon': {'f': (E((330,117,29,25),(496,117,29,25)), (410,280), 260), 'q': (E((650,93,31,27)), (560,270), 240, 1)},
}
def animal(id, view, file):
    im = cv2.imread(f'{ART}companions/{id}/{file}.png', cv2.IMREAD_UNCHANGED)
    if id == 'platypus':   # the paper under his feet
        b = im[..., :3].astype(int); H = im.shape[0]; y = np.mgrid[0:H, 0:im.shape[1]][0]
        pale = ((b.min(2) > 105) & (b.max(2) - b.min(2) < 26) & (y > H * (.78 if view == 'f' else .74))).astype(np.uint8)
        im[..., 3][cv2.dilate(cv2.morphologyEx(pale, cv2.MORPH_OPEN, np.ones((5, 5))), np.ones((7, 7))) > 0] = 0
    im = clean(im, id not in ('eagle', 'falcon')); eyes, neck, head, *face = ANIMALS[id][view]; H, W = im.shape[:2]
    rig = dict(h=H, w=W, face=face[0] if face else 0, neck=list(neck), waist=H * .5, hip=H * .6, eyes=eyes, mouth=None, chin=neck[1], arms=[], legs=[], head=head)
    return pack(id, view, [im], rig)

# ---- those who are in no fight: taken out of the film they were drawn in ----
# clip, moment, box around them, what is surely them (polygon), eyes, mouth, chin, neck, head, look
EXTRAS = {
 'oldflat': ('p07', 0, (270, 0, 1020, 512), [(480,20),(530,60),(700,60),(735,20),(745,200),(800,320),(870,360),(960,430),(985,505),(300,505),(330,420),(420,350),(460,200)], E((560,197,22,10),(640,197,22,10)), (558,282,655,282), 345, (600,350), 300, 0),
 'rill': ('c4d', 0, (395, 0, 1085, 512), [(520,30),(720,20),(750,190),(860,230),(985,400),(1040,505),(450,505),(480,330),(540,280)], E((568,168,20,12),(650,166,20,12)), None, 350, (650,330), 330, -1),
 'rillsad': ('c4j', 0, (555, 0, 1110, 512), [(650,60),(800,50),(830,180),(960,240),(1050,440),(1090,505),(580,505),(600,330),(690,250)], E((702,163,17,9),(767,163,17,9)), (706,236,770,240), 285, (770,270), 260, -1),
 'boy': ('p14', 0, (205, 0, 930, 512), [(480,10),(680,10),(770,180),(790,330),(890,460),(900,505),(290,505),(330,440),(380,330),(420,130)], E((523,200,24,12),(637,199,24,12)), (538,320,614,320), 382, (578,410), 380, 0),
 'rillback': ('c4l', 0, (440, 0, 720, 512), [(548,25),(600,25),(640,120),(660,300),(630,480),(530,480),(505,300),(515,120)], [], None, 120, (574,130), 110, 0),
 'sonman': ('k05', 0, (290, 0, 1010, 512), [(480,20),(740,20),(820,260),(960,360),(990,420),(330,430),(420,340),(530,260)], E((562,130,22,12),(660,130,22,12)), (582,240,668,240), 300, (620,330), 300, 0),
}
def extra(id):
    clip, t, (x0, y0, x1, y1), poly, eyes, mouth, chin, neck, head, look = EXTRAS[id]
    v = cv2.VideoCapture(next(p for p in (f'{ART}movie/{clip}.mp4', f'{ROOT}/tools/art/footage/{clip}.mp4') if os.path.exists(p))); v.set(cv2.CAP_PROP_POS_MSEC, t * 1000); ok, im = v.read(); H, W = im.shape[:2]
    m = np.full((H, W), cv2.GC_BGD, np.uint8); m[y0:y1, x0:x1] = cv2.GC_PR_BGD
    p = np.array(poly, np.int32); cv2.fillPoly(m, [p], cv2.GC_PR_FGD); sure = np.zeros((H, W), np.uint8); cv2.fillPoly(sure, [p], 1); m[cv2.erode(sure, np.ones((45, 45))) > 0] = cv2.GC_FGD
    cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    a = ((m == 1) | (m == 3)).astype(np.uint8); a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((5, 5))); a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((9, 9)))
    n, l, st, _ = cv2.connectedComponentsWithStats(a); a = (l == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    inv = 1 - a; n, l, st, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        if st[i, 4] < 900: a[l == i] = 1
    if id == 'rillback': a[cv2.morphologyEx((im.min(2) > 222).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5))) > 0] = 0
    if id == 'boy': # the red sky is off his hair and off the side of his face
        g = im.astype(np.float32); red = np.clip((g[..., 2] / (g[..., 1] + 6) - 1.75) / .8, 0, 1)[..., None]; l = (g @ np.array([.11, .59, .3], np.float32))[..., None]; im = (g * (1 - red) + l * np.array([.62, .7, 1.0], np.float32) * .95 * red).clip(0, 255).astype(np.uint8)
    if id not in ('boy', 'oldflat'): # everybody in the present is painted; the boy is still the past
        im = oils(im, a); im[..., 3] = clean(im.copy(), False)[..., 3]; two = lambda p: [v * 2 if isinstance(v, (int, float)) else v for v in p]; H, W, chin, head, neck = H * 2, W * 2, chin * 2, head * 2, two(neck); eyes = [two(e) for e in eyes]; mouth = mouth and two(mouth)
        if id == 'rillback': yy = np.where(im[..., 3] > 9)[0]; im, H = im[:yy.max() + 1], int(yy.max()) + 1
        rig = dict(h=H, w=W, face=look, neck=list(neck), waist=H * 1.2, hip=H * 1.5, eyes=eyes, mouth=mouth, chin=chin, arms=[], legs=[], head=head); return pack(id, 'f', [im], rig)
    im = np.dstack([im, a * 255]); im = dry(im, eyes) if id == 'boy' else im; g = im.astype(np.int32); yy, xx = np.mgrid[0:H, 0:W]; el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)) # no rag of sky left along the hair
    side = (id == 'boy') & (xx > 660) & (yy < 425); rag = (side & (g[..., 2] > 46) & (g[..., 2] > g[..., 0] + 12) & (cv2.distanceTransform(a, cv2.DIST_L2, 5) < 34)).astype(np.uint8); b = a.copy(); b[rag > 0] = 0; b = cv2.morphologyEx(b, cv2.MORPH_OPEN, el(27)); a = np.where(side, b, cv2.morphologyEx(a, cv2.MORPH_OPEN, el(5))).astype(np.uint8)
    n, l, st, _ = cv2.connectedComponentsWithStats(a); a = (l == 1 + np.argmax(st[1:, 4])).astype(np.float32); big = lambda q: cv2.resize(q, (W * 2, H * 2), interpolation=cv2.INTER_CUBIC); al = np.clip((cv2.GaussianBlur(big(a), (0, 0), 4) - .52) / .22, 0, 1)
    im = np.dstack([cv2.bilateralFilter(big(im[..., :3]), 7, 18, 5), (al * 255).astype(np.uint8)]); two = lambda p: [v * 2 for v in p]; H, W, chin, head, neck, eyes, mouth = H * 2, W * 2, chin * 2, head * 2, two(neck), [two(e) for e in eyes], two(mouth)
    rig = dict(h=H, w=W, face=look, neck=list(neck), waist=H * 1.2, hip=H * 1.5, eyes=eyes, mouth=mouth, chin=chin, arms=[], legs=[], head=head)
    return pack(id, 'f', [im], rig)

def oils(im, a, light=(-.75, .55)):
    """a flat cartoon at twice the size, painted like the people of the model sheets: the black outline goes brown
    and thin, cheeks and folds are rounded with light, and hair and fur are laid in strand by strand"""
    K = 2; H, W = im.shape[0] * K, im.shape[1] * K
    f = cv2.resize(im, (W, H), interpolation=cv2.INTER_CUBIC); f = cv2.bilateralFilter(f, 9, 26, 7).astype(np.float32)
    al = cv2.GaussianBlur(cv2.resize(a.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR), (0, 0), 3.6); al = np.clip((al - .5) / .3, 0, 1)
    inside = al[..., None]; far_col = cv2.GaussianBlur(f * inside, (0, 0), 9) / (cv2.GaussianBlur(al, (0, 0), 9)[..., None] + 1e-3)
    g = f @ np.array([.114, .587, .299], np.float32); el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    line = np.clip((cv2.morphologyEx(g, cv2.MORPH_BLACKHAT, el(19)) - 16) / 34, 0, 1)
    body = cv2.GaussianBlur(cv2.morphologyEx(f, cv2.MORPH_CLOSE, el(17)), (0, 0), 1.6)
    b_, g_, r_ = body[..., 0], body[..., 1], body[..., 2]; skin = cv2.GaussianBlur((np.clip((r_ - b_ * 1.18 - 12) / 22, 0, 1) * np.clip((r_ - 74) / 26, 0, 1) * np.clip((b_ - g_ * .62) / (g_ * .1 + 1), 0, 1)), (0, 0), 6)
    keep = line * (.62 - .16 * skin); f = f * (1 - line[..., None]) + (body * np.array([.34, .37, .46], np.float32) * keep[..., None] + body * (1 - keep[..., None])) * line[..., None]
    # the shapes, from what the pen had closed in
    far = np.minimum(cv2.distanceTransform(((line < .55) & (al > .5)).astype(np.uint8), cv2.DIST_L2, 5), 60); h = sum(cv2.GaussianBlur(np.sqrt(np.clip(1 - (1 - np.minimum(far, r) / r) ** 2, 0, 1)) * r, (0, 0), s) * w for r, s, w in ((60, 9, .75), (22, 4, .5)))
    gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=.125), cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=.125); n = np.sqrt(gx * gx + gy * gy + .7); lit = -(gx * light[0] - gy * light[1]) / n * -1
    lum = cv2.GaussianBlur(f @ np.array([.114, .587, .299], np.float32), (0, 0), 14)[..., None]; f = f * (1 + (.30 * lit - .16 * (1 - np.clip(far / 26, 0, 1)))[..., None])
    f = f + np.array([20, 27, 38], np.float32) * np.clip(1 - (f @ np.array([.114, .587, .299], np.float32)) / 46, 0, 1)[..., None]   # hair is never quite black
    # strands: the same pen as everybody else's, strong in hair and fur and faint on a face
    e = engrave(np.clip(f, 0, 255).astype(np.uint8), 1.0).astype(np.float32) / np.maximum(f.clip(1, 255), 1); k = (.6 - .5 * skin)[..., None]; f = f * (1 + (e.clip(.3, 1.7) - 1) * k)
    q = (f @ np.array([.114, .587, .299], np.float32))[..., None]; f = q + (f - q) * (.80 + .06 * skin[..., None]); f = f * (1 - .12 * np.clip((f.min(2, keepdims=True) - 170) / 60, 0, 1))
    edge = np.clip((.98 - cv2.GaussianBlur(al, (0, 0), 4)) / .5, 0, 1)[..., None]; f = f * (1 - edge * .75) + far_col * .62 * edge * .75
    return np.dstack([f.clip(0, 255), al * 255]).astype(np.uint8)

def dry(im, eyes):
    """the same boy three nights later: the tears are gone from under his eyes"""
    m = np.zeros(im.shape[:2], np.uint8); b = im[..., :3].astype(np.float32); H, W = m.shape; y, x = np.mgrid[0:H, 0:W]
    for e in eyes: m |= ((np.abs(x - e[0]) < 34) & (y > e[1] + 13) & (y < e[1] + 122)).astype(np.uint8)
    pale = (b.min(2) > 96).astype(np.uint8) & m; pale = cv2.dilate(pale, np.ones((11, 9))) & m; im[..., :3] = cv2.inpaint(im[..., :3], pale, 5, cv2.INPAINT_TELEA); return im
def holes(im):
    """the paper that still shows between hair and feathers"""
    b = im[..., :3].astype(int); m = ((b.min(2) > 205) & (b.max(2) - b.min(2) < 30) & (im[..., 3] > 0)).astype(np.uint8); n, l, s, c = cv2.connectedComponentsWithStats(m)
    keep = np.isin(l, [i for i in range(1, n) if s[i][4] > 18 and c[i][1] < 330 and c[i][0] < 600]).astype(np.uint8); im[..., 3] = (im[..., 3] * (1 - cv2.GaussianBlur(cv2.dilate(keep, np.ones((5, 5))).astype(np.float32), (0, 0), .8))).astype(np.uint8); return im
def engrave(im, k=.2):
    """the pen strokes of the model sheets, laid along the forms of a flat drawing"""
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); b = cv2.GaussianBlur(g, (0, 0), 2)
    gx, gy = cv2.Sobel(b, cv2.CV_32F, 1, 0), cv2.Sobel(b, cv2.CV_32F, 0, 1); J = [cv2.GaussianBlur(q, (0, 0), 9) for q in (gx * gx, gy * gy, gx * gy)]
    th = .5 * np.arctan2(2 * J[2], J[0] - J[1]) + np.pi / 2; dx, dy = np.cos(th), np.sin(th); H, W = g.shape
    noise = np.random.default_rng(4).random((H, W)).astype(np.float32); y, x = np.mgrid[0:H, 0:W].astype(np.float32); out = np.zeros_like(g)
    for s in (1, -1):
        px, py = x.copy(), y.copy()
        for _ in range(11): out += cv2.remap(noise, px, py, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); vx, vy = cv2.remap(dx, px, py, cv2.INTER_NEAREST), cv2.remap(dy, px, py, cv2.INTER_NEAREST); px += s * vx; py += s * vy
    out = (out - cv2.GaussianBlur(out, (0, 0), 6)); out /= out.std() + 1e-3
    shade = np.clip((205 - g) / 150, .15, 1); f = 1 + k * shade * np.clip(out, -1.6, 1.2) * .6
    return np.clip(im * f[..., None], 0, 255).astype(np.uint8)

def chief(im):
    """Yorrun: a wolf man with a white mane, twenty hard years and red across his eyes"""
    global _age
    import importlib.util
    src = open(ROOT + '/tools/art/old-chief.py').read(); src = src[src.index('def age'):src.index("for d,s,q in")]; ns = {'cv2': cv2, 'np': np}; exec(src, ns)
    return ns['age'](im, 2.3)
def warrior(im):
    """one of Yorrun's men: the same wolf hood, brown instead of grey, and ash across the eyes instead of red"""
    b = im[..., :3].astype(np.float32); hi, lo = b.max(2), b.min(2); grey = np.clip(1 - ((hi - lo) / (hi + 1) - .22) / .16, 0, 1); grey = cv2.GaussianBlur(grey, (0, 0), 1.6)[..., None]; L = (b @ np.array([.11, .59, .3], np.float32))[..., None]
    im[..., :3] = (b * (1 - grey) + L * np.array([.42, .6, .84], np.float32) * .86 * grey).clip(0, 255); return im
def paint(im, eyes, chin, red=True):
    b = im[..., :3].astype(np.float32); y, x = np.mgrid[0:im.shape[0], 0:im.shape[1]].astype(np.float32); ey = np.mean([e[1] for e in eyes]); l, r = min(e[0] for e in eyes), max(e[0] for e in eyes)
    warm = np.clip((b[..., 2] - b[..., 0] - 26) / 26, 0, 1); rag = np.random.default_rng(2).random(im.shape[1]).astype(np.float32); rag = cv2.GaussianBlur(rag[None], (0, 0), 3)[0]; rag = (rag - rag.mean()) / rag.std()
    low = ey + 15 + rag[x.astype(int)] * 5; band = np.clip((y - ey + 25) / 4, 0, 1) * np.clip((low - y) / 4, 0, 1) * np.clip((x - l + 34) / 8, 0, 1) * np.clip((r + 34 - x) / 8, 0, 1)
    for e in eyes: band *= np.clip((((x - e[0]) / (e[2] + 1)) ** 2 + ((y - e[1]) / (e[3] + 1)) ** 2 - .8) / .5, 0, 1)
    m = (band * warm * .85)[..., None]; L = (b @ np.array([.11, .59, .3], np.float32))[..., None]; red = L * (np.array([.30, .24, 1.12], np.float32) if red else np.array([.3, .3, .32], np.float32))
    b = b * (1 - m) + red * m
    # and the years: brows gone white, bags under the eyes, crow's feet, hollow cheeks, deep lines from the nose to the mouth and on down
    q = (chin - ey) / 100; line = np.zeros(im.shape[:2], np.uint8); lit = line.copy(); hollow = np.zeros(im.shape[:2], np.float32)
    def stroke(pts, a, w=1):
        pts = np.array(pts, np.float32); t = np.linspace(0, 1, 14)[:, None]; c = (1 - t) ** 2 * pts[0] + 2 * t * (1 - t) * pts[1] + t ** 2 * pts[2]
        cv2.polylines(line, [np.int32(c * 8)], False, a, w, cv2.LINE_AA, 3); cv2.polylines(lit, [np.int32((c + [1.6, 1.8]) * 8)], False, a // 2, w, cv2.LINE_AA, 3)
    for e in eyes:
        o = 1 if e[0] > (l + r) / 2 else -1; x0 = e[0]
        for k in (0, 1, 2): stroke([(x0 - o * 15, ey + 9 + k * 6), (x0, ey + (17 + k * 7)), (x0 + o * (18 - k * 2), ey + 9 + k * 5)], 235 - k * 60, 2 if k == 0 else 1)
        for k in (-1, 0, 1, 2): stroke([(x0 + o * 20, ey + 2 + k * 3), (x0 + o * 27, ey + 1 + k * 6), (x0 + o * 34, ey + k * 9)], 190)
        stroke([(x0 - o * 19, ey + 32 * q), (x0 - o * 5, ey + 42 * q), (x0 - o * 5, ey + 57 * q)], 215, 2)
        stroke([(x0 + o * 1, ey + 40 * q), (x0 + o * 9, ey + 54 * q), (x0 + o * 5, ey + 72 * q)], 130)
        stroke([(x0 - o * 9, ey + 63 * q), (x0 - o * 5, ey + 69 * q), (x0 - o * 8, ey + 78 * q)], 120)
        hollow += np.exp(-(((x - x0 - o * 8) / 9) ** 2 + ((y - ey - 52 * q) / (17 * q)) ** 2))
        brow = np.exp(-(((x - x0) / 22) ** 4 + ((y - ey + 15) / 7) ** 4)) * np.clip((95 - L[..., 0]) / 40, 0, 1); b = b * (1 - brow[..., None] * .8) + np.array([205, 212, 220], np.float32) * brow[..., None] * .8
    warm = warm[..., None]; hollow = hollow.clip(0, 1)[..., None] * warm * .3; b = b * (1 - hollow)
    up = (cv2.GaussianBlur(lit, (0, 0), .8) / 255. * .5)[..., None] * warm; b = b * (1 - up) + (b * 1.25 + 12) * up
    m = (cv2.GaussianBlur(line, (0, 0), .55) / 255. * .9)[..., None] * warm; b = b * (1 - m) + b * np.array([.22, .25, .32], np.float32) * m
    im[..., :3] = b.clip(0, 255); return im

def pack(id, view, parts, rig):
    if (id, view) == ('mahery-eagle', 'f'): parts = [holes(parts[0]), *parts[1:]]
    boxes, x, H = [], 0, 0
    for p in parts:
        ys, xs = np.where(p[..., 3] > 3); x0, x1, y0, y1 = max(0, xs.min() - 2), xs.max() + 3, max(0, ys.min() - 2), ys.max() + 3
        c = p[y0:y1, x0:x1]; boxes.append([x, 0, int(c.shape[1]), int(c.shape[0]), int(x0), int(y0)]); x += c.shape[1] + 4; H = max(H, c.shape[0])
    sheet = np.zeros((H, x, 4), np.uint8)
    for p, (X, Y, w, h, x0, y0) in zip(parts, boxes): c = p[y0:y0 + h, x0:x0 + w]; sheet[Y:Y + h, X:X + w] = c[:h, :w]
    cv2.imwrite(f'{OUT}{id}-{view}.webp', sheet, [cv2.IMWRITE_WEBP_QUALITY, 88])
    rig.setdefault('head', 228); rig.update(parts=boxes, sheet=[x, H]); return json.loads(json.dumps(rig, default=float))

def props():
    """the few things that pass from hand to hand"""
    out = {}; K = 3
    def done(id, im):
        im = cv2.resize(im, None, fx=1 / K, fy=1 / K, interpolation=cv2.INTER_AREA); c = engrave(im[..., :3].copy(), .16); H, W = im.shape[:2]
        rig = dict(h=H, w=W, face=0, neck=[W / 2, H / 2], waist=H / 2, hip=9e3, eyes=[], mouth=None, chin=H, arms=[], legs=[], head=H); out[id] = {'f': pack(id, 'f', [np.dstack([c, im[..., 3]])], rig)}
    def blob(im, pts, col, ink=(14, 18, 26), t=5):
        p = np.array(pts, np.float32) * K; q = np.array([p[(i + j) % len(p)] * (1 - k) ** 2 / 2 + p[(i + 1 + j) % len(p)] * (.5 + k - k * k) + p[(i + 2 + j) % len(p)] * k * k / 2 for i in range(len(p)) for j in (0,) for k in np.linspace(0, .9, 9)], np.int32)
        m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [q], 255, cv2.LINE_AA); y = np.mgrid[0:im.shape[0], 0:im.shape[1]][0]; lo, hi = q[:, 1].min(), q[:, 1].max(); f = 1.18 - .5 * ((y - lo) / max(1, hi - lo)).clip(0, 1)
        c = (np.array(col, np.float32)[None, None] * f[..., None]); a = m[..., None] / 255.; im[..., :3] = (im[..., :3] * (1 - a) + c * a).clip(0, 255); im[..., 3] = np.maximum(im[..., 3], m); cv2.polylines(im, [q], True, (*ink, 255), t, cv2.LINE_AA)
    rng = np.random.default_rng(3)
    # dried meat, in a fold of hide
    im = np.zeros((190 * K, 270 * K, 4), np.uint8)
    blob(im, [(6,84),(70,66),(150,52),(262,70),(232,112),(248,164),(196,136),(140,180),(92,138),(30,170),(38,118)], (56, 86, 124))
    for f in (((60,120),(30,166)), ((196,120),(244,160)), ((150,130),(140,176)), ((200,84),(256,72))): cv2.line(im, tuple(int(v * K) for v in f[0]), tuple(int(v * K) for v in f[1]), (30, 46, 70, 255), 4, cv2.LINE_AA)
    for i, (x, y, l, r) in enumerate(((52, 76, 150, -9), (70, 58, 140, 7), (44, 96, 170, -3), (84, 74, 128, -14), (62, 112, 150, 2))):
        c, s = np.cos(np.radians(r)), np.sin(np.radians(r)); wide = 13 + (i % 3) * 3; top = [(t * l, rng.normal(0, 4)) for t in np.linspace(0, 1, 9)]; low = [(t * l, wide + rng.normal(0, 3.4)) for t in np.linspace(1, 0, 9)]
        blob(im, [(x + a * c - b * s, y + a * s + b * c) for a, b in top + low], (28 + i * 4, 36 + i * 5, 70 + i * 9))
        for g in range(3):
            a = [(x + t * l * c - (4 + g * 4) * s, y + t * l * s + (4 + g * 4) * c + rng.normal(0, 1.2)) for t in np.linspace(.06, .94, 14)]; cv2.polylines(im, [(np.array(a) * K).astype(np.int32)], False, (18, 20, 40, 255) if g % 2 else (70, 84, 140, 255), 2, cv2.LINE_AA)
    done('food', im)
    # a purse of hide, tied at the neck
    im = np.zeros((200 * K, 170 * K, 4), np.uint8)
    blob(im, [(48,20),(66,34),(84,16),(104,34),(124,22),(112,58),(60,58)], (58, 92, 140)); blob(im, [(62,54),(110,54),(150,110),(142,170),(86,186),(28,170),(20,108)], (48, 80, 126))
    for x in (60, 78, 96, 112): cv2.line(im, (x * K, 62 * K), ((int(86 + (x - 86) * 1.7)) * K, 104 * K), (24, 38, 62, 255), 4, cv2.LINE_AA)
    blob(im, [(56,50),(114,50),(116,62),(54,62)], (90, 130, 170)); done('purse', im)
    return out

def main():
    os.makedirs(OUT, exist_ok=True); data = json.load(open(DATA)) if os.path.exists(DATA) else {}
    jobs = [(f'mahery/{a}', f'mahery-{a}') for a in BEASTS] + [('mahery/default', 'man')] + [(f'enemies/{k}', v) for k, v in LEADERS.items()]
    for src, id in jobs:
        if only and id not in only: continue
        data[id] = {v: person(src, id, v, f) for v, f in (('f', 'front'), ('q', 'left'), ('b', 'right'))}; print(id)
    if not only or 'yorrun' in only: data['yorrun'] = {v: person('mahery/wolf', 'yorrun', v, f, chief) for v, f in (('f', 'front'), ('q', 'left'), ('b', 'right'))}
    if not only or 'warrior' in only: data['warrior'] = {v: person('mahery/wolf', 'warrior', v, f, warrior) for v, f in (('f', 'front'), ('q', 'left'), ('b', 'right'))}
    for id in EXTRAS:
        if not only or id in only: data[id] = {'f': extra(id)}
    for id in ANIMALS:
        if only and id not in only: continue
        data[id] = {v: animal(id, v, f) for v, f in (('f', 'front'), ('q', 'left'))}; print(id)
    if not only or 'props' in only: data.update(props())
    data.pop('sonboy', None)
    json.dump(data, open(DATA, 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
