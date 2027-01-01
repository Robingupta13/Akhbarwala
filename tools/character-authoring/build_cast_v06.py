"""Khabarwala v0.6 / Marigold Morning cast.
Run: blender -b --python tools/character-authoring/build_cast_v06.py -- game/assets/characters/v06
Artist-defined silhouette contours, anatomical surface lofts, skin envelopes,
hand-shaped face/cloth details, painted vertex color and keyed skeletal actions.
All dimensions in game metres, +Y up, +Z forward. No external meshes/textures.
"""
import bpy, sys, math, json, pathlib, re
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from hero_v06 import hero_v06
from hero_v09 import hero_v09
from animal_v10 import sculpt_animal, actions_animal
REVISION='13' if '--art13' in sys.argv else '12' if '--art12' in sys.argv else '11' if '--art11' in sys.argv else '10' if '--art10' in sys.argv else '09' if '--art09' in sys.argv else '06'
from mathutils import Vector, Quaternion, Euler
from math import sin, cos, pi, sqrt, exp
OUT=pathlib.Path(sys.argv[sys.argv.index('--')+1]).resolve()
OUT.mkdir(parents=True,exist_ok=True)
TAU=2*pi
def v(p): return Vector(p)
def B(p): return (p[0],-p[2],p[1])
def rgb(h):
    if isinstance(h,(tuple,list)): return tuple(h)
    h=h.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def mix(a,b,t):
    a,b=rgb(a),rgb(b); t=max(0,min(1,t)); return tuple(x*(1-t)+y*t for x,y in zip(a,b))
def shade(a,k): return tuple(max(0,min(1,x*k)) for x in rgb(a))
def srgb(x): return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def smooth(x): x=max(0,min(1,x)); return x*x*(3-2*x)
def interp(rows,t):
    if t<=rows[0][0]: return rows[0][1:]
    if t>=rows[-1][0]: return rows[-1][1:]
    for A,C in zip(rows,rows[1:]):
        if A[0]<=t<=C[0]:
            f=(t-A[0])/(C[0]-A[0]);return tuple(a+(b-a)*f for a,b in zip(A[1:],C[1:]))
def wmix(a,b,t): return {a:1-t,b:t} if a!=b else {a:1}
def W(w):return {w:1} if isinstance(w,str) else {k:x for k,x in w.items() if x>1e-5}

class Sculpt:
    def __init__(self):
        self.verts=[];self.faces=[];self.colors=[];self.weights=[];self.finish_ids=[];self.finish="cloth";self.art_revision=REVISION
    def vertex(self,p,c,w):
        self.verts.append(B(p));self.colors.append(tuple(srgb(x) for x in rgb(c))+(1,));self.weights.append(W(w));self.finish_ids.append(self.finish(p) if callable(self.finish) else self.finish);return len(self.verts)-1
    def ringmesh(self,rings,n,paint,weight,shape=None,caps=True):
        # rings contain center, two radius vectors. A genuine quad strip across the entire limb.
        ids=[]
        for i,(p,u,z) in enumerate(rings):
            r=[];t=i/max(1,len(rings)-1)
            for j in range(n):
                a=TAU*j/n; at=p+u*cos(a)+z*sin(a)
                if shape:at=shape(at,p,u,z,a,t)
                c=paint(at,a,t) if callable(paint) else paint
                w=weight(at,a,t) if callable(weight) else weight
                r.append(self.vertex(at,c,w))
            ids.append(r)
        for A,C in zip(ids,ids[1:]):
            for j in range(n):k=(j+1)%n;self.faces.append((A[j],C[j],C[k],A[k]))
        if caps:
            self.faces.append(tuple(reversed(ids[0])));self.faces.append(tuple(ids[-1]))
    def vertical(self,rows,paint,weight,n=32,shape=None):
        self.ringmesh([(v((x,y,z)),v((rx,0,0)),v((0,0,rz))) for y,rx,rz,x,z in rows],n,paint,weight,shape)
    def path(self,rows,paint,weight,n=14,shape=None):
        # Smoothly aligned contour rings through an arbitrary curved centreline.
        rings=[]
        for i,row in enumerate(rows):
            p=v(row[:3]);a,b=row[3:];h=v(rows[min(i+1,len(rows)-1)][:3])-v(rows[max(0,i-1)][:3])
            h.normalize()
            ref=v((1,0,0)) if abs(h.x)<.91 else v((0,0,1))
            u=(ref-h*ref.dot(h)).normalized();z=u.cross(h).normalized()
            rings.append((p,u*a,z*b))
        self.ringmesh(rings,n,paint,weight,shape)
    def oval(self,center,r,c,w,n=24,steps=12):
        x,y,z=center;rx,ry,rz=r
        rows=[]
        for i in range(steps+1):
            a=-pi/2+.014+(pi-.028)*i/steps;k=cos(a)
            rows.append((y+ry*sin(a),rx*k,rz*k,x,z))
        self.vertical(rows,c,w,n)
    def tube(self,points,rad,c,w,n=10):
        if isinstance(rad,(float,int)):rad=[rad]*len(points)
        self.path([(*p,r,r) for p,r in zip(points,rad)],c,w,n)
    def panel(self,pts,c,w):
        a=[self.vertex(p,c,w(p,0,0) if callable(w) else w) for p in pts]
        self.faces.append(tuple(a))
    def append_mesh(self,name,rig):
        me=bpy.data.meshes.new(name+'_surface');me.from_pydata(self.verts,[],self.faces);me.update()
        # Recalculate consistent outwards normals component-by-component.
        ob=bpy.data.objects.new(name+'_Skin',me);bpy.context.collection.objects.link(ob)
        ob.parent=rig
        if REVISION in ('11','12','13'):
            ids={'plaster':0,'wood':1,'cloth':2,'skin':3,'paper':4,'paint':5,'metal':6,'rubber':7,'glass':8,'leaf':9,'water':10,'stone':11,'ceramic':12,'hair':13,'soil':14}
            finish=me.attributes.new(name='_finish_id',type='FLOAT',domain='POINT')
            finish.data.foreach_set('value',[float(ids[k]) for k in self.finish_ids])
        attr=me.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='POINT')
        for k,col in enumerate(self.colors):attr.data[k].color=col
        mat=bpy.data.materials.new(name+'_PaintedCloth');mat.use_nodes=True
        nodes=mat.node_tree.nodes;bs=nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.72
        vc=nodes.new('ShaderNodeVertexColor');vc.layer_name='Paint';mat.node_tree.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
        me.materials.append(mat)
        for f in me.polygons:f.use_smooth=True
        groups={b.name:ob.vertex_groups.new(name=b.name) for b in rig.data.bones}
        for i,weights in enumerate(self.weights):
            s=sum(weights.values())
            for key,value in weights.items():groups[key].add([i],value/s,'REPLACE')
        md=ob.modifiers.new('Anatomical skin envelopes','ARMATURE');md.object=rig;md.use_deform_preserve_volume=True
        bpy.context.view_layer.objects.active=ob;ob.select_set(True)
        # Normals follow smooth custom surfaces, not primitive-sphere seams.
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');ob.select_set(False)
        return ob

def make_rig(name,bones):
    data=bpy.data.armatures.new(name+'_Skeleton'); ob=bpy.data.objects.new(name+'_Rig',data);bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob;ob.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
    for bn,(head,tail,parent) in bones.items():
        b=data.edit_bones.new(bn);b.head=B(head);b.tail=B(tail)
        if parent:b.parent=data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT');ob.select_set(False);ob.show_in_front=True
    return ob

