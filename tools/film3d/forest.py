# The wolf's run through the forest in the last warm light of the day, a 3D cartoon made by this script in Blender (free): see README.
# python forest.py <out folder> <from> <to> [every] [scale%] [samples]
import bpy, bmesh, math, random, sys, time
from mathutils import Vector, Matrix, Euler, noise, Quaternion
OUT, A, B = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); EVERY = int((sys.argv + ['1'] * 9)[4]); PCT = int(sys.argv[5]) if len(sys.argv) > 5 else 100; SAMPLES = int(sys.argv[6]) if len(sys.argv) > 6 else 12
SHOT = __import__('os').environ.get('SHOT', 'run'); FPS, LAST = 24, 264; R = random.Random(5)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = S.collection
lin = lambda h: tuple((lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1,)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a)))); lerp = lambda a, b, t: a + (b - a) * t

MOON = Vector((-.42, 1, .5)).normalized()
def mist():
    g = bpy.data.node_groups.new('mist', 'ShaderNodeTree'); g.interface.new_socket('Shader', in_out='INPUT', socket_type='NodeSocketShader'); g.interface.new_socket('Shader', in_out='OUTPUT', socket_type='NodeSocketShader'); n, l = g.nodes, g.links; i, o = n.new('NodeGroupInput'), n.new('NodeGroupOutput')
    def math_(op, a, b=None, c=None):
        m = n.new('ShaderNodeMath'); m.operation = op
        for k, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): m.inputs[k].default_value = v
            else: l.new(v, m.inputs[k])
        return m.outputs[0]
    cam = n.new('ShaderNodeCameraData'); geo = n.new('ShaderNodeNewGeometry'); dot = n.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; l.new(geo.outputs['Incoming'], dot.inputs[0]); dot.inputs[1].default_value = -MOON; near = math_('POWER', math_('MAXIMUM', dot.outputs['Value'], 0.0), 7.0)
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'], sep.inputs[0]); low = math_('EXPONENT', math_('MULTIPLY', math_('MAXIMUM', sep.outputs[2], 0.0), -.16)); thick = math_('ADD', .5, math_('MULTIPLY', low, .7)); d = math_('MULTIPLY', math_('MAXIMUM', math_('SUBTRACT', cam.outputs['View Distance'], 3.0), 0.0), math_('MULTIPLY', thick, -1 / 46)); f = math_('SUBTRACT', 1.0, math_('EXPONENT', d)); path = n.new('ShaderNodeLightPath'); f = math_('MULTIPLY', f, path.outputs['Is Camera Ray'])
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; l.new(near, mix.inputs['Factor']); mix.inputs[6].default_value = lin('#a3ad7c'); mix.inputs[7].default_value = lin('#ffeeb4'); e = n.new('ShaderNodeEmission'); l.new(mix.outputs[2], e.inputs[0]); x = n.new('ShaderNodeMixShader'); l.new(f, x.inputs[0]); l.new(i.outputs[0], x.inputs[1]); l.new(e.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs[0]); return g
MIST = mist()
def through(n, l, sock, o): q = n.new('ShaderNodeGroup'); q.node_tree = MIST; l.new(sock, q.inputs[0]); l.new(q.outputs[0], o.inputs[0])
# ---------- paint: flat light and flat shade with a hard edge between, as a cel painter does it ----------
def paint(name, light, shade, vary=0, glow=0, back=None, grain=None, brush=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial')
    if glow: e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(light); e.inputs[1].default_value = glow; l.new(e.outputs[0], o.inputs[0]); return m
    t = n.new('ShaderNodeBsdfToon'); t.inputs['Size'].default_value = .78; t.inputs['Smooth'].default_value = .06; t.inputs['Color'].default_value = lin(light)
    e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(shade); e.inputs[1].default_value = 1
    if vary:
        i = n.new('ShaderNodeObjectInfo'); h = [n.new('ShaderNodeHueSaturation') for _ in range(2)]; mp = n.new('ShaderNodeMapRange'); mp.inputs[3].default_value = 1 - vary; mp.inputs[4].default_value = 1 + vary; l.new(i.outputs['Random'], mp.inputs[0])
        mh = n.new('ShaderNodeMapRange'); mh.inputs[3].default_value = .5 - vary * .09; mh.inputs[4].default_value = .5 + vary * .09; l.new(i.outputs['Random'], mh.inputs[0])
        for hh, c, tgt in ((h[0], light, t.inputs['Color']), (h[1], shade, e.inputs[0])): hh.inputs['Color'].default_value = lin(c); l.new(mp.outputs[0], hh.inputs['Value']); l.new(mh.outputs[0], hh.inputs['Hue']); l.new(hh.outputs[0], tgt)
    if grain: # dark strokes and pale ones along the bark, and moss where it faces up and low down
        tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, grain[0]); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = grain[1]; nz.inputs['Detail'].default_value = 3; nz.inputs['Distortion'].default_value = .6; l.new(tc.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], nz.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'EASE'; r.color_ramp.elements[0].position = .34; r.color_ramp.elements[0].color = (.5, .48, .48, 1); r.color_ramp.elements[1].position = .44; r.color_ramp.elements[1].color = (1, 1, 1, 1); e3 = r.color_ramp.elements.new(.6); e3.color = (1.4, 1.34, 1.2, 1); l.new(nz.outputs[0], r.inputs[0])
        sp = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sp.inputs[0]); n2 = n.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 2.6; n2.inputs['Detail'].default_value = 4; l.new(tc.outputs['Object'], n2.inputs['Vector']); mo = n.new('ShaderNodeMath'); mo.operation = 'MULTIPLY_ADD'; mo.inputs[1].default_value = -.13; l.new(sp.outputs[2], mo.inputs[0]); l.new(n2.outputs[0], mo.inputs[2]); th = n.new('ShaderNodeMapRange'); th.inputs[1].default_value = grain[2] - .035; th.inputs[2].default_value = grain[2] + .05; th.inputs[4].default_value = .82; l.new(mo.outputs[0], th.inputs[0])
        for tgt, mc in ((t.inputs['Color'], '#9ba24a'), (e.inputs[0], '#48532a')):
            src = tgt.links[0].from_socket if tgt.links else None; mu = n.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs['Factor'].default_value = 1; l.new(src, mu.inputs[6]) if src else setattr(mu.inputs[6], 'default_value', tgt.default_value[:]); l.new(r.outputs[0], mu.inputs[7]); mm_ = n.new('ShaderNodeMix'); mm_.data_type = 'RGBA'; l.new(th.outputs[0], mm_.inputs['Factor']); l.new(mu.outputs[2], mm_.inputs[6]); mm_.inputs[7].default_value = lin(mc); l.new(mm_.outputs[2], tgt)
    if brush:
        geo = n.new('ShaderNodeNewGeometry')
        def dabs(size, scale, lo, hi): mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; l.new(geo.outputs['Position'], mp.inputs[0]); z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = size; z.inputs['Detail'].default_value = 5; z.inputs['Roughness'].default_value = .68; z.inputs['Distortion'].default_value = .5; l.new(mp.outputs[0], z.inputs['Vector']); q = n.new('ShaderNodeMapRange'); q.inputs[1].default_value = lo; q.inputs[2].default_value = hi; l.new(z.outputs[0], q.inputs[0]); return q.outputs[0]
        big, small = dabs(.5, (1, 1.5, 1), .42, .6), dabs(5, (.35, 1.6, 1), .47, .6)
        for tgt, two_, three in ((t.inputs['Color'], '#a3a24c', '#e2c47c'), (e.inputs[0], '#38492c', '#7d7444')):
            last_ = None
            for fac, col, k in ((big, two_, .85), (small, three, .6)): x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; kk = n.new('ShaderNodeMath'); kk.operation = 'MULTIPLY'; kk.inputs[1].default_value = k; l.new(fac, kk.inputs[0]); l.new(kk.outputs[0], x.inputs['Factor']); x.inputs[6].default_value = tgt.default_value[:]; l.new(last_, x.inputs[6]) if last_ else None; x.inputs[7].default_value = lin(col); last_ = x.outputs[2]
            l.new(last_, tgt)
    a = n.new('ShaderNodeAddShader'); l.new(t.outputs[0], a.inputs[0]); l.new(e.outputs[0], a.inputs[1]); last = a
    if back: # leaves let the moon through
        b = n.new('ShaderNodeBsdfTranslucent'); b.inputs[0].default_value = lin(back); a2 = n.new('ShaderNodeAddShader'); l.new(a.outputs[0], a2.inputs[0]); l.new(b.outputs[0], a2.inputs[1]); last = a2
    through(n, l, last.outputs[0], o); return m
