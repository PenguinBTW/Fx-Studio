"""Original instruments and a sample-addressed stereo dubbing desk."""
from pathlib import Path
import subprocess

import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
PI = np.pi
sin = np.sin
exp = np.exp
rand = np.random.default_rng(495)


def time(d):
    return np.arange(round(SR*d)) / SR


def hz(n):
    return 440 * 2**((n-69)/12)


def band(x, l, h):
    return signal.sosfilt(signal.butter(3, [l, h], fs=SR, btype='bandpass', output='sos'), x)


def noise(t, lo, hi):
    n = band(rand.normal(size=len(t)), lo, hi)
    return n / (n.std()+1e-9)


def env(t, a=.002, r=.035):
    return np.minimum(1, t/a) * np.minimum(1, (t[-1]-t)/r)


def osc(freq):
    return sin(np.cumsum(freq)*(2*PI/SR))


class Desk:
    def __init__(self, duration):
        self.t = time(duration)
        self.mix = np.zeros((2, len(self.t)))
        self.send = np.zeros_like(self.mix)

    def put(self, at, x, vol=1, pan=0, wet=.12):
        k = round(at*SR)
        a, b = max(k, 0), min(k+len(x), len(self.t))
        if b <= a:
            return
        q = (np.clip(pan, -.95, .95)+1)*PI/4
        y = x*vol*np.array([np.cos(q), sin(q)]).reshape(2, -1)
        self.mix[:, a:b] += y[:, a-k:b-k]
        self.send[:, a:b] += wet*y[:, a-k:b-k]

    def chime(self, at, f, v=.1, d=1.3, p=0, wet=.42):
        t = time(d)
        s = sum(sin(2*PI*t*f*k)*amp*exp(-t*(4+i*3)/d)
                for i, (k, amp) in enumerate([(1,1), (2.003,.4), (3.98,.18), (5.42,.12), (6.78,.08)]))
        self.put(at, s*env(t), v, p, wet)

    def hit(self, at, v, f=49, d=.52, snap=.28, p=0):
        t = time(d)
        x = osc(f*(1 + 2.6*exp(-t/.029)+8*exp(-t/.003)))
        x = np.tanh(1.6*x)*exp(-4*t/d)+snap*noise(t, 800, 8000)*exp(-t/.009)
        self.put(at, x*env(t,.00025), v, p, .04)

    def wind(self, at, d, v=.15, l=180, h=2800, pan=.54, wet=.24):
        t = time(d)
        u = t/d
        g = sin(PI*u)**3
        s = .7*noise(t, l, h*.72) + .36*g*noise(t, h*.62, h)
        self.put(at-d/2, s*g, v, (2*u-1)*pan, wet)

    def room(self, rt=2.3, delay=0):
        t = time(rt)
        for i in range(2):
            ir = noise(t, 220, 8200)*exp(-6.8*t/rt)*(1-exp(-t/.028))
            ir[:1000] = 0
            ir /= np.linalg.norm(ir)
            if delay:
                for j in range(1, 6):
                    k = round(SR*delay*j)
                    if k < len(ir):
                        ir[k] += (.74 if j%2==i else .22)*.71**(j-1)
            self.mix[i] += signal.oaconvolve(.78*self.send[i]+.22*self.send[1-i], ir)[:len(self.t)]

    def print(self, folder, level=-15, drive=1.4):
        path = Path(folder)/'score.wav'
        x = band(self.mix, 25, 19000)
        x = np.tanh(drive*x/np.quantile(abs(x), .9995))*.83
        x *= env(self.t,.001,.24)
        raw = (x.T*32767).astype('<i2').tobytes()
        result = subprocess.run(['ffmpeg','-hide_banner','-f','s16le','-ar',str(SR),'-ac','2','-i','-',
                                 '-af','ebur128=peak=true','-f','null','-'],input=raw,stderr=subprocess.PIPE,check=True)
        stats = result.stderr.decode(errors='ignore').split('Summary:')[-1]
        gain = min(level-float(stats.split('I:')[-1].split()[0]), -1.7-float(stats.split('Peak:')[-1].split()[0]))
        x *= 10**(gain/20)
        sf.write(path, x.T, SR, subtype='PCM_24')
        print(stats, f'Print trim {gain:+.2f} dB; {path}')
