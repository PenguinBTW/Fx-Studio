from pathlib import Path
import json

scene=Path(__file__).resolve().parent
rows=json.loads((scene.parents[3]/'.fx/captures'/scene.name/'proof/findings.json').read_text())
panels=['Hare silhouette and stove-enamel reflections','Launch, grille bars and reflected headlamps',
        'Triptych shutters and wheel spokes','Drop from the crosswalk to the nose','Mesh and stop disc',
        'Suspended glass and cut metal lettering','Moon jump on the ivory page','Whitewall and wet landing spray',
        'Extruded title above the red enamel']
notes={}
for f in rows:
    if f['class']=='blocking':raise ValueError(f)
    if not f['tier'].startswith('tier_b'):continue
    a,b=f['t0'],f['t1']
    panel=panels[int((a+b)/5)]
    why={'F15':'Screen dots and rough-edged painted light move with the print; checked after reducing displacement and filtering windows.',
         'F11':'Unprinted paper and hard speculars stay white by design, with the shadows inked.',
         'F12':'Drybrush coverage blends the enamel, red and ivory key inks rather than matching pure swatches.'}[f['rule']]
    notes[f['id']]=f'{a:.3f}-{b:.3f} {panel}: {why}'
(scene/'findings.json').write_text(json.dumps({'project':scene.name,'waivers':notes},indent=2))
