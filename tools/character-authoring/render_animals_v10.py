"""Render exact shipped GLBs, not a concept illustration. Blender 4.3."""
import bpy,sys,math,pathlib
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];src=pathlib.Path(args[0]);out=pathlib.Path(args[1])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def mat(name,c):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1);return m
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.015));bpy.context.object.data.materials.append(mat('Pale warm stage',(.55,.62,.57)))
for name,x,zrot,phase,clip in [('dog',-1.35,-29,.15,'Trot'),('cow',.85,-28,.41,'Walk')]:
 old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(src/(name+'.glb')));added=set(bpy.data.objects)-old
 rig=next(o for o in added if o.type=='ARMATURE')
 for o in added:
  if o.parent is None:o.location.x=x;o.rotation_euler.z=math.radians(zrot)
 if rig.parent:rig.rotation_euler.z=math.radians(zrot)
 if rig.animation_data:
  for tr in rig.animation_data.nla_tracks:
   tr.mute=tr.name!=clip
   if not tr.mute:
    st=tr.strips[0];st.use_animated_time=True;st.strip_time=st.action.frame_range[0]+phase*(st.action.frame_range[1]-st.action.frame_range[0])
bpy.context.scene.frame_set(1)
bpy.ops.object.camera_add(location=(3.5,-8.8,3.3));cam=bpy.context.object;aim(cam,(0,0,.88));cam.data.type='ORTHO';cam.data.ortho_scale=4.8;bpy.context.scene.camera=cam
for loc,power,size,c in [((-3,-4,6),1100,4.5,(1,.88,.71)),((4,-1,4),850,4,(.72,.87,1)),((0,4,5),1200,3,(1,.92,.79))]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=c;aim(o,(0,0,.8))
sc=bpy.context.scene;sc.world.color=(.25,.25,.25);sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False
sc.render.resolution_x=900;sc.render.resolution_y=540;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out.resolve());bpy.ops.render.render(write_still=True)
