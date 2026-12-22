import bpy, math, random, sys, os
from mathutils import Vector, Matrix
import pathlib; OUT=str(pathlib.Path(__file__).parent/'renders'); os.makedirs(OUT,exist_ok=True)
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)

# ---------- materials ----------
def pbsdf(name, color, rough=.3, metal=0, trans=0, coat=0, ior=1.45):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(color)
    b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal
    b.inputs['IOR'].default_value=ior
    b.inputs['Transmission Weight'].default_value=trans
    b.inputs['Coat Weight'].default_value=coat
    return m
def stone(name, cols, scale=1.6, rough=.12, trans=0, dist=1.5, bump=0, metal=0):
    m=pbsdf(name,cols[0],rough,metal,trans,.3,1.55)
    nt=m.node_tree; N=nt.nodes; L=nt.links; b=N['Principled BSDF']
    tc=N.new('ShaderNodeTexCoord'); info=N.new('ShaderNodeObjectInfo')
    add=N.new('ShaderNodeVectorMath'); add.operation='ADD'
    mul=N.new('ShaderNodeVectorMath'); mul.operation='SCALE'; mul.inputs['Scale'].default_value=37
    L.new(info.outputs['Random'],mul.inputs[0]); L.new(tc.outputs['Object'],add.inputs[0]); L.new(mul.outputs[0],add.inputs[1])
    no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=7
    no.inputs['Roughness'].default_value=.62; no.inputs['Distortion'].default_value=dist
    L.new(add.outputs[0],no.inputs['Vector'])
    rp=N.new('ShaderNodeValToRGB'); el=rp.color_ramp.elements
    n=len(cols)
    el[0].position=.32; el[0].color=lin(cols[0]); el[1].position=.70; el[1].color=lin(cols[-1])
    for i in range(1,n-1):
        e=el.new(.32+.38*i/(n-1)); e.color=lin(cols[i])
    L.new(no.outputs['Fac'],rp.inputs[0]); L.new(rp.outputs[0],b.inputs['Base Color'])
    return m
def mats():
    return {
    'blue':   stone('blue',['#0b1c4a','#1d3f86','#3566ae','#a9c0dd'],1.5,.1),
    'purple': stone('purple',['#35124f','#6b3792','#9b68bd','#d9c2e8'],1.2,.07,.45),
    'green':  stone('green',['#1f4a30','#3f7a50','#6da276','#b4d2b4'],2.2,.12,.15),
    'onyx':   stone('onyx',['#030303','#070707','#101010','#1c1c1e'],1.4,.05),
    'spectro':stone('spectro',['#0c1214','#16262a','#12545c','#1c2b2a','#6d8f4a'],1.3,.07,0,3),
    'multi':  None,
    'm1':stone('m1',['#6b3b28','#a2603f','#d2a98a'],2,.15), 'm2':stone('m2',['#3d5540','#6f8a6c','#bcc7b2'],2,.15),
    'm3':stone('m3',['#2c3d55','#5d7595','#c3ccd6'],2,.15), 'm4':stone('m4',['#8d8a86','#cfccc6','#f1efea'],2,.15),
    'm5':stone('m5',['#5a2424','#8e4540','#c08478'],2,.15),
    'howl':stone('howl',['#77777a','#dedcd8','#f4f3f0','#fbfaf8'],1.6,.14),
    'pearl':pbsdf('pearl','#f1ebe6',.17,.18,0,1.0),
    'steel':pbsdf('steel','#c9ccce',.16,1),
    'steelm':pbsdf('steelm','#9da1a4',.34,1),
    'gem_p':pbsdf('gp','#a374d0',.02,0,.92,0,1.55),
    'gem_b':pbsdf('gb','#3d6fc4',.02,0,.9,0,1.7),
    'gem_g':pbsdf('gg','#3f9060',.02,0,.88,0,1.6),
    }

# ---------- geometry ----------
def smooth(o):
    for p in o.data.polygons: p.use_smooth=True
def sphere(loc,r,mat,sc=(1,1,1),rot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=1,location=(0,0,0))
    o=bpy.context.object; smooth(o); o.data.materials.append(mat)
    o.location=loc; o.scale=(r*sc[0],r*sc[1],r*sc[2])
    o.rotation_euler=rot or (random.random()*6,random.random()*6,random.random()*6)
    return o
def torus(loc,R,r,mat,rot=(0,0,0),seg=96):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=seg,minor_segments=20,location=loc,rotation=rot)
    o=bpy.context.object; smooth(o); o.data.materials.append(mat); return o
