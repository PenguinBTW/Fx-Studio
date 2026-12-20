"""Run using the local Kokoro environment, passing its model directory as argv[1]."""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import resample_poly

PROJECT = Path(__file__).resolve().parents[1]
DATA = PROJECT.parents[2] / 'public/data/child_lock_pilot'
MODEL = Path(sys.argv[1])
COPY = [
    ("Imagine you pick up|a bottle off a shelf,|take a drink,|put it back down...", 1.15, .36),
    ("and the paper label|slips straight off,|revealing the real one underneath.", 1.09, .45),
    ("Something slow-acting and genuinely nasty.", 1.02, .25),
    ("The kind of thing|that's going to start|tearing through your liver|in a few hours.", 1.14, .40),
    ("Three seconds later,|your conscious brain knows everything.", 1.12, .22),
    ("The exact chemical.", 1.10, .13),
    ("Roughly the dose.", 1.10, .15),
    ("Which organ is about|to get hit,|and how long it has|before the wave arrives.", 1.13, .33),
    ("Yes, obviously you call|an ambulance and try|to throw up,", 1.22, .08),
    ("which is just you|using your hands|to work around|a much weirder problem.", 1.16, .46),
    ("Internally, you cannot send|a single warning downstairs.", 1.05, .35),
    ("Your liver is sitting|two feet below|your brain, completely blind,", 1.11, .20),
    ("waiting for toxic molecules|to physically smash into its cells|before it even reacts.", 1.13, .49),
    ("You're standing inside your own body,|holding life-saving information...", 1.02, .58),
    ("screaming into an empty room.", .97, .68),
    ("Your body has|a permanent child lock.", 1.0, .37),
    ("And you're the|one locked out.", .96, .85),
]


def groups(phones):
    parts = []
    part = []
    for p in phones:
        if p.phoneme == ' ':
            if part:
                parts.append(part)
                part = []
        elif p.phoneme not in '.,;:!?':
            part.append(p)
    if part:
        parts.append(part)
    return parts


def main():
    engine = Kokoro(str(MODEL / "kokoro-v1.0.onnx"), str(MODEL / "voices-v1.0.bin"))
    readings = []
    for i, (copy, rate, pause) in enumerate(COPY):
        text = copy.replace('|', ' ')
        y, sr, phones = engine.create_timed(text, voice="am_michael", speed=rate,
                                           sentence_pause=.13, clause_pause=0)
        parts = groups(phones)
        assert len(parts) == len(text.split()), (text, [''.join(p.phoneme for p in w) for w in parts])
        active = np.flatnonzero(abs(y) > abs(y).max() * .006)
        a, b = max(0, active[0] - 480), min(len(y), active[-1] + 600)
        print(i, round((b-a)/sr, 3), text)
        readings.append((y[a:b], a, parts))

    # A single small rate adjustment includes all inter-line silences in the budget.
    ratio = (60 - .06 - sum(p for _, _, p in COPY)) * sr / sum(len(y) for y, _, _ in readings)
    print('length multiplier', ratio)
    assert .90 < ratio < 1.10
    ratio = round(ratio * 10000)
    track = np.zeros(60 * sr)
    start = round(.06 * sr)
    words, lines = [], []
    phrase = 0
    for i, ((copy, _, gap), (raw, offset, parts)) in enumerate(zip(COPY, readings)):
        y = resample_poly(raw, ratio, 10000)
        y[:160] *= np.linspace(0, 1, 160)
        y[-360:] *= np.linspace(1, 0, 360)
        track[start:start + len(y)] = y
        def clock(t):
            sample = np.clip((t*sr-offset) * ratio / 10000, 0, len(y))
            return round((sample+start)/sr, 4)
        first = len(words)
        for group in copy.split('|'):
            assert 3 <= len(group.split()) <= 6
            for word in group.split():
                j = len(words) - first
                w = parts[j]
                t0, t1 = w[0].start, w[-1].end
                if j and t0 - parts[j-1][-1].end < .115:
                    t0 = (t0 + parts[j-1][-1].end) / 2
                if j+1 < len(parts) and parts[j+1][0].start - t1 < .115:
                    t1 = (t1 + parts[j+1][0].start) / 2
                words.append(dict(word=word, start=clock(t0), end=clock(t1), phrase=phrase, line=i))
            phrase += 1
        lines.append(dict(text=copy.replace('|',' '), start=words[first]['start'], end=words[-1]['end']))
        start += len(y) + round(gap * sr)
    assert all(w['end'] > w['start'] for w in words)
    sf.write(PROJECT / 'assets/voice.wav', track * .86 / abs(track).max(), sr, subtype='PCM_24')
    DATA.mkdir(parents=True,exist_ok=True)
    for directory in [DATA,PROJECT / 'assets']:
        (directory / 'words.json').write_text(json.dumps(dict(duration=60, lines=lines, words=words), indent=2))
    print(len(words), 'words;', phrase, 'groups')


if __name__ == '__main__':
    main()
