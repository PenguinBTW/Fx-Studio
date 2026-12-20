"""The Bellamy Special and the dockside. X across, Y up, +Z forward, metres."""
from pathlib import Path
from math import sin,cos,pi,tau,copysign
import random
import sys

import bpy
from mathutils import Vector

HERE=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
R=random.Random(9320)
# The index in red is a pigment, not the final colour. The gouache pass mixes the inks.
BLACK,CHERRY,CHROME,TYRE,ENAMEL,GLASS,BEAM,TAIL,STONE,LAMP,MORTAR,LETTER=range(12)


def signed(x,p):
    return copysign(abs(x)**p,x)


class Model:
    def __init__(self,name,p=(0,0,0)):
        self.name=name
        self.p=p
        self.verts=[]
        self.faces=[]
        self.paint=[]
        self.smooth=[]

    def mesh(self,vs,fs,c,soft=False):
        k=len(self.verts)
        self.verts.extend(vs)
        self.faces.extend([tuple(i+k for i in f) for f in fs])
        self.paint.extend([(c/16,R.uniform(.26,.93),.5,1)]*len(vs))
        self.smooth.extend([soft]*len(fs))

    def grid(self,rows,c,soft=True,cap=True):
        vs=sum(rows,[])
        n=len(rows[0])
        fs=[]
        for r in range(len(rows)-1):
            for j in range(n):
                i=n*r+j
                b=n*r+(j+1)%n
                fs.append((i,b,b+n,i+n))
        if cap:fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
        self.mesh(vs,fs,c,soft)

    def loft(self,x,sections,c,p=.74,n=28):
        self.grid([[(x+w*signed(cos(tau*j/n),p),y+h*signed(sin(tau*j/n),p),z) for j in range(n)] for z,y,w,h in sections],c)

    def box(self,p,size,c,roll=0,yaw=0):
        vs=[]
        for k in [-.5,.5]:
            row=[]
            for i,j in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]:
                x,y,z=i*size[0],j*size[1],k*size[2]
                x,y=cos(roll)*x-sin(roll)*y,sin(roll)*x+cos(roll)*y
                row.append((p[0]+x*cos(yaw)+z*sin(yaw),p[1]+y,p[2]+z*cos(yaw)-x*sin(yaw)))
            vs.append(row)
        self.grid(vs,c,False)

    def pipe(self,path,r,c,n=9):
        rows=[]
        ref=Vector((0,1,0))
        for j,v in enumerate(path):
            axis=(Vector(path[min(j+1,len(path)-1)])-Vector(path[max(j-1,0)])).normalized()
            if abs(axis.dot(ref))>.96:ref=Vector((1,0,0))
            a=axis.cross(ref).normalized()
            b=axis.cross(a)
            ref=b
            rows.append([tuple(Vector(v)+r*(a*cos(tau*i/n)+b*sin(tau*i/n))) for i in range(n)])
        self.grid(rows,c)

    def rod(self,p,q,r,c,n=9):
        self.pipe([p,q],r,c,n)

    def ring(self,p,r,h,c,side=False,n=44):
        self.pipe([(p[0]+(0 if side else r*cos(tau*j/n)),p[1]+r*sin(tau*j/n),
                    p[2]+(r*cos(tau*j/n) if side else 0)) for j in range(n+1)],h,c,7)

    def bake(self):
        m=bpy.data.meshes.new(self.name)
        x,y,z=self.p
        m.from_pydata([(a-x,z-c,b-y) for a,b,c in self.verts],[],self.faces)
        col=m.color_attributes.new(name='ink',type='FLOAT_COLOR',domain='POINT')
        for i,c in enumerate(self.paint):col.data[i].color=c
        for i,v in enumerate(self.smooth):m.polygons[i].use_smooth=v
        o=bpy.data.objects.new(self.name,m)
        bpy.context.collection.objects.link(o)
        o.location=(x,-z,y)
        o['fx_part']=self.name
        print(self.name,len(self.faces))


