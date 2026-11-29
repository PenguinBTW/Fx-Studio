# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# THE SPARE ROOM: a child's bedroom at sleepover hour, in the Lull. Low ceiling (2.35 m), moon nightlight, star
# wallpaper (shader), a quilted bed with a dark gap under it, a toy chest, a white panel door, a curtained window and
# a deep louvered wardrobe full of coats (you hide in it). Blender Z up; three.js (x, y, z) = Blender (x, z, -y).
# The count wall is Blender +Y (three -Z); the wardrobe is against Blender -Y (three +Z).
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
from mathutils import Vector
import random
rng = random.Random(7)
reset()
X0, X1, Y0, Y1, H = -2.0, 2.0, -2.2, 2.6, 2.35
M = {k: mat(k, c, r) for k, c, r in [('floorboards', (0.36, 0.24, 0.15), 0.55), ('wallpaper', (0.62, 0.58, 0.48), 0.85), ('ceiling_paint', (0.78, 0.76, 0.7), 0.9),
     ('wood_white', (0.8, 0.78, 0.72), 0.45), ('wood_dark', (0.3, 0.2, 0.13), 0.5), ('quilt', (0.55, 0.42, 0.5), 0.95), ('sheet', (0.82, 0.8, 0.74), 0.9),
     ('coat_a', (0.22, 0.16, 0.12), 0.9), ('coat_b', (0.16, 0.2, 0.26), 0.9), ('coat_c', (0.42, 0.12, 0.1), 0.9), ('coat_d', (0.55, 0.5, 0.36), 0.9),
     ('brass', (0.7, 0.55, 0.3), 0.35), ('curtain', (0.32, 0.36, 0.52), 0.95), ('rug', (0.5, 0.2, 0.18), 0.98), ('toy_red', (0.7, 0.12, 0.08), 0.5),
     ('toy_blue', (0.12, 0.28, 0.62), 0.5), ('toy_yellow', (0.85, 0.65, 0.12), 0.5), ('teddy', (0.5, 0.34, 0.2), 0.98), ('slipper', (0.7, 0.5, 0.6), 0.95),
     ('nightlight', (1.0, 0.85, 0.55), 0.6), ('skirting', (0.82, 0.8, 0.74), 0.5), ('glass', (0.05, 0.07, 0.1), 0.05)]}
root = empty('room', (0, 0, 0), None, 'room')
def bx(name, lo, hi, m, parent=root, part=None, bevel=0.004):
    size = tuple(h - l for l, h in zip(lo, hi)); c = tuple((l + h) / 2 for l, h in zip(lo, hi))
    return box(name, size, c, M[m], parent, part, bevel=bevel)
# ---- shell: floorboards (individual planks), walls, ceiling, skirting ----
for k in range(int((X1 - X0) / 0.14)):
    x = X0 + k * 0.14
    bx(f'plank{k}', (x + 0.002, Y0, -0.02), (x + 0.138, Y1, 0.0 - 0.0015 * rng.random()), 'floorboards', bevel=0.003)
def wall(name, lo, hi, part): return bx(name, lo, hi, 'wallpaper', root, part, bevel=0)
wall('wall_l', (X0 - 0.1, Y0, 0), (X0, Y1, H), 'wall_l')
wall('wall_r', (X1, Y0, 0), (X1 + 0.1, Y1, H), 'wall_r')
wall('wall_b', (X0, Y0 - 0.1, 0), (X1, Y0, H), 'wall_b')
bx('ceiling', (X0 - 0.1, Y0 - 0.1, H), (X1 + 0.1, Y1 + 0.1, H + 0.08), 'ceiling_paint', root, 'ceiling', 0)
for n, lo, hi in [('sk_l', (X0, Y0, 0), (X0 + 0.018, Y1, 0.12)), ('sk_r', (X1 - 0.018, Y0, 0), (X1, Y1, 0.12)), ('sk_f', (X0, Y1 - 0.018, 0), (X1, Y1, 0.12))]:
    bx(n, lo, hi, 'skirting', bevel=0.004)
