from pathlib import Path
import sys

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[3]/'scripts/showdown'))
from sound import Desk, PI, exp, sin, hz, osc, env, time, np, rand, noise, band

m=Desk(28)
T=m.t
shape=lambda x: np.interp(T,x[::2],x[1::2])
rise=shape([0,.095,4,.24,7.5,.21,8,.41,12,.32,13,.48,17,.66,20.95,1,21,.2,23.67,0])
# Phase-continuous logarithmic oscillator bank through a stationary, bell-shaped spectral envelope.
for i in range(-6,6):
    octaves=i+T*.072+T*T*.00294
    hzline=110*2**octaves
    amp=exp(-((octaves-.38)**2)*.35)*(hzline>28)*(hzline<8700)
    m.put(0,osc(hzline)*amp*rise,.134,.43*sin(i*2.38),.339)


def pipes(a,d,notes,v):
    t=time(d)
    for n in notes:
        for j in [-1,1]:
            f=hz(n+j*.046)
            ph=t*PI*2*f+.026*sin(t*3.5+j)
            sig=sin(ph)+.37*sin(ph*2)+.164*sin(ph*3.001)+.095*sin(ph*4.003)+.051*sin(ph*6)
            m.put(a,sig*env(t,.41,.92)*(.83+.09*sin(t*.98+j)),v*(1 if n<45 else .58),j*.42,.51)


for a,d,ch,v in [(0,7.91,[26,45],.079),(3.78,5.1,[33,52],.062),(7.86,5.95,[26,33,50,57,64,65],.098),
                 (12.48,5.09,[30,42,58,62,69],.076),(16.82,4.49,[26,38,45,53,61,64,69],.091),
                 (21,2.83,[25,44,56],.071),(24,4,[26,45,52,57],.078)]:
    pipes(a,d,ch,v)
for p in [-.79,.79]:
    m.put(0,noise(T,47,203)*(.62+.21*sin(T*13+p)+.11*sin(T*31.84))*rise,.166,p,.28)
    m.put(0,noise(T,360,6300)*rise,.021,p,.23)
    burn=shape([0,0,3.91,0,4.1,1,7,.35,8.32,.09,12.8,.06,13.15,.45,16,.4,17,1,21,1,21.21,0])
    m.put(0,np.tanh(noise(T,78,1250)*1.7)*burn*(.85+.12*sin(T*77+p)),.097,p,.29)
    m.put(0,band(noise(T,80,620),148,321)*burn,.079,p,.21)
for a in [0,1,2,3,4,5,6,7,8,9,10,11,12,13,13.8,14.6,15.4,16.2,17,17.67,18.33,19,19.5,20,20.38,20.68]:
    m.hit(a,.116+.14*a/21,129,.293,.43,.39*sin(4*a))
    m.chime(a+.026,740+23*sin(a),.017,.57,-.48,.73)
for a,v,f in [(.27,.093,316),(2.7,.12,172),(6.1,.086,277),(10.5,.097,456),(13.1,.168,189),
              (14.68,.14,251),(16.18,.089,327),(17.27,.14,176),(18.78,.162,346),(20.04,.188,447),(21.01,.143,91)]:
    t=time(1.83)
    warp=f*(1-.191*t+.018*sin(26*t)+.094*exp(-18*t))
    creak=np.tanh((osc(warp)+.56*osc(1.422*warp)+.33*osc(2.81*warp))*(1+noise(t,40,455)*.43))
    m.put(a,creak*env(t,.089,.83)*exp(-t*2.71)*(.58+.42*sin(34*t+sin(57*t))),v,.63*sin(4*a),.64)
for a in [4,8,13,15.5,17,19.48,21,24]:
    m.hit(a,.62 if a not in [21,24] else 1.26,38 if a!=21 else 31,1.43 if a!=21 else 2.63,.24)
    if a<21:m.wind(a,1.56,.119,98,1810,.68,.51)
for a,d in [(2.83,.63),(4.42,.97),(7.29,.84),(13.54,.85),(16.2,.73),(18.13,.51),(19.6,.57)]:
    m.wind(a,d,.119,370,3810,.91,.39)
for a,f,v in [(1.27,440,.056),(4,220,.091),(8,329.63,.082),(17,466.16,.083),(21,110,.19),(24,146.83,.229),(24,880,.044)]:
    m.chime(a,f,v,3.86,-.14,.83)
t=time(2.6)
m.put(21,noise(t,53,330)*exp(-t*2.31)*env(t,.001),.49,0,.46)
m.room(5.38)
m.mix*=1-np.clip((T-23.06)/.69,0,1)*(T<24)
m.mix*=shape([0,1,26.54,1,28,0])
m.print(HERE,-16,1.38)
