"""Test the decoded deliverable, including the position of the yellow ink at every word."""
import json
import math
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont
from scipy.signal import correlate, correlation_lags

from master import APP, FILM, SRC, metadata
from review import DEST


def decode(*args):
    return subprocess.Popen(['ffmpeg','-v','error','-i',FILM,*args,'pipe:1'],stdout=subprocess.PIPE)


def filmstrip():
    cols = 5
    canvas = Image.new('RGB',(cols*324,12*205),'#131112')
    draw = ImageDraw.Draw(canvas)
    decoder = decode('-an','-vf','scale=320:180:flags=area','-pix_fmt','rgb24','-f','rawvideo')
    last, delta, y = None, [], []
    for frame in range(3600):
        data = decoder.stdout.read(320*180*3)
        pixels = np.frombuffer(data,dtype=np.uint8).reshape(180,320,3).astype('f4')
        luma = pixels @ np.array([.2126,.7152,.0722],dtype='f4')
        y.append(float(luma.mean()/255))
        if last is not None:
            delta.append(float(np.abs(luma-last).mean()))
        last = luma
        if frame%60==25:
            i = frame//60
            x0, y0 = i%cols*324, i//cols*205
            canvas.paste(Image.frombytes('RGB',(320,180),data),(x0,y0))
            draw.text((x0+3,y0+182),f'{frame/60:05.2f}s',fill='#efdfbc')
    assert not decoder.stdout.read() and decoder.wait()==0
    canvas.save(DEST/'filmstrip.jpg',quality=94)
    return dict(luma_min=min(y),luma_max=max(y),black_frames=sum(v<.05 for v in y),
                duplicate_frames=delta.count(0),min_mean_abs_difference=min(delta))


def captions():
    words=json.loads((SRC/'assets/words.json').read_text())['words']
    font=ImageFont.truetype(str(APP/'public/fonts/Archivo-w1000-700.ttf'),48)
    expected={}
    for phrase in range(42):
        group=[w for w in words if w['phrase']==phrase]
        assert 3<=len(group)<=6
        widths=[font.getlength(w['word']) for w in group]
        start=960-(sum(widths)+13*(len(group)-1))/2
        extents=[]
        for width in widths:
            extents.append((round(start),round(start+width)))
            start+=width+13
        assert extents[0][0]>116 and extents[-1][1]<1804
        for idx,word in enumerate(group):
            for frame in range(math.ceil(word['start']*60), math.ceil(word['end']*60)):
                assert frame not in expected
                expected[frame]=(word,idx,extents)
    decoder=decode('-an','-vf','crop=1920:64:0:916','-pix_fmt','rgb24','-f','rawvideo')
    failures=[]
    confirmed=set()
    for frame in range(3600):
        data=decoder.stdout.read(1920*64*3)
        if frame not in expected:
            continue
        word,idx,extents=expected[frame]
        r,g,b=np.frombuffer(data,dtype='u1').reshape(64,1920,3).transpose(2,0,1)
        gold=(r>206)&(g>146)&(b<149)&(r>g.astype(int)+19)
        hits=[int(gold[:,a:z].sum()) for a,z in extents]
        if hits[idx]<24 or np.argmax(hits)!=idx:
            failures.append((frame,word['word'],idx,hits))
        else:
            confirmed.add(word['start'])
    assert not decoder.stdout.read() and decoder.wait()==0
    return dict(words=len(words),highlighted_words=len(confirmed),speech_frames=len(expected),
                wrong_highlight_count=len(failures),examples=failures[:15])


def audio():
    p=decode('-vn','-ac','1','-ar','48000','-f','f32le')
    actual=np.frombuffer(p.stdout.read(),dtype='f4')
    assert p.wait()==0
    mix,sr=sf.read(SRC/'assets/mix.wav')
    reference=mix.mean(1)
    offsets=[]
    for at in range(0,60,5):
        span=slice(at*sr,(at+5)*sr)
        y,x=actual[span],reference[span]
        cc=correlate(y,x,method='fft')
        offsets.append(int(correlation_lags(len(y),len(x))[cc.argmax()]))
    return dict(lag_samples_per_5s=offsets,decoded_samples=len(actual),
                correlation=float(np.corrcoef(reference,actual[:len(reference)])[0,1]))


if __name__=='__main__':
    v,a=metadata(FILM)
    assert [v[k] for k in ['codec_name','width','height','r_frame_rate','nb_frames','color_space']]==[
        'h264',1920,1080,'60/1','3600','bt709']
    assert a['codec_name']=='aac' and a['channels']==2 and a['sample_rate']=='48000'
    assert float(v['duration'])==float(a['duration'])==60
    result={'file':str(FILM.name),'picture':filmstrip(),'sync':captions(),'audio':audio()}
    report=json.dumps(result,indent=2)
    print(report)
    (DEST/'verification.json').write_text(report)
    assert not result['picture']['black_frames'] and not result['picture']['duplicate_frames']
    assert result['sync']['highlighted_words']==164 and not result['sync']['wrong_highlight_count']
    assert max(map(abs,result['audio']['lag_samples_per_5s']))<48