# coving at the ceiling
for n, lo, hi in [('cv_l', (X0, Y0, H - 0.06), (X0 + 0.04, Y1, H)), ('cv_r', (X1 - 0.04, Y0, H - 0.06), (X1, Y1, H)), ('cv_f', (X0, Y1 - 0.04, H - 0.06), (X1, Y1, H))]:
    bx(n, lo, hi, 'skirting', bevel=0.01)
# ---- the door (right wall near the count wall): frame + panel door + brass knob ----
DY0, DY1, DH = 1.45, 2.27, 1.98
for n, lo, hi in [('df_a', (X1 - 0.03, DY0 - 0.07, 0), (X1 + 0.0, DY0, DH + 0.07)), ('df_b', (X1 - 0.03, DY1, 0), (X1, DY1 + 0.07, DH + 0.07)),
                  ('df_t', (X1 - 0.03, DY0 - 0.07, DH), (X1, DY1 + 0.07, DH + 0.07))]:
    bx(n, lo, hi, 'wood_white', bevel=0.006)
door = empty('door', (X1 - 0.02, DY0, 0), root, 'door')       # hinge at DY0
d = bx('door_leaf', (X1 - 0.06, DY0, 0.005), (X1 - 0.02, DY1, DH - 0.005), 'wood_white', door, None, 0.006)
d.location -= Vector((X1 - 0.02, DY0, 0))
for (z0, z1) in [(0.12, 0.85), (1.0, 1.85)]:
    for (y0, y1) in [(0.08, 0.37), (0.45, 0.74)]:
        p = bx('door_panel', (X1 - 0.07, DY0 + y0, z0), (X1 - 0.055, DY0 + y1, z1), 'wood_white', door, None, 0.01); p.location -= Vector((X1 - 0.02, DY0, 0))
kb = bmesh.new(); bmesh.ops.create_uvsphere(kb, u_segments=16, v_segments=10, radius=0.03)
knob = mesh_obj('knob', kb, M['brass'], door, 'knob', loc=(-0.07, DY1 - DY0 - 0.07, 0.95))
# ---- window over the bed (left wall) with curtains ----
for n, lo, hi in [('wf_b', (X0, -0.25, 1.0), (X0 + 0.06, 1.05, 1.06)), ('wf_t', (X0, -0.25, 1.98), (X0 + 0.06, 1.05, 2.04)),
                  ('wf_a', (X0, -0.25, 1.0), (X0 + 0.06, -0.19, 2.04)), ('wf_c', (X0, 0.99, 1.0), (X0 + 0.06, 1.05, 2.04)), ('wf_m', (X0, 0.37, 1.0), (X0 + 0.05, 0.43, 2.04))]:
    bx(n, lo, hi, 'wood_white', bevel=0.005)
