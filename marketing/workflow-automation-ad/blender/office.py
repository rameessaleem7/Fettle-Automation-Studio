"""The office set: one room, used by every scene of the film.

    python office.py preview <cam> <out.png> [w h spp]    look-dev render from a named camera
    python office.py bake <out_dir> [group ...]           bake lighting to textures + export geometry

Needs `pip install bpy` (Blender as a module). Units are metres. X right, Y away from the viewer, Z up.
Everything on screen in the film (interface, text, lines) is added later in film/; this is only the room.
"""
import math, os, random, sys, time, json
import bpy, bmesh
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
TMP = os.environ.get('OFFICE_TMP', '/tmp')
DESK_Z = 0.74
LAPTOP_Y = -0.10          # centre of the laptop base
LID_TILT = math.radians(17)
LW, LD, LT = 0.312, 0.221, 0.0125          # laptop base w, d, thickness
LID_H, LID_T = 0.212, 0.0048
SCR_W, SCR_H = 0.2985, 0.1866              # 16:10 display
MON_POS, MON_ROT = Vector((0.615, 0.27, 0.0)), math.radians(-15)
MON_W, MON_H, MON_Z = 0.612, 0.348, 0.905  # monitor panel, bottom edge height

SUN = (0.80, 0.56, -0.40)              # the way the sunlight travels
random.seed(7)


# ------------------------------------------------------------------ helpers
def col(h):
    """#hex (sRGB) -> linear rgba"""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1.0,)


def mat(name, color, rough=0.5, metal=0.0, spec=0.5, emit=0.0, bump=0.0, bump_scale=400.0, coat=0.0, image=None, uv=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = col(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = col(color)
        b.inputs['Emission Strength'].default_value = emit
    if image:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(image)
        if uv:
            u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = uv
            nt.links.new(u.outputs[0], t.inputs[0])
        nt.links.new(t.outputs[0], b.inputs['Base Color'])
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bump_scale; n.inputs['Detail'].default_value = 4
        c = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(c.outputs['Object'], n.inputs['Vector'])
        bm = nt.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = bump; bm.inputs['Distance'].default_value = 0.001
        nt.links.new(n.outputs[0], bm.inputs['Height']); nt.links.new(bm.outputs[0], b.inputs['Normal'])
    return m


def _nodes(m):
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); return nt, b


def _noise(nt, scale, detail=4, rough=0.55, stretch=None):
    c = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch or (1, 1, 1)
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    nt.links.new(c.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector']); return n.outputs[0]


def _ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(0.5)
    for q, (pos, c) in zip(e, stops): q.position = pos; q.color = col(c)
    nt.links.new(fac, r.inputs[0]); return r.outputs[0]


def plaster(name, color):
    """Smooth limewash: hardly any relief, and a very quiet cloudiness in the colour."""
    m = mat(name, color, 0.86, spec=0.18); nt, b = _nodes(m)
    nt.links.new(_ramp(nt, _noise(nt, 2.6, 6, 0.62), ((0.30, '#dcdbd7'), (0.70, '#e9e8e5'))), b.inputs['Base Color'])
    bm = nt.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = 0.10; bm.inputs['Distance'].default_value = 0.002
    nt.links.new(_noise(nt, 26, 5, 0.6), bm.inputs['Height']); nt.links.new(bm.outputs[0], b.inputs['Normal']); return m


def oak(name):
    """Light oak: long grain along X."""
    m = mat(name, '#c6a57c', 0.45, spec=0.35); nt, b = _nodes(m)
    nt.links.new(_ramp(nt, _noise(nt, 5.0, 8, 0.62, (0.55, 9, 13)), ((0.28, '#a98459'), (0.52, '#c7a477'), (0.78, '#d9bb92'))), b.inputs['Base Color'])
    bm = nt.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = 0.12; bm.inputs['Distance'].default_value = 0.0006
    nt.links.new(_noise(nt, 9.0, 8, 0.6, (0.4, 22, 30)), bm.inputs['Height']); nt.links.new(bm.outputs[0], b.inputs['Normal']); return m


def leafmat(name, dark, light):
    """A leaf: green all through, glossy on top, glowing a little where the light comes through it."""
    m = mat(name, dark, 0.34, spec=0.5); nt, b = _nodes(m)
    c = _ramp(nt, _noise(nt, 14, 3, 0.5), ((0.30, dark), (0.85, light))); nt.links.new(c, b.inputs['Base Color'])
    tr = nt.nodes.new('ShaderNodeBsdfTranslucent'); nt.links.new(c, tr.inputs[0]); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.28
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0]); return m


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def from_bmesh(name, bm, material=None, smooth=False, loc=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    bm.normal_update(); bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc; ob.rotation_euler = rot
    if material: me.materials.append(material)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return ob


def bevel(ob, width, seg=3, angle=30):
    m = ob.modifiers.new('bev', 'BEVEL')
    m.width = width; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(angle); m.harden_normals = True
    for p in ob.data.polygons: p.use_smooth = True
    return ob


def box(name, size, loc, material, bev=0.002, seg=3, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    ob = from_bmesh(name, bm, material, loc=loc, rot=rot)
    if bev: bevel(ob, bev, seg)
    return ob


def rounded_slab(name, w, d, t, r, loc, material, bev=0.0015, seg=10, rot=(0, 0, 0)):
    """A w x d plate with rounded vertical corners, thickness t (base at loc z)."""
    bm = bmesh.new()
    pts = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    vs = [bm.verts.new((x, y, 0)) for x, y in pts]
    f = bm.faces.new(vs)
    ex = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, 0, t), verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = from_bmesh(name, bm, material, loc=loc, rot=rot)
    if bev: bevel(ob, bev, 3, 50)
    return ob


def lathe(name, profile, loc, material, steps=72):
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / steps), r * math.sin(2 * math.pi * i / steps), z)) for i in range(steps)] if r > 1e-6 else [bm.verts.new((0, 0, z))])
    for a, b in zip(rings, rings[1:]):
        for i in range(steps):
            j = (i + 1) % steps
            if len(a) == 1: bm.faces.new((a[0], b[i], b[j]))
            elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
            else: bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return from_bmesh(name, bm, material, smooth=True, loc=loc)


