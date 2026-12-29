import sys, numpy as np, OpenEXR
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
src,mode,dens,out=sys.argv[1],sys.argv[2],float(sys.argv[3]),sys.argv[4]
f=OpenEXR.File(src); ch={k:v for p in f.parts for k,v in p.channels.items()}
def get(tag):
    for k,v in ch.items():
        if tag in k and np.array(v.pixels).ndim==3: return np.array(v.pixels,dtype=np.float32)
    ks=[k for k in ch if tag in k]
    if ks: return np.stack([np.array(ch[k].pixels,dtype=np.float32) for k in sorted(ks)],-1)
    c={k:np.array(v.pixels) for k,v in ch.items()}; raise SystemExit(str(list(c)))
rgba=get('Combined'); pos=get('Position'); H,W=rgba.shape[:2]; a=np.clip(rgba[...,3:4],0,1); pos=pos/np.maximum(a,.02)
def lin(h): c=np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
yy=np.linspace(0,1,H)[:,None,None]; xx=np.linspace(0,1,W)[None,:,None]
P=dict(alba=('#C9D9DC','#F3EBD3','#E9ECE2','#FFE3AE',1.12),sera=('#1B3044','#A68B8C','#5C707C','#DDAE8C',1.3))[mode]
top,hor,fogc,glow,ex=[lin(x) if isinstance(x,str) else x for x in P]
hy=float(sys.argv[5]) if len(sys.argv)>5 else .72
t=np.clip(yy/hy,0,1)**1.5; sky=top*(1-t)+hor*t
g=np.exp(-(((xx-.12)/.42)**2+((yy-hy)/.30)**2)); sky=sky*(1-.55*g)+glow*.55*g
rgb=np.where(a>1e-3,rgba[...,:3]/np.maximum(a,1e-3),0)*ex
d=np.linalg.norm(pos-np.array([0,0,1.75]),axis=-1,keepdims=True); z=np.clip(pos[...,2:3],0,None)
from scipy.ndimage import maximum_filter
d=np.where(a<.985,maximum_filter(d,(5,5,1)),d); R=np.random.RandomState(2); nz=sum(zoom(R.rand(3*2**o+1,5*2**o+1),(H/(3*2**o+1),W/(5*2**o+1)),order=3)[:H,:W]*.5**o for o in range(5)); nz=np.pad(nz,((0,H-nz.shape[0]),(0,W-nz.shape[1])),'edge'); nz=(nz-nz.min())/(nz.max()-nz.min())
k=9.0; hf=np.where(z<.01,1,(1-np.exp(-z/k))/np.maximum(z/k,1e-3))
T=np.exp(-dens*(d*hf*.0125*(.75+.6*nz[...,None])+d*.0011))
fc=fogc*(1-.5*g)+glow*.5*g
fc=fc*(1-np.clip(z/160,0,.6))+sky*np.clip(z/160,0,.6)
res=(rgb*T+fc*(1-T))*a+sky*(1-a)
# foschia davanti al cielo, bassa sull'orizzonte
band=np.exp(-((yy-hy)/.055)**2)*(1-a)*.6*min(1,dens); res=res*(1-band)+fc*band
bl=gaussian_filter(res,(H*.012,H*.012,0)); res=res*.86+bl*.14
s=np.clip(res,0,None); s=s/(1+.12*s)*1.10
s=np.where(s<=.0031308,s*12.92,1.055*np.power(np.maximum(s,1e-6),1/2.4)-.055)
s+=np.random.RandomState(0).normal(0,.006,(H,W,1)); Image.fromarray((np.clip(s,0,1)*255+.5).astype(np.uint8)).save(out)