def disc(loc,tang,r,depth,mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=depth,location=loc)
    o=bpy.context.object; o.rotation_euler=Vector(tang).to_track_quat('Z','Y').to_euler(); o.data.materials.append(mat)
    md=o.modifiers.new('b','BEVEL'); md.width=depth*.3; md.segments=3; smooth(o); return o

def bracelet(M,kind,c=(0,0),n=22,r=.5,z=0,accent=True,squash=.96,phase=0):
    R=n*2*r*1.0/(2*math.pi)
    for i in range(n):
        a=phase+2*math.pi*i/n
        p=(c[0]+R*math.cos(a), c[1]+R*squash*math.sin(a), z+r)
        k=kind
        if kind=='multi': k=['m1','m2','m3','m4','m5'][(i*3+i//4)%5]
        if accent and i==int(n*.75):
            t=(-math.sin(a),math.cos(a),0)
            sphere(p,r*.9,M['steel'],(1,1,1),(0,0,0))
            for s in (-1,1):
                disc((p[0]+t[0]*s*r*.98,p[1]+t[1]*s*r*.98,p[2]),t,r*.7,r*.22,M['steelm'])
            continue
        rr=r*(random.uniform(.985,1.015))
        sphere(p,rr,M[k])

def chain(M,pts,r=.085):
    # interlocked links along a polyline
    step=r*2.5; acc=0; k=0
    for a,b in zip(pts,pts[1:]):
        a,b=Vector(a),Vector(b); d=b-a; L=d.length
        while acc<L:
            p=a+d*(acc/L); ang=math.atan2(d.y,d.x)
            o=torus((p.x,p.y,p.z),r*1.25,r*.42,M['steel'],(0 if k%2==0 else math.radians(78),0,0),24)
            o.rotation_euler=(0 if k%2==0 else math.radians(75),0,ang); o.scale=(1.35,.85,1)
            acc+=step; k+=1
        acc-=L
def curve_u(w,h,top,n,z):
    return [(w*math.sin(t), top-h*(1+math.cos(t))/1.0 if False else top-h*math.cos(t/2)**1 , z) for t in [(-math.pi+2*math.pi*i/(n-1)) for i in range(n)]]

def pearl_necklace(M,c=(0,0),s=1.0):
    r=.32*s; A,B=4.3*s,5.0*s
    # closed teardrop strand
    pts=[]
    for i in range(2000):
        t=2*math.pi*i/2000
        x=A*math.sin(t)*(0.78+0.22*(1-math.cos(t))/2*1.0)
        y=B*math.cos(t)*.92+0.10*math.sin(3*t)
        pts.append(Vector((c[0]+x,c[1]+y,r)))
    d=0; last=pts[0]; first=True
    for p in pts:
        d+=(p-last).length; last=p
        if first or d>=2*r*1.01:
            sphere(p,r*random.uniform(.975,1.02),M['pearl'],(1,1,random.uniform(.97,1))); d=0; first=False
    torus((c[0],c[1]+B*.92+.05,r),.30*s,.09*s,M['steel'])

def pendant(M,c=(0,0),stonek='green',s=1.0,z=.1):
    pts=[]
    for i in range(201):
        t=-1+2*i/200
        x=4.6*t*s; y=-3.2*s+8.4*s*abs(t)**1.45
        pts.append((c[0]+x,c[1]+y,z))
    chain(M,pts,.09*s)
    x,y=c[0],c[1]-3.2*s
    torus((x,y-.22*s,z),.22*s,.06*s,M['steel'])
    if stonek=='pearl':
        sphere((x,y-.95*s,.55*s),.55*s,M['pearl'])
    elif stonek=='bar':
        o=disc((x,y-1.0*s,.2*s),(0,1,0),.19*s,1.5*s,M['steel'])
    else:
        torus((x,y-1.1*s,.22*s),.66*s,.12*s,M['steel']).scale=(.82,1.05,1)
        sphere((x,y-1.1*s,.28*s),.62*s,M[stonek],(.82,1.05,.55),(0,0,0))

def hook(M,x,y,z,s):
    pts=[]
    for i in range(60):
        t=i/59
        a=math.pi*1.25*t
        pts.append(Vector((x+.42*s*(1-math.cos(a)), y+.75*s*math.sin(a)+.1*s, z)))
    cu=bpy.data.curves.new('h','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.055*s; cu.bevel_resolution=4; cu.use_fill_caps=True
    sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for i,p in enumerate(pts): sp.points[i].co=(*p,1)
    o=bpy.data.objects.new('h',cu); bpy.context.collection.objects.link(o); cu.materials.append(M['steel'])
def drop_earrings(M,k,c=(0,0),s=1.0):
    for dx,dy,rot in ((-1.55,.25,.14),(1.55,-.25,-.14)):
        x,y=c[0]+dx*s,c[1]+dy*s
        v=lambda ox,oy:(x+ox*s*math.cos(rot)-oy*s*math.sin(rot), y+ox*s*math.sin(rot)+oy*s*math.cos(rot))
        hx,hy=v(0,1.2); hook(M,hx,hy,.12*s,s*1.15)
        p=v(0,.95); torus((*p,.12*s),.22*s,.06*s,M['steel'])
        p=v(0,.55); sphere((*p,.25*s),.25*s,M['steel'])
        p=v(0,-.55); sphere((*p,.82*s),.82*s,M[k],(1,1.14,1) if k!='pearl' else (1,1.06,1),(0,0,rot))
        p=v(0,.36); sphere((*p,.5*s),.17*s,M['steelm'])
def studs(M,k,c=(0,0),s=1.0):
    for dx,dy in ((-1.4,.2),(1.4,-.3)):
        x,y=c[0]+dx*s,c[1]+dy*s
        torus((x,y,.55*s),.98*s,.17*s,M['steel'])
        sphere((x,y,.45*s),.95*s,M[k],(1,1,.82),(0,0,random.random()*6))
def band(M,c=(0,0),s=1.0):
    for dx,dy,tilt,rz,r in ((-.85,.3,0,0,.34),(1.0,-.55,.28,.5,.24)):
        o=torus((c[0]+dx*s,c[1]+dy*s,r*s+(.33*s if tilt else 0)),1.55*s,r*s,M['steel'],(tilt,0,rz),128)
        o.scale=(1,1,1.25)
def solitaire(M,k,c=(0,0),s=1.0):
    th=math.radians(68)
    R=1.6*s; o=torus((c[0],c[1],R*math.sin(th)+.18*s),R,.17*s,M['steel'],(th,0,.45),128)
    bpy.context.view_layer.update()
    top=o.matrix_world @ Vector((0,R,0))
    n=(o.matrix_world.to_3x3() @ Vector((0,1,0))).normalized()
    q=n.to_track_quat('Z','Y')
    bpy.ops.mesh.primitive_cone_add(vertices=14,radius1=.28*s,radius2=.7*s,depth=.5*s,location=top+n*.25*s,rotation=q.to_euler())
    bpy.context.object.data.materials.append(M['steelm'])
    bpy.ops.mesh.primitive_cone_add(vertices=14,radius1=.8*s,radius2=.45*s,depth=.45*s,location=top+n*.72*s,rotation=q.to_euler())
    bpy.context.object.data.materials.append(M[k])
    bpy.ops.mesh.primitive_cone_add(vertices=14,radius1=.66*s,radius2=.8*s,depth=.18*s,location=top+n*.43*s,rotation=q.to_euler())
    bpy.context.object.data.materials.append(M[k])

def slab(loc,size,color,rot=0,rough=.75,bev=.12,speckle=True):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object
    o.scale=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.rotation_euler[2]=rot
    md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=4
    a,b=color
    m=stone('slab',[a,b],2.4 if speckle else .5,rough,0,.6); m.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=0
    o.data.materials.append(m); return o
def cylinder(loc,r,depth,color,rough=.6):
    bpy.ops.mesh.primitive_cylinder_add(vertices=160,radius=r,depth=depth,location=loc); o=bpy.context.object; smooth(o)
    md=o.modifiers.new('b','BEVEL'); md.width=.18; md.segments=4
    o.data.materials.append(pbsdf('cy',color,rough)); return o
def leaf(M,loc,length,rz,color='#3D5A2F',lift=.15):
    n=24; verts=[]; faces=[]
    for i in range(n+1):
        t=i/n; w=math.sin(math.pi*t**.8)*length*.23
        for j,s in enumerate((-1,0,1)):
            verts.append((t*length, s*w, lift+abs(s)*w*.45+math.sin(t*2.6)*length*.07))
    for i in range(n):
        for j in range(2):
            a=i*3+j; faces.append((a,a+3,a+4,a+1))
    me=bpy.data.meshes.new('leaf'); me.from_pydata(verts,[],faces)
    o=bpy.data.objects.new('leaf',me); bpy.context.collection.objects.link(o); smooth(o)
    me.materials.append(M.setdefault('leaf'+color,stone('leaf',[color,'#57753f'],.7,.5)))
    o.location=loc; o.rotation_euler=(0,0,rz)
    cu=bpy.data.curves.new('st','CURVE'); cu.dimensions='3D'; cu.bevel_depth=length*.008
    sp=cu.splines.new('POLY'); sp.points.add(n)
    for i in range(n+1):
        t=i/n; sp.points[i].co=(t*length-length*.0,0,lift+math.sin(t*2.6)*length*.07+.03,1)
    st=bpy.data.objects.new('st',cu); bpy.context.collection.objects.link(st); st.location=loc; st.rotation_euler=(0,0,rz)
    cu.materials.append(pbsdf('stem','#293F22',.5))
def sprig(M,x,y,ang,L=3.0,z=0):
    for i,(t,side) in enumerate(((0,1),(.9,-1),(1.8,1),(2.7,-1),(3.6,0))):
        leaf(M,(x+math.cos(ang)*t,y+math.sin(ang)*t,z),L*(1-.07*i),ang+side*.75)

# ---------- scene ----------
def setup(w,h,floor='#eef0ec',samples=40,sun=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.engine='CYCLES'; sc.cycles.samples=samples; sc.cycles.use_denoising=True
    sc.cycles.adaptive_threshold=.03; sc.cycles.max_bounces=8
    sc.render.resolution_x=w; sc.render.resolution_y=h
    sc.view_settings.view_transform='Standard'
    wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True
    bg=wd.node_tree.nodes['Background']; bg.inputs['Color'].default_value=(.8,.82,.82,1); bg.inputs['Strength'].default_value=.55 if not sun else .5
    bpy.ops.mesh.primitive_plane_add(size=600); p=bpy.context.object
    p.data.materials.append(pbsdf('floor',floor,.9)); p.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.15
    def area(loc,e,size,col=(1,1,1)):
        l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=size; l.color=col
        o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=loc
        o.rotation_euler=Vector(loc).to_track_quat('Z','Y').to_euler()
    if sun:
        l=bpy.data.lights.new('s','SUN'); l.energy=2.3; l.angle=math.radians(3)
        o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.rotation_euler=(math.radians(-18),math.radians(-48),0)
        area((14,6,9),500,8)
    else:
        area((-12,9,15),2200,7); area((13,-3,10),600,10); area((2,14,6),380,3)
    for loc,sz in (((-9,-4,3),5),((9,5,4),5)):
        bpy.ops.mesh.primitive_plane_add(size=sz,location=loc); c=bpy.context.object
        c.name='PlaneCard'; c.rotation_euler=Vector(loc).to_track_quat('Z','Y').to_euler()
        c.data.materials.append(pbsdf('card','#3a3f3a',1))
        c.visible_camera=False; c.visible_diffuse=False; c.visible_shadow=False
    return sc
def camera(sc,target,dist,elev,lens=110,shift=(0,0),dof=None):
    cam=bpy.data.cameras.new('c'); cam.lens=lens; o=bpy.data.objects.new('c',cam); sc.collection.objects.link(o)
    e=math.radians(elev); t=Vector(target)
    o.location=t+Vector((0,-math.cos(e)*dist,math.sin(e)*dist))
    o.rotation_euler=(t-o.location).to_track_quat('-Z','Y').to_euler()
    cam.shift_x,cam.shift_y=shift; sc.camera=o
    if dof: cam.dof.use_dof=True; cam.dof.focus_distance=dist; cam.dof.aperture_fstop=dof
def render(sc,name):
    sc.render.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('DONE',name,flush=True)

# ---------- shots ----------
def piece(M,p,c=(0,0),s=1.0):
    t,k=p
    if t=='br': bracelet(M,k,c,r=.5*s)
    elif t=='pn': pearl_necklace(M,c,s*.82)
    elif t=='pd': pendant(M,(c[0],c[1]+.2),k,s*.95)
    elif t=='de': drop_earrings(M,k,c,s*1.25)
    elif t=='st': studs(M,k,c,s*1.2)
    elif t=='bd': band(M,c,s*1.3)
    elif t=='so': solitaire(M,k,(c[0],c[1]-.3),s*1.45)
PRODUCTS={
 'blue-harmony-bracelet':('br','blue'),'purple-dream-bracelet':('br','purple'),'black-onyx-bracelet':('br','onyx'),
 'green-aventurine-bracelet':('br','green'),'natural-pearl-necklace':('pn','pearl'),'spectrolite-bracelet':('br','spectro'),
 'natural-stone-bracelet':('br','multi'),'minimalist-necklace':('pd','bar'),'aventurine-drop-earrings':('de','green'),
 'pearl-drop-earrings':('de','pearl'),'onyx-stud-earrings':('st','onyx'),'amethyst-solitaire-ring':('so','gem_p'),
 'steel-band-ring':('bd','steel'),'blue-stone-ring':('so','gem_b'),'howlite-bracelet':('br','howl'),'aventurine-pendant':('pd','green'),
}
FRAME={'br':(21,(0,0,.3)),'pn':(22,(0,0,0)),'pd':(30,(0,.4,0)),'de':(22,(0,.35,.2)),'st':(19,(0,0,.3)),'bd':(19,(0,0,.4)),'so':(25,(0,-.1,2.25))}
def shot_product(slug,detail=False):
    random.seed(slug)
    p=PRODUCTS[slug]
    sc=setup(880,1100,'#e7eae5' if not detail else '#e0e5dd',36 if not detail else 32)
    M=mats(); piece(M,p)
    d,t=FRAME[p[0]]
    if not detail:
        camera(sc,t,d*2.0 if p[0]!='so' else d*1.75,58 if p[0]!='so' else 36,130)
        render(sc,slug)
    else:
        leafpos={'br':(5.2,2.5),'pn':(5,3)}.get(p[0],(3.8,2.6))
        sprig(M,leafpos[0],leafpos[1],math.radians(195) if False else math.radians(65),2.2)
        tt={'br':(0,-2.6,.4),'pn':(0,-3.6,.2),'pd':(0,-3.6,.2),'de':(-1.9,.8,.4),'st':(-1.2,0,.4),'bd':(-.6,0,.5),'so':(0,-.4,3.9)}[p[0]]
        camera(sc,tt,{'so':20,'de':26}.get(p[0],19),{'so':30,'de':64}.get(p[0],32),110,dof=.25)
        render(sc,slug+'-detail')

def shot_hero(name,w,h,mobile=False):
    random.seed(7); sc=setup(w,h,'#e9ebe6',56,sun=True); M=mats()
    ox=0 if mobile else 6.4
    cylinder((ox+1.0,1.2,.7),6.2,1.4,'#dfe2dc',.8)
    slab((ox-3.2,-2.8,.75),(6.6,4.6,1.5),('#8f9891','#b9c0b8'),.16)
    before=set(bpy.data.objects); pearl_necklace(M,(ox+2.0,2.3),.9)
    for o in set(bpy.data.objects)-before: o.location.z+=1.4
    bracelet(M,'green',(ox-3.6,-2.6),r=.43,z=1.5,phase=.3)
    sprig(M,ox+4.8,3.8,math.radians(35),3.2,1.4)
    sprig(M,ox-5.4,2.0,math.radians(120),2.8,0)
    if mobile: camera(sc,(.3,0,1),62,52,110)
    else: camera(sc,(0.4,.1,1),66,50,100)
    render(sc,name)
def shot_category(kind):
    random.seed(kind); floors={'bracelets':'#d5dcd2','necklaces':'#c9d1c6','earrings':'#e4e7e1','rings':'#dce0da'}
    sc=setup(800,1000,floors[kind],40,sun=True); M=mats()
    if kind=='bracelets':
        slab((0,-.3,.5),(9,9,1),('#c4c7c0','#dcded8'),.25)
        bracelet(M,'spectro',(-.8,1.0),r=.46,z=1); bracelet(M,'purple',(1.1,-1.6),r=.46,z=1.72,accent=False,phase=.4)
        for o in [o for o in bpy.data.objects if o.type=='MESH' and o.location.z>2]: o.location.z-=.0
        sprig(M,-4.5,-6,math.radians(75),2.6)
        camera(sc,(0,-.4,1),46,62,110)
    elif kind=='necklaces':
        cylinder((0,0,.6),4.6,1.2,'#e6e8e3')
        before=set(bpy.data.objects); pendant(M,(0,-.2),'green',.78)
        for o in set(bpy.data.objects)-before: o.location.z+=1.2
        sprig(M,3.5,-6,math.radians(72),2.8)
        camera(sc,(0,0,1),43,66,110)
    elif kind=='earrings':
        slab((0,0,.7),(7,8,1.4),('#a9b1a8','#c6ccc3'),.1)
        before=set(bpy.data.objects); drop_earrings(M,'pearl',(0,-.3),1.3)
        for o in set(bpy.data.objects)-before: o.location.z+=1.4
        sprig(M,-4.6,-6,math.radians(95),2.6)
        camera(sc,(0,0,1.4),38,60,110)
    else:
        cylinder((-.9,.8,.8),2.9,1.6,'#c7cec4'); cylinder((1.9,-1.9,.4),2.4,.8,'#f0f1ed')
        before=set(bpy.data.objects); solitaire(M,'gem_g',(-.9,.8),.95)
        bpy.context.view_layer.update()
        for o in set(bpy.data.objects)-before: o.location.z+=1.6
        o=torus((1.9,-1.9,1.05),1.25,.23,M['steel']); o.scale=(1,1,1.3)
        sprig(M,2.5,2.0,math.radians(40),2.2)
        camera(sc,(.2,-.2,1.8),37,36,110)
    render(sc,'cat-'+kind)
def shot_life(name,w,h):
    random.seed(name); M=None
    if name=='story':
        sc=setup(w,h,'#cdd4ca',48,sun=True); M=mats()
        slab((-.6,1.0,.8),(9,8,1.6),('#b9beb6','#d6d9d2'),-.18)
        cylinder((2.6,-3.4,.45),3.1,.9,'#eceee9')
        bracelet(M,'blue',(-1.4,1.8),r=.46,z=1.6); bracelet(M,'multi',(-.4,-.8),r=.4,z=1.6+.0,accent=True,phase=2)
        bracelet(M,'green',(2.7,-3.5),r=.36,z=.9)
        sprig(M,2.6,2.6,math.radians(55),3.0,1.6); sprig(M,-5.2,-5.8,math.radians(100),2.8)
        camera(sc,(0,-.6,1),50,56,100)
    elif name=='banner':
        sc=setup(w,h,'#e6e9e3',48,sun=True); M=mats()
        slab((11,0,.4),(8,7,.8),('#aeb6ad','#cbd1c8'),.3)
        bracelet(M,'green',(10.2,.3),r=.45,z=.8)
        sprig(M,13.5,2.4,math.radians(20),3.0); 
        camera(sc,(3.6,.2,.6),72,48,100)
    else:
        i=int(name[-1]); floors=['#dfe3dc','#aab5a6','#eceee9','#3d4f38','#cfd6cc','#e3e5e0']
        sc=setup(w,h,floors[i-1],36,sun=True); M=mats()
        if i==1: bracelet(M,'purple',(-.6,.4),r=.46); bracelet(M,'howl',(1.4,-1.0),r=.46,z=.75,accent=False); sprig(M,-6,-4,.7,2.8); el=62
        if i==2: slab((0,0,.5),(7,7,1),('#c9ccc5','#e2e4de'),.3); drop_earrings(M,'green',(0,0),1.2); [setattr(o.location,'z',o.location.z+1) for o in bpy.data.objects if o.type in('MESH','CURVE') and o.location.z<.95 and not o.name.startswith(('Plane','Cube'))]; el=60
        if i==3: pearl_necklace(M,(0,0),.85); bracelet(M,'onyx',(.2,-.3),r=.34); el=68
        if i==4: bracelet(M,'howl',(0,0),r=.5); bracelet(M,'green',(.6,-.4),r=.5,z=.85,accent=False); el=55
        if i==5: cylinder((0,0,.6),4.2,1.2,'#eef0eb'); [setattr(o.location,'z',o.location.z+1.2) for o in (lambda b:(band(M,(0,0),1.3),set(bpy.data.objects)-b)[1])(set(bpy.data.objects))]; sprig(M,1,3.5,.5,2.6); el=45
        if i==6: bracelet(M,'spectro',(-1.3,1.2),r=.42); bracelet(M,'blue',(1.5,-1.4),r=.42,phase=1); sprig(M,3,2,1.0,2.4); el=64
        camera(sc,(0,0,.6),40,el,110)
    render(sc,name)

jobs=sys.argv[1:]
for j in jobs:
    if j in PRODUCTS: shot_product(j)
    elif j.endswith('-detail'): shot_product(j[:-7],True)
    elif j.startswith('cat-'): shot_category(j[4:])
    elif j=='hero': shot_hero('hero',2200,1240)
    elif j=='hero-mobile': shot_hero('hero-mobile',960,1100,True)
    elif j=='story': shot_life('story',1100,1300)
    elif j=='banner': shot_life('banner',2000,640)
    elif j.startswith('insta'): shot_life(j,720,720)
