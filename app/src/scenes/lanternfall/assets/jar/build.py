"""Turned nightlight with a fluted enamel cap and a bail. Local Z up, origin at foot."""
from math import cos, sin, pi
from pathlib import Path
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
home = Path(__file__).parent
for name, color, metal in [('brass', (1, .51, .12), .8), ('glass', (.12, .56, .79), .05),
                           ('lacquer', (.02, .12, .19), .5), ('pearl', (1, .8, .36), .15)]:
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.metallic = metal
    m.roughness = .24


def part(name, mat, verts, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for f in mesh.polygons:
        f.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj['fx_part'] = name
    obj.data.materials.append(bpy.data.materials[mat])


def turn(name, mat, profile, flute=0):
    n = 192
    v, f = [], []
    for j, (r, h) in enumerate(profile):
        for i in range(n):
            a = 2 * pi * i / n
            rad = r + flute * cos(a * 48)
            v.append((rad * cos(a), rad * sin(a), h))
            if j:
                k, l = j*n + i, j*n + (i+1) % n
                f.append((k-n, l-n, l, k))
    part(name, mat, v, f)


def wire(name, radius, path):
    v, f = [], []
    for j, (x, z, a) in enumerate(path):
        for i in range(12):
            b = 2*pi*i/12
            v.append((x + cos(a)*radius*cos(b), radius*sin(b), z + sin(a)*radius*cos(b)))
            if j:
                k, l = j*12+i, j*12+(i+1) % 12
                f.append((k-12, l-12, l, k))
    part(name, 'brass', v, f)


turn('crystal', 'glass', [(.34,.05),(.381,.065),(.405,.091),(.421,.135),(.427,.24),
     (.429,.52),(.427,.735),(.42,.795),(.404,.846),(.38,.88),(.338,.903),(.318,.937),(.318,.97)])
turn('shoe', 'lacquer', [(.001,0),(.37,0),(.399,.01),(.403,.06),(.395,.084),(.001,.084)])
turn('cap', 'lacquer', [(.31,.916),(.339,.932),(.339,.99),(.318,1.016),(.216,1.032),(.001,1.036)],.004)
turn('boss', 'brass', [(.078,1.028),(.078,1.048),(.042,1.061),(.002,1.061)])
for i, (z, r, t) in enumerate([(.011,.397,.012),(.069,.401,.009),(.106,.415,.005),
                                (.907,.342,.009),(.932,.344,.012),(.998,.342,.01),(1.024,.285,.006)]):
    turn('fillet_%d'%i, 'brass', [(r+t*cos(k*pi/8),z+t*sin(k*pi/8)) for k in range(17)])
wire('bail', .013, [(.371*cos(a), .955+.287*sin(a), a) for a in (i*pi/80 for i in range(81))])
for side in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, radius=.039, location=(.35*side,0,.957))
    o = bpy.context.object
    o.name = 'pin_%s'%side
    o.data.materials.append(bpy.data.materials['brass'])
    o.scale.y = .74
for i in range(24):
    a = 2*pi*i/24
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.345*cos(a),.345*sin(a),.967))
    o = bpy.context.object
    o.name = 'inlay_%02d'%i
    o.rotation_euler = (pi/4,0,a)
    o.scale = (.006,.021,.021)
    o.data.materials.append(bpy.data.materials['pearl'])
bpy.ops.export_scene.gltf(filepath=str(home/'model.glb'), export_format='GLB', export_extras=True, export_yup=True)
