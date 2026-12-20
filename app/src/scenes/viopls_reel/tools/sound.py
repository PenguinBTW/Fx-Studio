"""Four original miniature scores. All clocks refer to the timed Kokoro performances."""
import json
import math
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy import ndimage, signal

from boards import NAMES, STUDIO, folders, selections

SR=48000
N=60*SR


def db(d):
    return 10**(d/20)


def filter_band(x,lo,hi):
    return signal.sosfilt(signal.butter(3,[lo,hi],fs=SR,btype='bandpass',output='sos'),x,axis=0)


def level(samples):
    r=subprocess.run(['ffmpeg','-v','info','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
                      '-af','loudnorm=I=-16:TP=-1.8:print_format=json','-f','null','-'],
                     input=samples.astype('<f4').tobytes(),capture_output=True,check=True)
    log=r.stderr.decode(errors='replace')
    stats,_=json.JSONDecoder().raw_decode(log[log.rfind('{'):])
    return [float(stats[k]) for k in ('input_i','input_tp')]


class Score:
    def __init__(self,seed):
        self.rng=np.random.default_rng(seed)
        self.fx=np.zeros((N,2))
        self.bed=np.zeros_like(self.fx)

    def place(self,start,x,peak,pan,music=False):
        j=round(start*SR)
        y=x*db(peak)/max(1e-6,abs(x).max())
        a,b=max(j,0),min(j+len(y),N)
        if b<=a:return
        out=self.bed if music else self.fx
        out[a:b]+=y[a-j:b-j,None]*np.sqrt([1-pan,1+pan])

    def air(self,a,d,l,hz=900,pan=0,attack=.4):
        t=np.linspace(0,1,round(d*SR))
        x=filter_band(self.rng.standard_normal(len(t)),max(42,hz*.09),hz)
        env=np.sin(np.minimum(1,np.where(t<attack,t/attack,(1-t)/(1-attack)))*np.pi/2)**2
        self.place(a,x*env,l,pan)

    def strike(self,a,hz=98,l=-21,d=.34,pan=0):
        t=np.arange(round(d*SR))/SR
        x=np.sin(2*np.pi*hz*(t+.014*(1-np.exp(-115*t))))*np.exp(-7*t/d)
        x+=filter_band(self.rng.standard_normal(len(t)),600,6700)*np.exp(-55*t/d)
        self.place(a,x*(1-np.exp(-2250*t)),l,pan)

    def note(self,a,f,d,peak,pan=0,kind='felt'):
        t=np.arange(round(d*SR))/SR
        attack,tail,partials={
            'felt':(.006,4.2,[1,2.002,3.007,4.02,6.05]),
            'bow':(.63,1.2,[1,1.005,2.002,3,4]),
            'glass':(.009,4.7,[1,2.713,4.51,5.87]),
            'pluck':(.003,6.1,[1,2.01,3.024,4.027,5.08])}[kind]
        phase=2*np.pi*f*t+.009*np.sin(28*t)
        tone=sum(np.sin(k*phase+idx*.81)*np.exp(-(tail+.84*idx)*t/d)/(1+idx)**1.42
                 for idx,k in enumerate(partials))
        env=(1-np.exp(-t/attack))*np.minimum(1,(d-t)/(.21*d))
        self.place(a,tone*env,peak,pan,True)

    def empire(self):
        for i,(a,f) in enumerate([(0,73.42),(6,69.3),(12,73.42),(17,98),(22,87.3),(29,73.42),
                                   (34,55),(41,110),(46,73.42),(51,69.3),(55,55)]):
            d=7 if i<9 else 58-a
            self.note(a,f,d,-29,-.18,'bow')
            self.note(a+.24,f*2.99,d-.32,-38,.3,'bow')
        for a,b in [(0,10.4),(20.3,24.4),(34,41),(46.8,48.1),(49.3,52.1),(55.85,57.9)]:
            for j,t in enumerate(np.arange(a,b,.621)):
                self.strike(t,78,-24,.39,(-1)**j*.25)
                self.air(t,.17,-33,2300,.1,.09)
        for t in [10.35,13.61,16.69,20.32,21.78,28.12,28.39,34.86,39.42,52.32,53.54,56.06]:
            self.air(t-.32,.54,-29,1370,-.3,.57)
            self.strike(t,144,-22,.27)
            self.strike(t+.046,463,-29,.11,.33)
        for a in [14,23,30,43.1]:self.air(a,3.6,-37,4150,-.4)
        for j,a in enumerate([17.43,17.87,18.49,19.15,41.53,42.45,44.85,52.96,53.56,54.16,55.15,57.26]):
            self.note(a,[587,392,294,220][j%4],1.25,-35 if a<50 else -32,.25,'glass')
        self.strike(58.035,59,-17,.95)
        self.air(57.68,.56,-24,680,0,.58)

    def rupert(self):
        for a,f in [(0,329.63),(4.17,493.88),(7,659.3),(10.9,415.3),(15.2,277.2),(19,220),
                    (23.5,329.63),(26.6,493.88),(31,659.25),(35,415.3),(39.55,329.63),
                    (43.41,164.81),(47.3,220),(51.31,329.63),(54.45,440),(57.49,659.25)]:
            self.note(a,f,4.4,-32,.28,'glass')
            self.note(a+.02,f*.5,4.9,-35,-.25,'bow')
        self.air(1.1,3.7,-21,1060,-.38,.79)
        self.strike(4.16,67,-15,.75)
        self.note(4.17,1172,2.24,-29,0,'glass')
        self.air(4.15,2.64,-22,7700,-.35,.05)
        for t in [8.37,9.12,10.82,10.94,24.3,37.76,39.59,51.32,52.76,53.91]:
            self.strike(t,377,-23,.18,.27)
        for t in (4.22,11.55,12.46):
            for a in self.rng.exponential(.46,64):
                self.strike(t+a,self.rng.uniform(1000,6600),-31-a*6,.045,self.rng.uniform(-.7,.7))
        self.air(11.4,3.6,-18,8900,.18,.3)
        self.strike(12.49,77,-18,.93)
        for i,a in enumerate(np.arange(15.38,24.3,.168)):
            self.strike(a,219,-35 if i%4 else -29,.08,-.28)
        for a in [27,33,36.4,44.58,46.58,47.7,52.6,55.2]:
            self.air(a-.74,1.65,-29,5300 if a==46.58 else 990,.25)
        self.air(46.54,1.5,-22,8100,0,.03)
        self.note(57.73,987.77,2.27,-32,-.33,'glass')

    def borders(self):
        for i,(a,n) in enumerate([(0,38),(5.9,41),(11.1,33),(17.4,38),(21.4,36),(25.3,46),
                                   (30.8,41),(35.8,43),(39,45),(42.7,46),(46.5,41),(50,43),(53.87,38)]):
            f=440*2**((n-69)/12)
            self.note(a,f,5.4,-29,-.24,'felt')
            self.note(a+.16,f*1.5,6,-34,.3,'bow')
            for j,k in enumerate([3,4,5] if 25<a<53 else [2,3]):
                self.note(a+.6+j*.44,f*k,2.75,-36,.25-j*.18)
        for a in [.1,3.63,7.63,10.1,15.66,21.7,24.5,39.3,41.9,45.75,48.4,53.93,58.01]:
            self.air(a-.35,.81,-26,4100 if a>37 else 796,-.2)
        for a in (12.35,13.87,17.98,18.11,23.07,38.98,42.01,48.55,54.69):
            self.strike(a,104,-17 if a==18.11 else -24,.43)
            self.strike(a+.047,342,-30,.17,.25)
        for i in range(11):self.strike(12.46+i*.143,328+i*22,-29,.17,.05*i-.3)
        for a in [25.3,28.2,31.5,36.5,42.9]:
            self.air(a,4.1,-29,547,-.45)
            self.air(a+.4,2.9,-38,6210,.47)
        self.note(30.71,377,.51,-39,.47,'pluck')
        self.note(30.82,452,.64,-41,.47,'pluck')

    def island(self):
        for a,b,n in [(0,7,45),(7.06,16,50),(16.04,21,52),(21.19,27.34,45),
                      (27.84,34,41),(34.07,40.3,48),(40.3,42.9,43),(45.16,52.31,38),(52.32,58.9,45)]:
            f=440*2**((n-69)/12)
            for i,t in enumerate(np.arange(a,b,.377)):
                k=[1,0,3,2,0,4,3,0,1.5,2,0,4.5,2,0,3,2][i%16]
                if k:self.note(t,f*k,1.25,-30 if k<=1.5 else -35,.29*(-1)**i,'pluck')
        for t in [0,3.1,7.09,10.1,17.72,19.61,23.37,26.58,28,32.83,34.36,36.64,37.13,
                  40.3,42.16,43.48,45.21,48.22,49.4,52.28,53.1,54.17,56.77,58.36]:
            self.strike(t,115 if t==43.48 else 231,-15 if t==43.48 else -25,.32)
            self.air(t-.16,.37,-30,3150,.15)
        for i in range(19):self.strike(20.17+i*.161,438-i*6,-30,.126,.4-i*.04)
        for t in [1,8.9,12.15,17.65,24.92,30.84,35.44,38.34,41.92,47.39,50.76,57.93]:
            self.air(t-1.1,2.1,-31,1790,.38)
        self.air(14.62,3.31,-19,358,0,.48)
        self.air(15.65,2.43,-28,6600,-.35,.22)
        self.air(34.96,1.18,-27,4830,.4,.1)
        self.note(58.35,880,1.58,-32,-.19,'glass')


