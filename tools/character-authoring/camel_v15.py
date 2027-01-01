"""Original stylized one-hump camel. Blender background export with weighted mesh and named clips."""
import bpy, math, pathlib, json
from mathutils import Vector
out=pathlib.Path(__file__).resolve().parents[2]/'game/assets/characters/v15'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
arm=bpy.data.armatures.new('Camel skeleton');rig=bpy.data.objects.new('Camel rig',arm);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
def bone(n,a,b,parent=None):
 x=arm.edit_bones.new(n);x.head=a;x.tail=b
 if parent:x.parent=arm.edit_bones[parent]
bone('body',(0,0,1.55),(0,0,2.1))
bone('neck',(0,.58,1.72),(0,1.02,2.87),'body');bone('head',(0,1.02,2.87),(0,1.55,2.92),'neck');bone('tail',(0,-.90,1.77),(0,-1.26,1.13),'body')
for x,side in [(-.28,'L'),(.28,'R')]:
 for y,end in [(.56,'F'),(-.60,'H')]:
  bone(end+side,(x,y,1.55),(x,y,.73),'body');bone(end+side+'_shin',(x,y,.73),(x,y,.12),end+side)
bpy.ops.object.mode_set(mode='OBJECT')
def mat(n,c):
 m=bpy.data.materials.new(n);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.78;return m
sand=mat('Golden camel coat',(.62,.32,.12));warm=mat('Warm muzzle',(.82,.53,.28));dark=mat('Dark hooves',(.19,.12,.075));eye=mat('Eye',(.026,.013,.008));white=mat('Eye highlight',(.96,.89,.69));red=mat('Crimson woven saddle',(.64,.035,.07));teal=mat('Turquoise woven trim',(.018,.44,.43));gold=mat('Marigold tassels',(.94,.52,.04));cream=mat('Pale muzzle',(.85,.64,.42))
parts=[]
def ell(name,loc,scale,m,b='body',rotation=(0,0,0)):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.rotation_euler=rotation;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 vg=o.vertex_groups.new(name=b);vg.add(list(range(len(o.data.vertices))),1,'REPLACE');parts.append(o);return o
def limb(n,A,B,r1,r2,m,b):
 a,bp=Vector(A),Vector(B);v=bp-a;o=ell(n,(a+bp)/2,(r1,r2,v.length*.59),m,b);o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
ell('Rounded barrel',(0,-.13,1.65),(.51,.98,.53),sand)
ell('Distinct single hump',(0,-.22,2.13),(.42,.56,.66),sand,rotation=(.12,0,0))
ell('Chest',(0,.56,1.73),(.42,.47,.49),sand)
limb('Long curved neck lower',(0,.53,1.74),(0,.89,2.46),.29,.30,sand,'neck')
limb('Long curved neck upper',(0,.87,2.35),(0,1.13,2.93),.22,.25,sand,'neck')
ell('Head',(0,1.25,2.94),(.28,.46,.28),sand,'head')
ell('Broad smiling muzzle',(0,1.57,2.82),(.24,.32,.19),warm,'head')
ell('Lower lip',(0,1.59,2.74),(.21,.25,.10),cream,'head')
for s in [-1,1]:
 ell('Ear',(s*.255,1.08,3.19),(.09,.16,.17),sand,'head',(.25,0,s*.45))
 ell('Friendly eye',(s*.246,1.36,3.00),(.071,.095,.096),dark,'head')
 ell('Pupil',(s*.286,1.39,3.00),(.047,.055,.065),eye,'head')
 ell('Eye highlight',(s*.321,1.416,3.034),(.015,.018,.022),white,'head')
 ell('Nostril',(s*.15,1.83,2.86),(.045,.042,.035),dark,'head')
 for y,e in [(.56,'F'),(-.60,'H')]:
  b=e+('L' if s<0 else 'R');x=s*.28
  limb('Upper leg',(x,y,1.62),(x,y,.74),.19,.20,sand,b)
  ell('Knee',(x,y,.75),(.13,.15,.17),warm,b+'_shin')
  limb('Lower leg',(x,y,.76),(x,y,.14),.085,.105,sand,b+'_shin')
  ell('Padded foot',(x,y+.065,.12),(.14,.24,.12),dark,b+'_shin')
limb('Tail',(0,-.88,1.74),(0,-1.22,1.18),.067,.065,sand,'tail');ell('Tail tuft',(0,-1.24,1.13),(.105,.11,.19),dark,'tail')
# Decorative Rajasthan-inspired saddle blankets, only on back/body.
for s in [-1,1]:
 ell('Saddle blanket',(s*.38,-.24,1.80),(.16,.47,.48),red)
 for i in range(4):
  ell('Saddle turquoise trim',(s*.515,-.59+i*.23,1.55),(.045,.085,.10),teal)
  ell('Marigold tassel',(s*.52,-.59+i*.23,1.43),(.047,.055,.09),gold)
# One mesh with weighted joints, multiple original materials.
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();mesh=bpy.context.object;mesh.name='Camel painted skin';mesh.parent=rig;mod=mesh.modifiers.new('Skin','ARMATURE');mod.object=rig
# Independent, gentle ear/head/neck/tail idle and restrained four-leg walk.
for clip,walk in [('Idle',False),('Walk',True)]:
 rig.animation_data_create();act=bpy.data.actions.new(clip);rig.animation_data.action=act
 for f in range(1,61,5):
  t=(f-1)/60*math.tau
  for p in rig.pose.bones:
   p.rotation_mode='XYZ';p.rotation_euler=(0,0,0)
   if p.name=='neck':p.rotation_euler.x=.035*math.sin(t)
   if p.name=='head':p.rotation_euler.z=.055*math.sin(t+.5)
   if p.name=='tail':p.rotation_euler.y=.18*math.sin(t*2)
   if walk and len(p.name)==2 and p.name[0] in 'FH':p.rotation_euler.x=.36*math.sin(t+(0 if p.name in ['FL','HL'] else math.pi)+(0 if p.name[0]=='F' else .7))
   if walk and p.name.endswith('_shin'):p.rotation_euler.x=.22*max(0,math.sin(t+(0 if 'L' in p.name else math.pi)))
   p.keyframe_insert(data_path='rotation_euler',frame=f,group=p.name)
 tr=rig.animation_data.nla_tracks.new();tr.name=clip;tr.strips.new(clip,1,act);rig.animation_data.action=None
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);mesh.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(out/'camel.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS')
p=out/'manifest.partial.json';m=json.loads(p.read_text());m['camel']={'role':'camel','style':'Original stylized one-hump camel with decorative saddle and weighted joints','clips':['Idle','Walk'],'worldScale':.86,'stride':{'Walk':1.2},'headY':3.35,'revision':'0.15','bytes':(out/'camel.glb').stat().st_size};p.write_text(json.dumps(m,indent=2)+'\n')
