# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# THE SEEKER: the keeper of the Spare Room. ~2.9 m, emaciated, skin like a stretched child's pyjama. No head: the
# neck ends in two big grey hands clasped over where a face would be (always covering its eyes); between them, one
# wet eye. Long arms (the right index nail carves the tallies), backward-bending legs. One skin-modifier body, a
# named armature (bones posed by code) and distance-falloff skin weights (deterministic, no heat solve).
# Rest pose: upright, facing Blender -Y (three.js +Z), feet on z=0.
import bpy, bmesh, math, os, sys
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _bl import *
from mathutils import Vector
reset()
skin = mat('seeker_skin', (0.78, 0.74, 0.66), 0.7)
hand = mat('seeker_hand', (0.55, 0.55, 0.53), 0.55)
nail = mat('seeker_nail', (0.42, 0.38, 0.3), 0.35)
J, R, E = {}, {}, []
def j(n, p, r, rr=None): J[n] = Vector(p); R[n] = (r, rr if rr else r)
def e(a, b): E.append((a, b))
# ---- spine (stoop is posed in code): a smooth emaciated torso; ribs/vertebrae come from the shader ----
for n, p, r, rr in [('pelvis', (0, 0.0, 1.36), 0.12, 0.085), ('belly', (0, -0.005, 1.53), 0.09, 0.068), ('spine1', (0, 0.01, 1.68), 0.075, 0.06),
                    ('spine2', (0, 0.0, 1.9), 0.112, 0.074), ('chest', (0, -0.01, 2.13), 0.135, 0.082), ('neck0', (0, 0.01, 2.36), 0.05, 0.048),
                    ('neck1', (0, 0.0, 2.56), 0.042, 0.042), ('jaw', (0, -0.03, 2.68), 0.075, 0.07), ('head', (0, -0.035, 2.8), 0.112, 0.125),
                    ('crown', (0, -0.02, 2.93), 0.085, 0.09)]:
    j(n, p, r, rr)
for a, b in [('pelvis', 'belly'), ('belly', 'spine1'), ('spine1', 'spine2'), ('spine2', 'chest'), ('chest', 'neck0'), ('neck0', 'neck1'),
             ('neck1', 'jaw'), ('jaw', 'head'), ('head', 'crown')]: e(a, b)

def hand_chain(S, sd, wrist, palm, dirs, lens, rads, prefix):
    """palm + fingers fanning along given direction vectors; returns names of finger tips."""
    j(f'{prefix}palm{S}', palm, rads[0] * 2.2, rads[0] * 1.3); e(wrist, f'{prefix}palm{S}')
    tips = []
    for k, (d, L) in enumerate(zip(dirs, lens)):
        prev = f'{prefix}palm{S}'; p = Vector(palm); dd = Vector(d[:3]).normalized()
        for s in range(3):
            p = p + dd * (L / 3); n = f'{prefix}f{k}_{s}{S}'; j(n, p, rads[1] * (1 - 0.18 * s)); e(prev, n); prev = n
            dd = (dd + Vector(dirs[k][3:] if len(dirs[k]) > 3 else (0, 0, 0))).normalized()
        tips.append(prev)
    return tips

