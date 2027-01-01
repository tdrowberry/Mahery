# What every painted place is made of: flat light and hard-edged shade in brush strokes, mist, rocks, trees, tents, water. Used by places.py (Blender, free).
import bpy, math, random
from mathutils import Vector, noise
TAU = math.tau
lin = lambda h: tuple((lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1,)
lerp = lambda a, b, t: a + (b - a) * t
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))
nz = lambda x, y=0, z=0: noise.noise(Vector((x, y, z)))
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = S.collection

class Light: pass
L = Light()
def light(sun=(-.5, .8, .5), power=4.5, color='#ffdfa0', amb=(1, 1, 1), amount=1, mist='#a3ad7c', glow='#ffeeb4', start=6, depth=60, low=.16, sky=None, tint=1):
    """sun: where it is, seen from us. amb: what the shade is multiplied by. mist: the color the distance goes to, glow: the same towards the sun. depth: how far we see"""
    L.__dict__.update(sun=Vector(sun).normalized(), amb=amb, mist=mist_group(mist, glow, start, depth, low, Vector(sun).normalized(), amount), sky=sky or (mist, mist))
    s = bpy.data.lights.new('sun', 'SUN'); s.energy = power; s.angle = .015; s.color = lin(color)[:3]; o = bpy.data.objects.new('sun', s); C.objects.link(o); o.rotation_euler = L.sun.to_track_quat('Z', 'Y').to_euler()
def fire(at, power=300, color='#ff9a4a', size=.25):
    p = bpy.data.lights.new('fire', 'POINT'); p.energy = power; p.color = lin(color)[:3]; p.shadow_soft_size = size; o = bpy.data.objects.new('fire', p); o.location = at; C.objects.link(o)

class G: # short words for shader nodes
    def __init__(s, tree): s.n, s.l = tree.nodes, tree.links
    def new(s, t, **k):
        x = s.n.new('ShaderNode' + t)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def put(s, v, sock): s.l.new(v, sock) if hasattr(v, 'links') else setattr(sock, 'default_value', v)
    def math(s, op, *v):
        m = s.new('Math', operation=op); [s.put(x, m.inputs[i]) for i, x in enumerate(v)]; return m.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        m = s.new('Mix', data_type='RGBA', blend_type=mode); s.put(f, m.inputs['Factor']); s.put(a, m.inputs[6]); s.put(b, m.inputs[7]); return m.outputs[2]
    def dabs(s, at, size, scale, lo, hi, detail=5): # brush strokes: noise, pulled long one way, with a fairly hard edge
        mp = s.new('Mapping'); mp.inputs['Scale'].default_value = scale; s.l.new(at, mp.inputs[0]); z = s.new('TexNoise'); [setattr(z.inputs[k], 'default_value', v) for k, v in (('Scale', size), ('Detail', detail), ('Roughness', .66), ('Distortion', .5))]; s.l.new(mp.outputs[0], z.inputs['Vector']); q = s.new('MapRange'); q.inputs[1].default_value = lo; q.inputs[2].default_value = hi; s.l.new(z.outputs[0], q.inputs[0]); return q.outputs[0]

def mist_group(far, near_sun, start, depth, low, sun, amount):
    t = bpy.data.node_groups.new('mist', 'ShaderNodeTree'); [t.interface.new_socket('Shader', in_out=q, socket_type='NodeSocketShader') for q in ('INPUT', 'OUTPUT')]; g = G(t); i, o = t.nodes.new('NodeGroupInput'), t.nodes.new('NodeGroupOutput')
    cam, geo = g.new('CameraData'), g.new('NewGeometry'); dot = g.new('VectorMath', operation='DOT_PRODUCT'); g.l.new(geo.outputs['Incoming'], dot.inputs[0]); dot.inputs[1].default_value = -sun; near = g.math('POWER', g.math('MAXIMUM', dot.outputs['Value'], 0.0), 5.0)
    sep = g.new('SeparateXYZ'); g.l.new(geo.outputs['Position'], sep.inputs[0]); thick = g.math('ADD', .5, g.math('MULTIPLY', g.math('EXPONENT', g.math('MULTIPLY', g.math('MAXIMUM', sep.outputs[2], 0.0), -low)), .7))
    f = g.math('SUBTRACT', 1.0, g.math('EXPONENT', g.math('MULTIPLY', g.math('MAXIMUM', g.math('SUBTRACT', cam.outputs['View Distance'], float(start)), 0.0), g.math('MULTIPLY', thick, -1 / depth)))); f = g.math('MULTIPLY', g.math('MULTIPLY', f, float(amount)), g.new('LightPath').outputs['Is Camera Ray'])
    e = g.new('Emission'); g.l.new(g.mix(near, lin(far), lin(near_sun)), e.inputs[0]); x = g.new('MixShader'); g.l.new(f, x.inputs[0]); g.l.new(i.outputs[0], x.inputs[1]); g.l.new(e.outputs[0], x.inputs[2]); g.l.new(x.outputs[0], o.inputs[0]); return t
