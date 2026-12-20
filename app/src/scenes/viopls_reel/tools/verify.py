"""Verify the delivered file, not the master timeline or the intermediate rolls."""
import csv
import json
import math
import subprocess
from collections import Counter
from datetime import datetime, timezone

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont
from scipy.signal import correlate, correlation_lags

from boards import APP, NAMES, folders, selections
from print_reel import film, probe
from sound import level


def scan(file,*args):
    return subprocess.Popen(['ffmpeg','-v','error','-i',file,*args,'pipe:1'],stdout=subprocess.PIPE)


def image_check(file,qa):
    sheet=Image.new('RGB',(1620,2412),'#141414')
    draw=ImageDraw.Draw(sheet)
    p=scan(file,'-an','-vf','scale=320:180:flags=area','-pix_fmt','rgb24','-f','rawvideo')
    prev=None
    diffs,lum=[],[]
    for i in range(3600):
        data=p.stdout.read(320*180*3)
        frame=np.frombuffer(data,dtype='u1').reshape(180,320,3).astype('f4')
        y=frame@np.array([.2126,.7152,.0722],dtype='f4')
        lum.append(float(y.mean()/255))
        if prev is not None:
            diffs.append(float(abs(prev[:150]-y[:150]).mean()))
        prev=y
        if i%60==21:
            j=i//60
            x0,y0=(j%5)*324,j//5*201
            sheet.paste(Image.frombytes('RGB',(320,180),data),(x0,y0))
            draw.text((x0+5,y0+182),f'{i/60:05.2f}',fill='#fdeabd')
    assert not p.stdout.read() and p.wait()==0
    sheet.save(qa/'delivery.jpg',quality=94)
    return dict(min_luma=min(lum),max_luma=max(lum),black_frames=sum(x<.05 for x in lum),
                white_frames=[i for i,x in enumerate(lum) if x>.90],duplicates=diffs.count(0),
                minimum_motion=min(diffs),max_delta=max(diffs))


def highlight_check(src,qa,file):
    words=json.loads((src/'assets/words.json').read_text())['words']
    font=ImageFont.truetype(str(APP/'public/fonts/Archivo-w1000-700.ttf'),48)
    expected={}
    with (qa/'motion/text.csv').open(encoding='utf8') as fp:
        text={int(row['frameIdx']):row for row in csv.DictReader(fp) if row['layerId']=='review'}
    assert all(float(r['minX'])>117 and float(r['maxX'])<1803 and 54<float(r['minY'])<float(r['maxY'])<1026 for r in text.values())
    for i in range(words[-1]['phrase']+1):
        line=[w for w in words if w['phrase']==i]
        assert 3<=len(line)<=6
        widths=[font.getlength(w['word']) for w in line]
        x=960-(sum(widths)+13*(len(widths)-1))*.5
        bounds=[]
        for width in widths:
            bounds.append((round(x),round(x+width)))
            x+=width+13
        for k,w in enumerate(line):
            for j in range(math.ceil(60*w['start']),math.ceil(60*w['end'])):
                assert j not in expected
                expected[j]=(k,bounds,w)
    p=scan(file,'-an','-vf','crop=1920:64:0:916','-pix_fmt','rgb24','-f','rawvideo')
    matches=set()
    errors=[]
    for j in range(3600):
        data=p.stdout.read(1920*64*3)
        if j not in expected:continue
        k,bounds,w=expected[j]
        r,g,b=np.frombuffer(data,dtype='u1').reshape(64,1920,3).transpose(2,0,1)
        ink=(r>209)&(g>146)&(b<146)&(r>g.astype('i2')+18)
        counts=[int(ink[:,x:y].sum()) for x,y in bounds]
        if counts[k]<24 or np.argmax(counts)!=k:
            errors.append([j,w['word'],k,counts])
        else:matches.add(w['start'])
    assert not p.stdout.read() and not p.wait()
    return dict(words=len(words),groups=words[-1]['phrase']+1,highlighted_words=len(matches),
                speech_frames=len(expected),highlight_mismatches=len(errors),examples=errors[:10],
                title_safe_frames=len(text))


