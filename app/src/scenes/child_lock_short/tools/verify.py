"""Decode the delivery, not just the intermediate rolls. Save editor-facing proof sheets."""
import csv
import json
import subprocess

import av
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw
from scipy import signal

from master import FILM, FPS, streams
from voice import LENGTH, OUT, QA, RATE, SRC, lufs

FRAMES=FPS*LENGTH
PROOF=QA.parent/'delivery'
TYPE=json.loads((SRC/'type.json').read_text())


def sound():
    expected,s=sf.read(SRC/'assets/mix.wav')
    pcm=subprocess.check_output(['ffmpeg','-v','error','-i',FILM,'-map','0:a:0','-f','f32le','pipe:1'])
    samples=np.frombuffer(pcm,dtype='<f4').reshape(-1,2)
    assert len(expected)<=len(samples)<len(expected)+1024 and s==RATE
    decoded=samples[:len(expected)].astype('float64')
    i,tp=lufs(decoded)
    assert abs(i+14)<.5 and tp<-1,(i,tp)
    lags=[]
    correlations=[]
    for a in range(0,len(expected),RATE*2):
        b=a+RATE*2
        for ch in range(2):
            x,y=expected[a:b,ch],decoded[a:b,ch]
            lags.append(int(np.argmax(signal.correlate(y,x,method='fft'))+1-len(x)))
            correlations.append(float(np.corrcoef(x,y)[0,1]))
    assert max(map(abs,lags))==0 and min(correlations)>.995,(lags,min(correlations))
    stems={}
    for name,dur in [('Voice_Clean_Edit',52),('Voice_Clean_Full',68.35)]:
        info=sf.info(OUT/(name+'.wav'))
        assert info.frames==round(RATE*dur) and info.samplerate==RATE and info.subtype=='PCM_24'
        voice,_=sf.read(info.name)
        assert np.isfinite(voice).all() and np.max(abs(voice))<1
        lvl,peak=lufs(voice)
        assert peak<-1
        stems[name]={'duration':dur,'LUFS':lvl,'dBTP':peak}
    return {'LUFS':i,'dBTP':tp,'lag_samples_2s_per_channel':lags,'lowest_correlation':min(correlations),
            'minimum_25ms_dbfs':float(20*np.log10(decoded.reshape(-1,2400).std(1).min()+1e-12)),
            'stems':stems}


def read_slips():
    with (QA.parent/'motion/text.csv').open() as f:
        rows=list(csv.DictReader(f))
    probes={int(r['frameIdx']):r for r in rows}
    assert len(rows)==len(probes)
    for n in range(FRAMES):
        text=next((line for a,b,line,*_ in TYPE if a<=n/FPS<b),None)
        assert probes.get(n,{}).get('text')==text,(n,text)
    bounds=np.array([[float(r[k]) for k in ('minX','minY','maxX','maxY')] for r in rows])
    bounds*=np.array([9/16,16/9,9/16,16/9])
    assert (bounds[:,0]>=60).all() and (bounds[:,2]<=886).all()
    assert (bounds[:,1]>=288).all() and (bounds[:,3]<=1440).all()
    return {'marks':len(TYPE),'frames':len(probes),'extents':[round(float(n),1) for n in
            [bounds[:,0].min(),bounds[:,1].min(),bounds[:,2].max(),bounds[:,3].max()]]}


def picture():
    # A near-full portrait strip for every second, plus a larger strike proof for each paper.
    strip=Image.new('RGB',(8*238,7*442),'#14191a')
    labels=Image.new('RGB',(3*464,13*182),'#14191a')
    pen=ImageDraw.Draw(strip)
    caps=ImageDraw.Draw(labels)
    marks={min(round((b-.08)*FPS),round((hit+.105)*FPS)):(j,cy)
           for j,(_,b,_,hit,cy,_) in enumerate(TYPE)}
    counts=0
    means=[]
    diffs=[]
    prev=None
    with av.open(str(FILM)) as file:
        file.streams.video[0].thread_type='AUTO'
        for n,frame in enumerate(file.decode(video=0)):
            assert frame.pts*frame.time_base*FPS==n,(n,frame.pts)
            small=frame.reformat(width=270,height=480,format='gray').to_ndarray()
            means.append(float(small.mean()/255))
            if prev is not None:
                diffs.append(float(np.abs(small.astype(np.int16)-prev).mean()))
            prev=small
            if n%FPS==0 or n in marks or n==FRAMES-1:
                im=frame.to_image()
                if n%FPS==0 or n==FRAMES-1:
                    k=n//FPS if n<FRAMES-1 else LENGTH
                    x=(k%8)*238+2
                    y=(k//8)*442
                    strip.paste(im.resize((234,416),Image.Resampling.LANCZOS),(x,y+19))
                    pen.text((x+1,y+2),f'{n/FPS:.2f}',fill='#ffdfac')
                if n in marks:
                    j,cy=marks[n]
                    x=(j%3)*464+3
                    y=(j//3)*182
                    crop=im.crop((18,cy-155,928,cy+155))
                    labels.paste(crop.resize((455,155),Image.Resampling.LANCZOS),(x,y+19))
                    caps.text((x+1,y+2),f'{n/FPS:.2f}',fill='#ffdfac')
                    counts+=1
    strip.save(PROOF/'filmstrip.jpg',quality=95,subsampling=0)
    labels.save(PROOF/'letterpress.jpg',quality=95,subsampling=0)
    assert len(means)==FRAMES and counts==len(TYPE)
    assert min(means)>.05 and max(means)<.85,(min(means),max(means))
    assert min(diffs)>0,[(n,x) for n,x in enumerate(diffs) if x==0]
    for start in range(len(diffs)-17):
        assert max(diffs[start:start+18])>.28,('check stillness',start/FPS)
    return {'frames':len(means),'luma_range':[min(means),max(means)],
            'min_delta':min(diffs),'duplicates':diffs.count(0),'letterpress':read_slips()}


if __name__=='__main__':
    PROOF.mkdir(exist_ok=True,parents=True)
    video,audio=streams(FILM)
    assert (video['codec_name'],video['width'],video['height'],video['pix_fmt'],video['color_space'],
            video['avg_frame_rate'],video['r_frame_rate'])==('h264',1080,1920,'yuv420p','bt709','60/1','60/1')
    assert (audio['codec_name'],audio['sample_rate'],audio['channels'])==('aac','48000',2)
    assert all(float(st['start_time'])==0 and float(st['duration'])==LENGTH for st in [video,audio])
    result={'file':FILM.name,'bytes':FILM.stat().st_size,'duration':LENGTH,'audio':sound(),'picture':picture()}
    print(json.dumps(result))
    (PROOF/'check.json').write_text(json.dumps(result,indent=2))
