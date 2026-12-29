import bpy, math, sys, random
from mathutils import Vector
mode, cam, W, H, S, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def col(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def mat(name,hexc,rough=.8,bump=0,scale=200,var=0,sheen=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=n['Principled BSDF']; b.inputs['Base Color'].default_value=col(hexc); b.inputs['Roughness'].default_value=rough
    if sheen: b.inputs['Sheen Weight'].default_value=sheen
    if bump or var:
        tc=n.new('ShaderNodeTexCoord'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=6
        l.new(tc.outputs['Object'],t.inputs['Vector'])
        if bump:
            bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.004
            l.new(t.outputs['Fac'],bu.inputs['Height']); l.new(bu.outputs['Normal'],b.inputs['Normal'])
        if var:
            mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=var
            mx.inputs[6].default_value=col(hexc); l.new(t.outputs['Color'],mx.inputs[7]); l.new(mx.outputs[2],b.inputs['Base Color'])
    return m
def wood():
    m=bpy.data.materials.new('wood'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); l.new(tc.outputs['Object'],mp.inputs['Vector'])
    br=n.new('ShaderNodeTexBrick'); br.offset=.37; br.inputs['Scale'].default_value=1; br.inputs['Brick Width'].default_value=1.9; br.inputs['Row Height'].default_value=.16
    br.inputs['Mortar Size'].default_value=.0016; br.inputs['Color1'].default_value=col('#B99B76'); br.inputs['Color2'].default_value=col('#A98A65'); br.inputs['Mortar'].default_value=col('#5E4A35')
    l.new(mp.outputs['Vector'],br.inputs['Vector'])
    mp2=n.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value=(1.2,22,1); l.new(tc.outputs['Object'],mp2.inputs['Vector'])
    no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.2; no.inputs['Detail'].default_value=8; l.new(mp2.outputs['Vector'],no.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[0].color=(.72,.68,.62,1); r.color_ramp.elements[1].position=.7; r.color_ramp.elements[1].color=(1,1,1,1)
    l.new(no.outputs['Fac'],r.inputs['Fac'])
    mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.8
    l.new(br.outputs['Color'],mx.inputs[6]); l.new(r.outputs['Color'],mx.inputs[7]); l.new(mx.outputs[2],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.45
    return m
def obj(name,verts,faces,m,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update(); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o)
    o.data.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o
def box(name,x0,x1,y0,y1,z0,z1,m,bev=0,seg=4,sub=0):
    v=[(x,y,z) for z in (z0,z1) for y in (y0,y1) for x in (x0,x1)]
    f=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
    o=obj(name,v,f,m)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg
        for p in o.data.polygons: p.use_smooth=True
    return o
def cyl(name,r1,r2,z0,z1,m,x=0,y=0,n=64,cap=True):
    v=[];f=[]
    for z,r in((z0,r1),(z1,r2)):
        for i in range(n): a=2*math.pi*i/n; v.append((x+r*math.cos(a),y+r*math.sin(a),z))
    for i in range(n): f.append((i,(i+1)%n,n+(i+1)%n,n+i))
    if cap: f+= [tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
    o=obj(name,v,f,m)
    for p in o.data.polygons:
        if len(p.vertices)==4: p.use_smooth=True
    return o
def chair(m,mleg,x,y,rot,tall=1.0):
    e=bpy.data.objects.new('chair',None); sc.collection.objects.link(e)
    parts=[]
    # tub shell: sweep a rounded profile along a U path
    N=48; path=[]
    w,d=.40,.40
    for i in range(N+1):
        t=i/N; a=math.radians(-28+ (236)*t)   # from right-front round the back to left-front
        ex=2.7
        cx=w*math.copysign(abs(math.cos(a))**(2/ex),math.cos(a)); cy=d*math.copysign(abs(math.sin(a))**(2/ex),math.sin(a))
        k=math.sin(math.pi*t)  # 1 at back
        top=.60+.20*tall*(k**1.7)
        path.append((cx,cy,top,k))
    P=20; v=[];f=[]; th=.075
    for i,(cx,cy,top,k) in enumerate(path):
        i0=max(0,i-1); i1=min(N,i+1)
        tx=path[i1][0]-path[i0][0]; ty=path[i1][1]-path[i0][1]; L=math.hypot(tx,ty); nx,ny=ty/L,-tx/L
        z0=.17; lean=.06*k
        endt=min(i,N-i); sc_=min(1,.35+.65*math.sqrt(min(1,endt/4)))
        for j in range(P):
            a=2*math.pi*j/P; ex=3.2
            u=th*sc_*math.copysign(abs(math.cos(a))**(2/ex),math.cos(a)); vv=math.copysign(abs(math.sin(a))**(2/ex),math.sin(a))
            zc=(z0+top)/2; hh=(top-z0)/2*(.93+.07*sc_)
            z=zc+hh*vv; off=u+lean*max(0,(z-.4)/.4)
            v.append((cx+nx*off,cy+ny*off,z))
    for i in range(N):
        for j in range(P):
            a=i*P+j;b=i*P+(j+1)%P; f.append((a,b,b+P,a+P))
    f.append(tuple(range(P-1,-1,-1))); f.append(tuple(range(N*P,N*P+P)))
    sh=obj('shell',v,f,m,True); s=sh.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2; parts.append(sh)
    seat=box('seat',-.335,.335,-.42,.31,.30,.47,m,.07,6); parts.append(seat)
    base=box('base',-.345,.345,-.36,.33,.17,.31,m,.035,4); parts.append(base)
    for lx,ly in((-.29,-.29),(.29,-.29),(-.27,.29),(.27,.29)):
        parts.append(cyl('leg',.013,.02,0,.18,mleg,lx,ly,24))
    for p in parts: p.parent=e
    e.location=(x,y,0); e.rotation_euler=(0,0,math.radians(rot)); return e

wall=mat('wall','#C3CFCB',.95,.12,38); wall.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0; skirt=mat('sk','#D5DEDA',.6)
fab1=mat('f1','#1F4F57',.95,1.0,170,.45,.4); fab2=mat('f2','#CB9A45',.95,1.0,170,.4,.4)
leg=mat('leg','#4A3424',.45); wd=wood(); rug=mat('rug','#E2E4DE',1,1.0,130,.25)
tab=mat('tab','#6B4A31',.4); white=mat('w','#F0F0EC',.5); green=mat('g','#3E5F3C',.6)
box('floor',-6,6,-9,0,-.1,0,wd); box('wallb',-6,6,0,.1,0,6.4,wall); box('skirting',-6,6,-.018,0,0,.10,skirt,.004,2)
box('ceil',-6,6,-9,0.1,6.4,6.5,mat('c','#E8ECEA',.9))
box('wallr',4.4,4.5,-9,0,0,6.4,wall)
# rug
r=cyl('rug',1.42,1.42,0,.018,rug,1.15,-1.55,128)
b=r.modifiers.new('b','BEVEL'); b.width=.008; b.segments=3
chair(fab1,leg,.32,-1.42,32,1.0)       # opens toward camera-right
chair(fab2,leg,2.02,-1.50,-38,1.0)
# side table between, slightly back
cyl('tt',.21,.21,.47,.492,tab,1.16,-.92); cyl('ts',.016,.016,.0,.47,tab,1.16,-.92,32); cyl('tb',.13,.13,0,.014,tab,1.16,-.92)
# vase (lathe) and branches
prof=[(0,.492),(.045,.492),(.062,.53),(.066,.58),(.05,.64),(.026,.68),(.024,.72),(.03,.735)]
n=48;v=[];f=[]
for rr,z in prof:
    for i in range(n): a=2*math.pi*i/n; v.append((1.10+rr*math.cos(a),-.90+rr*math.sin(a),z))
for k in range(len(prof)-1):
    for i in range(n): f.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
vs=obj('vase',v,f,white,True); vs.modifiers.new('s','SUBSURF').render_levels=1
random.seed(7)
def branch(p,dirv,L,seed):
    rnd=random.Random(seed); pts=[p]; d=Vector(dirv).normalized(); q=Vector(p)
    for i in range(10):
        d=(d+Vector((rnd.uniform(-.10,.10),rnd.uniform(-.10,.10),-.012*i))).normalized(); q=q+d*L/10; pts.append(tuple(q))
    cu=bpy.data.curves.new('br','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0022; sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for i,pp in enumerate(pts): sp.points[i].co=(*pp,1)
    o=bpy.data.objects.new('br',cu); sc.collection.objects.link(o); cu.materials.append(leg)
    for i in range(3,11):
        for sgn in(-1,1):
            c=Vector(pts[i]); ld=(d.cross(Vector((0,1,0)))*sgn+Vector((0,rnd.uniform(-.7,.7),.35))).normalized(); sd=ld.cross(Vector((rnd.uniform(-.4,.4),1,.2))).normalized()
            LL=rnd.uniform(.045,.07); W_=LL*.36
            v=[c,c+ld*LL*.35+sd*W_*.8,c+ld*LL*.7+sd*W_*.6,c+ld*LL,c+ld*LL*.7-sd*W_*.6,c+ld*LL*.35-sd*W_*.8]
            obj('leaf',[tuple(a) for a in v],[(0,1,2,3,4,5)],green)
branch((1.10,-.90,.70),(-.30,.0,1),.42,1); branch((1.10,-.90,.70),(.35,-.1,1),.36,4); branch((1.10,-.90,.70),(.05,.1,1),.50,9)
# floor lamp
lx,ly=2.92,-.60
cyl('lb',.14,.14,0,.02,tab,lx,ly); cyl('lp',.009,.009,.02,1.5,tab,lx,ly,24)
shm=bpy.data.materials.new('shade'); shm.use_nodes=True; nb=shm.node_tree.nodes['Principled BSDF']; nb.inputs['Base Color'].default_value=col('#F1EBDD'); nb.inputs['Roughness'].default_value=.9; nb.inputs['Transmission Weight'].default_value=.0; nb.inputs['Subsurface Weight'].default_value=0
if mode=='sera':
    nb.inputs['Emission Color'].default_value=col('#FFC98A'); nb.inputs['Emission Strength'].default_value=2.6
cyl('shade',.20,.15,1.42,1.72,shm,lx,ly,64,False)
# frame on wall right? keep the wall empty (space is the subject)

# window: panel at the left, blocking the sun except for panes + foliage gobo
blk=mat('blk','#C3CFCB',1)
wx=-4.4
def pane(y0,y1,z0,z1): return (y0,y1,z0,z1)
# left wall with an opening y[-3.9,-1.7], z[.7,2.75]
oy0,oy1,oz0,oz1=-4.3,-1.9,.55,2.8
box('wl1',wx-.12,wx,-9,oy0,0,6.4,wall); box('wl2',wx-.12,wx,oy1,0,0,6.4,wall); box('wl3',wx-.12,wx,oy0,oy1,0,oz0,wall); box('wl4',wx-.12,wx,oy0,oy1,oz1,6.4,wall)
for i in range(0,4):
    y=oy0+(oy1-oy0)*i/3; box('m',wx-.08,wx-.03,y-.03,y+.03,oz0,oz1,white)
for i in range(0,3):
    z=oz0+(oz1-oz0)*i/2; box('m',wx-.08,wx-.03,oy0,oy1,z-.03,z+.03,white)
rnd=random.Random(3); gv=[];gf=[]
for i in range(210):
    c=Vector((wx-1.9+rnd.uniform(-.3,.3),rnd.gauss(-5.3,.75),rnd.gauss(4.15,.62))); a=rnd.uniform(0,6.28); L=rnd.uniform(.07,.14)
    d=Vector((rnd.uniform(-.3,.3),math.cos(a),math.sin(a))).normalized(); s=d.cross(Vector((1,0,0))).normalized(); k=len(gv)
    gv+= [tuple(c-d*L),tuple(c-d*L*.2+s*L*.45),tuple(c+d*L),tuple(c-d*L*.2-s*L*.45)]; gf.append((k,k+1,k+2,k+3))
if mode!='sera': obj('gobo',gv,gf,green)
def sun(dirv,strength,color,ang):
    L=bpy.data.lights.new('sun','SUN'); L.energy=strength; L.color=col(color)[:3]; L.angle=math.radians(ang); o=bpy.data.objects.new('sun',L); sc.collection.objects.link(o)
    o.rotation_euler=Vector(dirv).to_track_quat('-Z','Y').to_euler()
def area(loc,target,sx,sy,e,color):
    L=bpy.data.lights.new('a','AREA'); L.shape='RECTANGLE'; L.size=sx; L.size_y=sy; L.energy=e; L.color=col(color)[:3]; o=bpy.data.objects.new('a',L); sc.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']
if mode=='mattina':
    bg.inputs[0].default_value=col('#CFE0EA'); bg.inputs[1].default_value=.9
    sun((1,.62,-.30),5.2,'#FFE6C4',.7); area((-4.0,-3.1,1.7),(1,-1,1),2.4,2.2,95,'#E4EEF4'); area((0,-8,2.6),(0,0,1.2),6,2.5,120,'#EEF3F4'); EXP=.0
elif mode=='pomeriggio':
    bg.inputs[0].default_value=col('#E8E2D4'); bg.inputs[1].default_value=.7
    sun((1,.50,-.17),5.4,'#FFC27E',.8); area((-4.0,-3.1,1.7),(1,-1,1),2.4,2.2,70,'#FFE9CC'); area((0,-8,2.6),(0,0,1.2),6,2.5,85,'#F3ECE2'); EXP=.0
else:
    bg.inputs[0].default_value=col('#33506B'); bg.inputs[1].default_value=.8
    area((-4.0,-3.1,1.7),(1,-1,1),2.4,2.2,26,'#7FA3C9'); area((0,-8,2.6),(0,0,1.2),6,2.5,70,'#B9C6D2')
    L=bpy.data.lights.new('p','POINT'); L.energy=62; L.color=col('#FFCB94')[:3]; L.shadow_soft_size=.06; o=bpy.data.objects.new('p',L); sc.collection.objects.link(o); o.location=(lx,ly,1.55); EXP=.1
cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co
def look(loc,t,lens):
    co.location=loc; co.rotation_euler=(Vector(t)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); cd.lens=lens
if cam=='largo': look((.28,-6.9,1.25),(.28,0,1.25),34); cd.shift_y=-.012
elif cam=='tel': look((1.18,-6.9,1.25),(1.18,0,1.25),50); cd.shift_y=.20; cd.sensor_fit='HORIZONTAL'
elif cam=='alto': look((1.17,-1.35,6.0),(1.17,-1.349,0),50)
elif cam=='dettaglio': look((-.5,-3.9,1.15),(1.12,-.95,.62),62); cd.dof.use_dof=True; cd.dof.focus_distance=3.35; cd.dof.aperture_fstop=1.6
if cam=='alto':
    for o in bpy.data.objects:
        if o.name.split('.')[0] in('ceil','lb','lp','shade'): o.hide_render=True
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=S; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.02; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=7; cy.diffuse_bounces=5; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=4
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.film_transparent=False
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=EXP+ (.55 if mode!='sera' else .3)
sc.render.image_settings.file_format='PNG'; sc.render.filepath=out
bpy.ops.render.render(write_still=True)