def finish(g, shader):
    q = g.new('Group'); q.node_tree = L.mist; g.l.new(shader, q.inputs[0]); g.l.new(q.outputs[0], g.new('OutputMaterial').inputs[0])

def paint(lit, dark, strokes=(), vary=0, through=None, top=None, part=''):
    """A cel painter's flat light and flat shade. strokes: (size, (sx, sy, sz), low, high, lit color, dark color, strength, 'world'|'object'). vary: how much copies differ.
    through: the color of light coming through a leaf. top: (lit, dark, how steep) another color where it faces up: snow, moss"""
    m = bpy.data.materials.new('paint'); m.use_nodes = True; m.node_tree.nodes.clear(); g = G(m.node_tree); geo = g.new('NewGeometry'); tc = g.new('TexCoord'); amb = lambda c: tuple(a * b for a, b in zip(lin(c), (*L.amb, 1)))
    a, b = lin(lit), amb(dark)
    for size, scale, lo, hi, ca, cb, k, *where in strokes:
        f = g.math('MULTIPLY', g.dabs(geo.outputs['Position'] if (where or ['world'])[0] == 'world' else tc.outputs['Object'], size, scale, lo, hi), float(k)); a, b = g.mix(f, a, lin(ca)), g.mix(f, b, amb(cb))
    if top:
        sep = g.new('SeparateXYZ'); g.l.new(geo.outputs['Normal'], sep.inputs[0]); wob = g.dabs(geo.outputs['Position'], .9, (1, 1, 1), .2, .8, 4); f = g.new('MapRange'); g.l.new(g.math('ADD', sep.outputs[2], g.math('MULTIPLY', wob, .35)), f.inputs[0]); f.inputs[1].default_value = top[2] + .12; f.inputs[2].default_value = top[2] + .22; a, b = g.mix(f.outputs[0], a, lin(top[0])), g.mix(f.outputs[0], b, amb(top[1]))
    if vary:
        i = g.new('ObjectInfo').outputs['Random']
        def hsv(c): h = g.new('HueSaturation'); g.put(c, h.inputs['Color']); g.l.new(g.math('MULTIPLY_ADD', i, 2. * vary, 1. - vary), h.inputs['Value']); g.l.new(g.math('MULTIPLY_ADD', i, .18 * vary, .5 - .09 * vary), h.inputs['Hue']); return h.outputs[0]
        a, b = hsv(a), hsv(b)
    t = g.new('BsdfToon'); t.inputs['Size'].default_value = .78; t.inputs['Smooth'].default_value = .06; g.put(a, t.inputs['Color']); e = g.new('Emission'); g.put(b, e.inputs[0]); s = g.new('AddShader'); g.l.new(t.outputs[0], s.inputs[0]); g.l.new(e.outputs[0], s.inputs[1])
    if through: u = g.new('BsdfTranslucent'); u.inputs[0].default_value = lin(through); s2 = g.new('AddShader'); g.l.new(s.outputs[0], s2.inputs[0]); g.l.new(u.outputs[0], s2.inputs[1]); s = s2
    m['part'] = part or ('leaf' if through else ''); finish(g, s.outputs[0]); return m
def flat(color, k=1, mist=True):
    m = bpy.data.materials.new('flat'); m.use_nodes = True; m.node_tree.nodes.clear(); g = G(m.node_tree); e = g.new('Emission'); e.inputs[0].default_value = lin(color); e.inputs[1].default_value = k; finish(g, e.outputs[0]) if mist else g.l.new(e.outputs[0], g.new('OutputMaterial').inputs[0]); return m
