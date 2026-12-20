"""Record reviewed exposure changes. Refuse unreviewed rule types or blocking findings."""
from pathlib import Path
import json

folder=Path(__file__).resolve().parent
audit=folder.parents[3]/'.fx/captures/showdown_r2_anime/final_audit/findings.json'
cuts=[2.4,4.8,6.4,8,10.4,12,13.6,14.4,14.45,16.8,19.2,22]
shots=['tracking power lines','opening eyelid and ponytail','eclipse reflected in the iris',
       'crouch','launch and radial lines','arm windup and speed smears','cartwheel and circular strokes',
       'pupil glint','three impact drawings','shattered seal and debris','bird flock','dry brush title reveal']
notes={}
for item in json.loads(audit.read_text()):
    if item['class']=='blocking':
        raise ValueError(item)
    if not item['tier'].startswith('tier_b'):
        continue
    start=item['t0']
    end=item['t1']
    beat=shots[next(i for i,t in enumerate(cuts) if t>start)]
    reason={'F15':'Reviewed cel edge change; deliberate drawing replacements every fifth frame',
            'F12':'Indigo, amber and cyan illustration palette rather than engine defaults',
            'F11':'High-key sunlight, white paper and luminous wind against an ink silhouette'}[item['rule']]
    notes[item['id']]=f'{start:.3f}-{end:.3f} / {beat}: {reason}.'
(folder/'findings.json').write_text(json.dumps({'project':folder.name,'waivers':notes},indent=2))
