# Diagnostic offline render. Camera, curve, geometry and poses are exported from the game.
import bpy, sys
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.import_scene.gltf(filepath=args[0])
sc=bpy.context.scene
sc.camera=next(o for o in sc.objects if o.type=='CAMERA')
sc.camera.data.sensor_fit='VERTICAL'
# The GLTF importer preserves the vertical FOV.
sc.world.use_nodes=True
bg=sc.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.43,.72,.98,1);bg.inputs[1].default_value=.50
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for name,loc,energy,col in [('Sun',(-10,-12,18),2.2,(1,.91,.79)),('Sky fill',(10,18,12),.8,(.70,.85,1))]:
 bpy.ops.object.light_add(type='SUN',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.color=col;point(o,(0,0,0))
sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.render.resolution_x=540;sc.render.resolution_y=1168;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.render.image_settings.file_format='PNG';sc.render.filepath=args[1]
bpy.ops.render.render(write_still=True)
