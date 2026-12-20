"""Subject mattes (cut-outs) for an in-engine footage sequence.

Runs a salient-object segmentation model (ISNet, ONNX) over the JPEG frames written by
`bun scripts/footage.ts frames` and saves grayscale mattes next to them (m_00000.png ...).
meta.json gets a "matte" entry listing which frames have a matte, so engine/footage.ts can
fall back to the nearest computed one (handy with --step 2 to halve the cost).

  python scripts/footage_matte.py --dir app/public/footage/<project>/<id> --model path/to/isnet-general-use.onnx
         [--from 0] [--to <last>] [--step 1] [--size 1024] [--scale 0.5] [--gamma 1.0]
         [--model2 isnet-anime.onnx] [--dark 0.14] [--fill-holes] [--min-area 0.003]

--model2 unions a second model (e.g. isnet-anime for stylised characters), --dark unions a luminance key (dark suits on
bright backgrounds), --fill-holes closes holes enclosed by the subject (mask lenses, gaps), --min-area drops specks.

Model: isnet-general-use.onnx (the rembg release asset). Any 1x3xNxN -> 1x1xNxN salient-object
model with mean 0.5 / std 1.0 input normalisation works.
"""
import argparse
import json
import os
import time

import numpy as np
import onnxruntime as ort
from PIL import Image


def _components(b):
    lab = np.zeros(b.shape, np.int32); n = 0; sizes = [0]
    H, W = b.shape
    for y in range(H):
        for x in range(W):
            if b[y, x] and not lab[y, x]:
                n += 1; st = [(y, x)]; lab[y, x] = n; c = 0
                while st:
                    cy, cx = st.pop(); c += 1
                    for yy, xx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                        if 0 <= yy < H and 0 <= xx < W and b[yy, xx] and not lab[yy, xx]: lab[yy, xx] = n; st.append((yy, xx))
                sizes.append(c)
    return lab, sizes


def cleanup(pred, fill, min_area, work=256):
    # binary decisions at low resolution, applied to the soft matte
    small = np.asarray(Image.fromarray((pred * 255).astype(np.uint8)).resize((work, work), Image.BILINEAR), dtype=np.float32) / 255.0
    fg = small > 0.5
    keep = np.ones_like(fg)
    if min_area > 0:
        lab, sizes = _components(fg)
        big = np.array([s >= min_area * work * work for s in sizes]); keep = big[lab] | ~fg
        fg = fg & keep
    add = np.zeros_like(fg)
    if fill:
        lab, sizes = _components(~fg)
        border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist())
        holes = np.isin(lab, [i for i in range(1, len(sizes)) if i not in border])
        add = holes
    up = lambda b: np.asarray(Image.fromarray((b * 255).astype(np.uint8)).resize(pred.shape[::-1], Image.BILINEAR), dtype=np.float32) / 255.0
    return np.clip(np.maximum(pred * up(keep.astype(np.float32)), up(add.astype(np.float32))), 0, 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', required=True)
    ap.add_argument('--model', required=True)
    ap.add_argument('--from', dest='a', type=int, default=0)
    ap.add_argument('--to', dest='b', type=int, default=None)
    ap.add_argument('--step', type=int, default=1)
    ap.add_argument('--size', type=int, default=1024)
    ap.add_argument('--scale', type=float, default=0.5, help='matte resolution relative to the frames')
    ap.add_argument('--gamma', type=float, default=1.0, help='>1 tightens soft edges')
    ap.add_argument('--model2', default=None)
    ap.add_argument('--dark', type=float, default=None)
    ap.add_argument('--fill-holes', action='store_true')
    ap.add_argument('--min-area', type=float, default=0.0)
    o = ap.parse_args()

    meta_path = os.path.join(o.dir, 'meta.json')
    meta = json.load(open(meta_path))
    last = meta['count'] - 1 if o.b is None else min(o.b, meta['count'] - 1)
    idx = list(range(max(0, o.a), last + 1, max(1, o.step)))
    sess = ort.InferenceSession(o.model, providers=[p for p in ('DmlExecutionProvider', 'CPUExecutionProvider') if p in ort.get_available_providers()])
    name = sess.get_inputs()[0].name
    sess2 = ort.InferenceSession(o.model2, providers=['CPUExecutionProvider']) if o.model2 else None
    t0 = time.time()
    done = set(meta.get('matte', {}).get('frames', []))
    for k, i in enumerate(idx):
        img = Image.open(os.path.join(o.dir, 'f_%05d.jpg' % i)).convert('RGB')
        x = np.asarray(img.resize((o.size, o.size), Image.BILINEAR), dtype=np.float32) / 255.0
        x = (x - 0.5) / 1.0
        pred = sess.run(None, {name: x.transpose(2, 0, 1)[None]})[0][0, 0]
        pred = (pred - pred.min()) / max(1e-6, pred.max() - pred.min())
        if sess2 is not None:
            p2 = sess2.run(None, {sess2.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]
            pred = np.maximum(pred, (p2 - p2.min()) / max(1e-6, p2.max() - p2.min()))
        if o.dark is not None:
            # luminance key, only where it completes something the model already sees (dilated model mask), never in letterbox bars
            g = np.asarray(img.convert('L').resize((o.size, o.size), Image.BILINEAR), dtype=np.float32) / 255.0
            lo = np.asarray(Image.fromarray(((pred > 0.3) * 255).astype(np.uint8)).resize((128, 128), Image.BILINEAR), dtype=np.float32) / 255.0
            r = 12; c = np.cumsum(np.cumsum(np.pad(lo, ((r + 1, r), (r + 1, r)), mode='edge'), 0), 1); k = 2 * r + 1
            lo = (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)
            near = np.asarray(Image.fromarray(((lo > 0.02) * 255).astype(np.uint8)).resize((o.size, o.size), Image.BILINEAR), dtype=np.float32) > 127
            bars = (g.mean(axis=1) < 0.05)[:, None]
            pred = np.maximum(pred, np.clip((o.dark - g) / (o.dark * 0.35), 0, 1) * near * ~bars)
        if o.fill_holes or o.min_area > 0:
            pred = cleanup(pred, o.fill_holes, o.min_area)
        if o.gamma != 1.0:
            pred = pred ** o.gamma
        w, h = int(img.width * o.scale), int(img.height * o.scale)
        Image.fromarray((pred * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR).save(os.path.join(o.dir, 'm_%05d.png' % i))
        done.add(i)
        if k % 20 == 0 or k == len(idx) - 1:
            el = time.time() - t0
            print(f'[matte] {k + 1}/{len(idx)}  frame {i}  {el / (k + 1):.2f} s/frame', flush=True)
    meta['matte'] = {'frames': sorted(done), 'ext': 'png', 'scale': o.scale}
    json.dump(meta, open(meta_path, 'w'), indent=2)
    print(f'[matte] wrote {len(idx)} mattes to {o.dir}')


if __name__ == '__main__':
    main()
