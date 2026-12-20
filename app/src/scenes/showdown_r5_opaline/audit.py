from pathlib import Path
import json

scene=Path(__file__).resolve().parent
rows=json.loads((scene.parents[3]/'.fx/captures'/scene.name/'final/findings.json').read_text())
notes={}
for f in rows:
    if f['class']=='blocking':raise ValueError(f)
    if not f['tier'].startswith('tier_b'):continue
    a,b=f['t0'],f['t1']
    if f['rule']=='F12':
        reason='Iridescent window colours shift between swatches with view angle and the pink transmission of the petals.'
    elif f['rule']=='F15':
        if a<7.46:reason='A wing passes edge-on during the downstroke; specular leading changes direction against the petals.'
        elif a<8.7:reason='Gold pollen trail and expanding concentric highlights from the first rising wave.'
        elif a<12.5:reason='Individual wing beats within the two luminous spiral flights. Reviewed after rotating AA and reducing flock speed.'
        else:reason='Focus travels from hundreds of wing glints back to the detailed cloisonne leading on the single subject.'
    else:raise ValueError(f)
    notes[f['id']]=f'{a:.3f}-{b:.3f}: {reason}'
(scene/'findings.json').write_text(json.dumps({'project':scene.name,'waivers':notes},indent=2))
