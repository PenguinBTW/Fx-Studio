# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# P2 "The Booth": the body's self-running machine hall with a tiny observation booth on a catwalk.
# blender -b -P app/src/scenes/child_lock_lab/assets/hall/build.py
# Layout is authored in three.js coordinates (Y up, +Z toward camera) through T(); Blender gets (x, -z, y).
# Animated parts (origins on pivots): beam (rocks about Z), rod (slides Y), flywheel (spins about Z),
# conrod (origin on crank pin), bellows (scale Y from base), bellows_top (slides Y), lamps_* (emissive).
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from _bl import *  # noqa: E402,F401,F403


def T(x, y, z):
    return (x, -z, y)


def S(w, h, d):  # three.js size (x, y, z) -> blender size
    return (w, d, h)


reset()
STEEL = material('Steel', (0.32, 0.34, 0.36), 0.55, 0.85)
PAINT = material('PaintGreen', (0.16, 0.24, 0.21), 0.6, 0.15)
PAINT_DK = material('PaintDark', (0.07, 0.075, 0.08), 0.7, 0.2)
RED = material('PaintRed', (0.55, 0.06, 0.04), 0.45, 0.1)
BRASS = material('Brass', (0.78, 0.56, 0.24), 0.35, 1.0)
GLASS = material('Glass', (0.85, 0.9, 0.92), 0.05, 0.0, alpha=0.2)
CONCRETE = material('Concrete', (0.42, 0.42, 0.41), 0.9)
WINDOW = material('Window', (0.6, 0.7, 0.8), 1.0, emission=(0.6, 0.72, 0.85), strength=6.0)
LEATHER = material('Leather', (0.22, 0.13, 0.08), 0.7)
PLATE = material('Plate', (0.82, 0.8, 0.74), 0.4, 0.8)
INK = material('Ink', (0.03, 0.03, 0.03), 0.6)
LAMP_A = material('LampAmber', (1.0, 0.6, 0.2), 0.3, emission=(1.0, 0.55, 0.15), strength=8.0)
LAMP_G = material('LampGreen', (0.3, 1.0, 0.5), 0.3, emission=(0.25, 1.0, 0.45), strength=6.0)
LAMP_W = material('LampWarm', (1.0, 0.85, 0.6), 0.3, emission=(1.0, 0.78, 0.5), strength=12.0)
CABLE = material('Cable', (0.04, 0.04, 0.04), 0.5)

objs = []


def add(o):
    objs.append(o)
    return o


def label(name, text, w, h, size, loc, facing='+z', mat_plate=PLATE, depth=0.02):
    """Stamped steel plate with raised ink letters, facing +Z (three.js) by default."""
    x, y, z = loc
    p = box(name + '_plate', S(w, h, depth), T(x, y, z), mat_plate, bev=min(w, h) * 0.04)
    t = text_mesh(name + '_txt', text, size=size, depth=depth * 0.5, loc=(0, 0, 0), mat=INK)
    # text lies in Blender XY extruded +Z; stand it up to face three.js +Z (= Blender -Y)
    t.rotation_euler = (math.radians(90), 0, 0)
    apply_transforms(t)
    t.location = T(x, y, z + depth * 0.55)
    apply_transforms(t)
    return [p, t]


# ---------------------------------------------------------------- catwalk & booth
DECK_Y = 7.0
add(box('deck', S(28, 0.16, 3.2), T(0, DECK_Y - 0.08, 0.2), STEEL, bev=0.02))
add(box('deck_edge', S(28, 0.32, 0.12), T(0, DECK_Y - 0.2, 1.8), PAINT, bev=0.01))
for x in (-12.5, -9.5, -6.5, -3.5, 3.5, 6.5, 9.5, 12.5):
    for xx in (x - 0.75, x, x + 0.75):
        add(box('post', S(0.05, 1.05, 0.05), T(xx, DECK_Y + 0.52, 1.7), PAINT))
for x0, x1 in ((-14, -2.2), (2.2, 14)):
    cx, L = (x0 + x1) / 2, x1 - x0
    add(cyl('rail_top', 0.03, L, T(cx, DECK_Y + 1.05, 1.7), (0, math.radians(90), 0), PAINT, 16))
    add(cyl('rail_mid', 0.022, L, T(cx, DECK_Y + 0.55, 1.7), (0, math.radians(90), 0), PAINT, 16))
