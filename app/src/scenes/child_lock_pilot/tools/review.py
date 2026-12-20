"""Storyboard keys and sub-second seam samples, rendered on the actual film clock."""
import subprocess
import sys
from pathlib import Path

from PIL import Image

APP = Path(__file__).resolve().parents[4]
DEST = APP.parent / '.fx/captures/child_lock_pilot'
BASE = ['bun','scripts/render.ts']
PROJECT = ['--project','child_lock_pilot','--url','http://localhost:5397']
TIMES = [0,1.7,2.87,3.83,5.78,7.62,10.11,12.7,14.5,16.89,18.5,20.45,22.52,25.98,27.38,28.55,
         29.93,31.77,33.54,34.68,35.8,37.35,39.57,41.25,42.63,44.68,46.91,47.99,50.99,52.87,54.19,55.01,56.84,58.93]
SEAMS = [
    [2.32,3.56,5.74,6.12],
    [9.29,13.61,16.71,17.22],
    [19.7,21.03,22.41,24.56],
    [26.88,27.98,29.03,31.64],
    [34.42,35.4,37.91,40.62],
    [42.35,44.49,46.61,47.71],
    [52.5,53.41,54.88,55.36],
    [56.37,56.79,58.37,58.78]
]


def run(*cmd):
    subprocess.run([*BASE,cmd[0],*PROJECT,*cmd[1:]],cwd=APP,check=True)


if __name__=='__main__':
    for code in sys.argv[1:]:
        if code=='keys':
            run('stills','--1080p','--t',','.join(map(str,TIMES)),'--samples','1','--out',str(DEST/'keys'))
            continue
        times=[round(60*at)+i for at in SEAMS[int(code)] for i in range(-14,15,3)]
        out=DEST/f'seam{code}.png'
        run('sheet','--size','800x450','--samples','1','--cols','5','--times',
            ','.join(f'{frame/60:.5f}' for frame in times),'--out',str(out))
        im=Image.open(out).convert('RGB')
        im.thumbnail((1200,1200),Image.Resampling.LANCZOS)
        im.save(out.with_suffix('.jpg'),quality=91)
