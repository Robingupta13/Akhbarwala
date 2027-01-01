import bpy,sys,math,pathlib
from mathutils import Vector
src=pathlib.Path(sys.argv[sys.argv.index('--')+1]);out=sys.argv[sys.argv.index('--')+2]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(src/'courier.glb'))
# Exact authored PNGs on the actual exported UVs. Blender studio, not live game.
for o in bpy.context.scene.objects:
 if o.type!='MESH':continue
 mat=bpy.data.materials.new('V12 unique authored courier paint');mat.use_nodes=True
 n=mat.node_tree.nodes;l=mat.node_tree.links;bs=n.get('Principled BSDF')
 base=n.new('ShaderNodeTexImage');base.image=bpy.data.images.load(str(src/'courier_albedo_2048.png'))
 f=n.new('ShaderNodeTexImage');f.image=bpy.data.images.load(str(src/'courier_finish_1024.png'));f.image.colorspace_settings.name='Non-Color'
 split=n.new('ShaderNodeSeparateColor');l.new(f.outputs['Color'],split.inputs['Color'])
 l.new(base.outputs['Color'],bs.inputs['Base Color']);l.new(split.outputs['Red'],bs.inputs['Roughness'])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.23;bump.inputs['Distance'].default_value=.012;l.new(split.outputs['Blue'],bump.inputs['Height']);l.new(bump.outputs['Normal'],bs.inputs['Normal'])
 o.data.materials.clear();o.data.materials.append(mat)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
for t in rig.animation_data.nla_tracks:t.mute=t.name!='Idle'
sc=bpy.context.scene;sc.frame_set(1)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.015));floor=bpy.context.object;mat=bpy.data.materials.new('Studio floor');mat.diffuse_color=(.22,.30,.31,1);floor.data.materials.append(mat)
bpy.ops.object.camera_add(location=(3.0,-7.0,3.0));cam=bpy.context.object;aim(cam,(0,0,1.28));cam.data.type='ORTHO';cam.data.ortho_scale=3.0;sc.camera=cam
for loc,power,size,c in [((-3,-4,6),960,4.5,(1,.84,.66)),((4,-2,4),550,4,(.65,.83,1)),((0,4,5),1000,3,(.94,.92,.79))]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=c;aim(o,(0,0,1.3))
sc.world.color=(.16,.16,.16);sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False
sc.render.resolution_x=840;sc.render.resolution_y=980;sc.render.resolution_percentage=100;sc.view_settings.view_transform='AgX';sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=92;sc.render.filepath=out;bpy.ops.render.render(write_still=True)
