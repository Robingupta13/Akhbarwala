"""Unify intersecting sculpted body/neck/leg/tail skin contours to remove
visible modular joins; retain head, movable jaw/ears, eyes, claws and hooves.
Reproject original paint and anatomical bone envelopes onto the new surface.
"""
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from collections import defaultdict

def unify_animal_skin(a,role):
    # All connected major fur/hide contours, excluding discrete facial details,
    # eye gloss, horn keratin, claws and rigid hooves. No old model input.
    allowed={'body','neck','tail','tail_tip'}|{prefix+q for prefix in ('upper_','lower_','foot_') for q in ('FL','FR','HL','HR')}
    can=[a.finish_ids[i]=='hair' and set(w)<=allowed for i,w in enumerate(a.weights)]
    shell=[f for f in a.faces if all(can[i] for i in f)]
    other=[f for f in a.faces if not all(can[i] for i in f)]
    shellindices=sorted({i for f in shell for i in f});orig={i:j for j,i in enumerate(shellindices)}
    vertices=[a.verts[i] for i in shellindices]
    faces=[tuple(orig[i] for i in f) for f in shell]
    me=bpy.data.meshes.new('v13_skin_source');me.from_pydata(vertices,[],faces);me.update();me.calc_loop_triangles()
    tris=[tuple(t.vertices) for t in me.loop_triangles];v=[Vector(p) for p in vertices]
    bvh=BVHTree.FromPolygons(v,tris,all_triangles=True)
    ob=bpy.data.objects.new('v13_skin_shell_temp',me);bpy.context.collection.objects.link(ob)
    bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
    # Native Voxel Remesh closes overlaps into an anatomical connected shell.
    me.remesh_voxel_size=.014 if role=='dog' else .022
    me.remesh_voxel_adaptivity=0.
    bpy.ops.object.voxel_remesh()
    mod=ob.modifiers.new('Gentle anatomical smooth','SMOOTH');mod.factor=.58;mod.iterations=4
    bpy.ops.object.modifier_apply(modifier=mod.name)
    ob.data.calc_loop_triangles();triangle_count=len(ob.data.loop_triangles)
    if triangle_count>19000:
        mod=ob.modifiers.new('Runtime skin shell budget','DECIMATE');mod.ratio=19000/triangle_count
        bpy.ops.object.modifier_apply(modifier=mod.name)
    new_v=[x.co.copy() for x in ob.data.vertices]
    new_f=[tuple(x.vertices) for x in ob.data.polygons]

    def weights3(p, x,y,z):
        v0=y-x;v1=z-x;v2=p-x
        a0=v0.dot(v0);b0=v0.dot(v1);c0=v1.dot(v1);d=v2.dot(v0);e=v2.dot(v1)
        den=a0*c0-b0*b0
        if abs(den)<1e-14:return (1.,0.,0.)
        b=(c0*d-b0*e)/den;c=(a0*e-b0*d)/den
        w=[max(0.,1-b-c),max(0.,b),max(0.,c)];s=sum(w);return tuple(t/s for t in w)
    new_c=[];new_w=[];max_error=0.
    for p in new_v:
        nearest,normal,t,dist=bvh.find_nearest(p)
        if t is None:raise RuntimeError('Could not reproject animal skin vertex')
        max_error=max(max_error,dist)
        tri=tris[t];ww=weights3(nearest,*[v[i] for i in tri]);ids=[shellindices[i] for i in tri]
        new_c.append(tuple(sum(a.colors[i][c]*k for i,k in zip(ids,ww)) for c in range(4)))
        w=defaultdict(float)
        for i,k in zip(ids,ww):
            for bone, val in a.weights[i].items():w[bone]+=k*val
        new_w.append(dict(w))
    # Gentle envelope interpolation across former boundaries. This is essential
    # at the moving neck base and limb insertion; no discontinuous weights.
    adjacent=[set() for _ in new_v]
    for face in new_f:
        for j,i in enumerate(face):
            k=face[(j+1)%len(face)];adjacent[i].add(k);adjacent[k].add(i)
    for _ in range(3):
        nextw=[]
        for i,w0 in enumerate(new_w):
            v0=defaultdict(float,{k:v*.60 for k,v in w0.items()})
            nei=adjacent[i]
            if not nei:nextw.append(w0);continue
            for j in nei:
                for key,val in new_w[j].items():v0[key]+=.40*val/len(nei)
            top=sorted(v0.items(),key=lambda kv:kv[1],reverse=True)[:4]
            total=sum(v for k,v in top);nextw.append({k:v/total for k,v in top if v>1e-6})
        new_w=nextw
    # Reassemble unified shell plus originally sculpted facial/hoof/horn parts.
    offset=len(new_v);used=sorted({i for f in other for i in f});mp={i:offset+j for j,i in enumerate(used)}
    a.verts=[tuple(p) for p in new_v]+[a.verts[i] for i in used]
    a.faces=new_f+[tuple(mp[i] for i in f) for f in other]
    a.colors=new_c+[a.colors[i] for i in used];a.weights=new_w+[a.weights[i] for i in used]
    a.finish_ids=['hair']*offset+[a.finish_ids[i] for i in used]
    bpy.data.objects.remove(ob,do_unlink=True)
    return {'method':'voxel-unioned anatomical body/neck/limbs; closest-triangle paint and bone weights; 3-pass envelope blend','vertices':len(new_v),'inputVertices':len(shellindices),'maxReprojectionMetres':round(max_error,5)}