# Hero and six distinct bazaar figures, plus four background citizens.
CAST={
'courier':dict(skin='bc7a4b',hair='292120',top='caa46f',bottom='ae8955',accent='b82c3c',build=1.00,height=1.03,face='hero',style='post',prop=None),
'chai':dict(skin='ad6a42',hair='302320',top='fff2d9',bottom='1368ab',accent='ef5637',build=1.25,height=.91,face='moustache',style='lungi',prop='tea'),
'kirana':dict(skin='c78b55',hair='554338',top='ffc647',bottom='126768',accent='007d7e',build=1.38,height=.99,face='glasses',style='shirt',prop='bag'),
'verma':dict(skin='bc855b',hair='b7af9f',top='fff6df',bottom='e7d2ad',accent='087e84',build=.88,height=1.11,face='elder',style='kurta',prop=None),
'press':dict(skin='a96b49',hair='2b2424',top='00a5cc',bottom='264e79',accent='f24d45',build=.81,height=1.07,face='youth',style='press',prop='paper'),
'phool':dict(skin='bb7846',hair='352320',top='fff7df',bottom='7c3ac1',accent='ffb42c',build=.90,height=1.12,face='moustache',style='lungi',prop='garland'),
'florist':dict(skin='b3714e',hair='352323',top='f83376',bottom='008e7f',accent='ffd040',build=1.68,height=.91,face='aunty',style='sari',prop='basket'),
'shopper':dict(skin='b4754b',hair='352821',top='3b99c0',bottom='3b5265',accent='ecb74d',build=1.02,height=1.04,face='hero',style='shirt',prop='bag'),
'commuter':dict(skin='d29b6b',hair='3a2821',top='e27648',bottom='405e5c',accent='f5e4bb',build=1.03,height=1.04,face='glasses',style='shirt',prop='bag'),
'resident':dict(skin='9d6343',hair='352524',top='f6b442',bottom='674a9c',accent='f3c46c',build=1.08,height=1.,face='woman',style='sari',prop=None),
'student':dict(skin='c48757',hair='291d1b',top='5177bf',bottom='3b4a66',accent='ee7560',build=.89,height=1.01,face='youth',style='shirt',prop=None),
'auto_driver':dict(skin='ad714b',hair='322520',top='bca575',bottom='5b5141',accent='7a5e42',build=1.03,height=1.,face='moustache',style='shirt',prop=None),
'scooter_rider':dict(skin='b77c52',hair='33251f',top='dc6c43',bottom='344c65',accent='f0c353',build=.98,height=1.,face='hero',style='scooter',prop=None)
}
def human(name,s):
    a=Sculpt();skin=s['skin'];hair=s['hair'];top=s['top'];bottom=s['bottom'];accent=s['accent']
    H=s['height'];F=s['build'];sty=s['style'];female=s['face'] in ('aunty','woman');aunty=s['face']=='aunty'
    # Contours deliberately vary not just hue: broad waist, tall/short, thin/stocky.
    hipY=.78*H;chestY=1.23*H;shoulderY=1.39*H;neckY=1.53*H;headY=1.82*H
    hipX=.17*min(F,1.20);shoX=.31*(.84+.16*F)+(.06 if aunty else 0)
    hip=(0,hipY,0);sp=(0,1.01*H,0);ch=(0,chestY,0);nk=(0,neckY,.005);hd=(0,headY-.18*H,.005)
    bones={'pelvis':(hip,sp,None),'spine':(sp,ch,'pelvis'),'chest':(ch,nk,'spine'),'neck':(nk,hd,'chest'),'head':(hd,(0,headY+.30*H,.005),'neck')}
    pts={}
    for side,tag in [(-1,'L'),(1,'R')]:
        hipP=(side*hipX,hipY-.01,0);knee=(side*(hipX+.015),.43*H,.015);ankle=(side*(hipX+.035),.135*H,0)
        foot=(ankle[0],.09*H,.19)
        shoulder=(side*shoX,shoulderY,0);elbow=(side*(shoX+.105),1.09*H,.015);wrist=(side*(shoX+.135),.80*H,.055);tip=(wrist[0]+side*.015,wrist[1]-.17,wrist[2]+.035)
        bones.update({f'thigh_{tag}':(hipP,knee,'pelvis'),f'shin_{tag}':(knee,ankle,f'thigh_{tag}'),f'foot_{tag}':(ankle,foot,f'shin_{tag}'),f'upper_arm_{tag}':(shoulder,elbow,'chest'),f'forearm_{tag}':(elbow,wrist,f'upper_arm_{tag}'),f'hand_{tag}':(wrist,tip,f'forearm_{tag}')})
        pts[tag]=(hipP,knee,ankle,foot,shoulder,elbow,wrist,tip)
    # A continuous torso contour, shoulders and chest carry broad skin envelopes.
    torso_rows=[(.70,.20,.15),(.75,.25,.18),(.83,.285,.203),(.91,.31,.23),(1.01,.28,.22),(1.11,.30,.215),(1.20,.325,.205),(1.30,.33,.19),(1.37,.29,.16),(1.42,.22,.135),(1.46,.12,.105)]
    if aunty: torso_rows=[(.71,.24,.18),(.78,.31,.20),(.87,.44,.27),(.97,.485,.32),(1.08,.465,.31),(1.19,.445,.315),(1.29,.40,.28),(1.38,.30,.17),(1.44,.16,.12)]
    def wt(p,ang,t):
        y=p.y/H
        if y<.94:return wmix('pelvis','spine',smooth((y-.79)/.15))
        return wmix('spine','chest',smooth((y-.99)/.28))
    def torso_shape(p,c,u,z,ang,t):
        # shaped cloth falls from chest; folds follow the waist, not a geometric box.
        fold=(.010*sin(ang*7+.65*t)+.006*sin(ang*13+4*t))*(sin(pi*t)**2)
        return p+v((cos(ang)*fold,0,sin(ang)*fold))
    torso_col=top
    def torso_paint(p,ang,t):
        c=top
        if sty=='lungi' and p.y/H>1.30 and sin(ang)>.28 and abs(p.x)<.14:c=skin
        if sty=='sari' and p.y/H<.93:c=skin
        if sty=='kurta' and abs(p.x)>.09 and .87<p.y/H<1.37:c=accent
        return shade(c,.94+.08*sin(ang)+.035*cos(t*18))
    rows=[(y*H,rx*(F if not aunty else 1)*(0.79 if sty=='lungi' and y<.90 else 1),rz*(.86+.14*F)*(0.86 if sty=='lungi' and y<.90 else 1),0,0) for y,rx,rz in torso_rows]
    a.vertical(rows,torso_paint,wt,40,torso_shape)
    a.vertical([(1.40*H,.105,.102,0,0),(1.47*H,.115,.105,0,0),(1.55*H,.115,.105,0,.006),(1.63*H,.13,.12,0,.018)],skin,lambda p,ang,t:wmix('chest','neck',smooth(t)),24)
    # Waist/seating contact, trousers or legs. Rounded silhouettes with continuous thigh/knee/ankle loops.
    for tag,(HP,K,A,FO,SH,E,WR,TIP) in pts.items():
        side=-1 if tag=='L' else 1
        leg_col=skin if sty in ('lungi','sari') else bottom
        # Each knee has several edge rings with overlapping skin weights for deformation.
        lr=[]
        for p,rad in [(v(HP)+v((0,.075,0)),.12),(v(HP),.135),(v(HP).lerp(v(K),.25),.132),(v(HP).lerp(v(K),.57),.113),(v(K)+v((0,.065,0)),.095),(v(K),.087),(v(K)-v((0,.05,0)),.090),(v(K).lerp(v(A),.45),.093),(v(K).lerp(v(A),.78),.068),(v(A),.058)]:
            lr.append((*p,rad*(.93+.07*F),rad*.91))
        def lw(p,ang,t,tag=tag):
            f=smooth((K[1]+.08-p.y)/.16);return wmix('thigh_'+tag,'shin_'+tag,f)
        def lp(p,ang,t):
            c=leg_col
            if sty not in ('lungi','sari'):c=shade(c,.95+.08*cos(ang*3)*sin(pi*t))
            return c
        a.path(lr,lp,lw,20)
        barefoot=sty in ('lungi','sari')
        # Foot with lifted toe, heel, broad sole, sandal straps or leather shoe.
        x=A[0];ff='6e432a' if barefoot else '46372c'
        a.vertical([(.012,.070,.130,x,.084),(.033,.081,.162,x,.071),(.058,.086,.171,x,.065),(.093,.077,.144,x,.057),(.124,.064,.111,x,.025),(.139,.052,.061,x,.005)],skin if barefoot else ff,'foot_'+tag,24)
        a.vertical([(.005,.075,.133,x,.084),(.014,.085,.163,x,.072),(.030,.086,.167,x,.065),(.036,.080,.159,x,.067)],'342f2b','foot_'+tag,24)
        if barefoot:
            a.tube([(x-.072,.068,.14),(x-.042,.10,.117),(x,.105,.106),(x+.044,.093,.11),(x+.072,.063,.13)],.019,'5e3927','foot_'+tag)
            a.tube([(x-.056,.063,.04),(x-.025,.092,.055),(x+.02,.083,.075),(x+.06,.056,.10)],.012,'5e3927','foot_'+tag)
        else:
            for z in [.08,.12,.16]:a.tube([(x-.047,.108,z),(x+.047,.108,z)],.007,'be9a70','foot_'+tag,8)
        # Sculpted arms: one skin strip across shoulder, bicep, elbow and wrist.
        armR=(.104 if not aunty else .136)*(1 if F>.9 else .95)
        # A continuous torso-facing shoulder cap, vertical edge loops and rounded
        # deltoid. Parallel rings avoid self-intersections from abrupt frame twists.
        arm_centers=[
            (v(WR),armR*.56),(v(E).lerp(v(WR),.82),armR*.63),
            (v(E).lerp(v(WR),.50),armR*.80),(v(E)-v((0,.043,0)),armR*.78),
            (v(E),armR*.75),(v(E)+v((0,.065,0)),armR*.80),
            (v(SH).lerp(v(E),.55),armR*.94),(v(SH).lerp(v(E),.25),armR*1.03),
            (v(SH)+v((side*.02,-.025,0)),armR*1.02),
            (v(SH)+v((-side*.012,.025,0)),armR*.89),
            (v(SH)+v((-side*.035,.061,0)),armR*.60),
            (v(SH)+v((-side*.045,.088,0)),armR*.14)]
        arm_centers.sort(key=lambda item:item[0].y)
        ar=[(p.y,r,r*.92,p.x,p.z) for p,r in arm_centers]
        def aw(p,ang,t,tag=tag):return wmix('upper_arm_'+tag,'forearm_'+tag,1-smooth((p.y-E[1]+.075)/.15))
        sleeveCut=SH[1]-(.125 if sty=='sari' else .185)
        def ap(p,ang,t):
            if sty!='lungi' and p.y>sleeveCut:return shade(top,.89 if p.y<sleeveCut+.024 else .95+.07*cos(ang))
            return shade(skin,.97+.035*cos(ang))
        a.vertical(ar,ap,aw,28)
        x,y,z=WR;hand='hand_'+tag
        # Hand silhouette with tapered palm, thumb, and individual short curled fingers.
        a.vertical([(y-.145,.043,.036,x,z+.024),(y-.12,.065,.045,x,z+.022),(y-.08,.075,.049,x,z+.01),(y-.03,.067,.046,x,z),(y+.011,.051,.040,x,z)],skin,hand,22)
        for k in range(4):
            fx=x+side*(.044-k*.027);fy=y-.13+abs(k-1.5)*.010
            a.path([(fx,fy+.035,z+.023,.0185,.020),(fx,fy,z+.035,.019,.020),(fx,fy-.033,z+.052,.016,.017),(fx,fy-.043,z+.062,.009,.009)],shade(skin,.98),hand,10)
        a.path([(x-side*.043,y-.042,z+.018,.031,.032),(x-side*.077,y-.069,z+.046,.029,.028),(x-side*.079,y-.095,z+.080,.017,.018)],skin,hand,12)
        if female:
            for k in range(3):a.vertical([(y+.007+k*.017,.062,.056,x,z),(y+.016+k*.017,.068,.062,x,z),(y+.023+k*.017,.061,.056,x,z)],['e5ac35','d53a46','e5ac35'][k],'forearm_'+tag,24)
    # Draped fabric with an explicit pleated contour and woven stripe.
    if sty in ('lungi','sari'):
        long=sty=='sari'; end=.115 if long else .32; wide=.54 if aunty else (.36 if long else .345)*F
        rows=[]
        for i in range(23):
            t=i/22;y=(end+((.97 if long else .945)-end)*t)*H;r=wide*(1.04-.07*t)+.013*sin(t*pi)
            rows.append((y,r,r*(.64 if long else .68),0,.012))
        def skirtshape(p,c,u,z,ang,t):
            f=(.023 if long else .011)*sin(ang*(12 if long else 9)+1.4*t)+(.012 if long else .005)*sin(ang*19-2*t)
            return p+v((f*cos(ang),0,f*sin(ang)))
        def skirtcolor(p,ang,t):
            if long:
                if t<.10:return 'f6ca64' if t<.04 or t>.075 else accent
                if .11<t<.145:return 'ebcc82'
                if t>.94:return accent
                # small alternating woven gold motif
                motif=abs(sin(ang*14))>.89 and abs(sin(t*29))>.94
                return mix(bottom,'ffdb85',.65) if motif else shade(bottom,.91+.11*sin(ang*12+1.4*t))
            u=ang/TAU;grid=abs(sin(u*TAU*8))<.31 or abs(sin(t*TAU*5))<.24
            if t<.06 or t>.94:return shade(bottom,.68)
            return mix(bottom,'d8d8cf',.46) if grid else bottom
        def skirtw(p,ang,t):
            w=smooth((.73-p.y/H)/(.73-end))*.66
            f=smooth((p.x/wide+1)/2)
            return {'pelvis':1-w,'thigh_L':w*(1-f),'thigh_R':w*f}
        a.vertical(rows,skirtcolor,skirtw,80,skirtshape)
        if long:
            # Broad diagonal sari pallu, layered sculpted folds with gold selvedges.
            N=28;M=11;ids=[]
            for i in range(N):
                t=i/(N-1);y=(.83+.60*t)*H;cx=(-.28+.56*t)*(1.13 if aunty else .88)
                q=[]
                for j in range(M):
                    u=j/(M-1);x=cx+(u-.5)*(.33 if aunty else .27);zz=(.345 if aunty else .272)-.035*(2*t-1)**2-.037*(x/.48)**2+.012*sin(u*5*pi+t*2)
                    col='e9b744' if u<.11 or u>.89 else shade(bottom,.89+.155*sin(u*5*pi+t*2))
                    q.append(a.vertex((x,y,zz+.025),col,wt(v((x,y,zz)),0,0)))
                ids.append(q)
            for l,r in zip(ids,ids[1:]):
                for j in range(M-1):a.faces.append((l[j],l[j+1],r[j+1],r[j]))
            # hanging shoulder pallu visible from behind
            a.vertical([(.84*H,.12,.018,.25,-.245),(1.04*H,.145,.02,.27,-.245),(1.24*H,.155,.028,.27,-.19),(1.40*H,.12,.06,.25,-.07),(1.43*H,.082,.045,.25,0)],accent,'chest',24)
        else:
            # folded knot and contrasting shoulder gamcha.
            a.oval((.03,.88*H,.23),(.135,.072,.062),shade(bottom,.74),'pelvis',20,9)
            a.vertical([(1.02*H,.102,.028,-.245,.22),(1.17*H,.113,.035,-.25,.20),(1.34*H,.102,.056,-.25,.14),(1.43*H,.095,.058,-.25,.02)],accent,'chest',24)
            for y in [1.06,1.10,1.15]:
                a.tube([(-.34,y*H,.245),(-.17,y*H,.245)],.009,'fff0c7','chest',8)
    else:
        # Trouser-rise cloth bridges the upper legs beneath the tucked shirt.
        if sty!='kurta':
            a.vertical([(.685*H,.19*min(F,1.2),.142,0,0),(.735*H,.271*F,.181,0,0),(.795*H,.286*F,.202,0,0),(.84*H,.292*F,.205,0,0)],bottom,'pelvis',32)
        # Collared shirt, functional placket, pockets, reinforced belt.
        for k in (-1,1):
            a.panel([(0,1.43*H,.14),(k*.15,1.40*H,.17),(k*.12,1.29*H,.23),(k*.035,1.34*H,.21)],shade(top,.82),'chest')
            a.tube([(k*.026,1.415*H,.16),(k*.12,1.30*H,.225)],.01,accent if sty in ('post','press') else shade(top,1.12),'chest',8)
        for y in [.96,1.10,1.24,1.35]:a.oval((0,y*H,.23),(.014,.014,.009),'845d39','chest',12,6)
        if sty in ('post','shirt','press'):
            for side in [-1,1]:
                x=side*.165;zz=.205 if F<1.1 else .23
                a.panel([(x-.085,1.30*H,zz),(x+.085,1.30*H,zz),(x+.077,1.14*H,zz+.017),(x-.077,1.14*H,zz+.017)],shade(top,.88),'chest')
                a.tube([(x-.085,1.30*H,zz+.01),(x,1.285*H,zz+.017),(x+.085,1.30*H,zz+.01)],.009,accent,'chest',8)
                a.oval((x,1.275*H,zz+.025),(.013,.013,.008),'8f663c','chest',10,6)
        if sty=='post':
            a.vertical([(.79*H,.319,.234,0,0),(.82*H,.325,.238,0,0),(.85*H,.319,.234,0,0)],'693e2c','pelvis',32)
            a.panel([(-.045,.795*H,.245),(.045,.795*H,.245),(.045,.85*H,.245),(-.045,.85*H,.245)],'d9b96b','pelvis')
            # postal-inspired red epaulettes, red mail badge (invented symbol, not official crest)
            for side in [-1,1]:
                a.tube([(side*.18,1.416*H,.015),(side*.273,1.41*H,.018),(side*.34,1.36*H,.02)],.024,accent,'chest',12)
            a.panel([(-.245,1.34*H,.222),(-.10,1.34*H,.235),(-.10,1.295*H,.235),(-.245,1.295*H,.222)],accent,'chest')
            for dy in [0,.017]:
                a.tube([(-.22,1.315*H+dy,.24),(-.142,1.321*H+dy,.244)],.006,'ffd46b','chest',8)
            # Back satchel and leather shoulder strap; cargo rack stays separate.
            a.vertical([(.80*H,.17,.09,-.28,-.145),(.84*H,.19,.10,-.28,-.16),(1.02*H,.19,.10,-.28,-.17),(1.05*H,.14,.08,-.28,-.16)],'a33a34','spine',24)
            a.tube([(.25,1.40*H,.11),(.15,1.29*H,.25),(-.07,1.08*H,.255),(-.28,.94*H,.20)],.024,'75412f',wt,12)
            a.tube([(.25,1.40*H,-.07),(.13,1.29*H,-.19),(-.09,1.08*H,-.229),(-.28,.94*H,-.22)],.024,'75412f',wt,12)
    # Unique head. Sculpted cheeks / chin / jaw / eye sockets / integrated nose.
    headwidth=(.338 if aunty else .293 if s['face']=='glasses' else .226 if s['face']=='elder' else .236 if s['face']=='youth' else .288 if s['face']=='moustache' else .252); dep=.255 if aunty else .235 if s['face']=='moustache' else .213
    hy=headY; hs=.355 if aunty else .395 if s['face']=='elder' else .315 if s['face']=='moustache' else .34
    profile=[(-1,.06,.095,.036),(-.89,.45,.48,.035),(-.74,.73,.70,.026),(-.54,.91,.87,.005),(-.27,1.02,.98,0),(0,1.0,1.0,-.012),(.25,.94,.985,-.014),(.52,.82,.90,-.024),(.76,.61,.72,-.024),(.90,.43,.52,-.018),(.97,.22,.25,-.015),(1,.035,.045,-.012)]
    def radius(h):r,d,z=interp(profile,h);return r*headwidth,d*dep,z
    def sculpt(pt,h):
        x,y,z=pt;front=max(0,min(1,(z+.015)/(.16)))**2
        # Features are integrated into the head surface, not spheres glued to it.
        nose=(.068*exp(-(x/.062)**2-((h+.19)/.19)**2)+.031*exp(-(x/.048)**2-((h-.02)/.40)**2))
        cheek=.015*(exp(-((x-.155)/.079)**2-((h+.34)/.22)**2)+exp(-((x+.155)/.079)**2-((h+.34)/.22)**2))
        orbit=-.018*(exp(-((x-.116)/.076)**2-((h-.08)/.16)**2)+exp(-((x+.116)/.076)**2-((h-.08)/.16)**2))
        chin=.012*exp(-(x/.10)**2-((h+.70)/.20)**2)
        return v((x,y,z+front*(nose+cheek+orbit+chin)))
    def facez(x,h,offset=0):
        rx,rz,zc=radius(h);z=zc+rz*sqrt(max(.035,1-(x/max(rx,.001))**2))
        return sculpt((x,hy+h*hs,z),h).z+offset
    rows=[]
    for i in range(35):
        h=-1+2*i/34;rx,rz,z=radius(h);rows.append((hy+hs*h,rx,rz,0,z))
    def facecol(p,ang,t):
        h=(p.y-hy)/hs;front=max(0,sin(ang));blush=front*exp(-((abs(p.x)-headwidth*.68)/.095)**2-((h+.31)/.24)**2)
        c=mix(skin,'cf7661',blush*.34)
        return shade(c,.91+.095*max(.0,sin(ang))+.04*t)
    a.vertical(rows,facecol,'head',48,lambda p,c,u,z,ang,t:sculpt(p,2*t-1))
    # Eyes inserted into sculpted sockets, thick hand-shaped upper and lower lids.
    for side in [-1,1]:
        x=side*(.119 if not aunty else .132);h=.045;ey=hy+hs*h;ez=facez(x,h,.012)
        a.oval((x,ey,ez),(.083,.056,.031),'fff3de','head',28,14)
        eyeX=x-.004
        a.oval((eyeX,ey-.001,ez+.030),(.037,.041,.012),'5b3522','head',24,10)
        a.oval((eyeX,ey-.001,ez+.041),(.020,.027,.008),'241d21','head',20,10)
        a.oval((eyeX-.011,ey+.016,ez+.048),(.010,.012,.005),'fffdf0','head',12,8)
        upper=[];lower=[]
        for j in range(11):
            t=j/10;xx=x-.082+.164*t;YY=sin(pi*t)*.049
            upper.append((xx,ey+YY,facez(xx,h+YY/hs,.018)))
            lower.append((xx,ey-.038*sin(pi*t),facez(xx,h-.038*sin(pi*t)/hs,.014)))
        a.tube(upper,[.006+.005*sin(pi*j/10) for j in range(11)],'544030' if not female else '372526','head',9)
        a.tube(lower,.008,shade(skin,.87),'head',9)
        brow=[]
        for j in range(10):
            t=j/9;xx=x-.077+.154*t;yy=.248+.060*sin(pi*t)+(side*(t-.5)*.015)
            brow.append((xx,hy+hs*yy,facez(xx,yy,.018)))
        a.tube(brow,[.006+.012*sin(pi*j/9) for j in range(10)],hair,'head',10)
        # Ear sculpt with concave bowl and helix ridge.
        earx=side*(headwidth*.96)
        a.oval((earx,hy-.035,-.012),(.065,.096,.062),skin,'head',24,12)
        a.oval((earx+side*.015,hy-.038,.037),(.033,.058,.015),shade(skin,.72),'head',20,9)
        a.tube([(earx-side*.005,hy+.036,.023),(earx+side*.038,hy+.023,.04),(earx+side*.046,hy-.011,.04),(earx+side*.028,hy-.081,.03)],.012,shade(skin,1.08),'head',10)
        if female:
            a.oval((earx,hy-.103,.044),(.035,.041,.024),'e9ad32','head',20,10)
            a.oval((earx,hy-.15,.044),(.043,.047,.029),'f5c94e','head',20,10)
            a.oval((earx,hy-.183,.044),(.019,.019,.017),'f7e2ae','head',16,8)
    # Nostril shadows, curved lip sculpt with warm smile and one fine tooth band.
    for side in [-1,1]:
        x=side*.041;h=-.245;a.oval((x,hy+hs*h,facez(x,h,.007)),(.020,.009,.009),shade(skin,.52),'head',16,8)
    mouthH=-.49;lip='963b3c' if female else '8f4a38'
    up=[];down=[]
    for i in range(17):
        t=i/16;x=(t-.5)*.211;h=mouthH+.085*(2*t-1)**2;z=facez(x,h,.013)
        up.append((x,hy+hs*h,z));down.append((x,hy+hs*h-.022*sin(pi*t),z+.003))
    a.tube(up,[.005+.009*sin(pi*i/16) for i in range(17)],lip,'head',10)
    a.tube(down,[.004+.009*sin(pi*i/16) for i in range(17)],mix(lip,skin,.42),'head',10)
    a.tube([(x,y-.008,z+.003) for x,y,z in up],.006,'66332e','head',8)
    if s['face'] in ('moustache','glasses','elder'):
        for side in [-1,1]:
            points=[]
            for j in range(12):
                t=j/11;x=side*(.012+t*.105);h=-.36+.035*sin(pi*t)-.045*t
                points.append((x,hy+hs*h,facez(x,h,.020)))
            a.tube(points,[.008+.018*sin(pi*j/11) for j in range(12)],hair,'head',12)
    if s['face'] in ('glasses','elder'):
        for side in [-1,1]:
            x=side*.119;y=hy+.02;z=facez(x,.04,.052)
            p=[(x+.103*cos(TAU*i/32),y+.071*sin(TAU*i/32),z-.018*(cos(TAU*i/32)**2)) for i in range(33)]
            a.tube(p,.009,'544132','head',8)
        a.tube([(-.025,hy+.035,facez(0,.05,.049)),(0,hy+.046,facez(0,.12,.046)),(.025,hy+.035,facez(0,.05,.049))],.008,'544132','head',8)
    # Shaped hair cap follows head contours; hairline has a swept center part and temple recesses.
    hairrows=[];N=48;M=15
    for i in range(M):
        t=i/(M-1);row=[]
        for j in range(N):
            ang=TAU*j/N;front=sin(ang);hairline=(.44+.07*cos(ang*3) if front>.32 else -.31+.56*max(0,front))
            if female and front>.32:hairline=.49+.12*cos(ang*2)
            h=hairline+(1.012-hairline)*t
            rx,rz,zc=radius(min(.999,h))
            puff=(.012+.016*sin(pi*t))*(1+.22*cos(ang*10+5*t))
            if t>.93:puff*=max(.2,(1-t)*12)
            xx=(rx+puff)*cos(ang);zz=zc+(rz+puff)*sin(ang)
            yy=hy+hs*min(1.012,h)+.026*sin(pi*t)
            col=shade(hair,.85+.21*(.5+.5*sin(ang*13+4*t))+.13*t)
            row.append(a.vertex((xx,yy,zz),col,'head'))
        hairrows.append(row)
    for r,q in zip(hairrows,hairrows[1:]):
        for j in range(N):k=(j+1)%N;a.faces.append((r[j],q[j],q[k],r[k]))
    a.faces.append(tuple(hairrows[-1]))
    if female:
        # Tied low bun, centre part, bright bindi and small nostril stud.
        a.oval((0,hy-.03,-.228),(.19,.172,.18),hair,'head',32,16)
        a.tube([(0,hy+hs*.50,facez(0,.50,.035)),(0,hy+hs*.75,facez(0,.75,.038)),(0,hy+hs*.94,.10)],.008,'ad4834','head',8)
        bindiR=.047 if aunty else .023;h=.34
        a.oval((0,hy+hs*h,facez(0,h,.010)),(bindiR,bindiR,.009),'b31529','head',28,12)
        a.oval((-.059,hy-hs*.20,facez(-.059,-.20,.012)),(.011,.011,.009),'e7ad38','head',14,8)
        # Thin necklace curves over blouse.
        a.tube([(-.10,1.49*H,.102),(-.12,1.42*H,.159),(-.08,1.37*H,.188),(0,1.35*H,.203),(.08,1.37*H,.188),(.12,1.42*H,.159),(.10,1.49*H,.102)],.009,'e5b543','chest',9)
    if name=='chai' or name=='phool':
        for h in [.53,.64]:
            rx,rz,zc=radius(h)
            # turban/gamcha head-wrap follows the hair/head rather than rigid sphere.
        a.vertical([(hy+hs*.38,headwidth*.98,dep*.94,0,-.015),(hy+hs*.51,headwidth*1.04,dep*1.01,0,-.016),(hy+hs*.68,headwidth*.96,dep*.94,0,-.02)],'f8e6bf' if name=='chai' else 'f2a934','head',48)
        a.tube([(headwidth*.60,hy+hs*.46,.15),(headwidth*.1,hy+hs*.52,.224),(-headwidth*.65,hy+hs*.6,.15)],.015,accent,'head',12)
    if sty in ('post','press','scooter'):
        # Distinct postal helmet is worn while cycling; khaki shell and red trim, not a real agency logo.
        cy=hy+hs*.54;rx=headwidth*1.14;rz=dep*1.22
        shell='d6b27c' if sty=='post' else 'd4483e' if sty=='press' else '4595af'
        rows=[(cy-.022,rx,rz,0,-.012),(cy+.025,rx*1.03,rz*1.05,0,-.019),(cy+.10,rx*.95,rz*.97,0,-.022),(cy+.17,rx*.76,rz*.75,0,-.03),(cy+.22,rx*.40,rz*.43,0,-.035),(cy+.245,.025,.028,0,-.035)]
        a.vertical(rows,shell,'head',48)
        a.vertical([(cy-.034,rx*1.04,rz*1.07,0,-.012),(cy-.018,rx*1.07,rz*1.10,0,-.012),(cy+.006,rx*1.055,rz*1.085,0,-.012)],accent,'head',48)
        a.vertical([(cy-.050,rx*.78,.17,0,.14),(cy-.035,rx,.19,0,.13),(cy-.015,rx*.94,.16,0,.11)],'9b2936' if sty=='post' else '96312d' if sty=='press' else '25566c','head',40)
        if sty in ('post','scooter'):
            for side in [-1,1]:
                x=side*headwidth*.94
                a.tube([(x,cy-.012,.02),(x*.94,hy-.085,.026),(x*.70,hy-.21,.09)],.012,'7e4934','head',10)
            if sty=='post':
                for k in range(3):a.tube([(-.046,cy+.025+k*.014,rz+.009),(.043,cy+.034+k*.014,rz+.015)],.006,'f5c955','head',8)
        else:a.oval((0,cy+.053,rz+.009),(.06,.031,.015),'fff0c5','head',20,8)
    # Props are skinned at the gripping hand, so clips move the object with the wrist.
    def flower(p,r,tag,col):
        # Single ruffled sculpt per flower: petal folds painted and modeled
        # rather than eight high-draw individual spheres.
        rows=[]
        for i in range(10):
            t=i/9;aa=-pi/2+.025+(pi-.05)*t;rr=cos(aa)*r
            rows.append((p[1]+sin(aa)*r*.76,rr,rr*.85,p[0],p[2]))
        def ruffle(q,c,u,z,ang,t):
            f=(.11*cos(ang*7+5*t)+.06*sin(ang*13-8*t))*sin(pi*t)**2*r
            return q+v((f*cos(ang),0,f*sin(ang)))
        a.vertical(rows,lambda q,ang,t:shade(col,.90+.16*(.5+.5*cos(ang*7+5*t))+.09*t),tag,18,ruffle)
    prop=s['prop']
    if prop:
        tag='R' if prop not in ('paper','basket') else 'L';WR=pts[tag][6];x,y,z=WR;bn='hand_'+tag
        if prop=='tea':
            cy=y-.29;zz=z+.07
            a.vertical([(cy-.09,.093,.093,x,zz),(cy-.06,.138,.128,x,zz),(cy+.04,.14,.13,x,zz),(cy+.12,.093,.09,x,zz),(cy+.135,.102,.10,x,zz)],'bfc6c3',bn,30)
            a.tube([(x-.1,cy+.075,zz),(x-.11,cy+.19,zz),(x,cy+.245,zz),(x+.11,cy+.18,zz),(x+.1,cy+.075,zz)],.019,'5a4b40',bn,12)
            a.tube([(x+.11,cy+.01,zz),(x+.19,cy+.045,zz),(x+.217,cy+.14,zz)], [.048,.038,.026],'c0c7c8',bn,16)
            a.oval((x,cy+.155,zz),(.034,.023,.034),'665147',bn,16,8)
            xx,yy,zz=pts['L'][6];bn2='hand_L'
            a.vertical([(yy-.22,.045,.044,xx,zz+.07),(yy-.20,.06,.06,xx,zz+.07),(yy-.10,.078,.077,xx,zz+.07)],'c5784b',bn2,24)
            a.vertical([(yy-.099,.073,.072,xx,zz+.07),(yy-.094,.073,.072,xx,zz+.07)],'8b472b',bn2,24)
        elif prop=='garland':
            for i in range(14):
                aa=TAU*i/14;flower((x+.15*cos(aa),y-.28+.22*sin(aa),z+.11),.058,bn,'f58b13' if i%2 else 'ffb829')
        elif prop=='basket':
            cy=y-.30;zz=z+.12
            a.vertical([(cy-.095,.16,.13,x,zz),(cy-.07,.18,.15,x,zz),(cy+.04,.24,.18,x,zz),(cy+.12,.25,.19,x,zz)],lambda p,ang,t:shade('ba8146',.81+.22*(.5+.5*sin(ang*28+2*t))),bn,48)
            a.tube([(x+.22*cos(TAU*i/32),cy+.12,zz+.18*sin(TAU*i/32)) for i in range(33)],.020,'8f612f',bn,10)
            a.tube([(x-.19,cy+.10,zz),(x-.16,cy+.23,zz),(x,cy+.29,zz),(x+.16,cy+.23,zz),(x+.19,cy+.10,zz)],.020,'a1713e',bn,12)
            for i in range(11):
                aa=i*2.39996;r=.15*sqrt(i/11)
                flower((x+r*cos(aa),cy+.15+(i%3)*.027,zz+r*sin(aa)),.075,bn,'f48b12' if i%3 else 'ffbf2b')
            xx,yy,zz=pts['R'][6]
            for i in range(12):
                aa=TAU*i/12;flower((xx+.13*cos(aa),yy-.26+.19*sin(aa),zz+.12),.052,'hand_R','f89013' if i%2 else 'ffc134')
        elif prop=='paper':
            def square(q,center,u,vv,ang,t):
                sx=math.copysign(abs(cos(ang))**.32,cos(ang));sz=math.copysign(abs(sin(ang))**.32,sin(ang))
                return center+u*sx+vv*sz
            for i in range(5):
                a.vertical([(y-.18+i*.018,.158,.116,x,z+.12),(y-.164+i*.018,.162,.119,x,z+.12)],'f5e8ca' if i%2==0 else 'e6d9be',bn,32,square)
            a.tube([(x-.11,y-.087,z+.06),(x+.11,y-.087,z+.06)],.014,'3d5960',bn,8)
            for i in range(4):a.tube([(x-.11,y-.086,z+.092+i*.024),(x+.07,y-.086,z+.092+i*.024)],.006,'787b74',bn,8)
        else:
            a.vertical([(y-.36,.12,.085,x,z+.08),(y-.31,.15,.105,x,z+.08),(y-.15,.16,.106,x,z+.08),(y-.12,.14,.085,x,z+.08)],'bf914d',bn,24)
            a.tube([(x-.10,y-.15,z+.08),(x-.07,y-.065,z+.08),(x+.07,y-.065,z+.08),(x+.10,y-.15,z+.08)],.014,'78532d',bn,10)
    if name=='courier':
        def stretch(y):return y*1.25 if y<hipY else y+hipY*.25
        a.verts=[(x,z,stretch(y)) for x,z,y in a.verts]
        bones={n:((p[0],stretch(p[1]),p[2]),(q[0],stretch(q[1]),q[2]),parent) for n,(p,q,parent) in bones.items()}
        headY=stretch(headY);hipY=stretch(hipY)
    return a,bones,dict(hipY=hipY,headY=headY,role=name,style=sty,face=s['face'],build=F)