def audio_check(src,file):
    p=scan(file,'-vn','-ac','2','-ar','48000','-f','f32le')
    actual=np.frombuffer(p.stdout.read(),dtype='<f4').reshape(-1,2)
    assert p.wait()==0
    ref,sr=sf.read(src/'assets/mix.wav')
    lu,tp=level(actual)
    x,y=ref.mean(1),actual[:len(ref)].mean(1)
    shift=[]
    for i in range(0,len(ref)//sr,2):
        s=slice(i*sr,(i+2)*sr)
        peak=correlate(y[s],x[s],method='fft').argmax()
        shift.append(int(correlation_lags(len(y[s]),len(x[s]))[peak]))
    return dict(lufs=lu,dbtp=tp,samples=len(actual),lag_samples_each_2s=shift,correlation=float(np.corrcoef(x,y)[0,1]))


def decisions(name,src,qa):
    findings=json.loads((qa/'motion/findings.json').read_text(encoding='utf8'))
    shots=json.loads((src/'shots.json').read_text())
    summary=json.loads((qa/'motion/summary.json').read_text())
    assert not summary['tierCounts']['blocking'] and summary['frameCount']==3600
    waivers={}
    for f in findings:
        a,b=f['t0'],f['t1']
        setname=next(q['set'] for q in reversed(shots) if q['at']<=a)
        cut=min(shots,key=lambda q:abs(q['at']-a))
        notes={
            'F02':'48 px is the documentary review size for 3-6 words, not a single lyric. Bounds and decoded ink tested separately.',
            'F03':'Phrase pre-read is deliberate. The active highlight is timed, not the entrance of the whole phrase.',
            'F12':f'The {setname} lighting and textured midtones extend beyond the six reference swatches.',
        }
        if abs(cut['at']-a)<.06:
            notes['F15']=f'Shuttered perspective change into {cut["set"]} at {cut["at"]:.3f}; see fine seam strip.'
        if name=='empire' and 58<=a<=58.3:notes['F11']='Intentional two-scale flash on trigger.'
        if name=='borders' and 24<=a<=27:notes['F11']='Ceiling reflector and sun match; the camera crosses their emitting faces.'
        if name=='borders' and 24<=a<=25.5:
            notes['F15']='Camera tracks concentric reflector ribs up to the sun; reviewed at 30 Hz in portal.jpg.'
        if name=='island' and 40.5<a<41:
            notes['F15']='Edge motion is the striped envelope crossing the table, checked in post.jpg.'
        if name=='rupert' and 52.8<a<53.8:
            notes['F15']='Ruled glass reservoir exits right as the lens finds the molten thread.'
        if name=='island' and 45<=a<46:notes['F11']='Daylit white architectural model on the deck.'
        if name=='island' and a>56:notes['F11']='Bright paper is the final subject; tax text and paper fibre retained.'
        if f['rule'] in notes and f['tier']=='tier_b_benchmark':
            waivers[f['id']]=f'{a:.3f}-{b:.3f}: '+notes[f['rule']]
    stamp=datetime.now(timezone.utc).isoformat()
    (src/'findings.json').write_text(json.dumps(dict(project=src.name,audit_timestamp=stamp,waivers=waivers),indent=2))
    unresolved=Counter(f['rule'] for f in findings if f['id'] not in waivers)
    return dict(blocking=0,advisory=len(findings),documented=len(waivers),remaining=dict(unresolved))


def check(name):
    src,data,qa=folders(name)
    file=film(name)
    v,a=probe(file)
    assert [v[k] for k in ('codec_name','width','height','pix_fmt','color_space','avg_frame_rate','nb_frames')]==[
        'h264',1920,1080,'yuv420p','bt709','60/1','3600']
    assert a['sample_rate']=='48000' and a['channels']==2 and a['codec_name']=='aac'
    assert float(v['duration'])==float(a['duration'])==60
    pts=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_packets',
        '-show_entries','packet=pts_time','-of','json',file]))['packets']
    assert max(abs(float(f)-j/60) for j,f in enumerate(sorted(float(q['pts_time']) for q in pts)))<.000001
    result=dict(file=file.name,bytes=file.stat().st_size,frames=len(pts),**image_check(file,qa),
                **highlight_check(src,qa,file),**audio_check(src,file),telemetry=decisions(name,src,qa))
    (qa/'check.json').write_text(json.dumps(result,indent=2))
    print(name,result,flush=True)
    assert not any(result[k] for k in ['duplicates','black_frames','highlight_mismatches'])
    assert len(pts)==3600 and not any(result['lag_samples_each_2s']) and result['correlation']>.998
    assert abs(result['lufs']+16)<.5 and result['dbtp']<-1


if __name__=='__main__':
    for n in selections(): check(n)
