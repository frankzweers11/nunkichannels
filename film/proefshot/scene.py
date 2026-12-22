"""Proefshot: een papieren bootje met een lichtje, onder de ster Nunki.
blender -b -P film/proefshot/scene.py -- --start 1 --end 240 --pct 100 --samples 48
Alles is code. De sterren van de Boogschutter staan waar ze boven Nederland
staan als ze pal zuid zijn: Nunki komt hier maar 11,5 graad boven de horizon."""
import bpy, math, random, sys, argparse, os
from mathutils import Vector, noise
A=argparse.ArgumentParser()
A.add_argument('--start',type=int,default=1);A.add_argument('--end',type=int,default=240);A.add_argument('--step',type=int,default=1)
A.add_argument('--pct',type=int,default=100);A.add_argument('--samples',type=int,default=48)
a=A.parse_args(sys.argv[sys.argv.index('--')+1:])
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..')); C=ROOT+'/.cache/proefshot/'
N=240; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; S.frame_start=1;S.frame_end=N;S.render.fps=24
def link(o): S.collection.objects.link(o); return o
def smooth(t): t=max(0,min(1,t)); return t*t*t*(t*(6*t-15)+10)

# --- materialen
def mat(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; n.nodes.clear()
    return m,n,(lambda t,**k:mk(n,t,**k))
def mk(n,t,**k):
    x=n.nodes.new(t)
    for q,v in k.items(): setattr(x,q,v)
    return x
def wire(n,f,fo,t,ti): n.links.new(f.outputs[fo],t.inputs[ti])

m_pap,n,M=mat('papier')
img=M('ShaderNodeTexImage'); img.image=bpy.data.images.load(C+'brief.png')
no=M('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=38; no.inputs['Detail'].default_value=6
tc=M('ShaderNodeTexCoord'); wire(n,tc,'Object',no,'Vector')
bu=M('ShaderNodeBump'); bu.inputs['Strength'].default_value=.18; bu.inputs['Distance'].default_value=.01; wire(n,no,0,bu,'Height')
di=M('ShaderNodeBsdfDiffuse'); tr=M('ShaderNodeBsdfTranslucent')
for q in (di,tr): wire(n,img,0,q,'Color'); wire(n,bu,0,q,'Normal')
mx=M('ShaderNodeMixShader'); mx.inputs[0].default_value=.55; wire(n,di,0,mx,1); wire(n,tr,0,mx,2)
oi=M('ShaderNodeObjectInfo'); em=M('ShaderNodeEmission'); wire(n,oi,'Color',em,'Color'); tc2=M('ShaderNodeTexCoord'); vd=M('ShaderNodeVectorMath',operation='DISTANCE'); wire(n,tc2,'Object',vd,0); vd.inputs[1].default_value=(0,0,.38)
gl=M('ShaderNodeMapRange',interpolation_type='SMOOTHERSTEP'); wire(n,vd,'Value',gl,0)
for i,v in ((1,.12),(2,1.15),(3,1.5),(4,.10)): gl.inputs[i].default_value=v
wire(n,gl,0,em,'Strength')
ad=M('ShaderNodeAddShader'); wire(n,mx,0,ad,0); wire(n,em,0,ad,1)
out=M('ShaderNodeOutputMaterial'); wire(n,ad,0,out,0)

HOR=(.011,.026,.044,1)
m_wat,n,M=mat('water')
tc=M('ShaderNodeTexCoord'); no=M('ShaderNodeTexNoise',noise_dimensions='4D'); no.inputs['Scale'].default_value=3.2; no.inputs['Detail'].default_value=4
wire(n,tc,'Object',no,'Vector')
no.inputs['W'].default_value=0; no.inputs['W'].keyframe_insert('default_value',frame=1); no.inputs['W'].default_value=3.2; no.inputs['W'].keyframe_insert('default_value',frame=N)
bu=M('ShaderNodeBump'); bu.inputs['Strength'].default_value=.35; bu.inputs['Distance'].default_value=.035; wire(n,no,0,bu,'Height')
p=M('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=(.003,.010,.016,1); p.inputs['Roughness'].default_value=.07; p.inputs['IOR'].default_value=1.33; wire(n,bu,0,p,'Normal')
cd=M('ShaderNodeCameraData'); dv=M('ShaderNodeMath',operation='DIVIDE'); wire(n,cd,'View Distance',dv,0); dv.inputs[1].default_value=-95
ex=M('ShaderNodeMath',operation='EXPONENT'); wire(n,dv,0,ex,0)
fog=M('ShaderNodeEmission'); fog.inputs[0].default_value=HOR
mx=M('ShaderNodeMixShader'); wire(n,ex,0,mx,0); wire(n,fog,0,mx,1); wire(n,p,0,mx,2)
out=M('ShaderNodeOutputMaterial'); wire(n,mx,0,out,0)

def emis(name,col,s):
    m,n,M=mat(name); e=M('ShaderNodeEmission'); e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=s
    o=M('ShaderNodeOutputMaterial'); wire(n,e,0,o,0); return m

# --- bootje: romp en zeil, onderverdeeld en licht gekreukt
def boat_mesh():
    V=[];F=[];UV=[]
    def quad(p,q,r,s,uvrot,k=14):
        b=len(V)
        for i in range(k+1):
            for j in range(k+1):
                u,v=i/k,j/k
                P=(Vector(p)*(1-u)+Vector(q)*u)*(1-v)+(Vector(s)*(1-u)+Vector(r)*u)*v
                c,sn=math.cos(uvrot),math.sin(uvrot); UV.append(((P.x*c-P.z*sn)*.62+.5,(P.x*sn+P.z*c)*.62+.12))
                w=.012*noise.noise(P*4.1)+.006*noise.noise(P*11)
                V.append(P+Vector((0,w if P.y>=0 else -w,w*.5)))
        for i in range(k):
            for j in range(k):
                x=b+i*(k+1)+j; F.append((x,x+k+1,x+k+2,x+1))
    B,T=(1.3,0,.66),(-1.3,0,.64); K1,K2=(.68,0,0),(-.68,0,0)
    for s in (1,-1):
        R=(0,.44*s,.50); Q=(0,.24*s,0)
        quad(B,R,Q,K1,.10*s); quad(R,T,K2,Q,.10*s); quad(K1,Q,K2,(0,0,0),0,6)
        P=(0,.012*s,1.28); G=(0,.17*s,.12)
        quad(P,(.74,0,.2),(.37,.085*s,.16),G,-.42); quad(P,(-.74,0,.2),(-.37,.085*s,.16),G,-.42)
    me=bpy.data.meshes.new('boot'); me.from_pydata(V,[],F); l=me.uv_layers.new()
    for lp in me.loops: l.data[lp.index].uv=UV[lp.vertex_index]
    me.materials.append(m_pap); return me
BM=boat_mesh()
boot=link(bpy.data.objects.new('boot',BM)); boot.color=(0,0,0,1)

# --- zee
g=bpy.data.meshes.new('zee'); g.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[],[(0,1,2,3)]); g.materials.append(m_wat)
zee=link(bpy.data.objects.new('zee',g)); T=24; REP=7
o=zee.modifiers.new('o','OCEAN'); o.geometry_mode='GENERATE'; o.spatial_size=T; o.size=1; o.repeat_x=o.repeat_y=REP
o.resolution=o.viewport_resolution=15; o.wave_scale=.34; o.wave_scale_min=.02; o.wind_velocity=3.1; o.choppiness=.9; o.wave_alignment=.3; o.wave_direction=math.radians(70); o.depth=200; o.random_seed=3
zee.location=(-T*REP/2+0,-T*1.0,0)
for f,t in ((1,1.0),(N,7.2)): o.time=t; o.keyframe_insert('time',frame=f)
g=bpy.data.meshes.new('ver'); g.from_pydata([(-900,130,-.05),(900,130,-.05),(900,1200,-.05),(-900,1200,-.05)],[],[(0,1,2,3)]); g.materials.append(m_wat); link(bpy.data.objects.new('ver',g))
def linear(id_):
    ad=id_.animation_data
    if not ad or not ad.action: return
    for lay in ad.action.layers:
        for st in lay.strips:
            for bag in st.channelbags:
                for fc in bag.fcurves:
                    for k in fc.keyframe_points: k.interpolation='LINEAR'
linear(zee); linear(m_wat.node_tree)

# --- de andere brieven, die een voor een aangaan
ver=[]
spots=[(-7.5,17,150),(6.5,24,163),(-15,34,172),(15.5,38,158),(-3.6,44,181),(25,56,168),(-28,60,186),(9,68,176),(-13,76,194),(38,82,190),(-44,88,199),(22,95,203),(2,104,197),(-26,112,207),(50,116,211),(-60,120,205)]
for i,(x,y,f) in enumerate(spots):
    b=link(bpy.data.objects.new('ver%d'%i,BM)); b.location=(x,y,-.1); b.rotation_euler[2]=random.uniform(-1.2,1.2)
    for ff,s in ((1,0),(f,0),(f+5,1.5),(f+16,1)): b.color=(.62*s,.22*s,.045*s,1); b.keyframe_insert('color',frame=ff)
    ver.append(b)

# --- lichtje in het zeil
L=bpy.data.lights.new('vlam','POINT'); L.color=(1,.56,.22); L.shadow_soft_size=.05
vl=link(bpy.data.objects.new('vlam',L)); vl.parent=boot; vl.location=(0,0,.42)
L2=bpy.data.lights.new('romp','POINT'); L2.color=(1,.5,.18); L2.shadow_soft_size=.04
for s in (1,-1):
    q=link(bpy.data.objects.new('romp',L2)); q.parent=boot; q.location=(.1*s,.24*s,.30)
mn=bpy.data.lights.new('nacht','SUN'); mn.color=(.45,.65,1); mn.energy=.05; mn.angle=.2
q=link(bpy.data.objects.new('nacht',mn)); q.visible_glossy=False; q.rotation_euler=(math.radians(-50),0,math.radians(40))

# --- hemel
W=bpy.data.worlds.new('nacht'); S.world=W; W.use_nodes=True; n=W.node_tree; n.nodes.clear(); M=lambda t,**k:mk(n,t,**k)
tc=M('ShaderNodeTexCoord'); sx=M('ShaderNodeSeparateXYZ'); wire(n,tc,'Generated',sx,0)
rp=M('ShaderNodeValToRGB'); wire(n,sx,2,rp,0); e=rp.color_ramp.elements
e[0].position=0; e[0].color=HOR; e[1].position=.6; e[1].color=(.0008,.0018,.0055,1); z=e.new(.16); z.color=(.0036,.0090,.0195,1)
no=M('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=6.5; no.inputs['Detail'].default_value=9; no.inputs['Roughness'].default_value=.62; wire(n,tc,'Generated',no,'Vector')
# de melkweg loopt rechts van de theepot omhoog
dot=M('ShaderNodeVectorMath',operation='DOT_PRODUCT'); wire(n,tc,'Generated',dot,0); dot.inputs[1].default_value=Vector((.86,-.17,-.42)).normalized()
ab=M('ShaderNodeMath',operation='ABSOLUTE'); wire(n,dot,'Value',ab,0)
mr=M('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP'); wire(n,ab,0,mr,0)
for i,v in ((1,0),(2,.34),(3,1),(4,0)): mr.inputs[i].default_value=v
mr2=M('ShaderNodeMapRange'); wire(n,no,0,mr2,0)
for i,v in ((1,.36),(2,.74),(3,0),(4,1)): mr2.inputs[i].default_value=v
mu=M('ShaderNodeMath',operation='MULTIPLY'); wire(n,mr,0,mu,0); wire(n,mr2,0,mu,1)
b1=M('ShaderNodeBackground'); wire(n,rp,0,b1,0)
b2=M('ShaderNodeBackground'); b2.inputs[0].default_value=(.022,.026,.036,1); wire(n,mu,0,b2,1)
ad=M('ShaderNodeAddShader'); wire(n,b1,0,ad,0); wire(n,b2,0,ad,1); out=M('ShaderNodeOutputWorld'); wire(n,ad,0,out,0)

def ster(az,alt,r,m,D=1500):
    d=Vector((math.sin(az)*math.cos(alt),math.cos(az)*math.cos(alt),math.sin(alt)))
    ob=link(bpy.data.objects.new('ster',m)); ob.location=d*D; ob.scale=[r]*3
    ob.visible_shadow=False; return ob
def bol(name,col,s):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1); ob=bpy.context.object; me=ob.data; bpy.data.objects.remove(ob); me.materials.append(emis(name,col,s)); return me
wit=[bol('s%d'%i,c,s) for i,(c,s) in enumerate([((.72,.83,1),2.2),((1,.95,.88),1.6),((.8,.88,1),.8),((1,.85,.7),.7)])]
hel=bol('hel',(.68,.82,1),7); nun=bol('nunki',(.62,.80,1),22)
LAT=52.2; RA0=283.82
for ra,de,mag in ((276.04,-34.38,1.85),(285.65,-29.88,2.6),(275.25,-29.83,2.7),(276.99,-25.42,2.8),(271.45,-30.42,2.98),(281.41,-26.99,3.17),(286.74,-27.67,3.32)):
    ster(math.radians(-(ra-RA0)*math.cos(math.radians(de))),math.radians(90-LAT+de),2.6-.45*(mag-1.85),hel)
ns=ster(0,math.radians(90-LAT-26.30),3.4,nun)
# het antwoord: als alle lichtjes branden, licht Nunki op
for f,k in ((1,3.4),(204,3.4),(217,9.5),(228,6.4),(240,7)): ns.scale=[k]*3; ns.keyframe_insert('scale',frame=f)
for i in range(2200):
    az=random.uniform(-1.1,1.1); alt=math.asin(random.uniform(.015,.8)); x=random.random()
    
    dicht=abs(math.degrees(az)-2)<13 and 1<math.degrees(alt)<15
    ster(az,alt,(.42 if dicht else .42+.8*x**7),wit[2+i%2] if dicht or x<.8 else random.choice(wit))

# --- deining: hoogte en helling van het water onder de boot, gladgestreken
import json, numpy as np
DF=C+'deining.json'
if os.path.exists(DF): raw=np.array(json.load(open(DF)))
else:
    raw=[]; o.repeat_x=o.repeat_y=1   # het patroon herhaalt zich per tegel
    for f in range(1,N+1,3):
        S.frame_set(f); ev=zee.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=ev.data
        co=np.empty(len(me.vertices)*3,dtype=np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
        x=(co[:,0]-(T*REP/2)+T/2)%T-T/2; y=(co[:,1]+T/2)%T-T/2; q=(abs(x)<1.2)&(abs(y)<.8)
        k=np.linalg.lstsq(np.c_[x[q],y[q],np.ones(q.sum())],co[q,2],rcond=None)[0]; raw.append((f,*map(float,k)))
    json.dump(raw,open(DF,'w')); raw=np.array(raw); o.repeat_x=o.repeat_y=REP
print('deining',raw[:,3].min(),raw[:,3].max())
for i,(f,sx_,sy_,h) in enumerate(raw):
    t=(f-1)/(N-1)
    boot.location=(0,0,h-.07); boot.rotation_euler=(math.atan(sy_)*.9+.03*math.sin(t*9),-math.atan(sx_)*.9,math.radians(-16+20*t))
    boot.keyframe_insert('location',frame=int(f)); boot.keyframe_insert('rotation_euler',frame=int(f))
for f in range(1,N+1,2):
    fl=1+.16*noise.noise(Vector((f*.09,0,0)))+.10*noise.noise(Vector((f*.31,5,0)))
    L.energy=17*fl; L.keyframe_insert('energy',frame=f); L2.energy=1.5*fl; L2.keyframe_insert('energy',frame=f)

# --- camera: van de brief naar de ster
cam=bpy.data.cameras.new('cam'); co=link(bpy.data.objects.new('cam',cam)); S.camera=co; cam.sensor_width=36; cam.clip_end=5000; cam.clip_start=.02; cam.dof.use_dof=True
for f in range(1,N+1):
    t=(f-1)/(N-1); e_=smooth((t-.06)/.86)
    mix=lambda p,q,k=e_:p+(q-p)*k
    dist=2.35*(10.2/2.35)**e_
    az=math.radians(mix(-20,0)); pos=Vector((math.sin(az)*dist,-math.cos(az)*dist,mix(.78,1.05)+.02*math.sin(t*7)))
    hoek=mix(-3.5,5.2,smooth((t-.18)/.76)); yaw=az+math.radians(mix(1.5,0))
    co.location=pos; co.rotation_euler=(math.radians(90+hoek),0,yaw); co.keyframe_insert('location',frame=f); co.keyframe_insert('rotation_euler',frame=f)
    cam.lens=mix(42,34); cam.keyframe_insert('lens',frame=f)
    cam.dof.focus_distance=max(.5,dist-.1)*(1+3*smooth((t-.55)/.35)); cam.dof.keyframe_insert('focus_distance',frame=f)
    cam.dof.aperture_fstop=mix(1.0,2.4); cam.dof.keyframe_insert('aperture_fstop',frame=f)

# --- renderen
S.render.engine='CYCLES'; cy=S.cycles; P=bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type='METAL'; P.get_devices()
for d in P.devices: d.use=(d.type=='METAL')
cy.device='GPU'; cy.samples=a.samples; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.02; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.denoising_use_gpu=True
cy.max_bounces=6; cy.diffuse_bounces=3; cy.transmission_bounces=4; cy.sample_clamp_indirect=4; cy.caustics_reflective=False; cy.caustics_refractive=False
S.render.use_persistent_data=True
S.render.resolution_x=1920;S.render.resolution_y=1080;S.render.resolution_percentage=a.pct
S.view_settings.view_transform='AgX'; S.view_settings.exposure=.5
S.render.image_settings.file_format='PNG'
S.render.filepath=C+('f/' if a.pct==100 and a.step==1 else 'proef/')
S.frame_start,S.frame_end,S.frame_step=a.start,a.end,a.step
S.render.use_overwrite=False
bpy.ops.render.render(animation=True)
