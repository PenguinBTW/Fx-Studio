"""Render the portrait edit on the 60 Hz presentation grid."""
import json
import subprocess
import sys

from PIL import Image

from voice import APP, QA, SRC

FRAMES=QA.parent/'frames'
SEAMS=[
    [1.05,1.6,2.96,3.28,5.48],
    [7.57,8.34,9.78,10.65,12.79],
    [13.86,16.62,19.06,19.93,21.22],
    [22.90,24.18,25.36,26.38,27.57],
    [29.90,31.42,31.78,33.76,34.87],
    [36.65,37.65,38.36,39.16,41.50],
    [44.26,45.04,47.85,48.43,49.75],
    [50.54,51.22,51.74,52]
]
PALETTE='ink=#111514,green=#18403a,brass=#b7753a,honey=#f1ab63,wood=#714022,red=#b62410,russet=#87251b,flesh=#eb8462,black=#291717,paper=#ffe7b9,ivory=#fff6da,amber=#ffcc7a,scarlet=#dc4929,cream=#dabc89'


def run(task,*opts):
    subprocess.run(['bun','scripts/render.ts',task,'--project',SRC.name,'--url','http://localhost:5391',*opts],
                   cwd=APP,check=True)


def transcript():
    lines=[]
    for i,(start,end,words,hit,_,_) in enumerate(json.loads((SRC/'type.json').read_text())):
        tokens=words.split()
        times=[start+(hit-start)*j/(len(tokens)-1) for j in range(len(tokens)-1)]+[hit,end]
        lines.append(dict(i=i,text=words,start=start,end=end,words=[
            dict(w=w,start=times[n],end=times[n+1]) for n,w in enumerate(tokens)]))
    target=APP/'public/data'/SRC.name/'lyrics.json'
    target.write_text(json.dumps({'lines':lines},indent=2))


if __name__=='__main__':
    for key in sys.argv[1:]:
        if key=='audit':
            transcript()
            run('motion','--from','0','--to','52','--fps','60','--size','450x800','--palette',PALETTE,
                '--samples','1','--out',QA.parent/'motion')
        elif key=='stills':
            run('stills','--1080p','--samples','4','--t',
                '0,0.62,1.63,2.56,3.01,4.69,6.64,8.51,9.96,11.36,13.11,16.83,18.45,19.41,20.77,21.91,23.6,24.29,25.96,26.85,28.89,30.78,32.37,34.18,35.26,37.79,38.53,39.77,41.67,43.84,45.57,47.34,48.89,49.33,50.23,51.41,51.97',
                '--out',QA.parent/'stills')
        else:
            times=[(round(t*60)+j)%3120/60 for t in SEAMS[int(key)] for j in [-12,-9,-6,-3,-1,0,1,4,7,10]]
            file=FRAMES/('seam'+key+'.png')
            run('sheet','--size','360x640','--cols','10','--times',','.join(f'{t:.6f}' for t in times),
                '--samples','1','--out',file)
            sheet=Image.open(file).convert('RGB')
            sheet.thumbnail((1620,1620),Image.Resampling.LANCZOS)
            sheet.save(file.with_suffix('.jpg'),quality=94)
