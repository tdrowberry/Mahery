"""Give each of the film's people his whole hand back, and a whole thigh behind it.

On the model sheets the near hand hangs in front of the thigh, and film-cast.py left the thumb on the leg.
Nobody saw it while the arms hung still; now that they swing, it has to go with the arm. The thumbs are
marked by hand below. The thigh behind is painted in from the fur, scales or cloth beside it.
Run once after film-cast.py and before film-legs.py: python3 tools/art/film-thumbs.py [debug-folder]
"""
import json, os, sys
import cv2
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WOLF = [[(454, 767), (441, 787), (434, 807), (418, 827), (409, 855), (410, 879), (422, 885), (426, 863), (436, 852), (450, 827), (457, 811)], [(458, 900), (442, 915), (428, 929), (431, 934), (450, 927), (461, 921)]]
THUMB = {
    'mahery-bear': [[(163, 722), (180, 733), (194, 755), (198, 775), (205, 795), (207, 815), (201, 837), (193, 838), (190, 815), (186, 802), (170, 795), (160, 790)]],
    'mahery-moose': [[(198, 806), (214, 816), (230, 838), (236, 862), (246, 893), (242, 916), (228, 918), (217, 899), (205, 891), (196, 888)]],
    'mahery-boar': [[(181, 738), (197, 753), (209, 777), (210, 797), (203, 815), (192, 807), (188, 787), (172, 781)]],
    'mahery-elk': [[(205, 828), (219, 842), (229, 868), (234, 896), (231, 922), (218, 918), (214, 892), (200, 880)]],
    'mahery-platypus': [[(155, 733), (173, 753), (184, 779), (192, 811), (190, 841), (178, 845), (172, 815), (154, 807)]],
    'mahery-mountainLion': [[(206, 739), (223, 759), (231, 777), (244, 797), (246, 821), (236, 847), (229, 827), (224, 809), (202, 797)]],
    'mahery-bobcat': [[(173, 734), (185, 750), (193, 768), (198, 788), (193, 808), (181, 804), (179, 790), (176, 780), (164, 776)]],
    'mahery-buffalo': [[(180, 764), (197, 776), (206, 798), (210, 822), (206, 846), (194, 840), (189, 814), (175, 808)]],
    'mahery-eagle': [[(161, 769), (189, 785), (214, 826), (227, 859), (217, 905), (205, 885), (199, 855), (181, 841), (169, 829)]],
    'man': [],
    'mahery-wolf': WOLF, 'yorrun': WOLF, 'warrior': WOLF,
    'mahery-falcon': [[(460, 737), (446, 747), (438, 769), (421, 789), (412, 817), (414, 843), (426, 853), (432, 825), (442, 809), (458, 777)], [(464, 873), (446, 887), (432, 903), (442, 907), (466, 898)]],
    'drevik': [[(462, 721), (443, 737), (434, 758), (420, 779), (414, 807), (415, 833), (425, 837), (432, 815), (440, 801), (460, 781)], [(465, 855), (450, 867), (438, 883), (448, 889), (465, 881)]],
    'skarrow': [[(460, 720), (443, 736), (436, 762), (422, 782), (414, 814), (417, 844), (428, 852), (433, 826), (442, 808), (460, 784)], [(464, 874), (448, 886), (432, 898), (438, 904), (464, 894)]],
    'corvath': [[(460, 721), (443, 737), (436, 759), (423, 779), (414, 807), (415, 841), (427, 851), (432, 827), (440, 809), (460, 785)], [(464, 875), (447, 887), (434, 899), (440, 904), (464, 894)]],
}
# where a tail grows out from behind the hand: the line of its back, from the hip
BACK = {**{w: [(474, 742), (492, 790), (516, 836), (548, 872), (592, 902), (650, 942)] for w in ('mahery-wolf', 'yorrun', 'warrior')},
        **{w: [(474, 722), (500, 768), (532, 802), (566, 822)] for w in ('mahery-falcon', 'skarrow', 'corvath')}, 'drevik': [(478, 668), (500, 715), (530, 765), (566, 796)]}

# the outside of the thigh where the hand hung in front of it, from above it to below
THIGH = {'mahery-bear': [(165, 705), (165, 930)], 'mahery-moose': [(174, 790), (188, 995)], 'mahery-boar': [(166, 682), (159, 925)], 'mahery-elk': [(188, 800), (184, 1020)], 'mahery-platypus': [(144, 703), (144, 923)], 'mahery-mountainLion': [(182, 709), (194, 925)],
         'mahery-bobcat': [(153, 688), (144, 900)], 'mahery-buffalo': [(165, 722), (161, 946)], 'mahery-eagle': [(161, 747), (148, 950)], 'man': [(127, 660), (120, 740), (108, 850)]}