for x in (-11, -5, 5, 11):
    add(box('col_web', S(0.06, DECK_Y - 0.16, 0.4), T(x, (DECK_Y - 0.16) / 2, 0.6), PAINT))
    add(box('col_fl1', S(0.35, DECK_Y - 0.16, 0.05), T(x, (DECK_Y - 0.16) / 2, 0.8), PAINT))
    add(box('col_fl2', S(0.35, DECK_Y - 0.16, 0.05), T(x, (DECK_Y - 0.16) / 2, 0.4), PAINT))
add(box('girder', S(28, 0.5, 0.3), T(0, DECK_Y - 0.4, 0.6), PAINT, bev=0.01))

BX, BY0, BY1, BZ = 1.6, DECK_Y, DECK_Y + 2.7, 1.2
SILL = DECK_Y + 0.9
fr = 0.07
for x in (-BX, BX):
    for z in (-BZ, BZ):
        add(box('bpost', S(fr, BY1 - BY0, fr), T(x, (BY0 + BY1) / 2, z), PAINT_DK, bev=0.008))
for y in (BY1 - fr / 2, SILL):
    add(box('bbeam_f', S(2 * BX, fr, fr), T(0, y, BZ), PAINT_DK, bev=0.008))
add(box('bbeam_b', S(2 * BX, fr, fr), T(0, BY1 - fr / 2, -BZ), PAINT_DK))
for x in (-BX, BX):
    add(box('bbeam_s', S(fr, fr, 2 * BZ), T(x, BY1 - fr / 2, 0), PAINT_DK))
    add(box('bsill_s', S(fr, fr, 2 * BZ), T(x, SILL, 0), PAINT_DK))
add(box('roof', S(2 * BX + 0.2, 0.08, 2 * BZ + 0.2), T(0, BY1 + 0.04, 0), PAINT_DK, bev=0.01))
add(box('lowpanel_f', S(2 * BX, SILL - BY0, 0.04), T(0, (BY0 + SILL) / 2, BZ), PAINT, bev=0.005))
add(box('lowpanel_l', S(0.04, SILL - BY0, 2 * BZ), T(-BX, (BY0 + SILL) / 2, 0), PAINT))
add(box('backwall', S(2 * BX, BY1 - BY0, 0.05), T(0, (BY0 + BY1) / 2, -BZ), PAINT, bev=0.005))
add(box('glass_f', S(2 * BX - fr, BY1 - SILL - fr, 0.012), T(0, (SILL + BY1) / 2, BZ - 0.01), GLASS))
add(box('glass_l', S(0.012, BY1 - SILL - fr, 2 * BZ - fr), T(-BX + 0.01, (SILL + BY1) / 2, 0), GLASS))
add(box('glass_r', S(0.012, BY1 - SILL - fr, 2 * BZ - fr), T(BX - 0.01, (SILL + BY1) / 2, 0), GLASS))
# door on the right side: a steel door with a child-lock latch
add(box('door', S(0.05, 2.0, 0.9), T(BX + 0.03, BY0 + 1.0, -0.55), PAINT_DK, bev=0.01))
add(box('latch_body', S(0.06, 0.22, 0.1), T(BX + 0.08, BY0 + 1.05, -0.2), RED, bev=0.01))
add(box('latch_cover', S(0.04, 0.12, 0.16), T(BX + 0.12, BY0 + 1.12, -0.2), RED, bev=0.01))
for o in label('lbl_obs', 'OBSERVATION ONLY', 2.5, 0.34, 0.2, (0, (BY0 + SILL) / 2, BZ + 0.03)):
    add(o)
# console on the left wall with dead cables
add(box('console', S(0.6, 0.9, 1.6), T(-BX + 0.35, BY0 + 0.45, -0.1), PAINT_DK, bev=0.02))
add(box('console_top', S(0.7, 0.06, 1.7), T(-BX + 0.38, BY0 + 0.93, -0.1), STEEL, bev=0.01))
for i, z in enumerate((-0.6, -0.25, 0.1, 0.45)):
    add(cyl('btn', 0.06, 0.06, T(-BX + 0.45, BY0 + 0.99, z), (math.radians(90), 0, 0), RED if i == 0 else BRASS, 24, bev=0.008))
add(curve_tube('cable_dead', [T(-BX + 0.3, BY0 + 0.5, -0.9), T(-BX + 0.5, BY0 + 0.2, -1.0), T(-0.7, BY0 + 0.06, -0.8), T(-0.2, BY0 + 0.05, -0.5)], 0.025, CABLE))
add(cyl('plug', 0.045, 0.14, T(-0.2, BY0 + 0.05, -0.43), (0, 0, 0), BRASS, 24))
add(box('socket', S(0.22, 0.3, 0.06), T(0.6, BY0 + 0.6, -BZ + 0.05), STEEL, bev=0.01))
lamp = add(cyl('booth_lamp', 0.18, 0.12, T(0, BY1 - 0.12, 0.1), (0, 0, 0), LAMP_W, 32, r2=0.08))
part(lamp, 'booth_lamp')

