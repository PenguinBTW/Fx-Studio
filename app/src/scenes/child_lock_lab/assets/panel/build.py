# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# P4 "Manual Override": machined control plate (horizontal, top surface at three.js y = 0).
# blender -b -P app/src/scenes/child_lock_lab/assets/panel/build.py
# Authored in three.js coordinates through T(): +X right, +Y up, +Z toward camera. Metres.
# Parts (origins on pivots): toggle_resp, toggle_card (rotate about X), guard (hinge, rotates about X),
# needle (rotates about Y), lamp_manual, lamp_override.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from _bl import *  # noqa: E402,F401,F403


def T(x, y, z):
    return (x, -z, y)


def S(w, h, d):
    return (w, d, h)


reset()
ALU = material('Alu', (0.75, 0.76, 0.77), 0.32, 1.0)
CHROME = material('Chrome', (0.9, 0.9, 0.9), 0.08, 1.0)
CRINKLE = material('Crinkle', (0.03, 0.03, 0.032), 0.75, 0.2)
INFILL = material('Infill', (0.02, 0.02, 0.02), 0.6)
GUARD = material('GuardRed', (0.7, 0.04, 0.02), 0.25)
LAMP_A = material('LampAmber', (1.0, 0.55, 0.1), 0.15)
LAMP_R = material('LampRed', (1.0, 0.08, 0.04), 0.15)
LEAD = material('Lead', (0.45, 0.46, 0.48), 0.55, 0.9)
WIRE = material('Wire', (0.7, 0.7, 0.68), 0.3, 1.0)
GLASS = material('GaugeGlass', (1, 1, 1), 0.02, alpha=0.1)
BLACK = material('GaugeBody', (0.02, 0.02, 0.022), 0.45, 0.4)

PT = 0.012  # plate thickness
plate = box('plate', S(0.64, PT, 0.36), T(0, -PT / 2, 0), ALU, bev=0.0025, seg=3)
apply_modifiers(plate)


def engrave(text, x, z, size, font='Archivo-w1125-700.ttf', depth=0.0005):
    """Cut text into the plate top and drop a paint infill just below the surface."""
    cut = text_mesh('cut_' + text, text, size=size, depth=depth * 2, font=font, loc=T(x, 0, z))
    boolean(plate, cut)
    fill = text_mesh('fill_' + text, text, size=size, depth=depth * 0.6, font=font, loc=T(x, -depth * 0.45, z), mat=INFILL)
    return fill


fills = []
# left module: RESPIRATION
RX = -0.17
fills += [engrave('RESPIRATION', RX, -0.118, 0.0135), engrave('AUTO', RX, -0.062, 0.0105), engrave('MANUAL', RX, 0.07, 0.0105)]
fills += [engrave('MANUAL', -0.272, 0.028, 0.0062, 'Archivo-w1000-700.ttf'), engrave('OVERRIDE', -0.272, -0.052, 0.0062, 'Archivo-w1000-700.ttf')]
# right module: CARDIAC
CX = 0.19
fills += [engrave('CARDIAC', CX, -0.118, 0.0135), engrave('AUTO', CX, -0.075, 0.0105), engrave('NO MANUAL CONTROL', CX, 0.105, 0.0072, 'Archivo-w1000-700.ttf')]
# gauge caption
fills += [engrave('O2 SATURATION', 0.012, 0.118, 0.0082, 'Archivo-w1125-700.ttf')]
# tick marks for the toggle travel
for z0 in (-0.045, 0.05):
    tk = box('tick', S(0.012, 0.002, 0.0012), T(RX - 0.026, 0, z0), None)
    boolean(plate, tk)
# screws (hex socket caps) in the corners
for sx in (-0.295, 0.295):
    for sz in (-0.152, 0.152):
        sc = cyl('screw', 0.0065, 0.003, T(sx, 0.0015, sz), mat=CHROME, verts=32, bev=0.0006)
        hx = cyl('hex', 0.0028, 0.004, T(sx, 0.003, sz), verts=6)
        apply_modifiers(sc)
        boolean(sc, hx)
        smooth(sc, 30)
# console housing below the plate
box('console', S(1.3, 0.08, 0.7), T(0, -PT - 0.04, -0.04), CRINKLE, bev=0.01)