def ink_paint():
    m = bpy.data.materials.new('ink'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); g = n.new('ShaderNodeNewGeometry'); t = n.new('ShaderNodeBsdfTransparent'); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = lin('#1c1410'); eg = n.new('ShaderNodeGroup'); eg.node_tree = MIST; l.new(e.outputs[0], eg.inputs[0]); x = n.new('ShaderNodeMixShader'); p = n.new('ShaderNodeLightPath'); q = n.new('ShaderNodeMath'); q.operation = 'SUBTRACT'; q.inputs[0].default_value = 1; l.new(p.outputs['Is Camera Ray'], q.inputs[1]); mx = n.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; l.new(g.outputs['Backfacing'], mx.inputs[0]); l.new(q.outputs[0], mx.inputs[1]); l.new(mx.outputs[0], x.inputs[0]); l.new(eg.outputs[0], x.inputs[1]); l.new(t.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs[0]); return m
INK = ink_paint()
P = dict(ground=paint('ground', '#cfae5e', '#5a5a34', 0, brush=True), bark=paint('bark', '#9a7a54', '#40342a', .1, grain=(.16, 5.5, .42)), barkd=paint('barkd', '#94744e', '#43362a', grain=(1, 4, .46)), moss=paint('moss', '#a3a84c', '#4a5429', .15), pine=paint('pine', '#8a9c48', '#3a4c2e', .2, back='#8c8c30'), leaf=paint('leaf', '#e0893a', '#83482a', .35, back='#a05a20'), fern=paint('fern', '#a4b84c', '#4a6030', .2, back='#7c8c2c'), grass=paint('grass', '#bdb452', '#62683a', .2, back='#7c7828'), rock=paint('rock', '#bcae92', '#625a4e', .1), cap=paint('cap', '#cf5638', '#7a2c24', .1), stem=paint('stem', '#f0e4cc', '#94866e'),
    fur=paint('fur', '#b9afa2', '#6c635e'), furl=paint('furl', '#f0e6d4', '#a09486'), claw=paint('claw', '#4a4240', '#241e1e'), skin=paint('skin', '#cf9468', '#8a5a48'), hair=paint('hair', '#3c3230', '#1c1618'), hide=paint('hide', '#b48a54', '#6a4a34'), hided=paint('hided', '#85603e', '#483226'), red=paint('red', '#c8452f', '#7a2822'), tur=paint('tur', '#4fbcb0', '#24645f'), feather=paint('feather', '#f2ecdc', '#968a7e'), log=paint('log', '#7d5a3e', '#3a281e'), fire1=paint('fire1', '#ff6a1c', '', glow=1.15), fire2=paint('fire2', '#ffb23a', '', glow=1.2), fire3=paint('fire3', '#fff2bc', '', glow=1.5), ember=paint('ember', '#ffb04a', '', glow=8), eye=paint('eye', '#f4f0e6', '', glow=.9), iris=paint('iris', '#2a1a14', '', glow=.4), fly=paint('fly', '#fff3c4', '', glow=1.6), moon=paint('moon', '#fff6dc', '', glow=1.3))

# ---------- shapes ----------
def mesh(name, verts, faces, mat, smooth=True, link=True, coll=None):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in verts], [], faces); m.update(); mats = mat if isinstance(mat, list) else [mat]; [m.materials.append(x) for x in mats]
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    o = bpy.data.objects.new(name, m); (coll or C).objects.link(o) if link else None; return o
def ink(o, w):
    if not w: return o # the world is painted without lines: only what lives is inked
    o.data.materials.append(INK); s = o.modifiers.new('ink', 'SOLIDIFY'); s.thickness = w; s.offset = 1; s.use_flip_normals = True; s.use_rim = False; s.material_offset = 20; return o
