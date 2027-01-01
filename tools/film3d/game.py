"""Puts the painted places into the game.   python3 game.py <folder of painted places> <folder of fire pictures> <folder of battlegrounds> [only these ...]
   at-*: a place out of focus, behind a close shot; clips: the same place alive; ch*: the grounds fights happen on, with the map that lets them move."""
import cv2, numpy as np, sys, os, json, subprocess
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE + '/../..'; MOVIE, BACK = ROOT + '/public/art/movie/', ROOT + '/public/art/backdrops/'; P, FIRE, B = sys.argv[1:4]; only = sys.argv[4:]
CLIPS = dict(c1a='gulch-day', c1c='hills-day', c2a='gulch-night', c2e='wood-mist', c3a='river-mist', c5a='black-dusk', c5f='black-night', c5q='valley-day', f01='camp-dusk', c3h='deep-day') | {'n-bank': 'river-night', 'n-fire': 'camp-night', 'n-ice': 'ice-day', 'n-snownight': 'ice-night', 'n-tree': 'tree-night', 'n-web': 'wood-sun', 'n-ridge': 'valley-dusk', 'n-path': 'hills-sunset'}
AT = dict(gulch='gulch-day', cave='cave-day', wood='wood-mist', sunwood='wood-sun', river='river-mist', swim='river-gold', ice='ice-day', icenight='ice-night', black='black-dusk', ridge='valley-dusk', valley='valley-day', morning='hills-day', camp='camp-dusk', riverfire='river-night', dawn='camp-dawn', gulchfire='gulch-night', icefire='ice-fire', grass='hills-night', storm='river-storm', tree='tree-night', deep='deep-day', blackfire='black-night', campfire='camp-night')
FIGHT = dict(ch1='gulch-day', ch2='wood-mist', ch3='river-mist', ch4='ice-day', ch5='black-dusk', ch6='camp-dusk') | {'ch6-fire': 'camp-night'}
want = lambda k: not only or k in only
def clip(k):
    n = CLIPS[k]; subprocess.run(['python3', HERE + '/move.py', f'{P}/{n}-p.png', f'{P}/{n}-parts.png', f'{P}/{n}.json', FIRE, f'{MOVIE}{k}.mp4'], check=True)
def at(k):
    n = AT[k]; a = cv2.imread(f'{P}/{n}-p.png'); h, w = a.shape[:2]
    if json.load(open(f'{P}/{n}.json')): subprocess.run(['python3', HERE + '/move.py', f'{P}/{n}-p.png', f'{P}/{n}-parts.png', f'{P}/{n}.json', FIRE, f'/tmp/at-{k}.mp4', '.05'], check=True); a = cv2.imread(f'/tmp/at-{k}.webp')
    a = cv2.GaussianBlur(cv2.resize(a, (1152, 512), interpolation=cv2.INTER_AREA), (0, 0), 5); cv2.imwrite(f'{MOVIE}at-{k}.webp', a, [cv2.IMWRITE_WEBP_QUALITY, 90])
def fight(k):
    n = FIGHT[k]; src = f'{B}/{k}-p.png'
    if json.load(open(f'{B}/{k}.json')): subprocess.run(['python3', HERE + '/move.py', src, f'{B}/{k}-parts.png', f'{B}/{k}.json', FIRE, f'/tmp/{k}.mp4', '.05', '1792'], check=True, env={**os.environ, 'MOTES': '0'}); src = f'/tmp/{k}.webp'
    a = cv2.resize(cv2.imread(src), (2560, 1397), interpolation=cv2.INTER_CUBIC); cv2.imwrite(f'{BACK}{k}.webp', a, [cv2.IMWRITE_WEBP_QUALITY, 86])
    land = cv2.resize(cv2.imread(f'{B}/{k}.png', cv2.IMREAD_UNCHANGED)[..., 3], (640, 349), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; wet = cv2.resize(cv2.imread(f'{B}/{k}-parts.png')[..., 2], (640, 349), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    sky = 1 - land; soft = ((cv2.GaussianBlur(sky, (0, 0), 9) - .5) * 2).clip(0, 1); cv2.imwrite(f'{BACK}{k}-map.webp', (np.dstack([cv2.GaussianBlur(wet, (0, 0), 1.2), cv2.GaussianBlur(sky, (0, 0), .8), soft]) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
with ThreadPoolExecutor(3) as e:
    jobs = [e.submit(f, k) for f, D in ((at, AT), (clip, CLIPS), (fight, FIGHT)) for k in D if want(k) and os.path.exists(f'{B}/{k}-p.png' if f is fight else f'{P}/{D[k]}-p.png')]
    for j in jobs: j.result()
F = ROOT + '/src/data/footage.json'; lines = open(F).read().split('\n')
for i, l in enumerate(lines):
    k = l.split('"')[1] if '"' in l else ''
    if k in CLIPS and want(k) and os.path.exists(f'{P}/{CLIPS[k]}-p.png'): v = json.loads('{' + l.strip().rstrip(',') + '}')[k]; v.update(w=1536, h=682, ms=5000, loop=True); v.pop('still', None); lines[i] = f'  "{k}": {json.dumps(v, separators=(",", ":"))}' + (',' if l.rstrip().endswith(',') else '')
open(F, 'w').write('\n'.join(lines)); print('done', len(jobs))
