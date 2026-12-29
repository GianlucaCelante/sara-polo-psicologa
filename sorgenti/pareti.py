# Rifinitura delle pareti: bordo dell'arco ricalcolato con precisione e colore esteso sotto il bordo
import numpy as np, os, math
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
R='/home/claude/render/out/'; I='/home/claude/sara-polo-psicologa/proposta-a-la-soglia/img/'
D=[3.4,4.1,4.8,5.5]; tot=0
# px, py: margine in piu' attorno alla parete, per poterla rimpicciolire sugli schermi bassi senza scoprire i bordi
for pre,o,k,W,px_,py_ in(('sg-','parete-',1.5,1800,1.4,1.1),('sgt-','tel-parete-',1.9/.74/3.4,800,1.6,1.0)):
    for n in '0 1 2 3 1l 2l 3l'.split():
        im=Image.open(f'{R}{pre}{n}.png').convert('RGBA'); H=round(W*im.height/im.width); a=np.asarray(im).astype(float); al=a[...,3]
        ix=distance_transform_edt(al<250,return_distances=False,return_indices=True); rgb=a[...,:3][ix[0],ix[1]]
        rgb=Image.fromarray(rgb.astype(np.uint8)).resize((W,H),Image.BICUBIC)
        d=D[int(n[0])]+.088; s=3; px=W*s/(k*d); w=.95*px; cx=W*s/2; y=lambda z:H*s/2-(z-1.45)*px
        m=Image.new('L',(W*s,H*s),255); g=ImageDraw.Draw(m); yt=y(2.72); g.ellipse([cx-w,yt,cx+w,yt+2*w],fill=0); g.rectangle([cx-w,yt+w,cx+w,y(.24)],fill=0)
        if n=='0':
            # la prima parete, lontano dall'arco, diventa una tinta esatta: la stessa dello sfondo della pagina
            v=np.asarray(rgb).astype(float); q=np.asarray(m.resize((W,H))).astype(float); t=np.clip(distance_transform_edt(q>128)/(W*.10),0,1)[...,None]; t=t*t*(3-2*t)
            rgb=Image.fromarray((v*(1-t)+np.array([62,108,109.])*t+.5).astype(np.uint8))
        rgb.putalpha(m.resize((W,H),Image.LANCZOS)); mx,my=round(W*(px_-1)/2),round(H*(py_-1)/2); rgb=Image.fromarray(np.pad(np.asarray(rgb),((my,my),(mx,mx),(0,0)),'edge')); f=f'{I}{o}{n}.webp'; rgb.save(f,quality=93 if n=='0' else 86,method=6,alpha_quality=100); tot+=os.path.getsize(f)
        if n=='0': print(pre,'colore parete',np.asarray(rgb)[H//2,4][:3],rgb.size)
print(tot//1024,'KB')
# lo studio: parete e pavimento proseguono ai lati, per gli schermi molto larghi
st=Image.open(R+'sg-studio.png').convert('RGB').resize((1600,1600),Image.LANCZOS); a=np.pad(np.asarray(st),((0,0),(320,320),(0,0)),'edge')
Image.fromarray(a).save(I+'studio.webp',quality=88,method=6); print('studio',a.shape,os.path.getsize(I+'studio.webp')//1024,'KB')
