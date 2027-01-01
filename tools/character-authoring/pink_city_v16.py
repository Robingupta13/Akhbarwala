"""Versioned regional cast: preserve original skin/animation, recolor garments,
author distinct headwear, and explicitly cover all human roles."""
import pink_city_v15 as v
import numpy as np,json
from pathlib import Path
OUT=v.ASSETS/'v16';OUT.mkdir(exist_ok=True)
base=json.loads((v.ASSETS/'v05/manifest.json').read_text())['assets']
palette={
 'chai':((.86,.18,.03),(.99,.74,.08),(.95,.72,.41)),
 'kirana':((.035,.19,.65),(.02,.62,.74),(.12,.42,.73)),
 'verma':((.72,.045,.13),(.99,.66,.09),(.94,.82,.52)),
 'press':((.89,.28,.02),(.96,.65,.06),(.72,.19,.12)),
 'phool':((.75,.045,.34),(.98,.66,.09),(.15,.47,.38)),
 'florist':((.73,.035,.23),(.99,.51,.05),(.88,.13,.29)),
 'resident':((.79,.20,.05),(.97,.71,.11),(.85,.61,.31)),
 'commuter':((.22,.12,.57),(.86,.37,.17),(.48,.27,.76)),
 'student':((.08,.53,.59),(.95,.68,.09),(.10,.64,.56)),
 'shopper':((.79,.05,.27),(.96,.67,.15),(.91,.23,.43)),
 'auto_driver':((.72,.13,.04),(.96,.59,.09),(.88,.60,.29)),
 'scooter_rider':((.13,.39,.52),(.85,.44,.05),(.33,.50,.62))}
# Existing women retain sari silhouette; recolor with pink-city textile palette.
no_turban={'florist','resident','student','scooter_rider'}
meta={}
for role,(c1,c2,cloth) in palette.items():
 j,b=v.unpack(v.ASSETS/'v05'/f'{role}.glb');pr=j['meshes'][0]['primitives'][0];p=v.arr(j,b,pr['attributes']['POSITION']).copy();c=v.arr(j,b,pr['attributes']['COLOR_0']).copy()
 y=p[:,1];l=c.mean(1);skin=(c[:,0]>c[:,1]*1.24)&(c[:,1]>c[:,2]*1.15)&(c[:,0]>.18)&(c[:,1]>.08)
 # Preserve skin, face, hands and footwear. Distinct cloth palette plus block-print motifs.
 w=v.smooth((y-.16)/.22)*(1-v.smooth((y-1.28)/.18))*(~skin)*.91
 motif=(np.sin(p[:,0]*44)*np.sin(y*39)>.68)*.14
 desired=np.asarray(cloth)[None,:]*(.47+np.clip(l,0,1)[:,None]*.85)
 desired=desired*(1-motif[:,None])+np.asarray(c2)[None,:]*motif[:,None]
 c=c*(1-w[:,None])+desired*w[:,None];v.write_arr(j,b,pr['attributes']['COLOR_0'],c)
 top=float(p[:,1].max())
 if role not in no_turban:top=v.accessory(j,b,top-(.27 if role=='press' else .14),[c1,c2],role)
 name='pink_'+role;dest=OUT/(name+'.glb');j['asset']['generator']='Khabarwala v16 Rajasthan original regional wardrobe';v.save(j,b,dest)
 info=dict(base[role]);info.update(role=name,sourceRole=role,headY=top,artRevision='0.16',revision='0.16',style='Rajasthani block-print wardrobe and '+('wrapped pagdi' if role not in no_turban else 'role-specific traditional clothing'),bytes=dest.stat().st_size)
 meta[name]=info
(OUT/'regional-meta.json').write_text(json.dumps(meta,indent=2)+'\n')
print('Regional assets:',len(meta))
