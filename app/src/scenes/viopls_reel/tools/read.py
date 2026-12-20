"""Run in scratch/warhook_audio/.venv. The pipe marks a caption, not a pause."""
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import resample_poly

SCENES = Path(__file__).resolve().parents[2]
ROOT = SCENES.parents[3]
MODEL = ROOT/'scratch/warhook_audio'
SCRIPTS = ROOT/'Video Drafts/Scripts'
READS = {
    'empire': [
        ("I'm about to describe|the darkest empire|you have ever heard of.",1.11,.26),
        ("And I'm telling you|right up front,|this isn't a metaphor,|and it isn't a sci-fi pitch.",1.21,.18),
        ("Every single rule in it|is physically happening right now,|inches from your face.",1.12,.49),
        ("Picture being born|into this place.",1.05,.29),
        ("From your very first day,|you are pumped full|of chemical signals|that rewrite what you want|and force you to obey.",1.21,.35),
        ("You get assigned|one job for life.|Say you're a farmer.",1.16,.23),
        ("Every part of your body|that isn't strictly necessary|for farming is physically|stripped away, until it is|mathematically impossible for you|to survive on your own|outside the system.",1.23,.41),
        ("You are permanently sterilised.",1.05,.28),
        ("Ninety-nine point nine nine percent|of the population is banned|from ever having children.",1.17,.22),
        ("Only one tiny, hidden,|heavily guarded caste|is allowed to pass anything|on to the future.",1.15,.43),
        ("And just in case|you ever stop listening?|Just in case you ever|decide to walk off the job?",1.21,.33),
        ("An explosive charge|is wired into you|from the day you are born.",1.13,.26),
        ("Step out of line,|and your own neighbours|pull the trigger.",1.07,1.6)],
    'rupert': [
        ("You have almost certainly|seen this exact clip before.",1.14,.2),
        ("Bullet hits glass.|Bullet pancakes into lead dust.",1.08,.24),
        ("Guy grabs the skinny little tail|with a pair of pliers,|gives it a gentle pinch,|and the entire thing vaporises|at four thousand miles an hour.",1.23,.37),
        ('And if you\'re already hovering|over the back button thinking,|"Great, another Prince Rupert\'s|drop explainer," give me ten seconds.',1.21,.24),
        ("Because every single one|of those videos stops|at the exact same punchline.",1.16,.3),
        ("They treat that fragile tail|like it's just...|the price of admission.",1.12,.22),
        ('Like the universe handed us|bulletproof glass and said,|"Sure, you can have it,|as long as there\'s|an embarrassing self-destruct button|hanging off the back."',1.21,.46),
        ("Except it doesn't|have to be there.",1.01,.38),
        ("That tail isn't|a law of glass.",1.08,.17),
        ("It's a side effect|of gravity, and a bucket|of tap water.",1.08,.35),
        ("So using real lab tech|that already exists today,|let's get rid|of the gravity,|get rid of the water,|and get rid of the tail...",1.23,.15),
        ("and find out what happens|if you actually try to build|the perfect Prince Rupert's drop.",1.12,.9)],
    'borders': [
        ("To almost everyone alive,|the countries on a world map|feel as permanent|as the mountains.",1.02,.45),
        ("Except the countries sitting|on that map didn't get there|because they were the nicest.|Or the fairest.",1.11,.27),
        ("They got there because|they won wars, outlasted empires,|and held onto the dirt|underneath their feet.",1.1,.38),
        ("And then, in 1945,|the countries that happened|to be standing|at the finish line|quietly changed the rules|of the game.",1.06,.55),
        ("If you want proof|that the map you've been|staring at your whole life|isn't actually a picture|of reality... look right here.",1.13,.35),
        ("This is a place|on the Horn|of Africa called Somaliland.",1.04,.28),
        ("Six million people.|It has its own capital city.",1.06,.19),
        ("Its own currency,|with its own central bank.|Its own passport.",1.08,.18),
        ("Its own military,|its own police force,|its own flag, and peaceful,|competitive democratic elections|stretching back more than thirty years,|in a region where stability|is famously rare.",1.16,.45),
        ("Now pull up|an official world map.|Look for Somaliland.",1.02,.6),
        ("It isn't there.",.95,1.0)],
    'island': [
        ("Could Elon Musk legally|create his own country?",1.0,.4),
        ("And before we go|a second further,|forget whether you love him|or hate him.",1.16,.21),
        ("The only reason we're using Elon|for this thought experiment|is simple: he is probably|the closest person alive|who could theoretically pull|something like this off.",1.13,.35),
        ("Orbital rockets, global satellite internet,|AI, industrial manufacturing,",1.03,.12),
        ("and the ability to park|a massive corporate war chest|behind a single crazy goal|while keeping voting control.",1.12,.39),
        ("Now, if you ask most people|how a billionaire would start|a country, they immediately picture|the cartoon version.",1.14,.31),
        ("Buy an uninhabited rock|in the Pacific,|draw a flag in Photoshop,|declare independence on social media,|and wait for the UN|to mail over a passport.",1.16,.55),
        ("That fails before lunch.",.96,.47),
        ("Under the UN Convention|on the Law of the Sea,|artificial islands don't even qualify|as sovereign territory.",1.09,.36),
        ("Buying private land|inside an existing nation|just makes you a rich landlord|who still pays their taxes.",1.06,1.05)]
}


