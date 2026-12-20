"""Print exact-length f(x) segments, verify frame counts, then concatenate without re-encoding."""
import argparse
from pathlib import Path
import subprocess
import wave

ROOT = Path(__file__).resolve().parents[2]
cli = argparse.ArgumentParser()
cli.add_argument('project')
cli.add_argument('name')
cli.add_argument('--run', default='print1')
cli.add_argument('--step', type=int, default=9)
cli.add_argument('--fps', type=int, default=60)
cli.add_argument('--shutter', type=float, default=.5)
cli.add_argument('--port', type=int, default=5419)
args = cli.parse_args()
folder = ROOT/'.fx'/'captures'/args.project/args.run
folder.mkdir(exist_ok=True, parents=True)
score = ROOT/'app/src/scenes'/args.project/'score.wav'
with wave.open(str(score)) as wav:
    frames = round(wav.getnframes()/wav.getframerate()*args.fps)
    assert wav.getnframes()*args.fps==wav.getframerate()*frames


def count(path):
    if not path.exists():
        return 0
    n = subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames',
                        '-of','csv=p=0',path],capture_output=True).stdout.strip()
    return int(n) if n.isdigit() else 0


paths = []
step = args.fps*args.step
for a in range(0,frames,step):
    b = min(frames,a+step)
    path = folder/f'reel{a:05d}.mp4'
    paths.append(path)
    if count(path)==b-a:
        continue
    print(path,a,b,flush=True)
    cmd=['bun','scripts/render.ts','video','--project',args.project,'--url',f'http://localhost:{args.port}',
         '--1080p','--from',str(a/args.fps),'--to',str(b/args.fps),'--fps',str(args.fps),
         '--samples','4','--shutter',str(args.shutter),'--crf','14','--noaudio','--out',path.relative_to(ROOT).as_posix()]
    with path.with_suffix('.log').open('wb') as log:
        subprocess.run(cmd,stdout=log,stderr=subprocess.STDOUT,check=True,cwd=ROOT/'app')
    n=count(path)
    assert n==b-a,(n,b-a)

concat = folder/'join.txt'
concat.write_text(''.join(f"file '{p.name}'\n" for p in paths))
master = ROOT/'out'/'showdown'/args.name
subprocess.run(['ffmpeg','-n','-v','error','-f','concat','-safe','0','-i',concat,'-i',score,'-map','0:v','-map','1:a',
                '-c:v','copy','-c:a','aac','-b:a','320k','-ar','48000','-movflags','+faststart',master],check=True)
assert count(master)==frames
print(master,frames)