def tube(pts, rad, sides=10, wob=None, cap=True):
    V, F = [], []; up = Vector((0, 0, 1)); n = len(pts); pts = [Vector(p) for p in pts]; prev = None
    for i, p in enumerate(pts):
        d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); x = prev if prev else (d.cross(up) if abs(d.z) < .95 else d.cross(Vector((0, 1, 0)))); x = (x - d * x.dot(d)).normalized(); prev = x; y = d.cross(x)
        for k in range(sides): a = k / sides * math.tau; r = rad[i] * (wob(i, a, p) if wob else 1); V.append(p + x * math.cos(a) * r + y * math.sin(a) * r)
    for i in range(n - 1):
        for k in range(sides): F.append((i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k))
    if cap: F.append(tuple(range(sides))[::-1]); F.append(tuple((n - 1) * sides + k for k in range(sides)))
    return V, F
def join(parts):
    V, F, M = [], [], []
    for v, f, m in parts: b = len(V); V += list(v); F += [tuple(i + b for i in q) for q in f]; M += [m] * len(f)
    return V, F, M
def many(name, parts, mats, smooth=True, coll=None):
    V, F, M = join(parts); o = mesh(name, V, F, mats, smooth, coll=coll); o.data.polygons.foreach_set('material_index', M); return o

# the way the wolf runs: it bends between the trees and ends at the clearing
def way(s): return Vector((math.sin(s * .115) * 3.1 + math.sin(s * .047 + 1) * 2.4 - 2.0, s, 0))
END = 74.0; FIRE = way(END) + Vector((0, 4.6, 0))
def land(x, y):
    d = abs(x - way(max(-20, min(y, END))).x); far = ss(1.2, 9, d); h = noise.fractal(Vector((x * .09, y * .09, 3)), 1, 2, 4) * 1.15 * (.25 + far) + far * .9; c = ss(9, 4.5, (Vector((x, y, 0)) - FIRE).length); return lerp(h, .0, c)
def ground():
    V, F = [], []; nx, ny = 190, 420
    for j in range(ny):
        for i in range(nx): u = (i / (nx - 1) * 2 - 1); x = way(0).x + math.copysign(abs(u) ** 1.6, u) * 46; y = -8 + j / (ny - 1) * 135; V.append((x, y, land(x, y) + noise.noise(Vector((x * 1.7, y * 1.7, 0))) * .05))
    for j in range(ny - 1):
        for i in range(nx - 1): F.append((j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i))
    return mesh('ground', V, F, P['ground'])

LIB = bpy.data.collections.new('lib')
def trunk(k, h, r):
    rr = random.Random(k); n = 26; bend = [Vector((noise.noise(Vector((i * .16, k, 0))) * .5 * (i / n), noise.noise(Vector((i * .16, k, 9))) * .5 * (i / n), 0)) for i in range(n)]; pts = [(bend[i].x, bend[i].y, -.5 + (i / (n - 1)) ** 1.5 * h) for i in range(n)]; roots = [rr.random() * math.tau for _ in range(5)]
    def wob(i, a, p): b = math.exp(-max(0, p.z) * 1.7 / max(.35, r * 1.6)); q = max([max(0, math.cos(a - z)) ** 7 for z in roots]); return 1 + b * (.25 + 1.9 * q) + (.5 - abs((a * 9 / math.tau + noise.noise(Vector((p.z * .7, a, k))) * 1.6) % 1 - .5)) * .26 - .06
    V, F = tube(pts, [r * (1 - .72 * (i / (n - 1)) ** 1.5) for i in range(n)], 54, wob); parts = [(V, F, 0)]
    for b in range(9): # dead lower branches
        z = rr.uniform(.22, .7) * h; a = rr.random() * math.tau; l = rr.uniform(.6, 1.7); d = Vector((math.cos(a), math.sin(a), rr.uniform(-.1, .35))); q = [Vector((0, 0, z)) + d * l * t + Vector((0, 0, -.25 * t * t * l)) for t in (0, .3, .6, 1)]; v, f = tube(q, [.07 * r / .35, .05, .03, .008], 6); parts.append((v, f, 0))
    return parts
def blob(c, rad, n=14, k=0, rough=.2):
    V, F = [], []; m = n // 2 + 1
    for j in range(m + 1):
        for i in range(n): t = j / m * math.pi; a = i / n * math.tau; d = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t))); V.append(Vector(c) + Vector((d.x * rad[0], d.y * rad[1], d.z * rad[2])) * (1 + rough * noise.noise(d * 2.2 + Vector((k, 0, 0)))))
    for j in range(m):
        for i in range(n): F.append((j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n))
    return V, F
def boughs(k, h, r0, z0): # a pine's skirts: rings of hanging, pointed sprays
    rr = random.Random(k); V, F = [], []; tiers = 11
    for t in range(tiers):
        u = t / (tiers - 1); z = lerp(z0, h * 1.02, u); r = r0 * (1 - u) ** .85 + .25; n = max(7, int(20 * (1 - u * .55)))
        for i in range(n):
            a = (i + rr.random() * .8) / n * math.tau; L = r * rr.uniform(.75, 1.15); d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); droop = rr.uniform(.28, .5) * L; w = L * .2
            segs = 6; base = len(V)
            for q in range(segs + 1): v = q / segs; c = Vector((0, 0, z + .25)) + d * L * v + Vector((0, 0, .18 * L * math.sin(v * 2) - droop * v * v)); ww = w * (math.sin(min(1, v * 1.15 + .12) * math.pi) ** .7 * (1.25 if q % 2 else .7)) if q < segs else .0; V += [c - s * ww + Vector((0, 0, -ww * .55)), c, c + s * ww + Vector((0, 0, -ww * .55))]
            for q in range(segs): b = base + q * 3; F += [(b, b + 1, b + 4, b + 3), (b + 1, b + 2, b + 5, b + 4)]
    return V, F
def leaf_mesh(k): # an oak leaf, curled
    rr = random.Random(k); n = 9; V, F = [], []; cu = rr.uniform(.5, 1.6)
    for i in range(n): v = i / (n - 1); w = (.34 * math.sin(v * math.pi) ** .6 * (1.15 if i % 2 else .68)) if 0 < i < n - 1 else .015; z = math.sin(v * math.pi) * .22 * cu; V += [(-w, v - .5, z + w * .55 * cu), (0, v - .5, z), (w, v - .5, z + w * .4 * cu)]
    for i in range(n - 1): b = i * 3; F += [(b, b + 1, b + 4, b + 3), (b + 1, b + 2, b + 5, b + 4)]
    return V, F
