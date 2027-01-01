"""Build new v13 animals with original DCC utilities + v13 anatomical contours.
Run: blender -b --python tools/character-authoring/build_animals_v13.py --
     game/assets/characters/v13/animals
"""
import bpy,sys,json,pathlib,struct
HERE=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from animal_v13 import sculpt_animal_v13, actions_animal_v13
from animal_skin_shell_v13 import unify_animal_skin

# Reuse geometry/rig export functions only. No v10 animal geometry/actions run.
source=HERE/'build_cast_v06.py'; scope={'__name__':'v13_dcc_utilities','__file__':str(source)}
exec(compile(source.read_text().split('\nnames=list(CAST)')[0],str(source),'exec'),scope)
scope['REVISION']='11' # enables the shared _finish_id export path only
out=pathlib.Path(sys.argv[sys.argv.index('--')+1]).resolve();out.mkdir(parents=True,exist_ok=True)
manifest={}
for name in ('dog','cow'):
    scope['clear']();bpy.context.scene.render.fps=30
    a,bones,meta=sculpt_animal_v13(name,*(scope[k] for k in ('Sculpt','v','wmix','smooth','mix','shade')))
    meta['skinShell']=unify_animal_skin(a,name)
    rig=scope['make_rig'](name,bones);mesh=a.append_mesh(name,rig)
    actions_animal_v13(rig,name,meta,scope['key_action'])
    rig['asset_role']=name;rig['art_revision']='13'
    rig['description']='Original Indian animal contours, semantic finish masks, articulated joints and authored action clips.'
    bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=rig
    rig.select_set(True);mesh.select_set(True);bpy.context.scene.frame_set(0)
    dest=out/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,export_animations=True,
       export_animation_mode='NLA_TRACKS',export_frame_range=False,export_force_sampling=True,
       export_reset_pose_bones=True,export_leaf_bone=False,export_texcoords=False,export_vertex_color='ACTIVE',
       export_skins=True,export_all_influences=False,export_extras=True,export_attributes=True)
    raw=dest.read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n])
    tris=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
    meta.update(vertices=len(a.verts),triangles=tris,bones=len(bones),clips=[x['name'] for x in g['animations']],bytes=len(raw),
        finishMask={'attribute':'_finish_id','regions':sorted(set(a.finish_ids))},artRevision='0.13',source='tools/character-authoring/animal_v13.py')
    assert g['skins'] and len(g['animations'])>=5
    manifest[name]=meta
    print('BUILT',name,meta,flush=True)
(out/'manifest.partial.json').write_text(json.dumps(manifest,indent=2)+'\n')
