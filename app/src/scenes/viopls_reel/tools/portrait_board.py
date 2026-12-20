"""Resolve editable thought anchors against a take. A cut belongs to a phrase, not a second."""
import json
import re
import sys
from boards import END, write
from piano import paths, SHORTS, IDS, OUT

WORLDS={
    'dystopia':('A bomb in every cell','The uniform is a cell. Keep the scale secret until the accusation.',
        'Cast concrete, iodine orange, lacquer, then soft crimson tissue. A round collar button becomes a red nucleus.',
        'An orange worker in a live collar','Do not let the reveal become a generic anatomy cut. Repeat the circular fitting and show what it costs to remove the wire.',
        'The missing step','industrial'),
    'parasite':('Who is controlling whom?','The apparent pilot is a marionette. The same wire feeds it and controls it.',
        'A two-storey theatre of carved walnut, gold wire, a porcelain mask and red velvet. The upper room receives power from a living basement.',
        'An ivory marionette above the stage','Show both ends of the rig before turning it over. A mere upside-down camera would not explain agency.',
        'In the mirror','theatre'),
    'glass':('The perfect drop','Remove the tail and the weak point moves inside the sphere.',
        'One steel optics bench. Copper against glacier blue, then a bright molten bead inside the test ring.',
        'The face of a copper bullet against the bulb','This is a proposed experiment. Let the unbroken surface read before exposing the core. No laboratory footage claims.',
        'After the pinch','optics'),
    'lock':('The 1945 lock','The people who can admit another member are protecting their own maps.',
        'A council table ending in a locked admissions ledger. Red lacquer, leather, cut brass and printed political maps.',
        'A date press bearing 1945','Use named maps and actual country outlines. Carry the crack between sheets instead of animating unrelated flags.',
        'The closed door','register'),
    'somaliland':('Five days. Thirty years.','Time is not the deciding factor. Two entries in one register take very different paths.',
        'A hand-bound admission register, brass date leaves, the street behind the file, and a pair of signature lines in different states.',
        'A paper date block over a South Sudan file','Do not conflate recognition with UN membership. The two-file comparison is the argument, not a test of national merit.',
        'On the register','register'),
    'lease':('The country you cannot buy','A leased parcel grows into a bargaining position only because the factories sit outside it.',
        'A bright architectural site model fastened to a lease. Orange roof tiles take over a white shoreline; a payroll conveyor depends on one removable component.',
        'A miniature island and its planted flag','The coast must stay put when the factories stop. Separate a hypothetical negotiation from a guaranteed legal outcome.',
        'The last tenant','architect')
}


def clean(word):
    return re.sub('[^a-z0-9]','',word.lower())


