"""The shop: one pass of Paper Hinge, narration and sample-timed foley."""
import json
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import gaussian_filter1d

from voice import APP, LENGTH, OUT, RATE, ROOT, SRC, db, high, level, limit, lufs

BED = ROOT.parent/'Video Resources/Child Lock Piano/Manuscript/Child Lock/Continuous/Short/VO bed.wav'
DATA = APP/'public/data/child_lock_short'
N = RATE*LENGTH
fx = np.zeros((N,2))
rng = np.random.default_rng(952)


def lay(at,x,peak,pan=0):
    i=round(at*RATE)
    x=x[:N-i].copy()
    x[-100:]*=np.linspace(1,0,100)
    x*=db(peak)/max(1e-9,abs(x).max())
    fx[i:i+len(x)]+=x[:,None]*np.sqrt([1-pan,1+pan])


def noise(n,lo,hi):
    x=signal.sosfilt(signal.butter(2,[lo,hi],btype='band',fs=RATE,output='sos'),rng.normal(size=n))
    return x/x.std()


def metal(at,f0,peak,life=.34,pan=0):
    t=np.arange(round(RATE*life))/RATE
    x=noise(len(t),730,8600)*np.exp(-t*313)*.96
    for n,r in enumerate([1,1.021,2.71,4.24,6.98]):
        x+=np.sin(np.pi*2*f0*r*t)*np.exp(-t*(6+n*3)/life)/(1+n*.65)
    lay(at,x*(1-np.exp(-2200*t)),peak,pan)


def knock(at,peak,pan=0,pitch=95):
    t=np.arange(round(.55*RATE))/RATE
    x=np.sin(2*np.pi*(pitch*t+3.3*(1-np.exp(-28*t))))*np.exp(-19*t)
    x+=noise(len(t),140,790)*np.exp(-t*50)*.74
    x+=noise(len(t),1300,6600)*np.exp(-t*330)*.36
    lay(at,x*(1-np.exp(-1400*t)),peak,pan)


def sweep(at,span,peak,pan=0,hz=560,paper=False):
    t=np.linspace(0,1,round(span*RATE))
    x=noise(len(t),125,hz)*np.sin(np.pi*t)**2
    if paper:
        x*=.25+np.abs(np.sin(t*29+np.sin(21*t)*3))**6
    lay(at-span/2,x,peak,pan)


def foley():
    knock(1.6,-19,pitch=133)
    metal(1.607,1410,-26,.7)
    sweep(2.88,.91,-26,-.15,6400,True)
    sweep(3.23,.18,-30,.19,8900,True)
    sweep(4.31,.64,-24,0,234)
    sweep(5.48,.56,-23)
    for t in (5.66,6.22,6.73):
        metal(t,868,-34,.125,.22*np.sin(t*13))
    for t in (7.68,8.34,9.78,30.82):
        sweep(t,.22,-31,.14,5100,True)
        knock(t,-28,-.13,278)
        metal(t+.052,539,-34,.12,.1)
    for t in [10.66,11.52,22.89,23.63,25.34,29.9,34.57,39.18,44.26]:
        sweep(t,.58,-26,.17*np.cos(t))
    metal(12.79,1067,-27,.54)
    for i in range(10):
        metal(14.06+i*.256-.0032*i*i,554+65*(i%2),-33,.132,(-1)**i*.13)
    knock(16.57,-25,pitch=59)
    for i in range(7):
        metal(19.78+i*.048,485+73*i,-37,.16,.33)
    for t in (21.53,22.4,23.27,24.18,31.75,32.22,32.63,33.0):
        knock(t,-29 if t!=24.18 else -18,pitch=68)
        knock(t+.127,-34,pitch=104)
    sweep(24.22,.27,-24,0,3700,True)
    sweep(26.72,1.13,-29,.14,1460)
    metal(27.57,316,-27,.35)
    sweep(28.27,1.58,-39,-.1,8900,True)
    sweep(31.33,.48,-31,-.13,1850)
    knock(31.54,-29,pitch=154)
    knock(31.78,-22)
    metal(31.8,454,-25,.63)
    metal(34.04,809,-29,.51)
    for t in (34.87,38.52,42.76):
        sweep(t,.89,-32,-.06,1850)
    for i in range(10):
        metal(36.51+.12*i,435+25*i,-36,.14,.2*np.sin(i))
    for t in (37.65,40.46,41.5,45.05,47.85,48.43,49.01,50.54,51.21):
        pan=-.29 if t==47.85 else .31 if t==48.43 else 0
        knock(t,-23,pan,112)
        metal(t+.014,589 if t<50 else 879,-29,.53,pan)
    sweep(50.84,.65,-29,.1,2400,True)
    metal(51.255,1334,-28,.68,-.17)
    sweep(51.88,.24,-36,0,1200)
    for at,span,peak in [(2.69,5.38,-49),(11.7,2.15,-46),(21.13,4.05,-47),
                         (26.41,1.94,-49),(38.96,10.34,-48),(47.16,5.76,-51)]:
        for pan in [-.74,.74]:
            sweep(at,span,peak,pan,1010)
    return fx