def fern_mesh(k):
    rr = random.Random(k); parts = []
    for f in range(9):
        a = f / 9 * math.tau + rr.random() * .5; L = rr.uniform(.55, .95); d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); V, F = [], []; n = 15
        for i in range(n): v = i / (n - 1); c = d * L * v * .95 + Vector((0, 0, L * (1.1 * v - 1.0 * v * v))); w = .2 * L * (1 - v) ** .8 * min(1, v * 5 + .15); b = len(V); V += [c - s * .006, c + s * .006, c + s * w + d * w * .5 - Vector((0, 0, w * .25)), c - s * w + d * w * .5 - Vector((0, 0, w * .25)), c + d * L * .04]; F += [(b + 1, b + 2, b + 4), (b + 4, b + 3, b)]
        parts.append((V, F, 0))
    return parts
def tuft_mesh(k):
    rr = random.Random(k); V, F = [], []
    for g in range(16):
        x, y = rr.gauss(0, .09), rr.gauss(0, .09); a = rr.random() * math.tau; h = rr.uniform(.16, .42); l = Vector((math.cos(a), math.sin(a), 0)) * h * rr.uniform(.2, .7); s = Vector((-math.sin(a), math.cos(a), 0)) * .011; b = len(V); p = Vector((x, y, 0)); V += [p - s, p + s, p + l * .35 + Vector((0, 0, h * .6)) + s * .8, p + l * .35 + Vector((0, 0, h * .6)) - s * .8, p + l + Vector((0, 0, h))]; F += [(b, b + 1, b + 2, b + 3), (b + 3, b + 2, b + 4)]
    return V, F

ground(); G = lambda x, y, dz=0: Vector((x, y, land(x, y) + dz))
def copies(src, n): return [o for o in src]
def place(src, loc, rot, sc): o = bpy.data.objects.new(src.name, src.data); o.location = loc; o.rotation_euler = rot; o.scale = (sc,) * 3 if not isinstance(sc, tuple) else sc; C.objects.link(o); [o.modifiers.new('ink', 'SOLIDIFY') and None for _ in ()]; return o
def baked(o): # keep the ink in the mesh so that every copy has it
    dg = bpy.context.evaluated_depsgraph_get(); m = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); return bpy.data.objects.new(m.name, m)
trunks = [baked(ink(many(f'trunk{k}', trunk(k, h, r), [P['bark'], P['moss']]), 0)) for k, h, r in ((1, 13, .34), (2, 15, .46), (3, 12, .27), (4, 16, .58))]
def dbl(o): return o
skirts = [mesh(f'pine{k}', *boughs(k, h, r, z), P['pine'], smooth=False) for k, h, r, z in ((1, 13, 2.5, 4.2), (2, 15, 3.0, 4.8), (3, 12, 2.2, 3.4), (4, 16, 3.3, 5.6))]; [C.objects.unlink(o) for o in skirts]
young = [mesh(f'young{k}', *boughs(k + 20, 2.3, 1.0, .25), P['pine'], smooth=False) for k in range(3)]; [C.objects.unlink(o) for o in young]
bare = []
y = -4.0
for i in range(330):
    y = R.uniform(-6, 118); side = R.choice((-1, 1)); off = R.uniform(1.5, 5) if R.random() < .42 else R.uniform(4, 34); x = way(min(y, END)).x + side * off
    if (Vector((x, y, 0)) - FIRE).length < 5.2 or any((x - a) ** 2 + (y - b) ** 2 < 1.5 for a, b in bare): continue
    if abs(x - FIRE.x) < 2.2 and y > FIRE.y: continue
    bare.append((x, y)); k = R.randrange(4); sc = R.uniform(.85, 1.3); rot = (R.uniform(-.04, .04), R.uniform(-.04, .04), R.random() * 6.28); place(trunks[k], G(x, y), rot, sc); setattr(place(skirts[k], G(x, y), rot, sc), 'visible_shadow', False)
def scatter(src, n, w, sc, tilt=.2, lift=0, near=0, y1=100, clear=0):
    for i in range(n):
        y = R.uniform(-5, y1); x = way(min(y, END)).x + R.choice((-1, 1)) * (near + abs(R.gauss(0, w)))
        if clear and (Vector((x, y, 0)) - FIRE).length < clear: continue
        place(R.choice(src), G(x, y, lift), (R.gauss(0, tilt), R.gauss(0, tilt), R.random() * 6.28), R.uniform(*sc))
def lib(name, n, f, m, smooth=False): r = [mesh(f'{name}{k}', *f(k), P[m], smooth) for k in range(n)]; [C.objects.unlink(o) for o in r]; return r
leaves = lib('leaf', 7, leaf_mesh, 'leaf'); tufts = lib('tuft', 5, tuft_mesh, 'grass'); ferns = []
for k in range(4): o = many(f'fern{k}', fern_mesh(k), [P['fern']], False); C.objects.unlink(o); ferns.append(o)
rocks = [baked(ink(mesh(f'rock{k}', *blob((0, 0, 0), (1, .8, .55), 18, k * 7, .55), P['rock']), 0)) for k in range(4)]
def shroom(k): cap = [(math.sin(t) * .5, math.cos(t) * .36 + .55) for t in [i / 8 * 1.75 for i in range(9)]]; V = [(r * math.cos(a), r * math.sin(a), z) for r, z in cap for a in [q / 16 * math.tau for q in range(16)]]; F = [(j * 16 + i, (j + 1) * 16 + i, (j + 1) * 16 + (i + 1) % 16, j * 16 + (i + 1) % 16) for j in range(8) for i in range(16)]; v, f = tube([(0, 0, -.1), (0.02, 0, .3), (0, 0, .62)], [.14, .1, .09], 10); return [(V, F, 0), (v, f, 1)]
shr = [baked(ink(many('shroom', shroom(0), [P['cap'], P['stem']]), 0))]
scatter(leaves, 9000, 2.6, (.1, .2), .5, .03); scatter(leaves, 2600, 9, (.14, .24), .5, .03); scatter(tufts, 4200, 3.2, (.5, 1.25), .15, 0, .45, clear=2); scatter(ferns, 620, 2.6, (.5, 1.15), .12, 0, 1.0, clear=4); scatter(rocks, 90, 4, (.12, .6), .3, -.05, 1.0, clear=3); scatter(young, 150, 8, (.5, 1.5), .05, 0, 2.2, clear=6); scatter(shr, 90, 1.8, (.12, .34), .15, 0, .8, clear=2)
# the fallen tree it leaps
LOG = 37.0; c = way(LOG); pts = [c + Vector((lerp(-4.6, 4.2, i / 15), math.sin(i * .5) * .12 + lerp(-.5, .6, i / 15), .36 + land(c.x, LOG) + lerp(.28, 0, i / 15))) for i in range(16)]; V, F = tube(pts, [.36 - .009 * i for i in range(16)], 44, lambda i, a, p: 1 + (.5 - abs((a * 8 / math.tau + noise.noise(Vector((p.x, a, 0)))) % 1 - .5)) * .2); parts = [(V, F, 0)]
for i in range(26): q = pts[R.randrange(1, 15)]; parts.append((*blob(q + Vector((R.uniform(-.2, .2), R.uniform(-.15, .15), .27)), (R.uniform(.12, .3), R.uniform(.1, .2), .09), 12, i, .5), 1))
ink(many('fallen', parts, [P['barkd'], P['moss']]), 0)

