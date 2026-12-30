# The last battle is fought beside the chief's fire at night, the place the film shows before and after it.
# Built from the empty half of the film's own picture of that fire (f07), mirrored around the flames.
#   python3 tools/art/battle-fire.py public/art/backdrops/ch6-fire.webp
import os
import sys

import cv2
import numpy as np

R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')) + '/public/art/movie/'
W, H = 2560, 1397
a = cv2.imread(R + 'f07.webp')
b = cv2.imread(R + 'f13.webp')
h, w = a.shape[:2]
cx = int(w * 0.507)
right = a[:, cx:]
left = right[:, ::-1].copy()
# the far left is another tent, so that the two sides are not each other's reflection
n = int(0.225 * w)
yy, xx = np.mgrid[0:h, 0:n].astype(np.float32)
rim = np.minimum((0.17 + 0.12 * yy / h) * w, 0.212 * w)  # the slope of its side, then the man who stood in front of it
soft = np.where(rim < 0.21 * w, 3, 26) + 60 * np.clip((yy / h - 0.62) / 0.1, 0, 1)
fade = np.clip((rim - xx) / soft + 1, 0, 1)[..., None] * np.clip((n - xx) / 14, 0, 1)[..., None]
left[:, :n] = (b[:, :n] * fade + left[:, :n] * (1 - fade)).astype(np.uint8)
s = np.hstack([left, right])
# flames are never the same on both sides
yy, xx = np.mgrid[0:h, 0:s.shape[1]].astype(np.float32)
mid = right.shape[1]
near = np.exp(-((xx - mid) / 60) ** 2) * np.clip((0.95 - yy / h) / 0.2, 0, 1) * np.clip((yy / h - 0.2) / 0.14, 0, 1)
sway = (np.sin(yy / h * 13 + 0.6) * 11 + np.sin(yy / h * 29) * 5 + np.sin(xx / 17) * 3) * near
s = cv2.remap(s, xx + sway, yy + near * np.sin(xx / 23 + 1) * 9, cv2.INTER_CUBIC)
k = W / s.shape[1]
s = cv2.resize(s, (W, int(h * k)), interpolation=cv2.INTER_LANCZOS4)
s = cv2.addWeighted(s, 1.25, cv2.GaussianBlur(s, (0, 0), 3), -0.25, 0)
# more ground in front: the bottom of the picture, drawn out towards us and into the dark
cut = int(s.shape[0] * 0.8)
top, low = s[:cut], s[cut:]
if s.shape[0] < H:
    low = cv2.resize(low, (W, H - cut), interpolation=cv2.INTER_CUBIC)
s = np.vstack([top, low])[:H].astype(np.float32)
y = np.linspace(0, 1, H)[:, None, None]
s *= 1 - 0.55 * np.clip((y - 0.72) / 0.28, 0, 1)
cv2.imwrite(sys.argv[1], s.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
print(s.shape)