for sd in (-1, 1):
    S = 'L' if sd < 0 else 'R'
    # ---- arms: hang almost to the knees ----
    j(f'clav{S}', (0.1 * sd, -0.01, 2.22), 0.05); e('chest', f'clav{S}')
    j(f'sho{S}', (0.23 * sd, 0.0, 2.2), 0.055); e(f'clav{S}', f'sho{S}')
    j(f'elb{S}', (0.29 * sd, 0.03, 1.6), 0.04); e(f'sho{S}', f'elb{S}')
    j(f'elbk{S}', (0.3 * sd, 0.065, 1.6), 0.032); e(f'elb{S}', f'elbk{S}')
    j(f'wri{S}', (0.33 * sd, 0.0, 0.98), 0.028); e(f'elb{S}', f'wri{S}')
    # hand: palm down the arm line, four very long fingers and a thumb (index longest; nail on its tip)
    dirs = [((0.25 * sd, -0.15, -1)), ((0.08 * sd, -0.12, -1)), ((-0.06 * sd, -0.1, -1)), ((-0.2 * sd, -0.08, -1)), ((-0.6 * sd, -0.7, -0.6))]
    lens = [0.36, 0.33, 0.29, 0.24, 0.13] if S == 'R' else [0.33, 0.32, 0.29, 0.24, 0.13]
    tips = hand_chain(S, sd, f'wri{S}', (0.335 * sd, -0.01, 0.9), dirs, lens, (0.022, 0.0115), 'h')
    # ---- legs: thigh forward, shin back (reverse knee), long foot forward ----
    j(f'hip{S}', (0.12 * sd, 0.0, 1.32), 0.075); e('pelvis', f'hip{S}')
    j(f'kne{S}', (0.15 * sd, -0.16, 0.86), 0.05); e(f'hip{S}', f'kne{S}')
    j(f'ank{S}', (0.15 * sd, 0.14, 0.24), 0.033); e(f'kne{S}', f'ank{S}')
    j(f'hee{S}', (0.15 * sd, 0.17, 0.2), 0.03); e(f'ank{S}', f'hee{S}')
    j(f'toe{S}', (0.155 * sd, -0.1, 0.035), 0.03, 0.022); e(f'ank{S}', f'toe{S}')
    for k in range(3):
        n = f'tt{k}{S}'; j(n, ((0.12 + 0.03 * k) * sd, -0.2 - 0.02 * (k == 1), 0.02), 0.016); e(f'toe{S}', n)
    # ---- the head-hands: wrists grow out of the neck under the jaw; palms flat on the cheeks; long fingers lie across
    # the eyes and brow following the skull, tips almost meeting in the middle (it is always covering its eyes) ----
    def shell(phi, th, lift=0.0):
        a, b, c = 0.136 + lift, 0.15 + lift, 0.205 + lift; P, T = math.radians(phi), math.radians(th)
        return (a * math.sin(P) * math.cos(T) * sd, -0.035 - b * math.cos(P) * math.cos(T), 2.81 + c * math.sin(T))
    j(f'fw{S}', (0.075 * sd, -0.02, 2.6), 0.042); e('neck1', f'fw{S}')
    j(f'xpalm{S}', shell(66, -22, 0.012), 0.062, 0.03); e(f'fw{S}', f'xpalm{S}')
    for k in range(4):
        lo = 0.0 if sd > 0 else 6.0; lf = 0.004 if sd > 0 else 0.024   # left fingers lie over the right, interlaced
        k0 = (46 - 2 * k, 24 - 13 * k + lo); k1 = (-9 + 2 * k, 38 - 12 * k + lo)
        prev = f'xpalm{S}'
        for s_ in range(3):
            u = (s_ + 1) / 3; ph = k0[0] + (k1[0] - k0[0]) * u; th = k0[1] + (k1[1] - k0[1]) * u + 6 * math.sin(math.pi * u)
            n = f'xf{k}_{s_}{S}'; j(n, shell(ph, th, lf * u), [0.0175, 0.0155, 0.0125][s_] * (1 - 0.06 * k)); e(prev, n); prev = n
            if False: J[f'xk{k}{s_}{S}'] = Vector(shell(ph, th, 0.012)); R[f'xk{k}{s_}{S}'] = (0.019, 0.019); e(n, f'xk{k}{s_}{S}')   # knuckles
    prev = f'xpalm{S}'
    for s_, (ph, th) in enumerate([(56, -40), (44, -52), (34, -58)]):
        n = f'xf4_{s_}{S}'; j(n, shell(ph, th, 0.006), [0.02, 0.017, 0.014][s_]); e(prev, n); prev = n
# head-hand fingers are their own skinned tubes (one chain each): fused into the body hull they shared verts with the
# neighbouring fingers and tore into shards whenever the hands parted
XE = [ed for ed in E if ed[1].startswith(('xf', 'xpalm', 'fw'))]
E[:] = [ed for ed in E if ed not in XE]
used = {n for ed in E for n in ed}
names = [n for n in J if n in used]; ix = {n: i for i, n in enumerate(names)}
me = bpy.data.meshes.new('body'); me.from_pydata([tuple(J[n]) for n in names], [(ix[a], ix[b]) for a, b in E], [])
body = bpy.data.objects.new('body', me); link(body, None, 'body')
add_mod(body, 'SKIN')
for i, sv in enumerate(body.data.skin_vertices[0].data): sv.radius = R[names[i]]
body.data.skin_vertices[0].data[ix['chest']].use_root = True
add_mod(body, 'SUBSURF', levels=2)
tex = bpy.data.textures.new('sk_lump', 'CLOUDS'); tex.noise_scale = 0.05
add_mod(body, 'DISPLACE', texture=tex, strength=0.006, mid_level=0.5)
apply_mods(body)
body.data.materials.append(skin); body.data.materials.append(hand)
for p in body.data.polygons:
    p.use_smooth = True
    c = p.center
    # head-hands and arm-hands are bare grey skin (material 1); the rest is the stretched pyjama skin
    if c.z > 2.45 or (c.z < 1.0 and abs(c.x) > 0.22): p.material_index = 1

