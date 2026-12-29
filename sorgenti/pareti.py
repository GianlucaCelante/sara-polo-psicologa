# Rifinitura delle pareti: bordo dell'arco ricalcolato con precisione e colore esteso sotto il bordo
import numpy as np, os, math
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
R='/home/claude/render/out/'; I='/home/claude/sara-polo-psicologa/proposta-a-la-soglia/img/'
D=[3.4,4.1,4.8,5.5]; tot=0
for pre,o,k,W in(('sg-','parete-',1.5,2400),('sgt-','tel-parete-',1.9/.74/3.4,1100)):
    for n in '0 1 2 3 1l 2l 3l'.split():
        im=Image.open(f'{R}{pre}{n}.png').convert('RGBA'); H=round(W*im.height/im.width); a=np.asarray(im).astype(float); al=a[...,3]
        ix=distance_transform_edt(al<250,return_distances=False,return_indices=True); rgb=a[...,:3][ix[0],ix[1]]
        rgb=Image.fromarray(rgb.astype(np.uint8)).resize((W,H),Image.BICUBIC)
        d=D[int(n[0])]+.088; s=3; px=W*s/(k*d); w=.95*px; cx=W*s/2; y=lambda z:H*s/2-(z-1.45)*px
        m=Image.new('L',(W*s,H*s),255); g=ImageDraw.Draw(m); yt=y(2.72); g.ellipse([cx-w,yt,cx+w,yt+2*w],fill=0); g.rectangle([cx-w,yt+w,cx+w,y(.24)],fill=0)
        rgb.putalpha(m.resize((W,H),Image.LANCZOS)); f=f'{I}{o}{n}.webp'; rgb.save(f,quality=86,method=6,alpha_quality=100); tot+=os.path.getsize(f)
        if n=='0': print(pre,'colore parete',np.asarray(rgb)[H//2,40][:3],np.asarray(rgb)[H-40,W-60][:3])
print(tot//1024,'KB')
