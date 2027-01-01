"""Original v13 Indian neighbourhood animals. New anatomical meshes, not edits
to v10 meshes. Distances in metres, Y up, +Z forward. Profile-driven surfaces
with deliberate regional paint, explicit finish IDs and fresh quadruped rigs.
"""
from math import sin,cos,pi,sqrt,atan2,degrees,exp

def smooth_rows(rows,steps=2):
    # Higher-density interpolated silhouette curves from original authored
    # section controls. Clamp each segment to its endpoint bounds (no overshoot).
    out=[]
    for i in range(len(rows)-1):
        a,b=rows[i],rows[i+1];p,q=rows[max(0,i-1)],rows[min(len(rows)-1,i+2)]
        for j in range(steps):
            t=j/steps;tt=t*t;ttt=tt*t
            out.append(tuple(max(min(x,y),min(max(x,y),.5*((2*x)+(-u+y)*t+(2*u-5*x+4*y-v)*tt+(-u+3*x-3*y+v)*ttt))) for u,x,y,v in zip(p,a,b,q)))
    return out+[rows[-1]]

def curve_path(a,rows,paint,weight,n=32,shape=None,steps=2):
    a.path(smooth_rows(rows,steps),paint,weight,n,shape)

def loft(a,rows,paint,weight,v,n=40):
    """Longitudinal profile. rows are z, x-centre, lower y, upper y, half width."""
    a.ringmesh([(v((x,(low+high)/2,z)),v((w,0,0)),v((0,(high-low)/2,0))) for z,x,low,high,w in smooth_rows(rows)],n,paint,weight)

def eye(a,v,center,normal,w,h,depth,coat,iris,bone='head'):
    """Side-oriented almond-shaped ocular set, sized to real animal anatomy."""
    n=v(normal).normalized(); u=v((n.z,0,-n.x)).normalized(); up=n.cross(u).normalized()
    c=v(center)
    def ell(mid,Rx,Ry,Rz,color):
        rings=[]
        for i in range(15):
            theta=-pi/2+.015+(pi-.03)*i/14; r=cos(theta)
            rings.append((mid+n*(Rz*sin(theta)),u*(Rx*r),up*(Ry*r)))
        a.ringmesh(rings,28,color,bone)
    # A dark, subtle orbital line, then chestnut iris; no oversized human whites.
    a.finish='skin';ell(c,w*1.12,h*1.14,depth*.85,coat)
    a.finish='glass';ell(c+n*.006,w,h,depth,'201819')
    a.finish='glass';ell(c+n*(depth*.87),w*.64,h*.85,depth*.46,iris)
    a.finish='glass';ell(c+n*(depth*1.28)+u*.004,w*.30,h*.67,depth*.20,'171313')
    a.finish='glass';ell(c+n*(depth*1.40)-u*(w*.16)+up*(h*.28),w*.12,h*.18,depth*.13,'fff4dc')