# ---------- the wolf's own front legs, seen from its eyes ----------
def spikes(path, rad, n, k, L, w, back=1):
    rr = random.Random(k); V, F = [], []
    for i in range(n):
        u = rr.random(); q = u * (len(path) - 1); j = min(len(path) - 2, int(q)); p = Vector(path[j]).lerp(Vector(path[j + 1]), q - j); r = lerp(rad[j], rad[j + 1], q - j); d = (Vector(path[j + 1]) - Vector(path[j])).normalized(); a = rr.random() * math.tau; x = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); y = d.cross(x); o = x * math.cos(a) + y * math.sin(a); t = d.cross(o); l = L * rr.uniform(.6, 1.3); b = len(V); p0 = p + o * r * .93; V += [p0 - t * w, p0 + o * r * .12, p0 + t * w, p0 - d * back * l + o * l * .3]; F += [(b, b + 1, b + 3), (b + 1, b + 2, b + 3)]
    return V, F
def foreleg():
    pth = [(0, -.95, -.02), (0, -.5, -.01), (0, -.3, 0), (0, -.16, 0), (0, -.06, 0), (0, 0, 0)]; rad = [.085, .074, .062, .05, .038, .034]; v, f = tube(pth, rad, 18); return ink(many('foreleg', [(v, f, 0), (*spikes(pth, rad, 620, 3, .075, .013), 0), (*spikes(pth, rad, 260, 4, .07, .012), 1)], [P['fur'], P['furl']], False), .004)
def paw():
    parts = [(*blob((0, .03, -.004), (.052, .066, .036), 20, 1, .05), 0)]
    for i, x in enumerate((-.036, -.013, .013, .036)): yy = .088 - abs(x) * .55; parts.append((*blob((x, yy, -.012), (.0165, .032, .021), 14, i, .03), 0)); v, f = tube([(x, yy + .024, -.014), (x, yy + .043, -.018), (x, yy + .056, -.03)], [.007, .005, .001], 8); parts.append((v, f, 2))
    parts.append((*spikes([(0, -.05, .0), (0, .0, .004)], [.034, .044], 60, 9, .03, .007), 1)); return ink(many('paw', parts, [P['fur'], P['furl'], P['claw']], True), .0035)
LEGS = [(foreleg(), paw()), (foreleg(), paw())]
for _, o in LEGS: o.scale = (1.75, 1.9, 1.6)

# ---------- the boy at his fire ----------
BOY = Vector((FIRE.x - .5, FIRE.y - 1.55, 0)); BOY.z = land(BOY.x, BOY.y); Bd = bpy.data.objects.new('boy', None); C.objects.link(Bd); Bd.location = BOY; Bd.scale = (1.12,) * 3
def own(o, par=None): o.parent = par or Bd; return o
fold = lambda i, a, p: 1 + .05 * math.sin(a * 7 + i * .6) + .03 * math.sin(a * 13 - i)
v, f = tube([(0, -.02, .0), (0, -.03, .1), (0, -.045, .24), (0, -.035, .38), (0, 0, .5), (0, .015, .56), (0, .02, .6)], [.27, .255, .215, .2, .185, .12, .07], 40, fold); cloak = [(v, f, 0)]
for i in range(40): a = i / 40 * math.tau; V = [(math.cos(a) * .262, math.sin(a) * .25 - .02, .05), (math.cos(a + .1) * .262, math.sin(a + .1) * .25 - .02, .05), (math.cos(a + .05) * .315, math.sin(a + .05) * .3 - .02, -.03)]; cloak.append((V, [(0, 1, 2)], 1))
for z in (.17, .2): cloak.append((*tube([(math.cos(q / 40 * math.tau) * .244, math.sin(q / 40 * math.tau) * .244 - .04, z) for q in range(41)], [.009] * 41, 6, cap=False), 2))
for i in range(9): a = -math.pi / 2 + (i - 4) * .33; cloak.append((*blob((math.cos(a) * .24, math.sin(a) * .236 - .042, .27), (.024, .024, .034), 8, i, 0), 3))
cloak.append((*spikes([(math.cos(q / 40 * math.tau) * .15, math.sin(q / 40 * math.tau) * .145 + .0, .5 - .03 * math.sin(q / 40 * math.tau)) for q in range(41)], [.035] * 41, 420, 5, .07, .014), 4))
TORSO = own(ink(many('cloak', cloak, [P['hide'], P['hided'], P['red'], P['tur'], P['feather']]), .007))
legs = []
for s_ in (-1, 1): legs += [(*tube([(s_ * .12, .1, .1), (s_ * .15, .3, .33), (s_ * .15, .36, .36), (s_ * .13, .4, .2), (s_ * .12, .42, .03)], [.085, .07, .06, .052, .04], 16), 0), (*blob((s_ * .12, .47, .03), (.045, .09, .04), 14, 2, .05), 1), (*tube([(s_ * .19, .02, .46), (s_ * .22, .16, .36), (s_ * .15, .32, .3), (s_ * .03, .38, .29)], [.05, .042, .036, .032], 14), 0), (*blob((s_ * .02, .39, .29), (.045, .03, .035), 12, 4, .1), 0)]
own(ink(many('limbs', legs, [P['skin'], P['hided']]), .007))
Hd = bpy.data.objects.new('head', None); C.objects.link(Hd); Hd.parent = Bd; Hd.location = (0, .03, .61)
V, F = blob((0, 0, .12), (.086, .1, .122), 32, 0, 0)
def face(q): # a boy's face: jaw narrows, brow stands out, cheeks are wide
    x, y, z = q; zz = (z - .12) / .122; fr = ss(-.02, .09, y); x *= 1 - .3 * ss(-.15, -1, zz) ; y += fr * (.01 * math.exp(-((zz - .28) / .16) ** 2) - .011 * math.exp(-((zz - .06) / .13) ** 2) + .012 * math.exp(-((zz + .82) / .2) ** 2)); return (x, y, z)
