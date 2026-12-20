# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Shared Blender helpers for child_lock_lab asset builds (headless: blender -b -P <asset>/build.py).
# Conventions: Blender Z-up, metres. Export uses +Y up, so Blender -Y (front) becomes three.js +Z.
# Every object that code animates gets an `fx_part` custom property and its origin on the pivot,
# with identity rotation, so a three.js local rotation turns it about the joint on world-aligned axes.
import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..', '..'))
FONTS = os.path.join(ROOT, 'app', 'public', 'fonts')


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, emission=None, strength=1.0, alpha=1.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color, 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if alpha < 1.0:
        b.inputs['Alpha'].default_value = alpha
    if emission is not None:
        b.inputs['Emission Color'].default_value = (*emission, 1.0)
        b.inputs['Emission Strength'].default_value = strength
    return m


def assign(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj


def active():
    return bpy.context.view_layer.objects.active


def select_only(obj):
    bpy.context.view_layer.update()
    for o in bpy.context.view_layer.objects:
        if o is not None:
            o.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def apply_transforms(obj):
    select_only(obj)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def apply_modifiers(obj):
    select_only(obj)
    for m in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def smooth(obj, angle=35.0):
    for p in obj.data.polygons:
        p.use_smooth = True
    obj.data.set_sharp_from_angle(angle=math.radians(angle))
    return obj


def flat(obj):
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj


def bevel(obj, width=0.01, segments=3, angle=40.0):
    m = obj.modifiers.new('Bevel', 'BEVEL')
    m.width = width
    m.segments = segments
    m.limit_method = 'ANGLE'
    m.angle_limit = math.radians(angle)
    m.harden_normals = False
    return obj


def subsurf(obj, levels=2):
    m = obj.modifiers.new('Subsurf', 'SUBSURF')
    m.levels = levels
    m.render_levels = levels
    return obj


def box(name, size, loc=(0, 0, 0), mat=None, bev=0.0, seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = active()
    o.name = name
    o.scale = size
    apply_transforms(o)
    if bev > 0:
        bevel(o, bev, seg)
    if mat:
        assign(o, mat)
    return o


def cyl(name, r, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, verts=48, bev=0.0, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=depth, vertices=verts, location=loc, rotation=rot)
    o = active()
    o.name = name
    apply_transforms(o)
    if bev > 0:
        bevel(o, bev, 3)
    if mat:
        assign(o, mat)
    smooth(o, 40)
    return o


def sphere(name, r, loc=(0, 0, 0), scale=(1, 1, 1), mat=None, seg=48, rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=rings, location=loc)
    o = active()
    o.name = name
    o.scale = scale
    apply_transforms(o)
    if mat:
        assign(o, mat)
    smooth(o, 80)
    return o


def torus(name, R, r, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, major=64, minor=16):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=major, minor_segments=minor, location=loc, rotation=rot)
    o = active()
    o.name = name
    apply_transforms(o)
    if mat:
        assign(o, mat)
    smooth(o, 80)
    return o


def limb(name, a, b, ra, rb=None, mat=None):
    """Tapered ellipsoid between points a and b (radius ra near a, rb near b)."""
    rb = ra if rb is None else rb
    A, B = Vector(a), Vector(b)
    L = (B - A).length
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=40, ring_count=20, location=(0, 0, 0))
    o = active()
    o.name = name
    me = o.data
    for v in me.vertices:
        z = v.co.z  # -1..1 along the limb; -1 at a
        k = (z + 1) / 2
        r = ra + (rb - ra) * k
        v.co.x *= r
        v.co.y *= r
        v.co.z *= L / 2
    o.location = (A + B) / 2
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(B - A)
    apply_transforms(o)
    if mat:
        assign(o, mat)
    smooth(o, 80)
    return o


def join(name, objs):
    select_only(objs[0])
    for o in objs[1:]:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = active()
    o.name = name
    return o


def set_origin(obj, p):
    """Move the origin to world point p without moving the geometry (object must have identity rot/scale)."""
    apply_transforms(obj)
    P = Vector(p)
    obj.data.transform(Matrix.Translation(-P))
    obj.location = P
    return obj


def parent(child, par):
    """Parent keeping world position; both must have identity rotation/scale."""
    bpy.context.view_layer.update()
    w = child.matrix_world.translation.copy()
    child.parent = par
    child.matrix_parent_inverse = Matrix.Identity(4)
    child.location = w - par.matrix_world.translation
    bpy.context.view_layer.update()
    return child


def part(obj, pid):
    obj['fx_part'] = pid
    return obj


def text_mesh(name, body, size=0.1, depth=0.002, font='Archivo-w1000-900.ttf', align='CENTER', loc=(0, 0, 0), rot=(0, 0, 0), mat=None, spacing=1.0):
    """Real Archivo outlines as a mesh (text lies in the XY plane, extruded along +Z)."""
    fpath = os.path.join(FONTS, font)
    fnt = bpy.data.fonts.load(fpath, check_existing=True)
    curve = bpy.data.curves.new(name + '_crv', 'FONT')
    curve.body = body
    curve.font = fnt
    curve.size = size
    curve.extrude = depth / 2
    curve.align_x = align
    curve.align_y = 'CENTER'
    curve.space_character = spacing
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    select_only(obj)
    bpy.ops.object.convert(target='MESH')
    obj = active()
    obj.location = loc
    obj.rotation_euler = rot
    apply_transforms(obj)
    if mat:
        assign(obj, mat)
    flat(obj)
    return obj


def boolean(target, cutter, op='DIFFERENCE', keep=False):
    m = target.modifiers.new('Bool', 'BOOLEAN')
    m.operation = op
    m.object = cutter
    m.solver = 'EXACT'
    select_only(target)
    bpy.ops.object.modifier_apply(modifier=m.name)
    if not keep:
        bpy.data.objects.remove(cutter, do_unlink=True)
        bpy.context.view_layer.update()
    return target


def curve_tube(name, pts, r, mat=None, res=8):
    """Polyline/bezier-ish tube through points (cables, wires)."""
    cd = bpy.data.curves.new(name + '_crv', 'CURVE')
    cd.dimensions = '3D'
    cd.bevel_depth = r
    cd.bevel_resolution = res
    cd.resolution_u = 16
    sp = cd.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        bp = sp.bezier_points[i]
        bp.co = p
        bp.handle_left_type = 'AUTO'
        bp.handle_right_type = 'AUTO'
    obj = bpy.data.objects.new(name, cd)
    bpy.context.collection.objects.link(obj)
    select_only(obj)
    bpy.ops.object.convert(target='MESH')
    obj = active()
    if mat:
        assign(obj, mat)
    smooth(obj, 80)
    return obj


def export(here, name='model.glb'):
    for o in bpy.context.view_layer.objects:
        if o is not None:
            o.select_set(False)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(here, name),
        export_format='GLB',
        export_yup=True,
        export_extras=True,
        export_apply=True,
        export_animations=False,
        export_cameras=False,
    )
    print('[bl] exported', os.path.join(here, name))
