"""Mend the grass beside the path at sunrise (n-path), where somebody was once painted out and left a blurred patch.

The grass a little further to the left is laid over the patch, frame by frame, so that it moves with the rest.
Run once, after film-sets.py: python3 tools/art/film-grass.py
"""
import os, subprocess
import cv2
import numpy as np

MOVIE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'art', 'movie')) + '/'
W, H, BY = 1152, 512, 215
EDGE = [(258, 662), (280, 655), (310, 634), (350, 606), (375, 584), (410, 540), (450, 518), (480, 500), (512, 474)]  # y and x of the near side of the path
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); soft = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1)
side = np.interp(np.arange(H), *zip(*EDGE))[:, None].astype(np.float32)
mask = (soft(428, 462, xx) * soft(0, 9, side - xx) * soft(252, 266, yy))[..., None]


def mend(f):
    k = f.shape[1] / W; g = cv2.resize(f, (W, H)) if k != 1 else f
    out = g * (1 - mask) + np.roll(g, BY, axis=1) * mask; out = out.round().astype(np.uint8); return cv2.resize(out, (f.shape[1], f.shape[0])) if k != 1 else out


if __name__ == '__main__':
    src = MOVIE + 'n-path.mp4'; tmp = '/tmp/n-path.mp4'; c = cv2.VideoCapture(src); fps = c.get(cv2.CAP_PROP_FPS)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
    while True:
        ok, f = c.read()
        if not ok: break
        p.stdin.write(mend(f).tobytes())
    p.stdin.close(); p.wait(); assert p.returncode == 0; os.replace(tmp, src) if os.stat('/tmp').st_dev == os.stat(MOVIE).st_dev else subprocess.check_call(['mv', tmp, src])
    still = MOVIE + 'n-path.webp'; cv2.imwrite(still, mend(cv2.imread(still)), [cv2.IMWRITE_WEBP_QUALITY, 88])
