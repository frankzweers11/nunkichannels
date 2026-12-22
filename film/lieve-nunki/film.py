"""Lieve Nunki: een korte film, helemaal uit code.
blender -b -P film/lieve-nunki/film.py -- --shot 1 [--frames 1,40,90] [--pct 100] [--samples 20]
Shots: 1 schrijven, 2 vouwen, 3 uitvaren, 4 storm, 5 tussen de sterren, 6 antwoord.
Elk shot heeft een functie die per beeld alles neerzet; er zijn geen keyframes."""
import bpy, math, random, sys, argparse, os, json, time
import numpy as np
from mathutils import Vector, noise, Matrix
A=argparse.ArgumentParser(); A.add_argument('--shot',type=int); A.add_argument('--frames',default=''); A.add_argument('--pct',type=int,default=100); A.add_argument('--samples',type=int,default=20); A.add_argument('--licht',type=float,default=1); A.add_argument('--naam',default=''); A.add_argument('--schuif',type=float,default=0)
a=A.parse_args(sys.argv[sys.argv.index('--')+1:])
C=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../.cache/lieve-nunki'))+'/'
DUUR={1:8.5,2:12,3:8,4:10.5,5:14,6:15}; FPS=24
SH=a.shot; N=int(DUUR[SH]*FPS); random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; V=Vector; rad=math.radians
def link(o): S.collection.objects.link(o); return o
def ob(name,data): return link(bpy.data.objects.new(name,data))
def sm(t,p=0,q=1):
    t=max(0,min(1,(t-p)/(q-p))); return t*t*t*(t*(6*t-15)+10)
def mix(p,q,k): return p+(q-p)*k
def ns(x,k=0): return noise.noise(V((x,k*7.3,1.7)))
class Mat:
    def __init__(s,name=None,tree=None):
        if tree is None: s.m=bpy.data.materials.new(name); s.m.use_nodes=True; tree=s.m.node_tree
        s.t=tree; s.t.nodes.clear()
    def __call__(s,typ,inp=None,**k):
        x=s.t.nodes.new(typ if typ.startswith('Shader') else 'ShaderNode'+typ)
        for q,v in k.items(): setattr(x,q,v)
        for q,v in (inp or {}).items():
            if isinstance(v,tuple) and len(v)==2 and hasattr(v[0],'outputs'): s.t.links.new(v[0].outputs[v[1]],x.inputs[q])
            elif hasattr(v,'outputs'): s.t.links.new(v.outputs[0],x.inputs[q])
            else: x.inputs[q].default_value=v
        return x
    def rng(s,v,a0,a1,b0,b1): return s('MapRange',{0:v,1:a0,2:a1,3:b0,4:b1},interpolation_type='SMOOTHSTEP')
    def out(s,x,w=False): s('OutputWorld' if w else 'OutputMaterial',{0:x}); return getattr(s,'m',None)
def img(f,data=False):
    i=bpy.data.images.load(C+f)
    if data: i.colorspace_settings.name='Non-Color'
    return i
def emis(name,col,s):
    M=Mat(name); return M.out(M('Emission',{0:(*col,1),1:s}))
def lamp(name,col,size=.05,typ='POINT'):
    L=bpy.data.lights.new(name,typ); L.color=col
    if typ=='POINT': L.shadow_soft_size=size
    o=ob(name,L); return o
def mesh(name,co,faces,mats=()):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(c) for c in co],[],faces)
    for m in mats: me.materials.append(m)
    return me

# ---------------------------------------------------------------- papier en bootje
def papier(M,color):
    tc=M('TexCoord'); no=M('TexNoise',{'Vector':(tc,'Object'),'Scale':38,'Detail':6})
    vo=M('TexVoronoi',{'Vector':(tc,'Object'),'Scale':3.2},feature='DISTANCE_TO_EDGE')
    h=M('Math',{0:no,1:M('Math',{0:vo,1:.5},operation='MULTIPLY')},operation='ADD')
    bu=M('Bump',{'Strength':.2,'Distance':.012,'Height':h})
    return M('MixShader',{0:.55,1:M('BsdfDiffuse',{'Color':color,'Normal':bu}),2:M('BsdfTranslucent',{'Color':color,'Normal':bu})})
