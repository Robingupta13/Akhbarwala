"""Original rounded Indian street dog and zebu; distance-matched contact gait."""
from math import sin, cos, pi, sqrt, atan2, degrees, exp

def sculpt_animal(name,Sculpt,v,wmix,smooth,mix,shade):
    cow=name=='cow'; a=Sculpt()
    h=1.06 if cow else .57; L=1.57 if cow else .98; W=.32 if cow else .205
    coat='f5dfc1' if cow else 'b96f36'; dark='98644c' if cow else '754224'; cream='ffeacb'
    hy=h+(.34 if cow else .24); hz=L*.46
    bones={'body':((0,h,0),(0,h,.3),None),'neck':((0,h,L*.27),(0,hy,hz),'body'),'head':((0,hy,hz),(0,hy,hz+.22),'neck'),
           'tail':((0,h+.10,-L*.45),(0,h+.12,-L*.65),'body')}
    def paint(p,ang,t):
        if cow:
            patch=exp(-((p.x+.28)/.28)**2-((p.z+.36)/.33)**2)+exp(-((p.x-.27)/.28)**2-((p.z-.14)/.31)**2)
            return mix(coat,dark,smooth((patch-.32)/.33))
        return mix(coat,cream,smooth((h-.05-p.y)/.18)*.9)
    rows=[]
    for i in range(33):
        t=i/32; z=(t-.5)*L; r=max(.035,sin(pi*t)**.56)
        hump=(.16 if cow else .025)*exp(-((t-.73)/.16)**2)
        rows.append((0,h+hump,z,W*r,(.30 if cow else .215)*r+hump*.50))
    a.finish='hair'
    a.path(rows,paint,'body',40)
    a.finish='hair'
    a.path([(0,h,L*.25,W*.88,.24 if cow else .16),(0,h+.09,L*.37,W*.74,.21 if cow else .145),(0,hy-.075,hz,W*.61,.16 if cow else .12)],coat,lambda p,k,t:wmix('body','neck',smooth(t)),32)
    if cow:
        a.finish='hair'
        a.path([(0,h-.02,L*.38,.14,.14),(0,h-.20,L*.43,.105,.13),(0,h-.32,L*.40,.027,.056)],coat,'neck',24)
    # Continuous rounded skull with a short, broad muzzle and cheek contour.
    rw=.235 if cow else .18
    a.finish='hair'
    a.path([(0,hy,hz-.17,.025,.04),(0,hy+.035,hz-.095,rw*.87,rw*.94),(0,hy+.025,hz+.055,rw,rw*.96),(0,hy-.016,hz+.18,rw*.83,rw*.69),(0,hy-.075,hz+.29,rw*.68,rw*.45),(0,hy-.08,hz+.355,rw*.41,rw*.25)],coat,'head',40)
    mz=hz+.30;my=hy-.09
    a.finish='skin' if cow else 'hair'
    a.oval((0,my,mz),(.235 if cow else .138,.105 if cow else .080,.103 if cow else .095),'cf9a91' if cow else cream,'head',36,18)
    if cow:
        for s in [-1,1]:a.finish='skin';a.oval((s*.113,my+.025,mz+.091),(.033,.021,.013),'704944','head',20,10)
        a.finish='skin'
        a.tube([(-.12,my-.045,mz+.082),(0,my-.057,mz+.105),(.12,my-.045,mz+.082)],.006,'885945','head')
    else:
        a.finish='skin'
        a.oval((0,my+.042,mz+.079),(.081,.047,.030),'392a25','head',26,13)
        a.finish='skin'
        a.tube([(-.08,my-.017,mz+.068),(0,my-.035,mz+.094),(.08,my-.017,mz+.068)],.009,'67402a','head')
    for s,side in [(-1,'L'),(1,'R')]:
        # Large, warm, expressive eyes, inset irises and brows.
        x=s*(.163 if cow else .115); y=hy+.057; z=hz+.135
        a.finish='glass'
        a.oval((x,y,z),(.087 if cow else .073,.08 if cow else .069,.056),'fff4dc','head',28,15)
        a.finish='glass'
        a.oval((x+s*.010,y-.005,z+.044),(.046,.052,.017),'493026','head',24,14)
        a.finish='glass'
        a.oval((x+s*.008,y-.005,z+.057),(.027,.035,.010),'231e21','head',20,12)
        a.finish='glass'
        a.oval((x-.015,y+.021,z+.065),(.014,.013,.006),'ffffff','head',14,8)
        a.finish='hair'
        a.tube([(x-.06,y+.067,z+.009),(x,y+.091,z+.019),(x+.06,y+.061,z+.008)],.013,dark,'head')
        ear='ear_'+side; ep=(s*rw*.80,hy+.11,hz-.055); et=(s*(.42 if cow else .21),hy+(.055 if cow else .36),hz-.075)
        bones[ear]=(ep,et,'head')
        if cow:
            a.finish='hair'
            a.path([(*ep,.068,.058),(s*.31,hy+.095,hz-.064,.10,.064),(s*.40,hy+.052,hz-.073,.075,.044),(*et,.009,.009)],coat,ear,28)
            a.finish='skin'
            a.oval((s*.33,hy+.080,hz-.004),(.085,.042,.018),'d9a99b',ear,24,12)
            a.finish='ceramic'
            a.path([(s*.13,hy+.17,hz-.065,.057,.057),(s*.20,hy+.27,hz-.091,.043,.043),(s*.23,hy+.37,hz-.075,.025,.025),(s*.215,hy+.40,hz-.045,.004,.004)],lambda p,k,t:mix('ad8055','f7dfb2',t),'head',24)
        else:
            a.finish='hair'
            a.path([(*ep,.085,.065),(s*.16,hy+.21,hz-.067,.069,.047),(s*.19,hy+.31,hz-.073,.039,.022),(*et,.005,.005)],dark,ear,28)
            a.finish='skin'
            a.path([(s*.135,hy+.16,hz+.004,.053,.025),(s*.167,hy+.24,hz-.014,.038,.018),(s*.192,hy+.31,hz-.033,.009,.009)],'dba18c',ear,20)
    if cow:
        a.finish='cloth'
        a.path([(0,h+.07,L*.37,.26,.185),(0,h+.11,L*.39,.263,.19),(0,h+.14,L*.41,.22,.17)],'ba4837','neck',32)
        a.finish='metal'
        a.oval((0,h-.115,L*.49),(.064,.078,.057),'c99b38','neck',24,12)
    legmeta={}
    for front,prefix in [(1,'F'),(-1,'H')]:
        for s,tag in [(-1,'L'),(1,'R')]:
            q=prefix+tag; x=s*W*.66; z=front*L*.34
            H=(x,h-(.095 if cow else .065),z)
            K=(x,.51 if cow else .29,z+(-.145 if front==1 else .18)*(1 if cow else .64))
            A=(x,.12 if cow else .072,z+.015)
            U='upper_'+q;D='lower_'+q;F='foot_'+q
            bones[U]=(H,K,'body');bones[D]=(K,A,U);bones[F]=(A,(x,.035,z+.12),D)
            r=.097 if cow else .076; rows=[]
            for p,k in [(v(H)+v((0,.12 if cow else .075,0)),1.31),(v(H),1.32),(v(H).lerp(v(K),.33),1.15),(v(H).lerp(v(K),.76),.85),(v(K),.73),(v(K).lerp(v(A),.3),.69),(v(K).lerp(v(A),.75),.54),(v(A),.50)]:
                rows.append((*p,r*k,r*k))
            a.finish='hair'
            a.path(rows,lambda p,k,t:mix(coat,cream,.62*t),lambda p,k,t:wmix(U,D,smooth((K[1]+r-p.y)/(2*r))),24)
            # broad smooth paw or split rounded hoof; lowest vertex at ground datum.
            if cow:
                for digit in [-1,1]:
                    xx=x+digit*r*.42
                    a.finish='rubber'
                    a.vertical([(.007,r*.40,r*.90,xx,z+.055),(.025,r*.43,r,xx,z+.06),(.085,r*.42,r*.85,xx,z+.048),(.13,r*.28,r*.59,xx,z+.025)],'51413a',F,18)
            else:
                a.finish='hair'
                a.oval((x,.047,z+.05),(r*.84,.043,r*1.14),cream,F,26,12)
                for digit in [-1,0,1]:a.finish='hair';a.oval((x+digit*r*.43,.036,z+.112),(r*.27,.027,r*.35),cream,F,16,8)
            legmeta[q]=[H,K,A]
    if cow:
        a.finish='hair'
        a.path([(0,h+.10,-L*.45,.043,.041),(0,h-.03,-L*.56,.038,.038),(.035,h-.30,-L*.61,.028,.028),(.06,h-.55,-L*.62,.018,.018)],coat,'tail',24)
        a.finish='hair'
        a.oval((.06,h-.59,-L*.62),(.043,.094,.045),dark,'tail',24,12)
    else:
        a.finish='hair'
        a.path([(0,h+.10,-L*.45,.07,.07),(0,h+.22,-L*.57,.063,.061),(0,h+.36,-L*.64,.052,.047),(0,h+.47,-L*.54,.037,.034),(0,h+.44,-L*.42,.012,.012)],lambda p,k,t:mix(coat,cream,smooth((t-.67)/.33)),'tail',26)
    return a,bones,dict(role=name,style='rounded organic quadruped',legs=list(legmeta),legRest=legmeta,stride={'Walk':.80 if cow else .48,**({} if cow else {'Trot':.66})},revision='0.10')

