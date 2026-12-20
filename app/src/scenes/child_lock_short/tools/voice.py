"""48 kHz production dialogue. All repair and edit coordinates refer to the untouched take."""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

SRC = Path(__file__).resolve().parents[1]
APP = SRC.parents[2]
ROOT = APP.parent
OUT = ROOT/'out/child_lock_short'
QA = ROOT/'.fx/captures/child_lock_short/edit'
RATE = 48000
LENGTH = 52
START = .971
CUTS = [(1.92,2.45),(6.39,6.69),(18.98,19.17),(20.83,21.12),
        (29.78,30.4),(32.64,33.075),(36.025,36.615),(37.7,38.89),(39.55,40.29),
        (41.935,49.253),(52.165,52.415),(57.61,58.08),(63.47,64.06)]
POPS = [(2.694, .046, 145), (5.771,.073,218), (10.22,.044,143), (12.048,.057,206),
        (16.387,.05,148), (22.29,.045,140), (25.482,.064,206), (25.644,.049,173),
        (28.036,.05,162), (35.187,.036,150), (49.52,.042,146), (58.465,.05,160),
        (63.91,.081,234)]


def db(n):
    return 10**(n/20)


def high(x, hz, order=2):
    return signal.sosfiltfilt(signal.butter(order,hz,fs=RATE,btype='high',output='sos'),x,axis=0)


def level(x, window):
    # Envelope at 1 ms, interpolated at sample rate to avoid gain steps.
    r=np.sqrt(np.mean(x[:len(x)//48*48].reshape(-1,48)**2,axis=1)+1e-12)
    return gaussian_filter1d(maximum_filter1d(r,window),max(1,window/3))


def gain(x,g):
    return x*np.interp(np.arange(len(x))/48,np.arange(len(g)),g)


def limit(x,ceiling):
    # A common gain across channels, with 4x intersample peak detection.
    up=signal.resample_poly(x,4,1,axis=0)
    peaks=np.abs(up.reshape(len(x)//48,-1)).max(axis=1)
    bound=np.minimum(1,db(ceiling)/(maximum_filter1d(peaks,15)+1e-10))
    curve=gaussian_filter1d(bound,1.45,truncate=3)
    env=gain(np.ones(len(x)),curve)
    return x*(env if x.ndim==1 else env[:,None])


def lufs(x):
    proc=subprocess.run(['ffmpeg','-nostats','-hide_banner','-f','f32le','-ar',str(RATE),
        '-ac',str(x.shape[1] if x.ndim>1 else 1),'-i','pipe:0','-af',
        'loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json','-f','null','-'],
        input=x.astype('<f4').tobytes(),stderr=subprocess.PIPE,check=True)
    log=proc.stderr.decode(errors='replace')
    stats=json.loads(log[log.rindex('{'):log.rindex('}')+1])
    return float(stats['input_i']),float(stats['input_tp'])


def clean(x):
    v=high(x,72)
    for at,w,hz in POPS:
        a,b=round((at-2*w)*RATE),round((at+2*w)*RATE)
        mix=np.clip(2-abs(np.linspace(-2,2,b-a)),0,1)
        v[a:b]+=(high(x[a:b],hz,3)-v[a:b])*.5*(1-np.cos(np.pi*mix))
    # Trim proximity mud, recover consonants and attenuate only strong esses.
    v-=.135*(high(v,165)-high(v,490))
    v+=.15*(high(v,1660)-high(v,4500))
    hiss=high(v,4960)
    ess=np.clip((20*np.log10(level(hiss,13))+36)/10,0,1)
    v-=gain(hiss,.49*ess)
    # Lift quieter syllables without bringing up room tone in the pauses.
    peak=level(v,72)
    reduction=np.clip((20*np.log10(peak)+31)*.56,0,10)
    v=gain(v,db(-reduction-7*np.clip((-53-20*np.log10(peak))/13,0,1)))
    return v


def edit(v):
    parts=[]
    for a,b in zip([START]+[r for _,r in CUTS],[l for l,_ in CUTS]+[66.29]):
        clip=v[round(a*RATE):round(b*RATE)].copy()
        n=round(.009*RATE)
        fade=np.sin(np.linspace(0,np.pi/2,n))**2
        clip[:n]*=fade
        clip[-n:]*=fade[::-1]
        parts.append(clip)
    y=np.concatenate(parts)
    print('Edited voice with tail:',len(y)/RATE)
    return np.pad(y,(0,LENGTH*RATE-len(y)))


def clock(t):
    return round(t-START-sum(max(0,min(t,r)-l) for l,r in CUTS),4)


if __name__=='__main__':
    wav=Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'Downloads/audio_childlock_short.wav'
    x,s=sf.read(wav)
    assert s==RATE and np.allclose(x[:,0],x[:,1]) and len(x)==3280800
    x=x[:,0]
    v=clean(x)
    y=edit(v)
    g=db(-17.5-lufs(y)[0])
    g*=db(-17.5-lufs(limit(y*g,-2.6))[0])
    for name,a in [('Voice_Clean_Full',v),('Voice_Clean_Edit',y)]:
        stem=limit(a*g,-2.6)
        print(name,lufs(stem), 'peak reduction >1 dB, %:',round(np.mean(abs(stem)<.89*abs(a*g))*100,2))
        sf.write(OUT/(name+'.wav'),stem,RATE,subtype='PCM_24')
    def sub(a):
        return a-high(a,110,4)
    for a in (x,v):
        bass=sub(a)
        print('sub-110 dBFS at repairs:',[int(20*np.log10(bass[round((p-.04)*s):round((p+.04)*s)].std())) for p,_,_ in POPS])
    print('Clock:',[(t,clock(t)) for t in [1.03,1.58,2.555,3.1,3.82,4,4.7,5.3,5.77,6.9,7.28,8.04,8.78,9.48,
        10.14,11.58,12.54,13.755,14.45,14.6,15.685,17.28,18.42,19.52,20.08,21.42,22.08,23.06,23.75,
        24.97,25.66,26.46,27.74,28.66,30.57,31.72,33.24,34.1,35.12,36.77,37.18,39.16,40.47,40.84,41.1,41.7,
        49.35,50.25,50.82,51.55,52.6,52.92,53.88,54.92,55.85,56.62,58.34,58.94,60,60.86,61.74,62.32,62.9,64.235,65.02,65.7,65.91]])
