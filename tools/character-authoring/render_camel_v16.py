"""QA contact sheet from the actual exported GLB (not concept art)."""
import bpy,math,pathlib
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def point(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for i,phase in enumerate([0,.23,.52]):
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(root/'game/assets/characters/v16/camel.glb'));added=set(bpy.data.objects)-before
 rig=next(o for o in added if o.type=='ARMATURE');wrap=bpy.data.objects.new('Camel pose '+str(i),None);bpy.context.collection.objects.link(wrap)
 for o in added:
  if o.parent is None:o.parent=wrap
 wrap.location.x=(i-1)*3.7;wrap.rotation_euler.z=math.radians(110)
 for tr in rig.animation_data.nla_tracks:
  tr.mute=tr.name!='Walk'
  if tr.name=='Walk':
   strip=tr.strips[0];strip.use_animated_time=True;strip.strip_time=strip.action.frame_range[0]+phase*(strip.action.frame_range[1]-strip.action.frame_range[0])
 rig.animation_data.action=None
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.025));floor=bpy.context.object;m=bpy.data.materials.new('Rose studio');m.diffuse_color=(.65,.46,.44,1);floor.data.materials.append(m)
sc=bpy.context.scene;sc.frame_set(1);sc.world.color=(.35,.35,.35)
bpy.ops.object.camera_add(location=(0,-17,5.0));cam=bpy.context.object;point(cam,(0,0,1.6));cam.data.type='ORTHO';cam.data.ortho_scale=11.4;sc.camera=cam
for pos,e,col in [((-6,-6,9),1800,(1,.83,.67)),((5,-4,6),1100,(.77,.85,1)),((1,5,8),1900,(1,.85,.69))]:
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=e;o.data.shape='DISK';o.data.size=6;o.data.color=col;point(o,(0,0,1.5))
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.render.resolution_x=1350;sc.render.resolution_y=560;sc.render.resolution_percentage=100;sc.view_settings.view_transform='AgX'
out=root/'docs/iterations/v16/camel-runtime-gait.png';out.parent.mkdir(exist_ok=True);sc.render.filepath=str(out);bpy.ops.render.render(write_still=True)