car=Model('Bellamy')
car.loft(0,[(-3.18,.75,.23,.18),(-2.88,.75,.68,.33),(-2.24,.82,.95,.45),(-1.25,.85,1,.55),
            (-.36,.78,1.01,.49),(.49,.81,.92,.46),(1.2,.82,.71,.45),(2.41,.79,.62,.45),
            (2.94,.76,.48,.44),(3.06,.7,.33,.32)],CHERRY,.61)
car.loft(0,[(-2.35,1.21,.47,.09),(-1.62,1.39,.73,.32),(-1.06,1.49,.82,.41),
            (-.54,1.51,.83,.41),(-.17,1.44,.79,.356),(.51,1.266,.71,.063)],GLASS,.69)
car.loft(0,[(-1.95,1.51,.64,.048),(-1.62,1.68,.75,.072),(-1.1,1.85,.76,.089),(-.55,1.88,.717,.078),
            (-.31,1.83,.679,.033)],CHERRY)
car.pipe([(0,1.285,.49),(0,1.82,-.24),(0,1.918,-.57)],.026,CHROME)
car.pipe([(0,1.266,.39),(0,1.295,1.28),(0,1.264,2.36),(0,1.207,2.94)],.025,CHROME)
car.loft(0,[(2.84,.75,.456,.43),(3.09,.75,.414,.39),(3.14,.69,.337,.31)],BLACK,.67)
for j in range(17):
    x=(j-8)*.046
    h=.414-.201*(abs(j-8)/8)**3
    car.rod((x,.72-h*.85,3.166-abs(x)*.035),(x,.72+h,3.171-abs(x)*.018),.013,ENAMEL,8)
