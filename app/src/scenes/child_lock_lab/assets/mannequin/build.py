# Don't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL
# Wooden artist's mannequin ("YOU"): segmented, origins on joints, world-aligned axes.
# blender -b -P app/src/scenes/child_lock_lab/assets/mannequin/build.py
# Exported (three.js): feet on y=0, faces +Z, height ~1.75 m. Parts: pelvis, torso, neck, head,
# upperarm_L/R, forearm_L/R, hand_L/R, thigh_L/R, shin_L/R, foot_L/R. L = +X.
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from _bl import *  # noqa: E402,F401,F403

reset()
WOOD = material('Wood', (0.78, 0.58, 0.38), 0.55)
JOINT = material('Joint', (0.52, 0.34, 0.2), 0.45)

pelvis = sphere('pelvis', 1, (0, 0, 0.95), (0.165, 0.11, 0.1), WOOD)
set_origin(pelvis, (0, 0, 0.96))
part(pelvis, 'pelvis')

waist = sphere('waist', 0.07, (0, 0, 1.055), mat=JOINT)
abdo = sphere('abdo', 1, (0, 0, 1.14), (0.13, 0.09, 0.085), WOOD)
chest = sphere('chest', 1, (0, -0.005, 1.33), (0.185, 0.11, 0.18), WOOD)
# taper the chest: narrower at the waist, broad at the shoulders
for v in chest.data.vertices:
    k = (v.co.z - 1.15) / 0.36
    s = 0.78 + 0.22 * max(0.0, min(1.0, k))
    v.co.x *= s
torso = join('torso', [chest, abdo, waist])
set_origin(torso, (0, 0, 1.06))
part(torso, 'torso')
parent(torso, pelvis)

neck = limb('neck', (0, 0, 1.47), (0, 0, 1.61), 0.038, 0.034, JOINT)
set_origin(neck, (0, 0, 1.50))
part(neck, 'neck')
parent(neck, torso)

head = sphere('head', 1, (0, -0.012, 1.715), (0.093, 0.108, 0.125), WOOD)
for v in head.data.vertices:  # egg: chin narrower than crown
    k = (v.co.z - 1.6) / 0.24
    s = 0.82 + 0.18 * max(0.0, min(1.0, k))
    v.co.x = v.co.x * s
    v.co.y = (v.co.y + 0.012) * s - 0.012
set_origin(head, (0, 0, 1.585))
part(head, 'head')
parent(head, neck)

for side, sx in (('L', 1), ('R', -1)):
    sh = (0.205 * sx, 0, 1.44)
    el = (0.232 * sx, 0, 1.165)
    wr = (0.252 * sx, -0.004, 0.925)
    ball = sphere('sh' + side, 0.05, sh, mat=JOINT)
    up = limb('upa' + side, (0.21 * sx, 0, 1.415), (0.232 * sx, 0, 1.19), 0.046, 0.036, WOOD)
    upperarm = join('upperarm_' + side, [up, ball])
    set_origin(upperarm, sh)
    part(upperarm, 'upperarm_' + side)
    parent(upperarm, torso)

    eb = sphere('el' + side, 0.034, el, mat=JOINT)
    fa = limb('fa' + side, (0.234 * sx, 0, 1.14), (0.25 * sx, -0.003, 0.945), 0.037, 0.028, WOOD)
    forearm = join('forearm_' + side, [fa, eb])
    set_origin(forearm, el)
    part(forearm, 'forearm_' + side)
    parent(forearm, upperarm)

    wb = sphere('wr' + side, 0.024, wr, mat=JOINT)
    # flat mitten hand (palm thin along Blender Y = three.js Z), fingers down, thumb toward the body midline
    palm = sphere('pa' + side, 1, (wr[0], wr[1], wr[2] - 0.085), (0.043, 0.02, 0.082), WOOD)
    for v in palm.data.vertices:  # flatter faces, rounder rim
        v.co.y = wr[1] + (v.co.y - wr[1]) * (0.75 + 0.25 * abs(v.co.y - wr[1]) / 0.02)
    thumb = limb('th' + side, (wr[0] - sx * 0.025, wr[1] - 0.004, wr[2] - 0.035), (wr[0] - sx * 0.058, wr[1] - 0.006, wr[2] - 0.085), 0.014, 0.011, WOOD)
    hand = join('hand_' + side, [palm, thumb, wb])
    set_origin(hand, wr)
    part(hand, 'hand_' + side)
    parent(hand, forearm)

    hp = (0.1 * sx, 0, 0.93)
    kn = (0.108 * sx, 0, 0.505)
    an = (0.11 * sx, 0.01, 0.09)
    hb = sphere('hp' + side, 0.058, hp, mat=JOINT)
    th = limb('th' + side, (0.101 * sx, 0, 0.9), (0.108 * sx, 0, 0.54), 0.068, 0.047, WOOD)
    thigh = join('thigh_' + side, [th, hb])
    set_origin(thigh, hp)
    part(thigh, 'thigh_' + side)
    parent(thigh, pelvis)

    kb = sphere('kn' + side, 0.044, kn, mat=JOINT)
    sn = limb('sn' + side, (0.108 * sx, 0, 0.475), (0.11 * sx, 0.008, 0.12), 0.049, 0.033, WOOD)
    shin = join('shin_' + side, [sn, kb])
    set_origin(shin, kn)
    part(shin, 'shin_' + side)
    parent(shin, thigh)

    ab = sphere('an' + side, 0.03, an, mat=JOINT)
    ft = sphere('ft' + side, 1, (0.112 * sx, -0.045, 0.042), (0.046, 0.118, 0.04), WOOD)
    foot = join('foot_' + side, [ft, ab])
    set_origin(foot, an)
    part(foot, 'foot_' + side)
    parent(foot, shin)

export(HERE)