hp = [([face(q) for q in V], F, 0), (*tube([(0, -.01, -.04), (0, 0, .03)], [.045, .043], 16), 0)]; front = lambda x, z: .1 * math.sqrt(max(0, 1 - (x / .086) ** 2 - ((z - .12) / .122) ** 2))
hp.append((*tube([(0, front(0, .142) + .002, .145), (0, front(0, .118) + .014, .115), (0, front(0, .098) + .021, .096), (0, front(0, .088) + .003, .086)], [.007, .0105, .0145, .007], 12), 0))
for s_ in (-1, 1):
    ex = s_ * .034; ey = front(.034, .13) - .004; hp.append((*blob((ex, ey, .13), (.0185, .009, .0115), 16, 0, 0), 2)); hp.append((*blob((ex - s_ * .001, ey + .0065, .1305), (.0088, .004, .0102), 14, 0, 0), 3)); hp.append((*blob((ex + .003, ey + .0105, .1345), (.0026, .0015, .0026), 8, 0, 0), 4)); hp.append((*tube([(ex - s_ * .019, ey + .005, .131), (ex - s_ * .008, ey + .0125, .1425), (ex + s_ * .008, ey + .0115, .1435), (ex + s_ * .0215, ey - .001, .134)], [.0015, .0036, .004, .0015], 8), 1)); hp.append((*tube([(ex - s_ * .018, ey + .012, .157), (ex + s_ * .002, ey + .014, .1645), (ex + s_ * .024, ey - .001, .157)], [.0035, .0052, .0015], 8), 1)); hp.append((*blob((s_ * .086, -.005, .12), (.012, .02, .027), 12, 1, 0), 0))
hp.append((*tube([(-.019, front(.019, .058) + .004, .0605), (0, front(0, .058) + .0085, .0585), (.019, front(.019, .058) + .004, .0605)], [.001, .0028, .001], 8), 5))
own(ink(many('face', hp, [P['skin'], P['hair'], P['eye'], P['iris'], P['fire3'], P['claw']]), .0042), Hd)
rr = random.Random(4); hair = []; V, F = blob((0, -.012, .135), (.1, .108, .124), 32, 0, 0); V = [Vector(q) for q in V]; F = [q for q in F if not (sum(V[i].y for i in q) / 4 > .035 and sum(V[i].z for i in q) / 4 < .192)]; hair.append((V, F, 0))
for i in range(46): # long hair in locks
    a = math.pi * .98 + (i / 45) * math.pi * 1.04; a += rr.uniform(-.03, .03); l = rr.uniform(.26, .4); x, y_ = math.cos(a), math.sin(a); q = [(x * .05, y_ * .05 - .01, .252), (x * .098, y_ * .104 - .012, .2), (x * .107, y_ * .116 - .012, .12), (x * .108, y_ * .128 - .012, .02), (x * .12, y_ * .19 - .012, .02 - l * .45), (x * .105 + rr.uniform(-.02, .02), y_ * .235 - .012, .02 - l)]; hair.append((*tube(q, [.012, .02, .021, .021, .016, .001], 8), rr.randrange(2) and 0))
for s_ in (-1, 1): hair.append((*tube([(s_ * .03, .085, .225), (s_ * .078, .07, .19), (s_ * .096, .045, .11), (s_ * .1, .045, .0), (s_ * .1, .06, -.1)], [.012, .017, .017, .014, .002], 10), 0))
own(ink(many('hair', hair, [P['hair']]), .0045), Hd)
own(ink(many('band', [(*tube([(math.cos(q / 36 * math.tau) * .1055, math.sin(q / 36 * math.tau) * .1135 - .008, .185 + .004 * math.sin(q / 36 * math.tau)) for q in range(37)], [.0085] * 37, 8, cap=False), 0)], [P['red']]), .003), Hd)
for s_, rot in ((0, .5), (1, .85)): V, F = [], []; n = 9; [V.extend([(-.02 * math.sin((i / 8) ** .7 * 3.1) - .002, 0, i * .03), (0, .004, i * .03), (.02 * math.sin((i / 8) ** .7 * 3.1) + .002, 0, i * .03)]) for i in range(n)]; [F.extend([(i * 3, i * 3 + 1, i * 3 + 4, i * 3 + 3), (i * 3 + 1, i * 3 + 2, i * 3 + 5, i * 3 + 4)]) for i in range(n - 1)]; fe = own(mesh('feather', V, F, P['feather'], False), Hd); fe.location = (.03 - .05 * s_, -.115, .19); fe.rotation_euler = (2.75, .35 + s_ * .35, .2)

# ---------- the fire ----------
for i in range(7): a = i * .9; d = Vector((math.cos(a), math.sin(a), 0)); v, f = tube([FIRE + d * .55 + Vector((0, 0, .05)), FIRE + d * .1 + Vector((0, 0, .32))], [.06, .05], 12); ink(mesh('log', v, f, P['log']), 0)
for i in range(13): a = i / 13 * math.tau; o = place(rocks[i % 4], FIRE + Vector((math.cos(a) * .8, math.sin(a) * .8, .02)), (0, 0, i), .17)
def drop(): r = [(.0, .0), (.3, .07), (.42, .2), (.4, .36), (.27, .58), (.13, .8), (0, 1.05)]; V = [(q * math.cos(a), q * math.sin(a), z) for q, z in r for a in [k / 12 * math.tau for k in range(12)]]; F = [(j * 12 + i, j * 12 + (i + 1) % 12, (j + 1) * 12 + (i + 1) % 12, (j + 1) * 12 + i) for j in range(6) for i in range(12)]; return V, F
flames = []
for i in range(44): k = i % 3; o = mesh('flame', *drop(), P[f'fire{k + 1}']); o.visible_shadow = False; a = R.random() * math.tau; q = R.random() * (.36, .27, .17)[k]; o.location = FIRE + Vector((math.cos(a) * q, math.sin(a) * q + .16 - k * .17, .08)); flames.append((o, (.2, .16, .11)[k] * R.uniform(.7, 1.15), ((1.0, .72, .46)[k] - q * 1.1) * R.uniform(.65, 1.15), R.random() * 9))
L = bpy.data.lights.new('glow', 'POINT'); L.color = (1, .42, .12); L.shadow_soft_size = .25; lamp = bpy.data.objects.new('glow', L); C.objects.link(lamp); lamp.location = FIRE + Vector((0, -.1, .75))
emb = [mesh('ember', *blob((0, 0, 0), (1, 1, 1.6), 6, 0, 0), P['ember']) for _ in range(70)]; flies = [mesh('fly', *blob((0, 0, 0), (1, 1, 1), 8, 0, 0), P['fly']) for _ in range(46)]
for o in emb + flies: o.visible_shadow = False; o.visible_diffuse = False
fly = [(way(s_) + Vector((R.choice((-1, 1)) * R.uniform(.7, 4), 0, 0)), R.random() * 9) for s_ in [R.uniform(4, 76) for _ in flies]]