def water(deep, ripple=.06, see=.72, size=(.5, 2.6), ice=None):
    """Still water: the world upside down in it, broken by long flat ripples, over its own deep color"""
    m = bpy.data.materials.new('water'); m.use_nodes = True; m.node_tree.nodes.clear(); g = G(m.node_tree); geo = g.new('NewGeometry'); mp = g.new('Mapping'); mp.inputs['Scale'].default_value = (size[0], size[1], 1); g.l.new(geo.outputs['Position'], mp.inputs[0]); z = g.new('TexNoise'); z.inputs['Scale'].default_value = 1.1; z.inputs['Detail'].default_value = 3; g.l.new(mp.outputs[0], z.inputs['Vector']); b = g.new('Bump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = ripple; g.l.new(z.outputs[0], b.inputs['Height'])
    m['part'] = 'water' if not ice else ''; r = g.new('BsdfGlossy'); r.inputs['Roughness'].default_value = .0 if not ice else .12; r.inputs['Color'].default_value = (see, see, see, 1); g.l.new(b.outputs[0], r.inputs['Normal']); e = g.new('Emission'); e.inputs[0].default_value = tuple(a * c for a, c in zip(lin(deep), (*L.amb, 1))); s = g.new('AddShader'); g.l.new(r.outputs[0], s.inputs[0]); g.l.new(e.outputs[0], s.inputs[1]); finish(g, s.outputs[0]); return m

# ---------- shapes ----------
def mesh(V, F, mats, smooth=False, M=None, link=True):
    m = bpy.data.meshes.new('m'); m.from_pydata([tuple(v) for v in V], [], F); m.update(); [m.materials.append(x) for x in (mats if isinstance(mats, list) else [mats])]
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    if M: m.polygons.foreach_set('material_index', M)
    o = bpy.data.objects.new('o', m); C.objects.link(o) if link else None; return o
def many(parts, mats, smooth=False, link=True):
    V, F, M = [], [], []
    for v, f, *k in parts: b = len(V); V += list(v); F += [tuple(i + b for i in q) for q in f]; M += [(k or [0])[0]] * len(f)
    return mesh(V, F, mats, smooth, M, link)
def put(src, at, rot=0, size=1, tip=(0, 0)):
    o = bpy.data.objects.new('c', src.data); o.location = at; o.rotation_euler = (*tip, rot); o.scale = size if isinstance(size, tuple) else (size,) * 3; C.objects.link(o); return o
def tube(pts, rad, sides=10, wob=None):
    V, F = [], []; n = len(pts); pts = [Vector(p) for p in pts]; prev = None; up = Vector((0, 0, 1))
    for i, p in enumerate(pts):
        d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); x = prev or (d.cross(up) if abs(d.z) < .95 else d.cross(Vector((0, 1, 0)))); x = (x - d * x.dot(d)).normalized(); prev = x; y = d.cross(x)
        for k in range(sides): a = k / sides * TAU; r = rad[i] * (wob(i, a, p) if wob else 1); V.append(p + x * math.cos(a) * r + y * math.sin(a) * r)
    for i in range(n - 1):
        for k in range(sides): F.append((i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k))
    F.append(tuple(range(sides))[::-1]); F.append(tuple((n - 1) * sides + k for k in range(sides))); return V, F
def blob(c, rad, n=14, k=0, rough=.2, fine=2.2):
    V, F = [], []; m = n // 2 + 1
    for j in range(m + 1):
        for i in range(n): t = j / m * math.pi; a = i / n * TAU; d = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t))); V.append(Vector(c) + Vector((d.x * rad[0], d.y * rad[1], d.z * rad[2])) * (1 + rough * noise.noise(d * fine + Vector((k, 0, 0)))))
    for j in range(m):
        for i in range(n): F.append((j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n))
    return V, F
def field(x0, x1, y0, y1, nx, ny, h, mat, smooth=True, ease=1.8):
    V = []; yy = [y0 + (y1 - y0) * (j / (ny - 1)) ** ease for j in range(ny)]; xs = [(i / (nx - 1)) for i in range(nx)]
    for y in yy:
        for u in xs: x = lerp(x0, x1, u); V.append((x, y, h(x, y)))
    return mesh(V, [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)], mat, smooth)