def actions_animal(rig,kind,meta,key_action):
    cow=kind=='cow'
    def solve(H,K,A,y,z):
        # Planar two-link inverse kinematics. Choose the original knee bend.
        hy,hz=H[1:]; ky,kz=K[1:]; ay,az=A[1:]
        l1=sqrt((ky-hy)**2+(kz-hz)**2);l2=sqrt((ay-ky)**2+(az-kz)**2)
        dy=y-hy;dz=z-hz;d=max(.001,min(sqrt(dy*dy+dz*dz),l1+l2-.0001));theta=atan2(dz,dy)
        along=(l1*l1-l2*l2+d*d)/(2*d);perp=sqrt(max(0,l1*l1-along*along))
        u=(cos(theta),sin(theta)); candidates=[(hy+u[0]*along-s*u[1]*perp,hz+u[1]*along+s*u[0]*perp) for s in [-1,1]]
        nk=min(candidates,key=lambda q:(q[0]-ky)**2+(q[1]-kz)**2)
        a1=atan2(nk[1]-hz,nk[0]-hy)-atan2(kz-hz,ky-hy)
        a2=atan2(z-nk[1],y-nk[0])-atan2(az-kz,ay-ky)
        return tuple(degrees(atan2(sin(a),cos(a))) for a in (a1,a2-a1,-a2))
    for clip,stride in meta['stride'].items():
        trot=clip=='Trot';stance=.58 if trot else .72; frames=24 if trot else 36
        phases={'FL':.25,'FR':.75,'HL':0,'HR':.5} if not trot else {'FL':0,'HR':0,'FR':.5,'HL':.5}
        keys=[]
        for f in range(frames+1):
            t=f/frames; bob=(.012 if cow else .009)*(1-cos(4*pi*t))/2; p={'offset_body':(0,bob,0),'head':(2*sin(4*pi*t),1.5*sin(2*pi*t),0),'tail':(2,12*sin(2*pi*t),0),'ear_L':(2*sin(2*pi*t),0,0),'ear_R':(-2*sin(2*pi*t),0,0)}
            for q,(H,K,A) in meta['legRest'].items():
                phase=(t+phases[q])%1
                if phase<stance: z=A[2]+stride*(stance/2-phase);lift=0
                else:
                    u=(phase-stance)/(1-stance); z=A[2]+stride*stance*(u*u*(3-2*u)-.5);lift=(.098 if cow else .08)*sin(pi*u)**2
                u,l,ft=solve(H,K,A,A[1]+lift-bob,z)
                p['upper_'+q]=(u,0,0);p['lower_'+q]=(l,0,0);p['foot_'+q]=(ft,0,0)
            keys.append((f,p))
        key_action(rig,clip,keys)
    for clip,amount in [('Idle',4),('Alert',9),('Turn',16),('Yield',11)]:
        keys=[]
        for frame,t in [(0,0),(12,.25),(24,.5),(36,.75),(48,1)]:
            w=sin(2*pi*t);keys.append((frame,{'head':(amount*.30*w,amount*w,0),'tail':(2,18*w,0),'ear_L':(5*w,0,0),'ear_R':(-5*w,0,0)}))
        key_action(rig,clip,keys)
