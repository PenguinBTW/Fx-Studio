"""Iro: registration-pin rig with hand-cut cel meshes, brush contours and painted shadow shapes."""
from pathlib import Path
import math
import random
import re
import sys

import bpy

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
bpy.ops.wm.read_factory_settings(use_empty=True)
ink='130f28'
navy='1c203f'
shadow='444369'
ivory='fffcdf'
ice='c2d5e5'
blue='747ca9'
red='ef233d'
wine='99183d'
hot='ff7953'
gold='ffbd3f'
skin='ffddbf'
rose='e98b82'
white='ffffff'
sin,cos,tau=math.sin,math.cos,math.tau
rand=random.Random(8792)
parts={}


def path(spec):
    if not isinstance(spec,str):
        return spec
    it=iter(re.findall(r'[QC]|-?\d+(?:\.\d+)?',spec))
    p=[]
    for token in it:
        if token not in ['Q','C']:
            p.append((float(token),float(next(it))))
        else:
            a,b=p[-1]
            c,d,e,f=[float(next(it)) for _ in range(4)]
            if token=='C':
                g,h=float(next(it)),float(next(it))
            for j in range(1,17):
                t=j/16
                v=1-t
                if token=='Q':
                    p.append((v*v*a+2*v*t*c+t*t*e,v*v*b+2*v*t*d+t*t*f))
                else:
                    p.append((v**3*a+3*v*v*t*c+3*v*t*t*e+t**3*g,v**3*b+3*v*v*t*d+3*v*t*t*f+t**3*h))
    return p


class Cel:
    def __init__(self,name,x,y,z,parent=None):
        self.name=name
        self.reg=(x,y,z)
        self.parent=parent
        self.xyz=[]
        self.colors=[]
        self.faces=[]
        self.uv=[]
        self.sheet=0
        parts[name]=self

    def add(self,col,points,triangles):
        x,y,z=self.reg
        xmin,xmax=min(a for a,b in points),max(a for a,b in points)
        ymin,ymax=min(b for a,b in points),max(b for a,b in points)
        b0=len(self.xyz)
        self.sheet+=1
        for px,py in points:
            self.xyz.append(((px-x)*.01,-self.sheet*.000065,(y-py)*.01))
            self.colors.append(tuple((v/255)**2.2 for v in bytes.fromhex(col))+(1,))
            self.uv.append(((px-xmin)/max(.01,xmax-xmin),1-(py-ymin)/max(.01,ymax-ymin)))
        self.faces.extend([tuple(b0+i for i in t) for t in triangles])

    def line(self,spec,w=2,c=ink,closed=False):
        p=path(spec)
        pts=[]
        n=len(p)
        for j,(a,b) in enumerate(p):
            x0,y0=p[j-1 if closed else max(0,j-1)]
            x1,y1=p[(j+1)%n if closed else min(n-1,j+1)]
            dx,dy=x1-x0,y1-y0
            k=w*(.48+.16*sin(j*.26) if closed else .068+.59*sin(math.pi*j/(n-1))**.53)/max(.001,math.hypot(dx,dy))
            pts.extend([(a-k*dy,b+k*dx),(a+k*dy,b-k*dx)])
        self.add(c,pts,[(i,i+1,(i+3)%(2*n),(i+2)%(2*n)) for i in range(0,2*n-(0 if closed else 2),2)])

    def fill(self,c,spec,w=0):
        p=path(spec)
        if p[-1]==p[0]:
            p=p[:-1]
        self.add(c,p,[tuple(range(len(p)))])
        if w:self.line(p,w,ink,True)

    def oval(self,c,x,y,a,b,w=0):
        self.fill(c,[(x+a*cos(i*tau/56),y+b*sin(i*tau/56)) for i in range(56)],w)

    def bake(self):
        m=bpy.data.meshes.new(self.name)
        m.from_pydata(self.xyz,[],self.faces)
        attr=m.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
        for i,c in enumerate(self.colors):
            attr.data[i].color=c
        uv=m.uv_layers.new(name='Bend')
        for loop in m.loops:
            uv.data[loop.index].uv=self.uv[loop.vertex_index]
        obj=bpy.data.objects.new(self.name,m)
        bpy.context.collection.objects.link(obj)
        self.obj=obj
        if self.parent:obj.parent=self.parent.obj
        a,b,c=self.parent.reg if self.parent else (460,570,0)
        x,y,z=self.reg
        obj.location=((x-a)/100,(c-z)*.008,(b-y)/100)
        obj['fx_part']=self.name