# Four-legged models share a root but have actual joint-spanning legs and facial contours.
def animal(name):
    cow=name=='cow';a=Sculpt();h=1.23 if cow else .71;l=1.70 if cow else 1.2;wid=.39 if cow else .24
    coat='fff0d2' if cow else 'cf8844';dark='a05a31' if cow else '8a4f24';cream='ffe6bd'
    bones={'body':((0,h,0),(0,h,.40),None),'neck':((0,h,.48),(0,h+.25,.67),'body'),'head':((0,h+.25,.67),(0,h+.25,1.0),'neck'),'tail':((0,h+.12,-l*.47),(0,h+.10,-l*.68),'body')}
    def cpaint(p,ang,t):
        if cow:
            patches=exp(-((p.x+.24)/.27)**2-((p.z+.38)/.34)**2)+exp(-((p.x-.26)/.25)**2-((p.z-.10)/.29)**2)
            return mix(coat,dark,smooth((patches-.25)/.22))
        return mix(coat,cream,smooth((h-.01-p.y)/.17)) if p.z>.12 else shade(coat,.93+.12*sin(ang))
    rows=[]
    for i in range(29):
        t=i/28;z=(t-.5)*l;cross=sin(pi*t)**.52
        y=h+(.04*cos(t*TAU) if cow else .025*sin(t*TAU))
        rows.append((0,y,z,max(.015,wid*cross),max(.013,(.34 if cow else .255)*cross)))
    a.path(rows,cpaint,'body',42)
    if cow:
        a.oval((0,h+.30,.29),(.37,.38,.44),coat,'body',40,20)
        a.path([(0,h-.04,.49,.16,.14),(0,h-.22,.52,.13,.17),(0,h-.40,.46,.045,.08)],coat,'neck',26)
    # chest to head neck contour
    hy=h+(.34 if cow else .30);hz=.66 if cow else .46
    a.path([(0,h,.40,wid*.74,.25 if cow else .21),(0,h+.13,.47,wid*.62,.23 if cow else .17),(0,hy-.04,hz,wid*.57,.19 if cow else .15)],coat,lambda p,ang,t:wmix('body','neck',t),28)
    # Custom skull, sloping broad muzzle with fitted cheeks and forehead.
    a.path([(0,hy,hz-.21,.04,.05),(0,hy+.045,hz-.10,.25 if cow else .178,.25 if cow else .20),(0,hy+.02,hz+.08,.27 if cow else .20,.24 if cow else .18),(0,hy-.035,hz+.22,.20 if cow else .144,.17 if cow else .125),(0,hy-.095,hz+.36,.24 if cow else .11,.115 if cow else .09),(0,hy-.105,hz+.43,.12 if cow else .04,.064 if cow else .035)],coat,'head',40)
    muzzleZ=hz+.37;muzzleY=hy-.13
    a.oval((0,muzzleY,muzzleZ),(.27 if cow else .152,.135 if cow else .10,.115 if cow else .129),'dca7a0' if cow else cream,'head',32,18)
    if cow:
        for side in [-1,1]:a.oval((side*.12,muzzleY+.035,muzzleZ+.103),(.047,.025,.012),'65514b','head',18,9)
        a.tube([(-.14,muzzleY-.05,muzzleZ+.095),(0,muzzleY-.065,muzzleZ+.12),(.14,muzzleY-.05,muzzleZ+.095)],.008,'874e42','head',9)
    else:
        a.oval((0,muzzleY+.05,muzzleZ+.116),(.099,.055,.036),'3e3028','head',26,12)
        a.tube([(-.084,muzzleY-.022,muzzleZ+.105),(0,muzzleY-.038,muzzleZ+.13),(.084,muzzleY-.022,muzzleZ+.105)],.012,'5c3c32','head')
        a.oval((0,muzzleY-.075,muzzleZ+.09),(.056,.065,.024),'e58d86','head',22,12)
    for side in [-1,1]:
        x=side*(.17 if cow else .127);zz=hz+.18
        a.oval((x,hy+.065,zz),(.071,.067,.045),'f9ebd3','head',24,14)
        a.oval((x-side*.006,hy+.064,zz+.039),(.035,.040,.014),'422d24','head',22,12)
        a.oval((x-.011,hy+.083,zz+.051),(.011,.010,.005),'fffaf1','head',14,8)
        a.tube([(x-.05,hy+.10,zz+.025),(x,hy+.13,zz+.025),(x+.052,hy+.095,zz+.025)],.011,dark,'head')
        if cow:
            a.path([(side*.20,hy+.07,hz-.06,.068,.072),(side*.33,hy+.06,hz-.07,.105,.07),(side*.43,hy+.025,hz-.045,.078,.047),(side*.48,hy-.005,hz-.026,.018,.018)],coat,'head',24)
            a.oval((side*.35,hy+.044,hz+.012),(.095,.053,.016),'d1a094','head',22,12)
            a.path([(side*.15,hy+.21,hz-.06,.065,.066),(side*.24,hy+.34,hz-.08,.053,.053),(side*.32,hy+.47,hz-.08,.037,.037),(side*.31,hy+.54,hz-.06,.009,.009)],lambda p,ang,t:mix('8e694a','e3c492',t),'head',22)
        else:
            a.path([(side*.11,hy+.11,hz-.083,.105,.082),(side*.16,hy+.22,hz-.072,.093,.050),(side*.21,hy+.33,hz-.06,.058,.027),(side*.22,hy+.43,hz-.07,.008,.008)],dark,'head',26)
            a.path([(side*.14,hy+.19,hz-.009,.055,.026),(side*.18,hy+.27,hz-.012,.043,.019),(side*.21,hy+.36,hz-.024,.012,.012)],'d59a86','head',20)
    if cow:
        a.oval((0,hy+.15,hz+.228),(.028,.050,.012),'c84837','head',18,10)
        a.path([(0,h+.08,.45,.26,.23),(0,h+.12,.47,.265,.236),(0,h+.16,.49,.26,.23)],'bf4738','neck',40)
        a.vertical([(h-.24,.098,.082,0,.52),(h-.21,.112,.10,0,.52),(h-.14,.084,.075,0,.52),(h-.08,.038,.036,0,.52)],'eab53d','neck',28)
    legs=[]
    for front,tagF in [(1,'F'),(-1,'H')]:
        for side,tagS in [(-1,'L'),(1,'R')]:
            q=tagF+tagS;X=side*wid*.67;Z=front*l*.32;hip=(X,h-(.13 if cow else .10),Z);knee=(X,(.58 if cow else .36),Z+(-.085 if front==-1 else .015));ankle=(X,.13 if cow else .10,Z+.022);foot=(X,.06,Z+.13)
            A='upper_'+q;K='lower_'+q;F='foot_'+q;bones[A]=(hip,knee,'body');bones[K]=(knee,ankle,A);bones[F]=(ankle,foot,K)
            rad=.105 if cow else .089;rows=[]
            for p,r in [(v(hip)+v((0,.14,0)),rad*1.2),(v(hip),rad*1.33),(v(hip).lerp(v(knee),.33),rad*1.2),(v(knee)+v((0,.1,0)),rad*.75),(v(knee),rad*.70),(v(knee)-v((0,.07,0)),rad*.68),(v(knee).lerp(v(ankle),.65),rad*.59),(v(ankle),rad*.52)]:
                rows.append((*p,r,r*1.02))
            a.path(rows,lambda p,ang,t:mix(coat,cream,.24*t),lambda p,ang,t:wmix(A,K,smooth((knee[1]+.085-p.y)/.17)),22)
            a.vertical([(.025,rad*.86,rad*1.19,X,Z+.075),(.05,rad*.96,rad*1.35,X,Z+.075),(.115,rad*.79,rad*1.22,X,Z+.058),(.15,rad*.58,rad*.65,X,Z+.03)],'4b3a2e' if cow else cream,F,24)
            if cow:a.tube([(X,.035,Z+.20),(X,.090,Z+.20)],.008,'26231f',F,7)
            legs.append(q)
    # Tail follows a single curved surface, tuft or curved dog tail.
    if cow:
        a.path([(0,h+.12,-l*.47,.048,.048),(0,h-.03,-l*.56,.044,.042),(.045,h-.26,-l*.62,.033,.035),(.07,h-.64,-l*.66,.026,.027)],coat,'tail',20)
        a.oval((.07,h-.68,-l*.66),(.065,.11,.062),dark,'tail',24,12)
    else:
        a.path([(0,h+.09,-l*.47,.086,.083),(0,h+.25,-l*.57,.077,.072),(0,h+.44,-l*.56,.059,.058),(0,h+.54,-l*.44,.045,.047),(0,h+.48,-l*.36,.019,.020)],lambda p,ang,t:mix(coat,cream,smooth((t-.68)/.32)),'tail',24)
    return a,bones,dict(role=name,style='quadruped',legs=legs)