def rock(k, sharp=.55, mat=None): # a stone with flat planes: a ball cut by random planes
    r = random.Random(k); cuts = [(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(), r.uniform(.55, .9)) for _ in range(16)]; V, F = blob((0, 0, 0), (1, 1, 1), 26, k, .1); W = []
    for v in V:
        for d, c in cuts:
            q = v.dot(d)
            if q > c: v = v - d * (q - c)
        W.append(Vector((v.x, v.y * .85, v.z * .7)))
    return mesh(W, F, mat, False, link=False)
def butte(k, r, h, mat, steps=5): # a red rock tower: buttresses round it, ledges up it
    R = random.Random(k); n, m = 110, 46; lev = sorted([0] + [R.uniform(.1, .95) for _ in range(steps)] + [1.01]); V, F = [], []
    for j in range(m):
        z = j / (m - 1); s = max(i for i, q in enumerate(lev) if q <= z); u = (z - lev[s]) / (lev[s + 1] - lev[s]); base = 1.18 - .09 * s - .035 * u + (.1 * (1 - u * 3) if u < .33 and s else 0) + .5 * max(0, .1 - z) * 3
        for i in range(n):
            a = i / n * TAU; q = noise.cell(Vector((math.cos(a) * 2.6 + 20, math.sin(a) * 2.6 + k, s * .5))) * .17 + noise.cell(Vector((math.cos(a) * 6 + 9, math.sin(a) * 6 + k, s + 3))) * .075 + nz(math.cos(a) * 9, math.sin(a) * 9, z * 4 + k) * .035; rr = r * (base + q + nz(math.cos(a), math.sin(a), k) * .3); V.append((math.cos(a) * rr, math.sin(a) * rr, z * h + (nz(math.cos(a) * 2, math.sin(a) * 2, k) * .05 * h if j == m - 1 else 0)))
    for j in range(m - 1):
        for i in range(n): F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    F.append(tuple((m - 1) * n + i for i in range(n))); return mesh(V, F, mat, False, link=False)
def tree(k, h, r, twist=1, limbs=6, deep=3, roots=5): # a bare tree, its limbs bent like fingers
    R = random.Random(k); parts = []
    def limb(p, d, l, r0, lev):
        n = 9; pts, rad = [p], [r0]; q = p; e = d.normalized()
        for i in range(1, n): e = (e + Vector((R.gauss(0, .16), R.gauss(0, .16), R.gauss(.04, .12))) * twist).normalized(); q = q + e * l / (n - 1); pts.append(q); rad.append(r0 * (1 - .82 * i / (n - 1)))
        parts.append(tube(pts, rad, 10 if lev < 2 else 6))
        if lev < deep:
            for _ in range(3 if lev < 2 else 2): i = R.randrange(3, n); limb(pts[i], (pts[i] - pts[i - 1]).normalized() + Vector((R.gauss(0, .7), R.gauss(0, .7), R.gauss(.15, .4))), l * R.uniform(.4, .65), rad[i] * .8, lev + 1)
    n = 26; rt = [R.random() * TAU for _ in range(roots)]; ox, oy = R.uniform(0, 50), R.uniform(0, 50); pts = [(nz(ox + i * .17) * .9 * twist * (i / n) * h * .1, nz(oy + i * .17) * .9 * twist * (i / n) * h * .1, -.3 + h * (i / (n - 1)) ** 1.35) for i in range(n)]
    wob = lambda i, a, p: 1 + math.exp(-max(0, p.z) * 1.5 / max(.3, r * 1.8)) * (.2 + 2.1 * max([max(0, math.cos(a - z)) ** 7 for z in rt])) + (.5 - abs((a * 8 / TAU + nz(p.z * .6, a, k) * 1.6) % 1 - .5)) * .3 - .07
    parts.append(tube(pts, [r * (1 - .6 * (i / (n - 1)) ** 1.3) for i in range(n)], 44, wob))
    for b in range(limbs): z = R.uniform(.35, .98); i = int(z * (n - 1)); a = R.random() * TAU; limb(Vector(pts[i]), Vector((math.cos(a), math.sin(a), R.uniform(.1, .8))), h * R.uniform(.25, .5), r * .42 * (1.2 - z * .5), 1)
    return parts
