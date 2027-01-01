"""Original v15 geometry revision. Rebuilds the actual runtime GLBs from the
versioned v13 bovine and v05 skinned cast, preserving all animation data.
Usage: python tools/character-authoring/pink_city_v15.py
Requires NumPy. No external assets."""
import json, math, struct
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
ASSETS=ROOT/'game/assets/characters'
OUT=ASSETS/'v15';OUT.mkdir(exist_ok=True)
def unpack(path):
 b=path.read_bytes();n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),bytearray(b[28+n:])
def save(j,b,path):
 while len(b)%4:b.append(0)
 j['buffers'][0]['byteLength']=len(b);raw=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode()
 raw+=b' '*((-len(raw))%4)
 path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(raw)+8+len(b))+struct.pack('<I4s',len(raw),b'JSON')+raw+struct.pack('<I4s',len(b),b'BIN\0')+b)
def arr(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];num={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
 return np.frombuffer(b,dtype=dt,count=a['count']*num,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,num)
def write_arr(j,b,i,values):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];offset=v.get('byteOffset',0)+a.get('byteOffset',0);val=np.asarray(values,dtype=arr(j,b,i).dtype);b[offset:offset+val.nbytes]=val.tobytes()
 if 'min' in a:a['min']=val.min(0).tolist();a['max']=val.max(0).tolist()
def smooth(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
def gauss(x,s):return np.exp(-(x/s)**2)
def deform_cow():
 j,b=unpack(ASSETS/'v13/animals/cow.glb');pr=j['meshes'][0]['primitives'][0];p=arr(j,b,pr['attributes']['POSITION']).copy();x,y,z=p.T
 # Round broad rib cage, lower rounded belly, powerful neck, short thick legs,
 # larger cheeks and a more rounded broad muzzle. Bone transforms and ground
 # contact remain unchanged, so authored grazing and jaw clips survive.
 torso=smooth((y-.57)/.38)*gauss(z+.17,.84)
 cheek=smooth((z-.86)/.42)*smooth((y-.78)/.30)
 top=smooth((y-1.2)/.28)*gauss(z+.04,.70)
 p[:,0]=x*(1+.80*torso+.22*cheek)
 p[:,1]=y-.24*torso*smooth((1.20-y)/.39)+.065*top
 lower=1-smooth((y-.16)/.45);center=np.sign(x)*np.where(z>.0,.218,.236)
 p[:,0]+=lower*(x-center)*.28
 # Rounded hindquarters and reduced lanky neck length, without changing joints.
 p[:,2]=z-.045*torso*z
 # Analytic finite-difference deformation on existing normals preserves seams.
 def F(a):
  X,Y,Z=a.T;T=smooth((Y-.57)/.38)*gauss(Z+.17,.84);C=smooth((Z-.86)/.42)*smooth((Y-.78)/.30);A=smooth((Y-1.2)/.28)*gauss(Z+.04,.70);L=1-smooth((Y-.16)/.45);ctr=np.sign(X)*np.where(Z>0,.218,.236)
  return np.stack([X*(1+.8*T+.22*C)+L*(X-ctr)*.28,Y-.24*T*smooth((1.20-Y)/.39)+.065*A,Z-.045*T*Z],1)
 orig=arr(j,b,pr['attributes']['POSITION']).copy();normal=arr(j,b,pr['attributes']['NORMAL']).copy();eps=.0003
 J=np.stack([(F(orig+np.eye(3)[k]*eps)-F(orig-np.eye(3)[k]*eps))/(2*eps) for k in range(3)],2)
 try:n=np.linalg.solve(J.transpose(0,2,1),normal[...,None])[...,0];n/=np.maximum(1e-8,np.linalg.norm(n,axis=1,keepdims=True))
 except np.linalg.LinAlgError:n=normal
 write_arr(j,b,pr['attributes']['POSITION'],p);write_arr(j,b,pr['attributes']['NORMAL'],n)
 col=arr(j,b,pr['attributes']['COLOR_0']).copy();fin=arr(j,b,pr['attributes']['_FINISH_ID']).copy()[:,0]
 # Keep painted eye, horn, hoof, nose accents intact. Broad body hide gains
 # cooler blue-charcoal with warm bounce, preserving underlying pigment variation.
 weight=torso*.68;gray=col.mean(1);tint=np.stack([gray*.72,gray*.81,gray*.98],1)
 col=col*(1-weight[:,None])+tint*weight[:,None];write_arr(j,b,pr['attributes']['COLOR_0'],col)
 j['asset']['generator']='Khabarwala v15 original buffalo sculpt revision'
 save(j,b,OUT/'cow.glb')
 meta=json.loads((ASSETS/'v13/animals/manifest.partial.json').read_text())['cow']
 meta.update(style='Round, stocky Indian water buffalo; charcoal hide, broad cheeks and belly',breed='stylized Indian domestic water buffalo',revision='0.15',artRevision='0.15',source='tools/character-authoring/pink_city_v15.py',bytes=(OUT/'cow.glb').stat().st_size,bodyWidthM=round(float(p[:,0].max()-p[:,0].min()),3),previousBodyWidthM=round(float(orig[:,0].max()-orig[:,0].min()),3))
 return meta
def quaternion_mat(q):
 x,y,z,w=q;return np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])
