"""Studio review exact shipped GLBs in authored action poses. Offline visual QA;
separate from the WebGL scene shader and not a gameplay render.
Run blender -b --python tools/character-authoring/render_animals_v13.py --
game/assets/characters/v13/animals media/art-review/v13
"""
import bpy,sys,pathlib,math
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];src=pathlib.Path(args[0]);out=pathlib.Path(args[1]);out.mkdir(parents=True,exist_ok=True)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def mat(name,c):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1);m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.86;return m
def render(role,clip,phase,view,label,size):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.mesh.primitive_plane_add(size=100,location=(0,0,-.005));bpy.context.object.data.materials.append(mat('Warm muted ground',(.37,.42,.37)))
 old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(src/(role+'.glb')));added=set(bpy.data.objects)-old
 rig=next(o for o in added if o.type=='ARMATURE')
 print('Animation tracks',role,[(t.name,t.strips[0].action.name) for t in rig.animation_data.nla_tracks],flush=True)
 rig.animation_data.action=None
 for tr in rig.animation_data.nla_tracks:
  tr.mute=tr.name!=clip
  if tr.name==clip:
   st=tr.strips[0];st.use_animated_time=True
   st.strip_time=st.action.frame_range[0]+phase*(st.action.frame_range[1]-st.action.frame_range[0])
 bpy.context.scene.frame_set(1)
 # side/quarter cameras reveal the body silhouette, natural forward head and feet.
 bpy.ops.object.camera_add(location=view);cam=bpy.context.object
 center=(0,-.11,.52) if role=='dog' else (0,-.26,.77)
 aim(cam,center);cam.data.type='ORTHO';cam.data.ortho_scale=size;bpy.context.scene.camera=cam
 for loc,power,s,c in [((3,-4,6),1600,3.5,(1,.83,.64)),((-4,-2,3),850,4,(.70,.84,1)),((0,4,5),1300,3,(1,.90,.73))]:
  bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object
  o.data.energy=power;o.data.size=s;o.data.color=c;aim(o,center)
 sc=bpy.context.scene;sc.world.color=(.24,.24,.24);sc.render.engine='CYCLES';sc.cycles.samples=36
 sc.cycles.use_denoising=False;sc.render.resolution_x=960;sc.render.resolution_y=650;sc.render.resolution_percentage=100
 sc.view_settings.view_transform='AgX';sc.view_settings.exposure=-.65;sc.render.image_settings.file_format='PNG'
 sc.render.filepath=str((out/('animals_'+role+'_'+label+'.png')).resolve())
 bpy.ops.render.render(write_still=True)
render('dog','Trot',.20,(6,-2.6,2.15),'trot',2.05)
render('cow','Graze',.23,(6,-3.0,2.65),'graze',3.25)
render('cow','Idle',.12,(6,-3.0,2.65),'standing',3.25)
