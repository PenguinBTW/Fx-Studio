"""Project raw scene camera traces and collapse captured time samples for custom cameras."""
from pathlib import Path
import json
import sys

import numpy as np
from PIL import Image,ImageDraw

root=Path(__file__).resolve().parents[2]
project,run,move,cut=sys.argv[1:5]
dest=root/'.fx/captures'/project
samples=sorted((float(p.stem[2:]),p) for p in (dest/run).glob('f_*.png'))
seam=sorted(sorted(samples,key=lambda p:abs(p[0]-float(cut)))[:8])
frame=lambda p:np.asarray(Image.open(p).convert('RGB').resize((640,360)),np.float32)
strip=Image.new('RGB',(1280,360))
for i,(t,p) in enumerate(seam):
    strip.paste(Image.open(p).resize((320,180)),((i%4)*320,(i//4)*180))
strip.save(dest/'strip_seam.png')
before=frame(max(p for p in seam if p[0]<float(cut))[1])
after=frame(min(p for p in seam if p[0]>=float(cut))[1])
before[:,:,1]=after[:,:,1]
Image.fromarray(before.astype('uint8')).save(dest/'onion_seam.png')
images=sorted(sorted(samples,key=lambda p:abs(p[0]-float(move)))[:5])
ghosts=sum(frame(p)*np.array([i/2,1,2-i/2])*.2 for i,(_,p) in enumerate(images))
Image.fromarray(np.clip(ghosts,0,255).astype('uint8')).save(dest/'onion_motion.png')
page=Image.new('RGB',(1280,1080),'#191b24')
page.paste(strip,(0,0))
page.paste(Image.open(dest/'onion_motion.png'),(0,360))
page.paste(Image.open(dest/'onion_seam.png'),(640,360))
if (dest/'track.json').exists():
    tracks=json.loads((dest/'track.json').read_text())
    plan=Image.new('RGB',(1280,360),'#191b24')
    pen=ImageDraw.Draw(plan)
    for dim in [0,1]:
        b=np.array([p for curve in tracks for p in curve])[:,[2,dim]]
        centre=(b.min(axis=0)+b.max(axis=0))/2
        scale=min([540,291]/np.maximum(np.ptp(b,axis=0),1))
        def project_pt(p):
            return tuple((np.array([p[2],p[dim]])-centre)*scale+[320+dim*640,185])
        for i,curve in enumerate(tracks):
            pen.line([project_pt(p) for p in curve],fill=['#ff7b69','#74ffe4','#73bcff','#fbdf96'][i%4],width=3)
            pen.text(project_pt(curve[0]),str(i+1),fill='white')
        pen.text(project_pt([0,0,0]),'+',fill='yellow')
    plan.save(dest/'cam_godview.png')
    page.paste(plan,(0,720))
page.save(dest/'motionproof.jpg',quality=93)