def dog_model(Sculpt,v,wmix,smooth,mix,shade):
    a=Sculpt(); coat='b17038'; russet='764123'; cream='d8bf92'
    bones={
       'body':((0,.52,-.04),(0,.52,.34),None),
       'neck':((0,.53,.25),(0,.745,.47),'body'),
       'head':((0,.745,.47),(0,.745,.84),'neck'),
       'jaw':((0,.685,.54),(0,.65,.81),'head'),
       'tail':((0,.55,-.49),(0,.68,-.68),'body'),
       'tail_tip':((0,.68,-.68),(0,.82,-.66),'tail')
    }
    def fur(p,ang,t):
        vent=smooth((.41-p.y)/.105)
        saddle=smooth((p.y-.528)/.075)*(.38+.30*exp(-((p.z+.08)/.35)**2))
        c=mix(coat,russet,saddle*.92)
        c=mix(c,cream,vent*.95)
        return shade(c,.93+.047*cos(ang)+.04*sin(t*18.+ang*4.))
    # Athletic street-dog torso: low pelvis and deep rib cage, long slight waist
    # tuck and clear scapula/sacrum profile; withers around 0.62 m.
    a.finish='hair'
    loft(a,[(-.547,0,.485,.565,.020),(-.525,0,.425,.591,.100),(-.473,0,.358,.609,.151),
        (-.390,0,.334,.616,.172),(-.300,0,.371,.610,.164),(-.208,0,.419,.596,.132),
        (-.102,0,.409,.592,.142),(.024,0,.347,.608,.169),(.135,0,.313,.625,.174),
        (.242,0,.314,.632,.159),(.334,0,.357,.620,.128),(.400,0,.425,.576,.076),(.431,0,.481,.535,.025)],fur,'body',v,56)
    a.finish='hair'
    def neckfur(p,k,t):
        c=mix(coat,cream,smooth((.55+.19*t-p.y)/.16)*.9)
        return shade(c,.96+.06*cos(k))
    curve_path(a,[(0,.478,.226,.038,.062),(0,.492,.262,.088,.101),(0,.537,.310,.130,.140),(0,.591,.356,.119,.121),
        (0,.644,.401,.099,.095),(0,.709,.460,.084,.082),(0,.737,.480,.083,.070)],neckfur,lambda p,k,t:wmix('body','neck',smooth(t)),40)
    # Wedge-shaped skull and very distinct long tapered muzzle (no ball head).
    def headfur(p,k,t):
        fore=smooth((p.z-.65)/.14)
        mask=smooth((p.y-.75)/.07)
        return mix(mix(coat,'8e4826',mask*.16),cream,fore*.52+smooth((.699-p.y)/.10)*.36)
    a.finish='hair'
    loft(a,[(.424,0,.705,.772,.036),(.458,0,.674,.824,.085),(.518,0,.663,.849,.109),
        (.575,0,.665,.841,.113),(.628,0,.669,.808,.101),(.681,0,.673,.775,.084),
        (.736,0,.680,.759,.070),(.794,0,.679,.746,.059),(.834,0,.684,.735,.050),
        (.859,0,.698,.724,.033)],headfur,'head',v,48)
    a.finish='hair'
    loft(a,[(.502,0,.665,.697,.028),(.55,0,.629,.688,.081),(.612,0,.632,.69,.087),
        (.676,0,.642,.691,.070),(.742,0,.653,.689,.052),(.800,0,.663,.690,.037),
        (.835,0,.672,.686,.018)],lambda p,k,t:mix(coat,'cba879',.48+.32*t),'jaw',v,38)
    a.finish='skin'
    a.oval((0,.712,.854),(.053,.027,.024),'3b2a24','head',32,14)
    for s in [-1,1]:
        a.finish='skin';a.oval((s*.025,.723,.871),(.014,.009,.006),'20191a','head',16,10)
        a.finish='skin'
        a.tube([(s*.061,.676,.623),(s*.072,.672,.655),(s*.061,.667,.718),(s*.047,.669,.783),(s*.028,.677,.831)],.0030,'4d3028','head',10)
        # Eyes sit on the side of the skull with a natural forward-facing angle.
        eye(a,v,(s*.101,.766,.595),(s*.91,.14,.37),.034,.018,.012,'6a3929','9b622d')
        # Subtle brow ridge, not lifted eyebrows or cartoon eye whites.
        a.finish='hair';a.tube([(s*.083,.793,.563),(s*.098,.790,.584),(s*.095,.781,.616)],.0045,'96532e','head',12)
        tag='L' if s<0 else 'R'; ear='ear_'+tag
        ep=(s*.075,.815,.502); et=(s*.130,.972,.474);bones[ear]=(ep,et,'head')
        # Tall lean Indian pariah ears: flattened tapered wedge with inner recess.
        a.finish='hair'
        curve_path(a,[(*ep,.053,.029),(s*.086,.850,.501,.059,.023),(s*.108,.896,.491,.043,.014),(s*.122,.943,.477,.024,.008),(*et,.007,.005)],lambda p,k,t:mix(coat,'86452c',smooth(t)*.75),ear,30)
        a.finish='skin'
        a.path([(s*.086,.849,.523,.038,.010),(s*.106,.900,.508,.031,.008),(s*.119,.935,.489,.016,.004),(s*.128,.958,.481,.004,.002)],lambda p,k,t:mix('bc8d79','8d5747',t),ear,24)
    legs={}
    for front,prefix in [(True,'F'),(False,'H')]:
        for side,tag in [(-1,'L'),(1,'R')]:
            q=prefix+tag;x=side*(.103 if front else .118);z=.270 if front else -.382
            H=(x,.530 if front else .532,z)
            K=(x,.271 if front else .303,z+(-.072 if front else .142))
            A=(x,.067,z+(.017 if front else -.035))
            U='upper_'+q;D='lower_'+q;F='foot_'+q
            bones[U]=(H,K,'body');bones[D]=(K,A,U);bones[F]=(A,(x,.038,A[2]+.071),D)
            # Scapula/haunch masses embedded at torso, slender shin and tendon,
            # each limb has a smooth skin envelope at the elbow/stifle.
            r=.084 if front else .101
            rr=[(v(H)+v((-side*.047,.059,0)),r*.20),(v(H)+v((-side*.026,.028,0)),r*.63),(v(H),r*.94),
                (v(H).lerp(v(K),.24),r*.89),(v(H).lerp(v(K),.55),r*.71),
                (v(H).lerp(v(K),.82),r*.48),(v(K),r*.44),
                (v(K).lerp(v(A),.24),r*.39),(v(K).lerp(v(A),.64),r*.32),
                (v(K).lerp(v(A),.88),r*.30),(v(A),r*.32)]
            a.finish='hair'
            curve_path(a,[(*p,r0,r0*(.91 if front else 1.10)) for p,r0 in rr],
                lambda p,k,t:mix(coat,cream,smooth((.17-p.y)/.12)*.85),lambda p,k,t:wmix(U,D,smooth((K[1]+.045-p.y)/.09)),28)
            pz=A[2]+.037
            a.finish='hair';loft(a,[(pz-.053,x,.016,.054,.016),(pz-.031,x,.008,.071,.038),(pz+.006,x,.006,.066,.044),(pz+.039,x,.006,.051,.042),(pz+.065,x,.010,.036,.027),(pz+.075,x,.015,.027,.009)],'c8ae7a',F,v,30)
            # Claws and slight toe lines are modeled at leading edge, not balls.
            for j in [-1,0,1]:
                xx=x+j*.025
                a.finish='ceramic';a.path([(xx,.024,pz+.049,.009,.008),(xx,.017,pz+.069,.006,.006),(xx,.011,pz+.078,.001,.002)],'74604d',F,12)
                if j<1:
                    a.finish='hair';a.tube([(xx+.012,.043,pz+.040),(xx+.013,.035,pz+.061)],.0025,'bfa082',F,8)
            legs[q]=[H,K,A]
    # A narrow raised sickle tail, curved back and up but never pom-pom.
    a.finish='hair'
    curve_path(a,[(0,.55,-.49,.051,.049),(0,.588,-.576,.046,.045),(.01,.637,-.634,.042,.039),
        (.028,.68,-.68,.038,.035),(.045,.745,-.690,.031,.03),(.054,.805,-.66,.022,.02),
        (.060,.835,-.608,.014,.013),(.065,.832,-.556,.003,.003)],lambda p,k,t:mix(coat,cream,smooth((t-.67)/.33)*.58),
        lambda p,k,t:wmix('tail','tail_tip',smooth((t-.34)/.33)),26)
    # Final proportional pass: compact street-dog muzzle and gently bent,
    # semi-pricked ears. Update geometry AND matching bind-space joints.
    def face_point(p):
        x,y,z=p
        if z>.59:
            f=smooth((z-.59)/.12);x*=1+.10*f;z=.59+(z-.59)*.74
        return (x,y,z)
    def ear_point(p):
        x,y,z=p
        t=smooth((y-.850)/.120);y=.815+(y-.815)*.78;z+=.045*t;x*=1+.06*t
        return (x,y,z)
    for i,(x,by,bz) in enumerate(a.verts):
        ws=a.weights[i];pt=(x,bz,-by)
        if any(k.startswith('ear_') for k in ws):pt=ear_point(pt)
        elif 'head' in ws or 'jaw' in ws:pt=face_point(pt)
        a.verts[i]=(pt[0],-pt[2],pt[1])
    for key in ('head','jaw','ear_L','ear_R'):
        p,q,parent=bones[key];transform=ear_point if key.startswith('ear') else face_point
        bones[key]=(transform(p),transform(q),parent)
    return a,bones,dict(role='dog',style='Indian pariah — lean neighbourhood dog',breed='desi street dog',legs=list(legs),legRest=legs,stride={'Walk':.46,'Trot':.62},gaitStance={'Walk':.70,'Trot':.56},headForward='+Z',heightM=.937,stationary=False,defaultClip='Trot',revision='0.13')