fingers = []
for S in 'LR':
    pm = bpy.data.meshes.new(f'hpalm{S}'); pm.from_pydata([tuple(J['neck1'] + (J[f'fw{S}'] - J['neck1']) * 0.6), tuple(J[f'fw{S}']), tuple(J[f'xpalm{S}'])], [(0, 1), (1, 2)], [])
    po = bpy.data.objects.new(f'hpalm{S}', pm); link(po, None, f'hpalm{S}')
    add_mod(po, 'SKIN')
    for i, rr_ in enumerate([(0.03, 0.03), R[f'fw{S}'], R[f'xpalm{S}']]): po.data.skin_vertices[0].data[i].radius = rr_
    po.data.skin_vertices[0].data[0].use_root = True
    add_mod(po, 'SUBSURF', levels=2); apply_mods(po); po.data.materials.append(hand)
    for pg in po.data.polygons: pg.use_smooth = True
    fingers.append((po, [f'face{S}']))
    for k in range(5):
        ch = [f'xf{k}_{q}{S}' for q in range(3)]
        base = J[f'xpalm{S}'] + (J[ch[0]] - J[f'xpalm{S}']) * 0.2
        pts = [base] + [J[c] for c in ch]
        fm = bpy.data.meshes.new(f'hfinger{k}{S}'); fm.from_pydata([tuple(q) for q in pts], [(0, 1), (1, 2), (2, 3)], [])
        fo = bpy.data.objects.new(f'hfinger{k}{S}', fm); link(fo, None, f'hfinger{k}{S}')
        add_mod(fo, 'SKIN'); rr = [R[ch[0]][0] * 1.1] + [R[c][0] for c in ch]
        for i, sv in enumerate(fo.data.skin_vertices[0].data): sv.radius = (rr[i], rr[i] * 0.85)
        fo.data.skin_vertices[0].data[0].use_root = True
        add_mod(fo, 'SUBSURF', levels=2); apply_mods(fo)
        fo.data.materials.append(hand)
        for pg in fo.data.polygons: pg.use_smooth = True
        fingers.append((fo, [f'x{k}a{S}', f'x{k}b{S}', f'x{k}c{S}']))

# ---- the eye between the head-hands (bone-parented to 'stump') + lids ----
eb = bmesh.new(); bmesh.ops.create_uvsphere(eb, u_segments=32, v_segments=20, radius=0.045)
eye = mesh_obj('eye', eb, mat('seeker_eye', (0.9, 0.88, 0.82), 0.1), None, 'eye', loc=(0, -0.13, 2.81))
# nails: thin curved wedges on the right index (the tally nail, long and cracked) and short ones elsewhere
def nail_at(name, tip, prev, L, w):
    d = (Vector(tip) - Vector(prev)).normalized()
    nb = bmesh.new(); bmesh.ops.create_cone(nb, cap_ends=True, segments=10, radius1=w, radius2=w * 0.15, depth=L)
    for v in nb.verts: v.co.z += L / 2; v.co.x *= 0.45 if False else 1.0; v.co.y *= 0.5
    ob = mesh_obj(name, nb, nail, None, name, loc=tuple(Vector(tip) - d * 0.01))
    ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return ob
nails = [nail_at('nail_index', J['hf0_2R'], J['hf0_1R'], 0.075, 0.011)]
for k in (1, 2, 3):
    nails.append(nail_at(f'nail_r{k}', J[f'hf{k}_2R'], J[f'hf{k}_1R'], 0.03, 0.009))
    nails.append(nail_at(f'nail_l{k}', J[f'hf{k}_2L'], J[f'hf{k}_1L'], 0.03, 0.009))
nails.append(nail_at('nail_l0', J['hf0_2L'], J['hf0_1L'], 0.04, 0.009))
bpy.context.view_layer.update()
ao_bake([body] + [f for f, _ in fingers], rays=12, dist=0.18, strength=0.6)

# ---- armature: named bones (head joint → tail joint) ----
BONES = [('hips', 'pelvis', 'spine1', None), ('spine1', 'spine1', 'spine2', 'hips'), ('spine2', 'spine2', 'chest', 'spine1'),
         ('chest', 'chest', 'neck0', 'spine2'), ('neck0', 'neck0', 'neck1', 'chest'), ('neck1', 'neck1', 'jaw', 'neck0'), ('head', 'jaw', 'crown', 'neck1')]
