"""Review original project captures or decode an entire finished master once for QA."""
import json
import math
from pathlib import Path
import subprocess
import sys

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw
from scipy.signal import correlate

ROOT = Path(__file__).resolve().parents[2]


def sheet(pairs, out, w=380, cols=4):
    h = round(pairs[0][1].height*w/pairs[0][1].width)
    tile = Image.new("RGB", ((w+2)*cols,(h+2)*math.ceil(len(pairs)/cols)))
    for i,(label,im) in enumerate(pairs):
        im = im.resize((w,h),Image.Resampling.LANCZOS)
        d = ImageDraw.Draw(im)
        d.rectangle((0,h-14,54,h),fill='#111111')
        d.text((2,h-14),label,fill='white')
        tile.paste(im,((i%cols)*(w+2),i//cols*(h+2)))
    tile.save(out,quality=94,subsampling=0)
    print(out)


def inspect(movie, folder, cuts):
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',movie]))
    v,a=info['streams']
    fps=round(float(v['r_frame_rate'].split('/')[0])/float(v['r_frame_rate'].split('/')[1]))
    print(v['codec_name'],v['width'],v['height'],fps,v['nb_frames'],v['duration'],
          a['codec_name'],a['channels'],a['sample_rate'],a['duration'])
    assert v['width']==1920 and v['height']==1080 and fps>=30 and a['channels']==2
    assert abs(float(v['duration'])-float(a['duration']))<.04
    d = int(v['nb_frames'])
    sel = [range(0,d,round(fps*.75))]
    for cut in cuts:
        args=[float(x) for x in cut.split(':')]
        start,end=args[:2] if len(args)>1 else [args[0]-.4,args[0]+.4]
        step=max(1,int(round(fps/(args[2] if len(args)>2 else 20))))
        sel.append(range(max(0,round(fps*start)),min(d,round(fps*end)+1),step))
    need={k for r in sel for k in r}
    cmd=['ffmpeg','-loglevel','error','-xerror','-i',movie,'-vf','scale=512:288:flags=area',
         '-pix_fmt','rgb24','-f','rawvideo','pipe:1']
    proc=subprocess.Popen(cmd,stdout=subprocess.PIPE)
    images={}
    means,steps=[],[]
    prev=None
    while buf:=proc.stdout.read(512*288*3):
        i=len(means)
        img=np.frombuffer(buf,np.uint8).reshape((288,512,3))
        if i in need:
            images[i]=Image.fromarray(img)
        mini=img[::3,::3].astype(np.float32)
        means.append(mini.mean())
        steps.append(np.mean(abs(mini-prev)) if prev is not None else 0)
        prev=mini
    assert not proc.wait() and len(means)==d
    print('RGB means',np.round([min(means),max(means)],2),
          'blank',np.nonzero((np.array(means)<1)|(np.array(means)>254))[0][:20],
          'duplicates',np.nonzero(np.array(steps)==0)[0][1:21],
          'largest frame deltas',[(round(int(i)/fps,3),round(float(steps[i]),1)) for i in np.argsort(steps)[-8:]])
    for j,r in enumerate(sel):
        sheet([(f'{k/fps:.3f}',images[k]) for k in r],folder/f'check{j}.jpg',360 if j else 435,5 if j else 4)
    decoded=subprocess.run(['ffmpeg','-hide_banner','-xerror','-i',movie,'-vn','-af','ebur128=peak=true','-f','null','-'],
                           stderr=subprocess.PIPE,check=True)
    print(decoded.stderr.decode(errors='ignore').split('Summary:')[-1].split('[out')[0].strip())
    ref,sr = sf.read(ROOT/'app/src/scenes'/folder.name/'score.wav')
    buf=subprocess.check_output(['ffmpeg','-v','error','-i',movie,'-vn','-ac','2','-ar',str(sr),'-f','f32le','-'])
    audio=np.frombuffer(buf,np.float32).reshape(-1,2)
    for t in [0,len(ref)//2,len(ref)-sr]:
        x=ref[t:t+sr,0]
        y=audio[t:t+sr,0]
        peak=np.argmax(correlate(y,x,method='fft'))-len(x)+1
        print(f'{t/sr:.2f}s: AAC lag {peak} samples')
        assert abs(peak)<sr/fps/2


if __name__=='__main__':
    folder=ROOT/'.fx'/'captures'/sys.argv[1]
    target=sys.argv[2]
    if target.endswith('.mp4'):
        inspect(ROOT/'out'/'showdown'/target,folder,sys.argv[3:])
    else:
        sheet([(f.stem[2:],Image.open(f)) for f in sorted((folder/target).glob('*.png'))],
              folder/(target+'.jpg'),*[int(x) for x in sys.argv[3:]])
