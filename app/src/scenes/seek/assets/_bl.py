# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# LULL Blender helpers (headless builds: blender -b -P assets/<id>/build.py). 1 unit = 1 m, Z up in Blender
# (exported +Y up). Parts carry `fx_part` so scenes can animate them; pivots sit at the joint each part turns on.
# Vertex AO is ray-traced per vertex (deterministic) into the active colour attribute and exported as COLOR_0.
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, rgb, rough=0.6, metal=0.0, alpha=1.0, emit=None):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = max(0.1, rough)
    b.inputs['Metallic'].default_value = metal
    if alpha < 1: b.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 1.0
    return m

def link(ob, parent=None, part=None):
    if ob.name not in bpy.context.collection.objects: bpy.context.collection.objects.link(ob)
    if parent: ob.parent = parent
    if part: ob['fx_part'] = part
    return ob

def empty(name, loc=(0, 0, 0), parent=None, part=None):
    ob = bpy.data.objects.new(name, None); ob.location = loc
    return link(ob, parent, part)

def mesh_obj(name, bm, material=None, parent=None, part=None, loc=(0, 0, 0), smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); ob.location = loc
    if material: me.materials.append(material)
    return link(ob, parent, part)

def add_mod(ob, kind, **kw):
    m = ob.modifiers.new(kind.lower(), kind)
    for k, v in kw.items(): setattr(m, k, v)
    return m

def apply_mods(ob):
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def cylinder(name, r, h, seg=24, r2=None, caps=True, material=None, parent=None, part=None, loc=(0, 0, 0), bevel=0.0, rings=1):
    """Cylinder along +Z from z=0 to z=h (origin at the base = the joint it hangs from or stands on)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r, radius2=r2 if r2 is not None else r, depth=h)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
    if rings > 1:
        edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-4]
        bmesh.ops.subdivide_edges(bm, edges=edges, cuts=rings - 1, use_grid_fill=True)
    ob = mesh_obj(name, bm, material, parent, part, loc)
    if bevel > 0: add_mod(ob, 'BEVEL', width=bevel, segments=3, limit_method='ANGLE'); apply_mods(ob)
    return ob

def box(name, size, loc=(0, 0, 0), material=None, parent=None, part=None, bevel=0.0, seg=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    ob = mesh_obj(name, bm, material, parent, part, loc, smooth=False)
    if bevel > 0:
        add_mod(ob, 'BEVEL', width=bevel, segments=seg, limit_method='ANGLE'); apply_mods(ob)
        for p in ob.data.polygons: p.use_smooth = True
    return ob

def torus(name, R, r, seg=48, rseg=16, material=None, parent=None, part=None, loc=(0, 0, 0)):
    bm = bmesh.new()
    verts = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        ring = []
        for j in range(rseg):
            b = 2 * math.pi * j / rseg
            ring.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
        verts.append(ring)
    for i in range(seg):
        for j in range(rseg):
            bm.faces.new((verts[i][j], verts[(i + 1) % seg][j], verts[(i + 1) % seg][(j + 1) % rseg], verts[i][(j + 1) % rseg]))
    return mesh_obj(name, bm, material, parent, part, loc)

def tube_along(name, pts, r, seg=20, material=None, parent=None, part=None, closed_caps=False):
    """Tube following a polyline of 3D points (parallel-transport frames, no twist)."""
    bm = bmesh.new(); P = [Vector(p) for p in pts]
    T = [(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized() for i in range(len(P))]
    n = T[0].orthogonal().normalized(); rings = []
    for i, p in enumerate(P):
        if i > 0:
            axis = T[i - 1].cross(T[i])
            if axis.length > 1e-6: n = Matrix.Rotation(T[i - 1].angle(T[i]), 3, axis.normalized()) @ n
        b = T[i].cross(n)
        rings.append([bm.verts.new(p + r * (math.cos(2 * math.pi * k / seg) * n + math.sin(2 * math.pi * k / seg) * b)) for k in range(seg)])
    for i in range(len(rings) - 1):
        for k in range(seg):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]))
    return mesh_obj(name, bm, material, parent, part)

def ao_bake(objs, rays=20, dist=0.8, strength=0.85, seed=1):
    """Per-vertex ambient occlusion against all listed objects (world space) → 'Color' attribute (linear gray)."""
    rng = random.Random(seed)
    deps = bpy.context.evaluated_depsgraph_get()
    allv, allf = [], []
    for ob in objs:
        if ob.type != 'MESH': continue
        mw = ob.matrix_world; base = len(allv)
        allv += [mw @ v.co for v in ob.data.vertices]
        allf += [[base + i for i in p.vertices] for p in ob.data.polygons]
    tree = BVHTree.FromPolygons(allv, allf)
    dirs = []
    for _ in range(rays):
        u, v = rng.random(), rng.random(); z = math.sqrt(1 - u); rr = math.sqrt(u)
        dirs.append(Vector((rr * math.cos(2 * math.pi * v), rr * math.sin(2 * math.pi * v), z)))
    for ob in objs:
        if ob.type != 'MESH': continue
        me = ob.data; mw = ob.matrix_world; nm = mw.to_3x3().inverted().transposed()
        attr = me.color_attributes.get('Color') or me.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
        me.color_attributes.active_color = attr
        for vi, v in enumerate(me.vertices):
            p = mw @ v.co; n = (nm @ v.normal).normalized()
            rot = n.to_track_quat('Z', 'Y').to_matrix(); hit = 0
            for d in dirs:
                dw = rot @ d
                loc, *_ = tree.ray_cast(p + n * 0.004, dw, dist)
                if loc is not None: hit += 1
            a = 1 - strength * (hit / rays)
            attr.data[vi].color = (a, a, a, 1)

def triangles():
    n = 0
    for ob in bpy.data.objects:
        if ob.type == 'MESH': ob.data.calc_loop_triangles(); n += len(ob.data.loop_triangles)
    return n

def export(here):
    out = os.path.join(here, 'model.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_yup=True, export_extras=True,
                              export_vertex_color='ACTIVE', export_normals=True, export_materials='EXPORT')
    print(f'[seek build] {out} tris={triangles()}')
