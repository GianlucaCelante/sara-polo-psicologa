import bpy, math, sys, random, numpy as np
from mathutils import Vector
mode,cam,W,H,S,out=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),sys.argv[6]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def col(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def simple(n,h,r=.9):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=col(h); b.inputs['Roughness'].default_value=r; b.inputs['Specular IOR Level'].default_value=.1; return m
def leafmat():
    m=bpy.data.materials.new('leaf'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    g=n.new('ShaderNodeNewGeometry'); r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].color=col('#4C6235'); e[1].color=col('#8C9450'); x=r.color_ramp.elements.new(.6); x.color=col('#667A3E')
    l.new(g.outputs['Random Per Island'],r.inputs['Fac'])
    d=n.new('ShaderNodeBsdfDiffuse'); t=n.new('ShaderNodeBsdfTranslucent'); mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.42
    l.new(r.outputs['Color'],d.inputs['Color']); l.new(r.outputs['Color'],t.inputs['Color']); l.new(d.outputs[0],mx.inputs[1]); l.new(t.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],n['Material Output'].inputs['Surface']); return m
LM=leafmat(); BK=simple('bark','#5B5346')
def poplar(seed,H=23.):
    R=np.random.RandomState(seed); V=[];F=[];M=[]
    def tube(pts,r0,r1,k=6):
        base=len(V)
        for i,p in enumerate(pts):
            r=r0+(r1-r0)*i/(len(pts)-1)
            for j in range(k): a=6.283*j/k; V.append((p[0]+r*math.cos(a),p[1]+r*math.sin(a),p[2]))
        for i in range(len(pts)-1):
            for j in range(k): F.append((base+i*k+j,base+i*k+(j+1)%k,base+(i+1)*k+(j+1)%k,base+(i+1)*k+j)); M.append(0)
    wob=[(R.normal()*.05*i/8,R.normal()*.05*i/8,H*.97*i/12) for i in range(13)]; tube(wob,.34,.02,8)
    leaves=[]
    for b in range(170):
        t=R.rand()**.9; z0=H*(.07+.86*t); a=R.rand()*6.283
        prof=1.75*(math.sin(math.pi*min(1,.12+.88*t)**.75))**.7*R.uniform(.55,1.12)+.12
        L=min(H*1.0-z0, R.uniform(2.2,4.6)*(1-.45*t))
        pts=[]
        for i in range(6):
            s=i/5; rr=prof*(1-(1-s)**2.0); aa=a+.25*s*R.normal()*.3
            pts.append((rr*math.cos(aa),rr*math.sin(aa),z0+L*s))
        tube(pts,.055*(1-.6*t),.008,4)
        n=int(210*(.5+L/4))
        s=R.rand(n)**.75; idx=np.minimum((s*5).astype(int),4); f=s*5-idx; P=np.array(pts); c=P[idx]*(1-f[:,None])+P[idx+1]*f[:,None]
        c=c+R.normal(size=(n,3))*np.array([.20,.20,.30]); leaves.append(c)
    c=np.concatenate(leaves); n=len(c); c=c[c[:,2]>1.6]; n=len(c)
    d=R.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1)[:,None]; u=np.cross(d,R.normal(size=(n,3))); u/=np.linalg.norm(u,axis=1)[:,None]; s=R.uniform(.055,.105,n)[:,None]
    q=np.stack([c-d*s,c+u*s*.8,c+d*s,c-u*s*.8],1).reshape(-1,3); b=len(V); V2=np.concatenate([np.array(V),q]); 
    faces=F+[(b+4*i,b+4*i+1,b+4*i+2,b+4*i+3) for i in range(n)]
    me=bpy.data.meshes.new('pop'); me.from_pydata(V2.tolist(),[],faces); me.materials.append(BK); me.materials.append(LM)
    mi=np.array(M+[1]*n,np.int32); me.polygons.foreach_set('material_index',mi); me.update(); return me
VAR=[poplar(i,h) for i,h in((1,23),(2,24.5),(3,21.5),(4,23.5))]
rnd=random.Random(5)
def put(x,y,s=1):
    o=bpy.data.objects.new('p',rnd.choice(VAR)); sc.collection.objects.link(o); o.location=(x,y,-.05); k=s*rnd.uniform(.9,1.08); o.scale=(k*rnd.uniform(.95,1.1),)*2+(k,); o.rotation_euler=(rnd.gauss(0,.012),rnd.gauss(0,.012),rnd.uniform(0,6.28))