def plan(name):
    src,data,qa=paths(name)
    title,idea,world,hero,test,score,stock=WORLDS[name]
    take=json.loads((src/'assets/words.json').read_text())
    duration=take['duration']
    nums=IDS[SHORTS.index(name)]
    header=f'# {nums} | {title}'
    def document(filename,body):
        write(src,filename+'.md',header+'\n\n'+body+END)
    document('PLAN',f'Native 1080 x 1920 at 60 fps. Temporary read: {duration}s. Source: `{take["source"]}`.\n\n'
        f'{idea} {world}\n\nOpen on {hero.lower()} already moving. First reversal by eight seconds. '
        'Never cut to an end card. Return to the premise through the last object.\n\n## Test the plan\n\n'+test)
    document('visual_plan',f'## Visual Architecture Plan\n\nConcept: {idea}\n\nDomain: {world}\n\n'
        '| Abstract concept | Physical metaphor | Material | Change |\n|---|---|---|---|\n'
        f'| Premise | {hero} | {world.split(".")[0]} | Begin inside the action, widen to expose the mechanism. |\n'
        f'| Consequence | {idea} | {world} | Reverse the opening assumption on the return. |\n\n'
        f'## Anti-cliche audit\n\n{test}\n\n## Spatial hierarchy\n\n60%: {hero}, around (475,790). '
        '30%: the mechanism in a second depth plane. 10%: material texture and environmental spill. '
        'Leave 288 above, 480 below, 194 right, 60 left. Set the words in the same physical stock as the props.')
    project=src.name
    write(src,'project.json',json.dumps(dict(project=project,size=[1080,1920],audio='assets/mix.wav',trimToTimeline=True,
          entries=[dict(id=name,scene=project+'/short',start=0,end=duration)]),indent=2))
    if not (src/'cues.txt').exists():return
    words=take['words'];keys=[clean(w['word']) for w in words]
    shots=[];letters=[];j=0
    for line in (src/'cues.txt').read_text().splitlines():
        if not line or line.startswith('#'):continue
        anchor,stage,copy,action=line.split('|')
        seek=list(map(clean,anchor.split()))
        idx=next((k for k in range(j,len(keys)) if keys[k:k+len(seek)]==seek),None)
        if idx is None:raise ValueError((name,anchor,j))
        j=idx+1
        at=words[idx]['start']
        if stage:
            setname,shot,lens,power=stage.split()
            shots.append(dict(at=round((at-.047)*60)/60 if shots else 0,set=setname,id=shot,mm=int(lens),power=int(power),
                              action=action,anchor=anchor,index=idx))
        if copy:
            assert len(copy.split())<=3
            start=max(0,at-.075) if letters else 0
            if letters:letters[-1]['end']=min(letters[-1]['end'],start)
            hits=[]
            for token in copy.split():
                k=next((k for k in range(idx,min(idx+7,len(keys))) if keys[k]==clean(token)),None)
                hits.append(words[k]['start'] if k is not None else None)
            letters.append(dict(start=start,hit=at,end=min(at+1.5,duration-.17),text=copy,hits=hits))
    assert all(r['end']-r['start']>.34 for r in letters)
    board='Native portrait. Focus enters and exits near (475,790); continuous action through the middle, a short turn at the end. Lens in mm, energy / 5.\n\nWindow | Set | Lens | Energy | Action | Cue\n---|---|---|---|---|---\n'
    notes='Read naturally. Do not chase these provisional times. Keep the first claim close, build quickly, let the reversal breathe. The printed words can be regenerated separately.\n'
    for i,q in enumerate(shots):
        nextq=shots[i+1] if i+1<len(shots) else dict(at=duration,index=len(words))
        t,u=q['at'],nextq['at'];assert 0.52<u-t<6.55,(name,t,u,q)
        q['cue']=' '.join(w['word'] for w in words[q['index']:nextq['index']])
        board+=f"{t:.2f}-{u:.2f} | {q['set']} | {q['mm']} | {q['power']} | {q['action']} | {q['cue']}\n"
        delivery='Keep the momentum into the next thought.' if q['power']>=4 else 'Let this land. Extend the drift if you pause.'
        notes+=f"\n### {t:.2f}-{u:.2f}: {q['anchor']}\n\n> {q['cue']}\n\n{q['action']} {delivery}\n"
    document('storyboard',board)
    document('narration_guide',notes+'\n## Read copy\n\n'+'\n\n'.join(l['text'] for l in take['lines']))
    document('sound_design_guide',f'0-{duration}s | {score}. One continuous sampled Kawai upright, light pedal, centre narration. '
        'No effects, synthetic room bed or impact accents. Phrase duck under speech and notch at 2.2 kHz. '
        'Master -14 LUFS; ceiling below -1 dBTP. Leave the last decay free for the loop.\n\n'
        'Use a new dry recording and retime the anchors in cues.txt. Do not stretch the finished mix.')
    write(src,'edit.json',json.dumps(dict(title=title,duration=duration,stock=stock,shots=shots,captions=letters),indent=2))
    write(data,'words.json',json.dumps(take))
    groups=[dict(i=i,start=q['hit'],end=q['end'],text=q['text'],words=[dict(w=q['text'],start=q['hit'],end=q['end'])]) for i,q in enumerate(letters)]
    write(data,'lyrics.json',json.dumps(dict(lines=groups)))
    write(OUT/'Audio'/name,'Read.md',header+'\n\n'+'\n\n'.join(l['text'] for l in take['lines'])+END)
    print(name,duration,len(shots),'shots',len(letters),'inserts',[(round(q['at'],2),q['id']) for q in shots])


if __name__=='__main__':
    for project in sys.argv[1:] or SHORTS:plan(project)
