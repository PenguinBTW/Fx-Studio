"""Refine subject mattes with a guided filter (He et al.) so edges follow the image, at full frame resolution.

Reads m_xxxxx.png (any resolution) + f_xxxxx.jpg, writes refined full-res mattes over the originals and sets
meta.json matte.scale = 1.0.

  python scripts/footage_matte_refine.py --dir app/public/footage/<project>/<id> [--r 6] [--eps 1e-4] [--lo 0.25 --hi 0.75]
"""
import argparse, json, os
import numpy as np
from PIL import Image


def box(x, r):
    # mean filter with an integral image, edge-normalised
    c = np.cumsum(np.cumsum(np.pad(x, ((r + 1, r), (r + 1, r)), mode='edge'), 0), 1)
    k = 2 * r + 1
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)


def guided(I, p, r, eps):
    mI, mp = box(I, r), box(p, r)
    cov = box(I * p, r) - mI * mp
    var = box(I * I, r) - mI * mI
    a = cov / (var + eps); b = mp - a * mI
    return box(a, r) * I + box(b, r)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', required=True)
    ap.add_argument('--r', type=int, default=6)
    ap.add_argument('--eps', type=float, default=1e-4)
    ap.add_argument('--lo', type=float, default=0.25)
    ap.add_argument('--hi', type=float, default=0.75)
    o = ap.parse_args()
    meta_p = os.path.join(o.dir, 'meta.json'); meta = json.load(open(meta_p))
    frames = meta.get('matte', {}).get('frames', [])
    for k, i in enumerate(frames):
        f = Image.open(os.path.join(o.dir, 'f_%05d.jpg' % i)).convert('L')
        W, H = f.size
        I = np.asarray(f, dtype=np.float32) / 255.0
        m = np.asarray(Image.open(os.path.join(o.dir, 'm_%05d.png' % i)).convert('L').resize((W, H), Image.BILINEAR), dtype=np.float32) / 255.0
        # tighten the soft ISNet edge first, then let the guide image place the edge
        p = np.clip((m - o.lo) / (o.hi - o.lo), 0, 1)
        q = np.clip(guided(I, p, o.r, o.eps), 0, 1)
        Image.fromarray((q * 255).astype(np.uint8)).save(os.path.join(o.dir, 'm_%05d.png' % i))
        if k % 25 == 0: print(f'[refine] {k + 1}/{len(frames)}', flush=True)
    meta['matte']['scale'] = 1.0
    json.dump(meta, open(meta_p, 'w'), indent=2)
    print(f'[refine] {len(frames)} mattes refined in {o.dir}')


if __name__ == '__main__':
    main()