# filare che si allontana sulla destra
for i in range(34): put(15.5+i*.62+rnd.uniform(-.3,.3), 26+i*6.6+rnd.uniform(-.5,.5))
# filare lontano di traverso, a sinistra
for i in range(26): put(-150+i*4.6, 235+i*1.6+rnd.uniform(-1,1),.92)
for i in range(30): put(-20+i*6.5, 430+rnd.uniform(-3,3),1)
# siepi (fronde basse)
def hedge():
    R=np.random.RandomState(8); n=9000; a=R.rand(n)*6.283; r=np.sqrt(R.rand(n)); h=R.rand(n)
    c=np.stack([r*np.cos(a)*1.5*(1-h*.45),r*np.sin(a)*1.2*(1-h*.45),h*2.1],1)+R.normal(size=(n,3))*.08; d=R.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1)[:,None]; u=np.cross(d,R.normal(size=(n,3))); u/=np.linalg.norm(u,axis=1)[:,None]; s=.07
    q=np.stack([c-d*s,c+u*s,c+d*s,c-u*s],1).reshape(-1,3); me=bpy.data.meshes.new('h'); me.from_pydata(q.tolist(),[],[(4*i,4*i+1,4*i+2,4*i+3) for i in range(n)]); me.materials.append(LM); return me
HD=hedge()
for i in range(70):
    o=bpy.data.objects.new('h',HD); sc.collection.objects.link(o); o.location=(-95+i*1.9+rnd.uniform(-.6,.6),150+rnd.uniform(-1,1)+i*.12,0); k=rnd.uniform(.5,1.15); o.scale=(k*1.2,k,k); o.rotation_euler=(0,0,rnd.uniform(0,6.28))