bx('window_glass', (X0 - 0.02, -0.25, 1.0), (X0 - 0.01, 1.05, 2.04), 'glass', root, 'window_glass', 0)
def curtain(name, y0, y1, part):
    bm = bmesh.new(); nu, nv = 24, 30
    vs = [[bm.verts.new((X0 + 0.12 + 0.035 * math.sin(i / nu * math.pi * 9 + y0 * 3), y0 + (y1 - y0) * i / nu, 2.12 - 2.0 * j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
    for j in range(nv):
        for i in range(nu): bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
    ob = mesh_obj(name, bm, M['curtain'], root, part); add_mod(ob, 'SOLIDIFY', thickness=0.008); return ob
curtain('curtain_a', -0.45, -0.05, 'curtain_a'); curtain('curtain_b', 0.85, 1.25, 'curtain_b')
bx('rail', (X0 + 0.08, -0.5, 2.13), (X0 + 0.1, 1.3, 2.15), 'brass', bevel=0.005)
# ---- bed (left wall): wooden frame on legs, a dark 0.3 m gap under it, mattress, pillow, a heavy quilt ----
BX0, BX1, BY0, BY1 = X0 + 0.02, X0 + 0.98, -0.55, 1.45
bed = empty('bed', (0, 0, 0), root, 'bed')
for (x, y) in [(BX0 + 0.04, BY0 + 0.04), (BX1 - 0.04, BY0 + 0.04), (BX0 + 0.04, BY1 - 0.04), (BX1 - 0.04, BY1 - 0.04)]:
    bx('bed_leg', (x - 0.03, y - 0.03, 0), (x + 0.03, y + 0.03, 0.32), 'wood_dark', bed, None, 0.005)
for n, lo, hi in [('rail_a', (BX0, BY0, 0.26), (BX1, BY0 + 0.04, 0.36)), ('rail_b', (BX0, BY1 - 0.04, 0.26), (BX1, BY1, 0.36)),
                  ('rail_c', (BX1 - 0.04, BY0, 0.26), (BX1, BY1, 0.36)), ('rail_d', (BX0, BY0, 0.26), (BX0 + 0.04, BY1, 0.36))]:
    bx(n, lo, hi, 'wood_dark', bed, None, 0.006)
for k in range(9): bx('slat', (BX0 + 0.04, BY0 + 0.1 + k * 0.21, 0.3), (BX1 - 0.04, BY0 + 0.17 + k * 0.21, 0.32), 'wood_dark', bed, None, 0.003)
bx('headboard', (BX0, BY1 - 0.04, 0.3), (BX1, BY1, 1.0), 'wood_dark', bed, None, 0.02)
bx('mattress', (BX0 + 0.03, BY0 + 0.03, 0.32), (BX1 - 0.03, BY1 - 0.06, 0.5), 'sheet', bed, None, 0.05)
pb = bmesh.new(); bmesh.ops.create_cube(pb, size=1.0)
for v in pb.verts: v.co = Vector((v.co.x * 0.6, v.co.y * 0.32, v.co.z * 0.12))
pil = mesh_obj('pillow', pb, M['sheet'], bed, None, loc=((BX0 + BX1) / 2, BY1 - 0.28, 0.56)); add_mod(pil, 'SUBSURF', levels=3)
# quilt: a draped grid over the mattress, hanging down the open side and the foot, with soft folds (not to the floor:
# the dark gap under the bed stays readable)
bm = bmesh.new(); nu, nv = 40, 60
def qz(x, y):
    inside = BX0 + 0.03 <= x <= BX1 - 0.03 and BY0 + 0.03 <= y
    top = 0.53 + 0.02 * math.sin(x * 9 + y * 4) * math.sin(y * 7)
    if inside: return (x, y, top)
    return None
vs = []
for j in range(nv + 1):
    row = []
    for i in range(nu + 1):
        u, v = i / nu, j / nv
        x = BX0 - 0.02 + (BX1 + 0.26 - BX0) * u; y = BY0 - 0.25 + (BY1 - 0.4 - BY0 + 0.25) * v
        top = 0.54 + 0.018 * math.sin(x * 11 + y * 5) * math.sin(y * 8 + 1) + 0.03 * math.exp(-((y - BY1 + 0.6) ** 2) / 0.02)
        ox = max(0.0, x - (BX1 - 0.01)); oy = max(0.0, (BY0 + 0.01) - y)
        hang = ox + oy
        z = top - hang * 1.0 + 0.0; xx = min(x, BX1 + 0.02 + 0.015 * math.sin(y * 23)) if ox > 0 else x; yy = max(y, BY0 - 0.02 - 0.015 * math.sin(x * 21)) if oy > 0 else y
        if hang > 0: z = 0.54 - hang * 0.95 + 0.012 * math.sin(y * 31 + x * 29)
        row.append(bm.verts.new((xx, yy, max(0.36, z))))
    vs.append(row)
for j in range(nv):
    for i in range(nu): bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
quilt = mesh_obj('quilt', bm, M['quilt'], bed, 'quilt'); add_mod(quilt, 'SOLIDIFY', thickness=0.03); add_mod(quilt, 'SUBSURF', levels=1)
# ---- toy chest (right wall) with a hinged lid; blocks and a teddy ----
CX0, CX1, CY0, CY1 = X1 - 0.5, X1 - 0.03, -0.1, 0.65
bx('chest', (CX0, CY0, 0), (CX1, CY1, 0.46), 'toy_blue', root, 'chest', 0.015)
lid = empty('chestlid', (CX1 - 0.02, (CY0 + CY1) / 2, 0.46), root, 'chestlid')   # hinge along the wall edge
l = bx('lid', (CX0 - 0.01, CY0 - 0.01, 0.46), (CX1 + 0.005, CY1 + 0.01, 0.5), 'toy_red', lid, None, 0.012); l.location -= Vector((CX1 - 0.02, (CY0 + CY1) / 2, 0.46))
for k, (x, y, s, m) in enumerate([(0.6, -0.9, 0.07, 'toy_red'), (0.72, -0.8, 0.06, 'toy_yellow'), (0.66, -0.86, 0.065, 'toy_blue'), (-0.3, 1.9, 0.07, 'toy_yellow')]):
    b = bx(f'block{k}', (x - s / 2, y - s / 2, 0), (x + s / 2, y + s / 2, s), m, root, None, 0.006); b.rotation_euler.z = rng.uniform(0, 1.5)
b = bx('block_top', (0.66 - 0.03, -0.86 - 0.03, 0.065), (0.66 + 0.03, -0.86 + 0.03, 0.125), 'toy_red', root, None, 0.006); b.rotation_euler.z = 0.4
# teddy slumped against the chest: one skin-modifier body
J, Rr, Ee = {}, {}, []
def tj(n, p, r): J[n] = p; Rr[n] = r
for n, p, r in [('b', (0, 0, 0.14), 0.11), ('h', (0, -0.02, 0.31), 0.085), ('sn', (0, -0.09, 0.29), 0.035), ('ea', (-0.06, 0, 0.38), 0.03), ('eb', (0.06, 0, 0.38), 0.03),
                ('aa', (-0.13, -0.04, 0.12), 0.04), ('ab', (0.13, -0.05, 0.1), 0.04), ('la', (-0.07, -0.13, 0.05), 0.045), ('lb', (0.08, -0.13, 0.05), 0.045)]: tj(n, p, r)
for a_, b_ in [('b', 'h'), ('h', 'sn'), ('h', 'ea'), ('h', 'eb'), ('b', 'aa'), ('b', 'ab'), ('b', 'la'), ('b', 'lb')]: Ee.append((a_, b_))
nm = list(J); ix = {n: i for i, n in enumerate(nm)}
me = bpy.data.meshes.new('teddy'); me.from_pydata([J[n] for n in nm], [(ix[a_], ix[b_]) for a_, b_ in Ee], [])
ted = bpy.data.objects.new('teddy', me); link(ted, root, 'teddy'); add_mod(ted, 'SKIN')
for i, sv in enumerate(ted.data.skin_vertices[0].data): sv.radius = (Rr[nm[i]], Rr[nm[i]])
add_mod(ted, 'SUBSURF', levels=2); apply_mods(ted); ted.data.materials.append(M['teddy'])
for p in ted.data.polygons: p.use_smooth = True
ted.location = (CX0 - 0.16, 0.3, 0.0); ted.rotation_euler = (0.25, 0, -1.4)
# rug
rb = bmesh.new(); bmesh.ops.create_circle(rb, cap_ends=True, segments=48, radius=1.0)
for v in rb.verts: v.co = Vector((v.co.x * 0.9, v.co.y * 0.65, 0.004))
mesh_obj('rug', rb, M['rug'], root, 'rug', loc=(0.2, 0.4, 0))
# moon nightlight plugged in low on the right wall (emissive crescent; the light itself is placed in code)
nb = bmesh.new(); bmesh.ops.create_circle(nb, cap_ends=True, segments=32, radius=0.07)
nl = mesh_obj('nightlight', nb, M['nightlight'], root, 'nightlight', loc=(X1 - 0.012, -0.95, 0.32)); nl.rotation_euler = (0, math.pi / 2, 0)
bx('nl_base', (X1 - 0.03, -1.0, 0.24), (X1, -0.9, 0.3), 'wood_white', root, None, 0.005)
# ---- the wardrobe (you hide in it): deep, painted, two louvered doors (pivots at the outer hinges), a hanging rail,
# coats, and a back panel that swings open into the dark (pivot 'wback' at its left edge) ----
WX0, WX1, WY0, WY1, WH = -0.62, 0.62, -2.2, -1.4, 2.06
wd = empty('wardrobe', (0, 0, 0), root, 'wardrobe')
bx('w_side_l', (WX0, WY0, 0), (WX0 + 0.025, WY1, WH), 'wood_white', wd, None, 0.004)
bx('w_side_r', (WX1 - 0.025, WY0, 0), (WX1, WY1, WH), 'wood_white', wd, None, 0.004)
bx('w_top', (WX0 - 0.02, WY0, WH), (WX1 + 0.02, WY1 + 0.03, WH + 0.05), 'wood_white', wd, None, 0.01)
bx('w_floor', (WX0, WY0, 0), (WX1, WY1, 0.08), 'wood_white', wd, None, 0.004)
bx('w_plinth', (WX0, WY1 - 0.02, 0), (WX1, WY1, 0.08), 'wood_white', wd, None, 0.004)
bx('w_rail', (WX0, -1.92, 1.74), (WX1, -1.9, 1.76), 'brass', wd, None, 0.004)
bx('w_shelf', (WX0 + 0.025, WY0, 1.86), (WX1 - 0.025, WY1 - 0.05, 1.88), 'wood_white', wd, None, 0.003)
wb = empty('wback', (WX0 + 0.025, WY0 + 0.02, 0.08), wd, 'wback')
p = bx('w_back', (WX0 + 0.025, WY0, 0.08), (WX1 - 0.025, WY0 + 0.02, WH), 'wood_dark', wb, None, 0.003); p.location -= Vector((WX0 + 0.025, WY0 + 0.02, 0.08))
def louver_door(name, hx, sgn):
    piv = empty(name, (hx, WY1, 0.08), wd, name)
    W = 0.6; xs = (lambda a: hx - sgn * a)
    parts = [((min(xs(0), xs(0.05)), WY1 - 0.005, 0.08), (max(xs(0), xs(0.05)), WY1 + 0.025, WH - 0.01)),
             ((min(xs(W - 0.05), xs(W)), WY1 - 0.005, 0.08), (max(xs(W - 0.05), xs(W)), WY1 + 0.025, WH - 0.01)),
             ((min(xs(0), xs(W)), WY1 - 0.005, 0.08), (max(xs(0), xs(W)), WY1 + 0.025, 0.2)),
             ((min(xs(0), xs(W)), WY1 - 0.005, 1.0), (max(xs(0), xs(W)), WY1 + 0.025, 1.06)),
             ((min(xs(0), xs(W)), WY1 - 0.005, WH - 0.1), (max(xs(0), xs(W)), WY1 + 0.025, WH - 0.01))]
    for k, (lo, hi) in enumerate(parts):
        o = bx(f'{name}_st{k}', lo, hi, 'wood_white', piv, None, 0.004); o.location -= Vector((hx, WY1, 0.08))
    # slats: thin boards tilted (outer edge down) with real gaps between them
    for z0, z1 in [(0.2, 1.0), (1.06, WH - 0.1)]:
        n = int((z1 - z0) / 0.1)
        for k in range(n):
            z = z0 + 0.03 + k * (z1 - z0 - 0.04) / n
            o = box(f'{name}_sl', (W - 0.1, 0.05, 0.011), (hx - sgn * W / 2 - hx, 0.01, z - 0.08), M['wood_white'], piv, None, bevel=0.002)
            o.rotation_euler.x = math.radians(14)
    kb = bmesh.new(); bmesh.ops.create_uvsphere(kb, u_segments=12, v_segments=8, radius=0.018)
    mesh_obj(f'{name}_knob', kb, M['brass'], piv, None, loc=(-sgn * (W - 0.08), 0.045, 0.98))
    return piv
louver_door('wdoorL', WX0, -1); louver_door('wdoorR', WX1, 1)
# coats on hangers: soft skin-modifier bodies, flattened, with sleeves; also reused by code for the coat tunnel
def coat(name, m, x, lean):
    J, Rr, Ee = {}, {}, []
    pts = [('n', (0, 0, 1.7), 0.04, 0.03), ('s', (0, 0, 1.6), 0.2, 0.06), ('c', (0, 0, 1.3), 0.21, 0.07), ('w', (0, 0, 1.0), 0.22, 0.075), ('hm', (0, 0, 0.62), 0.25, 0.08),
           ('sa', (-0.2, 0.02, 1.55), 0.05, 0.05), ('ea', (-0.24, 0.04, 1.2), 0.045, 0.045), ('ca', (-0.22, 0.06, 0.92), 0.05, 0.05),
           ('sb', (0.2, 0.02, 1.55), 0.05, 0.05), ('eb', (0.24, 0.03, 1.2), 0.045, 0.045), ('cb', (0.22, 0.05, 0.92), 0.05, 0.05)]
    for n, p, r, rr in pts: J[n] = p; Rr[n] = (r, rr)
    for a_, b_ in [('n', 's'), ('s', 'c'), ('c', 'w'), ('w', 'hm'), ('s', 'sa'), ('sa', 'ea'), ('ea', 'ca'), ('s', 'sb'), ('sb', 'eb'), ('eb', 'cb')]: Ee.append((a_, b_))
    nm = list(J); ix = {n: i for i, n in enumerate(nm)}
    me = bpy.data.meshes.new(name); me.from_pydata([J[n] for n in nm], [(ix[a_], ix[b_]) for a_, b_ in Ee], [])
    ob = bpy.data.objects.new(name, me); link(ob, wd, name); add_mod(ob, 'SKIN')
    for i, sv in enumerate(ob.data.skin_vertices[0].data): sv.radius = Rr[nm[i]]
    add_mod(ob, 'SUBSURF', levels=2)
    tx = bpy.data.textures.new(name + 'fold', 'STUCCI'); tx.noise_scale = 0.12
    add_mod(ob, 'DISPLACE', texture=tx, strength=0.02, mid_level=0.5); apply_mods(ob); ob.data.materials.append(M[m])
    for p in ob.data.polygons: p.use_smooth = True
    ob.location = (x, -1.91, 0.06); ob.rotation_euler = (0, 0, math.pi / 2 + lean)   # wide face along the wardrobe depth
    return ob
for k, (m, x, lean) in enumerate([('coat_a', -0.45, 0.08), ('coat_b', -0.27, -0.05), ('coat_c', -0.1, 0.12), ('coat_d', 0.3, -0.1), ('coat_a', 0.47, 0.06)]):
    coat(f'coat{k}', m, x, lean)
# children's slippers on the wardrobe floor (the torches are added in code)
for k in range(9):
    sb = bmesh.new(); bmesh.ops.create_uvsphere(sb, u_segments=14, v_segments=8, radius=1.0)
    for v in sb.verts: v.co = Vector((v.co.x * 0.045, v.co.y * 0.1, max(0.0, v.co.z) * 0.045))
    s = mesh_obj(f'slipper{k}', sb, M['slipper' if k % 3 else 'toy_red'], wd, None, loc=(rng.uniform(-0.5, 0.5), rng.uniform(-2.12, -1.6), 0.08))
    s.rotation_euler.z = rng.uniform(0, 6.28)
bpy.context.view_layer.update()
obs = [o for o in bpy.data.objects if o.type == 'MESH']
for o in obs:
    bpy.context.view_layer.objects.active = o
    if o.modifiers: apply_mods(o)
ao_bake([o for o in obs if not o.name.startswith('plank')] , rays=10, dist=0.6, strength=0.75)
export(HERE)