def plain(s):
    return re.sub('[^a-z0-9]', '', s.lower())


def trace_source(i,copy):
    script=next(p for p in SCRIPTS.glob(f'{i:02d}_*.md') if 'SHORT' not in p.name)
    src=script.read_text(encoding='utf8').split('---')[1]
    src=re.sub(r'`\\?\[.*?\]`|\*\(.*?\)\*','',src,flags=re.S)
    if i==4:
        src=re.sub('Drop a stranger.*?normal country\\.', '',src,flags=re.S)
    assert plain(src).startswith(plain(' '.join(a for a,_,_ in copy))),script
    return script.name


def speech(text):
    return text.replace('1945','nineteen forty five').replace(' UN',' U N').replace('lead dust','led dust')


def phones(timings,copy):
    parts=[]
    new=True
    for q in timings:
        if q.phoneme==' ':
            new=True
        elif q.phoneme not in '.,;:!?-"':
            if new:
                parts.append([])
            parts[-1].append(q)
            new=False
    units=copy.replace('|',' ').split()
    spans=[len(speech(' '+word).split()) for word in units]
    # espeak joins weak words ("of the", "to be", "out of"). Split on
    # the actual phoneme boundary, without changing the continuous audio.
    split={'ʌvðə':'ð','təbi':'b','fɹʌmðə':'ð','ˌaʊɾəv':'ə','ðætðə':'ð','ɔnðə':'ð','ɪnðə':'ð','fɚðə':'ð'}
    split['\u00e6\u027e\u0259']='\u0259'  # at a
    split['\u0250tw\u02c8\u028cns']='w'  # at once
    split['f\u0279\u028cm\u00f0\u026a']='\u00f0'  # from the
    split['h\u00e6dt\u0259']='t'  # had to
    split['h\u02c8\u00e6zbi\u02d0n']='b'  # has been
    split['f\u025a\u0279\u0259']='\u0259'  # for a
    for i in reversed(range(len(parts))):
        p=parts[i]
        key=''.join(x.phoneme for x in p)
        if key in split:
            at=max(j for j,q in enumerate(p) if q.phoneme==split[key])
            parts[i:i+1]=[p[:at],p[at:]]
    assert sum(spans)==len(parts),(copy,spans,[''.join(x.phoneme for x in p) for p in parts])
    pos=0
    result=[]
    for n in spans:
        result.append((parts[pos][0].start,parts[pos+n-1][-1].end))
        pos+=n
    return result


def read(model,name,copy,source):
    folder=SCENES/(name+'_pilot')/'assets'
    offset=.62 if name=='rupert' else .065
    budget=60-offset-sum(g for _,_,g in copy)
    speed=1
    for attempt in range(3):
        lines=[]
        for text,rate,pause in copy:
            y,sr,times=model.create_timed(speech(text.replace('|',' ')),voice='am_michael',
                                          speed=rate*speed,sentence_pause=.15,clause_pause=.012)
            spans=phones(times,text)
            on=np.flatnonzero(abs(y)>abs(y).max()*.005)
            start,end=max(0,on[0]-500),min(len(y),on[-1]+630)
            lines.append((y[start:end],start,spans))
        adjust=budget*sr/sum(len(y) for y,_,_ in lines)
        print(name, 'speed',round(speed,3),'duration factor',round(adjust,4))
        if abs(adjust-1)<.034: break
        speed/=adjust
    assert .94<adjust<1.06
    ratio=round(adjust*10000)
    audio=np.zeros(sr*60)
    pos=round(sr*offset)
    words,lines_out=[],[]
    phrase=0
    for j,((text,_,gap),(y,start,spans)) in enumerate(zip(copy,lines)):
        y=resample_poly(y,ratio,10000)
        y[:200]*=np.linspace(0,1,200)
        y[-380:]*=np.linspace(1,0,380)
        audio[pos:pos+len(y)]=y
        def at(t):
            return round((pos+np.clip((t*sr-start)*ratio/10000,0,len(y)))/sr,4)
        k=0
        first=len(words)
        for group in text.split('|'):
            assert 3<=len(group.split())<=6,group
            for word in group.split():
                a,b=spans[k]
                if k and a-spans[k-1][1]<.115:a=(a+spans[k-1][1])/2
                if k+1<len(spans) and spans[k+1][0]-b<.115:b=(b+spans[k+1][0])/2
                words.append(dict(word=word,start=at(a),end=at(b),phrase=phrase,line=j))
                k+=1
            phrase+=1
        lines_out.append(dict(text=text.replace('|',' '),start=words[first]['start'],end=words[-1]['end']))
        pos+=len(y)+round(sr*gap)
    assert all(w['end']>w['start'] and (not i or words[i-1]['end']<=w['start']) for i,w in enumerate(words))
    sf.write(folder/'voice.wav',audio*.85/abs(audio).max(),sr,subtype='PCM_24')
    (folder/'words.json').write_text(json.dumps(dict(source=source,duration=60,lines=lines_out,words=words),indent=2))
    print(name,len(words),phrase,'last release',at(0)-gap)


if __name__=='__main__':
    model=Kokoro(str(MODEL/'kokoro-v1.0.onnx'),str(MODEL/'voices-v1.0.bin'))
    for i,(name,copy) in enumerate(READS.items(),2):
        if not sys.argv[1:] or name in sys.argv[1:]:
            read(model,name,copy,trace_source(i,copy))
