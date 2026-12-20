"""Shot detection + labelled contact sheets for long source videos (trailers, full scenes) when harvesting shots for an edit.

  python scripts/footage_shots.py <video.mp4> [more.mp4 ...] [--th 0.3] [--min 0.6] [--cols 12] [--out scratch/shots]

Writes <out>/<name>_cuts.txt (cut times) and <out>/<name>_shots.jpg (one mid-shot thumbnail per shot, labelled "start-end").
Pick shots from the sheet, then extract each one with `bun scripts/footage.ts frames <video> --id <id> --from a --to b`.
"""
import argparse, os, subprocess
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('videos', nargs='+')
    ap.add_argument('--th', type=float, default=0.3, help='ffmpeg scene-change threshold')
    ap.add_argument('--min', type=float, default=0.6, help='skip shots shorter than this (s)')
    ap.add_argument('--cols', type=int, default=12)
    ap.add_argument('--out', default=os.path.join(HERE, '..', 'scratch', 'shots'))
    o = ap.parse_args()
    os.makedirs(o.out, exist_ok=True)
    try: font = ImageFont.truetype(os.path.join(HERE, '..', 'app', 'public', 'fonts', 'Archivo-w1000-700.ttf'), 15)
    except OSError: font = ImageFont.load_default()
    for src in o.videos:
        name = os.path.splitext(os.path.basename(src))[0]
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout)
        log = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-vf', f"scale=480:-2,select='gt(scene,{o.th})',showinfo", '-an', '-f', 'null', '-'], capture_output=True, text=True).stderr
        cuts = [float(x.split('pts_time:')[1].split()[0]) for x in log.splitlines() if 'pts_time:' in x]
        open(os.path.join(o.out, name + '_cuts.txt'), 'w').write('\n'.join(f'{c:.3f}' for c in cuts))
        edges = [0.0] + cuts + [dur]
        shots = [(a, b) for a, b in zip(edges, edges[1:]) if b - a >= o.min]
        tiles = []
        for i, (a, b) in enumerate(shots):
            f = os.path.join(o.out, f'th_{name}_{i:03d}.jpg')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{(a + b) / 2:.3f}', '-i', src, '-frames:v', '1', '-vf', 'scale=200:-1', f], check=True)
            im = Image.open(f); d = ImageDraw.Draw(im); d.rectangle([0, 0, 200, 18], fill=(0, 0, 0)); d.text((3, 1), f'{a:.1f}-{b:.1f}', font=font, fill=(255, 255, 0)); tiles.append(im)
        rows = (len(tiles) + o.cols - 1) // o.cols
        sheet = Image.new('RGB', (o.cols * 202, max(1, rows) * 115), (20, 20, 20))
        for i, t in enumerate(tiles): sheet.paste(t, ((i % o.cols) * 202, (i // o.cols) * 115))
        sheet.save(os.path.join(o.out, name + '_shots.jpg'), quality=82)
        print(f'{name}: {len(shots)} shots -> {os.path.join(o.out, name + "_shots.jpg")}', flush=True)


if __name__ == '__main__':
    main()
