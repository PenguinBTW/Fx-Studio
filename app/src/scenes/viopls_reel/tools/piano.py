"""Score, mix and archive the two separate stems. No generated effect track."""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import ndimage, signal

from boards import APP, STUDIO, NAMES, OUT, folders
from sound import SR, level, db

TOOLS=Path(__file__).parent
SHORTS=['dystopia','parasite','glass','lock','somaliland','lease']
IDS=['02A','02B','03','04A','04B','05']


def paths(name):
    if name in NAMES:
        return folders(name)
    project=name+'_short'
    return APP/'src/scenes'/project,APP/'public/data'/project,STUDIO/'.fx/captures'/project


def mix(name):
    src,data,qa=paths(name)
    qa.mkdir(exist_ok=True,parents=True)
    data.mkdir(exist_ok=True,parents=True)
    assets=src/'assets'
    stems=OUT/'Audio'/name
    stems.mkdir(exist_ok=True,parents=True)
    take=json.loads((assets/'words.json').read_text())
    dur=take['duration']
    raw,sr=sf.read(assets/'voice.wav')
    assert raw.ndim==1 and len(raw)==dur*sr
    short=name in SHORTS
    target=-14 if short else -16
    voice=signal.resample_poly(raw,SR,sr)
    voice=signal.sosfilt(signal.butter(2,58,fs=SR,btype='highpass',output='sos'),voice)
    power=ndimage.gaussian_filter1d(np.mean(voice.reshape(-1,480)**2,axis=1),5)**.5
    ride=np.interp(np.arange(len(voice))/480,np.arange(len(power)),np.clip((.086/(power+.003))**.27,.68,1.28))
    voice=np.tanh(voice*ride*1.85)/1.85
    voice*=db(-19.5)/voice.std()
    if not short:
        first=qa.parent/'original_mix.wav'
        if not first.exists():first.write_bytes((assets/'mix.wav').read_bytes())
    subprocess.run(['node',TOOLS/'score.cjs',name,qa,str(dur)],check=True)
    for item in ['Score.pdf','Performance.mid']:
        (stems/item).write_bytes((qa/item).read_bytes())
    bed,sr=sf.read(qa/'Bed.wav')
    assert sr==SR and bed.shape==(len(voice),2)
    # One sustained performance. Slow phrase rides, no per-syllable pumping.
    bed*=db(-31.4-level(bed)[0])
    energy=ndimage.gaussian_filter1d(np.clip(power*38,0,1),26)
    bed*=db(np.interp(np.arange(len(voice))/480,np.arange(len(power)),1.5-2.5*energy))[:,None]
    full=voice[:,None]+bed
    for _ in range(2):
        gain=db(target-level(full)[0])
        env=ndimage.maximum_filter1d(abs(full).max(1)*gain,1105)
        adjust=gain*ndimage.uniform_filter1d(np.minimum(1,db(-2.1)/np.maximum(env,1e-6)),431)
        full*=adjust[:,None]
        voice*=adjust
        bed*=adjust[:,None]
    lu,tp=level(full)
    print(name,'mix',lu,tp,'piano',level(bed),'duration',dur,flush=True)
    assert abs(lu-target)<.35 and tp<-1.2
    for dest,samples in [(assets/'mix.wav',full),(stems/'Piano.wav',bed),(stems/'Voice.wav',voice)]:
        sf.write(dest,samples,SR,subtype='PCM_24')
    (stems/'timing.json').write_text(json.dumps(take,indent=2))
    with (qa/'analysis.log').open('w') as log:
        subprocess.run([sys.executable,STUDIO/'scripts/analyze_song.py','--audio',assets/'mix.wav',
                        '--out',data/'audio.json','--verify'],stdout=log,check=True)
    track=json.loads((data/'audio.json').read_text())
    track.update(beats=[],downbeats=[],tempo_map=[],onsets={'vocal':[[w['start'],1] for w in take['words']]})
    (data/'audio.json').write_text(json.dumps(track,separators=(',',':')))


if __name__=='__main__':
    for name in sys.argv[1:] or NAMES:mix(name)
