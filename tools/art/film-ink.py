"""Inks the film's figures: every painted drawing in tools/art/painted becomes a flat-shaded cartoon one with
a pen line round it, like the country it stands in, and goes to public/art/cast. Run it after any tool that
makes or mends a figure (those write the painted ones). Names as arguments do only those.

    python3 tools/art/film-ink.py [name ...] [--part=0/3]
    python3 tools/art/film-ink.py --fights [name ...]      the same for the fights and the menus: the painted fight sheets,
                                                           standing pictures and portraits in tools/art/painted/fights
The platypus was a photograph, which no pen can save: film-platypus.py draws him anew.
"""
import importlib.util, json, os, sys
import cv2, numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); SRC = os.path.join(ROOT, 'tools/art/painted'); OUT = os.path.join(ROOT, 'public/art/cast')
# animals are drawn with a pen already, in short strokes: only the strong ones are kept
BEASTS = 'bear moose boar elk platypus mountainLion bobcat buffalo wolf eagle falcon'.split()
INK = np.array([.085, .055, .09])

def save(name, a, q):
    # the outline takes most of the room; half its exactness looks the same
    Image.fromarray(cv2.cvtColor(a, cv2.COLOR_BGRA2RGBA)).save(os.path.join(OUT, name), quality=q, alpha_quality=50, method=6)

def st(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def ink(a, scale=1.7, bands=4, sig=1.35, gain=1.12, sat=1.18, thr=.024, line=1.6, strength=.95, least=0, flat=5):
    """a: BGRA, 0 to 255. least: strokes smaller than this are left out. flat: how large a patch of fur or skin becomes one colour"""
    h, w = a.shape[:2]; size = (round(w * scale), round(h * scale))
    solid = (a[..., 3] > 127).astype(np.float32); rgb = a[..., :3].astype(np.float32)
    # the colour runs on past the edge, so that nothing of the empty sheet gets into the lines
    fill = rgb * solid[..., None]; n = solid.copy()
    for s in (2, 6, 18):
        k = cv2.GaussianBlur(n, (0, 0), s)[..., None]; near = cv2.GaussianBlur(fill, (0, 0), s) / (k + 1e-4)
        hole = (n < .5) & (k[..., 0] > .02); fill[hole] = near[hole]; n[hole] = 1
    al = cv2.resize(a[..., 3].astype(np.float32) / 255, size, interpolation=cv2.INTER_CUBIC).clip(0, 1)
    base = cv2.resize(fill, size, interpolation=cv2.INTER_LANCZOS4).clip(0, 255).astype(np.uint8); body = al > .5
    if not body.any(): return np.dstack([base, (al * 255).astype(np.uint8)])
    f = base
    for _ in range(3): f = cv2.bilateralFilter(f, 9, 34, 7)
    f = cv2.medianBlur(f, flat); f = cv2.medianBlur(f, flat)
    hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV_FULL).astype(np.float32); v = hsv[..., 2] / 255
    lo, hi = np.percentile(v[body], [4, 97.5]); q = np.clip((v - lo) / max(hi - lo, .05), 0, 1.15) * bands
    q = (np.floor(q) + st(.36, .64, q - np.floor(q))) / bands
    hsv[..., 2] = np.clip((lo + q * (hi - lo)) * gain, 0, 1) * 255; hsv[..., 1] = np.clip(hsv[..., 1] * sat, 0, 255)
    c = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR_FULL).astype(np.float32) / 255
    g = cv2.cvtColor(base, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255; g = cv2.GaussianBlur(g, (0, 0), sig * .55)
    d = cv2.GaussianBlur(g, (0, 0), sig) - cv2.GaussianBlur(g, (0, 0), sig * 2.7); pen = st(-thr * .45, -thr * 2, d) * strength
    if least:
        _, lb, s, _ = cv2.connectedComponentsWithStats((pen > .3).astype(np.uint8), connectivity=8); keep = s[:, 4] >= least; keep[0] = False; pen = pen * cv2.dilate(keep[lb].astype(np.uint8), np.ones((3, 3), np.uint8))
    # the outline: where the drawing really ends, and not where it was cut to be jointed, which is soft
    r = int(round(line * 2)) | 1; k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)); inner = cv2.erode(al, k)
    hard = st(.75, .15, inner); k3 = np.ones((3, 3), np.uint8); steep = cv2.dilate(al, k3) - cv2.erode(al, k3)
    steep = cv2.GaussianBlur(cv2.dilate((steep > .42).astype(np.float32), k), (0, 0), 1.2); pen = np.maximum(pen, hard * st(.25, .7, steep))
    c = c * (1 - pen[..., None]) + INK * pen[..., None]
    out = (c * 255).clip(0, 255).astype(np.uint8); al8 = (al * 255).clip(0, 255).astype(np.uint8)
    return np.dstack([out, al8])