# ---------- sky, moon and moonlight ----------
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; n, l = W.node_tree.nodes, W.node_tree.links; bg = n['Background']; tc = n.new('ShaderNodeTexCoord'); se = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], se.inputs[0]); cr = n.new('ShaderNodeValToRGB'); l.new(se.outputs[2], cr.inputs[0]); cr.color_ramp.elements[0].position = .0; cr.color_ramp.elements[0].color = lin('#f6e3ae'); cr.color_ramp.elements[1].position = .75; cr.color_ramp.elements[1].color = lin('#7fa6b4'); e = cr.color_ramp.elements.new(.3); e.color = lin('#c9d2b4'); l.new(cr.outputs[0], bg.inputs[0]); lp = n.new('ShaderNodeLightPath'); mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY_ADD'; mm.inputs[1].default_value = .9; mm.inputs[2].default_value = .1; l.new(lp.outputs['Is Camera Ray'], mm.inputs[0]); l.new(mm.outputs[0], bg.inputs[1])
disc = mesh('moon', *blob((0, 0, 0), (1, 1, 1), 48, 0, 0), P['moon']); disc.scale = (11,) * 3; disc.visible_shadow = False; disc.visible_diffuse = False
sun = bpy.data.lights.new('moonlight', 'SUN'); sun.energy = 5.0; sun.angle = .012; sun.color = (1, .87, .62); so = bpy.data.objects.new('moonlight', sun); C.objects.link(so); so.rotation_euler = Vector((MOON.x * 1.6, MOON.y * .75, MOON.z * 1.6)).to_track_quat('Z', 'Y').to_euler()

# ---------- what moves, for every frame ----------
def keys(t, ks):
    if t <= ks[0][0]: return ks[0][1]
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if t < b: return lerp(x, y, ss(a, b, t))
    return ks[-1][1]
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.objects.link(cam); S.camera = cam; cd = cam.data; cd.sensor_width = 36; cd.dof.use_dof = True; cd.clip_start = .03
spd = [keys(f, [(0, .5), (10, .8), (28, 8.0), (168, 8.4), (196, 2.4), (212, .9), (232, .25), (262, .0)]) for f in range(-3, LAST + 4)]; tot = sum(spd) / FPS; dist, q = {}, 1.0
for i, v in enumerate(spd): dist[i - 3] = q; q += v / FPS * (FIRE.y - 6.25 - 1.0) / tot
JUMP = next(f for f in range(LAST) if dist[f] > LOG - 3.0); LAND = next(f for f in range(LAST) if dist[f] > LOG + 2.6)
gait, g = {}, 0
for i, v in enumerate(spd): gait[i - 3] = g; g += (2.35 if v > 5 else .9 + v * .2) / FPS * (1 if v > .3 else 0)
def leg(f, k):
    u = (gait[f] + k * .16) % 1; run = ss(1.2, 5, spd[f + 3]); # the paw lands ahead, is run over, folds and reaches again
    if u < .36: v = u / .36; y, z = lerp(1.12, -.1, v), 0
    else: v = (u - .36) / .64; y, z = lerp(-.1, 1.12, ss(0, .9, v)), math.sin(v * math.pi) ** .9 * .36
    z = z * lerp(.45, 1, run); y = lerp(.42 + (y - .42) * .55, y, run); return y, z