# campo con solchi
n=260; xs=np.linspace(-1,1,n); 
gx=np.sign(xs)*np.abs(xs)**2.2*700; gy=np.linspace(0,1,n)**2.4*1500-12
X,Y=np.meshgrid(gx,gy); Z=np.sin(X*.013+1)*.35*np.clip(Y/200,0,1)+np.sin(Y*.02)*.18*np.clip(Y/100,0,1)
me=bpy.data.meshes.new('g'); v=np.stack([X,Y,Z],-1).reshape(-1,3); me.from_pydata(v.tolist(),[],[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(n-1) for i in range(n-1)]); g=bpy.data.objects.new('g',me); sc.collection.objects.link(g)
m=bpy.data.materials.new('field'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
tc=N.new('ShaderNodeTexCoord'); a=N.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value=.9; a.inputs['Detail'].default_value=12; a.inputs['Roughness'].default_value=.75; L.new(tc.outputs['Object'],a.inputs['Vector'])
r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[0].color=col('#56683C'); r.color_ramp.elements[1].position=.7; r.color_ramp.elements[1].color=col('#9AA06A'); L.new(a.outputs['Fac'],r.inputs['Fac']); L.new(r.outputs['Color'],b.inputs['Base Color'])
f=N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=14; f.inputs['Detail'].default_value=8; L.new(tc.outputs['Object'],f.inputs['Vector']); bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=1; bu.inputs['Distance'].default_value=.16; L.new(f.outputs['Fac'],bu.inputs['Height']); L.new(bu.outputs['Normal'],b.inputs['Normal']); me.materials.append(m)
# erba in primo piano
R=np.random.RandomState(3); k=150000; gx=R.uniform(-1,1,k); y=R.rand(k)**1.7*46+2.2; x=gx*(y*.95+2); s=R.uniform(.05,.17,k)*(1+.6*(np.sin(x*1.3)*np.cos(y*.9)>.2)); a=R.uniform(0,6.283,k); lx=R.normal(size=k)*.05; w=.006+y*.0004
q=np.stack([np.stack([x-w*np.cos(a),y-w*np.sin(a),0*x],1),np.stack([x+w*np.cos(a),y+w*np.sin(a),0*x],1),np.stack([x+lx,y+lx*.5,s],1)],1).reshape(-1,3)
me=bpy.data.meshes.new('grass'); me.from_pydata(q.tolist(),[],[(3*i,3*i+1,3*i+2) for i in range(k)]); me.materials.append(LM); o=bpy.data.objects.new('grass',me); sc.collection.objects.link(o)
# profilo di colli
def ridge(y,h,seed,x0,x1):
    R=np.random.RandomState(seed); n=220; xs=np.linspace(x0,x1,n); z=np.zeros(n)
    for o_ in range(5): kk=3*2**o_+2; p=R.rand(kk); z+=np.interp(np.linspace(0,kk-1,n),np.arange(kk),p)*.55**o_
    z=np.convolve(np.pad(z,6,'edge'),np.hanning(13)/np.hanning(13).sum(),'valid'); z=h*(z-z.min())/(z.max()-z.min())+h*.25
    v=[(xs[i],y,-5) for i in range(n)]+[(xs[i],y,z[i]) for i in range(n)]; me=bpy.data.meshes.new('r'); me.from_pydata(v,[],[(i,i+1,n+i+1,n+i) for i in range(n-1)]); me.materials.append(simple('hill','#5A6F63')); o=bpy.data.objects.new('r',me); sc.collection.objects.link(o)
ridge(1450,105,4,-1500,1500); ridge(3200,420,9,-3200,3200)
# casa
hm=simple('house','#D8CDB8'); rf=simple('roof','#8A5F4A'); wn=simple('win','#2A3336')
if mode=='sera':
    b=wn.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=col('#FFC477'); b.inputs['Emission Strength'].default_value=7
def mesh(v,f,m):
    me=bpy.data.meshes.new('m'); me.from_pydata(v,[],f); me.materials.append(m); o=bpy.data.objects.new('m',me); sc.collection.objects.link(o)
def house(x,y,w,d,h,rh):
    v=[(x,y,0),(x+w,y,0),(x+w,y+d,0),(x,y+d,0),(x,y,h),(x+w,y,h),(x+w,y+d,h),(x,y+d,h),(x,y+d/2,h+rh),(x+w,y+d/2,h+rh)]
    mesh(v,[(0,1,5,4),(1,2,6,9,5),(2,3,7,6),(3,0,4,8,7)],hm)
    e=.5; k=rh/(d/2); mesh([(x-e,y-e,h-e*k),(x+w+e,y-e,h-e*k),(x+w+e,y+d/2,h+rh+.1),(x-e,y+d/2,h+rh+.1),(x-e,y+d+e,h-e*k),(x+w+e,y+d+e,h-e*k)],[(0,1,2,3),(3,2,5,4)],rf)
house(-50,176,15,8,6.2,2.1); house(-35,177.5,8,6,3.8,1.6)
for wx,wz,on in((-47.5,3.9,1),(-43.4,3.9,1),(-39.4,3.9,0),(-47.5,1.0,0),(-39.4,1.0,0)):
    mesh([(wx,175.9,wz),(wx+1.25,175.9,wz),(wx+1.25,175.9,wz+1.6),(wx,175.9,wz+1.6)],[(0,1,2,3)],wn if (on or mode!='sera') else simple('w0','#20282C'))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']
L=bpy.data.lights.new('s','SUN'); o=bpy.data.objects.new('s',L); sc.collection.objects.link(o)
if mode=='alba': bg.inputs[0].default_value=col('#DCE6E6'); bg.inputs[1].default_value=.85; L.energy=4.6; L.color=col('#FFD9A0')[:3]; L.angle=.03; dv=(.80,-.42,-.30)
else: bg.inputs[0].default_value=col('#7E93A6'); bg.inputs[1].default_value=.42; L.energy=.5; L.color=col('#F2A777')[:3]; L.angle=.1; dv=(.8,-.5,-.12)
o.rotation_euler=Vector(dv).to_track_quat('-Z','Y').to_euler()
cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co; cd.clip_end=6000
co.location=(0,0,1.75); co.rotation_euler=(math.radians(90),0,0)
if cam=='largo': cd.lens=33; cd.shift_y=.17
elif cam=='striscia': cd.lens=36; cd.shift_y=.10; co.location=(-14,0,1.9)
else: cd.lens=36; cd.sensor_fit='HORIZONTAL'; cd.shift_y=.50; co.location=(4.5,0,1.75)
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=S; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.max_bounces=5; c.diffuse_bounces=3; c.transmission_bounces=3
sc.render.film_transparent=True; sc.render.resolution_x=W; sc.render.resolution_y=H
vl=sc.view_layers[0]; vl.use_pass_position=True
sc.render.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(sc.render.image_settings,'media_type') else None
sc.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; sc.render.filepath=out
bpy.ops.render.render(write_still=True)
