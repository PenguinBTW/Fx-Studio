"""From app: python src/scenes/viopls_reel/tools/vertical.py keys,seams dystopia"""
import csv
import json
import math
import os
import subprocess
import sys
from collections import Counter
from datetime import datetime, timezone

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw

from boards import APP, OUT
from piano import paths, SHORTS, IDS
from print_reel import probe, PALETTES
from verify import audio_check, scan


def film(n):
    return OUT/f'{IDS[SHORTS.index(n)]}_{n.title()}_1080x1920_60fps.mp4'


def run(n,mode,*args):
    src,_,qa=paths(n)
    log=qa/(mode+'.log')
    with log.open('a') as fp:
        r=subprocess.run(['bun','scripts/render.ts',mode,'--project',src.name,'--url',
                          os.getenv('STUDIO_URL','http://localhost:5396'),*map(str,args)],cwd=APP,stdout=fp,stderr=subprocess.STDOUT)
    if r.returncode:
        print(log.read_text(errors='replace')[-1950:])
        r.check_returncode()


def sheet(n,times,label,cols=7):
    qa=paths(n)[2]
    run(n,'sheet','--size','540x960','--samples',1,'--cols',cols,'--times',
        ','.join(f'{t:.6f}' for t in times),'--out',qa/(label+'.png'))
    with Image.open(qa/(label+'.png')) as im:
        im.thumbnail((cols*(216 if label=='keys' else 163),3900),Image.Resampling.LANCZOS)
        im.convert('RGB').save(qa/(label+'.jpg'),quality=94)


def encode(n,edit,render):
    src,_,qa=paths(n)
    folder=qa/'rolls'
    folder.mkdir(exist_ok=True)
    dur=edit['duration']
    playlist=[]
    for i in range(6):
        a,b=i*10,min(dur,i*10+10)
        f=folder/f'{i}.mov'
        if render and str(i) in os.getenv('ROLLS','012345'):
            print(n,'roll',i,flush=True)
            run(n,'video','--size','1080x1920','--fps',60,'--samples',4,'--shutter',.49,'--from',a,'--to',b,
                '--noaudio','--format','prores-422hq','--out',f)
        v=probe(f)[0]
        assert (v['width'],v['height'],int(v['nb_frames']),v['r_frame_rate'])==(1080,1920,60*(b-a),'60/1')
        playlist.append(f"file '{f.name}'\n")
    (folder/'list.txt').write_text(''.join(playlist))
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',folder/'list.txt',
        '-i',src/'assets/mix.wav','-map','0:v','-map','1:a',
        '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,format=yuv420p',
        '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-r','60',
        '-c:v','libx264','-crf','15','-tune','grain','-preset','medium','-x264-params','aq-mode=3',
        '-movflags','+faststart','-c:a','aac','-b:a','320k','-ar','48000',
        '-metadata','title='+edit['title']+' (scratch VO)','-metadata','artist=Viopls',film(n)],check=True)


def audit(n,edit):
    src,_,qa=paths(n)
    report=json.loads((qa/'motion/summary.json').read_text())
    assert not report['tierCounts']['blocking'] and report['frameCount']==edit['duration']*60,report['tierCounts']
    flags=json.loads((qa/'motion/findings.json').read_text())
    decisions={}
    for f in flags:
        if f['tier']!='tier_b_benchmark':continue
        a=f['t0']
        q=next(q for q in reversed(edit['shots']) if q['at']<=a)
        reason={'F02':'Measured 108 px mobile insert, rather than a full-width lyric.',
                'F03':'Phrase is prepared up to 75 ms before the highlighted concept.',
                'F12':f'Textured surfaces and secondary light in {q["set"]} extend beyond six swatches.'}
        cut=min(edit['shots'],key=lambda x:abs(x['at']-a))
        if abs(cut['at']-a)<.075:reason['F15']='Optical handoff into '+cut['id']+'; compare the fine strip.'
        if n=='dystopia' and 57.8<a<58:reason['F15']='Macro move onto the circular brass contact for replay; release.jpg shows a continuous move.'
        if n=='lock' and 46.8<a<47:reason['F15']='The paper insert clears the chair in this frame; see chairs.jpg.'
        if n=='glass' and q['id']=='heat':reason['F11']='The bead is incandescent; the cooler rim and dark field remain distinct.'
        if n=='glass' and q['id']=='diamond':reason['F11']='The bench softboxes reflect off the sphere below the dark diamond point.'
        if n=='lease':
            surfaces={'myth':'envelope','payroll':'pay packets','key':'porcelain control panel','sheds':'unroofed plaster walls',
                      'lost':'remaining envelopes','approach':'lease paper','deal':'amendment paper','denied':'airmail envelope'}
            if q['id'] in surfaces:reason['F11']=f"Sunlit {surfaces[q['id']]} in the architectural model; ink and edges retain contrast."
        if f['rule'] in reason:decisions[f['id']]=f"{a:.3f}-{f['t1']:.3f} / {q['id']}: "+reason[f['rule']]
    (src/'findings.json').write_text(json.dumps(dict(project=src.name,audit_timestamp=datetime.now(timezone.utc).isoformat(),waivers=decisions),indent=2))
    left=Counter(f['rule'] for f in flags if f['id'] not in decisions)
    with (qa/'motion/text.csv').open(encoding='utf8') as fp:
        rows=[r for r in csv.DictReader(fp) if r['layerId']=='insert']
    assert rows
    for r in rows:
        x,y,w,h=[float(r[k]) for k in ['minX','minY','maxX','maxY']]
        assert 60<=x*9/16<w*9/16<=886 and 288<=y*16/9<h*16/9<=1440,r
    assert {r['text'] for r in rows}=={i['text'] for i in edit['captions']}
    print(n,'advisories',left,[(f['rule'],round(f['t0'],2)) for f in flags if f['rule']!='F13' and f['id'] not in decisions][:25])
    return dict(blocking=0,frames=report['frameCount'],safe_insert_frames=len(rows),inserts=len(edit['captions']),remaining=dict(left))