def costume():
    # Indigo split trousers over tabi. Knees, ankles, shoulders, elbows and wrists have their own pins.
    for n,x,z in [('far',483,-7),('near',436,-3)]:
        thigh=Cel(n+'Thigh',x,562,z)
        leg=Cel(n+'Calf',x,762,z+1,thigh)
        shoe=Cel(n+'Shoe',x,948,z+2,leg)
        def q(a,b):
            a.fill(navy if n=='near' else '19172e',[(x+i,b+j) for i,j in path(
                '-51 -17 -24 -56 33 -49 51 -5 42 72 56 104 31 94 43 148 24 211 -24 217 -42 161 -60 158 -51 127 -66 136 -57 72')],4)
            a.fill(shadow,[(x+i,b+j) for i,j in path('37 6 42 43 19 127 31 153 9 197 -10 201 13 156 -23 103 0 112 -18 19 8 73')])
            a.fill('333355',[(x+i,b+j) for i,j in path('-46 63 -18 118 -41 96 -40 146 -54 120')])
            a.line([(x+43,b-12),(x+40,b+71),(x+28,b+96)],3,gold)
        q(thigh,562)
        def rel(c,cel,d,w=0):
            cel.fill(c,[(x+i,j) for i,j in path(d)],w)
        rel(ink,leg,'-29 754 0 728 31 753 32 814 20 901 23 952 -20 952 -17 921 -33 823',3)
        rel(shadow,leg,'4 766 28 763 22 849 8 888 -5 850 8 811')
        for j in range(6):
            leg.line([(x-20,879+j*10),(x+2,874+j*10),(x+22,868+j*10)],7,blue)
        rel(navy,shoe,'-23 929 21 931 29 949 72 966 Q 85 971 82 988 20 993 -23 988 -26 971',4)
        rel(ice,shoe,'-24 978 20 984 83 977 82 988 13 994 -24 987',2)
        rel(red,shoe,'-24 931 21 931 25 946 -26 953')
        rel(gold,shoe,'-7 934 4 939 -3 947 -14 941')
    body=Cel('coat',460,562,0)
    f=body.fill
    f(navy,'406 525 515 524 545 602 523 635 391 611 394 548',4)
    f(ice,'427 266 494 263 Q 535 281 539 326 572 380 550 415 529 432 522 469 541 486 516 506 526 541 375 553 398 506 381 489 400 484 382 432 369 343 394 299',4)
    f(ivory,'439 271 490 267 Q 526 275 537 326 568 381 545 414 500 436 501 468 515 504 466 492 428 456 477 476 432 372')
    f(blue,'401 337 429 377 422 430 488 491 426 469 392 480 380 424')
    f('9287ac','548 407 524 448 516 466 480 450 519 452 458 414 506 429')
    f(navy,'492 266 513 275 542 326 552 345 532 346 498 298',2)
    for j in range(3):body.oval(gold,543-j*4,364+j*23,4,5,1.8)
    f(wine,'384 483 Q 463 503 531 477 523 555 392 555',4)
    f(red,'388 489 Q 456 512 529 486 525 510 427 518 390 506')
    f(navy,'380 519 525 510 533 539 383 551',3)
    f(gold,'488 510 523 507 529 538 492 541',3)
    f(ink,'495 516 518 514 521 531 497 534')
    f(ivory,'386 539 472 544 424 641 304 686 346 637 310 645 368 573',4)
    f(blue,'391 564 431 552 343 645 363 611')
    f(rose,'434 226 499 216 496 273 451 286 431 271',3)
    f(red,'393 256 413 232 470 256 525 242 514 284 471 308 403 282 418 272',4)
    f(wine,'408 253 470 276 520 250 508 277 470 304 416 277 461 288')
    body.line('414 248 Q 448 269 485 263',4,hot)
    for n,x,z in [('far',495,-10),('near',442,6)]:
        arm=Cel(n+'Arm',x,326,z,body)
        wrist=Cel(n+'Wrist',x,477,z+1,arm)
        hand=Cel(n+'Hand',x,618,z+2,wrist)
        rel(ice,arm,'-53 329 Q -56 281 -5 285 Q 46 286 49 347 40 382 62 426 46 439 57 456 38 502 -39 510 -58 469 -46 457 -65 432 -50 405 -61 367',4)
        rel(ivory,arm,'-39 314 Q -8 268 36 312 43 357 19 381 52 427 21 411 47 444 20 461 -26 441 -10 437 -40 396 -14 410 -37 361')
        rel(blue,arm,'-53 341 -30 378 -18 426 26 463 -9 456 -32 481 2 485 -34 499 -53 471 -38 451 -61 429 -47 398')
        rel(navy,arm,'-45 315 -11 295 26 321 -10 358',2)
        rel(gold,arm,'-34 317 -11 302 15 321 -12 343')
        rel(navy,arm,'-24 317 -11 309 7 321 -12 334')
        rel(navy,wrist,'-33 453 34 456 30 513 16 616 -20 623 -33 531',3)
        rel(shadow,wrist,'10 484 28 480 14 602 1 597 -8 512')
        rel(red,wrist,'-36 473 35 459 33 493 -33 503',3)
        for j in range(4):wrist.line([(x-22,556+j*15),(x+11,544+j*15),(x+23,540+j*15)],5,blue)
        rel(gold,wrist,'-23 600 20 596 22 612 -22 619',2)
        rel(skin,hand,'-18 610 16 605 22 631 39 657 Q 40 665 31 659 19 651 17 679 8 705 3 704 5 681 -3 708 -10 709 -7 678 -15 703 -20 701 -17 667 -24 691 -30 688 -27 647',2.6)
        rel(rose,hand,'-18 613 -7 611 -8 635 11 653 -13 649 -21 678 -26 686 -24 645')
    return body


coat=costume()
exec((HERE/'portrait.py').read_text())
for layer in parts.values():
    layer.bake()
bpy.ops.export_scene.gltf(filepath=str(HERE/'model.glb'),export_format='GLB',export_yup=True,export_extras=True,
                          export_vertex_color='ACTIVE',export_all_vertex_colors=True)
