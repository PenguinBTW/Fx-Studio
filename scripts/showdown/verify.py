"""Final delivery QC: exact video presentation intervals at reel joins and audio packet continuity."""
from fractions import Fraction
from pathlib import Path
import json
import subprocess

root=Path(__file__).resolve().parents[2]
targets=[('01_minecraft_ice',28),('02_anime_sakuga',22),('03_graphic_novel',22.5),('04_event_horizon',28),('05_opaline',15)]
for name,seconds in targets:
    path=root/'out/showdown'/(name+'.mp4')
    f=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
        'packet=stream_index,pts,duration:stream=index,codec_name,width,height,pix_fmt,duration,channels,sample_rate,bit_rate,time_base,avg_frame_rate',
        '-of','json',path]))
    v,a=f['streams']
    assert (v['width'],v['height'],v['pix_fmt'],v['avg_frame_rate'],v['codec_name'])==(1920,1080,'yuv420p','60/1','h264')
    assert (a['codec_name'],a['channels'],a['sample_rate'])==('aac',2,'48000')
    assert float(v['duration'])==float(a['duration'])==seconds
    packets=f['packets']
    stamps=sorted(p['pts'] for p in packets if p['stream_index']==v['index'])
    assert len(stamps)==round(seconds*60)
    tick=Fraction(v['time_base'])
    assert all(abs(tick*val-Fraction(i,60))<Fraction(1,10000) for i,val in enumerate(stamps))
    audio=[p for p in packets if p['stream_index']==a['index']]
    assert all(cur['pts']==prev['pts']+prev['duration'] for prev,cur in zip(audio,audio[1:]))
    assert (audio[-1]['pts']+audio[-1]['duration'])*Fraction(a['time_base'])==seconds
    print(f'{name:22s} {seconds:4.1f}s {len(stamps):4d} frames, {int(a["bit_rate"])/1000:3.0f} kb/s AAC, {path.stat().st_size/1e6:5.1f} MB. PTS OK.')
