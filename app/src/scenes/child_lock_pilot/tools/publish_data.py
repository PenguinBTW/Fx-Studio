"""Restore the pilot's gitignored Studio data folder from the packaged scratch take."""
import json
import shutil
import subprocess
import sys
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
APP = PROJECT.parents[2]
DATA = APP/'public/data/child_lock_pilot'
DATA.mkdir(exist_ok=True,parents=True)
shutil.copyfile(PROJECT/'assets/words.json', DATA/'words.json')
take = json.loads((DATA/'words.json').read_text())
groups = []
for i in sorted({w['phrase'] for w in take['words']}):
    words = [dict(w=w['word'], start=w['start'], end=w['end']) for w in take['words'] if w['phrase']==i]
    groups.append(dict(i=i, text=' '.join(w['w'] for w in words), start=words[0]['start'],
                       end=words[-1]['end'], words=words))
(DATA/'lyrics.json').write_text(json.dumps(dict(lines=groups),indent=2))
analysis = DATA/'audio.json'
if not analysis.exists() or analysis.stat().st_mtime < (PROJECT/'assets/mix.wav').stat().st_mtime:
    subprocess.run([sys.executable,APP.parent/'scripts/analyze_song.py','--audio',PROJECT/'assets/mix.wav',
                    '--out',analysis,'--verify'], cwd=APP.parent,check=True)
audio = json.loads(analysis.read_text())
assert audio['duration'] == take['duration']
# The analyzer assumes a song; keep measured envelopes, not inferred kick or bar events.
audio.update(beats=[],downbeats=[],tempo_map=[],onsets={'vocal':[[w['start'],1] for w in take['words']]})
analysis.write_text(json.dumps(audio,separators=(',',':')))