def cow_model(Sculpt,v,wmix,smooth,mix,shade):
    a=Sculpt()
    coat='443d38'; dorsal='29282a'; flank='64574d'; skin='282526'
    bones={'body':((0,1.04,0),(0,1.05,.55),None),'neck':((0,1.26,.67),(0,1.11,1.24),'body'),
           'head':((0,1.11,1.00),(0,1.065,1.59),'neck'),'jaw':((0,1.01,1.09),(0,.98,1.51),'head'),
           'tail':((0,1.12,-.88),(0,.79,-.98),'body'),'tail_tip':((0,.79,-.98),(0,.31,-1.02),'tail')}
    def bodycoat(p,k,t):
        # Charcoal brown native hide with sunlit flank and pale warm undertone.
        top=smooth((p.y-1.08)/.34)
        belly=smooth((.79-p.y)/.26)
        c=mix(coat,dorsal,top*.72)
        c=mix(c,flank,belly*.58+.14*exp(-((p.z+.35)/.32)**2)*abs(cos(k)))
        return shade(c,.96+.05*cos(k)+.018*sin(p.z*9.+k*6.))
    # Long, sturdy barrel; integral high shoulder hump (desi zebu influence),
    # rounded rib cage and angled pelvis. No dairy-cow white patches.
    a.finish='hair'
    loft(a,[(-.945,0,1.055,1.18,.029),(-.907,0,.865,1.29,.197),(-.814,0,.739,1.369,.297),
        (-.660,0,.674,1.375,.346),(-.479,0,.619,1.360,.365),(-.255,0,.593,1.350,.372),
        (-.03,0,.596,1.385,.351),(.175,0,.640,1.475,.333),(.310,0,.682,1.591,.315),
        (.430,0,.730,1.604,.276),(.540,0,.790,1.490,.241),(.657,0,.875,1.353,.164),
        (.715,0,.974,1.248,.095),(.734,0,1.034,1.188,.030)],bodycoat,'body',v,64)
    # Thick neck leads down in neutral into long broad head. During grazing its
    # neck hinge rotates downward while head/jaw have independent control.
    a.finish='hair'
    def neckshape(p,c,u,z,k,t):
        # Integrated dewlap: gently scalloped skin fold on the underside of
        # the neck itself; no separate dangling or intersecting strip.
        sag=(.158+.018*cos(t*15.))*sin(pi*t)**1.3*max(0,sin(k))**5
        return p+v((0,-sag,0))
    curve_path(a,[(0,1.190,.453,.049,.074),(0,1.195,.552,.164,.173),(0,1.218,.653,.221,.216),
        (0,1.207,.776,.202,.182),(0,1.170,.930,.164,.153),(0,1.134,1.076,.148,.142),
        (0,1.109,1.237,.139,.130),(0,1.097,1.271,.111,.105)],
        lambda p,k,t:mix(coat,dorsal,.16+.17*smooth(t)),lambda p,k,t:wmix('body','neck',smooth(t)),48,neckshape)
    # Natural bovid angular brow, long tapered face and large dark buffalo-like
    # muzzle — no oversized human eyes, pink snout or high upward stare.
    head_start=len(a.verts)
    a.finish='hair'
    loft(a,[(.945,0,1.045,1.19,.051),(.973,0,.982,1.298,.135),(1.055,0,.948,1.353,.195),
        (1.159,0,.943,1.348,.208),(1.257,0,.947,1.284,.183),(1.356,0,.950,1.218,.150),
        (1.448,0,.954,1.176,.136),(1.530,0,.955,1.150,.142),(1.590,0,.976,1.137,.103),
        (1.625,0,1.015,1.104,.044)],lambda p,k,t:mix('514942','302d2e',smooth((p.z-1.35)/.22)*.75+.17*smooth((p.y-1.17)/.15)),'head',v,56)
    a.finish='skin'
    a.oval((0,1.04,1.585),(.163,.077,.054),'30292a','head',40,18)
    a.finish='hair'
    loft(a,[(1.039,0,.965,1.01,.052),(1.090,0,.908,1.017,.125),(1.20,0,.900,.996,.146),
        (1.31,0,.913,.985,.136),(1.43,0,.929,.987,.125),(1.53,0,.940,.990,.104),
        (1.589,0,.955,.988,.039)],lambda p,k,t:mix('544941','302e2d',smooth(t)),'jaw',v,44)
    for s in [-1,1]:
        a.finish='skin'
        eye(a,v,(s*.189,1.200,1.218),(s*.95,.10,.30),.042,.025,.013,'453731','756047')
        a.finish='hair';a.tube([(s*.15,1.243,1.174),(s*.185,1.243,1.20),(s*.187,1.232,1.25)],.007,'443b36','head',12)
        a.finish='skin';a.oval((s*.105,1.059,1.627),(.035,.019,.012),'1f1b1a','head',20,12)
        a.finish='skin';a.tube([(s*.110,.979,1.411),(s*.139,.971,1.479),(s*.122,.974,1.548),(s*.079,.985,1.593)],.006,'302726','head',10)
        # Drooping desi ears, spread laterally and down from horn base.
        tag='L' if s<0 else 'R'; e='ear_'+tag; ep=(s*.162,1.258,1.047);et=(s*.415,1.143,.991)
        bones[e]=(ep,et,'head')
        a.finish='hair';a.path([(*ep,.054,.036),(s*.244,1.236,1.041,.092,.047),(s*.327,1.195,1.018,.082,.039),(s*.395,1.150,.996,.041,.019),(*et,.004,.004)],lambda p,k,t:mix(coat,'786053',t*.42),e,36)
        a.finish='skin';a.path([(s*.213,1.246,1.073,.041,.010),(s*.280,1.207,1.061,.062,.014),(s*.351,1.172,1.031,.044,.010),(s*.397,1.151,1.009,.008,.003)],'967662',e,24)
        # Desi buffalo-like curved swept horns: wide dark bases, subtle ivory
        # tips; turn outward and backward before rising into an elegant hook.
        a.finish='ceramic'
        curve_path(a,[(s*.135,1.302,1.037,.074,.067),(s*.211,1.351,1.003,.067,.058),
            (s*.308,1.367,.950,.055,.046),(s*.394,1.368,.892,.044,.038),
            (s*.451,1.401,.852,.034,.031),(s*.469,1.469,.850,.024,.024),
            (s*.443,1.542,.886,.015,.016),(s*.404,1.570,.932,.003,.003)],
            lambda p,k,t:mix('3b3838','c2aa8a',smooth((t-.56)/.44)*.77), 'head',36,steps=3)
    # Move the entire original facial assembly forward with the latest neck
    # profile. Bone and painted vertex coordinates remain in one rest space.
    for i in range(head_start,len(a.verts)):
        x,by,bz=a.verts[i];a.verts[i]=(x,by-.24,bz)
    for key in ('head','jaw','ear_L','ear_R'):
        p,q,parent=bones[key]
        bones[key]=((p[0],p[1],p[2]+.24),(q[0],q[1],q[2]+.24),parent)
    legs={}
    for front,prefix in [(True,'F'),(False,'H')]:
        for side,tag in [(-1,'L'),(1,'R')]:
            q=prefix+tag;x=side*(.218 if front else .236);z=.444 if front else -.695
            H=(x,.990,z);K=(x,.551 if front else .565,z+(-.056 if front else .138))
            A=(x,.123,z+(.021 if front else -.086));U='upper_'+q;D='lower_'+q;F='foot_'+q
            bones[U]=(H,K,'body');bones[D]=(K,A,U);bones[F]=(A,(x,.060,A[2]+.12),D)
            r=.140 if front else .170
            rr=[(v(H)+v((-side*.082,.105,0)),r*.20),(v(H)+v((-side*.050,.052,0)),r*.63),(v(H),r*.89),(v(H).lerp(v(K),.27),r*.83),
                (v(H).lerp(v(K),.56),r*.64),(v(H).lerp(v(K),.84),r*.51),(v(K),r*.46),
                (v(K).lerp(v(A),.24),r*.39),(v(K).lerp(v(A),.58),r*.35),
                (v(K).lerp(v(A),.88),r*.32),(v(A),r*.36)]
            a.finish='hair';curve_path(a,[(*p,r0,r0*(.91 if front else 1.14)) for p,r0 in rr],
                lambda p,k,t:mix(coat,'383435',smooth(t)*.68),lambda p,k,t:wmix(U,D,smooth((K[1]+.07-p.y)/.15)),32)
            # Separate split hooves grounded with flatter toe wall to distinguish
            # them from dog paws and eliminate toy-like sphere feet.
            for off in [-1,1]:
                xx=x+off*.032;zz=A[2]+.045;a.finish='rubber'
                a.vertical([(.006,.027,.088,xx,zz+.018),(.026,.033,.092,xx,zz+.015),
                    (.071,.032,.081,xx,zz+.007),(.109,.029,.069,xx,zz-.009),
                    (.137,.013,.038,xx,zz-.026)],lambda p,k,t:mix('383334','524841',smooth(t)*.56),F,24)
            legs[q]=[H,K,A]
    a.finish='hair'
    curve_path(a,[(0,1.12,-.88,.046,.047),(0,1.045,-.945,.039,.040),(.018,.945,-.980,.034,.033),
        (.024,.790,-.998,.027,.027),(.045,.585,-1.018,.021,.021),(.063,.396,-1.031,.016,.016),
        (.068,.304,-1.034,.014,.014)],'55493e',lambda p,k,t:wmix('tail','tail_tip',smooth((t-.32)/.34)),28)
    a.finish='hair';a.path([(.068,.355,-1.034,.019,.018),(.073,.310,-1.046,.036,.035),
        (.085,.25,-1.049,.051,.041),(.086,.182,-1.054,.037,.028),(.091,.143,-1.059,.006,.005)],
        '3b3535','tail_tip',30)
    return a,bones,dict(role='cow',style='charcoal desi bovine — buffalo-like hide and swept horns',breed='Indian native cattle-inspired bovine',legs=list(legs),legRest=legs,headForward='+Z',heightM=1.604,stationary=True,defaultClip='Graze',muzzleRest=[0,1.04,1.825],muzzleTargetMaxY=.20,revision='0.13')

