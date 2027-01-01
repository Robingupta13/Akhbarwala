"""Original continuous-surface camel sculpt, anatomical blended skin and authored pacing gait.
Run: blender -b -t 4 -P tools/character-authoring/camel_v16.py"""
import bpy,math,pathlib,json
from mathutils import Vector
from math import sin,cos,pi,sqrt
out=pathlib.Path(__file__).resolve().parents[2]/'game/assets/characters/v16'
out.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bones={}
def add(n,a,b,p=None):bones[n]=(Vector(a),Vector(b),p)
add('body',(0,0,1.65),(0,0,2.2))
add('neck1',(0,.53,1.72),(0,.78,2.37),'body')
add('neck2',(0,.78,2.37),(0,1.06,2.96),'neck1')
add('head',(0,1.06,2.96),(0,1.67,2.87),'neck2')
add('tail',(0,-.95,1.79),(0,-1.30,1.23),'body')
for s,k in [(-1,'L'),(1,'R')]:
 add('ear'+k,(s*.22,1.1,3.05),(s*.35,1.04,3.35),'head')
 for y,f in [(.59,'F'),(-.65,'H')]:
  n=f+k;x=s*.32
  add(n,(x,y,1.57),(x,y+(.08 if f=='F' else -.12),.83),'body')
  add(n+'shin',bones[n][1],(x,y,.20),n)
  add(n+'foot',bones[n+'shin'][1],(x,y+.2,.10),n+'shin')
arm=bpy.data.armatures.new('Camel anatomical skeleton');rig=bpy.data.objects.new('Camel',arm);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
 e=arm.edit_bones.new(n);e.head=a;e.tail=b
 if p:e.parent=arm.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
def mat(n,c,r=.76):
 m=bpy.data.materials.new(n);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1);m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=r;return m
coat=mat('Hand painted golden coat',(1,1,1));dark=mat('Soft brown leather hooves',(.16,.075,.034));eye=mat('Glossy warm eye',(.035,.012,.005),.22);white=mat('Eye catchlight',(.99,.83,.60));red=mat('Woven rose saddle',(.63,.037,.075));teal=mat('Indigo turquoise trim',(.025,.30,.36));gold=mat('Marigold braid',(.94,.49,.045));nose=mat('Warm muzzle details',(.16,.062,.031))
sculpt=[];access=[]
def ell(n,pos,sc,m=None,b=None,rot=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=24,location=pos);o=bpy.context.object;o.name=n;o.scale=sc
 if rot:o.rotation_euler=rot
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if m:
  o.data.materials.append(m);vg=o.vertex_groups.new(name=b);vg.add(list(range(len(o.data.vertices))),1,'REPLACE');access.append(o)
 else:sculpt.append(o)
 for p in o.data.polygons:p.use_smooth=True
 return o
def limb(n,a,b,r1,r2,m=None,bone=None):
 a,b=Vector(a),Vector(b);v=b-a;return ell(n,(a+b)/2,(r1,r2,v.length*.63),m,bone,v.to_track_quat('Z','Y').to_euler())
ell('Barrel',(0,-.13,1.71),(.56,1.05,.58));ell('Rounded haunch',(0,-.70,1.73),(.48,.51,.54));ell('Shoulder',(0,.52,1.75),(.48,.54,.56))
ell('Characteristic single hump',(0,-.20,2.26),(.41,.58,.64),rot=(.12,0,0));ell('Hump slope',(0,-.1,2.14),(.48,.69,.49))
limb('Broad neck root',(0,.51,1.74),(0,.76,2.38),.30,.31)
limb('Curved neck taper',(0,.73,2.27),(0,1.06,2.95),.23,.24)
ell('Head cheek',(0,1.24,2.96),(.29,.43,.29));ell('Broad convex muzzle',(0,1.58,2.83),(.26,.35,.195));ell('Chin',(0,1.52,2.74),(.215,.28,.115));ell('Brow',(0,1.36,3.07),(.27,.29,.18))
for s,k in [(-1,'L'),(1,'R')]:
 for y,f in [(.59,'F'),(-.65,'H')]:
  n=f+k;a,b,_=bones[n];c=bones[n+'shin'][1]
  limb('Upper sculpted leg',a,b,.19,.20);ell('Knee',b,(.125,.14,.16));limb('Tapered shin',b,c,.084,.107)
  ell('Ankle',c,(.105,.14,.13))
  for dx in [-.071,.071]:ell('Split padded toe',(s*.32+dx,y+.095,.115),(.085,.22,.115),dark,n+'foot')
 ell('Rounded ear',(s*.32,1.07,3.23),(.11,.15,.20),None,None,(.17,0,-s*.31))
 ell('Eye socket',(s*.25,1.40,3.02),(.059,.10,.11),None)
 ell('Eye',(s*.277,1.415,3.028),(.061,.085,.087),eye,'head')
 ell('Glint',(s*.323,1.440,3.063),(.017,.020,.022),white,'head')
 ell('Nostril',(s*.151,1.861,2.86),(.046,.032,.032),nose,'head')
 limb('Smile fold',(s*.205,1.54,2.752),(s*.211,1.78,2.766),.018,.020,nose,'head')
