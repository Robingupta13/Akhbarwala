"""Unique original courier base paint and packed finish, aligned to exported UVs.
Artist-directed painted forms and discrete material regions, not external art.
Usage: python bake_hero_paint.py /tmp/khabarwala-v12-hero-uv.npz game/assets/characters/v12
"""
import pathlib,sys,json
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
src=np.load(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
RES=2048
tri=src['tri'];uv=src['uv'];pos=src['pos'];base=src['colors'][:,:3];masks=src['mask']
rgb=np.zeros((RES,RES,3),np.float32);finish=np.zeros((RES,RES,3),np.float32);coverage=np.zeros((RES,RES),bool)
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def gauss(x,y,cx,cy,sx,sy):return np.exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)
def art(p,c,k):
 x,y,z=np.moveaxis(p,-1,0);facing=smooth(-.09,.16,z);back=1-facing
 cloth=k==2;skin=k==3;rubber=k==7;hair=k==13;gloss=k==8;metal=k==6;ceramic=k==12;paint=k==5
 # Broad, asymmetrical painterly tonal masses, built from hand-placed regions.
 # They follow the original sculpt in rest space and remain attached to the UV map.
 shoulder=gauss(np.abs(x),y,.23,1.55,.22,.17)
 waist=gauss(x,y,0,1.12,.48,.11)
 side=smooth(.13,.29,np.abs(x));crease=gauss(np.abs(x),y,.21,1.31,.075,.29)
 sleeve=gauss(np.abs(x),y,.36,1.46,.075,.095)
 cap=smooth(2.225,2.41,y)
 bag=(x<-.14)&(z<-.13)&(y>1.01)&(y<1.34)
 bagEdge=gauss(y,z,1.19,-.27,.035,.06)+gauss(x,y,-.43,1.19,.036,.18)
 # Layered strokes have different width and colour; no generic full-screen noise.
 brush=(np.sin(x*33+y*13+2*np.sin(z*17))*.35+np.sin(y*48-z*19+np.sin(x*22))*.20+np.sin(x*87+y*37)*.08)
 fine=(np.sin(x*142+z*67)*np.sin(y*137+z*31))*.014
 khaki=(.12*shoulder-.13*waist-.09*side-.06*crease-.07*sleeve+.06*brush+fine)*cloth
 bagPaint=(.12*bagEdge-.065*gauss(x,y,-.30,1.255,.23,.05)+.08*brush)*bag*cloth
 capPaint=(.10*gauss(x,y,0,2.36,.20,.16)-.08*side+.035*brush)*cap*cloth
 cheek=gauss(np.abs(x),y,.155,2.025,.085,.13)*facing
 nose=gauss(x,y,0,2.035,.065,.13)*facing
 chin=gauss(x,y,0,1.84,.22,.10)*facing
 ears=gauss(np.abs(x),y,.26,2.06,.055,.14)
 knuckles=gauss(np.abs(x),y,.41,.88,.07,.07)
 skinValue=(.10*nose+.06*cheek-.12*chin-.06*back-.04*ears+.06*knuckles+.018*brush)*skin
 hairValue=(.11*gauss(x,y,-.07,2.22,.21,.11)+.065*np.sin(x*43+y*13+np.sin(z*40))-.035*back)*hair
 shoe=(.09*gauss(z,y,.1,.105,.093,.07)+.04*brush-.06*(y<.04))*(rubber|paint)
 value=khaki+bagPaint+capPaint+skinValue+hairValue+shoe+.06*metal*brush
 color=c*(1+value[...,None])
 # Colour temperature, not just scalar shading; golden fabric and peach cheeks.
 color+=cloth[...,None]*shoulder[...,None]*np.array([.018,.011,.003])
 color+=skin[...,None]*(cheek+ears*.6+knuckles*.25)[...,None]*np.array([.022,-.006,-.006])
 color+=skin[...,None]*nose[...,None]*np.array([.019,.012,.007])
 color-=cloth[...,None]*waist[...,None]*np.array([.012,.009,.003])
 color+=bag[...,None]*bagEdge[...,None]*np.array([.014,.005,.003])
 color=np.clip(color,0,1)
 rough=np.take(np.array([.86,.77,.88,.57,.92,.40,.31,.94,.20,.73,.21,.91,.42,.66,.99]),k)
 rough+=cloth*(.04*brush-.05*shoulder)+skin*(-.065*nose-.035*cheek+.012*brush)+hair*.035*brush+metal*.075*brush+paint*.035*brush
 ao=1.-cloth*(.11*crease+.10*waist+.07*sleeve)-skin*(.10*chin+.075*ears)-bag*.09*gauss(y,z,1.17,-.28,.05,.07)-rubber*.06*(y<.045)
 height=.5+cloth*(.06*brush+.028*fine*70)+hair*.075*np.sin(x*49+y*19+np.sin(z*23))+rubber*.035*brush+paint*.026*brush+skin*.009*brush
 return color,np.stack([np.clip(rough,.10,1),np.clip(ao,.55,1),np.clip(height,0,1)],axis=-1)