def sculpt_animal_v13(name,Sculpt,v,wmix,smooth,mix,shade):
    if name=='dog': return dog_model(Sculpt,v,wmix,smooth,mix,shade)
    if name=='cow': return cow_model(Sculpt,v,wmix,smooth,mix,shade)
    raise ValueError(name)

def _solve(H,K,A,y,z):
    hy,hz=H[1:]; ky,kz=K[1:]; ay,az=A[1:]
    l1=sqrt((ky-hy)**2+(kz-hz)**2);l2=sqrt((ay-ky)**2+(az-kz)**2)
    dy=y-hy;dz=z-hz;d=max(.001,min(sqrt(dy*dy+dz*dz),l1+l2-.00001));theta=atan2(dz,dy)
    along=(l1*l1-l2*l2+d*d)/(2*d);perp=sqrt(max(0,l1*l1-along*along))
    u=(cos(theta),sin(theta)); candidates=[(hy+u[0]*along-s*u[1]*perp,hz+u[1]*along+s*u[0]*perp) for s in [-1,1]]
    nk=min(candidates,key=lambda q:(q[0]-ky)**2+(q[1]-kz)**2)
    a1=atan2(nk[1]-hz,nk[0]-hy)-atan2(kz-hz,ky-hy)
    a2=atan2(z-nk[1],y-nk[0])-atan2(az-kz,ay-ky)
    return tuple(degrees(atan2(sin(a),cos(a))) for a in (a1,a2-a1,-a2))