limb('Tail root',(0,-.96,1.77),(0,-1.25,1.40),.075,.08)
limb('Tail',(0,-1.17,1.52),(0,-1.31,1.21),.056,.06);ell('Tail tuft',(0,-1.32,1.18),(.09,.115,.18),dark,'tail')
# Sculpt scaffold union: one watertight organic mesh, no overlapping component seams.
bpy.ops.object.select_all(action='DESELECT')
for o in sculpt:o.select_set(True)
bpy.context.view_layer.objects.active=sculpt[0];bpy.ops.object.join();skin=bpy.context.object;skin.name='Fused continuous camel sculpt'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
skin.data.remesh_voxel_size=.027;bpy.ops.object.voxel_remesh()
sm=skin.modifiers.new('Sculpt smooth','SMOOTH');sm.factor=.8;sm.iterations=6;bpy.ops.object.modifier_apply(modifier=sm.name)
de=skin.modifiers.new('Game retopology','DECIMATE');de.ratio=.63;bpy.ops.object.modifier_apply(modifier=de.name)
skin.data.materials.append(coat)
attr=skin.data.color_attributes.new(name='CoatPaint',type='BYTE_COLOR',domain='POINT')
node=coat.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name=attr.name;coat.node_tree.links.new(node.outputs['Color'],coat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
for n in bones:skin.vertex_groups.new(name=n)
assignments={n:{} for n in bones};colors=[]
def smooth(t):t=max(0,min(1,t));return t*t*(3-2*t)
def dist(p,a,b):v=b-a;return (p-a-v*max(0,min(1,(p-a).dot(v)/v.length_squared))).length
for v in skin.data.vertices:
 x,y,z=v.co
 belly=smooth((1.8-z)/.53)*smooth((z-.45)/.65);muzzle=smooth((y-1.28)/.49)*smooth((3.15-z)/.34)
 warm=(.68+.11*belly+.10*muzzle,.38+.17*belly+.18*muzzle,.16+.19*belly+.20*muzzle)
 colors.extend((*warm,1))
 if z<1.45 and abs(x)>.13:
  n=('F' if y>0 else 'H')+('L' if x<0 else 'R');w=smooth((1.65-z)/.39);blend=smooth((.99-z)/.31);weights={'body':1-w,n:w*(1-blend),n+'shin':w*blend}
 elif y<-.99 and z<1.79: w=smooth((-y-.94)/.24);weights={'body':1-w,'tail':w}
 elif z>3.12 and abs(x)>.17 and y<1.24:
  n='ear'+('L' if x<0 else 'R');w=smooth((z-3.07)/.19);weights={'head':1-w,n:w}
 elif y>.44 and z>1.73:
  a=smooth((z-1.73)/.52)*smooth((y-.42)/.34);b=smooth((z-2.22)/.52);h=smooth((y-.99)/.35)*smooth((z-2.50)/.32);weights={'body':1-a,'neck1':a*(1-b)*(1-h),'neck2':a*b*(1-h),'head':a*h}
 else:weights={'body':1}
 for n,w in weights.items():
  if w>.0001:assignments[n].setdefault(round(w,2),[]).append(v.index)
for n,weights in assignments.items():
 for w,ids in weights.items():skin.vertex_groups[n].add(ids,w,'REPLACE')
skin.data.color_attributes['CoatPaint'].data.foreach_set('color',colors)
for p in skin.data.polygons:p.use_smooth=True
# Draped cloth surface, sculpted ridges and geometric embroidery instead of saddle spheres.
for s in [-1,1]:
 verts=[];faces=[];N=22;M=18
 for j in range(M+1):
  t=j/M
  for i in range(N+1):
   u=i/N;y=-.77+u*1.26;z=2.33-t*.98+.045*cos(u*pi*2)*sin(t*pi)
   envelope=max([rx*sqrt(max(0,1-((y-cy)/ry)**2-((z-cz)/rz)**2)) for cy,cz,rx,ry,rz in [(-.13,1.71,.56,1.05,.58),(-.70,1.73,.48,.51,.54),(.52,1.75,.48,.54,.56),(-.20,2.26,.41,.58,.64),(-.1,2.14,.48,.69,.49)]])
   x=s*(max(.48,envelope+.065)+.012*(1+cos(u*8*pi))*sin(t*pi))
   verts.append((x,y,z))
 for j in range(M):
  for i in range(N):
   a=j*(N+1)+i;faces.append((a,a+1,a+N+2,a+N+1) if s>0 else (a,a+N+1,a+N+2,a+1))
 mesh=bpy.data.meshes.new('Woven draped cloth');mesh.from_pydata(verts,[],faces);o=bpy.data.objects.new('Embroidered saddle',mesh);bpy.context.collection.objects.link(o);mesh.materials.append(red);mesh.materials.append(teal);mesh.materials.append(gold)
 for i,p in enumerate(mesh.polygons):
  j,k=divmod(i,N);p.material_index=2 if j in (1,15) or k in (1,N-2) else 1 if j in (2,14) or ((k+j)%7==0 and 4<j<12) else 0;p.use_smooth=True
 vg=o.vertex_groups.new(name='body');vg.add(list(range(len(verts))),1,'REPLACE');access.append(o)
 for i in range(9):
  y=-.73+i*.15;ell('Braided tassel',(s*.50,y,1.28),(.048,.048,.11),gold,'body')
# Merge detail meshes into a single weighted object, keeping material slots.
bpy.ops.object.select_all(action='DESELECT')
for o in access:o.select_set(True)
bpy.context.view_layer.objects.active=access[0];bpy.ops.object.join();access=[bpy.context.object];access[0].name='Camel rigged detail and embroidery'
# Bind sculpt and detail meshes.
for o in [skin,*access]:
 o.parent=rig;mod=o.modifiers.new('Skin','ARMATURE');mod.object=rig
# Authored quadruped pacing: stance foot tracks opposite world travel; swing arc has lift.
from mathutils import Matrix,Quaternion
def pose_segment(n,A,B):
 pb=rig.pose.bones[n];a,b,_=bones[n];q=(b-a).rotation_difference(B-A);pb.matrix=Matrix.Translation(A)@q.to_matrix().to_4x4()@pb.bone.matrix_local.to_3x3().to_4x4();bpy.context.view_layer.update()
for clip in ['Idle','Walk','Look']:
 rig.animation_data_create();act=bpy.data.actions.new(clip);rig.animation_data.action=act
 for f in range(1,62,3):
  t=(f-1)/60;theta=t*2*pi
  for p in rig.pose.bones:p.rotation_mode='QUATERNION';p.location=(0,0,0);p.rotation_quaternion=(1,0,0,0)
  rig.pose.bones['neck1'].rotation_quaternion=Quaternion((1,0,0),.027*sin(theta));rig.pose.bones['neck2'].rotation_quaternion=Quaternion((1,0,0),.042*sin(theta+.8));rig.pose.bones['head'].rotation_quaternion=Quaternion((0,1,0),(.22 if clip=='Look' else .055)*sin(theta));rig.pose.bones['tail'].rotation_quaternion=Quaternion((0,1,0),.24*sin(theta*2))
  for k,s in [('L',-1),('R',1)]:
   rig.pose.bones['ear'+k].rotation_quaternion=Quaternion((0,1,0),.12*sin(theta*2+s))
   if clip!='Walk':continue
   for end,y in [('F',.59),('H',-.65)]:
    n=end+k;A,K,_=bones[n];_,F,_=bones[n+'shin'];l1=(K-A).length;l2=(F-K).length
    p=(t+(0 if k=='L' else .5)+(0 if end=='F' else .09))%1
    if p<.60:q=p/.60;offset=.43-.86*q;lift=0
    else:q=(p-.60)/.40;offset=-.43+.86*(q*q*(3-2*q));lift=.24*sin(pi*q)
    target=Vector((A.x,y+offset,.20+lift));v=target-A;d=min(v.length,l1+l2-.009);u=v.normalized();target=A+u*d;a=(l1*l1-l2*l2+d*d)/(2*d);h=sqrt(max(0,l1*l1-a*a));perp=Vector((0,-u.z,u.y));joint=A+u*a+perp*h*(1 if end=='F' else -1)
    pose_segment(n,A,joint);pose_segment(n+'shin',joint,target);pose_segment(n+'foot',target,target+(bones[n+'foot'][1]-bones[n+'foot'][0]))
  for p in rig.pose.bones:
   p.keyframe_insert(data_path='location',frame=f,group=p.name);p.keyframe_insert(data_path='rotation_quaternion',frame=f,group=p.name)
 tr=rig.animation_data.nla_tracks.new();tr.name=clip;tr.strips.new(clip,1,act);rig.animation_data.action=None
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for o in [skin,*access]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(out/'camel.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS')
meta={'role':'camel','style':'Continuous fused sculpt, blended anatomical skin, draped embroidered saddle, authored grounded pacing','clips':['Idle','Walk','Look'],'worldScale':.78,'stride':{'Walk':1.43},'headY':3.44,'revision':'0.16','sculptVertices':len(skin.data.vertices),'bones':len(bones),'bytes':(out/'camel.glb').stat().st_size}
(out/'camel-meta.json').write_text(json.dumps(meta,indent=2)+'\n')
