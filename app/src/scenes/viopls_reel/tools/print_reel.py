"""Run from app: python src/scenes/viopls_reel/tools/print_reel.py keys empire"""
import json
import os
import subprocess
import sys
from pathlib import Path

from PIL import Image

from boards import APP, NAMES, OUT, TITLES, folders

URL=os.getenv('STUDIO_URL','http://localhost:5391')
PALETTES=['252c2b,dbd4ba,ff7623,606768,fff7dc,951c1f','0a2130,91cde4,ecfbff,eb7340,4e6571,efb763',
          '1c282d,ecca92,8e4734,86bada,e6e8c9,b08154','144563,ff6424,fcf7e4,6ac7c5,1d252d,c7905f']
KEYS=[
    [0,1.8,4.78,6.4,9.6,11.4,13.02,14.61,16.8,18.43,20.62,22.32,24.45,26.82,28.69,31.42,33.7,35.18,37.15,40.52,42.81,46,47.79,51.23,52.8,55.4,56.35,57.74,58.36,59.83],
    [0,1.84,3.79,4.28,5.79,6.78,7.6,9.71,10.97,11.98,12.82,14.7,16.43,18.4,20.2,23.18,25,27.78,29.5,31.88,34.37,35.95,37.7,39.31,41.2,42.8,43.64,44.93,46.7,47.81,49.71,51.8,53.5,54.2,57.35,59.92],
    [0,2.52,4.57,6.5,8.42,10.1,11.84,13.61,15.82,17.75,18.75,20.89,22.63,24.76,25.72,27.1,29.63,31.53,34.75,36.9,38.58,39.85,41.94,42.61,43.51,45.88,47.3,48.8,51.45,53.34,54.45,56.96,58.12,59.91],
    [0,2.61,3.65,6.52,8.91,10.6,12.75,14.66,15.93,16.9,17.77,19.1,20.84,22.9,24.33,26.97,28.68,31.44,33.37,34.92,35.93,36.98,39.42,41.36,42.37,43.81,44.65,45.47,47.74,49.52,51.92,52.67,54.89,56.2,58.4,59.91]]


def probe(path):
    return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',path]))['streams']


def film(name):
    return OUT/f'0{NAMES.index(name)+2}_{name.capitalize()}_1080p60.mp4'


def run(name,task,*args):
    src,_,qa=folders(name)
    with (qa/(task+'.log')).open('a',encoding='utf8') as log:
        result=subprocess.run(['bun','scripts/render.ts',task,'--project',src.name,'--url',URL,*map(str,args)],
                              cwd=APP,stdout=log,stderr=subprocess.STDOUT)
    if result.returncode:
        print((qa/(task+'.log')).read_text(errors='replace')[-2400:])
        result.check_returncode()


def sheet(name,times,label,cols,width):
    dest=folders(name)[2]/(label+'.png')
    run(name,'sheet','--size','960x540','--samples',1,'--cols',cols,'--times',
        ','.join(f'{t:.5f}' for t in times),'--out',dest)
    with Image.open(dest) as png:
        rgb=png.convert('RGB')
        rgb.thumbnail((width,4600),Image.Resampling.LANCZOS)
        rgb.save(dest.with_suffix('.jpg'),quality=94)


def review(name,task):
    src,data,qa=folders(name)
    for folder in [qa/'frames',qa/'rolls']:
        folder.mkdir(parents=True,exist_ok=True)
    idx=NAMES.index(name)
    shots=json.loads((src/'shots.json').read_text())
    if task=='keys':
        sheet(name,KEYS[idx],'keys',4,1800)
    elif task=='stills':
        run(name,'stills','--1080p','--samples',1,'--t',','.join(map(str,KEYS[idx])),'--out',qa/'frames')
    elif task=='seams':
        times=[q['at'] for q in shots[1:]]
        for j in range(0,len(times),8):
            sheet(name,[t+i/60 for t in times[j:j+8] for i in [-12,-8,-4,-1,0,4,8,12]],f'seam{j//8}',8,1760)
    elif task=='motion':
        run(name,'motion','--from',0,'--to',60,'--size','960x540','--fps',60,'--samples',1,
            '--palette',','.join(f'ink{j}=#{c}' for j,c in enumerate(PALETTES[idx].split(','))),'--out',qa/'motion')
    elif task in ['print','mux']:
        rolls=qa/'rolls'
        entries=[]
        for j in range(6):
            roll=rolls/f'{j}.mov'
            if task=='print' and str(j) in os.getenv('ROLLS','012345'):
                print(name,'roll',j,flush=True)
                run(name,'video','--1080p','--from',10*j,'--to',10*(j+1),'--fps',60,'--samples',4,
                    '--shutter',.51,'--noaudio','--format','prores-422hq','--out',roll)
            info=probe(roll)[0]
            assert [info[k] for k in ('width','height','nb_frames','r_frame_rate')]==[1920,1080,'600','60/1']
            entries.append(f"file '{roll.name}'\n")
        (rolls/'list.txt').write_text(''.join(entries))
        subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',rolls/'list.txt',
           '-i',src/'assets/mix.wav','-map','0:v','-map','1:a',
           '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,format=yuv420p',
           '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-r','60',
           '-c:v','libx264','-tune','grain','-crf','15','-preset','medium','-x264-params','aq-mode=3',
           '-movflags','+faststart','-c:a','aac','-b:a','320k','-ar','48000',
           '-metadata','title='+TITLES[idx]+' (scratch VO)','-metadata','artist=Viopls',film(name)],check=True)
    else:
        raise ValueError(task)
    print(name,task,'ready',flush=True)


if __name__=='__main__':
    for n in sys.argv[2:] or NAMES:
        for step in sys.argv[1].split(','):review(n,step)