def actions_animal_v13(rig,kind,meta,key_action):
    if kind=='dog':
        for clip,stride in meta['stride'].items():
            trot=clip=='Trot';stance=meta['gaitStance'][clip];frames=24 if trot else 36
            phases={'FL':0.,'HR':0.,'FR':.5,'HL':.5} if trot else {'FL':.25,'FR':.75,'HL':0,'HR':.5}
            keys=[]
            for f in range(frames+1):
                t=f/frames; bob=.004*(1-cos(4*pi*t))
                p={'offset_body':(0,bob,0),'neck':(1.1*sin(4*pi*t),0,0),'head':(1.3*sin(4*pi*t+.35),1.1*sin(2*pi*t),0),'tail':(1,12*sin(2*pi*t),0),'tail_tip':(0,10*sin(2*pi*t-.8),0),'ear_L':(2*sin(2*pi*t),0,0),'ear_R':(-2*sin(2*pi*t),0,0),'jaw':(.22+.2*sin(4*pi*t),0,0)}
                for q,(H,K,A) in meta['legRest'].items():
                    phase=(t+phases[q])%1
                    if phase<stance:z=A[2]+stride*(stance/2-phase);lift=0
                    else:
                        u=(phase-stance)/(1-stance);z=A[2]+stride*stance*(u*u*(3-2*u)-.5)
                        lift=(.074 if trot else .046)*sin(pi*u)**2
                    u,l,ft=_solve(H,K,A,A[1]+lift-bob,z)
                    p['upper_'+q]=(u,0,0);p['lower_'+q]=(l,0,0);p['foot_'+q]=(ft,0,0)
                keys.append((f,p))
            key_action(rig,clip,keys)
        for clip,amount in [('Idle',3),('Alert',8),('Turn',16),('Yield',11)]:
            keys=[]
            for frame,t in [(0,0),(12,.25),(24,.5),(36,.75),(48,1)]:
                w=sin(2*pi*t);keys.append((frame,{'neck':(1.8*w,amount*.35*w,0),'head':(amount*.17*w,amount*w,0),'jaw':(.7+.8*max(0,w),0,0),'tail':(1,15*w,0),'tail_tip':(0,9*sin(2*pi*t-.8),0),'ear_L':(3*w,0,0),'ear_R':(-3*w,0,0)}))
            key_action(rig,clip,keys)
    else:
        def graze_pose(t,down):
            # Rotations around original game-X axis: positive pitch lowers the
            # forward-oriented neck. No feet/hips move: stationary rooted cow.
            w=sin(2*pi*t);chew=sin(12*pi*t)
            return {'neck':((56+2.8*w)*down,1.5*w*down,0),
                'head':((16+2.8*cos(2*pi*t))*down+.8*sin(4*pi*t),3.4*w*down,0),
                'jaw':((2.6+2.0*chew)*down+.25,1.5*chew*down,.7*chew*down),
                'ear_L':(2.5*w,0,4.7*sin(4*pi*t+.15)),'ear_R':(-2.9*w,0,-6.1*sin(4*pi*t+.4)),
                'tail':(2*sin(2*pi*t),21*sin(2*pi*t),2*sin(4*pi*t)),
                'tail_tip':(3*w,17*sin(2*pi*t-.65),0)}
        key_action(rig,'Graze',[(f,graze_pose(f/120,1.)) for f in range(121)])
        key_action(rig,'LowerHead',[(f,graze_pose(0.,(f/45)**2*(3-2*f/45))) for f in range(46)])
        # Rest/chew pose with neutral forward gaze, never the earlier upturned face.
        for clip,chew,tilt,yaw in [('Idle',.7,2.1,4),('Chew',3.0,3.,2),('Alert',.2,0.,10),('Yield',.6,5.,7)]:
            keys=[]
            for f in range(97):
                t=f/96;w=sin(2*pi*t);p=graze_pose(t,0)
                p.update(neck=(tilt+.5*w,yaw*.32*w,0),head=(tilt*.5+.8*w,yaw*w,0),jaw=(chew*(.55+.45*sin(12*pi*t)),.6*chew*sin(12*pi*t),0))
                keys.append((f,p))
            key_action(rig,clip,keys)
