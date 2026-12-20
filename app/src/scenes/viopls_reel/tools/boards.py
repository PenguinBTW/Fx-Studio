"""Compile the hand-written boards and Kokoro sidecars into Studio projects."""
import json
import sys
from pathlib import Path

APP=Path(__file__).resolve().parents[4]
STUDIO=APP.parent
OUT=STUDIO/'out/Viopls_Piano_Cuts'
NAMES=['empire','rupert','borders','island']
TITLES=['We Might Be a Parasite to Our Own Body',"Could We Create the Perfect Prince Rupert's Drop?",
        'How the Cartel of Countries Preserved Themselves Forever','Could Elon Legally Create His Own Country?']
END="\n\nDon't forget to ground yourself when its time USE THE SKILL and REREAD IT ALL\n"
NOTES=[
    ('Start as a secret, flare on the four rules, leave the trigger hanging. Skip the optional chemistry riff. Preserve all core lines through trigger; the final tissue image anticipates the next spoken reveal.',
     'Concrete-white, iodine, burnt orange. One in the line: a descending step on the upright each time a choice disappears.',
     'If this opens as a microscope shot the reveal is lost. Show the worker at human scale before letting geometry give it away.',
     '12.83-33.96: single worker, dispatch and harvest. Short B needs its own mirror staging.'),
    ('Use the first paragraph through the perfect drop. The scratch line overlaps the original high-speed reconstruction rather than waiting for a separate clip. Dry, amused, then genuinely curious.',
     'Cold sweep, white softboxes, warm copper. The thread: upper figures pass over held notes, returning to the first note at the sphere.',
     'If the bulb breaks on the bullet there is no story. Let its hard outline survive a whole shot after the metal deforms.',
     '3.54-15.19 plus 39.46-54.41: use a vertical drop and a fresh nose-to-tail track, not a crop.'),
    ('Reserve time for the last three words. Skip the bracketed classroom aside and bridge from famously rare to Now pull up, omitting the stranger paragraph in this test. The street is a constructed miniature, not a documentary plate.',
     'Printed ocean, warm ochre, red lacquer. Two names: two piano voices separate and meet again at the last map.',
     'The table alone risks a history lecture. Break the dark room with the sun, then show what is at stake before removing the name. Verify current recognition and population before recording.',
     '17.37-38.97 is the hinge for A; B needs an additional South Sudan side of the comparison.'),
    ('Continuous opening through their taxes. Read as a thought experiment. Keep the deadpan breath before lunch. Named reference is spoken and captioned only.',
     'Turquoise water, warm orange and porcelain. An offer: a major-key sales pitch, answered in the relative minor at the bill.',
     'Do not turn this into a billionaire profile or a second atlas movie. Show control through how a single coloured part dominates the working model.',
     '27.84-52.25: pop-up island to rejected passport. Reframe the form vertically with the same flag above it.')]

# The boards describe moves; these anchors identify what must stay in sync
# if the scratch read is replaced and shots need room to expand.
PICKUPS={
    'empire':[
        ('darkest empire','Keep it confidential. Lose the faces in the ranks, not the orange suit.'),
        ('inches from your face','Move close enough to read the reflected light. Leave the breath before Picture.'),
        ('force you to obey','Drop the pitch, not the volume. The dose has just reached the collar.'),
        ('stripped away','Make this sound routine. The rack takes parts as the job becomes permanent.'),
        ('Ninety-nine','Read the decimal distinctly. Let the shutters fall in waves, then hold the lone seed.'),
        ('walk off the job','Break the march for the question. The missing footfall is the only answer.'),
        ('pull the trigger','One flat statement. Do not explain the last two seconds of tissue yet.')],
    'rupert':[
        ('Bullet hits glass','Two clipped beats. Leave space to see the copper flatten without the head breaking.'),
        ('gentle pinch','Keep gentle small. The jaws barely close; the force travels the other way.'),
        ('give me ten seconds','Address the viewer directly over the winding strip. Ease up at the last perforation.'),
        ('price of admission','Use the gap after just. The polariser carries that pause.'),
        ('self-destruct','Let the red button be the joke; no extra emphasis. Reset on Except.'),
        ('tap water','The falling glass touches the bath. Drop the voice here, then restart with curiosity.'),
        ('get rid of the tail','Last in a group of three. Let the sphere cool all the way to clear on perfect.')],
    'borders':[
        ('as the mountains','Read this as an obvious fact. The line should look fixed before it begins to move.'),
        ('won wars','Space the three verbs over the falling counters. Leave a beat before the date.'),
        ('1945','Settle on the year with the press. Let quietly do the work on the way back out.'),
        ('If you want proof','Shift to an invitation as the lamp becomes the sun. Keep the tilt unhurried.'),
        ('called Somaliland','Name the place without rushing. The storefront and flag get separate reads.'),
        ('own passport','Deliver the list in pairs. The passport arrives after the currency, not on top of its cue.'),
        ("It isn't there",'Leave air after Look for Somaliland. The slip lifts, the place does not move.')],
    'island':[
        ('own country','Ask plainly. The pullback should make the scale of the model a small surprise.'),
        ('thought experiment','Keep the aside conversational while the shipyard comes up.'),
        ('Orbital rockets','One breath across the list; match the climb to the satellite.'),
        ('voting control','Let control land on the single suspended container. Reset before Now.'),
        ('cartoon version','Lighten the tone. The island is literally a removable piece of a kit.'),
        ('fails before lunch','A dry correction. Land the stamp on fails; do not rush lunch.'),
        ('sovereign territory','Slow slightly as the camera reveals the pylons beneath the water.'),
        ('still pays their taxes','Ease off the final words. Give the viewer the bill before the last syllable.')]
}