def pose(**kwargs):return kwargs
def key_action(rig,name,keys):
    """Explicit authored frame-to-frame poses. No runtime sine-driven limb geometry."""
    rig.animation_data_create(); rig.animation_data.action=None
    act=bpy.data.actions.new(name);act.use_fake_user=True;rig.animation_data.action=act
    C=Quaternion((1,0,0),pi/2)
    for frame,poseData in keys:
        for b in rig.pose.bones:
            b.rotation_mode='QUATERNION'; rest=b.bone.matrix_local.to_quaternion()
            angles=poseData.get(b.name,(0,0,0));world=C@Euler(tuple(math.radians(d) for d in angles),'XYZ').to_quaternion()@C.inverted()
            b.rotation_quaternion=rest.inverted()@world@rest
            translation=poseData.get('offset_'+b.name,(0,0,0));b.location=rest.inverted()@v(B(translation))
            b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
            b.keyframe_insert(data_path='location',frame=frame,group=b.name)
    for fc in act.fcurves:
        for k in fc.keyframe_points:k.interpolation='BEZIER';k.handle_left_type='AUTO_CLAMPED';k.handle_right_type='AUTO_CLAMPED'
    rig.animation_data.action=None
    track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,int(keys[0][0]),act);track.mute=True
    return act

def human_actions(rig,role):
    # Contact, recoil, passing and high point deliberately authored for each foot.
    idle=[(0,pose(spine=(0,0,-1),chest=(1,0,0),head=(0,-4,1),forearm_L=(-6,0,0),forearm_R=(-8,0,0))),
          (16,pose(spine=(1,0,1),chest=(1,1,0),head=(-3,5,-1),forearm_L=(-10,0,-2),forearm_R=(-13,0,2),offset_pelvis=(0,.012,0))),
          (32,pose(spine=(0,0,-1),chest=(-1,-1,0),head=(2,-2,0),forearm_L=(-6,0,0),forearm_R=(-8,0,0))),
          (48,pose(spine=(0,0,-1),chest=(1,0,0),head=(0,-4,1),forearm_L=(-6,0,0),forearm_R=(-8,0,0)))]
    key_action(rig,'Idle',idle)
    gait=[(-28,9,17,20,0),( -15,23,12,-9,-.025),(0,10,-4,-2,0),(17,3,-9,4,.025),(28,8,-16,-8,0),(14,48,-22,-12,-.018),(-17,61,-10,8,0),(-32,22,12,18,.025)]
    walk=[]
    for i in range(9):
        j=i%8;a,k,arm,ankle,bob=gait[j];b,kk,ar,ank2,_=gait[(j+4)%8]
        walk.append((i*4,pose(thigh_L=(a,0,-1),shin_L=(k,0,0),foot_L=(-a-k+ankle,0,0),thigh_R=(b,0,1),shin_R=(kk,0,0),foot_R=(-b-kk+ank2,0,0),upper_arm_L=(arm,0,-3),upper_arm_R=(ar,0,3),forearm_L=(-12-max(0,-arm*.45),0,0),forearm_R=(-12-max(0,-ar*.45),0,0),pelvis=(0,-4 if j<4 else 4,(-1 if j<4 else 1)*2),chest=(2,3 if j<4 else -3,0),head=(-2,0,(-1 if j<4 else 1)),offset_pelvis=(0,bob,0))))
    key_action(rig,'Walk',walk)
    if role=='chai':
        # Cup hand stays at chest while kettle inclines, pauses for the pour, settles.
        work=[(0,pose(upper_arm_L=(-24,0,-4),forearm_L=(-56,0,0),upper_arm_R=(-18,0,8),forearm_R=(-36,0,0),head=(5,8,0))),
              (16,pose(upper_arm_L=(-29,0,-10),forearm_L=(-70,0,5),upper_arm_R=(-43,-6,2),forearm_R=(-66,0,-12),hand_R=(0,-12,-20),head=(8,13,0))),
              (30,pose(upper_arm_L=(-33,0,-7),forearm_L=(-72,0,4),upper_arm_R=(-47,-6,0),forearm_R=(-69,0,-18),hand_R=(9,-15,-42),head=(11,8,1))),
              (45,pose(upper_arm_L=(-26,0,-3),forearm_L=(-58,0,3),upper_arm_R=(-28,0,8),forearm_R=(-47,0,-2),head=(2,3,-1))),
              (60,pose(upper_arm_L=(-24,0,-4),forearm_L=(-56,0,0),upper_arm_R=(-18,0,8),forearm_R=(-36,0,0),head=(5,8,0)))]
    elif role in ('phool','florist'):
        # Lift and display the garland / check flowers in the basket, not a generic wave.
        work=[(0,pose(upper_arm_L=(-14,0,-9),forearm_L=(-19,0,0),upper_arm_R=(-24,0,13),forearm_R=(-45,0,0),head=(2,7,0))),
              (15,pose(upper_arm_L=(-18,0,-8),forearm_L=(-27,0,0),upper_arm_R=(-43,-6,2),forearm_R=(-59,0,0),hand_R=(0,10,7),head=(10,14,0))),
              (28,pose(upper_arm_L=(-20,0,-6),forearm_L=(-30,0,0),upper_arm_R=(-54,0,8),forearm_R=(-50,0,-5),head=(-2,5,-2),chest=(1,-4,1))),
              (45,pose(upper_arm_L=(-15,0,-9),forearm_L=(-23,0,0),upper_arm_R=(-28,2,14),forearm_R=(-50,0,2),head=(4,-3,1))),
              (60,pose(upper_arm_L=(-14,0,-9),forearm_L=(-19,0,0),upper_arm_R=(-24,0,13),forearm_R=(-45,0,0),head=(2,7,0)))]
    elif role=='press':
        work=[(0,pose(upper_arm_L=(-24,0,-8),forearm_L=(-50,0,0),upper_arm_R=(-17,0,5),forearm_R=(-37,0,0))),
              (15,pose(upper_arm_L=(-41,0,-2),forearm_L=(-58,0,9),upper_arm_R=(-37,0,0),forearm_R=(-55,0,8),head=(9,0,0))),
              (30,pose(upper_arm_L=(-32,0,-6),forearm_L=(-58,0,4),upper_arm_R=(-47,-4,8),forearm_R=(-38,0,0),head=(5,-9,0))),
              (45,pose(upper_arm_L=(-24,0,-8),forearm_L=(-50,0,0),upper_arm_R=(-17,0,5),forearm_R=(-37,0,0)))]
    else:
        work=[(0,pose(upper_arm_L=(-4,0,-2),forearm_L=(-8,0,0),upper_arm_R=(-8,0,6),forearm_R=(-20,0,0),head=(0,0,0))),
              (18,pose(upper_arm_L=(-8,0,-5),forearm_L=(-12,0,0),upper_arm_R=(-26,0,15),forearm_R=(-43,0,-5),hand_R=(6,0,5),head=(3,7,-2))),
              (36,pose(upper_arm_L=(-4,0,-2),forearm_L=(-8,0,0),upper_arm_R=(-8,0,6),forearm_R=(-20,0,0),head=(0,0,0)))]
    key_action(rig,'Work',work)
    for side,tag in [(-1,'L'),(1,'R')]:
        # Greeting with anticipation, lift, two wrist beats and recovery.
        keys=[]
        for f,x,z,k,y in [(0,0,0,-10,0),(6,-24,side*35,-32,-5),(12,-30,side*105,-44,0),(17,-27,side*122,-44,18),(22,-30,side*105,-42,-18),(27,-27,side*121,-44,18),(32,-27,side*100,-42,-8),(42,0,0,-10,0)]:
            keys.append((f,{f'upper_arm_{tag}':(x,0,z),f'forearm_{tag}':(k,0,0),f'hand_{tag}':(0,y,0),'head':(-3,side*9,side*3),'chest':(0,side*4,side*2)}))
        key_action(rig,'Wave'+tag,keys)
    if role=='courier':
        # Authored pedal postures (contact constraints refine them at runtime).
        keys=[]
        for f,x,k,y,kk,bob in [(0,-71,100,-37,43,0),(6,-83,111,-48,56,.01),(12,-67,98,-66,93,0),(18,-49,56,-83,111,.01),(24,-37,43,-71,100,0),(30,-48,56,-83,111,.01),(36,-66,93,-67,98,0),(42,-83,111,-49,56,.01),(48,-71,100,-37,43,0)]:
            keys.append((f,pose(pelvis=(4,0,0),spine=(12,0,0),chest=(5,0,0),neck=(-14,0,0),head=(-5,0,0),thigh_L=(x,0,-4),shin_L=(k,0,0),foot_L=(-x-k,0,0),thigh_R=(y,0,4),shin_R=(kk,0,0),foot_R=(-y-kk,0,0),upper_arm_L=(-36,0,-3),forearm_L=(-58,0,0),upper_arm_R=(-36,0,3),forearm_R=(-58,0,0),offset_pelvis=(0,bob,0))))
        if REVISION in ('09','11','12','13'):
            for f,p in keys:
                p['satchel']=(2.8*sin(f/48*TAU),0,3.5*cos(f/48*TAU))
                p['shirtHem']=(1.6*sin(f/48*TAU),0,1.0*cos(f/48*TAU))
                p['head']=(-5,2.0*sin(f/48*TAU),1.2*cos(f/48*TAU))
        key_action(rig,'Ride',keys)
        if REVISION in ('09','11','12','13'):
            # Authored upper-body action strips for actual runtime crossfades.
            for clip,rows in {
              'Brake':[(0,0,0,0),(5,21,-3,5),(12,13,-2,3),(23,0,0,0)],
              'Accelerate':[(0,0,0,0),(6,-15,2,-5),(16,-9,0,-2),(27,0,0,0)],
              'BankL':[(0,0,0,0),(7,7,-13,-7),(14,3,-8,-4),(24,0,0,0)],
              'BankR':[(0,0,0,0),(7,7,13,7),(14,3,8,4),(24,0,0,0)],
              'Recover':[(0,0,0,0),(4,18,-12,8),(9,-8,10,-6),(16,4,-5,3),(28,0,0,0)],
              'RideIdle':[(0,0,0,0),(14,2,4,2),(28,0,-6,-2),(42,0,0,0)]
            }.items():
                action=[]
                for f,lean,twist,bag in rows:
                    action.append((f,pose(pelvis=(4,0,0),spine=(12+lean,twist*.4,twist*.3),chest=(5+lean*.45,twist*.6,twist*.2),neck=(-14-lean*.5,-twist*.25,0),head=(-5-lean*.25,twist*.4,0),satchel=(bag,0,twist*.43),shirtHem=(bag*.42,0,twist*.2),upper_arm_L=(-36,0,-3),forearm_L=(-58,0,0),upper_arm_R=(-36,0,3),forearm_R=(-58,0,0))))
                key_action(rig,clip,action)
        for side,tag in [(-1,'L'),(1,'R')]:
            poses=[]
            for f,x,z,k,turn in [(0,-36,side*3,-58,0),(4,38,side*12,-46,side*7),(8,-25,side*60,-78,side*12),(11,-39,side*96,-20,side*18),(16,-43,side*72,-22,side*12),(22,-36,side*3,-58,0)]:
                p=pose(pelvis=(4,0,0),spine=(12,turn*.3,0),chest=(5,turn*.7,0),neck=(-14,-turn*.35,0),head=(-5,turn*.75,0),upper_arm_L=(-36,0,-3),forearm_L=(-58,0,0),upper_arm_R=(-36,0,3),forearm_R=(-58,0,0))
                p['upper_arm_'+tag]=(x,0,z);p['forearm_'+tag]=(k,0,0);p['hand_'+tag]=(0,0,side*10)
                poses.append((f,p))
            key_action(rig,'Throw'+tag,poses)

    if role in ('auto_driver','scooter_rider'):
        # Seated driver is animated with subtle steering and look-ahead keys.
        keys=[]
        for f,turn,lean in [(0,0,0),(12,5,2),(24,-4,-1),(36,0,0)]:
            keys.append((f,pose(pelvis=(3,0,0),spine=(8,turn*.35,lean),chest=(4,turn*.65,0),neck=(-8,0,0),head=(-4,turn,0),
                thigh_L=(-81,0,-13),shin_L=(83,0,0),foot_L=(-2,0,0),thigh_R=(-81,0,13),shin_R=(83,0,0),foot_R=(-2,0,0),
                upper_arm_L=(-43,0,-3),forearm_L=(-41,0,0),upper_arm_R=(-43,0,3),forearm_R=(-41,0,0))))
        key_action(rig,'Drive',keys)

