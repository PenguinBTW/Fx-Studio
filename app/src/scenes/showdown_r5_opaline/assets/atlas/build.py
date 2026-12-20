"""The goldsmith's atlas. Carved panes, bead settings, hand-shaped leading and hinged petals."""
from math import pi,tau,sin,cos,exp
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

HERE=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=Random(397)
r=rng.random
gold,lapis,cyan,mint,garnet,opal,obsidian,fire,rose=range(9)


class Design:
    def __init__(self,name):
        self.name=name
        self.v=[]
        self.f=[]
        self.color=[]
        self.smooth=[]

    def surface(self,grid,c,wrap=False,smooth=True):
        h,w=len(grid),len(grid[0])
        offset=len(self.v)
        seed=r()
        for j,row in enumerate(grid):
            for i,(x,y,z) in enumerate(row):
                self.v.append((x,-z,y))
                self.color.append((c/16,seed,j/(h-1),1.))
        for j in range(h-1):
            for i in range(w if wrap else w-1):
                a=offset+j*w+i
                b=offset+j*w+(i+1)%w
                self.f.append((a,b,b+w,a+w))
                self.smooth.append(smooth)

    def bead(self,pt,size,c,n=10,m=6,smooth=True):
        x,y,z=pt
        a,b,d=size if isinstance(size,tuple) else (size,size,size)
        grid=[]
        for j in range(m+1):
            v=pi*(.001+.998*j/m)
            grid.append([(x+a*cos(i*tau/n)*sin(v),y+b*sin(i*tau/n)*sin(v),z+d*cos(v)) for i in range(n)])
        self.surface(grid,c,True,smooth)

    def wire(self,points,w,c=gold,n=6):
        ref=Vector((0,0,1))
        grid=[]
        for i,p in enumerate(points):
            t=i/(len(points)-1)
            width=w(t) if callable(w) else w
            v=(Vector(points[min(len(points)-1,i+1)])-Vector(points[max(0,i-1)])).normalized()
            if abs(v.dot(ref))>.98:ref=Vector((1,0,0))
            A=v.cross(ref).normalized()
            B=v.cross(A)
            ref=B
            grid.append([Vector(p)+width*(A*cos(tau*k/n)+B*sin(tau*k/n)) for k in range(n)])
        self.surface(grid,c,True)

    def save(self):
        m=bpy.data.meshes.new(self.name)
        m.from_pydata(self.v,[],self.f)
        attr=m.color_attributes.new(name='gem',type='FLOAT_COLOR',domain='POINT')
        for j,c in enumerate(self.color):attr.data[j].color=c
        for j,q in enumerate(self.smooth):m.polygons[j].use_smooth=q
        o=bpy.data.objects.new(self.name,m)
        bpy.context.collection.objects.link(o)
        o['fx_part']=self.name


def curve(A,B,C,D,k):
    return Vector(A)*(1-k)**3+Vector(B)*(3*k*(1-k)**2)+Vector(C)*(3*k*k*(1-k))+Vector(D)*k**3


def circle(x,y,z,a,b,N=36):
    return [(x+a*cos(j*tau/N),y+b*sin(j*tau/N),z) for j in range(N+1)]


wing=Design('cloisonne')
# Radial ribs are individual Bezier paths, not a polar texture. Outer tips give the scalloped edge.
for lower,tips in enumerate([
    [(.34,1.064),(.842,1.48),(1.44,1.793),(2.19,2.008),(2.934,2.076),(2.856,1.756),
     (2.81,1.452),(2.73,1.091),(2.58,.718),(2.446,.364),(2.189,.078),(1.8,-.128),(1.26,-.253),(.52,-.186)],
    [(2.043,.006),(2.232,-.379),(2.11,-.74),(1.997,-1.017),(1.642,-1.341),(1.372,-1.64),
     (1.347,-2.127),(.961,-1.681),(.721,-1.58),(.452,-1.39),(.29,-1.033),(.142,-.63)]
]):
    def rib(i,k):
        x,y=tips[i]
        a=i/(len(tips)-1)
        root=(.063,-.076 if lower else .17)
        if lower:
            q=curve(root,(.43,.08-.44*a),(.63*x,y*.61+.21),(x,y),k)
        else:
            q=curve(root,(.41,.639-.62*a),(x*.56,y*.91+.17-.29*a),(x,y),k)
        return q

    def point(i,k,v):
        q=rib(i,k).lerp(rib(i+1,k),v)
        x,y=q
        scallop=1-(.083 if lower else .042)*sin(v*pi)*k**5
        return Vector((x*scallop,y*scallop,.046*sin(x*2.6+y)+.04*y*y-(.094 if lower else 0)))

    steps=[.014,.345,.622,.806,.935,1.]
    for i in range(len(tips)-1):
        for j,(a,b) in enumerate(zip(steps,steps[1:])):
            c=[lapis,cyan,mint,lapis,obsidian][j]
            if j in [1,2] and i%4==1:c=lapis if j==1 else cyan
            if i==0 or (not lower and i in [1,2,3]):c=[lapis,lapis,cyan,opal,obsidian][j]
            if lower and j==2:c=cyan if i%3 else garnet
            def pane(k,v):
                h=sin(k*pi)*sin(v*pi)
                q=point(i,a+(b-a)*k,v)
                q.z+=.031*h
                return q
            wing.surface([[pane(k/8,v/5) for v in range(6)] for k in range(9)],c)
            if j>0:
                wing.wire([point(i,a,v/8) for v in range(9)],.009 if j<4 else .013)
        wing.wire([point(i,k/23,0) for k in range(24)],lambda t:.019-.009*t)
        wing.wire([point(i,1,v/11) for v in range(12)],.022)
        wing.bead(point(i,1,0),.028,gold,8,4)
        for n in range(7):
            p=point(i,.957,n/7)
            p.z+=.016
            wing.bead(p,.009+sin(n*pi/7)*.006,opal,6,4)
        q=point(i,.871,.5);q.z+=.036
        wing.bead(q,(.052,.056,.028),gold,12,5)
        wing.bead(q+Vector((0,0,.023)),(.036,.04,.022),fire if i%3==0 else opal,10,5,False)
        for j in range(2):
            wing.wire([point(i,.61+.285*k/10,.49+(.48 if j else -.48)*sin(k*pi/10))+
                       Vector((0,0,.023)) for k in range(11)],.0056,gold,4)
    wing.wire([point(len(tips)-2,k/25,1) for k in range(26)],.017)


