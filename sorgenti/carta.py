# Fogli di carta sovrapposti, ognuno con un'apertura: luce radente e ombre vere
import bpy, math, sys, random
import numpy as np
from mathutils import Vector
fmt,W,H,S,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def col(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def paper(h):
    m=bpy.data.materials.new('p'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Base Color'].default_value=col(h); b.inputs['Roughness'].default_value=.95; b.inputs['Specular IOR Level'].default_value=.12
    tc=n.new('ShaderNodeTexCoord'); a=n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value=95; a.inputs['Detail'].default_value=8; a.inputs['Roughness'].default_value=.7; l.new(tc.outputs['Object'],a.inputs['Vector'])
    bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.34; bu.inputs['Distance'].default_value=.006; l.new(a.outputs['Fac'],bu.inputs['Height']); l.new(bu.outputs['Normal'],b.inputs['Normal']); return m
AR=W/H; hw,hh=(1.0,1/AR) if AR>=1 else (AR,1.0)
COL=['#FDF9E6','#F6E59A','#C3D67E','#6DB285','#2B8587','#1F5A80','#1B3461'] if fmt!='quadro' else ['#FBF8F0','#E6ECF0','#C3D3E1','#98B1CB','#6C8DB0','#486A92','#304B73']
rnd=np.random.RandomState(11)
ph=rnd.rand(8,2)*6.283
def contour(k,n=420):
    # apertura del foglio k: cresce con k, le curve si trasformano piano da un foglio all'altro
    t=np.linspace(0,2*math.pi,n,endpoint=False); g=k/6
    r=1+ .13*np.sin(2*t+ph[0,0]+g*.9)+.085*np.sin(3*t+ph[1,0]-g*1.3)+.028*np.sin(5*t+ph[2,0]+g*2.1)+.008*np.sin(9*t+ph[3,0]+g*3)
    if fmt=='largo': a,b,cx,cy=.50+.105*k,.285+.062*k,-.02+.012*k,.0
    elif fmt=='tel': a,b,cx,cy=.335+.05*k,.50+.085*k,.0,.12-.01*k
    else: a,b,cx,cy=.36+.075*k,.44+.075*k,0,0
    return np.stack([cx+a*r*np.cos(t),cy+b*r*np.sin(t)],1)
gap=.030
def sheet(k,h):
    z=k*gap; n=420; c=contour(k-1,n) if k else None; B=3.0
    m=paper(h)
    if k==0:
        v=[(-B,-B,0),(B,-B,0),(B,B,0),(-B,B,0)]; f=[(0,1,2,3)]
    else:
        # anello: contorno interno, contorno esterno quadrato campionato sugli stessi angoli
        t=np.linspace(0,2*math.pi,n,endpoint=False); o=np.stack([np.cos(t),np.sin(t)],1); o=o/np.abs(o).max(1,keepdims=True)*B
        lift=.010*np.sin(3*t+k)+.012*np.sin(2*t+k*2.2)     # il bordo si solleva appena, come carta vera
        mid=c+(o-c)*.06; thick=.0042
        rings=[(c,z+lift),(c,z+lift-thick),(mid,z-thick+lift*.4),(o,np.full(n,z-thick))]
        top=[(mid,z+lift*.4),(o,np.full(n,z))]
        v=[];f=[]
        def add(p,zz): v.extend([(p[i,0],p[i,1],float(zz[i])) for i in range(n)]); return len(v)-n
        a=add(*rings[0]); b=add(*rings[1]); c2=add(*top[0]); d=add(*top[1])
        for i in range(n):
            j=(i+1)%n; f+= [(a+i,a+j,c2+j,c2+i),(c2+i,c2+j,d+j,d+i),(b+i,b+j,a+j,a+i)]
    me=bpy.data.meshes.new('s'); me.from_pydata(v,[],f); me.materials.append(m); me.update(); ob=bpy.data.objects.new('s',me); sc.collection.objects.link(ob)
    import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
for k in range(7): sheet(k,COL[k])
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=col('#F4F8FF'); w.node_tree.nodes['Background'].inputs[1].default_value=.62
L=bpy.data.lights.new('a','AREA'); L.energy=95; L.size=.9; L.color=col('#FFF0DD')[:3]; o=bpy.data.objects.new('a',L); sc.collection.objects.link(o); o.location=(-2.6,2.3,2.5); o.rotation_euler=(Vector((0,0,0))-Vector(o.location)).to_track_quat('-Z','Y').to_euler()
cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co; co.location=(0,0,6); cd.lens=50; cd.type='PERSP'
cd.sensor_width=36; cd.sensor_fit='HORIZONTAL' if AR>=1 else 'VERTICAL'; cd.lens=36*(6-.09)/2.0; cd.sensor_height=36
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=S; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.max_bounces=5
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.view_settings.exposure=.38
sc.render.image_settings.file_format='PNG'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