for S in 'LR':
    BONES += [(f'clav{S}', 'chest', f'sho{S}', 'chest'), (f'upper{S}', f'sho{S}', f'elb{S}', f'clav{S}'), (f'fore{S}', f'elb{S}', f'wri{S}', f'upper{S}'),
              (f'hand{S}', f'wri{S}', f'hpalm{S}', f'fore{S}')]
    for k in range(5):
        BONES += [(f'f{k}a{S}', f'hpalm{S}', f'hf{k}_0{S}', f'hand{S}'), (f'f{k}b{S}', f'hf{k}_0{S}', f'hf{k}_1{S}', f'f{k}a{S}'), (f'f{k}c{S}', f'hf{k}_1{S}', f'hf{k}_2{S}', f'f{k}b{S}')]
    BONES += [(f'thigh{S}', f'hip{S}', f'kne{S}', 'hips'), (f'shin{S}', f'kne{S}', f'ank{S}', f'thigh{S}'), (f'foot{S}', f'ank{S}', f'toe{S}', f'shin{S}')]
    BONES += [(f'face{S}', f'fw{S}', f'xpalm{S}', 'head')]
    for k in range(5):
        BONES += [(f'x{k}a{S}', f'xpalm{S}', f'xf{k}_0{S}', f'face{S}'), (f'x{k}b{S}', f'xf{k}_0{S}', f'xf{k}_1{S}', f'x{k}a{S}'), (f'x{k}c{S}', f'xf{k}_1{S}', f'xf{k}_2{S}', f'x{k}b{S}')]
arm = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm); link(rig, None, 'rig')
bpy.context.view_layer.objects.active = rig; rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for n, a, b, par in BONES:
    eb_ = arm.edit_bones.new(n); eb_.head = J[a]; eb_.tail = J[b] if (J[b] - J[a]).length > 1e-3 else J[a] + Vector((0, 0, 0.05))
    if par: eb_.parent = arm.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
SEG = {n: (J[a], J[b]) for n, a, b, _ in BONES}
PAR = {n: par for n, _, _, par in BONES}
KIDS = {n: [m for m, p in PAR.items() if p == n] for n in PAR}

def seg_d(p, a, b):
    ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9))); return (p - (a + ab * t)).length

groups = {n: body.vertex_groups.new(name=n) for n, *_ in BONES}
for v in body.data.vertices:
    p = v.co
    ds = sorted((seg_d(p, *SEG[n]), n) for n in SEG if not n.startswith(('face', 'x')))   # head-hands are their own meshes
    d0, n0 = ds[0]
    fam = set([n0] + KIDS[n0] + ([PAR[n0]] if PAR[n0] else []))
    cand = [(d, n) for d, n in ds[:6] if n in fam and d < d0 + 0.05]
    ws = [(math.exp(-((d - d0) / 0.018) ** 2), n) for d, n in cand]
    tot = sum(w for w, _ in ws)
    for w, n in ws:
        if w / tot > 0.02: groups[n].add([v.index], w / tot, 'REPLACE')
mod = body.modifiers.new('arm', 'ARMATURE'); mod.object = rig
for fo, chain in fingers:
    gs = {n: fo.vertex_groups.new(name=n) for n in chain}
    for v in fo.data.vertices:
        ds = sorted((seg_d(v.co, *SEG[n]), n) for n in chain); d0 = ds[0][0]
        ws = [(math.exp(-((d - d0) / 0.012) ** 2), n) for d, n in ds]; tot = sum(w for w, _ in ws)
        for w, n in ws:
            if w / tot > 0.02: gs[n].add([v.index], w / tot, 'REPLACE')
    fm_ = fo.modifiers.new('arm', 'ARMATURE'); fm_.object = rig; fo.parent = rig
body.parent = rig
def bone_parent(ob, bone):
    mw = ob.matrix_world.copy(); ob.parent = rig; ob.parent_type = 'BONE'; ob.parent_bone = bone
    bpy.context.view_layer.update(); ob.matrix_world = mw
bone_parent(eye, 'head')
bone_parent(nails[0], 'f0cR')
for k, i in zip((1, 2, 3), range(1, 7, 2)):
    bone_parent(nails[i], f'f{k}cR'); bone_parent(nails[i + 1], f'f{k}cL')
bone_parent(nails[7], 'f0cL')
bpy.context.view_layer.update()
out = os.path.join(HERE, 'model.glb')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=False, export_yup=True, export_extras=True, export_skins=True,
                          export_vertex_color='ACTIVE', export_normals=True, export_materials='EXPORT', export_animations=False)
print(f'[seek build] {out} tris={triangles()} bones={len(BONES)}')