def toggle(pid, x, z):
    nut = cyl(pid + '_nut', 0.011, 0.004, T(x, 0.002, z), mat=CHROME, verts=6, bev=0.0006)
    bush = cyl(pid + '_bush', 0.0075, 0.009, T(x, 0.0085, z), mat=CHROME, verts=32)
    ring = torus(pid + '_washer', 0.0105, 0.0012, T(x, 0.0006, z), (0, 0, 0), CHROME, 48, 8)
    PIV = (x, 0.012, z)
    bat = cyl(pid + '_bat', 0.0036, 0.046, T(x, 0.012 + 0.023, z), mat=CHROME, verts=32, r2=0.0052)
    tip = sphere(pid + '_tip', 0.0058, T(x, 0.012 + 0.046, z), mat=CHROME, seg=32, rings=16)
    lever = join(pid, [bat, tip])
    set_origin(lever, T(*PIV))
    part(lever, pid)
    return lever


toggle('toggle_resp', RX, 0.0)
toggle('toggle_card', CX, -0.005)

# lamps (faceted jewels in chrome bezels)
for pid, z, mat in (('lamp_manual', 0.0, LAMP_A), ('lamp_override', -0.08, LAMP_R)):
    torus(pid + '_bezel', 0.0095, 0.0022, T(-0.272, 0.0018, z), (0, 0, 0), CHROME, 48, 12)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.0085, location=T(-0.272, 0.0, z))
    j = active()
    j.name = pid
    j.scale = (1, 1, 0.75)
    apply_transforms(j)
    assign(j, mat)
    flat(j)
    part(j, pid)

# gauge: black body, chrome bezel, glass; the face and needle are drawn in code
GX, GZ = 0.012, 0.03
cyl('gauge_body', 0.066, 0.012, T(GX, 0.006, GZ), mat=BLACK, verts=96, bev=0.002)
torus('gauge_bezel', 0.064, 0.0045, T(GX, 0.0125, GZ), (0, 0, 0), CHROME, 128, 16)
cyl('gauge_glass', 0.0615, 0.0012, T(GX, 0.0135, GZ), mat=GLASS, verts=96)
needle = box('needle', S(0.0028, 0.0008, 0.05), T(GX, 0.0108, GZ - 0.02), mat=None)
assign(needle, material('Needle', (0.9, 0.25, 0.05), 0.4))
cap = cyl('needle_cap', 0.0045, 0.0022, T(GX, 0.011, GZ), mat=CHROME, verts=24)
nd = join('needle', [needle, cap])
set_origin(nd, T(GX, 0.011, GZ))
part(nd, 'needle')

# CARDIAC flip guard (translucent red hood, hinge at the back) + lead seal wire
GZ0 = -0.042
hood = box('hood', S(0.042, 0.06, 0.084), T(CX, 0.03, GZ0 + 0.042), GUARD, bev=0.006, seg=4)
apply_modifiers(hood)
inner = box('hood_in', S(0.034, 0.058, 0.076), T(CX, 0.026, GZ0 + 0.042), None)
boolean(hood, inner)
tab = box('tab', S(0.02, 0.006, 0.012), T(CX, 0.008, GZ0 + 0.088), GUARD, bev=0.0015)
hinge = cyl('hinge', 0.004, 0.05, T(CX, 0.004, GZ0), (0, math.radians(90), 0), CHROME, 24)
wire = curve_tube('seal_wire', [T(CX, 0.008, GZ0 + 0.092), T(CX + 0.006, 0.004, GZ0 + 0.1), T(CX + 0.004, 0.0015, GZ0 + 0.109), T(CX - 0.004, 0.003, GZ0 + 0.104), T(CX - 0.01, -0.004, GZ0 + 0.118)], 0.0006, WIRE, 4)
seal = cyl('seal', 0.0062, 0.0028, T(CX - 0.01, -0.006, GZ0 + 0.122), (math.radians(80), 0, 0), LEAD, 32, bev=0.0006)
guard = join('guard', [hood, tab, wire, seal])
set_origin(guard, T(CX, 0.004, GZ0))
part(guard, 'guard')
hinge_base = box('hinge_base', S(0.05, 0.004, 0.008), T(CX, 0.002, GZ0), CHROME, bev=0.001)
eyelet = torus('eyelet', 0.0035, 0.0009, T(CX, 0.0025, GZ0 + 0.108), (0, 0, 0), CHROME, 24, 8)

export(HERE)