for side in [-1,1]:
    x=side*1.093
    car.pipe([(.32*side,.37,3.118),(.418*side,.62,3.11),(.409*side,.931,3.093),(.31*side,1.134,3.03),(0,1.17,3.08)],.032,CHROME)
    car.pipe([(.43*side,1.022,2.96),(.64*side,1.091,2.23),(.73*side,1.177,1.26),(.94*side,1.19,.34),
              (1.02*side,1.12,-.84),(.89*side,1.17,-2.36),(.21*side,.92,-3.13)],.022,CHROME)
    car.pipe([(.68*side,1.297,.468),(.751*side,1.747,-.23),(.771*side,1.83,-.58),(.79*side,1.796,-1.16),
              (.701*side,1.567,-1.76),(.65*side,1.279,-2.13)],.044,CHERRY)
    car.rod((.834*side,1.182,-1.04),(.785*side,1.853,-1.08),.047,CHROME)
    car.rod((.817*side,1.235,-1.73),(.794*side,1.229,.326),.027,CHROME)
    car.rod((.99*side,1.07,-.765),(.987*side,1.08,-.456),.035,CHROME)
    car.rod((.83*side,1.21,.27),(1.13*side,1.49,.34),.019,CHROME)
    car.loft(1.153*side,[(.27,1.51,.136,.081),(.36,1.51,.164,.114),(.48,1.51,.06,.058)],CHROME)
    # Separate crescent mudguards. The opening is cut by the arch profile.
    for front,z0 in [(True,1.86),(False,-1.87)]:
        sections=[]
        for j in range(43):
            u=-1+j/21
            z=z0+u*1.12
            upper=1.295-.64*abs(u)**3
            lower=.549+(.622**2-(z-z0)**2)**.5 if abs(z-z0)<.62 else .389
            if not front:upper+=.22*(1-u)*.44
            sections.append((z,(upper+lower)/2,.397-.116*u*u,(upper-lower)/2))
        car.loft(x,sections,CHERRY,.55,20)
        car.pipe([(x+side*.358,.555+.626*sin(pi*j/40),z0+.626*cos(pi*j/40)) for j in range(41)],.017,CHROME)
        for a in [-1,1]:
            car.rod((x+side*.33,.48,z0+a*.68),(x+side*.27,.508,z0+a*1.04),.034,CHROME)
        hub=Model(('front' if front else 'rear')+('R' if side>0 else 'L'),(x,.565,z0))
        hub.rod((x-.258,.565,z0),(x+.258,.565,z0),.54,TYRE,52)
        hub.ring((x+side*.155,.565,z0),.461,.104,TYRE,True,64)
        for d,r,c in [(.261,.46,ENAMEL),(.268,.363,BLACK),(.281,.323,CHROME),(.289,.29,BLACK),(.32,.13,CHROME),(.345,.088,CHERRY)]:
            hub.rod((x+side*(d-.061),.565,z0),(x+side*d,.565,z0),r,c,44)
        for j in range(26):
            a=j*tau/26
            hub.rod((x+side*.32,.565+.097*sin(a),z0+.097*cos(a)),(x+side*.296,.565+.292*sin(a+.27),z0+.292*cos(a+.27)),.011,CHROME,5)
            hub.box((x+side*.204,.565+.46*sin(a),z0+.46*cos(a)),(.045,.061,.038),TYRE)
        hub.bake()
    car.loft(x,[(2.15,1.079,.227,.219),(2.54,1.091,.303,.31),(2.83,1.077,.262,.266)],CHERRY)
    car.rod((x,1.07,2.792),(x,1.07,2.855),.236,BLACK,36)
    car.ring((x,1.07,2.852),.246,.027,CHROME)
    car.rod((x,1.07,2.841),(x,1.07,2.889),.201,BEAM,40)
    for k in [-1,0,1]:car.box((x,1.07+.074*k,2.895),(.392,.017,.015),BLACK)
    car.loft(.86*x,[(-3.08,1.36,.022,.33),(-2.74,1.179,.105,.361),(-2.15,1.209,.12,.24),(-1.7,1.16,.13,.12)],CHERRY)
    car.rod((.86*x,1.68,-3.09),(.86*x,1.318,-1.87),.023,CHROME)
    car.box((x,.751,-3.012),(.496,.38,.108),BLACK)
    for j in range(4):car.box((x,.628+j*.085,-3.081),(.406,.051,.039),TAIL)
    car.box((x,.357,0),(.48,.138,2.56),BLACK)
    for j in range(3):
        car.rod((1.285*side,.312+j*.059,-1.07),(1.285*side,.312+j*.059,1.08),.03,CHROME)
        car.rod((side*(.68+.199*j),.34,-3.14),(side*(.68+.199*j),.34,-2.67),.088,CHROME,14)
        car.rod((side*(.68+.199*j),.34,-3.153),(side*(.68+.199*j),.34,-3.1),.065,BLACK,14)
    for j in range(11):
        car.box((side*(.812-j*.015),.996,.643+.076*j),(.058,.246,.041),BLACK)
    car.pipe([(0,.36,3.234),(.85*side,.33,3.14),(1.37*side,.4,2.982),(1.415*side,.454,2.73)],.061,CHROME)
    car.pipe([(0,.408,-3.26),(.94*side,.405,-3.18),(1.344*side,.423,-3.04)],.049,CHROME)
# Bonnet mascot, long ears and outstretched paws.
car.loft(0,[(2.08,1.286,.035,.026),(2.41,1.276,.109,.07),(2.72,1.26,.042,.038)],CHROME)
car.loft(0,[(2.22,1.463,.04,.038),(2.284,1.493,.094,.105),(2.413,1.486,.078,.078),
            (2.539,1.541,.071,.062),(2.596,1.59,.083,.073),(2.71,1.573,.018,.01)],CHROME,.93,10)
for side in [-1,1]:
    car.loft(.038*side,[(2.219-side*.093,1.81+side*.055,.004,.01),(2.329,1.792+side*.046,.026,.035),(2.538,1.633,.02,.038),(2.577,1.61,.017,.012)],CHROME,.86,8)
    car.rod((.077*side,1.586,2.609),(.082*side,1.586,2.62),.014,TAIL)
    car.pipe([(.044*side,1.479,2.35),(.079*side,1.39,2.39),(.059*side,1.296,2.22)],.029,CHROME)
    car.pipe([(.043*side,1.516,2.483),(.067*side,1.449,2.532),(.056*side,1.425,2.722)],.018,CHROME)
car.bake()
exec((HERE/'avenue.py').read_text())
bpy.ops.export_scene.gltf(filepath=str(HERE/'model.glb'),export_format='GLB',export_yup=True,export_extras=True,
                          export_vertex_color='ACTIVE',export_all_vertex_colors=True)