def frame_ring(name, w, h, b, t, loc, material):
    """A picture frame: outer w x h, border b, depth t, facing -Y."""
    bm = bmesh.new()
    def loop(hw, hh, y): return [bm.verts.new((sx * hw, y, sz * hh)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    o0, o1 = loop(w / 2, h / 2, t / 2), loop(w / 2, h / 2, -t / 2)
    i0, i1 = loop(w / 2 - b, h / 2 - b, t / 2), loop(w / 2 - b, h / 2 - b, -t / 2)
    for a, c in ((o0, o1), (o1, i1), (i1, i0)):
        for k in range(4): bm.faces.new((a[k], a[(k + 1) % 4], c[(k + 1) % 4], c[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bevel(from_bmesh(name, bm, material, loc=loc), .0012, 2, 40)


def join(name, obs):
    """Apply modifiers and merge into one object (one bake texture)."""
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    mats = []
    for ob in obs:
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        me.transform(ob.matrix_world)
        remap = []
        for m in ob.data.materials:
            if m not in mats: mats.append(m)
            remap.append(mats.index(m))
        for p in me.polygons: p.material_index = remap[p.material_index] if remap else 0
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    out = link(bpy.data.objects.new(name, me))
    for ob in obs: bpy.data.objects.remove(ob, do_unlink=True)
    return out


# ------------------------------------------------------------------ textures drawn with PIL
def draw_textures():
    from PIL import Image, ImageDraw, ImageFont
    F = os.environ.get('OFFICE_FONT', '/usr/share/fonts/opentype/inter/Inter-Medium.otf')
    # keyboard legends, laid over the whole key field
    W, H = 4096, int(4096 * 0.111 / 0.2755)
    im = Image.new('RGB', (W, H), '#2b2e36'); d = ImageDraw.Draw(im)
    u = W / 14.5; rh = H / 6
    f = ImageFont.truetype(F, 84); s = ImageFont.truetype(F, 46)
    for r, row in enumerate(KEY_ROWS):
        x = 0
        for w, lab in row:
            cx, cy = (x + w / 2) * u, (r + 0.5) * rh
            if lab in ARROWS:                                                # drawn, because most fonts have no arrows
                px, py = ARROWS[lab]; d.polygon([(cx + 26 * px, cy + 26 * py), (cx - 20 * px + 30 * py, cy - 20 * py + 30 * px), (cx - 20 * px - 30 * py, cy - 20 * py - 30 * px)], fill='#d9dde4')
            elif lab:
                ft = f if len(lab) == 1 else s
                d.text((cx, cy), lab, font=ft, fill='#d9dde4', anchor='mm')
            x += w
    kb = os.path.join(TMP, 'office_keys.png'); im.save(kb)

    # two quiet chart prints for the wall
    def chart(path, kind):
        w, h = 900, 1200
        im = Image.new('RGB', (w, h), '#f5f4f1'); d = ImageDraw.Draw(im, 'RGBA')
        for i in range(6): d.line([(110, 330 + i * 110), (w - 110, 330 + i * 110)], fill=(208, 206, 200, 255), width=3)
        if kind == 'area':
            pts = [(110, 760), (230, 640), (350, 700), (470, 520), (590, 590), (700, 450), (790, 380)]
            d.polygon(pts + [(790, 880), (110, 880)], fill=(200, 150, 47, 60)); d.line(pts, fill=(200, 150, 47, 255), width=9, joint='curve')
        else:
            for i, v in enumerate((180, 260, 220, 340, 300, 430, 500)):
                x = 130 + i * 96
                d.rounded_rectangle([x, 880 - v, x + 58, 880], 10, fill=(52, 52, 60, 255) if i % 3 else (200, 150, 47, 255))
        d.rounded_rectangle([110, 170, 420, 200], 14, fill=(90, 88, 84, 255)); d.rounded_rectangle([110, 226, 300, 244], 9, fill=(192, 190, 184, 255))
        im.save(path); return path
    return kb, chart(os.path.join(TMP, 'office_chart_a.png'), 'area'), chart(os.path.join(TMP, 'office_chart_b.png'), 'bar')


KEY_ROWS = [
    [(1.5, 'esc')] + [(1, f'F{i}') for i in range(1, 13)] + [(1, '')],
    [(1, c) for c in '`1234567890-='] + [(1.5, 'delete')],
    [(1.5, 'tab')] + [(1, c) for c in 'QWERTYUIOP[]\\'],
    [(1.75, 'caps')] + [(1, c) for c in "ASDFGHJKL;'"] + [(1.75, 'return')],
    [(2.25, 'shift')] + [(1, c) for c in 'ZXCVBNM,./'] + [(2.25, 'shift')],
    [(1, 'fn'), (1, 'ctrl'), (1, 'opt'), (1.25, 'cmd'), (5, ''), (1.25, 'cmd'), (1, 'opt'), (1, 'left'), (1, 'down'), (1, 'right')],
]
ARROWS = {'left': (-1, 0), 'down': (0, 1), 'right': (1, 0)}


# ------------------------------------------------------------------ the set
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    keys_png, chart_a, chart_b = draw_textures()

    M = dict(
        wall=plaster('wall', '#e6e4df'),
        floor=mat('floor', '#c9ccd0', 0.55, spec=0.35),
        desk=mat('desk', '#efeeec', 0.24, spec=0.5, bump=0.02, bump_scale=60),
        oak=oak('oak'),
        alu=mat('alu', '#c9ccd1', 0.30, metal=1.0, bump=0.03, bump_scale=2600),
        aludark=mat('aludark', '#8f949c', 0.32, metal=1.0),
        glass=mat('glass', '#08090c', 0.10, spec=0.5),
        well=mat('well', '#121317', 0.5),
        keys=mat('keys', '#2b2e36', 0.55, spec=0.35, image=keys_png, uv='legend'),
        screen=mat('screen', '#f2f5f8', 0.5, emit=1.15),
        monscreen=mat('monscreen', '#eef2f6', 0.4, emit=0.62),
        white=mat('white', '#f1f0ee', 0.34, spec=0.5),
        pot=mat('pot', '#d9d5cd', 0.72, spec=0.3, bump=0.25, bump_scale=160),
        ceramic=mat('ceramic', '#f4f2ee', 0.13, spec=0.55, coat=0.6),
        coffee=mat('coffee', '#2a150c', 0.12),
        cover=mat('cover', '#1b1b20', 0.55, spec=0.35),
        paper=mat('paper', '#f6f5f2', 0.85, spec=0.15),
        gold=mat('gold', '#d0a046', 0.24, metal=1.0),
        steel=mat('steel', '#b9bdc4', 0.25, metal=1.0),
        leaf=leafmat('leaf', '#2f5b3a', '#6d9a4d'),
        leaf2=leafmat('leaf2', '#3f7048', '#86ae5c'),
        soil=mat('soil', '#3b2f27', 0.95),
        printa=mat('printa', '#ffffff', 0.8, spec=0.2, image=chart_a, uv='UVMap'),
        printb=mat('printb', '#ffffff', 0.8, spec=0.2, image=chart_b, uv='UVMap'),
    )
    G = {}   # bake groups: name -> object

    # ---- wall: one smooth plastered surface; nothing runs behind the words but light
    wy = 0.78
    G['wall'] = box('wall', (3.6, 0.02, 3.4), (0.17, wy + 0.01, 1.6), M['wall'], 0)
    G['wallfar'] = join('wallfar', [box('wfa', (3.0, 0.02, 3.4), (-3.13, wy + 0.01, 1.6), M['wall'], 0), box('wfb', (3.0, 0.02, 3.4), (3.47, wy + 0.01, 1.6), M['wall'], 0)])

    # ---- floor and desk
    G['floor'] = box('floor', (6.4, 4.4, 0.04), (0, -1.0, -0.02), M['floor'], 0)
    G['desk'] = box('desk', (2.7, 0.80, 0.030), (0, 0.02, DESK_Z - 0.015), M['desk'], 0.004, 4)
    legs = [box(f'leg{i}', (0.045, 0.045, DESK_Z - 0.19), (x, -0.30, (DESK_Z - 0.19) / 2), M['oak'], 0.004) for i, x in enumerate((-1.25, 1.25))]
    G['oak'] = join('oakfront', [
        box('apron', (2.6, 0.02, 0.012), (0, -0.345, DESK_Z - 0.037), M['oak'], 0.001),
        *[box(f'front{i}', (0.86, 0.022, 0.150), (x, -0.345, DESK_Z - 0.121), M['oak'], 0.0025) for i, x in enumerate((-0.868, 0, 0.868))],
        *[box(f'body{i}', (0.866, 0.60, 0.150), (x, -0.03, DESK_Z - 0.121), M['oak'], 0.001) for i, x in enumerate((-0.868, 0, 0.868))]])

    # ---- laptop
    base_z = DESK_Z + 0.0012
    top = base_z + LT
    hinge = Vector((0, LAPTOP_Y + LD / 2 - 0.006, top - 0.002))
    parts = [rounded_slab('base', LW, LD, LT, 0.011, (0, LAPTOP_Y, base_z), M['alu'], 0.0022)]
    kw, kd = 14.5 * 0.019, 6 * 0.0185
    ky0 = LAPTOP_Y + LD / 2 - 0.024            # rear edge of the key field
    parts.append(rounded_slab('well', kw + 0.004, kd + 0.004, 0.0006, 0.004, (0, ky0 - kd / 2, top - 0.0002), M['well'], 0))
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('legend')
    for r, row in enumerate(KEY_ROWS):
        x = -kw / 2
        for w, lab in row:
            cx, cy = x + w * 0.019 / 2, ky0 - (r + 0.5) * 0.0185
            hw, hd = (w * 0.019 - 0.0026) / 2, (0.0185 - 0.0026) / 2
            lo, hi, ins = top + 0.0002, top + 0.0014, 0.0005
            v = [bm.verts.new((cx + sx * hw, cy + sy * hd, lo)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            v += [bm.verts.new((cx + sx * (hw - ins), cy + sy * (hd - ins), hi)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            for q in ((4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
                fc = bm.faces.new([v[k] for k in q])
                for lp in fc.loops:
                    lp[uv].uv = ((lp.vert.co.x + kw / 2) / kw, (lp.vert.co.y - (ky0 - kd)) / kd)
            x += w * 0.019
    parts.append(from_bmesh('keys', bm, M['keys']))
    parts.append(rounded_slab('padedge', 0.1306, 0.0786, 0.0002, 0.005, (0, LAPTOP_Y - LD / 2 + 0.0455, top + 0.00005), M['aludark'], 0))
    parts.append(rounded_slab('pad', 0.1296, 0.0776, 0.0003, 0.0045, (0, LAPTOP_Y - LD / 2 + 0.0455, top + 0.0001), M['alu'], 0))
    G['laptop'] = join('laptop', parts)

    R = Matrix.Translation(hinge) @ Matrix.Rotation(-LID_TILT, 4, 'X')
    lid = [rounded_slab('lidback', LW, LID_H, LID_T, 0.010, (0, 0, 0), M['alu'], 0.0016)]
    lid.append(rounded_slab('bezel', LW - 0.003, LID_H - 0.003, 0.0005, 0.0088, (0, 0, LID_T), M['glass'], 0.0002))
    lid.append(rounded_slab('cam', 0.0028, 0.0028, 0.0002, 0.0013, (0, LID_H / 2 - 0.0046, LID_T + 0.0005), M['well'], 0))
    # slab lies in XY facing +Z: stand it up so +Z faces the viewer (-Y) and +Y is up
    stand = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, LID_H / 2), (0, 0, 0, 1)))
    for ob in lid: ob.matrix_world = R @ stand @ ob.matrix_basis
    bpy.context.view_layer.update()
    G['lid'] = join('lid', lid)

    def quad(name, m4, w, h, cy, off, material):
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
        vs = [bm.verts.new((sx * w / 2, cy + sy * h / 2, off)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        fc = bm.faces.new(vs)
        for lp, t in zip(fc.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): lp[uv].uv = t
        ob = from_bmesh(name, bm, material); ob.matrix_world = m4; return ob
    scr_cy = LID_H / 2 - 0.0085 - SCR_H / 2
    screen = quad('screen', R @ stand, SCR_W, SCR_H, scr_cy, LID_T + 0.0009, M['screen'])

    # ---- monitor
    Rm = Matrix.Translation(MON_POS + Vector((0, 0, MON_Z + MON_H / 2))) @ Matrix.Rotation(MON_ROT, 4, 'Z') @ Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    mon = [rounded_slab('monbody', MON_W, MON_H, 0.016, 0.010, (0, 0, 0), M['alu'], 0.002),
           rounded_slab('monbezel', MON_W - 0.003, MON_H - 0.003, 0.0006, 0.009, (0, 0, 0.016), M['glass'], 0.0002)]
    for ob in mon: ob.matrix_world = Rm @ ob.matrix_basis
    Rs = Matrix.Translation(MON_POS) @ Matrix.Rotation(MON_ROT, 4, 'Z')
    st = [box('neck', (0.060, 0.012, 0.30), (0, 0.030, DESK_Z + 0.155), M['alu'], 0.003),
          rounded_slab('foot', 0.21, 0.17, 0.007, 0.012, (0, 0.010, DESK_Z + 0.0005), M['alu'], 0.0015)]
    for ob in st: ob.matrix_world = Rs @ ob.matrix_basis
    bpy.context.view_layer.update()
    G['monitor'] = join('monitor', mon + st)
    monscreen = quad('monscreen', Rm, MON_W - 0.022, MON_H - 0.022, 0, 0.0169, M['monscreen'])

    # ---- desk accessories
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=1)
    for v in bm.verts:
        x, y, z = v.co
        z2 = z * 0.026 if z > 0 else z * 0.004
        k = 1 - 0.10 * (y + 1) / 2
        v.co = (math.copysign(abs(x) ** 0.86, x) * 0.0315 * k, math.copysign(abs(y) ** 0.9, y) * 0.054, z2 * (1.06 - 0.18 * y * y * 0.6) + 0.0045)
    mouse = from_bmesh('mousebody', bm, M['white'], smooth=True, loc=(0.226, -0.128, DESK_Z), rot=(0, 0, math.radians(8)))
    bpy.context.view_layer.update()
    G['mouse'] = join('mouse', [mouse])                                     # no wheel: from the film's angles only its top would show, like a crumb

    cx, cy = -0.232, -0.005
    cup = [lathe('cupbody', [(0, .002), (.026, .002), (.030, .004), (.0345, .012), (.0395, .040), (.0410, .084), (.0405, .0855), (.0385, .084), (.0368, .040), (.031, .012), (0, .010)], (cx, cy, DESK_Z), M['ceramic']),
           lathe('coffee', [(0, .073), (.0385, .073)], (cx, cy, DESK_Z), M['coffee'])]
    bm = bmesh.new()
    segs, rr = 28, 10
    ring = []
    for i in range(segs + 1):
        a = math.radians(-78 + 156 * i / segs)
        c = Vector((.038 + .021 * math.cos(a), 0, .046 + .025 * math.sin(a))); t = Vector((-math.sin(a) * .021, 0, math.cos(a) * .025)).normalized()
        nrm = Vector((0, 1, 0)); b = t.cross(nrm)
        ring.append([bm.verts.new(c + (nrm * math.cos(2 * math.pi * k / rr) * .0052 + b * math.sin(2 * math.pi * k / rr) * .0036)) for k in range(rr)])
    for a, b in zip(ring, ring[1:]):
        for k in range(rr): bm.faces.new((a[k], a[(k + 1) % rr], b[(k + 1) % rr], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    cup.append(from_bmesh('handle', bm, M['ceramic'], smooth=True, loc=(cx, cy, DESK_Z), rot=(0, 0, math.radians(155))))
    G['cup'] = join('cup', cup)

    nb = [rounded_slab('nbcover', .148, .210, .0022, .006, (.380, -.055, DESK_Z + .0002), M['cover'], .0006, rot=(0, 0, math.radians(-9))),
          rounded_slab('nbpages', .142, .204, .0095, .005, (.380, -.055, DESK_Z + .0024), M['paper'], .0004, rot=(0, 0, math.radians(-9))),
          rounded_slab('nbtop', .148, .210, .0022, .006, (.380, -.055, DESK_Z + .0119), M['cover'], .0007, rot=(0, 0, math.radians(-9)))]
    pen = lathe('pen', [(0, 0), (.0008, .0005), (.0032, .012), (.0044, .018), (.0044, .128), (.0036, .132), (0, .133)], (0, 0, 0), M['gold'], 28)
    pen.matrix_world = Matrix.Translation((.346, -.118, DESK_Z + .0141 + .0044)) @ Matrix.Rotation(math.radians(-28), 4, 'Z') @ Matrix.Rotation(math.radians(-90), 4, 'X')
    bpy.context.view_layer.update()
    G['notebook'] = join('notebook', nb + [pen])

    # plant: a pot and arched leaves
    px, py = -0.375, 0.27
    pl = [lathe('pot', [(0, .001), (.050, .001), (.054, .004), (.066, .115), (.066, .120), (.062, .120), (.060, .108), (0, .106)], (px, py, DESK_Z), M['pot']),
          lathe('soil', [(0, .108), (.0605, .107)], (px, py, DESK_Z), M['soil'])]
    rnd = random.Random(21)
    for i in range(26):
        az = i * 2.399963 + rnd.uniform(-.25, .25)
        k = i / 25
        L = rnd.uniform(.15, .25) * (1 - .25 * k); W = L * rnd.uniform(.24, .32)
        rise = math.radians(38 + 44 * k + rnd.uniform(-6, 6)); droop = rnd.uniform(.9, 1.7)
        bm = bmesh.new(); N, Q = 18, 6
        grid = []
        p = Vector((0, 0, 0)); ang = rise
        stem = L * .35
        for a in range(N + 1):
            t = a / N
            step = (L + stem) / N
            p = p + Vector((math.cos(ang) * step, 0, math.sin(ang) * step)); ang -= droop / N * (0.3 + 1.4 * t)
            s = max(0, (t - .24) / .76)
            half = W * (math.sin(math.pi * s ** .72) ** .8) if s > 0 else 0
            half = max(half, .0011)
            nrm = Vector((-math.sin(ang), 0, math.cos(ang)))
            grid.append([bm.verts.new(p + Vector((0, half * q / Q, 0)) + nrm * (abs(q / Q) ** 1.6) * half * .34) for q in range(-Q, Q + 1)])
        for a, b in zip(grid, grid[1:]):
            for q in range(2 * Q): bm.faces.new((a[q], a[q + 1], b[q + 1], b[q]))
        ob = from_bmesh(f'leaf{i}', bm, M['leaf'] if i % 3 else M['leaf2'], smooth=True, loc=(px + .012 * math.cos(az), py + .012 * math.sin(az), DESK_Z + .100), rot=(0, 0, az))
        so = ob.modifiers.new('s', 'SOLIDIFY'); so.thickness = .0006
        pl.append(ob)
    bpy.context.view_layer.update()
    G['plant'] = join('plant', pl)

    # ---- light in two halves, so the film can bring the sun up and move leaf shadows across it: 'room' and 'sun'
    def area(name, loc, target, sx, sy, power, color=(1, 1, 1)):
        l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = power; l.color = color
        o = link(bpy.data.objects.new(name, l)); o.location = loc
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
        return o
    area('window', (-2.5, -1.0, 1.85), (0.1, 0.30, 0.95), 1.9, 2.1, 44, (0.955, 0.98, 1.0))
    area('ceiling', (0.1, -0.7, 3.0), (0.1, 0.1, 0.7), 2.6, 1.6, 12, (0.965, 0.985, 1.0))
    area('front', (1.6, -2.9, 1.7), (0, 0.2, 1.0), 2.2, 1.8, 5, (0.97, 0.985, 1.0))
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.1; sun.angle = math.radians(1.7); sun.color = (1.0, 0.94, 0.865)
    so = link(bpy.data.objects.new('sun', sun)); so.rotation_euler = Vector(SUN).to_track_quat('-Z', 'Y').to_euler()
    # the sun comes through a tall window: panes 0.52 m wide and 0.62 m high, with slim bars between
    X = -2.05; bars = [(-6, -2.92, -1, 7), (-0.02, 3, -1, 7), (-2.92, -0.02, 3.62, 7), (-2.92, -0.02, -1, 1.30)]
    bars += [(y - .022, y + .022, 1.30, 3.62) for y in (-2.34, -1.76, -1.18, -0.60)] + [(-2.92, -0.02, z - .022, z + .022) for z in (1.88, 2.46, 3.04)]
    gb = join('gobo', [box('gobo', (0.01, y1 - y0, z1 - z0), (X, (y0 + y1) / 2, (z0 + z1) / 2), M['wall'], 0) for y0, y1, z0, z1 in bars])
    for q in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission'): setattr(gb, q, False)
    try:                                                       # the bars shade the sun, not the soft lights
        for o in bpy.data.objects:
            if o.type == 'LIGHT' and o.name != 'sun':
                k = bpy.data.collections.new('nb_' + o.name); k.objects.link(gb)
                o.light_linking.blocker_collection = k
                k.collection_objects[0].light_linking.link_state = 'EXCLUDE'
    except Exception as e: print('light linking:', e)
    # things only polished surfaces can see: the dark end of the room behind the camera, so metal has something to reflect
    for nm, size, loc, c in (('dark', (6, 0.02, 1.9), (0, -4.6, 1.15), '#26262a'), ('pale', (6, 0.02, 1.2), (0, -4.6, 2.7), '#a9a7a2'), ('side', (0.02, 5, 3), (3.4, -2, 1.5), '#8d8b87')):
        q = box(nm, size, loc, mat(nm, c, 0.9, spec=0.1), 0)
        for v in ('visible_camera', 'visible_diffuse', 'visible_shadow', 'visible_transmission'): setattr(q, v, False)

    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (0.92, 0.955, 1.0, 1); bg.inputs[1].default_value = 0.24

    S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'
    S.cycles.max_bounces = 4; S.cycles.diffuse_bounces = 4; S.cycles.glossy_bounces = 2; S.cycles.transmission_bounces = 0; S.cycles.sample_clamp_indirect = 4
    S.cycles.caustics_reflective = False; S.cycles.caustics_refractive = False; S.render.use_persistent_data = True
    S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = 0.03; S.cycles.use_denoising = True
    S.view_settings.view_transform = 'Standard'
    bpy.context.view_layer.update()
    return G, dict(screen=screen, monscreen=monscreen)


def tone(a, exposure=1.0):
    """linear float -> 8-bit-ready sRGB: straight through the mids, a soft shoulder so whites never clip."""
    import numpy as np
    x = np.clip(a * exposure, 0, None); k = 0.55
    x = np.where(x > k, k + (1 - k) * (1 - np.exp(-(x - k) / (1 - k))), x)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.clip(x, 1e-6, None), 1 / 2.4) - 0.055)


def pixels(img):
    import numpy as np
    w, h = img.size
    a = np.empty(w * h * 4, dtype=np.float32); img.pixels.foreach_get(a)
    return a.reshape(h, w, 4)[::-1]


CAMS = {   # position, target, vertical fov, focus distance (0 = no blur), f-stop
    's1a': ((0.05, -1.28, 1.17), (0.02, 0.10, 1.015), 38, 0, 2),
    's1b': ((0.0, -0.86, 1.00), (0, 0.02, 0.905), 38, 0, 2),
    's2': ((0.0, -1.35, 1.36), (0.0, 0.7, 1.36), 38, 0, 2),
    's7': ((0.0, -1.50, 1.20), (0.0, 0.10, 1.10), 38, 0, 2),
    's1w': ((0.12, -2.0, 1.36), (0.03, 0.10, 1.03), 38, 0, 2),
    'f0': ((0.192, -1.895, 1.392), (0.054, 0.03, 1.028), 38, 0, 2), 'f1': ((0.012, -0.93, 1.075), (0.004, 0.03, 0.905), 38, 0, 2), 'f2': ((0, -0.83, 1.60), (0, 0.55, 1.595), 38, 0, 2),
    'f4': ((0.01, -0.445, 0.975), (0.008, 0.03, 0.917), 38, 0, 2), 'f6': ((0, -0.84, 1.693), (0, 0.55, 1.688), 38, 0, 2), 'f7': ((0.0, -1.362, 1.264), (0.0, 0.03, 0.976), 38, 0, 2),
    'wide': ((-0.5, -2.6, 1.5), (0.1, 0.3, 1.1), 50, 0, 2),
}


def camera(name, w, h):
    pos, tgt, fov, foc, fs = CAMS[name]
    c = bpy.data.cameras.new(name); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.clip_start = 0.01
    o = link(bpy.data.objects.new(name, c)); o.location = pos
    o.rotation_euler = (Vector(tgt) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    if foc: c.dof.use_dof = True; c.dof.focus_distance = foc; c.dof.aperture_fstop = fs
    S = bpy.context.scene; S.camera = o; S.render.resolution_x = w; S.render.resolution_y = h; S.render.resolution_percentage = 100
    return o


# ------------------------------------------------------------------ bake
# texture size and samples. Every object is baked twice, once per half of the light, and the film adds the halves together again.
SIZES = {'wall': (1536, 1536, 48), 'desk': (3072, 1780, 28), 'oak': (3072, 420, 24), 'laptop': (2560, 2560, 20), 'lid': (1536, 1536, 20), 'monitor': (1536, 1536, 16),
         'mouse': (768, 768, 32), 'cup': (1024, 1024, 32), 'notebook': (1024, 1024, 24), 'plant': (2048, 2048, 20), 'floor': (384, 384, 12), 'wallfar': (512, 512, 16)}
FLAT = {'wall': (-0.95, 0.95, 0.55, 2.45), 'desk': (-0.70, 0.75, -0.42, 0.42), 'oak': (-0.70, 0.75, 0.52, 0.72)}      # what part of a flat object its texture covers, in metres
TOP = 1.6                                                                    # brightest value a texture can hold (stored divided by this)


def bake_uv(ob, name):
    me = ob.data
    if name != 'plant':          # drop faces no camera ever sees, so the texture is spent on the rest
        bm = bmesh.new(); bm.from_mesh(me)
        kill = [f for f in bm.faces if (f.normal.z < -0.5 and name in ('desk', 'laptop', 'notebook', 'cup')) or (f.normal.y > 0.5 and name in ('desk', 'oak', 'wall', 'wallfar', 'monitor', 'lid')) or (name == 'oak' and f.normal.y < -0.5 and f.calc_center_median().y > -0.34)]          # (the last: carcass hidden behind the drawer fronts)
        bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(me); bm.free()
    uv = me.uv_layers.new(name='bake'); me.uv_layers.active = uv; co = [ob.matrix_world @ v.co for v in me.vertices]
    if name in FLAT or name in ('wallfar', 'floor'):  # flat things: one straight projection, no seams. The desk's front edge is folded up flat.
        q = [(c.x, c.y if c.y > -0.3795 and c.z > DESK_Z - 0.0041 else -0.38 - (DESK_Z - c.z)) if name == 'desk' else (c.x, c.y if name == 'floor' else c.z) for c in co]
        x0, x1, y0, y1 = FLAT.get(name) or (min(c[0] for c in q), max(c[0] for c in q), min(c[1] for c in q), max(c[1] for c in q))
        for lp in me.loops: c = q[lp.vertex_index]; uv.data[lp.index].uv = ((c[0] - x0) / (x1 - x0), (c[1] - y0) / (y1 - y0))
    else:
        bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0025, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')
    return uv


def only(which):
    """Light the room with one half of the light: 'room' (window, ceiling, sky, screens) or 'sun'."""
    bpy.data.objects['sun'].hide_render = which == 'room'
    for n in ('window', 'ceiling', 'front'): bpy.data.objects[n].hide_render = which == 'sun'
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0.0 if which == 'sun' else 0.24
    for m, e in (('screen', 1.15), ('monscreen', 0.62)): next(n for n in bpy.data.materials[m].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Emission Strength'].default_value = 0.0 if which == 'sun' else e


def bake(out, names, scale=1.0):
    import numpy as np
    from PIL import Image
    os.makedirs(out, exist_ok=True); S = bpy.context.scene; rng = np.random.default_rng(3)
    def save(a, name, half):                                                 # sRGB curve, with a fine even grain so smooth surfaces never show bands. Lossless, because compression tints the wall
        assert np.isfinite(a).all() and a.max() > 0.02, f'{name}-{half} came out black or broken'
        a = np.clip(a / TOP, 0, 1); a = np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(np.clip(a, 1e-6, None), 1 / 2.4) - 0.055) * 255
        g = a.shape[:2] + (1,); im = Image.fromarray(np.clip(a + (rng.random(g) - rng.random(g)) * 0.5 + 0.5, 0, 255).astype('uint8'))
        im.save(os.path.join(out, f'{name}-{half}.webp'), **(dict(quality=95, method=4) if name in ('plant', 'oak', 'floor') else dict(lossless=True, quality=60, method=4)))
    camera('f7', 1080, 1920); S.camera.location = (0.03, -1.36, 1.26)        # reflections are baked as this camera sees them; every desk shot is close to it
    b = S.render.bake; b.view_from = 'ACTIVE_CAMERA'; b.margin = 12; b.use_selected_to_active = False
    # screens: corner positions in three.js axes (x, z, -y), order bl br tr tl
    js = {k: [[(ob.matrix_world @ v.co)[i] * sgn for i, sgn in ((0, 1), (2, 1), (1, -1))] for v in ob.data.vertices] for k, ob in X.items()}
    json.dump(js, open(os.path.join(out, 'screens.json'), 'w'))
    for name in names:
        t = time.time(); ob = G[name]; w, h, spp = SIZES[name]; w, h = int(w * scale), int(h * scale); spp = max(4, int(spp * float(os.environ.get('BAKE_SPP', 1))))
        bake_uv(ob, name); S.cycles.samples = spp
        if name == 'wall':                                                   # photographed straight on, with everything else out of the picture but still casting its shadows
            x0, x1, y0, y1 = FLAT[name]; c = bpy.data.cameras.new('ortho'); c.type = 'ORTHO'; c.ortho_scale = x1 - x0; co = link(bpy.data.objects.new('ortho', c)); co.location = ((x0 + x1) / 2, -3, (y0 + y1) / 2); co.rotation_euler = (math.radians(90), 0, 0)
            S.render.use_persistent_data = False      # the cache would remember the hidden objects as hidden
            keep, S.camera = S.camera, co; S.render.resolution_x, S.render.resolution_y = w, h; S.render.image_settings.file_format = 'OPEN_EXR'; vis = [o for o in bpy.data.objects if o.type == 'MESH' and o != ob and o.visible_camera]
            for o in vis: o.visible_camera = False
            for half in ('room', 'sun'):
                only(half); S.render.filepath = os.path.join(out, 'wall.exr'); bpy.ops.render.render(write_still=True); save(pixels(bpy.data.images.load(S.render.filepath))[..., :3], name, half); os.remove(S.render.filepath)
            for o in vis: o.visible_camera = True
            S.camera = keep; bpy.context.view_layer.update(); S.render.use_persistent_data = True
        else:
            for half in ('room', 'sun'):
                only(half); img = bpy.data.images.new(f'b_{name}_{half}', w, h, float_buffer=True); img.colorspace_settings.name = 'Linear Rec.709'
                for m in ob.data.materials:
                    nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; n.name = 'BAKE'; nt.nodes.active = n
                    for k in nt.nodes: k.select = (k == n)
                bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
                bpy.ops.object.bake(type='COMBINED')
                for m in ob.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes['BAKE'])
                save(pixels(img)[..., :3], name, half)
        # geometry, bake UVs only
        bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
        for l in [l.name for l in ob.data.uv_layers if l.name != 'bake']: ob.data.uv_layers.remove(ob.data.uv_layers[l])
        bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + '.glb'), export_format='GLB', use_selection=True, export_materials='NONE',
                                  export_normals=True, export_yup=True, export_apply=True)
        print(f'baked {name} {w}x{h} {time.time() - t:.0f}s', flush=True)


if __name__ == '__main__':
    a = sys.argv[1:]
    t0 = time.time()
    G, X = build()
    print('built', round(time.time() - t0, 1), 's')
    if a[0] == 'pair':                                         # both halves of the light, as linear pictures
        w, h, spp = (int(v) for v in (a[3:6] or (432, 768, 24))); import numpy as np; S = bpy.context.scene; S.cycles.samples = spp; S.render.image_settings.file_format = 'OPEN_EXR'
        for cam in a[1].split(','):
            camera(cam, w, h)
            for k in ('room', 'sun'):
                only(k); t1 = time.time(); S.render.filepath = f'{a[2]}/{cam}_{k}.exr'; bpy.ops.render.render(write_still=True); np.save(f'{a[2]}/{cam}_{k}.npy', pixels(bpy.data.images.load(S.render.filepath))[..., :3].astype('float32')); os.remove(S.render.filepath); print(cam, k, round(time.time() - t1, 1), 's', flush=True)
    if a[0] == 'preview':
        w, h, spp = (int(v) for v in (a[3:6] or (432, 768, 24)))
        camera(a[1], w, h)
        import numpy as np
        from PIL import Image
        S = bpy.context.scene; S.cycles.samples = spp; S.render.image_settings.file_format = 'OPEN_EXR'
        S.render.filepath = a[2].replace('.png', '.exr'); bpy.ops.render.render(write_still=True)
        im = tone(pixels(bpy.data.images.load(S.render.filepath))[..., :3])
        Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype('uint8')).save(a[2]); os.remove(S.render.filepath)
        print('render', round(time.time() - t0, 1), 's')
    if a[0] == 'bake':
        sc = float(os.environ.get('BAKE_SCALE', 1))
        bake(a[1], a[2:] or list(SIZES), sc)
