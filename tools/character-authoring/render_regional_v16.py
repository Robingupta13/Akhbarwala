"""Render imported runtime GLBs in a studio. The generated .blend retains rigs/actions.
Usage: blender -b --python tools/character-authoring/render_cast.py -- <assetdir> <outdir> [main|detail|support]
"""
import bpy,sys,math,pathlib
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];assetdir=pathlib.Path(args[0]).resolve();out=pathlib.Path(args[1]).resolve();out.mkdir(parents=True,exist_ok=True)
mode=args[2] if len(args)>2 else 'main'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
groups={
 'street':[('pink_resident','RESIDENT','Idle',.1),('pink_commuter','COMMUTER','Walk',.2),('pink_student','STUDENT','Walk',.3),('pink_shopper','SHOPPER','Walk',.4),('pink_auto_driver','AUTO DRIVER','Drive',.2),('pink_scooter_rider','SCOOTER RIDER','Drive',.2)],
 'pink':[('pink_chai','CHAI SELLER','Work',0),('pink_kirana','POTTERY MERCHANT','Work',0),('pink_verma','HAVELI RESIDENT','Idle',0),('pink_press','MITHAI SELLER','Work',0),('pink_phool','PAGDI SELLER','Work',0),('pink_florist','BANGLE AUNTY','Work',0)],
 'main':[('courier','POSTAL COURIER','Idle',0),('chai','CHAI SELLER','Work',.32),('kirana','KIRANA SHOPKEEPER','Work',.15),('verma','VERMA UNCLE','Idle',.22),('press','NEWS VENDOR','Work',.22),('phool','FLOWER VENDOR','Work',.42),('florist','MARIGOLD AUNTY','Work',.20)],
 'detail':[('courier','POSTAL COURIER','Idle',.12),('florist','MARIGOLD AUNTY','Work',.24)],
 'support':[('shopper','SHOPPER','Walk',.15),('commuter','COMMUTER','Walk',.6),('resident','RESIDENT','Walk',.39),('student','STUDENT','Walk',.35),('dog','STRAY DOG','Trot',.2),('cow','COW','Walk',.4)]
}
spec=groups[mode];spacing=1.60 if mode in ('pink','street') else 1.55 if mode=='main' else 2.2 if mode=='detail' else 1.72
def point(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def mat(name,col):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*col,1);m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.83;return m
floor_mat=mat('Ivory enamel studio',(.66,.69,.63));ink=mat('Label deep teal',(.034,.105,.115));accent=mat('Marigold accent',(.86,.40,.056))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.033));bpy.context.object.data.materials.append(floor_mat)
sc=bpy.context.scene;sc.render.fps=30
for i,(role,title,clip,phase) in enumerate(spec):
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(assetdir/(role+'.glb')));added=set(bpy.data.objects)-before
 rig=next(o for o in added if o.type=='ARMATURE')
 wrapper=bpy.data.objects.new('Display_'+role,None);bpy.context.collection.objects.link(wrapper)
 for o in added:
  if o.parent is None:o.parent=wrapper
 wrapper.location.x=(i-(len(spec)-1)/2)*spacing
 wrapper.rotation_euler.z=math.radians(125 if role=='camel' else -7 if role!='courier' else -12)
 for tr in rig.animation_data.nla_tracks:
  tr.mute=True
  if tr.name==clip:
   a=tr.strips[0].action
   # evaluate individually, then retain exact frame pose with an NLA strip time offset
   tr.mute=False;rig.animation_data.action=None;tr.strips[0].use_animated_time=True;tr.strips[0].strip_time=a.frame_range[0]+phase*(a.frame_range[1]-a.frame_range[0])
 for o in added:
  if o.type=='MESH':o.data.use_mirror_x=False
 # simple contact pedestal, not part of model
 x=(i-(len(spec)-1)/2)*spacing
 if role in ('cow','dog'):pass
 # labels below characters not world props
 bpy.ops.object.text_add(location=(x,-1.55,.035));t=bpy.context.object;t.name='Label_'+role;t.data.body=title;t.data.align_x='CENTER';t.data.size=.13 if mode=='main' else .14;t.data.extrude=.0005;t.data.materials.append(ink);t.rotation_euler=(math.radians(78),0,0)
sc.frame_set(1)
bpy.ops.object.camera_add(location=(0,-20,4.65 if mode!='detail' else 4.0))
cam=bpy.context.object;point(cam,(0,0,1.08));cam.data.type='ORTHO';cam.data.ortho_scale=spacing*len(spec)+1.45 if mode!='detail' else 4.7;sc.camera=cam
for name,loc,power,size,color in [('Softbox',(-4,-6,7),1400,5,(1,.86,.72)),('Fill',(5,-3,5),950,5,(.73,.87,1)),('Rim',(0,4,6),1800,4,(1,.92,.79))]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;point(o,(0,0,1.05))
sc.world.color=(.27,.27,.27)
sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.use_denoising=False;sc.render.resolution_x=1800 if mode in ('pink','street') else 2500 if mode=='main' else 1800 if mode=='support' else 1400;sc.render.resolution_y=600 if mode in ('pink','street') else 850 if mode=='main' else 720 if mode=='support' else 1050;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.render.image_settings.file_format='PNG'
sc.render.filepath=str(out/({'street':'pink-city-street-cast.png','pink':'pink-city-market-cast.png','main':'01_main_character_lineup.png','detail':'02_courier_and_marigold_detail.png','support':'03_supporting_cast.png'}[mode]))
bpy.ops.render.render(write_still=True)