# ---------------------------------------------------------------- CARDIAC beam engine (left)
EX, EZ = -6.8, 7.0
add(box('eng_plinth', S(6.0, 1.0, 3.2), T(EX, 0.5, EZ), PAINT, bev=0.05))
add(box('eng_plinth2', S(5.4, 0.25, 2.8), T(EX, 1.12, EZ), PAINT_DK, bev=0.03))
for o in label('lbl_card', 'CARDIAC', 2.6, 0.5, 0.36, (EX, 0.55, EZ + 1.61)):
    add(o)
PIV = (EX, 6.2, EZ)
for sz in (-0.7, 0.7):
    for sx in (-1.1, 1.1):
        a = (EX + sx, 1.25, EZ + sz * 1.3)
        add(limb('aframe', T(*a), T(EX + sx * 0.12, PIV[1] - 0.2, EZ + sz * 0.45), 0.09, 0.07, PAINT))
add(cyl('pivot_axle', 0.16, 1.3, T(*PIV), (math.radians(90), 0, 0), BRASS, 32))
beam = box('beam', S(8.0, 0.55, 0.4), T(EX, PIV[1] + 0.15, EZ), STEEL, bev=0.04)
cap1 = box('beam_cap', S(0.5, 0.75, 0.5), T(EX - 3.75, PIV[1] + 0.15, EZ), PAINT_DK, bev=0.04)
cap2 = box('beam_cap2', S(0.5, 0.75, 0.5), T(EX + 3.75, PIV[1] + 0.15, EZ), PAINT_DK, bev=0.04)
beam = join('beam', [beam, cap1, cap2])
set_origin(beam, T(*PIV))
part(beam, 'beam')
add(beam)
CYL_X = EX - 3.75
add(cyl('eng_cyl', 0.95, 2.6, T(CYL_X, 2.55, EZ), mat=PAINT_DK, verts=64, bev=0.05))
add(cyl('eng_cyl_top', 1.05, 0.18, T(CYL_X, 3.9, EZ), mat=STEEL, verts=64, bev=0.03))
add(cyl('eng_cyl_bot', 1.05, 0.18, T(CYL_X, 1.3, EZ), mat=STEEL, verts=64, bev=0.03))
for k in range(12):
    a = k / 12 * math.tau
    add(cyl('bolt', 0.05, 0.12, T(CYL_X + math.cos(a) * 0.98, 4.02, EZ + math.sin(a) * 0.98), mat=BRASS, verts=12))
rod = cyl('rod', 0.11, 2.6, T(CYL_X, 4.0 + 1.3, EZ), mat=STEEL, verts=24)
set_origin(rod, T(CYL_X, 4.0 + 2.6, EZ))
part(rod, 'rod')
add(rod)
FW = (EX + 3.9, 2.6, EZ + 1.05)
rim = torus('fw_rim', 2.0, 0.17, T(*FW), (math.radians(90), 0, 0), STEEL, 96, 16)
hub = cyl('fw_hub', 0.35, 0.5, T(*FW), (math.radians(90), 0, 0), BRASS, 32)
spokes = []
for k in range(6):
    a = k / 6 * math.tau
    spokes.append(limb('spoke', T(FW[0] + math.cos(a) * 0.3, FW[1] + math.sin(a) * 0.3, FW[2]), T(FW[0] + math.cos(a) * 1.9, FW[1] + math.sin(a) * 1.9, FW[2]), 0.1, 0.07, STEEL))
pin = cyl('fw_pin', 0.12, 0.6, T(FW[0] + 1.3, FW[1], FW[2] - 0.2), (math.radians(90), 0, 0), BRASS, 16)
fly = join('flywheel', [rim, hub, pin] + spokes)
set_origin(fly, T(*FW))
part(fly, 'flywheel')
add(fly)
add(box('fw_pedestal', S(0.6, FW[1] - 1.0, 0.5), T(FW[0], (FW[1] + 1.0) / 2, EZ + 1.55), PAINT_DK, bev=0.03))
con = limb('conrod', T(0, 0, 0), T(0, 3.0, 0), 0.12, 0.09, STEEL)
set_origin(con, T(0, 0, 0))
part(con, 'conrod')
add(con)