def pine(k, h, r0, z0=.3, tiers=19):
    R = random.Random(k); V, F = [], []
    for t in range(tiers):
        u = t / (tiers - 1); z = lerp(z0, h, u); r = r0 * (1 - u) ** .9 + .12 * r0; n = max(6, int(17 * (1 - u * .55)))
        for i in range(n):
            a = (i + R.random() * .8) / n * TAU; l = r * R.uniform(.75, 1.15); d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); dr = R.uniform(.5, .85) * l; w = l * .27; b = len(V); z_ = z + R.uniform(-.5, .5) * h / tiers * 1.5
            for q in range(6): v = q / 5; c = Vector((0, 0, z_ + .2)) + d * l * v + Vector((0, 0, .18 * l * math.sin(v * 2) - dr * v * v)); ww = w * (math.sin(min(1, v * 1.15 + .12) * math.pi) ** .7 * (1.25 if q % 2 else .75)) if q < 5 else 0; V += [c - s * ww + Vector((0, 0, -ww * .55)), c, c + s * ww + Vector((0, 0, -ww * .55))]
            for q in range(5): e = b + q * 3; F += [(e, e + 1, e + 4, e + 3), (e + 1, e + 2, e + 5, e + 4)]
    return V, F
def leaves(k, r, n, size): # the crown of a tree, in clumps of leaves
    R = random.Random(k); V, F = [], []
    for _ in range(n):
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); p = d * r * R.uniform(.72, 1.05) * (1 + .3 * noise.noise(d * 2 + Vector((k, 0, 0)))); p.z *= .72; u = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, .5))).normalized(); w = u.cross(d).normalized(); s = size * R.uniform(.6, 1.3); b = len(V); V += [p - u * s, p + w * s * .42 + d * s * .15, p + u * s, p - w * s * .42 + d * s * .15]; F.append((b, b + 1, b + 2, b + 3))
    return V, F
def tuft(k, n=18, h0=.16, h1=.42, wide=.1, blade=.011, lean=.5):
    R = random.Random(k); V, F = [], []
    for _ in range(n):
        x, y = R.gauss(0, wide), R.gauss(0, wide); a = R.random() * TAU; h = R.uniform(h0, h1); l = Vector((math.cos(a), math.sin(a), 0)) * h * R.uniform(.2, .7) * lean * 2; s = Vector((-math.sin(a), math.cos(a), 0)) * blade; b = len(V); p = Vector((x, y, 0)); q = p + l * .35 + Vector((0, 0, h * .6)); V += [p - s, p + s, q + s * .8, q - s * .8, p + l + Vector((0, 0, h))]; F += [(b, b + 1, b + 2, b + 3), (b + 3, b + 2, b + 4)]
    return V, F
def tent(k, h, r, open_to=None): # a hide tent: poles crossing at the top, a seam, a band, a door. materials: hide, dark of the door, poles, band
    R = random.Random(k); n = 72; rows = [0, .1, .13, .2, .23, .4, .6, .8, .93]; V, F, M = [], [], []; face = open_to if open_to is not None else -math.pi / 2
    def rim(a, u): return r * (1 - u) * (1 + .028 * math.sin(a * 14 + k) * (1 - u) ** .5 + .03 * nz(a * 2, u * 3, k)) + .09
    for u in rows:
        for i in range(n): a = i / n * TAU; q = rim(a, u); V.append((math.cos(a) * q, math.sin(a) * q, u * h))
    for j in range(len(rows) - 1):
        for i in range(n):
            a = (i + .5) / n * TAU; off = abs((a - face + math.pi) % TAU - math.pi); u = rows[j]
            if off < .36 * (1 - u / .55): continue
            F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)); M.append(3 if j in (1, 3) else 0)
    parts = [(V, F)]; o = []; m0 = M
    for i in range(9): a = i / 9 * TAU + .2; d = Vector((math.cos(a), math.sin(a), 0)); top = Vector((0, 0, h * .96)) - d * r * R.uniform(.16, .3) + Vector((0, 0, h * R.uniform(.12, .24))); o.append((*tube([d * r * .93, top], [.045 * h / 3, .03 * h / 3], 7), 2))
    d = Vector((math.cos(face), math.sin(face), 0)); s = Vector((-d.y, d.x, 0)); o.append(([d * r * .6 - s * r * .5, d * r * .6 + s * r * .5, Vector((0, 0, h * .7))], [(0, 1, 2)], 1)) # the dark inside
    for q in (-1, 1): a = face + q * .36; p = Vector((math.cos(a), math.sin(a), 0)) * r; p2 = d * r * .48 + Vector((0, 0, h * .5)); o.append(([p + d * .05, p + s * q * .22 * r + d * .12 * r, p2 + d * .04], [(0, 1, 2)], 0))
    VV, FF, MM = list(V), list(F), list(m0)
    for v, f, mi in o: b = len(VV); VV += list(v); FF += [tuple(x + b for x in q) for q in f]; MM += [mi] * len(f)
    return VV, FF, MM