for f in range(-2, LAST + 3):
    d = dist[f]; here = way(d); ahead = way(d + 5.5); air = math.sin(ss(JUMP, LAND, f) * math.pi) if JUMP < f < LAND else 0; run = ss(1.2, 5, spd[f + 3]); gr = gait[f] % 1
    h = .68 + .075 * run * math.sin(gr * math.tau - .9) + air * .92; gz = lerp(land(here.x, here.y), .0, 0); base = Vector((here.x, here.y, gz)); pos = base + Vector((0, 0, h)); look = Vector((ahead.x, ahead.y, land(ahead.x, ahead.y) + lerp(.55, -.45, run) + air * .9)); end = ss(176, 226, f); aim = look.lerp(BOY + Vector((.3, 0, .66)), end); aim.z += .12 * run * math.sin(gr * math.tau + .5) * (1 - end)
    cam.location = pos; cam.rotation_euler = (aim - pos).to_track_quat('-Z', 'Y').to_euler('XYZ', cam.rotation_euler); cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f)
    cd.lens = keys(f, [(0, 22), (24, 17), (176, 18), (232, 48)]); cd.keyframe_insert('lens', frame=f); cd.dof.focus_distance = keys(f, [(0, 1.4), (6, 1.4), (22, 5), (176, 6), (196, (BOY - pos).length), (264, (BOY - pos).length)]); cd.dof.keyframe_insert('focus_distance', frame=f); cd.dof.aperture_fstop = keys(f, [(0, 1.8), (24, 2.2), (200, 2.0), (264, 1.5)]); cd.dof.keyframe_insert('aperture_fstop', frame=f)
    fw = (way(d + .6) - here); fw.z = 0; yaw = math.atan2(-fw.x, fw.y); rot = Matrix.Rotation(yaw, 4, 'Z')
    for k, (arm, pw) in enumerate(LEGS):
        y, z = leg(f, k); s_ = -1 if k else 1; ph = base + rot @ Vector((s_ * .15, y, 0)); z0 = land(ph.x, ph.y) + .05; w = Vector((ph.x, ph.y, lerp(z0 + z, pos.z - .2, ss(0, .6, air)))); w = w.lerp(base + rot @ Vector((s_ * .17, 1.05, pos.z - base.z - .2)), ss(0, .6, air)); sh = pos + rot @ Vector((s_ * .15, .02, -.34)); el = sh.lerp(w, .42) + Vector((0, 0, -.1)) - rot @ Vector((0, .05, 0)); dr = (w - el); dr = dr.normalized(); qa = dr.to_track_quat('Y', 'Z'); pitch = ss(0, .12, z + air); qp = (dr * .55 + (rot @ Vector((0, 1, 0))) * .6 + Vector((0, 0, lerp(.05, .5, pitch)))).normalized().to_track_quat('Y', 'Z')
        for o, loc, qq in ((arm, w, qa), (pw, w, qp)): o.rotation_mode = 'QUATERNION'; o.location = loc; o.rotation_quaternion = qq; o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f)
    t = f / FPS; disc.location = pos + MOON * 260; disc.keyframe_insert('location', frame=f)
    if f > 40 or f == -2 or SHOT != 'run':
        for o, r, hh, k in flames: a = .75 + .32 * noise.noise(Vector((t * 4.5, k, 0))) + .2 * noise.noise(Vector((t * 10, k, 4))); o.scale = (r * (1.25 - a * .25) * 1.5, r * (1.25 - a * .25) * 1.5, hh * a); o.rotation_euler = (.25 * noise.noise(Vector((t * 3, k, 7))), .3 * noise.noise(Vector((t * 3, k, 2))), 0); o.keyframe_insert('scale', frame=f); o.keyframe_insert('rotation_euler', frame=f)
        L.energy = 260 * (1 + .22 * noise.noise(Vector((t * 7, 1, 1)))); L.keyframe_insert('energy', frame=f)
        for i, o in enumerate(emb): u = (t * .38 * (1 + (i % 7) * .1) + i * .137) % 1; a = i * 2.4; o.location = FIRE + Vector((math.cos(a) * (.1 + u * .5) + .3 * noise.noise(Vector((u * 3, i, 0))), math.sin(a) * (.1 + u * .5), .5 + u * 3.6)); o.scale = (.0065 * (1 - u),) * 3; o.keyframe_insert('location', frame=f); o.keyframe_insert('scale', frame=f)
    for i, o in enumerate(flies): p, k = fly[i]; o.location = p + Vector((.5 * noise.noise(Vector((t * .5, k, 0))), .5 * noise.noise(Vector((t * .5, k, 5))), land(p.x, p.y) + .7 + .5 * noise.noise(Vector((t * .6, k, 9))) + (i % 5) * .25)); b = .018 * max(.15, math.sin(t * 2.2 + k)); o.scale = (b,) * 3; o.keyframe_insert('location', frame=f); o.keyframe_insert('scale', frame=f)
    # he hears it: stops, lifts his head, then looks round
    up = ss(222, 228, f); turn = ss(240, 262, f); Hd.rotation_euler = (lerp(-.32, .02, up) + .05 * math.sin(t * 1.5) * (1 - up), 0, -turn * 2.62); Hd.keyframe_insert('rotation_euler', frame=f); TORSO.rotation_euler = (0, 0, -turn * .75); TORSO.keyframe_insert('rotation_euler', frame=f); Bd.location = BOY + Vector((0, 0, .004 * math.sin(t * 2))); Bd.keyframe_insert('location', frame=f)
S.frame_start, S.frame_end = 0, LAST
if SHOT != 'run': # the plates behind the drawn close shots: past his shoulder to the fire, and from the fire into the dark
    cam.animation_data_clear(); cd.animation_data_clear(); [setattr(o, 'hide_render', True) for q in LEGS for o in q]
    if SHOT == 'fire': [setattr(o, 'hide_render', True) for o in [*Bd.children_recursive, *[q[0] for q in flames], *emb]]; cam.location = BOY + Vector((.1, -2.0, .8)); aim = BOY + Vector((.42, 4, 1.15)); cd.lens = 42; cd.dof.focus_distance = 1.5; cd.dof.aperture_fstop = 1.5
    else: cam.location = FIRE + Vector((-.1, -1.3, .95)); aim = way(END - 9) + Vector((0, 0, 1.0)); cd.lens = 34; cd.dof.focus_distance = 4.4; cd.dof.aperture_fstop = 1.2
    cam.rotation_euler = (aim - cam.location).to_track_quat('-Z', 'Y').to_euler()

else: # the boy and his flames are drawn by hand on top, so they stay out of this picture; where they belong in it goes into track.json
    import json; from bpy_extras.object_utils import world_to_camera_view as see
    for o in [*Bd.children_recursive, *[q[0] for q in flames]]: o.hide_render = True
    S.render.resolution_x, S.render.resolution_y = 1344, 598; track = []
    for f in range(0, LAST):
        S.frame_set(f); row = []
        for p, up in ((BOY, 1.0), (FIRE, 1.0)): a, b = (see(S, cam, p + Vector((0, 0, z))) for z in (0, up)); row += [round(a.x, 5), round(1 - a.y, 5), round(a.y * -1 + b.y, 5), round(a.z, 3)]
        track.append(row)
    json.dump(track, open(f'{OUT}/track.json', 'w'))
S.render.engine = 'CYCLES'; y = S.cycles; y.device = 'CPU'; y.samples = SAMPLES; y.use_adaptive_sampling = True; y.adaptive_threshold = .06; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.max_bounces = 2; y.diffuse_bounces = 0; y.glossy_bounces = 0; y.transmission_bounces = 0; y.transparent_max_bounces = 10; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 2
S.render.use_motion_blur = True; S.render.motion_blur_shutter = .3; S.render.use_persistent_data = True; S.render.resolution_x, S.render.resolution_y = 1344, 598; S.render.resolution_percentage = PCT; S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'PNG'; S.render.threads_mode = 'FIXED'; S.render.threads = int(__import__('os').environ.get('THREADS', 4))
print('built', len(C.objects), 'jump', JUMP, LAND, flush=True)
for f in range(A, B, EVERY): t0 = time.time(); S.frame_set(f); S.render.filepath = f'{OUT}/{f:04d}.png'; bpy.ops.render.render(write_still=True); print('frame', f, round(time.time() - t0, 1), flush=True)
