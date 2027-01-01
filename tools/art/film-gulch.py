# The middle of the canyon (c1a) had once been filled in with a mirrored copy of itself, and it showed.
# Draws far hills, mesas and sunlit dust there instead, in the clip, its still and the soft close-shot
# background. Run it once on the old clip: git show 9c8bfd0:public/art/movie/c1a.mp4
#
#   pip install numpy opencv-python-headless ; python3 tools/art/film-gulch.py <old folder>
import os, subprocess, sys
import cv2, numpy as np
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')) + '/public/art/movie/'; OLD = sys.argv[1] + '/'
W, H = 1152, 512
Y, X = np.mgrid[0:H, 0:W].astype(np.float32); u, v = X / W, Y / H
def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
g = st(.40, .74, v)[..., None]; c = np.array([.52, .86, 1.]) * (1 - g) + np.array([.42, .66, .93]) * g
for base, amp, sd, col in ((.585, .035, 3, (.47, .74, .97)), (.645, .03, 8, (.40, .62, .90))):
    r = base + amp * (np.sin(u * 17 + sd) * .5 + np.sin(u * 41 + sd * 2) * .25 + np.sin(u * 7 + sd) * .6)
    m = st(0, .004, v - r)[..., None]; c = c * (1 - m) + np.array(col) * m
    l = np.exp(-((v - r) / .0022) ** 2)[..., None]; c = c * (1 - l * .35) + np.array([.22, .36, .62]) * l * .35
half = .155 - .05 * st(.45, .75, v) + .012 * np.sin(v * 60)
M = (st(half + .03, half - .045, np.abs(u - .503)) * st(.40, .50, v) * st(.80, .715, v))[..., None]
C = c * 255
def mend(f, c=C, m=M): return np.clip(f * (1 - m) + c * m, 0, 255).astype(np.uint8)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', OLD + 'c1a.mp4', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '48', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '4M', '-bufsize', '8M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', R + 'c1a.mp4'], stdin=subprocess.PIPE)
for f in np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3): p.stdin.write(mend(f).tobytes())
p.stdin.close(); assert p.wait() == 0
q = [cv2.IMWRITE_WEBP_QUALITY, 86]
cv2.imwrite(R + 'c1a.webp', mend(cv2.imread(OLD + 'c1a.webp')), q)
cv2.imwrite(R + 'at-gulch.webp', mend(cv2.imread(OLD + 'at-gulch.webp'), cv2.GaussianBlur(C, (0, 0), 9), cv2.GaussianBlur(M, (0, 0), 12)[..., None]), q)