# ---------------------------------------------------------------- RESPIRATION bellows (right)
LX, LZ = 6.9, 6.6
add(box('bel_base', S(4.0, 0.9, 3.0), T(LX, 0.45, LZ), PAINT, bev=0.05))
for o in label('lbl_resp', 'RESPIRATION', 3.2, 0.42, 0.28, (LX, 0.48, LZ + 1.51)):
    add(o)
pleats = []
N = 9
for i in range(N):
    y = 0.9 + i * (2.4 / N)
    w = 3.4 if i % 2 == 0 else 3.0
    pleats.append(box('pleat', S(w, 2.4 / N * 1.05, w * 0.72), T(LX, y + 2.4 / N / 2, LZ), LEATHER, bev=0.06, seg=2))
bel = join('bellows', pleats)
set_origin(bel, T(LX, 0.9, LZ))
part(bel, 'bellows')
add(bel)
top = box('bel_top', S(3.8, 0.18, 2.8), T(LX, 3.39, LZ), STEEL, bev=0.03)
nozzle = cyl('bel_noz', 0.35, 1.2, T(LX, 3.9, LZ - 0.4), mat=STEEL, verts=32)
topj = join('bellows_top', [top, nozzle])
set_origin(topj, T(LX, 3.3, LZ))
part(topj, 'bellows_top')
add(topj)
add(curve_tube('duct', [T(LX, 4.4, LZ - 0.4), T(LX + 0.6, 6.5, LZ - 1.2), T(LX + 3.5, 10.0, 1.0), T(LX + 6.0, 13.0, -5.5)], 0.38, STEEL, 10))
for k in range(4):
    add(box('bel_guide', S(0.12, 4.2, 0.12), T(LX + (-2.0 if k % 2 else 2.0), 2.1, LZ + (-1.5 if k < 2 else 1.5)), PAINT_DK))

# ---------------------------------------------------------------- system cabinets under the catwalk
names = ['IMMUNE', 'LIVER', 'KIDNEY', 'ENDOCRINE', 'THERMO', 'DIGEST', 'CLOTTING', 'SLEEP']
for i, nm in enumerate(names):
    x = -11.2 + i * 3.2
    if abs(x) < 1.0:
        x += 1.6
    add(box('cab', S(2.4, 3.2, 1.0), T(x, 1.6, -2.4), PAINT, bev=0.04))
    add(box('cab_face', S(2.1, 2.0, 0.05), T(x, 2.0, -1.88), PAINT_DK, bev=0.01))
    for j in range(2):
        dx = -0.5 + j * 1.0
        add(torus('dial', 0.32, 0.04, T(x + dx, 2.45, -1.84), (math.radians(90), 0, 0), BRASS, 48, 8))
        add(cyl('dialface', 0.3, 0.02, T(x + dx, 2.45, -1.85), (math.radians(90), 0, 0), PLATE, 32))
    for j in range(4):
        lm = add(sphere('lamp', 0.06, T(x - 0.6 + j * 0.4, 1.55, -1.83), mat=LAMP_G if (i + j) % 3 else LAMP_A, seg=16, rings=8))
    for o in label('lbl_' + nm, nm, 1.9, 0.3, 0.17, (x, 0.65, -1.88)):
        add(o)

# ---------------------------------------------------------------- building shell
add(box('back_wall_low', S(54, 13.0, 0.6), T(0, 6.5, -6.3), CONCRETE))
add(box('back_wall_top', S(54, 2.0, 0.6), T(0, 23.0, -6.3), CONCRETE))
for k in range(-6, 7):
    x = k * 4.0
    add(box('pier', S(1.2, 9.0, 0.9), T(x, 17.5, -6.3), CONCRETE))
    if k < 6:
        add(box('win', S(2.8, 8.8, 0.05), T(x + 2.0, 17.5, -6.55), WINDOW))
        for m in range(1, 4):
            add(box('mullion_h', S(2.8, 0.07, 0.12), T(x + 2.0, 13.0 + m * 2.2, -6.45), PAINT_DK))
        add(box('mullion_v', S(0.07, 9.0, 0.12), T(x + 2.0, 17.5, -6.45), PAINT_DK))
for sx in (-1, 1):
    add(box('side_wall', S(0.6, 24.0, 48.0), T(sx * 27.0, 12.0, 17.0), CONCRETE))
for k in range(-3, 9):
    add(box('truss', S(54, 0.8, 0.4), T(0, 23.2, k * 4.0), PAINT_DK))

export(HERE)
