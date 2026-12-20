"""Vesper, a survey ship with a centrifuge and split heat carapace. Units: metres, +X bow."""
from pathlib import Path
from math import sin,cos,pi,tau
from random import Random

import bpy
from mathutils import Vector

here=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=Random(503)
r=rng.random
pick=rng.choice
ceramic,graphite,titanium,blanket,amber,window,nav,drive,red,black=range(10)
deck=[ceramic,ceramic,ceramic,titanium,graphite]
machine=[graphite,graphite,titanium,blanket,black]


def polar(x,d,a):
    return Vector((x,d*cos(a),d*sin(a)))


class Hull:
    def __init__(self,name):
        self.name=name
        self.v=[]
        self.f=[]
        self.c=[]

    def patch(self,sets,c,close=True):
        n=len(sets[0])
        val=(c/16,.18+.8*r(),.21+.73*r(),1.)
        k=len(self.v)
        for row in sets:
            for x,y,z in row:
                self.v.append((x,-z,y))
                self.c.append(val)
        if close:
            self.f.append(tuple(k+i for i in reversed(range(n))))
            self.f.append(tuple(k+i+(len(sets)-1)*n for i in range(n)))
        for j in range(len(sets)-1):
            a=k+j*n
            for i in range(n):
                b=a+(i+1)%n
                self.f.append((a+i,b,b+n,a+i+n))

    def brick(self,pos,size,c,a=0,cut=0):
        x,y,z=pos
        h,w,d=[k*.5 for k in size]
        pts=[(-w,-d),(w,-d),(w,d),(-w,d)]
        if cut:
            b=min(w,d)*cut
            pts=[(-w+b,-d),(w-b,-d),(w,-d+b),(w,d-b),(w-b,d),(-w+b,d),(-w,d-b),(-w,-d+b)]
        self.patch([[(x+i,y+j*cos(a)-k*sin(a),z+k*cos(a)+j*sin(a)) for j,k in pts] for i in [-h,h]],c)

    def axial(self,x1,x2,y,z,r1,r2,c,n=32):
        self.patch([[(x,y+R*cos(tau*i/n),z+R*sin(tau*i/n)) for i in range(n)]
                    for x,R in [(x1,r1),(x2,r2)]],c)

    def rod(self,p,q,R,c,n=6):
        axis=(Vector(q)-Vector(p)).normalized()
        a=axis.orthogonal().normalized()*R
        b=axis.cross(a)
        self.patch([[Vector(v)+a*cos(tau*i/n)+b*sin(tau*i/n) for i in range(n)] for v in [p,q]],c)

    def shell(self,x1,x2,d1,d2,a,b,h,c,steps=3):
        self.patch([[polar(x1,d1-h,t),polar(x2,d2-h,t),polar(x2,d2,t),polar(x1,d1,t)]
                    for t in [a+(b-a)*i/steps for i in range(steps+1)]],c)

    def panels(self,x1,x2,d1,d2,count,colors=deck,n=2,z=0):
        for j in range(count):
            a=tau*(j+z)/count
            b=a+tau/count
            f=.1*r()
            self.shell(x1+.044,x2-.044,d1+f,d2+f,a+.006,b-.006,.31,pick(colors),n)
            if r()<.44:
                self.shell(x1+.095,x1+(x2-x1)*.28,d1+.116,d1*.72+d2*.28+.116,a+.018,b-.018,.06,pick(machine),n)

    def export(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v,[],self.f)
        col=mesh.color_attributes.new(name='shipyard',type='FLOAT_COLOR',domain='POINT')
        for i,v in enumerate(self.c):col.data[i].color=v
        obj=bpy.data.objects.new(self.name,mesh)
        bpy.context.collection.objects.link(obj)
        obj['fx_part']=self.name
        print(self.name,len(self.f))


h=Hull('keel')
# The spine has an open lattice, internal conduit bundle and boxed radial bearings.
h.axial(-55,46,0,0,3.25,3.25,graphite)
for i in range(12):
    a=tau*i/12
    h.rod(polar(-50,4.2,a),polar(45,4.2,a),.37,pick(machine))
    h.rod(polar(-48,3.6,a+.18),polar(41,3.6,a+.18),.23,pick([amber,ceramic,blanket]))
    for j in range(12):
        x=-48+j*7.5
        h.rod(polar(x,5,a),polar(x+7.5,5,a+.524*(-1)**j),.133,titanium,4)
for x in [-50,-42,-36,-28,-24,-17,-13,-9,-4,4,9,11,21,31,37]:
    h.axial(x-1,x+.8,0,0,5.21,5.21,graphite,16)
    h.panels(x-1,x+.8,5.39,5.39,16,machine,1)
