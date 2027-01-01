# Lets a painted place live: grass and leaves lean in the wind, water shivers, fires burn, light drifts. Comes round to its own beginning.
#   python3 move.py <place.png as painted> <parts.png> <fires.json> <folder of fire pictures> <out.mp4> [seconds] [width]
import cv2, numpy as np, sys, json, subprocess, os
src, parts, fires, hearth, out = sys.argv[1:6]; SEC = float((sys.argv + ['5'])[6] if len(sys.argv) > 6 else 5); W = int(sys.argv[7]) if len(sys.argv) > 7 else 1536
a = cv2.imread(src).astype(np.float32); H = int(round(W * a.shape[0] / a.shape[1] / 2)) * 2; a = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA); p = cv2.resize(cv2.imread(parts), (W, H)).astype(np.float32) / 255; wet, leaf = (cv2.GaussianBlur(p[..., i], (0, 0), 2) for i in (2, 1)); leaf = cv2.GaussianBlur(leaf, (0, 0), 5)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32); u, v = X / H, Y / H; N = int(SEC * 24); tau = 2 * np.pi; near = .35 + 1.1 * np.clip((v - .45) / .55, 0, 1); F = [(x * W, y * H, s * H) for x, y, s in json.load(open(fires))]; pics = [cv2.imread(f'{hearth}/{f}', cv2.IMREAD_UNCHANGED).astype(np.float32) for f in sorted(os.listdir(hearth))] if F else []
r = np.random.default_rng(3); M = [(r.random(), r.random(), r.uniform(.5, 1.6), r.integers(1, 3), r.random()) for _ in range(int(os.environ.get('MOTES', 26)))]; warm = bool(F); mote = (120, 190, 255) if warm else (225, 250, 255)
pipe = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '23', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
for n in range(N):
    t = n / N * tau; gust = .55 + .45 * np.sin(t + u * 1.6); dx = leaf * near * gust * (np.sin(2 * t - u * 9 + v * 5) * 2.2 + np.sin(3 * t + u * 23 + v * 31) * 1.1) * W / 1536; dx += wet * (np.sin(2 * t + v * 150) * 1.6 + np.sin(-3 * t + v * 310 + u * 7) * 1.0) * near; dy = wet * np.sin(3 * t + u * 26 + v * 90) * .9
    b = cv2.remap(a, X + dx.astype(np.float32), Y + dy.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    if wet.max() > .5: s = np.sin(2 * t + u * 31 + np.sin(v * 60) * 2) * np.sin(-t + v * 230 + u * 5); b += (np.clip(s - .8, 0, 1) * 5 * wet)[..., None] * 42
    for fx, fy, fs in F:
        k = pics[(n // 2) % len(pics)]; h = fs * 1.55; q = h / 420; w_ = cv2.resize(k, None, fx=q, fy=q, interpolation=cv2.INTER_AREA); hh, ww = w_.shape[:2]; x0, y0 = int(fx - ww / 2), int(fy + fs * .12 + 60 * q - hh); fl = 1 + .1 * np.sin(5 * t) + .06 * np.sin(11 * t + 1); d = np.hypot((X - fx) / (fs * 2.6), (Y - fy + fs * .5) / (fs * 2.2)); b += (np.exp(-d ** 1.5) * fl)[..., None] * np.array([12, 62, 130], np.float32) * .8; b *= 1 + .03 * (fl - 1) * 5 * np.exp(-d * .4)[..., None]
        ya, yb, xa, xb = max(0, y0), min(H, y0 + hh), max(0, x0), min(W, x0 + ww); z = w_[ya - y0:yb - y0, xa - x0:xb - x0]; m = z[..., 3:] / 255; b[ya:yb, xa:xb] = b[ya:yb, xa:xb] * (1 - m) + z[..., :3] * m
        for i in range(12): g = (n / N * (2 + i % 3) + i * .37) % 1; ex, ey = fx + fs * (.5 * np.sin(i * 2.4) * (.3 + g) + .12 * np.sin(g * 9 + i)), fy - fs * (.9 + g * 2.6); cv2.circle(b, (int(ex * 16), int(ey * 16)), int(16 * max(.6, fs / 70) * (1 - g * .7)), (90, 190, 255), -1, cv2.LINE_AA, 4) if g < .9 else None
    for mx, my, ms, mk, mp in M:
        g = np.sin(t * mk + mp * tau); x, y = (mx + .012 * np.sin(t + mp * 9)) * W, (my + .016 * np.sin(t + mp * 5)) * H; o = np.clip(g, 0, 1) * .6; R_ = int(ms * 3 * W / 1536) + 2; xa, ya = int(x) - R_ * 2, int(y) - R_ * 2; z = b[max(0, ya):ya + R_ * 4, max(0, xa):xa + R_ * 4]
        if z.size: yy, xx = np.mgrid[max(0, ya):max(0, ya) + z.shape[0], max(0, xa):max(0, xa) + z.shape[1]]; e = np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (ms * W / 1536) ** 2 / 2) * o; z += (np.array(mote, np.float32) - z) * e[..., None]
    c = b.clip(0, 255).astype(np.uint8); pipe.stdin.write(c.tobytes())
    if n == 0: cv2.imwrite(out.replace('.mp4', '.webp'), c, [cv2.IMWRITE_WEBP_QUALITY, 88])
pipe.stdin.close(); pipe.wait(); print(out, N, os.path.getsize(out) // 1024, 'KB')
