# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Headless look-dev preview: import an asset GLB and render front / side / 3-4 views with Workbench (fast, no GPU).
# blender -b -P tools/preview.py -- <model.glb> <out_prefix> [cx cy cz dist]
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
glb, out = a[0], a[1]
c = Vector(tuple(float(x) for x in a[2:5])) if len(a) >= 5 else Vector((0, 0, 1.4))
dist = float(a[5]) if len(a) >= 6 else 5.0
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0.6
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (0.8, 0.3, 0.6); sc.collection.objects.link(sun)

sc.render.resolution_x = 600; sc.render.resolution_y = 800
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 50
for name, az in [('front', 0), ('side', 90), ('q', 35), ('back', 180)]:
    r = math.radians(az)
    cam.location = c + Vector((math.sin(r) * dist, -math.cos(r) * dist, 0.2))
    d = c - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{out}_{name}.png'; bpy.ops.render.render(write_still=True)