# bits of the thigh that were left on the hand, under the claws
SCRAP = {'mahery-boar': [(189, 846), (193, 853), (178, 860), (172, 872), (172, 891), (160, 893), (158, 950), (240, 950), (240, 846)], 'mahery-elk': [(216, 976), (219, 984), (204, 982), (196, 984), (190, 1002), (182, 1003), (180, 1060), (260, 1060), (260, 976)],
         'mahery-platypus': [(170, 893), (172, 901), (160, 902), (150, 908), (140, 908), (138, 960), (230, 960), (230, 893)], 'mahery-mountainLion': [(227, 893), (228, 901), (212, 900), (200, 903), (190, 916), (180, 919), (178, 970), (260, 970), (260, 893)],
         'mahery-bobcat': [(182, 857), (184, 866), (168, 866), (160, 872), (158, 884), (150, 886), (148, 940), (240, 940), (240, 857)], 'mahery-buffalo': [(190, 899), (193, 907), (182, 908), (174, 914), (172, 923), (164, 925), (160, 980), (240, 980), (240, 899)],
         'mahery-moose': [(221, 963), (223, 972), (216, 977), (206, 980), (200, 990), (192, 992), (190, 1040), (260, 1040), (260, 963)]}


def mend(who, rig, dbg):
    path = f'{ROOT}/public/art/cast/{who}-q.webp'; sheet = cv2.imread(path, -1); W, H = rig['w'] + 80, rig['h'] + 40
    def lay(n):
        x, y, w, h, ox, oy = rig['parts'][n]; o = np.zeros((H, W, 4), np.float32); o[oy:oy + h, ox:ox + w] = sheet[y:y + h, x:x + w]; return o
    body, arm = lay(0), lay(1); wrist = rig['arms'][0][2]; right = rig['face'] < 0; before = body.copy()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); hand = np.zeros((H, W), np.uint8)
    for p in THUMB[who]: cv2.fillPoly(hand, [np.array(p, np.int32)], 255, cv2.LINE_AA)
    k = (cv2.GaussianBlur(cv2.dilate(hand, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), .8) / 255)[..., None] * body[..., 3:] / 255
    # the thumb goes under the hand it belongs to
    a = arm[..., 3:] / 255; whole = a + k * (1 - a); arm[..., :3] = np.where(whole > 0, (arm[..., :3] * a + body[..., :3] * k * (1 - a)) / np.maximum(whole, 1e-3), arm[..., :3]); arm[..., 3:] = whole * 255
    if who in SCRAP:
        cut = np.zeros((H, W), np.uint8); cv2.fillPoly(cut, [np.array(SCRAP[who], np.int32)], 255, cv2.LINE_AA); arm[..., 3] *= 1 - cut / 255.
    n, lab, st, _ = cv2.connectedComponentsWithStats((arm[..., 3] > 30).astype(np.uint8)); arm[..., 3] = np.where(cv2.dilate((lab == 1 + st[1:, 4].argmax()).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0, arm[..., 3], 0)
    # everything the hand covered, or left its paint on
    low = (yy > wrist[1] - 45) & (yy < H * .7); zone = (((arm[..., 3] > 6) | (hand > 0)) & low).astype(np.uint8); zone = cv2.morphologyEx(cv2.dilate(zone, np.ones((19, 19), np.uint8)), cv2.MORPH_CLOSE, np.ones((41, 41), np.uint8)); zone &= low.astype(np.uint8)
    ys = np.nonzero(zone.any(1))[0]; y0, y1 = ys.min(), ys.max(); mid = int(rig['neck'][0]); S = -1 if right else 1
    if right:  # the tail's back is the outline
        P = np.array(BACK[who], np.float32); out = np.interp(np.arange(H), P[:, 1], P[:, 0], left=0, right=P[-1, 0]); y1 = max(y1, 1010)
        inside = (xx < out[:, None]) & (yy >= P[0, 1]) & (yy < y1); hole = inside & (xx > mid + 60) & ((zone > 0) | (body[..., 3] < 200)) & (xx < P[-1, 0] + 4)
        body[..., 3] = np.where((yy < P[-1, 1]) & (yy > P[0, 1]) & (xx > out[:, None]) & (xx > mid + 60), 0, body[..., 3])
    else:
        L = THIGH[who]; t = np.clip((np.arange(H) - L[0][1]) / (L[-1][1] - L[0][1]), 0, 1); out = np.interp(np.arange(H), [q[1] for q in L], [q[0] for q in L]) - np.sin(np.pi * t) * 7 - 2 * np.sin(np.arange(H) * .31) * np.sin(np.arange(H) * .083)
        inside = xx > out[:, None]; hole = (zone > 0) & inside; body[..., 3] = np.where((zone > 0) & ~inside, 0, body[..., 3])
    # how far each hole goes in, row by row, evened out; the fur beside it is folded over into it
    inner = np.full(H, np.nan)
    for y in range(H):
        q = np.nonzero(hole[y])[0]
        if len(q): inner[y] = q.min() if right else q.max()
    rows = np.nonzero(~np.isnan(inner))[0]; v = inner[rows]; pad = 21
    v = np.array([(v[max(0, i - pad):i + pad + 1].min() if right else v[max(0, i - pad):i + pad + 1].max()) for i in range(len(v))]); v = cv2.GaussianBlur(v.astype(np.float32)[None], (0, 0), 9, borderType=cv2.BORDER_REPLICATE)[0]; line = np.interp(np.arange(H), rows, v)
    far = (xx - line[:, None]) * -S; wide = 70.; fold = np.abs((far + wide) % (2 * wide) - wide); wave = 6 * np.sin(yy * .09 + xx * .05)
    src = cv2.remap(np.where(before[..., 3:] > 200, before, 0), (line[:, None] + S * (fold + 3)).astype(np.float32), (yy + wave * np.clip(far / 30, 0, 1)).astype(np.float32), cv2.INTER_LINEAR); good = src[..., 3] > 200
    mix = cv2.GaussianBlur((far > 2).astype(np.float32), (0, 0), 3) * cv2.dilate(hole.astype(np.uint8), np.ones((3, 3), np.uint8)); mix = np.where(good, mix, 0)[..., None]
    rim = np.abs(xx - out[:, None]) if not right else cv2.distanceTransform((xx < out[:, None]).astype(np.uint8), cv2.DIST_L2, 5)
    shade = (.72 + .28 * np.clip(rim / 40, 0, 1)) * (.28 + .72 * np.clip((rim - 3) / 4, 0, 1)); shade = np.where(hole, shade, 1)[..., None]
    body[..., :3] = body[..., :3] * (1 - mix) + src[..., :3] * mix * shade; body[..., 3] = np.maximum(body[..., 3], np.where(hole & good, 255 * np.clip(rim / 1.5, 0, 1), 0))
    n, lab, st, _ = cv2.connectedComponentsWithStats((body[..., 3] > 40).astype(np.uint8)); keep = lab == 1 + st[1:, 4].argmax(); near = cv2.dilate(keep.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    body[..., 3] = np.where(near | (yy < wrist[1] - 60) | (yy > H * .7), body[..., 3], 0)
    # back on the sheet: the body where it was, and the larger arm at the end
    ys, xs = np.nonzero(body[..., 3] > 3); tiles = []
    for t in (body, arm): ys, xs = np.nonzero(t[..., 3] > 3); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); tiles.append((t[b[1]:b[3], b[0]:b[2]], b))
    x, y, w, h, ox, oy = rig['parts'][2]; tiles.append((sheet[y:y + h, x:x + w].astype(np.float32), (ox, oy, ox + w, oy + h)))
    sh = np.zeros((max(t.shape[0] for t, _ in tiles), sum(t.shape[1] + 4 for t, _ in tiles), 4), np.float32); cx = 0
    for n, (t, b) in enumerate(tiles): sh[:t.shape[0], cx:cx + t.shape[1]] = t; rig['parts'][n] = [int(cx), 0, int(t.shape[1]), int(t.shape[0]), int(b[0]), int(b[1])]; cx += t.shape[1] + 4
    cv2.imwrite(path, sh.clip(0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92]); rig['sheet'] = [int(sh.shape[1]), int(sh.shape[0])]; rig['hands'] = 1
    if dbg:
        g = [np.full((H, W, 3), (200, 120, 200), np.float32) for _ in range(2)]
        for i, ts in enumerate([[body], [arm]]):
            for t in ts: k = t[..., 3:] / 255; g[i] = g[i] * (1 - k) + t[..., :3] * k
        c = np.hstack([q[560:1060] for q in g]); cv2.imwrite(f'{dbg}/{who}.jpg', cv2.putText(c.astype(np.uint8).copy(), who, (8, 490), 0, 1, (0, 0, 0), 2))


if __name__ == '__main__':
    path = f'{ROOT}/src/data/filmCast.json'; cast = json.load(open(path)); dbg = sys.argv[1] if len(sys.argv) > 1 else None
    for who in THUMB:
        if 'hands' not in cast[who]['q']: mend(who, cast[who]['q'], dbg)
    json.dump(cast, open(path, 'w'), separators=(',', ':'))