def cameo(x,y,z,a,b,c):
    wing.bead((x,y,z),(a,b,.064),obsidian,40,8)
    for k,f in enumerate([.99,.86,.67,.409]):
        wing.wire(circle(x,y,z+.035+k*.02,a*f,b*f),.017 if k!=2 else .008,gold,8)
    wing.bead((x,y,z+.048),(a*.824,b*.821,.079),c,32,9,False)
    wing.bead((x,y,z+.104),(a*.534,b*.526,.079),obsidian,24,7)
    wing.bead((x,y,z+.154),(a*.342,b*.361,.081),opal,14,6,False)
    for j in range(16):
        t=j*pi/8
        wing.bead((x+.885*a*cos(t),y+.885*b*sin(t),z+.073),.016,fire,6,4)


cameo(1.836,1.117,.173,.304,.342,garnet)
cameo(1.071,-.834,.048,.213,.236,cyan)
for j in range(4):
    p=[curve((.134,-.153,.055),(.745,-.346-j*.16,.124),(.516,-1.48,.22),(1.39+j*.13,-2.329+.16*j,.113),k/41)
       for k in range(42)]
    wing.wire(p,lambda v:.014-.008*v)
    wing.bead(p[-1],(.029,.076,.03),opal)
wing.save()

body=Design('diadem')
body.bead((0,.136,.016),(.16,.44,.176),obsidian,21,17)
body.bead((0,.5,.058),(.157,.151,.154),gold,24,16)
for j in range(10):
    y=-.126-j*.117
    w=.158-j*.011
    body.bead((0,y,0),(w,.105,w),lapis if j%2 else obsidian,18,8)
    body.bead((0,y-.025,0),(w+.006,.021,w+.006),gold,18,6)
    body.bead((0,y,w),.026-j*.0016,fire,8,4)
body.bead((0,-1.29,0),(.036,.118,.036),opal)
for side in [-1,1]:
    body.bead((.098*side,.528,.121),(.083,.097,.071),obsidian,20,12,False)
    body.bead((.104*side,.54,.172),(.037,.053,.046),cyan)
    p=[curve((side*.072,.599,.08),(side*.163,1.134,.26),(side*.775,1.277,.278),(side*.746,1.629,.139),i/49)
       for i in range(50)]
    body.wire(p,lambda v:.017-.009*v)
    body.bead(p[-1],(.026,.069,.036),fire)
    for i in range(8,46):
        L=.131*sin(pi*(i-8)/38)
        body.wire([p[i],p[i]+Vector((side*L,.057,-.02))],.0046,gold,4)
    for j in range(3):
        y=.35-j*.25
        body.wire([(side*.091,y,-.014),(side*.32,y+.174-j*.13,-.127),
                   (side*.39,y+.209-j*.21,-.358),(side*.52,y+.31-j*.27,-.43)],.015)
    for j in range(12):
        x=.094*sin(j*pi/12)
        body.bead((side*(x+.028),.4-.044*j,.121),(.041,.067,.058),gold,8,6)
body.bead((0,.199,.167),(.091,.237,.077),mint,12,9,False)
body.save()

# A fluted petal with roll at both edges, and a ridge of translucent material.
lily=Design('quartz')
def petal(u,v):
    w=sin(pi*u)**.68*(.74+.21*u)
    return (v*w,.37*u+.47*u**4+.23*v*v*w+.035*sin(19*v)*w,3.91*u)
lily.surface([[petal(i/28,j/8-1) for j in range(17)] for i in range(29)],rose)
lily.save()
centre=Design('stamens')
centre.bead((0,.2,0),(.67,.26,.67),gold,24,11)
for j in range(157):
    a=j*2.399963
    d=(j/157)**.5
    start=(d*.61*cos(a),.17,d*.61*sin(a))
    end=(d*.966*cos(a),.41+.484*r(),d*.966*sin(a))
    centre.wire([start,end],.014,gold,4)
    centre.bead(end,(.037,.071,.036),fire if j%3 else opal,7,4)
centre.save()
bpy.ops.export_scene.gltf(filepath=str(HERE/'model.glb'),export_format='GLB',export_yup=True,
                          export_extras=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True)
