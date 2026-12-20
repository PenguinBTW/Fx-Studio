"""Make a portable screening page with contact strips and time-linked shot notes."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image

from boards import END, NAMES, NOTES, OUT, TITLES, folders
from print_reel import film, KEYS

LABELS=['Parasite','Rupert\'s Drop','Cartel of Countries','A Private Country']
TREATMENTS=['Brutalist fable','High-speed optics','Cartographic theatre','Architectural satire']
LEADS=[
    'Track the only orange uniform. Every wider shot takes another choice away from its wearer.',
    'The bullet is the distraction. Follow the thread of glass that survives just long enough to become the problem.',
    'A desk lamp becomes the sun over Hargeisa. Back on the table, the terrain stays put while a name disappears.',
    'A model-maker sells you a private country. The punchline is printed on the paper underneath it.'
]
REEL='Viopls_Opening_Minutes_1080p60.mp4'


def assemble():
    # Copy the verified pictures; encode audio once from the four PCM mixes.
    # Joining the individual AAC streams would insert padding at chapter breaks.
    sources=[]
    chapters=[';FFMETADATA1','title=Viopls | Opening minutes','artist=Viopls']
    for i,name in enumerate(NAMES):
        src,_,qa=folders(name)
        check=json.loads((qa/'check.json').read_text())
        assert check['bytes']==film(name).stat().st_size and check['frames']==3600
        assert not (check['duplicates'] or check['black_frames'] or check['highlight_mismatches']
                    or any(check['lag_samples_each_2s']) or check['telemetry']['blocking'])
        sources.extend(['-i',src/'assets/mix.wav'])
        chapters.extend(['[CHAPTER]','TIMEBASE=1/60',f'START={3600*i}',f'END={3600*(i+1)}',
                         f'title=0{i+2} - {TITLES[i]}'])
    target=OUT/REEL
    with tempfile.TemporaryDirectory(dir=OUT) as tmp:
        cuts=Path(tmp)/'pictures.ffconcat'
        meta=Path(tmp)/'titles.ffmeta'
        cuts.write_text('ffconcat version 1.0\n'+''.join(f"file '../{film(n).name}'\nduration 60\n" for n in NAMES))
        meta.write_text('\n'.join(chapters)+'\n',encoding='utf8')
        # Keep picture PTS zero: concat reports a negative start from the unused AAC priming packets.
        subprocess.run(['ffmpeg','-v','error','-y','-copyts','-f','concat','-safe','0','-i',cuts,
            *sources,'-i',meta,'-filter_complex','[1:a][2:a][3:a][4:a]concat=n=4:v=0:a=1[mix]',
            '-map','0:v:0','-map','[mix]','-map_chapters','5','-map_metadata','5','-c:v','copy',
            '-c:a','aac','-ar','48000','-b:a','320k','-movflags','+faststart',target],check=True)
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_chapters',
                                             '-of','json',target]))
    v,a=info['streams'][:2]
    assert float(v['start_time'])==float(a['start_time'])==0
    assert v['nb_frames']=='14400' and v['avg_frame_rate']=='60/1' and float(v['duration'])==float(a['duration'])==240
    assert [float(q['start_time']) for q in info['chapters']]==[0,60,120,180]
    pts=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries',
                                 'packet=pts_time','-of','csv=p=0',target])
    np.testing.assert_allclose(np.sort(np.fromstring(pts,sep=' ')),np.arange(14400)/60,rtol=0,atol=.000001)
    decoded=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',target,'-map','0:a:0',
                            '-ac','1','-ar','48000','-f','f32le','pipe:1']),dtype='<f4')
    for i,n in enumerate(NAMES):
        mix,sr=sf.read(folders(n)[0]/'assets/mix.wav',dtype='float32')
        expected=mix.mean(axis=1).reshape(30,-1)
        segment=decoded[i*60*sr:(i+1)*60*sr].reshape(30,-1)
        worst=min(np.corrcoef(l,r)[0,1] for l,r in zip(expected,segment))
        print(n,'worst 2s correlation',round(worst,6))
        assert worst>.998
    print(target,target.stat().st_size,'bytes')


def build():
    OUT.mkdir(exist_ok=True,parents=True)
    items=[]
    for i,name in enumerate(NAMES):
        src,_,qa=folders(name)
        shots=json.loads((src/'shots.json').read_text())
        script=json.loads((src/'assets/words.json').read_text())
        art=(src/'visual_plan.md').read_text().split('\n\n')[1]
        hero=[0,3.79,18.75,2.61][i]
        def frame(t):
            return Image.open(qa/'frames'/f'f_{t:07.2f}.png').convert('RGB')
        def textfree(t):
            # This is a thumbnail only. The videos retain the entire image.
            shot=frame(t)
            return shot.crop((144,0,1776,918))
        textfree(hero).resize((1216,684),Image.Resampling.LANCZOS).save(OUT/(name+'.jpg'),quality=95)
        strip=Image.new('RGB',(320*len(shots),180))
        for j,q in enumerate(shots):
            t=q['at']
            end=shots[j+1]['at'] if j+1<len(shots) else 60
            between=[x for x in KEYS[i] if t<=x<end]
            ref=min(between,key=lambda x:abs(x-(.52*t+.48*end)))
            strip.paste(textfree(ref).resize((320,180),Image.Resampling.LANCZOS),(320*j,0))
            q['cue']=' '.join(w['word'] for w in script['words'] if t<=w['start']<end)
            q['ref']=ref
        strip.save(OUT/(name+'-shots.jpg'),quality=92)
        items.append(dict(id=name,file=film(name).name,title=TITLES[i],label=LABELS[i],treatment=TREATMENTS[i],
                          lead=LEADS[i],art=art,shots=shots,edit=NOTES[i][0]))
    html=Path(__file__).with_name('screening.html').read_text(encoding='utf8')
    html=html.replace('/*SLATE*/',json.dumps(items).replace('</','<\\/'))
    reel_link=f'<a href="{REEL}">Four-minute reel &#8599;</a>' if (OUT/REEL).is_file() else ''
    (OUT/'index.html').write_text(html.replace('<!--REEL-->',reel_link),encoding='utf8')
    review=['# Viopls | Opening tests 02-05',
            'Open `index.html` for the four revised opening minutes or `shorts.html` for the six companion Shorts. The players work offline in this folder. Each pilot has word-highlighted captions. The Shorts use selective printed phrases.',
            'Kokoro scratch VO and sampled Kawai upright only. The two WAV stems, timing map, performance MIDI and score for each cut are in `Audio/<id>`. These are visual treatments, not fact-checked final cuts. The projects leave the draft scripts untouched.']
    if reel_link:
        review.append(f'For uninterrupted playback, `{REEL}` contains four chapters at 00:00, 01:00, 02:00 and 03:00.')
    for i,q in enumerate(items):
        src,_,qa=folders(q['id'])
        review.extend([f"## 0{i+2} | {q['title']}",f"**{q['treatment']}** | `{q['file']}`",q['art'],q['edit'],
                       f"Project: `app/src/scenes/{src.name}/`. Set `SHOW_SYNC_CAPTIONS` in `opening.ts` to false and re-render to remove only the review captions."])
        if (qa/'check.json').exists():
            r=json.loads((qa/'check.json').read_text())
            review.append(f"{r['frames']} video frames, {r['highlighted_words']}/{r['words']} words verified, {r['lufs']:.2f} LUFS, {r['dbtp']:.2f} dBTP. Report: `.fx/captures/{src.name}/piano/check.json`.")
    review.extend(['## Sources and editorial notes',
                   'The impact, optics, map chamber, streets and documents are original animations or illustrations. The stress bands are illustrative, not scientific output. The atlas and miniature globe use public-domain Natural Earth 1:110m Admin 0 exterior rings (https://www.naturalearthdata.com/).',
                   'The focus in 05 is industrial capability and jurisdiction. The reference to Elon Musk is spoken/captioned only. No likeness or voice imitation.',
                   'For publication, confirm the current recognition status of Somaliland. The printed map is a UN member-state illustration, not a universal cartographic convention. The biology and glass scripts use dramatic shorthand; review the numerical claims and glass-test wording before recording.'])
    (OUT/'Review.md').write_text('\n\n'.join(review)+END,encoding='utf8')


if __name__=='__main__':
    if '--reel' in sys.argv:
        assemble()
    build()
