"""Export independent 10-second rolls, verifying each roll before the one AAC encode."""
import json
import subprocess
import sys
from pathlib import Path

from review import APP, run

OUT = APP.parent/'out/child_lock_pilot'
REELS = OUT/'chunks'
SRC = APP/'src/scenes/child_lock_pilot'
FILM = OUT/'Viopls_Child_Lock_Pilot_1080p60.mp4'


def metadata(file):
    return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams',
                                               '-of','json',file]))['streams']


def master():
    REELS.mkdir(parents=True,exist_ok=True)
    order = []
    for i in range(6):
        start = 10*i
        roll = REELS/f'roll{i}.mov'
        if not sys.argv[1:] or str(i) in sys.argv[1:]:
            run('video','--1080p','--fps','60','--samples','8','--shutter','0.52','--noaudio',
                '--from',str(start),'--to',str(start+10),'--format','prores-422hq','--out',str(roll))
        info = metadata(roll)[0]
        assert (info['width'],info['height'],info['nb_frames'],info['r_frame_rate']) == (1920,1080,'600','60/1'), info
        order.append(f"file '{roll.name}'\n")
    (REELS/'list.txt').write_text(''.join(order))
    # Studio's RGB -> ProRes path uses swscale's default 601 coefficients. Convert
    # the matrix, not just the tag, for a color-managed 709 delivery.
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0',
        '-i',REELS/'list.txt','-i',SRC/'assets/mix.wav','-map','0:v','-map','1:a',
        '-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,format=yuv420p',
        '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-r','60',
        '-c:v','libx264','-tune','grain','-crf','15','-preset','medium','-x264-params','aq-mode=3',
        '-movflags','+faststart','-c:a','aac','-b:a','320k','-ar','48000',
        '-metadata','title=Your Body Has a Permanent Child Lock - Scratch VO',
        '-metadata','artist=Viopls',FILM],check=True)
    print(FILM, FILM.stat().st_size)


if __name__=='__main__':
    master()