for side in [-1,1]:
    # Folded radiator banks, their parallel copper headers and exposed manifold.
    for j in range(3):
        x=-38+j*6.64
        h.brick((x,side*10.3,0),(6.2,13,.94),black)
        for k in range(11):
            h.brick((x-2.77+.55*k,side*10.5,0),(.46,12.4,1.02),graphite)
        for k in range(4):
            h.brick((x,side*(6+k*3.4),0),(6.49,.19,1.21),titanium)
        h.rod((x,side*5,2),(x-3,side*14,.54),.17,blanket)
        h.rod((x,side*5,-2),(x-3,side*14,-.54),.17,blanket)
    h.rod((-42,side*17,0),(-20,side*17,0),.27,titanium)
    h.brick((-40.5,side*17,0),(.8,.47,.58),red)
    for j in range(7):
        x=3+j*4.74
        h.brick((x,0,side*6),(4.48,7.1,4.08),pick(machine),0,.37)
        for k in range(6):
            h.brick((x-1.67+k*.671,0,side*8.09),(.56,5.24,.31),pick(deck))
        for k in [-1,1]:
            h.rod((x-2.2,k*3.3,side*7.2),(x+2.2,k*3.3,side*7.2),.19,blanket)
    h.rod((1,3,side*7.89),(35,3,side*7.89),.19,amber)
for i in range(8):
    a=i*pi/4
    h.rod(polar(-47,9,a),polar(-32,4,a),.53,titanium)
    h.rod(polar(-48,9.7,a),polar(-55,12,a),.29,blanket)
    h.rod(polar(-50,11,a),polar(-50,13,a),.87,graphite)
# Engine raft. Petalled ablative shields expose deep concentric gas baffles.
h.axial(-55,-44,0,0,12.74,8.57,graphite,24)
h.panels(-53,-45,12.72,9.42,24)
for j in range(5):
    a=(j-.5)*tau/5
    _,y,z=polar(0,9.66,a)
    for xa,xb,ra,rb,c in [(-60,-54,4.7,4.6,graphite),(-61,-59.7,4.94,4.92,titanium),
                         (-64,-61,3.75,4.1,black),(-71,-64,4.83,3.13,graphite),(-71.3,-70.7,4.9,4.97,titanium),
                         (-71.45,-71,4.62,4.63,black),(-71.48,-71.45,3.84,3.84,drive),
                         (-71.53,-71.48,3.37,3.37,graphite),(-71.6,-71.55,2.93,2.93,drive)]:
        h.axial(xa,xb,y,z,ra,rb,c,40)
    for k in range(20):
        b=k*tau/20
        def off(x,d):return (x,y+d*cos(b),z+d*sin(b))
        h.rod(off(-70.72,4.8),off(-64,3.25),.172,pick(machine))
        h.rod(off(-64,3.28),off(-60.1,4.89),.163,titanium)
        h.brick(off(-57.42,4.5),(4.6,.78,1.32),pick(deck),b)
        if k%4==0:h.brick(off(-60,4.94),(.41,.27,.74),nav,b)
for a in [pi/2,-pi/2,0,pi]:
    for d in [-1,1]:
        h.rod(polar(-48,10,a+d*.28),polar(-24,6,a),.143,titanium)
for j in range(67):
    a=r()*tau;x=-52+r()*23
    h.brick(polar(x,5.8+r()*.92,a),(1.3+r()*4,.35+r()*1.4,1.07+r()),pick(machine),a,.27)
h.export()

wheel=Hull('centrifuge')
wheel.axial(-17.6,-5,0,0,6.6,6.6,black)
wheel.panels(-16,-7,7.1,7.1,24)
for j in range(12):
    a=tau*j/12
    if j%2==0:
        for x in [-14,-8]:
            wheel.rod(polar(x,6,a),polar(x,28,a),.55,graphite)
            wheel.rod(polar(x,7,a-.11),polar(x,27,a+.166),.181,ceramic)
            wheel.rod(polar(x,7,a+.11),polar(x,27,a-.166),.181,titanium)
        for i in range(7):
            y=7+i*3
            wheel.rod(polar(-14,y,a),polar(-8,y+2,a),.17,ceramic)
            wheel.rod(polar(-8,y,a),polar(-14,y+2,a),.13,graphite)
        wheel.brick(polar(-11,17,a),(4.9,9,1.59),graphite,a,.25)
        wheel.brick(polar(-11,19,a),(5.2,2,1.79),amber,a,.16)
    lo=a+.014;hi=a+tau/12-.014
    wheel.shell(-15.84,-6.16,30.8,30.8,lo,hi,5.58,graphite,8)
    wheel.shell(-13.5,-8.5,30.13,30.13,lo-.03,hi+.03,4.21,black,8)
    for x,d in [(-16,29),(-6.06,29),(-14,31.25),(-9,31.41)]:
        wheel.shell(x,x+.48,d,d,lo-.016,hi+.016,1.4,titanium,8)
    for k in range(8):
        b=lo+k*(hi-lo)/8
        for x in [-15.8,-12.9,-9.8]:
            wheel.shell(x,x+2.78,31.12,31.17,b,b+.058,.57,pick(deck) if k else amber,2)
        for x in [-16.18,-6.02]:
            wheel.shell(x,x+.31,29.91,29.91,b,b+.057,2.54,pick(deck),2)
            wheel.brick(polar(x+.16,26.59,b+.031),(.52,.33,.97),window if r()<.66 else graphite,b+.031)
        if k in [1,5]:
            wheel.brick(polar(-10,31.6,b),(3.3,.88,1.96),graphite,b,.18)
            wheel.brick(polar(-10,32.04,b),(1.22,.12,.66),nav if j%3 else red,b)
    wheel.shell(-15.8,-6.2,25.45,25.45,lo+.037,hi-.037,.44,titanium,8)
    for k in range(4):
        wheel.brick(polar(-16,30.35,lo+.055+.126*k),(.72,1.21,2.54),pick(machine),lo+.055+.126*k,.19)