def verify(n,edit):
    src,_,qa=paths(n)
    f=film(n)
    dur=edit['duration']
    v,a=probe(f)
    assert [v[k] for k in ('codec_name','width','height','pix_fmt','color_space','avg_frame_rate','nb_frames')]==[
        'h264',1080,1920,'yuv420p','bt709','60/1',str(60*dur)]
    assert a['sample_rate']=='48000' and a['channels']==2 and a['codec_name']=='aac'
    assert float(v['duration'])==float(a['duration'])==dur
    pts=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',f])
    np.testing.assert_allclose(np.sort(np.fromstring(pts,sep=' ')),np.arange(60*dur)/60,rtol=0,atol=.000001)
    p=scan(f,'-an','-vf','scale=180:320:flags=area','-pix_fmt','rgb24','-f','rawvideo')
    strip=Image.new('RGB',(8*182,math.ceil(dur/8)*338),'#171818')
    draw=ImageDraw.Draw(strip)
    prev=None
    delta=[];luma=[]
    for j in range(60*dur):
        data=p.stdout.read(180*320*3)
        y=np.frombuffer(data,dtype='u1').reshape(320,180,3)@np.array([.2126,.7152,.0722],dtype='f4')
        luma.append(float(y.mean()/255))
        if prev is not None:delta.append(float(abs(prev[:184]-y[:184]).mean()))
        prev=y
        if j%60==16:
            k=j//60;x=k%8*182;top=k//8*338
            strip.paste(Image.frombytes('RGB',(180,320),data),(x,top))
            draw.text((x+5,top+320),str(k),fill='#ffe8ce')
    assert not p.stdout.read() and not p.wait()
    strip.save(qa/'delivery.jpg',quality=94)
    audio=audio_check(src,f)
    voice,sr=sf.read(OUT/'Audio'/n/'Voice.wav')
    piano,pr=sf.read(OUT/'Audio'/n/'Piano.wav')
    mix,mr=sf.read(src/'assets/mix.wav')
    assert sr==pr==mr==48000 and np.max(abs(mix-voice[:,None]-piano))<.000001
    onset=float(np.flatnonzero(abs(voice)>.01*max(abs(voice)))[0]/sr)
    r=dict(file=f.name,bytes=f.stat().st_size,frames=dur*60,min_luma=min(luma),max_luma=max(luma),black_frames=sum(y<.05 for y in luma),
           duplicates=delta.count(0),minimum_motion=min(delta),first_voice=onset,**audio,telemetry=audit(n,edit))
    (qa/'check.json').write_text(json.dumps(r,indent=2))
    print(n,r,flush=True)
    assert not r['black_frames'] and not r['duplicates'] and onset<.1 and max(luma)<.90
    assert abs(r['lufs']+14)<.4 and r['dbtp']<-1 and not any(r['lag_samples_each_2s']) and r['correlation']>.998


def review(n,task):
    src,_,qa=paths(n)
    edit=json.loads((src/'edit.json').read_text())
    shots=edit['shots'];dur=edit['duration']
    times=[q['at'] for q in shots]+[dur]
    if task=='keys':
        sheet(n,[0]+[a+(b-a)*v for a,b in zip(times,times[1:]) for v in [.26,.79]]+[dur-.08],'keys')
    elif task=='seams':
        for i in range(1,len(shots),8):
            sheet(n,[t+j/60 for t in times[i:min(i+8,len(shots))] for j in [-10,-6,-3,-1,0,3,6,10]],'seam'+str(i//8),8)
    elif task=='stills':
        (qa/'frames').mkdir(exist_ok=True)
        run(n,'stills','--size','1080x1920','--samples',1,'--t',','.join(f'{t:.3f}' for t in [0]+[(a+b)/2 for a,b in zip(times,times[1:])]),'--out',qa/'frames')
    elif task=='flight':
        k=[16,13,20,4,16,11][SHORTS.index(n)]
        a,b=times[k]+.03,times[k+1]-.03
        run(n,'godview','--from',a,'--to',b,'--size','540x960','--out',qa/'flight')
        run(n,'onion','--from',(a+b)*.5-.16,'--to',(a+b)*.5+.16,'--frames',4,'--size','540x960','--out',qa/'flight')
    elif task=='motion':
        colors=[PALETTES[0],'57161a,ba643a,eed79e,291310,b2814b,fff3e2',PALETTES[1],PALETTES[2],PALETTES[2],PALETTES[3]]
        run(n,'motion','--from',0,'--to',dur,'--size','540x960','--fps',60,'--samples',1,
            '--palette',','.join(f'ink{j}=#{c}' for j,c in enumerate(colors[SHORTS.index(n)].split(','))),'--out',qa/'motion')
        audit(n,edit)
    elif task=='audit':audit(n,edit)
    elif task in ['print','mux']:encode(n,edit,task=='print')
    elif task=='verify':verify(n,edit)
    else:raise ValueError(task)
    print(n,task,'ready',flush=True)


if __name__=='__main__':
    for name in sys.argv[2:] or SHORTS:
        for step in sys.argv[1].split(','):review(name,step)