M=Mat('bootpapier'); tx=M('TexImage',image=img('brief.png')); p=papier(M,tx)
# obj.color = gloed voor de verre bootjes; helder bij de vlam, uitdovend naar de punten
vd=M('VectorMath',{0:(M('TexCoord'),'Object'),1:(0,0,.36)},operation='DISTANCE'); gl=M.rng((vd,'Value'),.10,1.15,1.5,.10)
ec=M('Mix',{0:1.0,6:(M('ObjectInfo'),'Color'),7:tx},data_type='RGBA',blend_type='MULTIPLY')
e=M('Emission',{0:(ec,2),1:gl}); m_boot=M.out(M('AddShader',{0:p,1:e}))
def boat_mesh():
    P_,F_,UV=[],[],[]
    def quad(p,q,r,s,rot,k=14):
        b=len(P_)
        for i in range(k+1):
            for j in range(k+1):
                u,v=i/k,j/k; P=(V(p)*(1-u)+V(q)*u)*(1-v)+(V(s)*(1-u)+V(r)*u)*v
                c,n=math.cos(rot),math.sin(rot); UV.append(((P.x*c-P.z*n)*.62+.5,(P.x*n+P.z*c)*.62+.12))
                w=.012*noise.noise(P*4.1)+.006*noise.noise(P*11); P_.append(P+V((0,w if P.y>=0 else -w,w*.5)))
        for i in range(k):
            for j in range(k): x=b+i*(k+1)+j; F_.append((x,x+k+1,x+k+2,x+1))
    B,T,K1,K2=(1.3,0,.66),(-1.3,0,.64),(.68,0,0),(-.68,0,0)
    for s in (1,-1):
        R=(0,.44*s,.50); Q=(0,.24*s,0)
        quad(B,R,Q,K1,.10*s); quad(R,T,K2,Q,.10*s); quad(K1,Q,K2,(0,0,0),0,6)
        P=(0,.012*s,1.28); G=(0,.17*s,.12)
        quad(P,(.74,0,.2),(.37,.085*s,.16),G,-.42); quad(P,(-.74,0,.2),(-.37,.085*s,.16),G,-.42)
    me=mesh('boot',P_,F_,[m_boot]); l=me.uv_layers.new()
    for lp in me.loops: l.data[lp.index].uv=UV[lp.vertex_index]
    return me
BM=boat_mesh()
class Boot:
    """bootje met echte lampjes erin"""
    def __init__(s):
        s.o=ob('boot',BM); s.o.color=(0,0,0,1); s.l=[]
        for x,y,z,w in ((0,0,.42,17),(.1,.24,.30,1.5),(-.1,-.24,.30,1.5)):
            q=lamp('vlam',(1,.55,.21)); q.parent=s.o; q.location=(x,y,z); s.l.append((q,w))
    def licht(s,k,f,seed=0):
        fl=a.licht*k*(1+.16*ns(f*.09,seed)+.10*ns(f*.31,seed+5))
        for q,w in s.l: q.data.energy=w*max(0,fl); q.hide_render=fl<.002

# ---------------------------------------------------------------- zee
T=24
def water(HOR,fog=95,rough=.07,bump=.35):
    M=Mat('water'); no=M('TexNoise',{'Vector':(M('TexCoord'),'Object'),'Scale':3.2,'Detail':4},noise_dimensions='4D')
    bu=M('Bump',{'Strength':bump,'Distance':.035,'Height':no})
    p=M('BsdfPrincipled',{'Base Color':(.003,.010,.016,1),'Roughness':rough,'IOR':1.33,'Normal':bu})
    ex=M('Math',{0:M('Math',{0:(M('CameraData'),'View Distance'),1:-fog},operation='DIVIDE')},operation='EXPONENT')
    fo=M('Emission',{0:HOR}); m=M.out(M('MixShader',{0:ex,1:fo,2:p})); m['x']=1
    return m,no,fo