MOVEMENTS={
    'empire':['Count the line','The intake','One warm seed','The missing step'],
    'rupert':['Upper voice','A thin thread','Falling bead','The circle closes'],
    'borders':['Valley','The rule','Street in daylight','The missing name'],
    'island':['The flag','Port in motion','Island for sale','Rent due']
}


def folders(name):
    project=name+'_pilot'
    return APP/'src/scenes'/project,APP/'public/data'/project,STUDIO/'.fx/captures'/project/'piano'


def selections():
    return [n for n in NAMES if not sys.argv[1:] or n in sys.argv[1:]]


def write(folder,name,content):
    path=folder/name
    if not path.exists() or path.read_text(encoding='utf8')!=content:
        path.write_text(content,encoding='utf8')


def compile_board(name):
    i=NAMES.index(name)
    src,data,qa=folders(name)
    data.mkdir(parents=True,exist_ok=True)
    qa.mkdir(parents=True,exist_ok=True)
    title=TITLES[i]
    v,p,critique,short=NOTES[i]
    def doc(filename,body):
        write(src,filename,f'# {title} | {filename[:-3]}\n\n'+body+END)
    def save(folder,filename,o):
        write(folder,filename,json.dumps(o,indent=2))
    take=json.loads((src/'assets/words.json').read_text())
    words=take['words']
    shots=[]
    for row in (src/'storyboard.md').read_text().splitlines():
        if row.startswith('| ') and row[2].isdigit():
            a,set_name,power,action,sound=(c.strip() for c in row.strip('|').split('|'))
            shots.append(dict(at=round(float(a)*60)/60,set=set_name,power=int(power),action=action,
                              sound=MOVEMENTS[name][int(float(a)//15)]))
    assert shots[0]['at']==0 and all(l['at']<r['at'] for l,r in zip(shots,shots[1:]))
    save(src,'shots.json',shots)
    save(src,'project.json',dict(project=src.name,size=[1920,1080],audio='assets/mix.wav',
         trimToTimeline=True,entries=[dict(scene=src.name+'/opening',id=name,start=0,end=60)]))
    save(data,'words.json',take)
    phrases=[]
    for k in range(1+words[-1]['phrase']):
        group=[dict(w=w['word'],start=w['start'],end=w['end']) for w in words if w['phrase']==k]
        phrases.append(dict(i=k,text=' '.join(w['w'] for w in group),start=group[0]['start'],end=group[-1]['end'],words=group))
    save(data,'lyrics.json',dict(lines=phrases))
    plan=f'Opening test 0{2+i}, 1920 x 1080 at 60 fps. Source: `{take["source"]}`. {len(words)} timed words, {len(phrases)} review phrases. Read the visual plan and shooting board together.\n\n{v}\n\n{p}\n\n## Test the plan\n\n{critique}\n\n## Short potential\n\n{short}\n\n## Voice-led cut list\n\nWindow | Set | Energy / 5 | Spoken entry | Lens, subject and exit\n---|---|---|---|---\n'
    sound=f'{p} Kokoro plus upright only. Target -16 LUFS; no added effects. Speech notch at 2.2 kHz, slow envelope duck. Use piano.py for this cut, not the first-pass sound.py.\n\nTime | Set | Piano phrase\n---|---|---\n'
    for k,q in enumerate(shots):
        a=q['at']
        b=shots[k+1]['at'] if k+1<len(shots) else 60
        cue=' '.join(w['word'] for w in words if a<=w['start']<b)
        plan+=f"{a:.2f}-{b:.2f} | {q['set']} | {q['power']} | {cue} | {q['action']}\n"
        sound+=f"{a:.2f} | {q['set']} | {q['sound']}\n"
    doc('PLAN.md',plan)
    sound+='\n## Recording\n\nKeep the centre dry. Refit phrases in score.cjs to the natural take before reprinting the stem. The original storyboard effects column is retired.'
    doc('sound_design_guide.md',sound)
    cues=[v,'## Recording anchors | 60 s scratch read',
          'Match these actions, not a fixed speaking rate. Extend the camera drift for natural breaths. Times are measured word entrances, not cues to start a new take.']
    for fragment,note in PICKUPS[name]:
        line=next(l for l in take['lines'] if fragment in l['text'])
        index=take['lines'].index(line)
        word=[w for w in words if w['line']==index][len(line['text'].split(fragment,1)[0].split())]
        cues.append(f"**{word['start']:.2f} | {fragment}** - {note}")
    cues.append('## Continuous read')
    cues.extend(f"**{l['start']:.2f}-{l['end']:.2f}** {l['text']}" for l in take['lines'])
    doc('narration_guide.md','\n\n'.join(cues))
    print(name,len(shots),len(words),len(phrases))


if __name__=='__main__':
    for project in selections():compile_board(project)