def global_matrices(j):
 par={c:i for i,n in enumerate(j['nodes']) for c in n.get('children',[])};cache={}
 def rec(i):
  if i in cache:return cache[i]
  n=j['nodes'][i];m=np.eye(4);m[:3,:3]=quaternion_mat(n.get('rotation',[0,0,0,1]))@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);cache[i]=rec(par[i])@m if i in par else m;return cache[i]
 return [rec(i) for i in range(len(j['nodes']))]
def append(j,b,data,kind,target):
 data=np.asarray(data);start=len(b);b.extend(data.tobytes());b.extend(b'\0'*((-len(b))%4));v=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':start,'byteLength':data.nbytes,'target':target});i=len(j['accessors'])
 a={'bufferView':v,'componentType':5125 if data.dtype==np.uint32 else 5126,'count':len(data),'type':kind}
 if kind=='VEC3' and target==34962:a.update(min=data.min(0).tolist(),max=data.max(0).tolist())
 j['accessors'].append(a);return i
def accessory(j,b,base_y,colors,role):
 # Continuous wrapped cloth profiles with diagonal folded ridges, and an
 # upright fan fold. Geometry is a rigid attachment to the animated head bone.
 head_i=next(i for i,o in enumerate(j['nodes']) if o.get('name')=='head')
 W=global_matrices(j)[head_i];inv=np.linalg.inv(W)
 pos=[];col=[];idx=[];N=48;M=20
 def ring(yr,rad,twist):
  for k in range(N):
   a=2*math.pi*k/N;fold=.012*math.cos(7*a+twist)+.008*math.sin(13*a-twist)
   X=(rad+fold)*math.cos(a);Z=(rad*.86+fold)*math.sin(a)+.005
   Y=base_y+yr+.018*math.sin(a+twist)
   pos.append([X,Y,Z]);c=colors[0] if (k+int(yr*80))%13<9 else colors[1];col.append(c)
 for q in range(M+1):
  t=q/M;rad=.20+.145*math.sin(math.pi*t)**.65
  if role=='verma':rad*=1.06
  ring(-.015+t*.31,rad,t*5.6)
 for q in range(M):
  for k in range(N):
   a=q*N+k;bb=q*N+(k+1)%N;c=a+N;d=bb+N;idx.extend([a,c,bb,bb,c,d])
 # Close the crown and underside, smooth normals across the modeled folds.
 for q,rev in [(0,True),(M,False)]:
  a=len(pos);pos.append([0,base_y-.015+(q/M)*.31,0]);col.append(colors[0])
  for k in range(N):
   u=q*N+k;v=q*N+(k+1)%N;idx.extend([a,v,u] if rev else [a,u,v])
 # Folded fan on front left, layered concave cloth petals all modeled.
 for q in range(7):
  a=len(pos);cx=-.12+q*.011;z=.13+q*.015;yy=base_y+.21;h=.20-q*.010;w=.06
  pos.extend([[cx-w,yy,z],[cx+w,yy,z],[cx+.04,yy+h,z-.035],[cx-.045,yy+h*.88,z-.035]])
  col.extend([colors[q%2]]*4);idx.extend([a,a+1,a+2,a,a+2,a+3,a+2,a+1,a,a+3,a+2,a])
 P=np.array(pos,dtype=np.float64);P=(np.c_[P,np.ones(len(P))]@inv.T)[:,:3];I=np.array(idx,dtype=np.uint32).reshape(-1,3)
 normal=np.zeros_like(P);tri=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
 for k in range(3):np.add.at(normal,I[:,k],tri)
 normal/=np.maximum(1e-10,np.linalg.norm(normal,axis=1,keepdims=True))
 attributes={'POSITION':append(j,b,P.astype(np.float32),'VEC3',34962),'NORMAL':append(j,b,normal.astype(np.float32),'VEC3',34962),'COLOR_0':append(j,b,np.asarray(col,np.float32),'VEC3',34962)}
 mi=len(j.get('materials',[]));j.setdefault('materials',[]).append({'name':'Woven pagdi — matte cotton','pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.86},'doubleSided':True})
 index=append(j,b,I.ravel(),'SCALAR',34963);m=len(j['meshes']);j['meshes'].append({'name':'Sculpted Wrapped Pagdi','primitives':[{'attributes':attributes,'indices':index,'material':mi}]})
 n=len(j['nodes']);j['nodes'].append({'name':'Animated pagdi attachment','mesh':m});j['nodes'][head_i].setdefault('children',[]).append(n)
 return float(base_y+.41)
def variants():
 meta0=json.loads((ASSETS/'v05/manifest.json').read_text())['assets'];result={}
 palette={'chai':((.72,.045,.015),(.99,.48,.03),(.95,.53,.16)),'kirana':((.035,.12,.65),(.02,.62,.74),(.075,.33,.64)),'verma':((.74,.06,.18),(.99,.70,.08),(.91,.72,.39)),'phool':((.81,.22,.018),(.96,.62,.045),(.68,.19,.045)),'press':((.93,.31,.02),(.95,.72,.09),(.95,.85,.62)),'florist':((.72,.03,.17),(.99,.48,.06),(.64,.045,.3))}
 for role,(c1,c2,cloth) in palette.items():
  j,b=unpack(ASSETS/'v05'/f'{role}.glb');pr=j['meshes'][0]['primitives'][0];p=arr(j,b,pr['attributes']['POSITION']).copy();c=arr(j,b,pr['attributes']['COLOR_0']).copy()
  # Target fabric below shoulders and preserve face, skin, detailed eyes and
  # shoe/ornament paint. Hue remap keeps existing variation in brightness.
  y=p[:,1];l=c.mean(1);skin=(c[:,0]>c[:,1]*1.24)&(c[:,1]>c[:,2]*1.15)&(c[:,0]>.18)&(c[:,1]>.08)
  w=(smooth((y-.16)/.22)*(1-smooth((y-1.28)/.18))*(~skin)*.72)
  desired=np.asarray(cloth)[None,:]*(.45+np.clip(l,0,1)[:,None]*.85);c=c*(1-w[:,None])+desired*w[:,None];write_arr(j,b,pr['attributes']['COLOR_0'],c)
  meta=dict(meta0[role]);top=float(p[:,1].max())
  if role!='florist':top=accessory(j,b,top-.14,[c1,c2],role)
  name='pink_'+role;out=OUT/(name+'.glb');j['asset']['generator']='Khabarwala v15 Pink City regional cast';save(j,b,out)
  meta.update(role=name,sourceRole=role,headY=top,artRevision='0.15',revision='0.15',style=('Rajasthan-inspired sari and jewelry' if role=='florist' else 'Rajasthan-inspired wrapped pagdi and festive garments'),bytes=out.stat().st_size);result[name]=meta
 return result
if __name__=='__main__':
 m={'cow':deform_cow(),**variants()};(OUT/'manifest.partial.json').write_text(json.dumps(m,indent=2)+'\n')
 print([(r,v.get('bodyWidthM',v.get('headY')),v['bytes']) for r,v in m.items()])