def mix():
    speech,s=sf.read(OUT/'Voice_Clean_Edit.wav')
    piano,s2=sf.read(BED)
    assert s==s2==RATE and piano.shape==(len(speech),2)==(N,2)
    pulse=np.clip((20*np.log10(level(speech,80))+44)/22,0,1)
    talking=np.interp(np.arange(N)/48,np.arange(len(pulse)),gaussian_filter1d(pulse,84))
    t=np.arange(N)/RATE
    ride=np.interp(t,[0,3.34,4.1,11,12.6,13,15.9,16.5,18.48,19.06,26,27.03,
                       28,33.3,34,37.5,41,43.9,44.4,47.8,49.5,52],
                      [4,5,7,6,4,1,2,-17,-12,6,6,8,5,5,0,5,6,8,4,6,8,6])
    music=high(piano,44)*db(ride-3.6*talking)[:,None]
    support=music+foley()
    pocket=high(support,1020)-high(support,3600)
    support-=pocket*(.43*talking[:,None])
    support*=np.interp(t,[0,.01,51.93,52],[0,1,1,0])[:,None]
    raw=speech[:,None]+support
    g=db(-14-lufs(raw)[0])
    master=limit(raw*g,-1.85)
    print('Music, support, master LUFS/TP:',lufs(music),lufs(support),lufs(master))
    sf.write(SRC/'assets/mix.wav',master,RATE,subtype='PCM_24')
    sf.write(OUT/'Music_and_Foley.wav',support,RATE,subtype='PCM_24')
    return speech


if __name__=='__main__':
    speech=mix()
    DATA.mkdir(exist_ok=True,parents=True)
    analysis=DATA/'audio.json'
    score=ROOT/'.fx/captures/child_lock_short/edit/piano.json'
    score.parent.mkdir(parents=True,exist_ok=True)
    for path,dest in [(BED,score),(SRC/'assets/mix.wav',analysis)]:
        if not dest.exists() or path.stat().st_mtime>dest.stat().st_mtime:
            subprocess.run([sys.executable,ROOT/'scripts/analyze_song.py','--audio',
                            path,'--out',dest,'--verify'],check=True,cwd=ROOT)
    data=json.loads(analysis.read_text())
    p=json.loads(score.read_text())
    for k in ['beats','bpm','downbeats','tempo_map','sections']:
        data[k]=p[k]
    data['features']['vocal']=np.minimum(1,5*np.std(speech.reshape(-1,480),axis=1)).round(5).tolist()
    data['onsets']={'piano':p['onsets']['melodic']}
    analysis.write_text(json.dumps(data,separators=(',',':')))
