"""Render all rolls or selected roll numbers, then assemble the verified picture and sound."""
import json
import subprocess
import sys

from review import run
from voice import LENGTH, OUT, SRC

ROLLS=OUT/'rolls'
FILM=OUT/'Viopls_Child_Lock_Short_1080x1920_60fps.mp4'
FPS=60
MUSIC='Paper Hinge - piano. Performance timing adapted from Werner Goebl, The Vienna 4x22 Piano Corpus (1999), pianist 08, Chopin Op. 10 No. 3. https://doi.org/10.21939/4X22 - CC BY 4.0 https://creativecommons.org/licenses/by/4.0/'


def streams(file):
    return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',file]))['streams']


def render():
    ROLLS.mkdir(exist_ok=True,parents=True)
    order=[]
    boundaries=[0,10,19,28,37,45,LENGTH]
    for i,(a,b) in enumerate(zip(boundaries,boundaries[1:])):
        roll=ROLLS/f'picture_{i}.mov'
        if not sys.argv[1:] or str(i) in sys.argv[1:]:
            run('video','--1080p','--fps',str(FPS),'--samples','8','--shutter','0.50','--noaudio',
                '--from',str(a),'--to',str(b),'--format','prores-422hq','--out',roll)
        video,=streams(roll)
        assert (video['codec_name'],video['width'],video['height'],video['avg_frame_rate'],
                int(video['nb_frames']))==('prores',1080,1920,'60/1',(b-a)*FPS),video
        order.append(f"file '{roll.name}'\n")
        print('Verified:',roll.name,video['nb_frames'],'frames',flush=True)
    (ROLLS/'order.txt').write_text(''.join(order))
    # Studio's raw RGBA -> YUV422 intermediate uses swscale's default 601 coefficients.
    # Convert the matrix for HD delivery and encode the uninterrupted WAV only once.
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0',
        '-i',ROLLS/'order.txt','-i',SRC/'assets/mix.wav','-map','0:v','-map','1:a',
        '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,format=yuv420p',
        '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-r','60','-fps_mode','cfr',
        '-c:v','libx264','-crf','15','-preset','medium','-tune','grain','-x264-params','aq-mode=3',
        '-c:a','aac','-b:a','320k','-ar','48000','-movflags','+faststart',
        '-metadata','title=Your Body Has a Permanent Child Lock','-metadata','artist=Viopls',
        '-metadata','comment='+MUSIC,FILM],check=True)
    print(FILM,FILM.stat().st_size)


if __name__=='__main__':
    render()