for j,t in enumerate(tri):
 coords=uv[j]*np.array([RES,-RES])+np.array([-.5,RES-.5]);A,B,C=coords
 lo=np.maximum(np.floor(coords.min(axis=0)).astype(int),0);hi=np.minimum(np.ceil(coords.max(axis=0)).astype(int),RES-1)
 if np.any(hi<lo):continue
 den=(B-A)[0]*(C-A)[1]-(B-A)[1]*(C-A)[0]
 if abs(den)<1e-7:continue
 xx,yy=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1));q=np.stack([xx,yy],-1)-A
 u=(q[...,0]*(C-A)[1]-q[...,1]*(C-A)[0])/den
 v=((B-A)[0]*q[...,1]-(B-A)[1]*q[...,0])/den
 w=1-u-v;ok=(u>=-1e-5)&(v>=-1e-5)&(w>=-1e-5)
 if not np.any(ok):continue
 wt=np.stack([w[ok],u[ok],v[ok]],axis=-1)
 p=wt@pos[t];c=wt@base[t];k=masks[t[np.argmax(wt,axis=-1)]].astype(int)
 color,m=art(p,c,k)
 rgb[yy[ok],xx[ok]]=color;finish[yy[ok],xx[ok]]=m;coverage[yy[ok],xx[ok]]=True
# UV gutters are extended by 8 texels to avoid seams during filtering. Coverage
# alpha remains zero beyond gutters; fallback base is original vertex paint.
distance,indices=distance_transform_edt(~coverage,return_indices=True)
dilate=distance<=10;miss=dilate&~coverage
rgb[miss]=rgb[indices[0][miss],indices[1][miss]]
finish[miss]=finish[indices[0][miss],indices[1][miss]]
linear=np.clip(rgb,0,1);srgb=np.where(linear<=.0031308,linear*12.92,1.055*np.power(linear,1/2.4)-.055)
rgba=np.zeros((RES,RES,4),np.uint8);rgba[:,:,:3]=np.round(srgb*255).astype(np.uint8);rgba[:,:,3]=np.where(dilate,255,0).astype(np.uint8)
Image.fromarray(rgba).save(out/'courier_albedo_2048.png',optimize=True)
finish[~dilate]=(.72,1,.5)
f=(np.clip(finish,0,1)*255+.5).astype(np.uint8)
Image.fromarray(f).resize((1024,1024),Image.Resampling.BILINEAR).save(out/'courier_finish_1024.png',optimize=True)
metrics={'atlasResolution':RES,'finishResolution':1024,'uvCoverage':round(float(coverage.mean()),5),'paddedCoverage':round(float(dilate.mean()),5),'triangles':len(tri),'paintMethod':'artist-directed explicit rest-space painterly strokes rasterized to unique UV atlas','textureChannels':{'albedo':'sRGB RGBA (alpha coverage)','finish':'linear RGB roughness, cavity, height'}}
(out/'courier_paint_metrics.json').write_text(json.dumps(metrics,indent=2))
print(metrics)
