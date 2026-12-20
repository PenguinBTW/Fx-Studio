"""Per-shot analysis for footage edits: action peaks, pan vectors, letterbox bars and subject tracks.

  python scripts/footage_analyze.py --project <p> [--ids a b c ...] [--out app/src/scenes/<p>/]

For every extracted source in app/public/footage/<project>/<id>/ (frames from `scripts/footage.ts frames`) writes:
  anchors.json    {id: {dur, peaks[s], energy[], vin[dx,dy], vout[dx,dy]}}: motion-energy peaks (mean abs frame difference) are the
                  clip's action peaks (place them on tier-1 hits); vin/vout are global pan vectors (phase correlation) for
                  motion-vector chaining across cuts.
  letterbox.json  {id: [top, bottom]}: fraction of dark rows; base zoom must be >= 1 / (1 - 2 * max(top, bottom)).
  track.json      {id: {fps, x[]}}: subject x-centroid per frame from the mattes (smoothed), for 9:16 re-framing.
Ids ending in _s (low-res wall copies) are skipped.
"""
import argparse, json, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))


def load(p): return np.asarray(Image.open(p).convert('L').resize((192, 108)), dtype=np.float32) / 255.0


def shift(a, b):
    A = np.fft.fft2(a - a.mean()); B = np.fft.fft2(b - b.mean()); R = A * np.conj(B); R /= np.abs(R) + 1e-6
    r = np.fft.ifft2(R).real; y, x = np.unravel_index(np.argmax(r), r.shape)
    if y > r.shape[0] // 2: y -= r.shape[0]
    if x > r.shape[1] // 2: x -= r.shape[1]
    return float(x), float(y)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--project', required=True)
    ap.add_argument('--ids', nargs='*')
    ap.add_argument('--out', default=None)
    o = ap.parse_args()
    base = os.path.join(HERE, '..', 'app', 'public', 'footage', o.project)
    out_dir = o.out or os.path.join(HERE, '..', 'app', 'src', 'scenes', o.project)
    ids = o.ids or sorted(d for d in os.listdir(base) if not d.endswith('_s') and os.path.exists(os.path.join(base, d, 'meta.json')))
    paths = {k: os.path.join(out_dir, f'{k}.json') for k in ('anchors', 'letterbox', 'track')}
    res = {k: (json.load(open(p)) if os.path.exists(p) else {}) for k, p in paths.items()}
    for id in ids:
        d = os.path.join(base, id); m = json.load(open(os.path.join(d, 'meta.json'))); n = m['count']; fps = m['fps']
        fr = [load(os.path.join(d, 'f_%05d.jpg' % i)) for i in range(n)]
        en = [0.0] + [float(np.mean(np.abs(fr[i] - fr[i - 1]))) for i in range(1, n)]
        vec = [(0.0, 0.0)] + [shift(fr[i - 1], fr[i]) for i in range(1, n)]
        k = np.convolve(np.array(en), np.ones(3) / 3, mode='same')
        peaks = sorted([i for i in range(2, n - 2) if k[i] == max(k[i - 2:i + 3]) and k[i] > np.percentile(k, 75)], key=lambda i: -k[i])[:3]
        vin = np.mean(np.array(vec[1:7]), axis=0) if n > 7 else np.zeros(2)
        vout = np.mean(np.array(vec[-6:]), axis=0) if n > 7 else np.zeros(2)
        res['anchors'][id] = {'dur': n / fps, 'peaks': [round(p / fps, 3) for p in peaks], 'energy': [round(x, 4) for x in k[::2].tolist()],
                              'vin': [round(float(v), 2) for v in vin], 'vout': [round(float(v), 2) for v in vout]}
        rows = np.max(np.array([fr[j].mean(axis=1) for j in (n // 4, n // 2, 3 * n // 4)]), axis=0) * 255
        top = 0
        while top < 54 and rows[top] < 14: top += 1
        bot = 0
        while bot < 54 and rows[107 - bot] < 14: bot += 1
        res['letterbox'][id] = [round(top / 108, 3), round(bot / 108, 3)]
        mf = m.get('matte', {}).get('frames', [])
        if mf:
            xs = np.full(n, np.nan)
            for i in mf:
                a = np.asarray(Image.open(os.path.join(d, 'm_%05d.png' % i)).convert('L').resize((96, 54)), dtype=np.float32) / 255
                w = np.clip((a - 0.4) / 0.4, 0, 1)
                if w.sum() >= 4: col = w.sum(axis=0); xs[i] = float((col * (np.arange(96) + 0.5)).sum() / col.sum() / 96)
            good = ~np.isnan(xs)
            if good.any():
                xs = np.interp(np.arange(n), np.arange(n)[good], xs[good])
                xs = np.convolve(np.pad(xs, 3, mode='edge'), np.ones(7) / 7, mode='valid')
                res['track'][id] = {'fps': fps, 'x': [round(float(v), 3) for v in xs]}
        print(id, res['anchors'][id]['peaks'], 'letterbox', res['letterbox'][id], 'track' if id in res['track'] else '', flush=True)
    for k, p in paths.items(): json.dump(res[k], open(p, 'w'))
    print('wrote', ', '.join(paths.values()))


if __name__ == '__main__':
    main()
