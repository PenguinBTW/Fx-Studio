"""Score the scratch read with room resonances and a handful of physical transients."""
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, resample_poly, sosfilt

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
DATA = ASSETS.parents[3] / 'public/data/child_lock_pilot'
SR = 48000
voice = resample_poly(sf.read(ASSETS/'voice.wav')[0], 2, 1)
voice = sosfilt(butter(2, 65, 'highpass', fs=SR, output='sos'), voice)
word = json.loads((DATA/'words.json').read_text())['words']
rng = np.random.default_rng(2155)
t = np.arange(len(voice)) / SR
mix = np.zeros((len(t),2))


def air(x, lo, hi):
    y = sosfilt(butter(3, [lo, hi], 'bandpass', fs=SR, output='sos'), rng.normal(size=len(x)))
    return y / y.std()


def add(at, y, pan=0):
    a = int(at * SR)
    mix[a:a+len(y)] += y[:len(mix)-a,None]*np.sqrt([1-pan,1+pan])


def strike(at, freq, level, decay=.13, pan=0):
    x = np.arange(int(SR*decay*6))/SR
    y = sum(np.sin(2*np.pi*f*freq*x) * np.exp(-x*(.7+f*.32)/decay) / f
            for f in [1,1.52,2.81,4.13,6.39])
    add(at, level*(y+.27*air(x,250,5100)*np.exp(-x/.022))*(1-np.exp(-2600*x)),pan)


def sweep(at, length, level, low, high):
    x = np.arange(round(length*SR))/SR
    amp = np.sin(np.pi*x/length)**3
    for side in [-1,1]:
        add(at-length/2, air(x,low,high)*level*amp*(1+side*(x/length-.5)),side*.62)


bed = np.interp(t,[0,6,10,16,25,27,33,38,44,47,51.9,52.5,54.6,55,56.7,57.1,58.6,59.9],
                [.26,.32,1,.8,.75,.18,.4,.86,1.2,.4,.7,.15,.93,.3,.15,.6,.25,0])
for s in [-1,1]:
    phase = 2*np.pi*(t*(54.95+.11*s)+.038*np.sin(1.3*t+s))
    add(0, bed*(.003*air(t,60,320)+.00062*air(t,550,4000)+.006*np.sin(phase)
                +.003*np.sin(phase*1.501)+.0027*np.sin(phase*3.001+s)),.78*s)
strike(3.77, 173,.049)
strike(3.774, 855,.026,.21)
sweep(5.82,1.24,.011,1800,7900)
sweep(6.12,.57,.016,230,1200)
for at in [9.29,16.19,34.42,47.71,54.99]:
    sweep(at,1.1,.009,90,530)
    strike(at,60,.029,.46)
for i in [58,60,64,72]:
    at = word[i]['start']
    strike(at,310,.023,.038,-.13)
    strike(at+.054,139,.029,.04,.12)
strike(27.98,188,.048,.06,.17)
strike(28.025,711,.011,.25,.16)
for at in [35.4,35.48,56.79,58.78,58.84]:
    strike(at,117,.049,.12)
    strike(at,454,.017,.12)
for at in np.arange(38.12,44.18,.83):
    strike(at,55,.019,.125)
    strike(at+.16,74,.012,.09)
sweep(44.17,1.57,.024,80,380)
strike(44.49,53,.092,.51)
sweep(44.54,.2,.025,340,3850)
sweep(46.93,1.85,.014,155,1500)
sweep(53.63,2.71,.013,120,580)
strike(56.79,52,.068,.62)
strike(58.78,76,.052,.17)
mix -= .48*sosfilt(butter(2,[1000,3500],'bandpass',fs=SR,output='sos'),mix, axis=0)
activity = uniform_filter1d(maximum_filter1d(abs(voice),8200),5400)
mix *= (1-.35*np.clip(activity/.22,0,1))[:,None]
mix += voice[:,None]
mix *= np.interp(t,[0,.04,59.54,59.98],[0,1,1,0])[:,None]
measure = subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar','48000','-ac','2','-i','-',
                          '-af','loudnorm=I=-16:TP=-1.5:print_format=json','-f','null','-'],
                         input=mix.astype('f4').tobytes(), capture_output=True, check=True)
stats = json.loads(re.search(rb'\{[^}]*\}',measure.stderr)[0])
gain = -15.94 - float(stats['input_i'])
print(stats['input_i'], stats['input_tp'], gain)
mix *= 10**(gain/20)
peak = maximum_filter1d(np.max(abs(mix),axis=1),1700)
mix *= uniform_filter1d(.79 / np.maximum(.79,peak),1100)[:,None]
sf.write(ASSETS/'mix.wav',mix,SR,subtype='PCM_24')
