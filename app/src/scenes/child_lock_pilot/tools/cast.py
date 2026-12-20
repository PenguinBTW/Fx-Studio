"""Bake an occluded cortical cast from a public anatomical reference, and cut the brass type."""
import base64
import gzip
import xml.etree.ElementTree as ET
import zlib
from pathlib import Path

import numpy as np
import requests
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree

OUT = Path(__file__).resolve().parents[1] / 'assets'
SOURCE = 'https://raw.githubusercontent.com/nilearn/nilearn/main/'


def get(path):
    r = requests.get(SOURCE + path, timeout=40)
    r.raise_for_status()
    return r.content


def hemisphere(side):
    doc = ET.fromstring(gzip.decompress(get('nilearn/datasets/data/fsaverage5/pial_' + side + '.gii.gz')))
    pos, tri = [np.frombuffer(zlib.decompress(base64.b64decode(a.text)), dtype).reshape(-1, 3)
                for a, dtype in zip(doc.findall('DataArray/Data'), ('<f4', '<i4'))]
    # RAS to view from the left side of the head, with anterior facing right.
    pos = pos[:, [1, 2, 0]] * [1, 1, -1]
    tri = tri[:, ::-1]
    return pos, tri


def cast():
    (l, a), (r, b) = map(hemisphere, ('left', 'right'))
    p = np.vstack((l, r))
    tri = np.vstack((a, b + len(l)))
    p -= (p.min(0) + p.max(0)) / 2
    # Mid-edge subdivision, then smooth the facets without erasing the sulci.
    edges = np.concatenate((tri[:, [0,1]], tri[:, [1,2]], tri[:, [2,0]]))
    unique, inv = np.unique(np.sort(edges, axis=1), axis=0, return_inverse=True)
    u, v, w = np.split(inv.ravel() + len(p), 3)
    p = np.vstack((p, p[unique].mean(1)))
    i, j, k = tri.T
    tri = np.vstack([np.stack(t, axis=1) for t in ((i,u,w), (u,j,v), (w,v,k), (u,v,w))])
    src, dst = tri.ravel(), np.roll(tri, -1, axis=1).ravel()
    neighbors = coo_matrix((np.ones(len(src)), (src, dst)), shape=(len(p),len(p))).tocsr()
    for _ in range(3):
        p = .53*p + .47*(neighbors@p)/np.asarray(neighbors.sum(1))
    n = np.zeros_like(p)
    a, b, c = p[tri].transpose(1,0,2)
    np.add.at(n, src, np.cross(b-a,c-a).repeat(3, axis=0))
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-8)
    tree = cKDTree(p)
    occ = np.zeros(len(p))
    for start in range(0, len(p), 2000):
        s = slice(start, start+2000)
        d, idx = tree.query(p[s], k=90)
        cosine = np.sum((p[idx]-p[s,None,:])*n[s,None,:], axis=-1)/(d+.01)
        occ[s] = np.clip(cosine,0,1).mean(1)
    col = np.exp(-occ[:,None] * [3.6, 6.6, 8.0])
    p *= 4.8/np.ptp(p[:,0])
    with (OUT/'cast.bin').open('wb') as f:
        f.write(np.array([len(p), len(tri)], dtype='<u4').tobytes())
        for arr in (p, n, col):
            f.write(arr.astype('<f4').tobytes())
        f.write(tri.astype('<u4').tobytes())
    print(len(p), len(tri), col.mean(0))
    (OUT/'NOTICE.txt').write_bytes((
        "Cortical reference: FreeSurfer fsaverage5 pial surfaces (Fischl et al., 1999), "
        "distributed by Nilearn. Resampled, reoriented and shaded for this film.\n" +
        SOURCE + "nilearn/datasets/data/fsaverage5/\n\n").encode() + get('LICENSE'))


def letters():
    font = TTFont(OUT.parents[3]/'public/fonts/Archivo-w620-900.ttf')
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    for text in ['CHILD', 'LOCK', 'YOUR BODY HAS A PERMANENT']:
        x = 0
        paths = []
        for letter in text:
            glyph = glyphs[cmap[ord(letter)]]
            pen = SVGPathPen(glyphs)
            glyph.draw(pen)
            if letter != ' ':
                paths.append(f'<path transform="translate({x},0)" d="{pen.getCommands()}"/>')
            x += glyph.width + (55 if len(text) > 5 else 8)
        (OUT/(text.split()[0]+'.svg')).write_text('<svg xmlns="http://www.w3.org/2000/svg">' + ''.join(paths) + '</svg>')


if __name__ == '__main__':
    letters()
    cast()
