"""The hoofed Maherys (moose, boar, buffalo) have fur down to the hoof in some of their fighting poses and
bare human shins in others, so that a leg changed as he struck. This grows the fur in every pose.
Run once, after the fight sheets are made: python3 tools/art/fight-legs.py [debug-folder]
"""
import json, os, sys
import cv2
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# how tall he stands without his antlers, and the light and dark of his fur (blue, green, red)
WHO = {'mahery-buffalo': (1.0, (62, 76, 102), (13, 15, 20)), 'mahery-moose': (.86, (66, 82, 104), (13, 15, 20)), 'mahery-boar': (1.0, (74, 82, 96), (14, 15, 19))}


def furry(who, sheet, im, dbg):
    tall, light, dark = WHO[who]; H = sheet['poses'][0][3] * tall; at = {k: v['at'] for k, v in sheet['anims'].items()}
    for n, p in enumerate(sheet['poses']):
        x, y, w, h = p[:4]; t = im[y:y + h, x:x + w].astype(np.float32); b, g, r, a = [t[..., i] for i in range(4)]; yy, xx = np.mgrid[0:h, 0:w]
        L = b * .114 + g * .587 + r * .299; warm = (r - b) / np.maximum(r, 1)
        skin = ((warm > .36) & (r > 88) & (a > 90)); skin &= ~((r > 2.3 * g) & (r < 140))  # not the red cloth
        low = n - at['death']; up = h - yy; band = up < H * .4
        if 3 <= low <= 5: band = (xx < w * (.5 if low < 5 else .42)) & (yy > h * (.6 if low == 3 else .3))
        if n == at['sweep'] + 3: band = ((xx > w * .52) & (yy > h * .42)) | (up < H * .1)
        m = cv2.morphologyEx((skin & band).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)); c, lab, st, _ = cv2.connectedComponentsWithStats(m)
        for j in range(1, c):
            foot = h - (st[j, 1] + st[j, 3])
            if st[j, 4] < 30 or (foot > H * .13 and st[j, 4] < H * H * .006 and not (3 <= low <= 5) and n != at['sweep'] + 3): m[lab == j] = 0
        leg = cv2.GaussianBlur(cv2.dilate(m, np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), 2.5)
        if not (3 <= low <= 5 or n == at['sweep'] + 3): leg *= np.clip((H * .42 - up) / (H * .06), 0, 1)
        # toes run together into a hoof at the bottom of the foot, and the fur is combed down over the shin
        rng = np.random.default_rng(n); fur = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), .8, sigmaY=5); fur = (fur - fur.mean()) / fur.std()
        k = np.clip((L - 30) / 150, 0, 1) ** 1.15; k = np.clip(k * (1 + .2 * fur), 0, 1); new = np.array(dark) + (np.array(light) * 1.25 - np.array(dark)) * k[..., None]
        want = leg[..., None] * np.clip((L - 24) / 24, 0, 1)[..., None]; t[..., :3] = t[..., :3] * (1 - want) + new * want
        im[y:y + h, x:x + w] = t.clip(0, 255).round().astype(np.uint8)
    if dbg:
        R = []
        for p in sheet['poses']:
            x, y, w, h = p[:4]; t = im[y:y + h, x:x + w].astype(np.float32); k = t[..., 3:] / 255; t = (t[..., :3] * k + 150 * (1 - k)).astype(np.uint8); f = 195 / max(h, w); t = cv2.resize(t, None, fx=f, fy=f, interpolation=cv2.INTER_AREA); q = np.full((200, 200, 3), 150, np.uint8); q[:t.shape[0], :t.shape[1]] = t; R.append(q)
        while len(R) % 11: R.append(R[0] * 0)
        cv2.imwrite(f'{dbg}/{who}.jpg', np.vstack([np.hstack(R[i:i + 11]) for i in range(0, len(R), 11)]))


if __name__ == '__main__':
    atlas = json.load(open(f'{ROOT}/src/data/fighterAtlas.json'))
    for who in WHO:
        path = f'{ROOT}/tools/art/painted/fights/fighters/{who}.webp'; im = cv2.imread(path, -1); furry(who, atlas[who], im, sys.argv[1] if len(sys.argv) > 1 else None); cv2.imwrite(path, im, [cv2.IMWRITE_WEBP_QUALITY, 90])
