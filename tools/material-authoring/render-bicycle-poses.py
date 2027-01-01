import bpy,math,sys
from pathlib import Path
# blender -b -t 8 -P tools/material-authoring/render-bicycle-poses.py -- /tmp/bike_v13_poses.glb media/art-review/v13/bicycle_contact_poses.jpg
args=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
source=args[0] if args else "/tmp/bike_v13_poses.glb"
output=args[1] if len(args)>1 else "media/art-review/v13/bicycle_contact_poses.jpg"
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=source)
# Reuse the actual v13 UV paint and finish data (studio lighting, not gameplay).
paint=Path('game/assets/characters/v13/hero')
mat=bpy.data.materials.new('V13 unique courier paint');mat.use_nodes=True
n=mat.node_tree.nodes;l=mat.node_tree.links;bs=n.get('Principled BSDF')
base=n.new('ShaderNodeTexImage');base.image=bpy.data.images.load(str((paint/'courier_albedo_2048.png').resolve()))
f=n.new('ShaderNodeTexImage');f.image=bpy.data.images.load(str((paint/'courier_finish_1024.png').resolve()));f.image.colorspace_settings.name='Non-Color'
split=n.new('ShaderNodeSeparateColor');l.new(f.outputs['Color'],split.inputs['Color']);l.new(base.outputs['Color'],bs.inputs['Base Color']);l.new(split.outputs['Red'],bs.inputs['Roughness'])
bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.23;bump.inputs['Distance'].default_value=.012;l.new(split.outputs['Blue'],bump.inputs['Height']);l.new(bump.outputs['Normal'],bs.inputs['Normal'])
for o in bpy.context.scene.objects:
 if o.type=='MESH' and ' Hero' in o.name and o.data.uv_layers:
  o.data.materials.clear();o.data.materials.append(mat)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
sc=bpy.context.scene
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.03));floor=bpy.context.object;m=bpy.data.materials.new('floor');m.diffuse_color=(.22,.28,.28,1);floor.data.materials.append(m)
# Front three-quarter shows grip and crouch, two side turns.
bpy.ops.object.camera_add(location=(6.6,-10.0,5.2));cam=bpy.context.object;aim(cam,(0,0,1.05));cam.data.type='ORTHO';cam.data.ortho_scale=9.2;sc.camera=cam
for loc,power,size,c in [((-3,-5,6),1300,4.5,(1,.86,.65)),((5,-1,5),900,4,(.72,.87,1)),((0,5,6),1200,3,(1,.9,.78))]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=c;aim(o,(0,0,1))
sc.world.color=(.2,.2,.2);sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.render.resolution_x=1280;sc.render.resolution_y=640;sc.render.resolution_percentage=100;sc.view_settings.view_transform='AgX';sc.render.image_settings.file_format='JPEG';sc.render.filepath=str(Path(output).resolve());bpy.ops.render.render(write_still=True)
