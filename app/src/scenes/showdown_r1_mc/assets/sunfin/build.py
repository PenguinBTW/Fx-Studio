"""Sunfin, a calico comet carp. Author directly in pixel units; +Z is the nose."""
import bpy
import math
import random
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
rand = random.Random(433)
cream, white, amber, coral, scarlet, vermilion, ink, honey = (
    'ffe3ad','fff9e7','ffae31','ff6224','e02718','f63f0d','201934','ffce45')
faces = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
points = [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]


class Part:
    def __init__(self, name, pivot=(0,0,0)):
        self.name, self.pivot = name, pivot
        self.verts, self.polys, self.colors = [], [], []

    def box(self,x,y,z,w,h,d,c):
        base = len(self.verts)
        px,py,pz = self.pivot
        for a,b,r in points:
            self.verts.append(((x-px+w*a/2)/8,-(z-pz+d*r/2)/8,(y-py+h*b/2)/8))
        self.polys.extend([tuple(base+i for i in f) for f in faces])
        self.colors.extend([tuple((i/255)**2.2 for i in bytes.fromhex(c))+(1,)]*8)

    def bake(self):
        m = bpy.data.meshes.new(self.name)
        m.from_pydata(self.verts,[],self.polys)
        colors = m.color_attributes.new(name="Col", type='FLOAT_COLOR', domain='POINT')
        for i,c in enumerate(self.colors):
            colors.data[i].color = c
        o = bpy.data.objects.new(self.name,m)
        bpy.context.collection.objects.link(o)
        x,y,z = self.pivot
        o.location = (x/8,-z/8,y/8)
        o['fx_part'] = self.name


body = Part('brocade')
for z in range(-17,17):
    r = 1.1+6.25*max(0,1-((z-2)/15.9)**2)**.48
    if z < -10:
        r = max(1.76,5.1+(z+10)*.57)
    for y in range(-8,8):
        if abs(y+.5)>r:
            continue
        w = max(1,round(.86*math.sqrt(r*r-(y+.5)**2)))
        if -4<=z<=5 and y==6:
            w = max(w,3)
        if -4<=z<=5 and y>6:
            continue
        patch = math.sin(.45*z+y*.4)+math.cos(y*.65-z*.16)
        red = (z-11)**2+(y-5)**2<18 or (z<8 and patch>.22 and y>=-4)
        c = rand.choice([coral,vermilion,vermilion,scarlet]) if red else rand.choice([white,white,cream])
        if z<-12 or y<-5:
            c = amber if z<-12 else cream
        body.box(0,y+.5,z,2*w,1,1,c)
        if y>=-4 and y<=4 and z<7 and (z+y*2)%5==0:
            for s in [-1,1]:
                body.box(s*(w+.012),y+.53,z,.04,.59,.84,honey if red else 'ffcb84')
for s in [-1,1]:
    for w,h,c,dx in [(4.1,4.3,scarlet,0),(3.8,3.7,honey,.25),(2.98,3.1,ink,.55)]:
        body.box(s*(4.59+dx),1,12,1.47,h,w,c)
    body.box(s*5.96,1.8,12.7,.23,1.22,1.19,white)
    body.box(s*5.39,1.8,13.68,.95,1.19,.2,white)
    body.box(s*2,1.2,16.49,1,.6,.25,scarlet)
    for a in range(9):
        body.box(s*(2.3+a*.72),-1.6-a*.44+.055*a*a,16-.09*a*a,.89,.5,1.4,amber)
body.box(0,-1.2,16.45,5,.84,1.1,coral)
body.box(0,-2.05,16.28,4,.84,1.25,scarlet)
for j in range(9):
    h = max(1,5-.14*(j-3)**2)
    body.box(0,5.1+(h-2)*.44-j*.46,-6-j,1.6,h,1.04,amber if j<2 else coral)
body.bake()

for s,side in [(-1,'port'),(1,'starboard')]:
    tail = Part('tail'+side,(0,0,-15))
    for j in range(17):
        y = s*(.6+j*.46)
        h = 1+5.7*math.sin(math.pi*j/17)**.72
        for b,c in enumerate([scarlet,coral,amber,cream]):
            tail.box(0,y+s*(b-1.5)*h/4,-16-j,2.1-j*.069,h/4,1,c)
    tail.bake()
    fin = Part('fin'+side,(4*s,-1,6))
    for j in range(10):
        l = 2+7*math.sin(j*.31)
        fin.box((5+j)*s,-1-j*.41,5-j*.69,1,1.1,l,amber if j<4 else coral)
        fin.box((5+j)*s,-1-j*.41,5-j*.69-l/2,1,1,1.1,cream)
    fin.bake()
    wing = Part('wing'+side,(4*s,2,1))
    # Outer primaries sweep aft. Inlaid orange and gold coverts form a second chevron.
    for j in range(13):
        length = 20+14*math.sin(.24*j+.46)-.77*j
        for u in range(round(length)):
            t = u/length
            y = 2+10*t-5*t*t-1.3*math.sin(t*6)+.17*j
            z = 6-j*.92-(.14+j*.047)*u+4*math.sin(t*3.14)
            width = (2.6+j*.11)*(1-.81*t**6)
            c = (amber if j<2 else vermilion) if t<.37 else (white if j%3 else cream)
            if t>.89:
                c = honey
            wing.box(s*(4+u),y,z,1.02,1.32,width,c)
            if t<.65:
                wing.box(s*(4+u),y+.76,z+.09,1.02,.64,width*.74,honey if j%2 else cream)
    wing.bake()

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_name("model.glb")),export_format='GLB',
                          export_yup=True,export_extras=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True)
