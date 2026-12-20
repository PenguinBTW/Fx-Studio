from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[3]/'scripts/showdown'))
from sound import Desk, PI, sin, exp, osc, hz, time, noise, env, np, rand

m = Desk(28)
T = m.t
chords = [
    (38,[57,60,64,65]), (34,[53,57,60,62]), (41,[53,57,60,67]),
    (36,[55,58,62,64]), (34,[53,57,60,62]), (36,[55,60,62,64]),
    (34,[53,57,60,62]), (36,[55,60,62,64]), (38,[57,60,64,65]),
    (41,[57,60,65,67]), (34,[53,57,60,62]), (36,[55,58,62,64]),
    (38,[53,57,60,64]), (41,[53,57,60,67])]


def drum(at, v):
    t = time(.29)
    clap = noise(t,1400,10000)*(exp(-t/.07)+.72*exp(-abs(t-.017)/.004)+.56*exp(-abs(t-.027)/.007))
    body = osc(185+90*exp(-t/.015))*exp(-t/.066)
    m.put(at, (clap*.5+body)*env(t,.0004), v, 0, .29)


def lead(at, n, d, v):
    t = time(d+.08)
    f = hz(n)*(1+.004*sin(t*33)+.036*exp(-t/.027))
    ph = np.cumsum(f)*2*PI/48000
    for p in [-.48,.48]:
        q = ph*(1+p*.009)
        x = sin(q+.89*sin(q*2)*exp(-t/.13))+.31*sin(2*q)+.18*sin(q/2)
        m.put(at,x*env(t,.009,.11),v,p,.42)


def pearls(at, n, length):
    for k in range(n):
        t = time(.124)
        f = rand.uniform(370,1240)
        m.put(at+length*k/n,osc(f*(1+6*t))*env(t)*exp(-34*t),rand.uniform(.03,.105),rand.uniform(-.72,.72),.56)


for b, (bass, notes) in enumerate(chords):
    a = 2*b
    drop = 6 <= b < 11
    d = 1.05 if b==5 else 2
    t = time(d)
    pump = (1-.98*exp(-(t%.5)/.103)) if b<12 else 1
    for j,n in enumerate(notes):
        for p in [-.82,-.32,.35,.84]:
            q = t*2*PI*hz(n)*(1+p*.008)+rand.uniform(-1,1)*PI
            wave = sum(sin(q*k)/k for k in range(1,14 if drop else 4))
            m.put(a, wave*env(t,.035 if drop else .19,.18)*pump,.044 if drop else .019,p,.31)
    ph = 2*PI*hz(bass-12 if bass>39 else bass)*t
    m.put(a, (sin(ph)+.24*sin(ph*2)+.13*sin(ph*3))*env(t,.012,.09)*pump,.36 if drop else .21,0,0)
    for j in range(8 if b!=5 else 4):
        f = hz(notes[[0,2,1,3,1,2,3,2][j]]+12)
        m.chime(a+j*.25, f, (.063 if drop else .103)*(.7 if j%2 else 1),.65, .49*sin(j*2.7))
    if b<12:
        for j in range(4 if b!=5 else 2):
            k = a+j*.5
            if drop or (j%2==0 and b<5):
                m.hit(k,.74 if drop else .44,48,.46)
            if j%2 and b in [1,2,3,4,6,7,8,9,10,11]:
                drum(k,.34 if drop else .19)
            for u,v in [(.25,.069),(.375,.037),(.125,.029)]:
                t = time(.152)
                m.put(k+u,noise(t,6900,15500)*env(t,.001)*exp(-t/(.052 if u==.25 else .018)),v*(1 if drop else .59),.36*sin(k*7),.12)

for a,n,d in [(0,81,.54),(.75,79,.15),(1,77,.65),(2,74,1),(3.25,72,.21),(3.5,74,.34),
              (4,81,.38),(4.75,84,.81),(6,79,.5),(6.75,76,.19),(7,74,.7),(8,77,.63),(9,81,.7)]:
    m.chime(a, hz(n),.174,d*2.3,-.15)
for j in range(16):
    drum(9+j*.125,.07+j*.009)
    if j>11:
        drum(9.0625+j*.125,.13)
t = time(2.95)
m.put(8,(osc(186*2**(t*.91))*.5+noise(t,650,8500)*.5)*(t/3)**3*env(t,.05,.15),.28)
m.chime(11.25,hz(86),.129,.68,.15,.21)
for base, phrase in [(12,[81,84,86,84,81,77,79,81,79,76]),(16,[81,84,89,88,84,81,84,81,79,77]),(20,[74,77,81,86,84,79,81,79,76,72])]:
    for (i,d), n in zip([(0,3),(3,1),(4,4),(8,2),(10,2),(12,4),(16,3),(19,1),(20,6),(27,4)],phrase):
        lead(base+i/8,n,d/8,.113 if base+i/8<22 else .071)
for i,n in enumerate([81,79,77,74,72,77,81,84]):
    m.chime(24+[0,.75,1,1.5,2,2.25,2.5,2.75][i],hz(n),.162,1.5,.21*sin(i*4))
for k in [0,12,16,20]:
    t = time(1.7)
    m.put(k, noise(t,4700,14900)*env(t)*exp(-t/.49),.085,-.28,.35)
for k in [2,4,8,16,24]:
    m.chime(k,523,.22,.68)
    for i in range(4):
        m.hit(k+i*.034,.128,290+i*54,.083,.88,.25-i*.12)
for k,d,v in [(1.1,1.1,.09),(4.5,1,.12),(5.86,1.5,.23),(9.9,1.7,.13),(12.31,.62,.21),
              (14,1,.15),(15.83,.83,.22),(18,1.3,.2),(20,1,.24),(22.9,1.9,.18),(25.42,1,.1)]:
    m.wind(k,d,v,85,2400,(-1)**int(k)*.68)
for a,n,d in [(.52,6,.28),(4,8,.65),(5.73,31,1.2),(7.51,10,.5),(9,17,.92),(11.25,3,.12),(23,21,.48),(25.79,6,.21)]:
    pearls(a,n,d)
for p in [-.87,.87]:
    m.put(0,noise(T,90,1450)*(.6+.34*sin(T*3+p)),.034,p,0)
m.room(2.9,.375)
m.mix *= 1-.94*np.clip((T-10.98)/.17,0,1)*np.clip((12.005-T)/.005,0,1)
m.mix *= 1-np.clip((T-11.86)/.05,0,1)*(T<12)
m.print(HERE,-14)