wheel.export()

# Bow: broad asymmetric shoulders and a three-storey panoramic observation belt.
bow=Hull('bridge')
for x1,x2,d1,d2 in [(27,34,6,10),(34,40,10,12),(40,51,12,12.75),(51,57,12.75,12.1),
                     (57,63,12.1,9.46),(63,68,9.46,5.55),(68,70,5.55,3.47)]:
    bow.axial(x1,x2,0,0,d1-.28,d2-.28,graphite,36)
    bow.panels(x1,x2,d1,d2,32 if x1<63 else 24,deck if x1!=51 else machine)
for j in range(36):
    a=j*tau/36
    for x,d in [(36,11.31),(41,12.8),(50,13.15),(53,12.96),(56,12.51),(60,11.33),(64,9.09)]:
        bow.brick(polar(x,d-.28,a),(.44,.59,d*.156),pick(machine),a,.19)
    if j%3!=0:
        bow.brick(polar(45.5,12.61,a),(8.41,.67,1.76),pick(deck),a,.25)
        bow.brick(polar(45.7,13.02,a),(3.63,.35,1.53),pick(machine),a,.23)
        bow.brick(polar(43.3,13.08,a),(1.06,.28,1.51),amber if j%4==0 else graphite,a)
    for k in range(5):
        x=37.1+2.41*k+r()*.33
        bow.brick(polar(x,12.01+.115*(x-37),a+.066),(1.09+r()*.81,.26+r()*.31,.31+r()*.55),pick(machine),a)
    if j%4==0:
        bow.rod(polar(39,12.48,a),polar(51,13.05,a),.148,blanket)
        bow.brick(polar(48,13.38,a),(1.4,.29,.31),red,a)
for side in [-1,1]:
    for row in range(3):
        y=1.84+1.22*row
        bow.brick((54.41,y,side*(12.14-.28*row)),(15.83,1.54,3.58),graphite,0,.47)
        for k in range(14):
            x=47.64+k*1.061
            z=13.99-.28*row
            bow.brick((x,y,z*side),(.946,.798,.184),black,0,.16)
            bow.brick((x,y+.037,(z+.102)*side),(.816,.56,.056),window if r()>.22 else titanium,0,.19)
            bow.brick((x-.16,y+.047,(z+.16)*side),(.046,.61,.081),graphite)
            bow.brick((x,y-.514,(z+.115)*side),(.977,.179,.49),pick(deck))
        bow.brick((54.39,y+.496,(13.93-.28*row)*side),(15.77,.27,.913),titanium,0,.18)
    bow.brick((54.29,5.19,side*11.46),(16.57,.97,4.65),ceramic,0,.28)
    for k in range(17):
        x=46.61+k*.956
        bow.brick((x,5.69,side*11.79),(.891,.32,3.45),pick(deck))
        bow.brick((x,.36,side*13.32),(.85,1.11,1.72),pick(deck),0,.21)
        bow.rod((x,.32,14.25*side),(x,-1.48,13.22*side),.066,titanium)
    for y in [-2.3,-2.72,-3.14]:
        bow.rod((43.6,y,side*12.86),(58.16,y,side*12.62),.125,pick([blanket,titanium,graphite]))
    bow.rod((62,2,side*8.7),(77,2,side*8.7),.093,ceramic)
    bow.rod((48,8,side*7.5),(48,16.02,side*10),.21,graphite)
    bow.brick((48,16,side*10),(.54,.48,.52),red)
    for k in range(4):
        bow.rod((47+.53*k,11.2,side*4),(47+.53*k,14.54+4*r(),side*4),.079,titanium)
for i in range(7):bow.axial(69+i*.53,69.44+i*.53,0,0,3.56-i*.39,3.59-i*.39,pick(machine))
bow.rod((70,0,0),(81,0,0),.14,titanium)
bow.export()
bpy.ops.export_scene.gltf(filepath=str(here/'model.glb'),export_format='GLB',export_yup=True,
                          export_extras=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True)
