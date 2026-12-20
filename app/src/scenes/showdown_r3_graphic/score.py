from pathlib import Path
import sys

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[3]/'scripts/showdown'))
from sound import Desk, PI, exp, sin, hz, osc, env, time, np, rand, noise, band

m=Desk(22.5)
T=m.t


def horn(a,n,d,v,p=.23):
    t=time(d)
    f=hz(n)*(1-.083*exp(-t/.063)+.006*sin(t*36.1)-.089*(t/d)**13)
    ph=np.cumsum(f)*2*PI/48000
    breath=noise(t,1400,5100)*(.081+.15*exp(-t/.054))
    tone=sum(sin(ph*k+.045*sin(3*ph))*k**(-1.15) for k in range(1,14))
    tone=np.tanh(tone*1.21)+.056*band(tone,700,1100)
    m.put(a,(tone+breath)*env(t,.028,.16),v,p,.58)


def pluck(a,n,v):
    t=time(.81)
    ph=t*2*PI*hz(n)
    tone=sum(sin(ph*k*(1+.00005*k*k))*k**(-1.42)*exp(-t*k*3.61) for k in range(1,13))
    m.put(a,env(t,.0017)*(tone+.34*noise(t,490,3900)*exp(-t/.011)),v,-.08,.13)


def tin(a,v):
    t=time(.44)
    m.put(a,env(t,.001)*(noise(t,780,8300)*exp(-t/.063)+.55*osc(174+120*exp(-t/.012))*exp(-t/.08)),v,-.23,.32)


for k in [-.88,.88]:
    m.put(0,noise(T,450,8600)*(.74+.26*sin(T*3+k)),.028,k,0)
    for i in range(1750):
        t=time(.036)
        m.put(rand.uniform(0,22.46),noise(t,1600,8200)*env(t,.0006,.019)*exp(-t/.003),
              rand.uniform(.012,.058),k,.071)
# Formant-shaped exhaust, Doppler and a different rev contour for each shift.
rpm=np.interp(T,[0,1.8,2,2.5,4.88,5,7.36,7.5,9.9,10,12.3,12.5,15,17.5,17.68,19.84,20,22.5],
              [26,28,52,43,106,76,137,84,130,87,174,51,57,152,80,139,42,29])
rpm+=sin(12*T)*2.2+sin(32*T)*1.3
ph=np.cumsum(rpm)*2*PI/48000
raw=sum(sin(k*ph+.31*sin(ph*.5))/(k**.75) for k in range(1,18))
raw=np.tanh(raw*1.7+noise(T,125,2400)*.48)
gas=(band(raw,43,240)+.51*band(raw,319,767)+.36*band(raw,890,1810))
m.put(0,gas*np.interp(T,[0,1.85,2.04,2.56,7.6,10,12.4,12.5,14.95,15,17.7,20,22.5],
                    [.07,.11,.52,.22,.26,.19,.42,.079,.043,.22,.315,.21,.014]),.74,.51*sin(T*1.37),.12)
for i,n in enumerate([29,29,32,29,26,29,25,24,29]):
    for k,d in enumerate([0,1.66,2,3,3.66]):
        a=i*2.5+d*.625
        if 12.1<a<14.7 or a>21.3:continue
        pluck(a,n+[0,7,12,7,13][k],.45 if k<3 else .34)
    if i==5:continue
    for k in range(4):
        a=i*2.5+k*.625
        if k%2:tin(a,.21 if i>0 else .078)
        if not k%2:m.hit(a,.58 if i>0 else .39,49,.43)
        for b in [0,.66]:
            t=time(.18)
            m.put(a+.625*b,noise(t,5200,14700)*env(t,.002)*exp(-t/.043),.072 if b else .044,.37,.3)
for k,n,d in [(0,65,.86),(.97,68,.27),(1.26,64,.55),(2.5,53,.51),(3.53,60,.23),(3.76,65,.51),
              (4.36,63,.33),(5,56,.27),(5.625,55,.29),(6.25,53,.37),(6.87,52,.25),(7.5,53,.91),
              (8.75,68,.23),(9.16,65,.31),(9.69,63,.45),(10.22,61,.38),(12.51,41,1.79),
              (15,65,.73),(15.93,68,.41),(16.56,72,.9),(17.5,60,.66),(18.43,63,.31),(18.79,60,.54),(20,53,1.89)]:
    horn(k,n,d,.143)
    horn(k+.017,n-12,d,.096,-.53)
for n in [56,60,63,67]:horn(20.04,n,1.53,.065)
for a in [1.875,2.1875,5,5.625,6.25,6.875,7.5,17.5,20]:
    tin(a,.3)
    m.hit(a+.021,.23,174,.149,.82)
for a in [2.5,4.73,5.625,6.875,7.55,9.75,10.06,11.97,15.12,17.54,19.98]:
    m.wind(a,.84,.139,180,4000,.79)
m.hit(12.5,1.26,38,1.72,.92)
for i in range(135):
    k=rand.exponential(.32)
    a=12.51+k
    m.chime(a,rand.uniform(1000,3900),rand.uniform(.021,.079),rand.uniform(.066,.53),rand.uniform(-.94,.94),.46)
    t=time(.087)
    m.put(a,noise(t,900,12000)*exp(-t/.012)*env(t,.00052),.13,.85*sin(k*23))
for a in [12.5,17.5]:
    t=time(1.26)
    m.put(a,noise(t,82,4300)*env(t,.00071)*exp(-t/.27),.38,0,.31)
m.room(1.59,.3125)
m.mix*=1-.99*np.clip((T-12.22)/.17,0,1)*(T<12.5)
m.print(HERE,-15,1.38)
