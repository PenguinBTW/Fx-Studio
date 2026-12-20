"""A single projector sheet of multiple short contact strips from one decoded film."""
import sys

from PIL import Image

from review import ROOT

folder=ROOT/'.fx/captures'/sys.argv[1]
rows=[]
for idx in sys.argv[2:]:
    im=Image.open(folder/f'check{idx}.jpg')
    rows.append(im.resize((1310,round(im.height*1310/im.width)),Image.Resampling.LANCZOS))
page=Image.new('RGB',(1310,sum(im.height+4 for im in rows)))
y=0
for im in rows:
    page.paste(im,(0,y))
    y+=im.height+4
page.save(folder/f'strips{sys.argv[2]}.jpg',quality=93)
