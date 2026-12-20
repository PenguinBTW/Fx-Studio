"""Cloud gouache plate. Build individual cumulus towers as overlapping scalloped brush masks."""
from pathlib import Path
import math
import random

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

W,H = 3584,2016
out = Path(__file__).resolve().parent
r = random.Random(99663)
u = r.uniform
R = np.random.default_rng(932)
Y,X = np.mgrid[:H,:W].astype('f')
x,y = X/W,Y/H
clip = lambda x:np.clip(x,0,1)


def field(w,h):
    return np.asarray(Image.fromarray(R.normal(size=(h,w)).astype('f')).resize((W,H),Image.Resampling.BICUBIC))


def colors(a,b,f):
    a,b=np.asarray(a,'f'),np.asarray(b,'f')
    return a+(b-a)*clip(f)[...,None]


def billow():
    return sum(field(2**i,2**(i-1))*(.58**(i-5)) for i in range(5,12))


fx,fy=billow(),billow()
bristle=field(230,930)+field(540,1600)*.49
t=clip(y*1.48)
sky=colors([13,29,99],[13,158,237],t*1.72)
sky=colors(sky,[255,238,195],t**3)
sky+=((fx+bristle*.32)*2.3)[...,None]
sun=np.exp(-((x-.744)**2*6+(y-.47)**2*2.3))
sky+=sun[...,None]**4*np.array([81,31,8],'f')
wisps=field(15,170)+.38*field(81,510)+.17*bristle
sky=colors(sky,[222,244,255],clip((wisps-.69)*.21)*clip(.65-y))
for layer in range(4):
    mask=Image.new('L',(W,H))
    d=ImageDraw.Draw(mask)
    banks=[
        [(.064,.28,.28,.23),(.29,.56,.19,.17),(.92,.23,.25,.25),(.615,.55,.18,.13)],
        [(.14,.44,.185,.21),(.26,.51,.14,.103),(.849,.421,.16,.26),(.68,.615,.1,.13)],
        [(.17,.61,.23,.12),(.46,.648,.22,.07),(.98,.558,.235,.126)],
        [(.1,.67,.16,.075),(.442,.691,.4,.04),(.76,.652,.34,.049)]
    ][layer]
    for cx,cy,w,h in banks:
        for j in range(170):
            a=u(-1,1)
            b=u(.0,1.1)
            px=cx+w*a
            py=cy+h*(a*a+b-.52)
            rad=h*H*u(.08,.36)*(1.4-abs(a)*.61)
            for k in range(6):
                t=u(0,math.tau)
                q=rad*(.42 if k else 1.)
                f=px*W+(math.cos(t)*rad*.84 if k else 0)
                g=py*H+(math.sin(t)*rad*.78 if k else 0)
                d.ellipse((f-q,g-q*.94,f+q,g+q),fill=r.randint(170,255))
    m=np.asarray(mask,'f')/255
    m=gaussian_filter(m,3)
    top=map_coordinates(m,[Y+fy*16+bristle*.88,X+fx*16],order=1,mode='nearest')
    def shift(s):
        return map_coordinates(top,[Y-s,X+(W*.72-X)*.0014*s],order=1,mode='nearest')
    edge=clip((top-shift(9))*2.8)
    big=clip((top-shift(65))*2.4)
    form=clip(.38*top+.14*fx+.28*big+.6*edge+.065*bristle+.25*(1-y)+.14*sun)
    shadow=colors([61,91,179],[170,156,202],clip(y*1.55+sun*.4-.29))
    warm=colors([231,247,255],[255,222,178],sun**2)
    body=colors(shadow,warm,form*.68+np.floor(form*5)*.064)
    body=colors(body,[255,252,228],edge*.63+big*.22+form**9*.46)
    body+=bristle[...,None]*2.3
    sky=colors(sky,body,clip(top*3.5)*clip((.745-y)*25))

# Cloud streaks and seams of sunlight. No stock imagery, including the texture of the paint.
glints=Image.new('RGBA',(W,H))
d=ImageDraw.Draw(glints)
for j in range(7600):
    px=u(0,W); py=u(.09,.713)*H
    if sky[int(py),int(px),0]<154 and j>280:continue
    l=r.expovariate(1/29)+2; h=u(.5,3.8)
    d.polygon([(px,py),(px+l*.32,py-h),(px+l,py+h*.14),(px+l*.23,py+h)],fill=r.choice([(255,249,210,76),(255,255,255,72),(68,95,166,26)]))
plate=Image.fromarray(np.clip(sky,0,255).astype('uint8')).convert('RGBA')
plate.alpha_composite(glints)
draw=ImageDraw.Draw(plate)
for layer in range(5):
    a=np.arange(W)
    n=sum(np.interp(a,np.linspace(0,W,2**j),R.normal(size=2**j))*2**(-.74*(j-3)) for j in range(3,12))
    heights=(.683+.02*layer-.069*abs(a/W-.64)*1.7+.014*n)*H
    col=[(170,165,205),(125,137,187),(97,112,169),(65,84,143),(51,65,119)][layer]
    draw.polygon([(0,H),*zip(a,heights.astype('int')),(W,H)],fill=col)
    for j in range(290):
        k=r.randrange(W); l=r.randrange(3,51)
        draw.polygon([(k,heights[k]),(k+l,heights[k]+.53*l),(k+1,heights[k]+4)],
                     fill=tuple(v+17 for v in col))
plate.convert('RGB').save(out/'thunderhead.jpg',quality=97,subsampling=0)
plate.resize((1152,648)).convert('RGB').save(out.parents[3]/'.fx/captures/showdown_r2_anime/sky.jpg',quality=95)