def animal_actions(rig,kind):
    cow=kind=='cow'
    # Four-beat walk for the cow; synchronized diagonal pairs for the dog.
    # Each row is a contact/recoil/passing/high pose, rather than a time sine.
    gait=[(-29,6,5),(-19,12,-4),(2,6,-6),(29,8,-9),(22,45,-16),(-3,58,7),(-26,38,14),(-31,14,8)]
    if cow:gait=[(-21,4,5),(-12,9,-2),(1,6,-2),(21,5,-5),(15,27,-5),(-2,38,5),(-20,23,7),(-23,9,6)]
    keys=[]
    for i in range(9):
        j=i%8;p={}
        offsets={'FL':0,'FR':4,'HL':2 if cow else 4,'HR':6 if cow else 0}
        for name,off in offsets.items():
            u,k,f=gait[(j+off)%8];p['upper_'+name]=(u,0,0);p['lower_'+name]=(k if name[0]=='F' else -k*.7,0,0);p['foot_'+name]=(f-u-(k if name[0]=='F' else -k*.7),0,0)
        p.update(neck=([0,3,1,-2,0,3,1,-2][j],0,0),head=([2,-1,0,2,2,-1,0,2][j],[-4,-2,0,3,4,2,0,-3][j],0),tail=(3,[0,8,12,7,0,-8,-12,-7][j],0),offset_body=(0,([0,.015,.024,.008,0,.015,.024,.008][j] if cow else [0,.035,.065,.02,0,.035,.065,.02][j]),0))
        keys.append((i*(5 if cow else 3),p))
    key_action(rig,'Walk' if cow else 'Trot',keys)
    key_action(rig,'Idle',[(0,pose(head=(0,0,0),tail=(0,0,0))),(15,pose(head=(-3,9,0),tail=(0,16,0),offset_body=(0,.008,0))),(30,pose(head=(2,-6,0),tail=(0,-14,0))),(45,pose(head=(0,0,0),tail=(0,0,0)))])