class Zee:
    def __init__(s,HOR,schaal=.34,wind=3.1,chop=.9,rep=6,fog=95,mn=.02,**k):
        s.m,s.no,s.fo=water(HOR,fog,**k); s.mods=[]
        for name,r in (('zee',rep),('peil',1)):
            o=ob(name,mesh(name,[(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[(0,1,2,3)],[s.m])); q=o.modifiers.new('o','OCEAN'); q.geometry_mode='GENERATE'
            q.spatial_size=T;q.size=1;q.repeat_x=q.repeat_y=r;q.resolution=q.viewport_resolution=15;q.wave_scale=schaal;q.wave_scale_min=mn;q.wind_velocity=wind;q.choppiness=chop
            q.wave_alignment=.3;q.wave_direction=rad(70);q.depth=200;q.random_seed=3; s.mods.append(q)
            if name=='zee': o.location=(-T*rep/2,-T,0); o.hide_viewport=True
            else: o.hide_render=True; o.location=(-T/2 if rep%2 else 0,0,0); s.peil=o; s.off=o.location.x
        ob('ver',mesh('ver',[(-900,T*(rep-1)-2,-.05),(900,T*(rep-1)-2,-.05),(900,1500,-.05),(-900,1500,-.05)],[(0,1,2,3)],[s.m]))
    def tijd(s,t):
        for q in s.mods: q.time=t
        s.no.inputs['W'].default_value=t*.5
        bpy.context.view_layer.update(); me=s.peil.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        co=np.empty(len(me.vertices)*3,dtype=np.float32); me.vertices.foreach_get('co',co); s.co=co.reshape(-1,3)
    def vlak(s,x,y,rx=1.2,ry=.8):
        """hoogte en helling van het water rond (x,y)"""
        X=(s.co[:,0]+s.off-x+T/2)%T-T/2; Y=(s.co[:,1]-y+T/2)%T-T/2; q=(abs(X)<rx)&(abs(Y)<ry)
        k=np.linalg.lstsq(np.c_[X[q],Y[q],np.ones(q.sum())],s.co[q,2],rcond=None)[0]; return map(float,k)
    def drijf(s,o,x,y,koers,f,op=-.07,volg=.9,r=1.2):
        a_,b_,h=s.vlak(x,y,r,r*.75); n=V((-a_*volg,-b_*volg,1)).normalized()
        o.matrix_world=Matrix.Translation((x,y,h+op))@V((0,0,1)).rotation_difference(n).to_matrix().to_4x4()@Matrix.Rotation(koers,4,'Z')@Matrix.Rotation(.03*math.sin(f*.04+x),4,'X')@Matrix.Scale(o.get('sc',1),4)

# ---------------------------------------------------------------- hemel
_ic=None
def bollen(name,items,m,D=1500):
    """alle sterren van een kleur in een mesh"""
    global _ic
    if _ic is None:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1); o=bpy.context.object; _ic=([tuple(v.co) for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons]); bpy.data.objects.remove(o)
    co,fa=[],[]
    for d,r in items:
        b=len(co); c=V(d)*D; co+=[c+V(v)*r for v in _ic[0]]; fa+=[tuple(i+b for i in p) for p in _ic[1]]
    o=ob(name,mesh(name,co,fa,[m])); o.visible_shadow=False; o.visible_diffuse=False; return o
def richting(az,alt): return V((math.sin(az)*math.cos(alt),math.cos(az)*math.cos(alt),math.sin(alt)))
LAT=52.2; NUN=richting(0,rad(90-LAT-26.30)); MW=V((.86,-.17,-.42)).normalized()
def hemel(HOR,mid,top,melk=.02,rond=False,sterren=True,k=1):
    W=bpy.data.worlds.new('nacht'); S.world=W; W.use_nodes=True; M=Mat(tree=W.node_tree); tc=M('TexCoord')
    rp=M('ValToRGB',{0:(M('SeparateXYZ',{0:(tc,'Generated')}),2)}); e=rp.color_ramp.elements
    e[0].position=0;e[0].color=HOR;e[1].position=.6;e[1].color=top; e.new(.16).color=mid
    ab=M('Math',{0:(M('VectorMath',{0:(tc,'Generated'),1:MW},operation='DOT_PRODUCT'),'Value')},operation='ABSOLUTE')
    n1=M('TexNoise',{'Vector':(tc,'Generated'),'Scale':5,'Detail':12,'Roughness':.72,'Distortion':.6})
    band=M('Math',{0:M.rng(ab,0,.36,1,0),1:M.rng(n1,.40,.80,0,1)},operation='MULTIPLY')
    b1=M('Background',{0:rp,1:1.0}); b2=M('Background',{0:(1.0*melk,1.12*melk,1.45*melk,1),1:band}); M.out(M('AddShader',{0:b1,1:b2}),True)
    if not sterren: return b1
    R=random.Random(7); wit=[emis('s%d'%i,c,s) for i,(c,s) in enumerate([((.72,.83,1),2.2),((1,.95,.88),1.6),((.8,.88,1),.8),((1,.85,.7),.7)])]; L=[[],[],[],[]]
    def zet(d,vrij=False):
        az,alt=math.degrees(math.atan2(d.x,d.y)),math.degrees(math.asin(d.z)); dicht=abs(az-2)<13 and 1<alt<15; x=R.random()
        L[2+R.randrange(2) if dicht or x<.8 else R.randrange(4)].append((d,k*(.42 if dicht or vrij else .42+.8*x**7)))
    n=0
    while n<(9000 if rond else 2300):
        d=V((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized()
        if d.z>.015 and (rond or (d.y>0 and abs(math.atan2(d.x,d.y))<1.1 and d.z<.8)): zet(d); n+=1
    n=0
    while n<(6000 if rond else 2600):   # het stof van de melkweg is ook sterren
        d=V((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized(); d=(d-MW*d.dot(MW)+MW*R.gauss(0,.11)).normalized()
        if d.z>.03 and (rond or d.y>.2): L[2].append((d,k*R.uniform(.16,.36))); n+=1
    for i in range(4): bollen('ster%d'%i,L[i],wit[i])
    it=[]
    for ra,de,mag in ((276.04,-34.38,1.85),(285.65,-29.88,2.6),(275.25,-29.83,2.7),(276.99,-25.42,2.8),(271.45,-30.42,2.98),(281.41,-26.99,3.17),(286.74,-27.67,3.32)):
        it.append((richting(rad(-(ra-283.82)*math.cos(rad(de))),rad(90-LAT+de)),k*(2.4-.45*(mag-1.85))))
    bollen('boogschutter',it,emis('hel',(.68,.82,1),7)); bollen('nunki',[(NUN,k*2.9)],emis('nunki',(.62,.80,1),20))
    return b1
def gloed():
    """de stralen van Nunki: een doorzichtig vel met alleen licht"""
    M=Mat('gloed'); e=M('Emission',{0:(.60,.79,1,1),1:M('Math',{0:M('TexImage',image=img('gloed.png',True)),1:1.0},operation='MULTIPLY')})
    m=M.out(M('AddShader',{0:M('BsdfTransparent'),1:e})); o=ob('gloed',mesh('gloed',[(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)],[(0,1,2,3)],[m])); l=o.data.uv_layers.new()
    for i,u in enumerate(((0,0),(1,0),(1,1),(0,1))): l.data[i].uv=u
    o.location=NUN*1400; o.rotation_euler=(NUN).to_track_quat('Z','Y').to_euler(); o.visible_shadow=False; o.visible_diffuse=False
    return o,e.inputs[1].links[0].from_node.inputs[1]
def maan(e,x=-50,z=40,col=(.45,.65,1)):
    s=lamp('maan',col,typ='SUN'); s.data.energy=e; s.data.angle=.2; s.rotation_euler=(rad(x),0,rad(z)); s.visible_glossy=False; return s

# ---------------------------------------------------------------- camera
cam=bpy.data.cameras.new('cam'); co=ob('cam',cam); S.camera=co; cam.sensor_width=36; cam.clip_end=5000; cam.clip_start=.02; cam.dof.use_dof=True; cam.shift_x=a.schuif
def kijk(pos,doel,lens,fok,f,rol=0):
    q=(V(doel)-V(pos)).to_track_quat('-Z','Y').to_matrix().to_4x4(); co.matrix_world=Matrix.Translation(pos)@q@Matrix.Rotation(rol,4,'Z')
    cam.lens=lens; cam.dof.focus_distance=fok; cam.dof.aperture_fstop=f

HOR,MID,TOP=(.010,.024,.041,1),(.0034,.0085,.0185,1),(.0008,.0018,.0055,1)
FACTOR=1

# ================================================================ 1 en 2: de kamer
if SH in (1,2):
    J=json.load(open(C+'vel.json')); PW,PH=2.1,2.97
    W=bpy.data.worlds.new('kamer'); S.world=W; W.use_nodes=True; M=Mat(tree=W.node_tree); M.out(M('Background',{0:(.0035,.006,.012,1),1:1}),True)
    M=Mat('hout'); mp=M('Mapping',{'Vector':(M('TexCoord'),'Object'),'Scale':(.5,5,1)}); n1=M('TexNoise',{'Vector':mp,'Scale':2.4,'Detail':9,'Distortion':1.1}); rp=M('ValToRGB',{0:n1}); e=rp.color_ramp.elements
    e[0].position=.32;e[0].color=(.018,.008,.004,1);e[1].position=.72;e[1].color=(.10,.045,.018,1)
    m=M.out(M('BsdfPrincipled',{'Base Color':rp,'Roughness':.42,'Normal':M('Bump',{'Strength':.12,'Distance':.02,'Height':n1})}))
    ob('tafel',mesh('tafel',[(-9,-6,0),(9,-6,0),(9,3.2,0),(-9,3.2,0)],[(0,1,2,3)],[m]))
    # het raam: nacht buiten, met daarin een ster
    ruit=emis('ruit',(.10,.22,.42),.16); L=[]
    for x in (0,1):
        for z in (0,1): b=(1.0+x*1.55,7,1.1+z*1.75); ob('ruit',mesh('r',[b,(b[0]+1.42,7,b[2]),(b[0]+1.42,7,b[2]+1.6),(b[0],7,b[2]+1.6)],[(0,1,2,3)],[ruit]))
    bollen('raamster',[((3.42,6.9,2.38),.020)],emis('rs',(.62,.8,1),60),D=1)
    w=lamp('raamlicht',(.35,.58,1),typ='AREA'); w.data.energy=26; w.data.size=2.6; w.location=(4.2,4.2,3.6); w.rotation_euler=(V((0,0,.3))-w.location).to_track_quat('-Z','Y').to_euler(); w.visible_glossy=False
    # kaars
    def draai(prof,m,name,k=28):
        co_=[(r*math.cos(2*math.pi*i/k),r*math.sin(2*math.pi*i/k),z) for r,z in prof for i in range(k)]; fa=[(j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i) for j in range(len(prof)-1) for i in range(k)]
        me=mesh(name,co_,fa,[m]); me.shade_smooth(); return ob(name,me)
    KA=V((-1.75,1.25,0))
    M=Mat('was'); o=draai([(.0,0),(.20,0),(.195,.86),(.185,.90),(.15,.885),(.0,.86)],M.out(M('BsdfPrincipled',{'Base Color':(.82,.72,.55,1),'Roughness':.45,'Subsurface Weight':.6,'Subsurface Radius':(.3,.12,.05)})),'kaars'); o.location=KA
    M=Mat('schotel'); o=draai([(0,.02),(.42,.02),(.50,.10),(.48,.10),(.40,.04),(0,.035)],M.out(M('BsdfPrincipled',{'Base Color':(.05,.09,.13,1),'Roughness':.25})),'schotel'); o.location=KA
    o=draai([(.0,.86),(.010,.86),(.008,.96),(0,.965)],emis('lont',(.05,.02,.01),.2),'lont',8); o.location=KA
    fl=draai([(.0,-.05),(.030,-.02),(.042,.03),(.034,.09),(.016,.16),(.0,.215)],emis('vlam',(1,.40,.085),6.5),'vlam',20); fl.visible_shadow=False
    kl=lamp('kaarslicht',(1,.56,.22),.06); KV=KA+V((0,0,1.0))
    # het vel: vaste stukken met scharnieren
    M=Mat('vel'); vt=M('TexImage',image=img('vel.png')); ik=M('TexImage',image=img('inkt.png',True)); ti=M('TexImage',image=img('tijd.png',True),interpolation='Closest')
    nu=M('Math',{0:ti,1:2.0},operation='LESS_THAN'); al=M('Math',{0:ik,1:nu},operation='MULTIPLY')
    m_vel=M.out(papier(M,(M('Mix',{0:al,6:vt,7:(.012,.020,.085,1)},data_type='RGBA'),2)))
    hw,hh,E=PW/2,PH/2,.006; ST=[]
    for lg in (0,1):
        for n_,pts in (('L',[(0,0),(-hw,0),(-hw,-hw)]),('R',[(0,0),(hw,-hw),(hw,0)]),('M',[(0,0),(-hw,-hw),(hw,-hw)]),('S',[(-hw,-hw),(-hw,-hh),(hw,-hh),(hw,-hw)])): ST.append((lg,n_,pts))
    co_,fa,uv=[],[],[]
    for lg,n_,pts in ST:
        b=len(co_); co_+=[(x,y,0) for x,y in pts]; fa.append(tuple(range(b,b+len(pts)))); uv+=[(x/PW+.5,((y if lg==0 else -y)+hh)/PH) for x,y in pts]
    vel=ob('vel',mesh('vel',co_,fa,[m_vel])); l=vel.data.uv_layers.new()
    for lp in vel.data.loops: l.data[lp.index].uv=uv[lp.vertex_index]
    def vouw(a1,aL,aR,a3):
        """a1: bovenhelft naar achteren; aL,aR: hoeken naar het midden; a3: randen omhoog (0..1)"""
        r=[]
        for lg,n_,pts in ST:
            z0=-E*a1 if lg else 0
            for x,y in pts:
                P=V((x,y,z0))
                if n_=='L' and aL: P=Matrix.Rotation(math.pi*aL,4,V((-1,-1,0)).normalized())@P; P.z+=E*aL
                if n_=='R' and aR: P=Matrix.Rotation(-math.pi*aR,4,V((1,-1,0)).normalized())@P; P.z+=E*aR
                if n_=='S' and a3:
                    s=1 if lg==0 else -1; q=y+hw; P=V((x,-hw+q*math.cos(math.pi*a3),z0+s*(-q*math.sin(math.pi*a3)+4*E*a3)))
                if lg: P=Matrix.Rotation(math.pi*(1-a1),4,'X')@P
                r+=list(P)
        vel.data.vertices.foreach_set('co',r); vel.data.update()
    def kaars(f,k=1):
        g=k*(1+.12*ns(f*.13,2)+.10*ns(f*.4,3)); kl.data.energy=(105 if SH==1 else 62)*g; kl.location=KV+V((.02*ns(f*.2,4),0,.08+.02*ns(f*.2,5)))
        return g
if SH==1:
    # blauw potlood dat zelf schrijft
    def pot():
        k=6; prof=[(0,0),(.010,.035),(.062,.24),(.062,2.3),(0,2.3)]; co_=[];fa=[];mi=[]
        for r,z in prof: co_+=[(r*math.cos(math.pi*i/3),r*math.sin(math.pi*i/3),z) for i in range(k)]
        for j in range(4):
            for i in range(k): fa.append((j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i)); mi.append((0,1,2,1)[j])
        ms=[]
        for n_,c,r in (('punt',(.012,.02,.09,1),.4),('cederhout',(.50,.27,.13,1),.6),('lak',(.02,.06,.20,1),.22)): M=Mat(n_); ms.append(M.out(M('BsdfPrincipled',{'Base Color':c,'Roughness':r})))
        me=mesh('potlood',co_,fa,ms)
        for p,i in zip(me.polygons,mi): p.material_index=i
        return ob('potlood',me)
    po=pot(); vouw(0,0,0,0); vel.location=(0,0,.006); vel.rotation_euler=(0,0,rad(4)); FACTOR=2
    def stap(f):
        t=(f-1)/FPS; g=kaars(f); fl.location=KV
        k,fr=(0,max(0,min(1,(t-.7)/2.3))) if t<3.7 else (1,min(1,max(0,(t-3.7)/3.7)))
        nu.inputs[1].default_value=(k+fr*.98)/J['n']+.0001 if t>=.7 else 0.0
        x=J['X0']+(J['eind'][k]-J['X0'])*fr; y=J['Y0']+J['P']*k+66+26*math.sin(t*31)*(0<fr<1)
        P=vel.matrix_world@V((x/J['W']*PW-hw,hh-y/J['H']*PH,0)); wissel=math.sin(math.pi*sm(t,3.0,3.7))+sm(t,7.4,8.3)*1.3+1-sm(t,.1,.7)
        if 3.0<t<3.7:
            q=sm(t,3.0,3.7); p0=vel.matrix_world@V((J['eind'][0]/J['W']*PW-hw,hh-(J['Y0']+66)/J['H']*PH,0)); p1=vel.matrix_world@V((J['X0']/J['W']*PW-hw,hh-(J['Y0']+J['P']+66)/J['H']*PH,0)); P=p0.lerp(p1,q)
        po.location=P+V((.10*wissel,-.05*wissel,.16*wissel+.004)); po.rotation_euler=(rad(-32+4*math.sin(t*31)*(0<fr<1)),rad(34+3*math.sin(t*23)*(0<fr<1)),0)
        q=sm(t,.2,8.4); c=V((mix(-.42,.10,q),mix(.98,.70,q),0)); kijk(c+V((mix(-.35,.10,q),mix(-1.5,-2.05,q),mix(1.05,1.75,q))),c,48,(V((mix(-.35,.10,q),mix(-1.5,-2.05,q),mix(1.05,1.75,q)))).length,2.0)
if SH==2:
    B=Boot(); FACTOR=2
    def stap(f):
        t=(f-1)/FPS; over=sm(t,8.3,9.7); g=kaars(f,1-over)
        kl.hide_render=over>.98
        op=sm(t,.7,2.3); zw=.03*math.sin(t*1.7)*op; draai_=sm(t,6.0,7.7)*math.pi
        a1=sm(t,2.3,3.4); vouw(a1,sm(t,3.6,4.4),sm(t,4.1,4.9),sm(t,5.1,5.9)); dicht=sm(t,2.3,3.4)
        MW_=Matrix.Translation((0,mix(-.15,-.1,op),mix(.008,1.28,op)+mix(0,.42,dicht)+zw))@Matrix.Rotation(draai_,4,'Z')@Matrix.Rotation(rad(90)*op,4,'X')@Matrix.Rotation(rad(4)*(1-op)+.02*math.sin(t*1.3),4,'Z')
        vel.matrix_world=MW_; boot=draai_>math.pi/2; vel.hide_render=boot; B.o.hide_render=not boot
        open_=sm(t,6.85,8.0); z=mix(1.0,.86,sm(t,7.4,9))+zw+.02*math.sin(t*1.1)
        B.o.matrix_world=Matrix.Translation((0,-.1,z-.42))@Matrix.Rotation(draai_+math.pi+rad(-14)*sm(t,7.4,9.5),4,'Z')@Matrix.Rotation(.03*math.sin(t*1.5),4,'Y')@Matrix.Diagonal((.82,.82*max(.03,open_),.82,1))
        # de vlam stapt over van de kaars in het zeil
        p0=KV; p2=V((0,-.1,z+.05)); p1=V((-.8,-.4,2.75)); q=over; P=p0*(1-q)**2+p1*2*q*(1-q)+p2*q*q
        fl.location=P; k=1-.45*math.sin(math.pi*q); fl.scale=(k,k,k*(1+.15*ns(f*.5,8))); fl.hide_render=t>9.68
        reis=lamp_reis; reis.location=P+V((0,-.12,.05)); reis.data.energy=16*math.sin(math.pi*min(1,q))**.5 if 0<q<1 else 0; reis.hide_render=not 0<q<1
        B.licht(.62*sm(t,9.5,10.4),f)
        q=sm(t,0,12); s=sm(t,.4,3); w_=sm(t,.5,2.2)*(1-sm(t,2.6,6.5)); kijk((mix(.1,.35,q),mix(-4.7,-4.0,q)-1.35*w_,mix(2.7,1.55,s)),(-.12,0,mix(.45,1.14,s)+.20*w_),40,mix(4.7,4.0,q)+1.35*w_,2.4)
    lamp_reis=lamp('reis',(1,.56,.22),.05)

# ================================================================ 3 uitvaren
if SH==3:
    hemel(HOR,MID,TOP); Z=Zee(HOR,.26); B=Boot(); maan(.05); gl_,gs=gloed(); gl_.scale=[130]*3; gs.default_value=2
    def stap(f):
        t=(f-1)/FPS; Z.tijd(2+t*.62); q=t/8
        y=mix(-.9,6.2,.25*q+.75*sm(q,0,1.15)); x=mix(-.35,-.1,q); Z.drijf(B.o,x,y,rad(mix(28,66,sm(q))),f); B.licht(1,f)
        h=list(Z.vlak(.6,-4.2,1,1))[2]; kijk((mix(.75,.25,q),-4.2,max(.42+h*.6,h+.28)),(mix(.1,0,q),y*.55+2,mix(.75,1.35,sm(q))),35,max(1.5,y+4.0),mix(1.6,2.8,q))
# ================================================================ 4 storm
if SH==4:
    G=(.0075,.0125,.0165,1); bg=hemel(G,(.006,.010,.0135,1),(.0015,.0028,.004,1),0,sterren=False); Z=Zee(G,1.25,7.5,1.15,5,38,.05,rough=.10,bump=.6); B=Boot(); mn=maan(.10,-35,25,(.55,.7,.85))
    R=random.Random(3); BX,BY,BZ=9,9,7; ry=[]; fa=[]
    for i in range(3800):
        x,y,z=R.uniform(-BX,BX),R.uniform(-2.6,BY),R.uniform(0,BZ); l=R.uniform(.34,.62); w=.0016+.0008*max(0,y+2.6); b=len(ry); s=.30
        for dz in (0,BZ): b=len(ry); ry+=[(x-w,y,z+dz),(x+w,y,z+dz),(x+w+s*l,y,z+dz+l),(x-w+s*l,y,z+dz+l)]; fa.append((b,b+1,b+2,b+3))
    M=Mat('regen'); rg=ob('regen',mesh('regen',ry,fa,[M.out(M('MixShader',{0:.13,1:M('BsdfTransparent'),2:M('AddShader',{0:M('BsdfTranslucent',{0:(.7,.8,.9,1)}),1:M('Emission',{0:(.10,.15,.20,1),1:.5})})}))])); rg.visible_shadow=False; rg.visible_glossy=False
    def stap(f):
        t=(f-1)/FPS; Z.tijd(5+t*1.05); x=t*.55; Z.drijf(B.o,x,0,rad(-14+10*math.sin(t*.9)),f,-.03,1.0,.9)
        bl=max(math.exp(-((t-3.55)/.05)**2),.8*math.exp(-((t-3.78)/.09)**2),.12*math.exp(-abs(t-3.9)/.25)); bg.inputs[1].default_value=1+16*bl; mn.data.energy=.10+1.1*bl; Z.fo.inputs[1].default_value=1+14*bl
        k=1-.45*sm(t,2.2,5); k*=1-.75*max(0,ns(t*5.1,3))*sm(t,2,4)*1.8; k*=1-.8*math.exp(-((t-6.1)/.16)**2); k*=1-sm(t,7.3,7.55)*.86; k*=1+2.4*math.exp(-((t-8.0)/.13)**2); k*=1-sm(t,8.25,8.7)
        B.licht(max(0,k),f*2.2); cy=-5.0; h=list(Z.vlak(x+.5,cy,1.2,1.2))[2]; bz=B.o.matrix_world.translation.z
        kijk((x+.6+.10*ns(t*1.1,1),cy,max(h+.55,bz*.6+1.0)+.07*ns(t*1.7,2)),(x+.05+.16*ns(t*1.4,3),0,bz*.8+.62+.10*ns(t*1.6,4)),mix(38,46,t/10.5),4.9,2.8,.05*ns(t*.9,6))
        rg.location=(x+2.0*((-t*0)%1),0,-((t*8.5)%BZ)-1.5)
# ================================================================ 5 tussen de sterren
if SH==5:
    hemel((.004,.010,.020,1),(.0022,.0055,.0125,1),(.0010,.0024,.0065,1),.03,rond=True,k=1.5); maan(.28,-28,30)
    M=Mat('spiegel'); mw=M.out(M('MixShader',{0:.62,1:M('BsdfDiffuse',{0:(.010,.026,.034,1)}),2:M('BsdfGlossy',{0:(.9,.95,1,1),'Roughness':.0})}))
    gx,gy=np.meshgrid(np.linspace(-12,12,481),np.linspace(-6,18,481)); n=481; idx=np.arange(n*n).reshape(n,n)
    me=bpy.data.meshes.new('spiegel'); q=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1).reshape(-1,4); me.from_pydata(np.c_[gx.ravel(),gy.ravel(),0*gx.ravel()].tolist(),[],q.tolist()); me.materials.append(mw); me.shade_smooth(); ob('spiegel',me)
    A_,B_=Boot(),Boot(); RAAK=6.6
    def stap(f):
        t=(f-1)/FPS; q=t/14; ax,ay=.55+.06*t*.4,.55; duw=.75*(1-math.exp(-max(0,t-RAAK)*.45)); ax+=duw*.75; ay+=duw*.30
        d=max(0,RAAK-t); bx,by=.55+.066*.4*6.6-2.05-.62*d-.004*d*d,.18-.30*d
        n_=max(0,t-RAAK); bx+=.16*(1-math.exp(-n_*.8)); by+=.05*(1-math.exp(-n_*.8))
        z=.006*np.sin(gx*1.3+t*.8)*np.sin(gy*1.1-t*.6)+.003*np.sin(gx*2.9-gy*2.1+t*1.3)
        def ring(x,y,t0,amp,c=1.15,k=7):
            u=t-t0
            if u<=0: return 0
            r=np.hypot(gx-x,gy-y); return amp*np.sin((r-c*u)*k)*np.exp(-((r-c*u)/.75)**2)*math.exp(-u*.42)*min(1,u/.3)
        z=z+ring(ax-1.0,ay-.15,RAAK,.020)+ring(ax-1.0,ay-.15,RAAK+.55,.010)
        r=np.hypot(gx-bx,gy-by); z=z+.0035*np.sin(r*6-t*5)*np.exp(-r*.55)*sm(d,0,3)
        c_=np.empty(n*n*3); c_[0::3]=gx.ravel(); c_[1::3]=gy.ravel(); c_[2::3]=z.ravel(); me.vertices.foreach_set('co',c_); me.update()
        wk=.10*math.exp(-n_*.9)*math.sin(n_*4.2) if n_>0 else 0
        A_.o.matrix_world=Matrix.Translation((ax,ay,-.09))@Matrix.Rotation(rad(12+2*t+14*duw),4,'Z')@Matrix.Rotation(wk+.012*math.sin(t),4,'X')@Matrix.Rotation(.5*wk,4,'Y')
        B_.o.matrix_world=Matrix.Translation((bx,by,-.09))@Matrix.Rotation(rad(24-4*duw),4,'Z')@Matrix.Rotation(-.6*wk+.02*math.sin(t*1.3),4,'X')
        B_.licht(.85,f,3); A_.licht(.95*sm(t,RAAK+.55,RAAK+2.6)*(1+.6*math.exp(-((t-RAAK-1.7)/.3)**2)),f)
        g=sm(q,0,1); kijk((mix(-.3,.9,g),mix(-4.6,-6.0,g),mix(8.6,6.4,g)),(mix(-.25,.15,g),mix(.55,.9,g),0),mix(36,40,g),mix(9.8,9.2,g),4,rad(mix(-7,3,g)))
# ================================================================ 6 antwoord
if SH==6:
    hemel(HOR,MID,TOP); Z=Zee(HOR,.30,rep=6); B=Boot(); D=Boot(); maan(.05); gl_,gs=gloed(); R=random.Random(11); ver=[]
    sp=[(-8.5,15),(7.5,21),(-16,32),(16.5,36),(-4.6,42),(26,54),(-29,58),(10,66),(-13,74),(39,80),(-45,86),(23,93),(3,100),(-27,106),(52,109),(-62,111)]
    sp+=[(R.uniform(-.62,.62)*y,y) for y in [R.uniform(48,111) for _ in range(34)]]
    TL=[1.4+7.0*(i/len(sp))**.8 for i in range(len(sp))]
    for i,(x,y) in enumerate(sp): b=ob('ver%d'%i,BM); b['sc']=R.uniform(.85,1.1); ver.append((b,x,y,R.uniform(-1.3,1.3),TL[i],R.uniform(.7,1.15),i))
    json.dump([(x,y,tt) for (x,y),tt in zip(sp,TL)],open(C+'lichtjes.json','w'))
    def stap(f):
        t=(f-1)/FPS; Z.tijd(1+t*.62); Z.drijf(B.o,.25,0,rad(-10+1.4*t),f); Z.drijf(D.o,-2.75-.05*t,.9,rad(14-1.2*t),f); B.licht(1,f); D.licht(1,f,4)
        fl=sm(t,9.4,10.3); piek=math.exp(-((t-10.4)/.55)**2)
        for b,x,y,kr,t0,s,i in ver:
            Z.drijf(b,x,y,kr,f,-.07,.9,1.3); u=sm(t,t0,t0+.7)*(1+.5*math.exp(-((t-t0-.45)/.25)**2))*(1+.10*ns(f*.12,i))*s*(1+.35*piek)
            b.color=(.50*u,.165*u,.024*u,1)
        gl_.scale=[mix(110,300,fl)+90*piek]*3; gs.default_value=1.6+2.6*fl+3.2*piek+.3*ns(f*.2,9)
        q=sm(t,-1,9.6); dist=mix(5.4,13.5,q); h=list(Z.vlak(0,-dist,1.5,1.5))[2]; op=mix(-1.2,6.6,sm(t,.6,9.8))+1.0*sm(t,10.5,15.5); z=mix(1.0,1.55,q)+.4*h
        az=rad(mix(-9,0,q)); pos=V((-1.1*(1-q)+math.sin(az)*dist,-math.cos(az)*dist,z)); d=richting(-az*.9,rad(op)); kijk(pos,pos+d*10,mix(38,33,q),mix(dist+.2,60,sm(t,4,8)),2.6)

# ================================================================ renderen
S.render.engine='CYCLES'; cy=S.cycles; P=bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type='METAL'; P.get_devices()
for d in P.devices: d.use=(d.type=='METAL')
cy.device='GPU'; cy.samples=a.samples; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.02; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.denoising_use_gpu=True
cy.max_bounces=8; cy.diffuse_bounces=3; cy.transmission_bounces=4; cy.transparent_max_bounces=24; cy.sample_clamp_indirect=4; cy.caustics_reflective=False; cy.caustics_refractive=False
S.render.use_persistent_data=True; S.render.resolution_x=1920; S.render.resolution_y=1080; S.render.resolution_percentage=a.pct
S.view_settings.view_transform='AgX'; S.view_settings.exposure=.5; S.render.image_settings.file_format='PNG'
fr=[int(x) for x in a.frames.split(',')] if a.frames else range(1,N+1,FACTOR)
D_=C+('proef/%s_'%(a.naam or 's%d'%SH) if a.frames else 's%d/'%SH); t0=time.time(); k=0
for f in fr:
    p=D_+'%04d.png'%f
    if not a.frames and os.path.exists(p): continue
    S.frame_current=f; cy.seed=f; stap(f); t1=time.time(); S.render.filepath=p; bpy.ops.render.render(write_still=True); k+=1
    print('BEELD',SH,f,'van',N,'render %.1f s, gemiddeld %.1f s'%(time.time()-t1,(time.time()-t0)/k),flush=True)
