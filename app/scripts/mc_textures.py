"""Import vanilla Minecraft block textures from YOUR OWN client jar for personal renders.

The textures are Mojang's: they are extracted into app/public/mcpack/ which is gitignored and must never be
committed or distributed. The voxel engine uses them when present and falls back to its procedural tiles otherwise.

usage (from app/): python scripts/mc_textures.py --jar <path to client.jar>
       (default: newest %APPDATA%/.minecraft/versions/*/*.jar, else ../../scratch/mcpack/client-*.jar)
"""
import argparse, glob, io, json, os, zipfile
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('--jar')
ap.add_argument('--out', default='public/mcpack')
a = ap.parse_args()
jar = a.jar
if not jar:
    cands = sorted(glob.glob(os.path.expandvars(r'%APPDATA%/.minecraft/versions/*/*.jar'))) + sorted(glob.glob('../../scratch/mcpack/client-*.jar'))
    if not cands: raise SystemExit('no client jar found; pass --jar')
    jar = cands[-1]
os.makedirs(os.path.join(a.out, 'block'), exist_ok=True)
os.makedirs(os.path.join(a.out, 'colormap'), exist_ok=True)
z = zipfile.ZipFile(jar)
index = {'source': os.path.basename(jar), 'blocks': {}}
pre = 'assets/minecraft/textures/block/'
for n in z.namelist():
    if not n.startswith(pre) or not n.endswith('.png') or '/' in n[len(pre):]: continue
    name = n[len(pre):-4]
    im = Image.open(io.BytesIO(z.read(n))).convert('RGBA')
    w, h = im.size
    if w != 16 or h % 16: continue
    meta = {}
    if n + '.mcmeta' in z.namelist():
        try: meta = json.loads(z.read(n + '.mcmeta').decode('utf8')).get('animation', {})
        except Exception: meta = {}
    im.save(os.path.join(a.out, 'block', name + '.png'))
    index['blocks'][name] = {'frames': h // 16, 'frametime': meta.get('frametime', 1)}
for cm in ('grass', 'foliage'):
    p = f'assets/minecraft/textures/colormap/{cm}.png'
    if p in z.namelist(): Image.open(io.BytesIO(z.read(p))).convert('RGBA').save(os.path.join(a.out, 'colormap', cm + '.png'))
json.dump(index, open(os.path.join(a.out, 'index.json'), 'w'), indent=0)
print(f"{len(index['blocks'])} block textures from {os.path.basename(jar)} -> {a.out} (gitignored, personal use only)")