def mix(name):
    src,data,qa=folders(name)
    score=Score(190+NAMES.index(name))
    getattr(score,name)()
    raw,sr=sf.read(src/'assets/voice.wav')
    voice=signal.resample_poly(raw,SR,sr)
    voice=signal.sosfilt(signal.butter(2,58,fs=SR,btype='highpass',output='sos'),voice)
    power=ndimage.gaussian_filter1d(np.mean(voice.reshape(-1,480)**2,axis=1),5)**.5
    gain=np.interp(np.arange(N),np.arange(len(power))*480,np.clip((.086/(power+.003))**.27,.68,1.28))
    voice=np.tanh(voice*gain*1.85)/1.85
    voice*=db(-19.5)/voice.std()
    duck=np.interp(np.arange(N),np.arange(len(power))*480,np.minimum(1,ndimage.gaussian_filter1d(power,9)*23))
    support=score.fx+score.bed*(1-.34*duck[:,None])
    support-=.48*filter_band(support,1100,3300)*duck[:,None]
    for delay,gain in [(.054,.12),(.083,.102),(.143,.08),(.219,.045)]:
        n=round(delay*SR)
        support[n:]+=support[:-n,::-1]*gain
    support[-19200:]*=np.linspace(1,0,19200)[:,None]
    support[:960]*=np.linspace(0,1,960)[:,None]
    full=voice[:,None]+support
    for _ in range(2):
        lu,tp=level(full)
        full*=db(-16-lu)
        env=ndimage.maximum_filter1d(abs(full).max(1),1105)
        atten=np.minimum(1,db(-2.2)/np.maximum(env,1e-5))
        full*=ndimage.uniform_filter1d(atten,431)[:,None]
    lu,tp=level(full)
    print(name,'LUFS, TP',lu,tp,'VO separation dB',round(20*np.log10(voice.std()/support.std()),1))
    assert abs(lu+16)<.4 and tp<-1.1
    sf.write(src/'assets/mix.wav',full,SR,subtype='PCM_24')
    sf.write(qa/'score_foley.wav',support,SR,subtype='PCM_24')
    with (qa/'analysis.txt').open('w') as log:
        subprocess.run([sys.executable,STUDIO/'scripts/analyze_song.py','--audio',src/'assets/mix.wav',
                        '--out',data/'audio.json','--verify'],stdout=log,check=True)
    track=json.loads((data/'audio.json').read_text())
    words=json.loads((src/'assets/words.json').read_text())['words']
    assert track['duration']==60
    track.update(beats=[],downbeats=[],tempo_map=[],onsets={'vocal':[[w['start'],1] for w in words]})
    (data/'audio.json').write_text(json.dumps(track,separators=(',',':')))


if __name__=='__main__':
    for name in selections():mix(name)
