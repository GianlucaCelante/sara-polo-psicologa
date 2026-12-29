# La soglia: quattro pareti colorate con un'apertura ad arco, una dietro l'altra, e in fondo lo studio.
# Ogni parete e' resa da sola (le altre fanno ancora ombra), cosi' la pagina puo' attraversarle.
import sys, math
src=open(__file__.replace('soglia.py','stanza.py')).read().split("wall=mat('wall'")[0]
cosa,W,H,S,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
fmt=sys.argv[6] if len(sys.argv)>6 else 'largo'
sys.argv=['x','mattina','x',str(W),str(H),str(S),out]; exec(src)
D=[3.4,4.1,4.8,5.5]; COL=['#3E5F66','#759B98','#B7CCB6','#F1E1B4']; CZ=1.45
CAM0=-8.2                      # le poltrone stanno a y=0, distanza 8.2 dalla camera iniziale
def arch(k):
    y=CAM0+D[k]; w=.95; z0=.24; ztop=2.72; r=w; n=48
    inner=[(-w,z0+.0),(w,z0)]+[(r*math.cos(a),ztop-r+r*math.sin(a)) for a in [math.pi*i/n for i in range(n+1)]]
    B=7
    # parete: anello tra apertura e bordo esterno, con spessore
    import bmesh
    bm=bmesh.new(); th=.09
    def loop(yy): return [bm.verts.new((x,yy,z)) for x,z in inner]
    a=loop(y); b=loop(y+th); o=[bm.verts.new(p) for p in((-B,y,-4),(B,y,-4),(B,y,8),(-B,y,8))]
    ea=[bm.edges.new((a[i],a[(i+1)%len(a)])) for i in range(len(a))]; eo=[bm.edges.new((o[i],o[(i+1)%4])) for i in range(4)]
    bmesh.ops.triangle_fill(bm,edges=ea+eo,use_beauty=True)
    for i in range(len(a)):
        j=(i+1)%len(a); bm.faces.new((a[i],a[j],b[j],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('arch'); bm.to_mesh(me); bm.free()
    m=mat('w%d'%k,COL[k],.95,.10,26); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0
    me.materials.append(m); ob=bpy.data.objects.new('arch%d'%k,me); sc.collection.objects.link(ob); return ob
A=[arch(k) for k in range(4)]
# studio
wl=mat('wl','#F2EBD9',.95,.10,34); wl.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0
fl=mat('fl','#D9C6A6',.8,.2,18,.12); stanza=[]
def add(o): stanza.append(o); return o
add(box('floor',-7,7,-2.55,1.9,-.1,0,fl)); add(box('back',-7,7,1.9,2,0,10,wl)); add(box('sk',-7,7,1.885,1.9,0,.07,mat('sk','#F7F2E6',.7)))
fab1=mat('f1','#2F6068',.95,1.0,170,.4,.4); fab2=mat('f2','#DFA98F',.95,1.0,170,.3,.4); leg=mat('leg','#7A5B40',.5); tab=mat('tab','#F4EFE4',.6); wh=mat('v','#6A9A97',.5); gr=mat('g','#55744F',.7)
rg=add(cyl('rug',1.5,1.5,0,.02,mat('rug','#C5D5C4',1,1.0,130,.15),0,.15,128)); rb=rg.modifiers.new('b','BEVEL'); rb.width=.009; rb.segments=3
chair(fab1,leg,-.80,.18,36); chair(fab2,leg,.80,.18,-36)
cyl('tt',.20,.20,.40,.43,tab,0,.62); cyl('ts',.035,.06,0,.40,tab,0,.62,48)
prof=[(0,.43),(.04,.43),(.065,.47),(.07,.53),(.05,.60),(.024,.64),(.028,.67)]; n=48; v=[];f=[]
for rr,z in prof:
    for i in range(n): a=2*math.pi*i/n; v.append((rr*math.cos(a),.62+rr*math.sin(a),z))
for k in range(len(prof)-1):
    for i in range(n): f.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
obj('vase',v,f,wh,True)
def branch(p,dirv,L,seed):
    rnd=random.Random(seed); pts=[p]; d=Vector(dirv).normalized(); q=Vector(p)
    for i in range(9): d=(d+Vector((rnd.uniform(-.1,.1),rnd.uniform(-.1,.1),-.012*i))).normalized(); q=q+d*L/9; pts.append(tuple(q))
    cu=bpy.data.curves.new('br','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0022; sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for i,pp in enumerate(pts): sp.points[i].co=(*pp,1)
    o=bpy.data.objects.new('br',cu); sc.collection.objects.link(o); cu.materials.append(leg)
    for i in range(2,10):
        for sg in(-1,1):
            c=Vector(pts[i]); ld=(d.cross(Vector((0,1,0)))*sg+Vector((0,rnd.uniform(-.7,.7),.35))).normalized(); sd=ld.cross(Vector((rnd.uniform(-.4,.4),1,.2))).normalized(); LL=rnd.uniform(.05,.075); W_=LL*.38
            obj('leaf',[tuple(a) for a in(c,c+ld*LL*.35+sd*W_*.8,c+ld*LL*.7+sd*W_*.6,c+ld*LL,c+ld*LL*.7-sd*W_*.6,c+ld*LL*.35-sd*W_*.8)],[(0,1,2,3,4,5)],gr)
branch((0,.62,.65),(-.35,0,1),.40,1); branch((0,.62,.65),(.38,-.1,1),.36,4); branch((0,.62,.65),(.02,.1,1),.48,9)
# lampada a sfera
gl=bpy.data.materials.new('gl'); gl.use_nodes=True; b=gl.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=col('#FFFFFF'); b.inputs['Emission Color'].default_value=col('#FFE9C4'); b.inputs['Emission Strength'].default_value=1.5
import bmesh; bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=64,v_segments=32,radius=.17); me=bpy.data.meshes.new('sf'); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth=True
me.materials.append(gl); o=bpy.data.objects.new('sf',me); sc.collection.objects.link(o); o.location=(0,.75,2.02); cyl('filo',.004,.004,2.18,6,leg,0,.75,12)
# luce: sole di lato, cielo morbido
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=col('#F1F3EE'); w.node_tree.nodes['Background'].inputs[1].default_value=.85
def sun(dv,e,c,ang):
    L=bpy.data.lights.new('s','SUN'); L.energy=e; L.color=col(c)[:3]; L.angle=math.radians(ang); o=bpy.data.objects.new('s',L); sc.collection.objects.link(o); o.rotation_euler=Vector(dv).to_track_quat('-Z','Y').to_euler(); return o
sun((.62,.70,-.62) if cosa!='studio' else (.17,.9,-.055),2.3 if cosa!='studio' else 2.7,'#FFEBCB',3 if cosa!='studio' else 1.2)
def area(loc,t,sx,sy,e,c):
    L=bpy.data.lights.new('a','AREA'); L.shape='RECTANGLE'; L.size=sx; L.size_y=sy; L.energy=e; L.color=col(c)[:3]; o=bpy.data.objects.new('a',L); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(t)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False
area((-3.4,-1.2,2.6),(.3,.6,.6),1.8,2.4,85,'#FFF1D8')
cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co; co.rotation_euler=(math.radians(90),0,0)
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=S; c.use_adaptive_sampling=True; c.adaptive_threshold=.025; c.use_denoising=True; c.max_bounces=6; c.diffuse_bounces=4; c.sample_clamp_indirect=4
if cosa=='studio':
    # camera alla fine della corsa (c=5.2, distanza 3.0): campo di 6.6 m alle poltrone
    co.location=(0,CAM0+5.2,CZ); cd.lens=36*3.0/6.6; cd.sensor_width=36
    for a in A: a.visible_camera=False
    for a in A[:3]: a.hide_render=True
elif cosa=='tutto':
    co.location=(0,CAM0,CZ); cd.sensor_fit='HORIZONTAL'; cd.lens=24
else:
    # 'k' = parete k con l'ombra di quelle davanti; 'kl' = la stessa parete in piena luce
    k=int(cosa[0]); co.location=(0,CAM0,CZ)
    if fmt=='largo': cd.sensor_fit='HORIZONTAL'; cd.lens=24
    else: cd.sensor_fit='HORIZONTAL'; cd.lens=36/(1.9/.74/3.4)
    for o in bpy.data.objects:
        if o.type in('MESH','CURVE') and o.name!='arch%d'%k: o.visible_camera=False
    w.cycles_visibility.camera=False
    if cosa.endswith('l'):
        for a in A[:k]: a.hide_render=True
    sc.render.film_transparent=True
if cosa=='tutto' and fmt=='tel': cd.lens=36/(1.9/.74/3.4)
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.25
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
