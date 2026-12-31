"""Make an editable Blender master of the exact exported game rigs.
blender -b --python tools/character-authoring/make_master.py -- <asset directory> <output.blend>
"""
import bpy, sys, pathlib, json
args=sys.argv[sys.argv.index('--')+1:]
assetdir=pathlib.Path(args[0]).resolve()
out=pathlib.Path(args[1]).resolve()
out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.fps=30
for i,role in enumerate(json.loads((assetdir/'manifest.json').read_text())['assets']):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(assetdir/(role+'.glb')))
    added=set(bpy.data.objects)-before
    col=bpy.data.collections.new(role)
    scene.collection.children.link(col)
    for ob in added:
        for old in list(ob.users_collection):
            old.objects.unlink(ob)
        col.objects.link(ob)
        if ob.parent is None:
            ob.location.x=(i%5-2)*2.5
            ob.location.y=(i//5-1)*3
        if ob.type=='ARMATURE' and ob.animation_data:
            ob.animation_data.action=None
            for track in ob.animation_data.nla_tracks:
                track.mute=True
scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.type='SOLID'
        area.spaces.active.shading.color_type='VERTEX'
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
print('Saved master',out)
