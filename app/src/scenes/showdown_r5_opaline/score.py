from pathlib import Path
import sys

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[3]/'scripts/showdown'))
from sound import Desk, PI, exp, sin, hz, osc, env, time, np, rand, noise, band

m=Desk(15)
b=.625
T=m.t


def choir(a,d,ch,v):
    t=time(d)
    for n in ch:
        for p in [-.69,.69]:
            f=hz(n)*(1+.0021*p+.003*sin(29*t+p)+.002*sin(6*t+n))
            ph=np.cumsum(f)*2*PI/48000
            x=sum(sin(ph*k+.32*sin(7*t))*k**-1.3 for k in range(1,14))
            tone=.37*x+.68*band(x,470,830)+.53*band(x,1120,1660)+noise(t,470,1900)*.017
            m.put(a,tone*env(t,.48,.76)*(.72+.28*sin(t*2.76)),v,p,.73)


def harp(a,n,v,p=0):
    t=time(1.59)
    ph=t*2*PI*hz(n)
    x=sum(sin(k*ph*(1+.000072*k*k))*exp(-t*(2.4+k*1.9))/k**1.32 for k in range(1,8))
    m.put(a,(x+.053*noise(t,1500,9700)*exp(-t/.017))*env(t,.0017),v,p,.62)


for p in [-.76,.76]:
    m.put(0,noise(T,130,2700)*(.58+.22*sin(T*2.7+p)+.14*sin(8*T)),.034,p,.34)
    for i in range(62):
        t=time(.126)
        m.put(rand.uniform(0,14),osc(rand.uniform(450,1750)*(1+.89*exp(-t/.016)))*env(t,.012,.073)*exp(-t*27),.019,p,.44)
for i,(root,ch) in enumerate([(37,[53,60,65,68]),(33,[56,60,63,68]),(30,[53,58,61,68]),
                              (32,[51,56,60,63]),(34,[53,58,61,68,72]),(37,[53,56,60,65,73])]):
    a=2.5*i
    choir(a-.27,3.64 if i<5 else 2.74,ch,[.054,.078,.132,.092,.198,.17][i])
    for j,k in enumerate([0,2,1,3,2,1,3,2]):
        harp(a+j*b/2,ch[k]+(12 if j%4==3 else 0),.17 if i<2 else .24,sin(j*1.43)*.49)
    t=time(2.85)
    m.put(a,(sin(t*2*PI*hz(root))+sin(t*4*PI*hz(root))*.27)*env(t,.17,.71),.126 if i<2 else .238,0,.34)
    if i in [2,3,4,5]:m.hit(a,.46 if i!=4 else .89,48,1.22,.09)
for a,n,v in [(0,85,.186),(.62,80,.12),(1.25,77,.127),(2.5,75,.143),(3.44,80,.147),(3.75,84,.203),(5,85,.172),
              (6.25,89,.128),(7.5,87,.14),(8.125,84,.095),(10,89,.216),(10.94,92,.113),(11.25,96,.13),(12.5,97,.187),(13.13,85,.127)]:
    m.chime(a,hz(n),v,1.95,.35*sin(a*4),.73)
for j in range(14):
    harp(7.57+j*.158,[56,60,63,68,72,75,80][j%7]+12*(j//7),.125+.006*j,.84*sin(j*.63))
for j in range(3):
    a=2.5+j*b
    m.hit(a,.22,339,.103,.66,j*.39-.38)
    m.hit(a+.036,.118,531,.092,.35)
    m.wind(a+.08,.39,.084,1200,9100,.69)
for j in range(14):
    a=5.02+j*b
    m.wind(a,.38,.131 if j<5 else .083,197,2970,.6*(-1)**j)
    m.wind(a+.064,.19,.068,2300,9200,-.51*(-1)**j)
for a,d in [(2.19,1.28),(4.91,1.98),(7.5,.71),(9.92,1.41),(12.53,1.3)]:
    m.wind(a,d,.127,650,6100,.73,.53)
for j in range(98):
    a=9.98+rand.exponential(.93)
    m.chime(a,hz(rand.choice([85,87,89,92,96,97,101,104])),.014,.57,rand.uniform(-.91,.91),.88)
m.room(3.22,.46875)
m.mix*=1-.94*np.clip((T-9.69)/.21,0,1)*(T<10)
m.mix*=np.clip((15-T)/1.28,0,1)
m.print(HERE,-15,1.24)
