# Puts the same boy in the tent doorway behind Yorrun (f13) as in his own close shot (f10). Run once.
#   pip install numpy opencv-python-headless ; python3 tools/art/film-son.py out.mp4
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
loops = __import__('film-loops')
A, B = loops.read(loops.R + 'f13.mp4'), loops.read(loops.R + 'f10.mp4')
X0, X1, Y0, Y1, S = 628, 800, 218, 492, 0.62
out = []
for i, f in enumerate(A):
    im = f.astype(np.float32)
    boy = B[int(i * len(B) / len(A))][Y0:Y1, X0:X1].astype(np.float32)
    # his arm goes away into the dark of the tent
    boy *= np.clip((np.arange(X0, X1) - 650) / 22, 0, 1)[None, :, None]
    a = np.clip((boy.max(2) - 6) / 22, 0, 1)
    a[-30:] = np.clip((boy[-30:].max(2) - 30) / 25, 0, 1)
    boy, a = (cv2.resize(v, None, fx=S, fy=S, interpolation=cv2.INTER_AREA) for v in (boy, a))
    # the girl who was drawn there
    old = np.zeros(im.shape[:2], np.float32)
    old[240:399, 929:1018] = 1
    old[396:410, 944:1000] = 1
    im *= 1 - cv2.GaussianBlur(old, (5, 5), 0)[..., None]
    h, w = a.shape
    y, x = 408 - h, 972 - w // 2 - 4
    k = a[..., None]
    im[y:y + h, x:x + w] = im[y:y + h, x:x + w] * (1 - k) + boy * 0.86 * k
    out.append(im.clip(0, 255).astype(np.uint8))
loops.enc(np.stack(out), sys.argv[1], 17)