def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for col in [bpy.data.actions,bpy.data.meshes,bpy.data.armatures,bpy.data.materials]:
        for d in list(col):
            col.remove(d)
def build(name):
    clear();bpy.context.scene.render.fps=30
    a,bones,meta=(hero_v09 if REVISION in ('09','11','12','13') else hero_v06)(Sculpt,wmix,smooth,interp,shade,mix,v) if name=='courier' else human(name,CAST[name]) if name in CAST else sculpt_animal(name,Sculpt,v,wmix,smooth,mix,shade) if REVISION in ('10','11','12','13') else animal(name)
    rig=make_rig(name,bones);mesh=a.append_mesh(name,rig)
    if name in CAST:human_actions(rig,name)
    elif REVISION in ('10','11','12','13'):actions_animal(rig,name,meta,key_action)
    else:animal_actions(rig,name)
    # UV atlas only for the unique hero paint pass. The sculpt, skin and actions
    # remain byte-equivalent in authored geometry/pose; UV seams split GPU vertices.
    if REVISION in ('12','13') and name=='courier':
        import numpy as np
        bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True);bpy.context.view_layer.objects.active=mesh
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(68),island_margin=.003,area_weight=.15,correct_aspect=True,scale_to_bounds=True)
        bpy.ops.object.mode_set(mode='OBJECT')
        me=mesh.data;me.calc_loop_triangles();uv=me.uv_layers.active.data
        tri=np.array([list(t.vertices) for t in me.loop_triangles],dtype=np.int32)
        tuv=np.array([[list(uv[i].uv) for i in t.loops] for t in me.loop_triangles],dtype=np.float32)
        pos=np.array([(x,z,-y) for x,y,z in a.verts],dtype=np.float32)
        colors=np.array(a.colors,dtype=np.float32)
        mask=np.array([int(v.value) for v in me.attributes['_finish_id'].data],dtype=np.uint8)
        np.savez_compressed('/tmp/khabarwala-v'+REVISION+'-hero-uv.npz',tri=tri,uv=tuv,pos=pos,colors=colors,mask=mask)
        bpy.ops.object.select_all(action='DESELECT')
    rig['asset_role']=name;rig['art_revision']=REVISION;rig['description']='Original hand-defined contour sculptures with smooth skin envelopes and original keyed actions.'
    bpy.context.view_layer.objects.active=rig;rig.select_set(True);mesh.select_set(True)
    bpy.context.scene.frame_set(0)
    out=OUT/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_frame_range=False,export_force_sampling=True,export_reset_pose_bones=True,export_leaf_bone=False,export_texcoords=REVISION in ('12','13') and name=='courier',export_vertex_color='ACTIVE',export_skins=True,export_all_influences=False,export_extras=True,export_attributes=REVISION in ('11','12','13'))
    # Verify GLB structure and record precise asset metadata.
    import struct
    raw=out.read_bytes();chunklen=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+chunklen])
    animations=[x['name'] for x in g.get('animations',[])]
    triangles=sum(g['accessors'][p['indices']]['count']//3 for mesh in g['meshes'] for p in mesh['primitives'])
    if REVISION in ('11','12','13'):meta.update(finishMask={'attribute':'_finish_id','regions':sorted(set(a.finish_ids))},artRevision='0.12' if REVISION=='12' else '0.13' if REVISION=='13' else '0.11')
    if REVISION in ('12','13') and name=='courier':meta.update(uniquePaint={'uv':'TEXCOORD_0','albedo':'courier_albedo_2048.png','finish':'courier_finish_1024.png','finishChannels':['roughness','cavity','height']})
    meta.update(vertices=len(a.verts),triangles=triangles,bones=len(bones),clips=animations,bytes=len(raw))
    assert g.get('skins') and len(animations)>=2,(name,animations)
    print('BUILT',name,meta,flush=True)
    return meta

names=list(CAST)+['dog','cow']
if '--only' in sys.argv:names=sys.argv[sys.argv.index('--only')+1].split(',')
manifest={name:build(name) for name in names}
if len(names)==15:
    (OUT/'manifest.json').write_text(json.dumps({'version':'0.6.0','source':'tools/character-authoring/build_cast_v06.py','assets':manifest},indent=2))
else:
    (OUT/'manifest.partial.json').write_text(json.dumps(manifest,indent=2))
