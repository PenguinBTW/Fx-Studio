"""Lay the fine shutter samples next to their neighbouring cut, and collect camera diagnostics."""
import sys

from PIL import Image,ImageOps

from piano import paths

for n in sys.argv[1:]:
    qa=paths(n)[2]
    result=Image.new('RGB',(1440,1880),'#151616')
    for i in range(3):
        im=Image.open(qa/f'seam{i}.jpg')
        rows=round(im.height/im.width*8/1.8)
        for j in range(rows):
            band=im.crop((0,round(j*im.height/rows),im.width,round((j+1)*im.height/rows)))
            band=band.resize((720,155),Image.Resampling.LANCZOS)
            result.paste(band,(((8*i+j)//12)*720,(8*i+j)%12*156))
    result.save(qa/'joins.jpg',quality=94)
    sheet=Image.new('RGB',(1240,680),'#171717')
    for j,key in enumerate(['cam_godview','onion_motion']):
        pic=Image.open(qa/'flight'/(key+'.png')).convert('RGB')
        if j:pic=ImageOps.autocontrast(pic,cutoff=1)
        pic.thumbnail((850 if not j else 389,680))
        sheet.paste(pic,(850*j,0))
    sheet.save(qa/'camera.jpg',quality=94)