spec = importlib.util.spec_from_file_location('platypus', os.path.join(ROOT, 'tools/art/film-platypus.py')); platypus = importlib.util.module_from_spec(spec); spec.loader.exec_module(platypus)
FIGHTS = os.path.join(SRC, 'fights'); SOFT = {'thr': .05, 'sat': 1.2, 'gain': 1.18, 'strength': .85}

def small(cut, scale=2, edge=cv2.BORDER_CONSTANT, **how):
    """inked large and brought back to its own size, so that the lines are fine and clean"""
    h, w = cut.shape[:2]; m = 12; f = ink(cv2.copyMakeBorder(cut, m, m, m, m, edge, value=(0, 0, 0, 0)), scale=scale, **how)
    return shrink(f[m * scale:-m * scale, m * scale:-m * scale], w, h)
def shrink(f, w, h):
    f = f.astype(np.float32); f[..., :3] *= f[..., 3:] / 255; f = cv2.resize(f, (w, h), interpolation=cv2.INTER_AREA); f[..., :3] = f[..., :3] * 255 / np.maximum(f[..., 3:], 1)
    return f.clip(0, 255).round().astype(np.uint8)

def fights(args, i, n):
    atlas = json.load(open(os.path.join(ROOT, 'src/data/fighterAtlas.json'))); read = lambda d, who: cv2.imread(os.path.join(FIGHTS, d, who + '.webp'), cv2.IMREAD_UNCHANGED)
    for who in [k for k in [*atlas, 'man'] if not args or k in args][i::n]:
        how = SOFT if who in BEASTS or who.startswith('beast-') else {}
        if who in atlas:
            a = read('fighters', who); out = np.zeros_like(a)
            for k, (x, y, w, h, *_) in enumerate(atlas[who]['poses']):
                out[y:y + h, x:x + w] = shrink(platypus.pose(a, atlas[who], k), w, h) if who == 'platypus' else small(a[y:y + h, x:x + w], line=2.1, sig=1.5, least=60, flat=9, **how)
            save(f'../fighters/{who}.webp', out, 78)
        still = read('stills', who)
        if who == 'platypus':   # his menu pictures are cut from his first pose
            big = platypus.pose(a, atlas[who], 0, 3); H, W = big.shape[:2]; save(f'../stills/{who}.webp', shrink(big, still.shape[1], still.shape[0]), 88)
            s = round(.8 * H); P = s; big = cv2.copyMakeBorder(big, P, P, P, P, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)); x, y = P + round(.7 * W), P + round(-.03 * H); save(f'../portraits/{who}.webp', shrink(big[y:y + s, x:x + s], 160, 160), 88); continue
        save(f'../stills/{who}.webp', small(still, line=1.7, sig=1.35, least=40, flat=7, **how), 88)
        face = read('portraits', who)
        if face is not None: save(f'../portraits/{who}.webp', small(face, 3, cv2.BORDER_REPLICATE, line=2.4, sig=1.9, least=50, flat=9, **how), 88)

def main():
    args = [x for x in sys.argv[1:] if not x.startswith('--')]; part = next((x[7:] for x in sys.argv if x.startswith('--part=')), '0/1'); i, n = map(int, part.split('/')); cv2.setNumThreads(1)
    if '--fights' in sys.argv: return fights(args, i, n)
    for f in sorted(x for x in os.listdir(SRC) if x.endswith('.webp') and (not args or x[:-5] in args))[i::n]:
        a = cv2.imread(os.path.join(SRC, f), cv2.IMREAD_UNCHANGED); who = f[:-5].rsplit('-', 1)[0]
        o = platypus.view(f[:-5].rsplit('-', 1)[1], a) if who == 'platypus' else ink(a, **({**SOFT, 'least': 90, 'flat': 9} if who in BEASTS else {'least': 36, 'flat': 7}))
        save(f, o, 80)

if __name__ == '__main__': main()
