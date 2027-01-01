"""Original v0.9 Khabarwala courier, authored as fresh surfaces and skin envelopes.
Coordinates: metres, Y up, Z forward. No copied character geometry or logos.
Uses the shared surface authoring utilities and compatible rig names only."""
import math
from math import sin, cos, pi, exp, sqrt
TAU=2*pi

def hero_v09(Sculpt,wmix,smooth,interp,shade,mix,V):
    a=Sculpt()
    khaki='e4b97b';pants='b28b55';skin='c68154';hair='30201d';red='c83238';cream='fff0ca';dark='4e3025'
    hipY=1.01;headY=2.085
    bones={'pelvis':((0,hipY,0),(0,1.24,0),None),'spine':((0,1.24,0),(0,1.44,0),'pelvis'),'chest':((0,1.44,0),(0,1.72,.025),'spine'),'neck':((0,1.72,.025),(0,1.86,.035),'chest'),'head':((0,1.86,.035),(0,2.37,.035),'neck')}
    bones['satchel']=((-.31,1.32,-.15),(-.31,1.02,-.15),'spine')
    bones['shirtHem']=((0,1.18,0),(0,1.02,0),'spine')
    def tw(p,ang,t):
        if p.y<1.13:return wmix('shirtHem','spine',smooth((p.y-1.035)/.095))
        if p.y<1.25:return wmix('pelvis','spine',smooth((p.y-1.04)/.21))
        return wmix('spine','chest',smooth((p.y-1.27)/.25))
    def cloth(p,ang,t):
        return shade(khaki,.94+.08*sin(ang)+.035*cos(ang*5+7*t))
    def folds(p,c,u,z,ang,t):
        k=(.013*sin(ang*8+t*6)+.005*sin(ang*13-t*11))*sin(pi*t)**2
        return p+V((cos(ang)*k,0,sin(ang)*k))
    # Athletic adult torso, tapered waist and sculpted shoulder/neck line.
    a.finish='cloth'
    a.vertical([(1.005,.19,.14,0,0),(1.04,.253,.172,0,0),(1.13,.255,.166,0,0),(1.25,.232,.153,0,.005),(1.34,.255,.17,0,.012),(1.44,.295,.188,0,.021),(1.53,.309,.174,0,.014),(1.61,.298,.155,0,0),(1.67,.232,.131,0,.006),(1.70,.128,.105,0,.017)],cloth,tw,48,folds)
    a.finish='cloth'
    a.vertical([(.96,.20,.14,0,0),(1.005,.27,.182,0,0),(1.055,.276,.185,0,0),(1.085,.26,.17,0,0)],pants,'pelvis',40)
    a.finish='rubber'
    a.vertical([(1.035,.267,.182,0,0),(1.052,.277,.192,0,0),(1.094,.266,.182,0,0)],'694129','pelvis',48)
    a.finish='metal'
    a.panel([(-.051,1.05,.194),(.051,1.05,.194),(.051,1.095,.194),(-.051,1.095,.194)],'e1b458','pelvis')
    a.finish='skin'
    a.vertical([(1.64,.094,.086,0,.025),(1.73,.104,.09,0,.03),(1.83,.123,.113,0,.04)],skin,lambda p,ang,t:wmix('chest','neck',smooth(t)),32)
    for side,tag in [(-1,'L'),(1,'R')]:
        hip=(side*.167,1.008,0);knee=(side*.183,.55,.024);ank=(side*.195,.14,0);toe=(ank[0],.078,.205)
        sh=(side*.295,1.59,.0);el=(side*.37,1.262,.025);w=(side*.405,.974,.052);tip=(side*.417,.81,.10)
        bones.update({f'thigh_{tag}':(hip,knee,'pelvis'),f'shin_{tag}':(knee,ank,f'thigh_{tag}'),f'foot_{tag}':(ank,toe,f'shin_{tag}'),f'upper_arm_{tag}':(sh,el,'chest'),f'forearm_{tag}':(el,w,f'upper_arm_{tag}'),f'hand_{tag}':(w,tip,f'forearm_{tag}')})
        def lw(p,ang,t,tag=tag):return wmix('thigh_'+tag,'shin_'+tag,1-smooth((p.y-.47)/.16))
        a.finish='cloth'
        a.vertical([(.132,.061,.065,ank[0],0),(.17,.068,.069,ank[0],0),(.26,.075,.078,ank[0],.006),(.36,.084,.085,side*.19,.013),(.47,.087,.090,knee[0],.022),(.53,.091,.096,knee[0],.024),(.59,.098,.100,knee[0],.026),(.68,.109,.105,side*.178,.015),(.83,.126,.126,side*.172,.005),(.96,.134,.132,hip[0],0),(1.08,.12,.122,hip[0],0)],lambda p,ang,t:shade(pants,.94+.10*cos(ang*3)*sin(pi*t)),lw,32,folds)
        x=ank[0]
        a.finish='rubber'
        a.vertical([(.005,.083,.163,x,.078),(.028,.092,.179,x,.077),(.045,.092,.179,x,.075)],'302923','foot_'+tag,32)
        a.finish='paint'
        a.vertical([(.034,.088,.175,x,.075),(.064,.09,.174,x,.075),(.10,.081,.153,x,.060),(.13,.070,.107,x,.026),(.158,.064,.066,x,.005)],'674632','foot_'+tag,32)
        for zz in [.095,.13,.165]:a.finish='cloth';a.tube([(x-.055,.112,zz),(x+.055,.112,zz)],.006,'d0a778','foot_'+tag,10)
        def aw(p,ang,t,tag=tag):return wmix('upper_arm_'+tag,'forearm_'+tag,1-smooth((p.y-1.19)/.14))
        a.finish=lambda p:'cloth' if p.y>1.435 else 'skin'
        a.vertical([(.97,.053,.052,w[0],w[2]),(1.03,.065,.06,side*.4,.049),(1.12,.075,.071,side*.389,.035),(1.20,.079,.073,side*.378,.028),(1.26,.078,.077,el[0],el[2]),(1.32,.084,.079,side*.356,.015),(1.41,.096,.091,side*.337,.01),(1.46,.100,.094,side*.326,.003),(1.50,.105,.097,side*.316,0),(1.56,.113,.101,side*.302,-.005),(1.61,.104,.096,side*.288,0),(1.66,.058,.059,side*.268,.004)],lambda p,ang,t:shade(khaki,.93+.1*sin(ang)) if p.y>1.435 else shade(skin,.96+.05*sin(ang)),aw,32)
        # Turned cuff and red shoulder seam, not a painted-on arm.
        a.finish='cloth'
        a.vertical([(1.435,.101,.095,side*.332,.006),(1.460,.104,.098,side*.329,.004),(1.478,.102,.096,side*.323,.002)],'bc884f','upper_arm_'+tag,36)
        a.finish='cloth'
        a.tube([(side*.165,1.672,.025),(side*.236,1.651,.025),(side*.313,1.62,.005)],.016,red,'chest',14)
        x,y,z=w;bn='hand_'+tag
        a.finish='skin'
        a.vertical([(y-.144,.041,.036,x,z+.022),(y-.119,.065,.043,x,z+.022),(y-.070,.075,.048,x,z+.012),(y-.025,.062,.043,x,z),(y+.015,.052,.041,x,z)],skin,bn,28)
        for j in range(4):
            fx=x+side*(.041-j*.027);fy=y-.126+abs(j-1.5)*.008
            a.finish='skin'
            a.path([(fx,fy+.022,z+.028,.018,.019),(fx,fy-.021,z+.048,.018,.017),(fx,fy-.044,z+.067,.011,.012)],skin,bn,12)
        a.finish='skin'
        a.path([(x-side*.042,y-.036,z+.018,.03,.029),(x-side*.074,y-.065,z+.044,.028,.027),(x-side*.071,y-.098,z+.077,.016,.016)],skin,bn,16)
    # Tailored folded collar, real pockets, metal buttons and shoulder piping.
    for side in [-1,1]:
        a.finish='cloth'
        a.panel([(side*.024,1.697,.113),(side*.148,1.653,.128),(side*.107,1.522,.211),(side*.038,1.593,.195)],'e5bc7d','chest')
        a.finish='cloth'
        a.tube([(side*.031,1.683,.13),(side*.097,1.533,.215),(side*.143,1.645,.145)],.009,'aa7641','chest',10)
        cx=side*.152
        a.finish='cloth'
        a.panel([(cx-.078,1.51,.183),(cx+.078,1.51,.183),(cx+.071,1.367,.192),(cx-.071,1.367,.192)],'c69856','chest')
        a.finish='cloth'
        a.tube([(cx-.079,1.51,.194),(cx,1.48,.202),(cx+.079,1.51,.194)],.008,'eac68a','chest',10)
        a.finish='metal'
        a.oval((cx,1.478,.209),(.011,.011,.008),'78502f','chest',14,8)
    for y in [1.15,1.265,1.38,1.52,1.61]:a.finish='metal';a.oval((0,y,.176 if y<1.37 else .206),(.012,.012,.008),'986f3d','chest' if y>1.4 else 'spine',16,8)
    # Completely original envelope service tab, no official marks.
    a.finish='cloth'
    a.panel([(-.23,1.547,.209),(-.091,1.547,.209),(-.091,1.51,.209),(-.23,1.51,.209)],red,'chest')
    a.finish='cloth'
    a.tube([(-.21,1.54,.216),(-.16,1.519,.216),(-.111,1.54,.216)],.005,cream,'chest',8)
    # Individually lofted back yoke and side seams, readable from the camera.
    a.finish='cloth'
    a.tube([(-.235,1.578,-.155),(-.14,1.543,-.184),(0,1.531,-.194),(.14,1.543,-.184),(.235,1.578,-.155)],.010,'af7e4a','chest',12)
    for side in [-1,1]:
        a.finish='cloth'
        a.tube([(side*.244,1.38,-.117),(side*.23,1.26,-.135),(side*.243,1.13,-.143)],.009,'c7965b',tw,10)
        a.finish='cloth'
        a.panel([(side*.24,1.64,-.097),(side*.315,1.605,-.070),(side*.305,1.57,-.092),(side*.228,1.607,-.128)],'bc873e','chest')
    # Original red newspaper-service patch on the back (no official logo).
    a.finish='cloth'
    a.panel([(-.105,1.47,-.179),(.105,1.47,-.179),(.105,1.36,-.185),(-.105,1.36,-.185)],'b63540','chest')
    a.finish='cloth'
    a.tube([(-.060,1.435,-.192),(.060,1.435,-.192),(.060,1.39,-.192),(-.060,1.39,-.192),(-.060,1.435,-.192)],.006,'ffeac5','chest',10)
    a.finish='cloth'
    a.tube([(-.054,1.43,-.197),(0,1.405,-.197),(.054,1.43,-.197)],.004,'ffeac5','chest',9)
    # Boxy canvas newspaper satchel with rounded stitched flap and buckle.
    def bagshape(p,c,u,z,ang,t):return c+u*math.copysign(abs(cos(ang))**.45,cos(ang))+z*math.copysign(abs(sin(ang))**.45,sin(ang))
    a.finish='cloth'
    a.vertical([(1.035,.135,.085,-.312,-.157),(1.078,.174,.106,-.312,-.16),(1.289,.170,.102,-.312,-.16),(1.32,.149,.089,-.312,-.15)],'b92d3a','satchel',44,bagshape)
    a.finish='cloth'
    a.panel([(-.477,1.30,-.273),(-.147,1.30,-.273),(-.162,1.18,-.278),(-.456,1.18,-.278)],'d74249','satchel')
    a.finish='cloth'
    a.tube([(-.454,1.22,-.283),(-.308,1.18,-.285),(-.162,1.22,-.283)],.009,'8d2532','satchel',10)
    a.finish='metal'
    a.panel([(-.338,1.19,-.286),(-.274,1.19,-.286),(-.274,1.14,-.286),(-.338,1.14,-.286)],'e6ad48','satchel')
    # Rolled flap, gusset, stitching and corner reinforcement.
    a.finish='cloth'
    a.tube([(-.46,1.275,-.282),(-.31,1.255,-.293),(-.16,1.275,-.282)],.010,'f47c62','satchel',12)
    for i in range(13):
        xx=-.445+i*.022
        a.finish='cloth'
        a.tube([(xx,1.10,-.282),(xx+.009,1.10,-.282)],.003,'ffbb7b','satchel',6)
    if getattr(a,'art_revision','') in ('12','13'):
        # One continuous flattened leather shoulder sling, wrapped over the
        # shoulder and out from the sculpted shirt. Both ends reach the satchel.
        # The front and back use the same spine/chest skin envelopes.
        a.finish='rubber'
        strap=[(-.327,1.16,.17,.027,.012),(-.237,1.25,.181,.032,.015),(-.145,1.345,.229,.035,.013),(-.045,1.435,.238,.034,.014),(.077,1.52,.229,.034,.014),(.176,1.605,.202,.035,.014),(.22,1.683,.145,.033,.014),(.229,1.700,.065,.031,.015),(.219,1.686,-.044,.031,.014),(.191,1.613,-.159,.034,.014),(.118,1.525,-.207,.034,.014),(.023,1.43,-.237,.034,.014),(-.095,1.33,-.234,.034,.014),(-.218,1.235,-.207,.034,.014),(-.33,1.16,-.167,.027,.012)]
        a.path(strap,lambda p,ang,t:shade('8e442a',.94+.11*cos(ang)+.055*sin(t*13)),tw,20)
    else:
        for zsgn in [-1,1]:
            a.finish='rubber'
            a.tube([(.205,1.66,.079*zsgn),(.135,1.53,.183*zsgn),(-.055,1.33,.19*zsgn),(-.296,1.16,.17*zsgn)],.026,'8e442a',tw,16)
    # Expressive new adult face; integrated cheek, nose, eye socket and jaw topology.
    hy=headY;hs=.343;hx=.273;dep=.238
    profile=[(-1,.06,.06,.034),(-.91,.48,.47,.042),(-.73,.76,.74,.039),(-.52,.95,.91,.019),(-.28,1.04,1.01,.008),(0,1.025,1.00,-.004),(.28,.96,.99,-.015),(.56,.80,.90,-.019),(.78,.60,.69,-.024),(.94,.28,.33,-.028),(1,.035,.045,-.028)]
    def rad(h):r,d,z=interp(profile,h);return r*hx,d*dep,z
    def sculpt(q,h):
        x,y,z=q;f=smooth((z+.015)/.16)
        nose=.083*exp(-(x/.061)**2-((h+.23)/.17)**2)+.038*exp(-(x/.039)**2-((h+.01)/.31)**2)
        cheek=.026*exp(-((abs(x)-.143)/.082)**2-((h+.34)/.24)**2)
        orbit=-.018*exp(-((abs(x)-.105)/.065)**2-((h-.07)/.15)**2)
        return V((x,y,z+f*(nose+cheek+orbit)))
    def zface(x,h,offset=0):
        rx,rz,zc=rad(h);z=zc+rz*sqrt(max(.025,1-(x/max(rx,.001))**2))
        return sculpt((x,hy+h*hs,z),h).z+offset
    rows=[]
    for i in range(45):
        h=2*i/44-1;rx,rz,z=rad(h);rows.append((hy+h*hs,rx,rz,0,z))
    a.finish='skin'
    a.vertical(rows,lambda p,ang,t:shade(mix(skin,'de8860',max(0,sin(ang))*.22*exp(-((abs(p.x)-.17)/.09)**2)),.95+.07*sin(ang)), 'head',64,lambda p,c,u,z,ang,t:sculpt(p,2*t-1))
    for side in [-1,1]:
        x=side*.121;h=.075;yy=hy+h*hs;zz=zface(x,h,.014)
        a.finish='glass'
        a.oval((x,yy,zz),(.080,.057,.032),'fff4e1','head',40,18)
        a.finish='glass'
        a.oval((x+side*.004,yy-.001,zz+.029),(.036,.043,.014),'673b23','head',32,16)
        a.finish='glass'
        a.oval((x+side*.004,yy-.001,zz+.041),(.019,.026,.009),'21191b','head',24,14)
        a.finish='glass'
        a.oval((x-.008,yy+.014,zz+.050),(.009,.012,.005),'ffffff','head',16,10)
        pts=[];brow=[]
        for i in range(15):
            t=i/14;xx=x-.071+.142*t;h2=h+.152*sin(pi*t)
            pts.append((xx,hy+h2*hs,zface(xx,h2,.021)))
            hh=.28+.105*sin(pi*t)+side*.025*(t-.5)
            brow.append((xx,hy+hh*hs,zface(xx,hh,.02)))
        a.finish='hair'
        a.tube(pts,[.005+.007*sin(pi*i/14) for i in range(15)],'49301f','head',10)
        a.finish='hair'
        a.tube(brow,[.005+.016*sin(pi*i/14) for i in range(15)],hair,'head',12)
        ear=side*.260
        a.finish='skin'
        a.oval((ear,hy-.035,-.01),(.061,.091,.054),skin,'head',28,15)
        a.finish='skin'
        a.oval((ear+side*.017,hy-.04,.038),(.029,.055,.012),'a75c3f','head',24,12)
        a.finish='skin'
        a.oval((side*.038,hy-.248*hs,zface(side*.038,-.248,.008)),(.020,.01,.01),'75422c','head',18,9)
    # Sculpted cheerful smile: dark opening, teeth line and curled moustache.
    lips=[]
    for i in range(25):
        t=i/24;x=(t-.5)*.255;h=-.54+.12*(2*t-1)**2;lips.append((x,hy+h*hs,zface(x,h,.017)))
    a.finish='skin'
    a.tube(lips,[.006+.019*sin(pi*i/24) for i in range(25)],'71392b','head',14)
    a.finish='ceramic'
    a.tube([(x,y+.004,z+.012) for x,y,z in lips[4:-4]],.010,'fff0d8','head',14)
    a.finish='skin'
    a.tube([(x,y-.019*sin(pi*i/24),z+.005) for i,(x,y,z) in enumerate(lips)],[.004+.008*sin(pi*i/24) for i in range(25)],'b9664c','head',12)
    for side in [-1,1]:
        pts=[];rs=[]
        for i in range(19):
            t=i/18;x=side*(.006+.143*t);h=-.34-.055*sin(pi*t)+.19*t**4
            pts.append((x,hy+h*hs,zface(x,h,.03)));rs.append(.005+.026*sin(pi*t)**.7)
        a.finish='hair'
        a.tube(pts,rs,hair,'head',16)
    # Swept hair is a separate close shell beneath the fitted folded Nehru cap.
    hairrows=[]
    for i in range(19):
        t=i/18;h=.28+.72*t;rx,rz,z=rad(h);hairrows.append((hy+h*hs,rx+.009,rz+.009,0,z-.009))
    a.finish='hair'
    a.vertical(hairrows,lambda p,ang,t:shade(hair,.88+.18*(.5+.5*cos(ang*17+3*t))),'head',56)
    for side in [-1,1]:
        a.finish='hair'
        a.vertical([(hy-.03,.029,.040,side*.225,-.012),(hy+.05,.049,.060,side*.217,-.024),(hy+.13,.057,.083,side*.194,-.028)],hair,'head',28)
    # V13 follows the concept board's low, fore/aft folded Gandhi side cap.
    # A long ridge and two visible fabric folds replace the pointy bulb/hat.
    if getattr(a,'art_revision','')=='13':
        base=hy+.155
        def folded_cap(p,c,u,z,ang,t):
            C=cos(ang);S=sin(ang)
            # Flat-sided rounded rectangle becomes a narrow, fore-aft ridge.
            # Slight slope from back to front; no single pointed apex.
            xx=u.x*math.copysign(abs(C)**.36,C)
            zz=c.z+z.z*math.copysign(abs(S)**.49,S)
            yy=p.y+.014*S*t
            return V((xx,yy,zz))
        a.finish='cloth'
        a.vertical([(base,.252,.237,0,-.014),(base+.018,.267,.260,0,-.018),(base+.073,.265,.272,0,-.019),(base+.126,.250,.267,0,-.022),(base+.169,.208,.257,0,-.025),(base+.210,.032,.232,0,-.028),(base+.217,.012,.221,0,-.028)],lambda p,k,t:shade('c89c58',.90+.11*abs(cos(k))+.035*t),'head',64,folded_cap)
        a.finish='cloth'
        a.vertical([(base-.004,.253,.239,0,-.014),(base+.009,.269,.264,0,-.018),(base+.037,.268,.270,0,-.018)],'9e7138','head',56,folded_cap)
        a.tube([(0,base+.210,-.247),(0,base+.214,-.17),(0,base+.217,-.063),(0,base+.221,.075),(0,base+.228,.19)],.006,'edc483','head',14)
        for side in [-1,1]:
            # The fold is a sewn panel seam, not a brim. Follows the flatter wall.
            a.tube([(side*.229,base+.122,-.200),(side*.256,base+.103,-.105),(side*.266,base+.076,.024),(side*.252,base+.086,.169)],.0055,'aa793f','head',12)
            a.tube([(side*.211,base+.141,-.17),(side*.239,base+.123,-.07),(side*.257,base+.099,.055),(side*.232,base+.115,.157)],.003,'e8b671','head',10)
        a.panel([(-.029,base+.048,.245),(.029,base+.048,.245),(.026,base+.084,.245),(-.026,base+.084,.245)],red,'head')
    else:
        # Traditional khaki Nehru/Gandhi folded side cap: tall ridge, tapered ends,
        # elliptical base and side-fold seam. No visor, helmet shell or official insignia.
        base=hy+.165
        def capshape(p,c,u,z,ang,t):
            C=cos(ang);S=sin(ang)
            zz=c.z+z.z*math.copysign(abs(S)**.60,S)
            xx=u.x*math.copysign(abs(C)**.80,C)
            lift=(.052*abs(S)**1.5)*(t**.8)
            return V((xx,p.y+lift,zz))
        a.finish='cloth'
        a.vertical([(base,.24,.232,0,-.013),(base+.025,.266,.256,0,-.013),(base+.073,.257,.260,0,-.017),(base+.135,.195,.264,0,-.023),(base+.193,.085,.243,0,-.028),(base+.237,.010,.218,0,-.028)],lambda p,ang,t:shade('c99b58',.92+.13*abs(cos(ang))+.045*t),'head',64,capshape)
        a.finish='cloth'
        a.vertical([(base-.006,.242,.23,0,-.013),(base+.007,.261,.251,0,-.013),(base+.030,.260,.253,0,-.013)],'a9783f','head',56)
        a.finish='cloth'
        a.tube([(0,base+.247,-.23),(0,base+.24,-.10),(0,base+.24,.07),(0,base+.25,.19)],.009,'e0b879','head',14)
        for side in [-1,1]:
            a.finish='cloth'
            a.tube([(side*.216,base+.073,-.146),(side*.227,base+.073,0),(side*.214,base+.081,.151)],.007,'a67538','head',12)
        # small original scarlet fabric tab on cap, far smaller than official badge.
        a.finish='cloth'
        a.panel([(-.034,base+.044,.225),(.034,base+.044,.225),(.03,base+.096,.225),(-.03,base+.096,.225)],red,'head')
    return a,bones,dict(hipY=hipY,headY=headY,role='courier',style='post',face='moustached_courier',headwear='folded_Gandhi_side_cap' if getattr(a,'art_revision','')=='13' else 'nehru_cap',build=.90,design='original_v09',**({'capDesign':'low-profile elongated fore/aft folded-ridge khaki fabric, contrast hem and side seam'} if getattr(a,'art_revision','')=='13' else {}))
