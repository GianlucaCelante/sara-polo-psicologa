# Fogli di carta blu, uno per file, ciascuno con la sua ombra: la pagina li apre uno dopo l'altro
import numpy as np, os
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
OUT='/home/claude/sara-polo-psicologa/proposta-c-fogli/img/'; N=1500; SS=2
COL=['#E6ECF0','#C3D3E1','#98B1CB','#6C8DB0','#486A92','#304B73']
ph=np.random.RandomState(11).rand(8,2)*6.283
def contorno(k,n=900):
    t=np.linspace(0,2*np.pi,n,endpoint=False); g=k/6
    r=1+.13*np.sin(2*t+ph[0,0]+g*.9)+.085*np.sin(3*t+ph[1,0]-g*1.3)+.028*np.sin(5*t+ph[2,0]+g*2.1)+.008*np.sin(9*t+ph[3,0]+g*3)
    a,b=.40+.082*(k),.44+.080*(k)
    return np.stack([a*r*np.cos(t),-b*r*np.sin(t)],1)
def foro(k,dx=0,dy=0):
    c=contorno(k)*N/2*SS+N*SS/2; im=Image.new('L',(N*SS,N*SS),255); ImageDraw.Draw(im).polygon([(x+dx*SS,y+dy*SS) for x,y in c],fill=0)
    return np.asarray(im.resize((N,N),Image.LANCZOS)).astype(float)/255
R=np.random.RandomState(3); fibra=gaussian_filter(R.normal(size=(N,N)),1.1)*1.0+gaussian_filter(R.normal(size=(N,N)),5)*2.6; fibra/=fibra.std()
yy,xx=np.mgrid[0:N,0:N]/N; luce=1.045-.085*(xx*.55+yy*.75)          # luce radente da in alto a sinistra
tot=0
for k in range(6):
    c=np.array([int(COL[k][i:i+2],16) for i in(1,3,5)],float); m=foro(k)
    # bordo: filo chiaro dove la carta prende luce (in basso a destra del foro), scuro dalla parte opposta
    spess=foro(k,3.2,4.2); chiaro=np.clip(m-foro(k,-2.4,-3.2),0,1); scuro=np.clip(m-foro(k,2.4,3.2),0,1)
    rgb=c[None,None,:]*luce[...,None]*(1+fibra[...,None]*.0085); rgb=rgb+(255-rgb)*(chiaro*.42)[...,None]; rgb=rgb*(1-scuro*.16)[...,None]
    # ombra gettata sul foglio sotto, solo dentro il foro
    o=np.clip(gaussian_filter(foro(k,20,28),17)*.40+gaussian_filter(foro(k,8,11),6)*.24,0,.58)*(1-m)
    al=m+o; col=(rgb*m[...,None]+np.array([18,34,60.])*o[...,None])/np.maximum(al,1e-4)[...,None]
    im=np.dstack([np.clip(col,0,255),np.clip(al,0,1)*255]).astype(np.uint8); f=OUT+f'strato-{k+1}.webp'; Image.fromarray(im).save(f,quality=84,method=6,alpha_quality=92); tot+=os.path.getsize(f)
print(tot//1024,'KB')
bg=Image.new('RGBA',(N,N),'#FBF8F0')
for k in range(6): bg.alpha_composite(Image.open(OUT+f'strato-{k+1}.webp').convert('RGBA'))
bg.convert('RGB').resize((700,700)).save('/home/claude/render/strati.png')
