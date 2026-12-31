import bpy, math, sys
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
args=sys.argv[sys.argv.index('--')+1:]
if len(args)!=2: raise ValueError('Pass input GLB and output PNG after --')
bpy.ops.import_scene.gltf(filepath=args[0])
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.025))
floor=bpy.context.object;mat=bpy.data.materials.new('Warm studio');mat.diffuse_color=(.68,.74,.77,1);floor.data.materials.append(mat)
def point(obj,target): obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-23,13.5))
cam=bpy.context.object;point(cam,(0,0,1.0));cam.data.type='ORTHO';cam.data.ortho_scale=19.5;bpy.context.scene.camera=cam
for name,location,power,size,color in [('Key',(-8,-8,13),2700,9,(1,.89,.76)),('Fill',(6,-4,9),1800,8,(.73,.86,1)),('Rim',(2,8,10),2400,8,(1,.93,.80))]:
 bpy.ops.object.light_add(type='AREA',location=location);light=bpy.context.object;light.data.energy=power;light.data.shape='DISK';light.data.size=size;light.data.color=color;point(light,(0,0,1))
ink=bpy.data.materials.new('Label ink');ink.diffuse_color=(.05,.13,.15,1)
def label(text,x,y,z,size):
 bpy.ops.object.text_add(location=(x,y,z));t=bpy.context.object;t.data.body=text;t.data.align_x='CENTER';t.data.size=size;t.data.extrude=.001;t.rotation_euler=cam.rotation_euler;t.data.materials.append(ink)
for x,name in zip([-7.45]+[-4.8+i*2.45 for i in range(6)],['COURIER','CHAI SELLER','KIRANA','RESIDENT','NEWS VENDOR','FLORIST','MARIGOLD SELLER']):label(name,x,4.15,2.85,.235)
for x,name in zip([(i-1.5)*4.0 for i in range(4)],['AUTO-RICKSHAW','SCOOTER','STRAY DOG','COW']):label(name,x,-4.1,.03,.30)
sc=bpy.context.scene;sc.world.color=(.32,.32,.32);sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.render.resolution_x=1800;sc.render.resolution_y=930;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.filepath=args[1];sc.view_settings.view_transform='AgX'
bpy.ops.render.render(write_still=True)
