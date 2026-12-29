# Greto del Piave visto dall'alto: ciottoli arrotondati, chiari, di grandezze diverse
import bpy, math, sys
import numpy as np
from mathutils import Vector, noise
W,S,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def col(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
m=bpy.data.materials.new('st'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=.62; b.inputs['Specular IOR Level'].default_value=.3
oi=n.new('ShaderNodeObjectInfo'); r=n.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'
cs=['#D9D6CC','#A9AAA3','#C2B8A4','#8C928F','#E8E5DC','#B7BDB8','#9C8F7D','#CFC9BA','#7A8587','#DDD3C2','#AFA79A','#E3E1DA']
e=r.color_ramp.elements; e[0].color=col(cs[0]); e[1].position=1/12; e[1].color=col(cs[1])
for i in range(2,12): x=e.new(i/12); x.color=col(cs[i])
l.new(oi.outputs['Random'],r.inputs['Fac'])
tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); l.new(tc.outputs['Object'],mp.inputs['Vector'])
cm=n.new('ShaderNodeCombineXYZ'); mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=57; l.new(oi.outputs['Random'],mu.inputs[0]); l.new(mu.outputs[0],cm.inputs[0]); l.new(cm.outputs[0],mp.inputs['Location'])
a=n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value=5; a.inputs['Detail'].default_value=10; a.inputs['Roughness'].default_value=.72; l.new(mp.outputs['Vector'],a.inputs['Vector'])
rr=n.new('ShaderNodeValToRGB'); rr.color_ramp.elements[0].position=.28; rr.color_ramp.elements[0].color=(.62,.62,.6,1); rr.color_ramp.elements[1].position=.72; rr.color_ramp.elements[1].color=(1.12,1.1,1.06,1); l.new(a.outputs['Fac'],rr.inputs['Fac'])
mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.8; l.new(r.outputs['Color'],mx.inputs[6]); l.new(rr.outputs['Color'],mx.inputs[7])
# venature chiare su alcune pietre
wv=n.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value=.16; wv.inputs['Distortion'].default_value=3.5; wv.inputs['Detail'].default_value=4; l.new(mp.outputs['Vector'],wv.inputs['Vector'])
wr=n.new('ShaderNodeValToRGB'); wr.color_ramp.elements[0].position=.955; wr.color_ramp.elements[0].color=(0,0,0,1); wr.color_ramp.elements[1].position=.985; wr.color_ramp.elements[1].color=(.55,.55,.55,1); l.new(wv.outputs['Fac'],wr.inputs['Fac'])
m2=n.new('ShaderNodeMix'); m2.data_type='RGBA'; g1=n.new('ShaderNodeMath'); g1.operation='MULTIPLY'; g1.inputs[1].default_value=17.3; l.new(oi.outputs['Random'],g1.inputs[0]); g2=n.new('ShaderNodeMath'); g2.operation='FRACT'; l.new(g1.outputs[0],g2.inputs[0]); g3=n.new('ShaderNodeMath'); g3.operation='GREATER_THAN'; g3.inputs[1].default_value=.66; l.new(g2.outputs[0],g3.inputs[0]); g4=n.new('ShaderNodeMath'); g4.operation='MULTIPLY'; l.new(g3.outputs[0],g4.inputs[0]); l.new(wr.outputs['Color'],g4.inputs[1]); l.new(g4.outputs[0],m2.inputs[0]); l.new(mx.outputs[2],m2.inputs[6]); m2.inputs[7].default_value=col('#F2F0EA'); l.new(m2.outputs[2],b.inputs['Base Color'])
bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.25; bu.inputs['Distance'].default_value=.02; l.new(a.outputs['Fac'],bu.inputs['Height']); l.new(bu.outputs['Normal'],b.inputs['Normal'])
import bmesh
meshes=[]
R=np.random.RandomState(4)
for i in range(16):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1); off=Vector(R.uniform(-50,50,3)); sx,sy,sz=1,R.uniform(.62,.92),R.uniform(.36,.56); p=R.uniform(1.95,2.35)
    for v in bm.verts:
        q=v.co.normalized(); k=(abs(q.x)**p+abs(q.y)**p+abs(q.z)**p)**(-1/p); k*=1+.16*noise.noise(q*.9+off)+.05*noise.noise(q*2.2+off); v.co=Vector((q.x*k*sx,q.y*k*sy,q.z*k*sz))
    me=bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free()
    for f in me.polygons: f.use_smooth=True
    me.materials.append(m); meshes.append((me,sy))
# riempimento a strati: prima i piccoli sotto, poi i grandi, poi piccoli negli spazi
B=1.12
def put(x,y,z,s,i):
    o=bpy.data.objects.new('p',meshes[i][0]); sc.collection.objects.link(o); o.location=(x,y,z); o.scale=(s,s,s); o.rotation_euler=(R.normal(0,.16),R.normal(0,.16),R.uniform(0,6.283))
P=[]
def pack(tries,smin,smax,z,over,ref):
    for _ in range(tries):
        s=smin+(smax-smin)*R.rand()**1.8; x,y=R.uniform(-B,B,2)
        if ref and any((x-a)**2+(y-b_)**2<((s+c)*over)**2 for a,b_,c in ref): continue
        i=R.randint(16); ref.append((x,y,s*.86)); put(x,y,z+s*.18,s,i)
low=[]; pack(9000,.022,.05,-.06,.80,low)
hi=[]; pack(5000,.085,.17,0,.93,hi); pack(9000,.045,.08,.0,.90,hi); pack(14000,.02,.042,.0,.88,hi)
me=bpy.data.meshes.new('g'); me.from_pydata([(-3,-3,-.09),(3,-3,-.09),(3,3,-.09),(-3,3,-.09)],[],[(0,1,2,3)]); sm=bpy.data.materials.new('sand'); sm.use_nodes=True; sm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=col('#6F6B60'); me.materials.append(sm); sc.collection.objects.link(bpy.data.objects.new('g',me))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=col('#DDE8EC'); w.node_tree.nodes['Background'].inputs[1].default_value=.75
L=bpy.data.lights.new('s','SUN'); L.energy=2.6; L.angle=.12; L.color=col('#FFF3DE')[:3]; o=bpy.data.objects.new('s',L); sc.collection.objects.link(o); o.rotation_euler=Vector((.55,-.45,-.9)).to_track_quat('-Z','Y').to_euler()
cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=2; co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); co.location=(0,0,5); sc.camera=co
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=S; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.max_bounces=4
sc.render.resolution_x=sc.render.resolution_y=W; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.35
sc.render.image_settings.file_format='PNG'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
print('ciottoli',len(low)+len(hi))
