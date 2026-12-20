"""Kokoro only. Read the six supplied drafts; each paragraph gets its own handle."""
import json
import math
import re
import sys

import numpy as np
import soundfile as sf

from read import Kokoro, MODEL, SCENES, SCRIPTS, phones

EDITS={
    'dystopia':('02*SHORT_A*',[],[.28,.32,.46,.39,.26,.44,.78]),
    'parasite':('02*SHORT_B*',[],[.25,.28,.41,.38,.25,.24,.34,.35,.81]),
    'glass':('03*SHORT*',[],[.17,.32,.26,.33,.34,.21,.33,.41,.35,.32,.85]),
    'lock':('04*SHORT_A*',[],[.22,.38,.33,.18,.37,.38,.27,.76]),
    'somaliland':('04*SHORT_B*',[],[.29,.39,.34,.31,.44,.38,.32,.45,.72]),
    'lease':('05*SHORT*',[
        ('Try that, and no airline flies there, no bank touches your money, and the nearest navy ends it before lunch.',
         'The nearest navy ends that before lunch.'),
        ('more money than their entire yearly government budget, directly funding','to fund'),
        ('paying local workers near-Western wages... until you become an even more extreme version of what London is to the UK.',
         'paying local workers near-Western wages.'),
    ],[.26,.31,.28,.41,.33,.32,.71])
}


def paragraphs(name):
    pat,changes,gaps=EDITS[name]
    file,=SCRIPTS.glob(pat+'.md')
    raw=file.read_text(encoding='utf8').split('---',1)[1]
    raw=re.sub(r'\*\(.*?\)\*|`\[.*?\]`|\*','',raw)
    for a,b in changes:
        assert a in raw
        raw=raw.replace(a,b)
    lines=[l.strip() for l in raw.splitlines() if l.strip()]
    assert len(lines)==len(gaps),(name,len(lines),lines)
    return file,lines,gaps


def voice(model,name):
    file,lines,gaps=paragraphs(name)
    folder=SCENES/(name+'_short')/'assets'
    deliveries=[]
    for j,(sentence,gap) in enumerate(zip(lines,gaps)):
        spoken=sentence.replace('1945','nineteen forty five').replace('2011','twenty eleven')
        spoken=spoken.replace('ninety-nine','ninety nine').replace('built-in','built in')
        spoken=spoken.replace('near-Western','near Western').replace('sci-fi','sci fi')
        spoken=spoken.replace(' UN ',' U N ').replace(' UK ',' U K ')
        spoken=spoken.replace('self-destruct','self destruct').replace('"','')
        rate=(1.02 if j==0 else .97 if j>=len(lines)-2 else 1.115 if len(spoken.split())>25 else 1.04)
        deliveries.append((spoken,rate,gap))
    speed={'glass':1.182,'dystopia':1.122,'lock':1.16,'lease':1.08}.get(name,1)
    for attempt in range(4):
        placed=[];pos=round(.017*24000)
        for j,(spoken,rate,gap) in enumerate(deliveries):
            y,sr,times=model.create_timed(spoken,voice='am_michael',speed=rate*speed,sentence_pause=.135,clause_pause=.022)
            assert sr==24000
            on=np.flatnonzero(abs(y)>.004*abs(y).max())
            a,b=max(0,on[0]-410),min(len(y),on[-1]+528)
            placed.append((pos,y[a:b],times,a))
            pos+=b-a+round(sr*gap)
        seconds=pos/sr
        print(name,'speed',round(speed,3),'duration',round(seconds,2),flush=True)
        if 41<seconds<=59.3:break
        speed*=seconds/57.6
    assert 41<seconds<=59.3
    duration=math.ceil(seconds-gaps[-1]+.55)
    voice=np.zeros(duration*sr)
    out=[];words=[]
    for j,((spoken,rate,gap),(pos,y,times,a)) in enumerate(zip(deliveries,placed)):
        y[:128]*=np.linspace(0,1,128);y[-240:]*=np.linspace(1,0,240)
        voice[pos:pos+len(y)]=y
        spans=phones(times,spoken)
        first=len(words)
        for text,(left,right) in zip(spoken.split(),spans,strict=True):
            begin=round((pos+max(0,left*sr-a))/sr,4)
            if len(words)==first:
                onset=np.flatnonzero(abs(y)>.012*abs(y).max())[0]
                begin=min(begin,round((pos+onset)/sr,4))
            end=round((pos+min(len(y),right*sr-a))/sr,4)
            words.append(dict(word=text,start=begin,end=end,line=j))
        out.append(dict(text=lines[j],start=words[first]['start'],end=words[-1]['end']))
    assert all(w['end']>w['start'] and (not i or words[i-1]['end']<=w['start']) for i,w in enumerate(words))
    assert words[0]['start']<=.1
    sf.write(folder/'voice.wav',voice*.84/abs(voice).max(),sr,subtype='PCM_24')
    (folder/'words.json').write_text(json.dumps(dict(source=file.name,duration=duration,lines=out,words=words),indent=2))


if __name__=='__main__':
    model=Kokoro(str(MODEL/'kokoro-v1.0.onnx'),str(MODEL/'voices-v1.0.bin'))
    failed=[]
    for name in sys.argv[1:] or EDITS:
        try:
            voice(model,name)
        except AssertionError as err:
            print(name,ascii(err),flush=True)
            failed.append(name)
            if len(sys.argv)==2:raise
    if failed:sys.exit('Check reads: '+', '.join(failed))
