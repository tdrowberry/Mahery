# Slows the end of loops in which the animal's head snapped back to where it started. Run once.
#   python3 tools/art/film-ease.py outdir ; prints the new length of each clip for src/data/footage.json
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
loops = __import__('film-loops')
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
yy, xx = np.mgrid[0:512, 0:1152].astype(np.float32)


def between(a, b, t):
    ga, gb = (cv2.cvtColor(i, cv2.COLOR_BGR2GRAY) for i in (a, b))
    f, g = dis.calc(ga, gb, None), dis.calc(gb, ga, None)
    A = cv2.remap(a, xx - f[..., 0] * t, yy - f[..., 1] * t, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    B = cv2.remap(b, xx - g[..., 0] * (1 - t), yy - g[..., 1] * (1 - t), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(A, 1 - t, B, t, 0)


for name, tail in (('m-wolf-snow', 22), ('m-wolf-night', 16), ('m-buffalo-snow', 24), ('m-buffalo-night', 16)):
    f = loops.read(loops.R + name + '.mp4')
    n = len(f) - tail
    out = list(f[:n])
    k = int(tail * 2.4)
    for i in range(k):
        x = n - 1 + (i + 1) * (tail + 1) / (k + 1)
        j = int(x)
        out.append(between(f[j], f[(j + 1) % len(f)], x - j) if x - j > 0.02 else f[j])
    loops.enc(np.stack(out), f'{sys.argv[1]}/{name}.mp4', 17)
    print(name, round(len(out) * 1000 / 48))