def shoot(out, w, h, samples, at=(0, 0, 1.6), to=(0, 10, 1.6), lens=28, focus=None, fstop=2.8, fires=(), horizon=None):
    import json
    if horizon: # tip the camera so that the far ground lies at this height in the picture (0 top, 1 bottom)
        k = math.tan(math.atan(18 / lens)) * h / w; to = (at[0], at[1] + 10, at[2] - 10 * (.5 - horizon) * 2 * k)
    W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; g = G(W.node_tree); bg = W.node_tree.nodes['Background']; tc = g.new('TexCoord'); se = g.new('SeparateXYZ'); g.l.new(tc.outputs['Generated'], se.inputs[0]); r = g.new('ValToRGB'); g.l.new(se.outputs[2], r.inputs[0]); r.color_ramp.elements[0].color = lin(L.sky[0]); r.color_ramp.elements[1].position = .6; r.color_ramp.elements[1].color = lin(L.sky[1]); g.l.new(r.outputs[0], bg.inputs[0]); g.l.new(g.new('LightPath').outputs['Is Glossy Ray'], bg.inputs[1]) # only water sees the sky: it is painted later
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.objects.link(c); S.camera = c; c.location = at; c.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = lens; c.data.sensor_width = 36; c.data.clip_start = .03; c.data.clip_end = 5000
    if focus: c.data.dof.use_dof = True; c.data.dof.focus_distance = focus; c.data.dof.aperture_fstop = fstop
    S.render.engine = 'CYCLES'; y = S.cycles; y.device = 'CPU'; y.samples = samples; y.use_adaptive_sampling = True; y.adaptive_threshold = .05; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.max_bounces = 3; y.diffuse_bounces = 0; y.glossy_bounces = 1; y.transmission_bounces = 0; y.transparent_max_bounces = 8; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 2
    S.render.film_transparent = True; S.render.resolution_x, S.render.resolution_y = w, h; S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = out; bpy.ops.render.render(write_still=True)
    # where the fires are, and which parts are water (red) and leaves (green): move.py and the battles need to know
    from bpy_extras.object_utils import world_to_camera_view as see
    spot = lambda p: (lambda a, b: [round(a.x, 4), round(1 - a.y, 4), round(b.y - a.y, 4)])(see(S, c, Vector(p)), see(S, c, Vector(p) + Vector((0, 0, 1)))); bpy.context.view_layer.update(); json.dump([spot(p) for p in fires], open(out.replace('.png', '.json'), 'w'))
    for m in bpy.data.materials:
        q = m.get('part', ''); t = m.node_tree; t.nodes.clear(); g = G(t); e = g.new('Emission'); e.inputs[0].default_value = (1, 0, 0, 1) if q == 'water' else (0, 1, 0, 1) if q == 'leaf' else (0, 0, 0, 1); g.l.new(e.outputs[0], g.new('OutputMaterial').inputs[0])
    y.samples = 4; y.use_denoising = False; S.view_settings.view_transform = 'Raw'; S.render.resolution_x, S.render.resolution_y = w // 2, h // 2; S.render.filepath = out.replace('.png', '-parts.png'); bpy.ops.render.render(write_still=True)
