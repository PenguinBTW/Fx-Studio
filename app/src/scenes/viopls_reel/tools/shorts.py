"""Assemble the portable portrait screening room from the measured reads and boards."""
import json
from pathlib import Path

from PIL import Image

from boards import END, NAMES, OUT, write
from piano import IDS, SHORTS, paths
from portrait_board import WORLDS
from vertical import film

NOTES={
    'dystopia':('Let the question before the body reveal hang. The camera can stay with the worker until you answer.',
                'The empire and the switch are metaphors. Check the numerical and cell-biology claims before recording.'),
    'parasite':('Change your mind on "Wait". Give warmth, status and approval their own beats.',
                'The parasite analogy is a question, not a diagnosis.'),
    'glass':('Leave a beat after "Indestructible, right?" The change of scale belongs on your answer.',
             'The sphere and the tests are hypothetical. Reword their outcomes as predictions before publication.'),
    'lock':('Keep the list of countries conversational. The register can turn at whatever speed you read the names.',
            'The permission slip is a metaphor, not a formal UN requirement. Membership and diplomatic recognition are different.'),
    'somaliland':('Pause after "Why?" and before "One single signature". The two pens should move at your pace.',
                  'Check current recognition before recording. The five days refer to UN admission, not a test of statehood.'),
    'lease':('Let the objection interrupt the pitch. Pause on "Try it". Leave the final signature line open.',
             'Scratch cut: shortened the island rebuttal and funding offer, and left out the London comparison. This is a thought experiment, not legal advice.')
}
SCORES=['One in the line','The thread','Two names','An offer']


def build():
    items=[]
    credits=[]
    notes=['# Viopls | Portrait cuts',
        'Open `shorts.html`. The numbered films play in sequence. Select Repeat to check a loop. Each paragraph seeks to its current scratch take. Do not try to match the clock when recording.',
        'All six cuts use Kokoro and a sampled upright. No generated effects. Record a clean, unscored take per Short, ideally mono WAV at 48 kHz. Leave pauses and pickups in. Use the reading copy, not the shot timings, as the guide.']
    for n,title in zip(NAMES,SCORES):
        credits.append(f'{n}: {title}')
    for num,n in zip(IDS,SHORTS):
        src,_,qa=paths(n)
        edit=json.loads((src/'edit.json').read_text())
        take=json.loads((src/'assets/words.json').read_text())
        title,idea,_,_,_,score,_=WORLDS[n]
        credits.append(f'{num}: {score}')
        guide,caution=NOTES[n]
        item=dict(id=n,number=num,title=title,score=score,idea=idea,file=film(n).name,
                  duration=edit['duration'],lines=take['lines'],guide=guide,caution=caution,shots=edit['shots'])
        items.append(item)
        with Image.open(qa/'frames/f_0000.00.png') as still:
            still.convert('RGB').resize((540,960),Image.Resampling.LANCZOS).save(OUT/(n+'.jpg'),quality=94)
        heading=f'{num} / {title}'
        copy='\n\n'.join(p['text'] for p in take['lines'])
        write(OUT/'Audio'/n,'Read.md',f'# {heading}\n\n{guide}\n\n## Read\n\n{copy}\n\n## Editorial note (not spoken)\n\n{caution}'+END)
        notes.extend([f'## {heading}',f"`{film(n).name}` | {edit['duration']}s | {len(edit['shots'])} shots | {score}",
                      guide,caution,f'`Audio/{n}/Read.md` is the scratch copy. The original `{take["source"]}` is unchanged.'])
        if (qa/'check.json').exists():
            check=json.loads((qa/'check.json').read_text())
            assert check['file']==film(n).name and check['bytes']==film(n).stat().st_size
            notes.append(f"{check['frames']} frames, {check['telemetry']['inserts']} inserts, {check['lufs']:.2f} LUFS, {check['dbtp']:.2f} dBTP. See `.fx/captures/{src.name}/check.json`.")
    notes.extend(['## Recutting to the new voice',
        'Preserve `Audio/<id>` as the scratch reference. Each folder has the exact Voice and Piano mix stems, timing.json, Performance.mid and Score.pdf. The stems start at the same zero and sum at unity; use the un-ducked Bed.wav under `.fx/captures/<id>_short` when remixing for new speech.',
        'Match a fresh word map to the spoken take, including any changed lines. Retarget cues.txt before rebuilding the edit. The set moves use normalised shot time. Recheck the action, typography, pedal tail, ducking and loudness after retiming.',
        'The register illustrations use public-domain Natural Earth country outlines. See Piano_credit.txt for the performance data and instrument sources.'])
    write(OUT,'Shorts.md','\n\n'.join(notes)+END)
    credit=(OUT.parent/'child_lock_short/Piano_credit.txt').read_text(encoding='utf8').splitlines()
    write(OUT,'Piano_credit.txt','Viopls / Piano cuts\n\n'+'\n'.join(credits)+'\n\n'+'\n'.join(credit[1:])+'\n')
    template=Path(__file__).with_name('shorts.html').read_text(encoding='utf8')
    write(OUT,'shorts.html',template.replace('/*FILMS*/',json.dumps(items).replace('</','<\\/')))


if __name__=='__main__':
    build()
