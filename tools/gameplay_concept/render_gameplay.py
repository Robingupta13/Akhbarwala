#!/usr/bin/env python3
"""Khabarwala: deterministic, original mobile gameplay concept animation.
This is a scripted visual prototype, not a recording of a playable build.
Run from repo root: python tools/gameplay_concept/render_gameplay.py --output ...
Requires Pillow, Python 3, FFmpeg. Optional soundtrack supplied via --audio.
"""
import argparse, io, math, os, random, subprocess, time
from functools import lru_cache
from multiprocessing import Pool
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W,H=720,1280
FPS=24
DURATION=48
ROOT=Path(__file__).resolve().parents[2]
FONTDIR=ROOT/'fonts'
INK='#173642'; TEAL='#117F82'; CYAN='#5AF4F2'; GOLD='#FFCA50'; CREAM='#FFF3D4'; AMBER='#FFB340'; CORAL='#FA745F'; WHITE='#FFFFFF'
F=755
PITCH=.365; C=math.cos(PITCH); S=math.sin(PITCH)
LANE=1.7

@lru_cache(maxsize=100)
def font(size, face='bold'):
    names={'bold':('dm-sans','DMSans_700Bold.ttf'),'regular':('dm-sans','DMSans_400Regular.ttf'),'display':('barlow-condensed','BarlowCondensed_700Bold.ttf')}
    d,n=names[face]
    return ImageFont.truetype(str(FONTDIR/d/n),size)

def color(c):
    return tuple(int(c.lstrip('#')[i:i+2],16) for i in (0,2,4)) if isinstance(c,str) else c

def shade(c,k):
    return tuple(max(0,min(255,int(v*k))) for v in color(c)[:3])

def mix(a,b,f):
    return tuple(round(x*(1-f)+y*f) for x,y in zip(color(a),color(b)))

def smooth(x): 
    x=max(0,min(1,x));return x*x*(3-2*x)

def clamp(x,a,b): return max(a,min(b,x))

def txt(d,pos,s,size,fill=WHITE,face='bold',anchor='la',stroke=0,stroke_fill=INK):
    d.text(pos,str(s),font=font(size,face),fill=fill,anchor=anchor,stroke_width=stroke,stroke_fill=stroke_fill)

def rounded(d,b,r,fill,outline=None,width=1): d.rounded_rectangle(b,r,fill=fill,outline=outline,width=width)

def bg_grad():
    im=Image.new('RGB',(W,H))
    d=ImageDraw.Draw(im)
    for y in range(H):
        k=min(1,y/550)
        d.line((0,y,W,y),fill=mix('#54BCD9','#FFE2A3',k))
    return im

SKY=bg_grad()
def distance(t):
    # Slowed approaches, a red crossing stop, then a fair recovery.
    table=[(0,5.0),(5.65,3.5),(6.65,5.0),(9.5,3.5),(10.6,5.0),
           (12.75,3.7),(13.65,5.0),(16.85,3.0),(17.65,0.0),(19.1,4.5),
           (20,5.0),(21.1,3.8),(22.5,5.0),(25.7,1.5),(26.8,5.0),
           (29.25,3.1),(30.4,5.0),(33.6,3.8),(34.6,5.0),(39.0,3.5),(40.05,5.0)]
    if t<=0:return 0
    out=0
    for i,(st,v) in enumerate(table):
        en=table[i+1][0] if i+1<len(table) else t
        out+=max(0,min(t,en)-st)*v
        if t<=en:break
    return out

# (start time, new lane); actual movement is a 0.32s one-slot ease.
SHIFTS=[(3.5,1),(7.15,0),(7.75,-1),(11.5,0),(12.0,1),(14.3,0),
        (20.45,-1),(24.75,0),(27.35,1),(32.1,0),(32.65,-1),(37.35,0),(38.0,1)]
def lane_at(t):
    prev=0
    for start,lane in SHIFTS:
        if t<start:return prev*LANE
        if t<start+.32:return (prev+(lane-prev)*smooth((t-start)/.32))*LANE
        prev=lane
    return prev*LANE

STOPS=[
    (6.15,1,'CHAI STALL','PERFECT DELIVERY',150,'standard'),
    (10.00,-1,'KIRANA SHOP','DELIVERED',125,'standard'),
    (13.20,1,'FLOWER SELLER','PERFECT DELIVERY',200,'standard'),
    (23.75,1,'SNACK SHOP','MISSED',0,'miss'),
    (30.00,1,'FRAGILE CRATE','PERFECT DELIVERY',200,'fragile'),
    (34.20,-1,'PRIORITY DROP','ON TIME + PERFECT',205,'priority'),
    (39.60,1,'SNACK SHOP RETRY','PERFECT DELIVERY',200,'standard')
]
def stop_z(event_t):return distance(event_t)
HAZARDS=[
    ('cone',0,8.4,'CONES'), ('puddle',1,8.8,'PUDDLE'),
    ('cart',0,14.02,'MOVING CART'), ('rickshaw',1,15.1,'PARKED AUTO'),
    ('crossing',0,17.6,'SIGNAL CROSSING'), ('gate',1,22.0,'NARROW LANE'),
    ('barrier',0,25.7,'ROAD BARRIER'), ('puddle',0,28.15,'WET COBBLES'),
    ('scooter',-1,36.9,'PARKED SCOOTER')
]
HINTS=[
(0.2,3.0,'AUTO-RIDE  •  TAP LEFT OR RIGHT','cyan'),(3.5,5.1,'MOVE RIGHT TO THE DELIVERY LANE','cyan'),
(7.45,8.95,'DODGE CONES & PUDDLES','amber'),(11.0,12.4,'SHIFT TO THE SAFE LANE','cyan'),
(13.55,15.0,'MOVING CART  •  KEEP CLEAR','amber'),(15.0,16.3,'PARKED AUTO  •  STAY CENTRE','amber'),
(16.55,19.05,'RED SIGNAL  •  AUTO-STOP','amber'),(19.1,20.05,'GREEN SIGNAL  •  AUTO-RESUME','cyan'),
(20.4,22.8,'NARROW GATE  •  MERGE LEFT','amber'),(23.6,24.85,'MISSED STOP  •  STREAK RESET','amber'),
(25.65,26.85,'RECOVERING  •  1 STABILITY LOST','coral'),(27.4,28.85,'WET COBBLES  •  SAFE LANE RIGHT','amber'),
(29.1,29.8,'FRAGILE CARGO  •  AUTO-SLOW','cyan'),(32.6,33.85,'PRIORITY DROP  •  DELIVER ON TIME','cyan'),
(35.75,37.2,'SCOOTER AHEAD  •  KEEP CLEAR','amber'),(40.0,41.6,'ALL 6 REQUIRED STOPS COMPLETE','gold')]
def game_stats(t):
    points=0;n=0;streak=0
    events=sorted([(e[0],"drop",e) for e in STOPS]+[(25.7,'collision',None)])
    for et,typ,e in events:
        if t<et:break
        if typ=='collision':streak=0;continue
        if e[-1]=='miss':streak=0;continue
        n+=1;points+=e[3] and e[4];streak+=1
    return n,points,streak,3 if t<25.7 else 2

class Renderer:
    def __init__(self,t):
        self.t=t; self.z=distance(t);self.x=lane_at(t)
        self.camx=.52+.22*self.x
        self.camz=self.z-6.25;self.camy=4.28
        if 25.7<t<26.35:
            self.camx+=math.sin((t-25.7)*38)*.14*(1-(t-25.7)/.65)
        self.im=SKY.copy(); self.d=ImageDraw.Draw(self.im)
    def cv(self,p):
        x,y,z=p;dy=y-self.camy;dz=z-self.camz
        return x-self.camx,dy*C+dz*S,dz*C-dy*S
    def pp(self,p):
        a,b,c=self.cv(p)
        if c<.22:return None
        return (W/2+F*a/c, H*.478-F*b/c,c)
    def poly(self,pts,fill,outline=None,width=1):
        vv=[self.cv(p) for p in pts]
        # Near plane clipping prevents popping polygons.
        res=[]
        for a,b in zip(vv,vv[1:]+vv[:1]):
            ia=a[2]>=.25;ib=b[2]>=.25
            if ia:res.append(a)
            if ia!=ib:
                k=(.25-a[2])/(b[2]-a[2]);res.append(tuple(a[j]+(b[j]-a[j])*k for j in range(3)))
        if len(res)<3:return
        q=[(W/2+F*x/z,H*.478-F*y/z) for x,y,z in res]
        if max(x for x,y in q)<0 or min(x for x,y in q)>W or max(y for x,y in q)<0 or min(y for x,y in q)>H:return
        # Clamp distant clipped vertices to a generous viewport margin.
        q=[(clamp(x,-4000,4720),clamp(y,-4000,5280)) for x,y in q]
        self.d.polygon(q,fill=fill)
        if outline:self.d.line(q+[q[0]],fill=outline,width=width,joint='curve')
    def line(self,a,b,fill,w=.08):
        q=self.pp(a);r=self.pp(b)
        if q and r:
            ww=int(clamp(F*w/max(.3,(q[2]+r[2])/2),1,180))
            self.d.line((q[:2],r[:2]),fill=fill,width=ww)
            return q,r,ww
    def capsule(self,a,b,fill,w,highlight=True):
        q=self.pp(a);r=self.pp(b)
        if not (q and r):return
        k=int(clamp(F*w/((q[2]+r[2])/2),2,260));rad=k/2
        self.d.line((q[:2],r[:2]), fill=fill,width=k)
        for x,y,_ in (q,r):self.d.ellipse((x-rad,y-rad,x+rad,y+rad),fill=fill)
        if highlight and k>9:
            sh=shade(fill,1.15)
            self.d.line(((q[0]-k*.14,q[1]-k*.12),(r[0]-k*.14,r[1]-k*.12)),fill=sh,width=max(2,k//5))
    def ball(self,p,r,fill,ratio=1.0,highlight=True):
        a=self.pp(p)
        if not a:return
        x,y,z=a; rr=F*r/z
        if rr<.3 or x+rr<0 or x-rr>W or y+rr<0 or y-rr>H:return
        self.d.ellipse((x-rr,y-rr*ratio,x+rr,y+rr*ratio),fill=shade(fill,.76))
        self.d.ellipse((x-rr*.96,y-rr*.96*ratio,x+rr*.8,y+rr*.79*ratio),fill=fill)
        if highlight and rr>3:
            self.d.ellipse((x-rr*.64,y-rr*.75*ratio,x+rr*.02,y-rr*.2*ratio),fill=shade(fill,1.17))
    def ring(self,x,y,z,rx,rz,fill,width=.04):
        pts=[(x+math.cos(i*math.tau/32)*rx,y,z+math.sin(i*math.tau/32)*rz) for i in range(32)]
        for a,b in zip(pts,pts[1:]+pts[:1]):self.line(a,b,fill,width)
    def ground(self,x,z,rx,rz,fill,y=.015):
        self.poly([(x+rx*math.cos(i*math.tau/22),y,z+rz*math.sin(i*math.tau/22)) for i in range(22)],fill)
    def box(self,x,y,z,wx,hy,dz,c,trim=None):
        x1=x+wx;y1=y+hy;z1=z+dz
        faces=[
            ([(x,y,z),(x1,y,z),(x1,y1,z),(x,y1,z)],shade(c,.87)),
            ([(x,y,z),(x,y,z1),(x,y1,z1),(x,y1,z)],shade(c,.76)),
            ([(x1,y,z1),(x1,y,z),(x1,y1,z),(x1,y1,z1)],shade(c,.95)),
            ([(x,y,z1),(x1,y,z1),(x1,y1,z1),(x,y1,z1)],shade(c,.84)),
            ([(x,y1,z),(x1,y1,z),(x1,y1,z1),(x,y1,z1)],shade(c,1.12))]
        for p,col in sorted(faces,key=lambda k:sum(self.cv(pt)[2] for pt in k[0])/4,reverse=True):self.poly(p,col)
    def flat(self,x,y,z,w,h,c,side):
        self.poly([(x,y,z),(x,y,z+w),(x,y+h,z+w),(x,y+h,z)],c)
    def arch(self,x,z,w,h,c,side,base=.4):
        pts=[(x,base,z),(x,base,z+w),(x,base+h*.57,z+w)]
        for a in range(8):
            a=a*math.pi/7;pts.append((x,base+h*.57+math.sin(a)*h*.43,z+w*.5+math.cos(a)*w*.5))
        pts.append((x,base+h*.57,z))
        self.poly(pts,c)
    def sky(self):
        # Golden sun, drifting clouds and distant architecture.
        d=self.d
        d.ellipse((492,148,578,234),fill='#FFF0A3')
        for cx,cy,r in [(65,130,38),(210,95,26),(470,90,26),(640,177,32),(350,155,20)]:
            shift=math.sin(self.z*.006+cx)*8
            for ox,oy,rr in [(-r*.6,0,r*.6),(0,-r*.28,r),(.8*r,.05*r,r*.64)]:
                d.ellipse((cx+ox+shift-rr,cy+oy-rr*.38,cx+ox+shift+rr,cy+oy+rr*.38),fill='#E7F7F2')
        d.polygon([(0,330),(0,275),(80,240),(125,270),(220,215),(300,275),(360,235),(450,273),(540,222),(650,277),(720,230),(720,380)],fill='#B0C6B3')
    def road(self):
        # Real world-space tiled pavement, 3 lanes, alternating curbs and scuff marks.
        start=math.floor((self.camz+0.5)/3)*3
        zlist=list(range(int(start),int(self.z+115),3))
        for z in reversed(zlist):
            zn=z+3
            rc=mix('#777B83','#C2A5A0',.1 if (z//3)%2==0 else .14)
            self.poly([(-3.15,0,z),(3.15,0,z),(3.15,0,zn),(-3.15,0,zn)],rc)
            for s in (-1,1):
                self.poly([(s*3.15,.03,z),(s*5.7,.03,z),(s*5.7,.03,zn),(s*3.15,.03,zn)],'#D6AD86' if (z//3)%2 else '#E7C5A4')
                # Sidewalk slab seams, yellow/cream curb.
                self.line((s*3.5,.05,z),(s*5.7,.05,z),'#AB987F',.018)
                self.poly([(s*3.13,.04,z),(s*3.42,.12,z),(s*3.42,.12,zn),(s*3.13,.04,zn)],'#F5CC60' if (z//3)%2 else '#FFF0CC')
                self.line((s*3.13,.03,z),(s*3.13,.03,zn),'#646C73',.026)
            if z%6==0:
                for x in (-.85,.85):
                    self.poly([(x-.032,.012,z),(x+.032,.012,z),(x+.032,.012,z+1.6),(x-.032,.012,z+1.6)],'#F4DFB8')
            # Sparse road texture at fixed positions, not screen noise.
            if z%9==0:
                self.line((-3.0,.016,z+.7),(-2.5,.016,z+.9),'#777379',.022)
            # Low-contrast fixed paving detail and roadside shading.
            for sx in (-1,1):
                self.poly([(sx*3.12,.014,z),(sx*2.82,.014,z+.45),(sx*2.86,.014,zn),(sx*3.12,.014,zn)],'#6C7179')
            if z%12==0:
                self.poly([(-3.1,.013,z),(-1.85,.013,z+.62),(-1.52,.013,z+2.2),(-3.1,.013,z+1.5)],'#6E737A')
            for j in range(3):
                a=-2.7+j*2.2+(.3 if z%6 else -.25)
                self.line((a,.018,z+.65+j*.45),(a+.29,.018,z+.68+j*.45),'#8A8686',.013)
        # Perspective gateway beyond the near street, original architectural motif.
        z=self.z+80
        for side in (-1,1):self.box(side*3.8-0.8,0,z,1.5,7.6,2.8,'#D5A381')
        self.box(-4.5,6.4,z,9.0,1.2,2.8,'#EBBE99')
    def building(self,z,s,idx):
        rng=random.Random(idx*31+s*9871)
        basec=rng.choice(['#D99376','#DDA46D','#EEBE83','#E8B3A1','#D3C18F','#7CAC9D','#D58E8B','#F1CB94'])
        trim=rng.choice(['#1A8684','#A54D47','#317D84','#B96A4F','#416F83'])
        z0=z; depth=5.85; inner=s*5.15; outer=s*9.4; x=min(inner,outer); wid=abs(outer-inner)
        h=rng.choice([5.7,6.4,7.0,7.8])
        self.box(x,.12,z0,wid,h,depth,basec)
        self.box(x-.09,.12+h,z0-.11,wid+.18,.26,depth+.22,shade(basec,1.09))
        self.box(x-.03,3.18,z0-.04,wid+.06,.16,depth+.08,shade(basec,1.08))
        wall=inner-s*.03
        # Recessed arch door and dark richly colored shutter.
        for p in (0.6,3.35):
            self.arch(wall,z0+p,1.95,2.65,shade(basec,1.19),s,.26)
            self.arch(wall-s*.018,z0+p+.16,1.63,2.40,shade(trim,.52),s,.28)
            if p>2:
                self.flat(wall-s*.03,.26,z0+p+.18,1.58,1.57,trim,s)
                for j in range(1,8):
                    self.line((wall-s*.04,.26+j*.18,z0+p+.17),(wall-s*.04,.26+j*.18,z0+p+1.77),shade(trim,.73),.022)
            else:
                self.flat(wall-s*.035,1.55,z0+p+.14,1.6,.13,'#E7B977',s)
        # Upper arched jharokha windows and balcony railing.
        for p in (.8,3.5):
            self.arch(wall,z0+p,1.3,1.72,shade(basec,1.13),s,3.72)
            self.arch(wall-s*.022,z0+p+.12,1.06,1.5,'#3A5960',s,3.76)
            for j in range(3):
                self.line((wall-s*.032,3.82,z0+p+.3+j*.27),(wall-s*.032,4.94,z0+p+.3+j*.27),shade(basec,.7),.035)
            self.box(min(inner-s*.55,inner),3.55,z0+p-.05,.55,.13,1.55,trim)
            self.line((inner-s*.52,3.79,z0+p-.05),(inner-s*.52,3.79,z0+p+1.5),shade(trim,1.23),.05)
            for k in range(6):self.line((inner-s*.52,3.66,z0+p+k*.27),(inner-s*.52,3.80,z0+p+k*.27),trim,.045)
        # Bold striped awning angled outward.
        awning=rng.choice(['#DB694E','#E4A735','#238A86','#C96177','#605F9B'])
        wi=2.3
        for j in range(8):
            za=z0+.12+j*wi/8;zb=za+wi/8
            self.poly([(inner-s*.01,2.84,za),(inner-s*.95,2.39,za),(inner-s*.95,2.39,zb),(inner-s*.01,2.84,zb)],awning if j%2==0 else '#F5E0B7')
            self.poly([(inner-s*.95,2.39,za),(inner-s*.95,2.18,za),(inner-s*.95,2.18,zb),(inner-s*.95,2.39,zb)],shade(awning,.85) if j%2==0 else '#E7CFA8')
        self.line((inner-s*.95,2.42,z0+.12),(inner-s*.95,.15,z0+.12),trim,.07)
        self.line((inner-s*.95,2.42,z0+2.42),(inner-s*.95,.15,z0+2.42),trim,.07)
        # Signboard on the wall; labels only legible near the viewer.
        self.flat(wall-s*.06,2.92,z0+.3,2.03,.39,trim,s)
        # Amber lanterns and produce stand.
        for zz in [z0+.44,z0+2.15]:
            self.line((inner-s*.74,2.54,zz),(inner-s*.74,2.32,zz),shade(trim,.58),.025)
            self.ball((inner-s*.74,2.24,zz),.13,'#FFD96D',1.15)
        self.box(min(inner-s*1.12,inner-s*.25),.12,z0+.54,.85,.65,1.75,shade(trim,.85))
        self.box(min(inner-s*1.17,inner-s*.20),.77,z0+.50,.96,.1,1.83,'#F2C48C')
        for j in range(6):
            for k in range(2):self.ball((inner-s*(.37+k*.30),.92,z0+.67+j*.27),.115,rng.choice(['#EFAD2F','#D96E47','#74AB4D']),.95,False)
        # Planter and flowering greenery.
        zz=z0+4.93;px=inner-s*.85
        self.box(px-.23,.11,zz-.23,.46,.42,.46,'#A56448')
        self.ball((px,.57,zz),.29,'#438C53',.85)
        for j in range(6):
            q=(px+math.cos(j)*.22,.75+.12*math.sin(j*2),zz+.21*math.sin(j))
            self.ball(q,.16,rng.choice(['#7FB653','#3A8754','#A5C25D']),.8,False)
        if idx%3==0:
            for j in range(4):self.ball((inner-s*.25,4.7+j*.22,z0+5.35),.22,'#D94C83',.8)
        if h>6.6:
            # Terracotta rooftop water tower and stylized parapets.
            self.box(x+wid*.5-.55,h+.12,z0+3,.9,.75,1.0,'#447E79')
            self.ball((x+wid*.5-.12,h+.9,z0+3.52),.46,'#5A9790',.42)
    def flags(self,z):
        # Strings of marigold, pink and teal pennants high above the center lane.
        n=13
        for j in range(n):
            xa=-5.3+j*10.6/n; xb=-5.3+(j+1)*10.6/n
            ya=5.35-.72*(1-(xa/5.3)**2);yb=5.35-.72*(1-(xb/5.3)**2)
            self.line((xa,ya,z),(xb,yb,z),'#6B6553',.019)
            self.poly([(xa,ya,z),(xb-.08,yb,z),((xa+xb)/2,(ya+yb)/2-.42,z+.08*math.sin(self.t*3+j))],['#E5A92F','#D85C75','#178D92','#F1D58A'][j%4])
    def tree(self,x,z):
        self.capsule((x,.1,z),(x,3.1,z),'#926344',.25)
        for j,(dx,dy,dz) in enumerate([(-.4,3.0,0),(.36,3.4,.24),(0,3.8,-.3),(-.6,3.5,.31),(.65,3.0,-.2),(0,3.35,.65)]):
            self.ball((x+dx,dy,z+dz),.74,['#5B9B55','#76AE53','#9FC365','#4D8D50'][j%4],.76)
    def customer(self,x,z,shirt='#DB8646',wave=False):
        self.ground(x,z,.25,.22,'#AA8C70')
        self.capsule((x-.10,.18,z),(x-.11,.8,z),'#354F5A',.14)
        self.capsule((x+.10,.18,z),(x+.11,.8,z),'#354F5A',.14)
        self.capsule((x,.82,z),(x,1.35,z),shirt,.38)
        self.ball((x,1.61,z),.22,'#B97C4D',1.12)
        self.ball((x,1.72,z),.2,'#312C2A',.45)
        self.capsule((x-.18,1.26,z),(x-.36,1.0,z),'#B97C4D',.13)
        self.capsule((x+.18,1.26,z),(x+.38,1.82 if wave else 1.0,z),'#B97C4D',.13)
    def scenery(self):
        # Far-to-near modular buildings, awnings, trees, strings and sidewalks.
        start=int(math.floor((self.camz-2)/6))
        end=int(math.ceil((self.z+100)/6))
        for idx in range(end,start-1,-1):
            z=idx*6
            for s in (-1,1):
                self.building(z,s,idx)
                if (idx+s)%5==0:self.tree(s*4.35,z+4.3)
                if (idx+s)%4==0:self.customer(s*4.1,z+3.3,['#CF6C65','#4F9385','#E2AC49'][(idx+s)%3])
            if idx%4==3:self.flags(z+3.2)
    def cone(self,x,z):
        self.ground(x,z,.32,.30,'#5D6268')
        self.box(x-.28,.035,z-.24,.56,.08,.48,'#493F3D')
        for a,b,ra,rb,c in [(.10,.24,.24,.18,'#F08035'),(.24,.37,.18,.13,'#F8EDCD'),(.37,.62,.13,.025,'#F08035')]:
            for j in range(8):
                a0=j*math.tau/8;a1=(j+1)*math.tau/8
                self.poly([(x+ra*math.cos(a0),a,z+ra*math.sin(a0)),(x+ra*math.cos(a1),a,z+ra*math.sin(a1)),(x+rb*math.cos(a1),b,z+rb*math.sin(a1)),(x+rb*math.cos(a0),b,z+rb*math.sin(a0))],shade(c,.86+.16*math.cos(a0)))
    def puddle(self,x,z):
        self.ground(x,z,.79,.95,'#486B7B')
        self.ground(x+.12,z-.1,.58,.68,'#6996A2',.022)
        for j in range(3):self.line((x-.35,.026,z-.4+j*.22),(x+.28,.026,z-.35+j*.22),'#B6D1C6',.035)
    def wheel(self,x,y,z,r,thick=.1,c='#303C43'):
        # wheel in YZ plane, rim and spokes
        pts=[(x,y+math.cos(a*math.tau/24)*r,z+math.sin(a*math.tau/24)*r) for a in range(24)]
        for a,b in zip(pts,pts[1:]+pts[:1]):self.line(a,b,c,thick)
        for i in range(8):
            a=(i*math.tau/8+self.z*2.8)
            p=(x,y+math.cos(a)*r*.82,z+math.sin(a)*r*.82)
            self.line((x,y,z),p,'#D3B961',.017)
        self.ring(x,y,z,0.0,0.0,'#B8994D',.001)
        self.ball((x,y,z),.055,'#D0A849')
    def auto(self,x,z):
        self.ground(x,z,.88,1.5,'#596469')
        for xx in [-.56,.56]:self.wheel(x+xx,.29,z-.6,.28,.12)
        self.wheel(x,.3,z+.78,.28,.13)
        self.box(x-.67,.30,z-1,.1+1.2,.65,1.85,'#16846F')
        self.box(x-.64,.94,z-.88,1.28,.66,1.42,'#F7BA39')
        self.box(x-.67,1.60,z-.96,1.34,.14,1.58,'#EEAE2F')
        self.box(x-.52,1.03,z-.93,1.04,.43,.035,'#3B5B62')
        self.box(x-.49,.50,z-.99,.98,.21,.04,'#4E9B73')
        self.ball((x-.43,.65,z-1.05),.12,'#F37950')
        self.ball((x+.43,.65,z-1.05),.12,'#F37950')
        self.box(x-.22,.38,z-1.04,.44,.15,.05,'#FFF4DA')
    def cart(self,x,z):
        self.ground(x,z,.95,.85,'#61686B')
        for xx in [-.65,.65]:self.wheel(x+xx,.34,z,.33,.10)
        self.box(x-.8,.35,z-.64,1.6,.21,1.28,'#987553')
        self.box(x-.8,.57,z-.65,1.6,.42,1.30,'#C99056')
        self.box(x-.72,.96,z-.55,1.44,.09,1.08,'#E7B773')
        for a in range(4):
            for b in range(3):self.ball((x-.53+a*.35,1.09,z-.39+b*.38),.16,['#F2B53F','#D97944','#82A64D'][(a+b)%3],.8)
        self.capsule((x-.77,.58,z+.6),(x-.77,.80,z+1.3),'#996B46',.075)
        self.capsule((x+.77,.58,z+.6),(x+.77,.80,z+1.3),'#996B46',.075)
        self.ball((x+.74,1.38,z),.12,'#FFAE39')
    def barrier(self,x,z,w=1.0):
        self.ground(x,z,w*.58,.30,'#5B6266')
        for xx in (x-w/2+.12,x+w/2-.12):
            self.box(xx-.08,.04,z-.13,.16,.86,.22,'#6C5745')
            self.box(xx-.14,.04,z-.25,.28,.08,.5,'#806B51')
        for j in range(6):
            self.box(x-w/2+j*w/6,.47,z-.08,w/6,.23,.16,'#F09A32' if j%2==0 else '#F8E9C3')
    def scooter(self,x,z):
        self.ground(x,z,.46,.8,'#5B6468')
        self.wheel(x,.25,z-.55,.23,.13);self.wheel(x,.25,z+.55,.23,.13)
        self.box(x-.19,.28,z-.61,.38,.43,.92,'#D96B66')
        self.box(x-.20,.69,z-.43,.40,.09,.54,'#32474D')
        self.capsule((x,.56,z+.42),(x,1.05,z+.60),'#D96B66',.14)
        self.capsule((x-.26,1.05,z+.60),(x+.26,1.05,z+.60),'#30373C',.075)
        self.ball((x,.9,z+.63),.15,'#FFF0BF')
    def crossing(self,z):
        # Zebra, stop line, posts/traffic light and gated pedestrian animation.
        for j in range(6):
            x=-2.9+j*.98
            self.poly([(x,.02,z),(x+.50,.02,z),(x+.5,.02,z+1.4),(x,.02,z+1.4)],'#E8DFCA')
        self.line((-3,.025,z-.6),(3,.025,z-.6),'#F5E5C3',.10)
        red=self.t<19.1
        for s in (-1,1):
            x=s*3.4
            self.capsule((x,.08,z),(x,2.1,z),'#3F5559',.08)
            self.box(x-.16,1.85,z-.14,.32,.60,.28,'#33454B')
            self.ball((x,2.27,z-.16),.10,'#FA695C' if red else '#693D3C')
            self.ball((x,2.01,z-.16),.10,'#3D6E52' if red else '#76E879')
        # Visible walkers on their authored path; safely cleared before bike resumes.
        if 16.1<self.t<19.1:
            p=smooth((self.t-16.1)/3)
            self.customer(-3.5+7*p,z+.32,'#F5C65D')
            self.customer(3.5-7*p,z+.95,'#7F9EC3')
    def marker(self,x,z,label,kind='amber',y=1.28):
        p=self.pp((x,y,z))
        if not p:return
        x,y,depth=p
        if not (30<x<W-30 and 190<y<H*.8):return
        size=int(clamp(23-depth*.25,12,21))
        fill=AMBER if kind=='amber' else CYAN
        w=font(size).getlength(label)+42
        w=max(w,68); x=clamp(x,w/2+6,W-w/2-6)
        rounded(self.d,(x-w/2,y-17,x+w/2,y+18),12,INK,fill,2)
        if kind=='amber':
            self.d.polygon([(x-w/2+11,y+8),(x-w/2+21,y-9),(x-w/2+31,y+8)],fill=AMBER)
            txt(self.d,(x-w/2+21,y+2),'!',12,INK,anchor='mm')
        else:
            self.d.ellipse((x-w/2+13,y-7,x-w/2+28,y+8),fill=fill)
        txt(self.d,(x+9,y+1),label,size,fill,anchor='mm')
    def pad(self,stop):
        et,ln,name,typ,points,cargo=stop
        z=stop_z(et);x=ln*LANE
        if self.t>=et:return
        active=abs(self.t-et)<.65
        gold=active and abs(self.t-et)<.20 and typ!='MISSED'
        co=GOLD if gold else CYAN
        self.ground(x,z,.72,1.37,'#247E86')
        self.ring(x,.025,z,.72,1.37,co,.075)
        self.ring(x,.03,z,.52,.98,'#B7FCF1',.04)
        for i in range(3):
            zz=z-2.2-i*1.05
            self.poly([(x-.47,.04,zz),(x,.04,zz+.6),(x+.47,.04,zz),(x+.24,.04,zz-.16),(x,.04,zz+.16),(x-.24,.04,zz-.16)],'#64DAD9')
        # Floating parcel / rolled newspaper pictogram; geometric wireframe.
        y=.66+.085*math.sin(self.t*5); sz=.39
        self.box(x-sz/2,y,z-sz/2,sz,sz,sz,'#F9E3AE')
        self.line((x,y+sz+.015,z-sz/2),(x,y+sz+.015,z+sz/2),'#946F45',.035)
        self.customer(ln*3.9,z+.2,'#E7A455',active)
        if z-self.z<22 and z-self.z>3.6 and not any(self.t<q[0]<et for q in STOPS) and not any(0<self.t-e[0]<1.15 for e in STOPS):self.marker(x,z,'DROP • '+name,'cyan',1.48)
    def obstacles(self):
        objects=[]
        for kind,lane,et,label in HAZARDS:
            z=distance(et)
            if kind=='crossing':z=distance(17.65)+2.35
            if not self.camz-1<z<self.z+42:continue
            x=lane*LANE
            if kind=='cart':
                x=-2.9+2.65*smooth((self.t-11.2)/3.2)
            if kind=='gate':
                objects.append((z,kind,x,et,label))
            else:objects.append((z,kind,x,et,label))
        # Draw visible road sports and pad objects back-to-front; rider inserted in painter order.
        visible=[]
        for item in STOPS:
            z=stop_z(item[0])
            if self.camz-1<z<self.z+48 and self.t<item[0]+.5:visible.append((z,'pad',item))
        visible += [(p[0],'haz',p) for p in objects]
        visible.append((self.z,'rider',None))
        for z,kind,p in sorted(visible,key=lambda o:o[0],reverse=True):
            if kind=='rider':self.rider();continue
            if kind=='pad':self.pad(p);continue
            z,k,x,et,lbl=p
            if k=='barrier' and self.t>et+.07:
                continue  # brief arcade recovery removes the contacted barrier from the foreground
            if k=='cone':
                self.cone(x,z);self.cone(x+.45,z+.6)
            elif k=='puddle':self.puddle(x,z)
            elif k=='cart':self.cart(x,z)
            elif k=='rickshaw':self.auto(x,z)
            elif k=='scooter':self.scooter(x,z)
            elif k=='barrier':self.barrier(x,z,1.3)
            elif k=='gate':
                self.barrier(.6,z,1.25);self.barrier(2.0,z,1.7)
                self.poly([(-2.3,.02,z-1.8),(-1.7,.02,z-1.1),(-1.1,.02,z-1.8),(-1.35,.02,z-2),(-1.7,.02,z-1.5),(-2.05,.02,z-2)],'#E2E2A8')
            elif k=='crossing':self.crossing(z)
            if 3.6<z-self.z<16 and k!='puddle' and not any(3.6<q[0]-self.z<z-self.z and q[1]!='puddle' for q in objects) and not any(0<self.t-e[0]<1.05 for e in STOPS):
                self.marker(x,z,lbl,'amber',1.85 if k in ['cart','rickshaw','crossing'] else 1.45)
        # Animated handoff to side of the road and points near rider.
        for e in STOPS:
            et,ln,nm,ty,p,cargo=e
            if ty!='MISSED' and 0<self.t-et<.58:
                q=smooth((self.t-et)/.58);x=self.x*(1-q)+ln*3.8*q;z=self.z*(1-q)+stop_z(et)*q
                y=1.0+math.sin(math.pi*q)*.85
                self.box(x-.18,y,z-.13,.36,.26,.26,'#F9E5B4')
                self.line((x,y+.27,z-.13),(x,y+.27,z+.13),'#A67943',.03)
    def rider(self):
        x,z=self.x,self.z
        lean=0
        for ts,ln in SHIFTS:
            if ts<self.t<ts+.34:lean=.12*math.sin(math.pi*(self.t-ts)/.34)* (1 if lane_at(ts+.34)>lane_at(ts) else -1);break
        if 25.7<self.t<26.6:lean+=.11*math.sin((self.t-25.7)*12)
        self.ground(x,z-.15,.45,1.12,'#50595E')
        # Front wheel and rear wheel, compact teal frame.
        fw=(x,.37,z+.71);rw=(x,.37,z-.64)
        self.wheel(*fw,.37,.115);self.wheel(*rw,.37,.13)
        saddle=(x,.96,z-.16);axle=(x,.42,z+.01);head=(x,.92,z+.52)
        for a,b in [(rw,saddle),(rw,axle),(axle,saddle),(axle,head),(head,fw),(saddle,head)]:
            self.capsule(a,b,'#168B8A',.10)
        self.capsule((x,.94,z+.52),(x,1.20,z+.64),'#E4B841',.085)
        self.capsule((x-.40,1.2,z+.65),(x+.40,1.2,z+.65),'#30494E',.075)
        self.box(x-.19,.94,z-.36,.38,.09,.36,'#2B3941')
        self.box(x-.22,.83,z-.88,.44,.075,.69,'#197E80')
        self.ball((x,.81,z-.94),.125,'#E74E44',.6)
        # Pedaling legs, rounded shoes and body proportions.
        phase=self.z*4.7
        for s in (-1,1):
            ph=phase+(math.pi if s==1 else 0)
            hip=(x+s*.19,.98,z-.1)
            ankle=(x+s*.29,.47+.17*math.cos(ph),z+.03+.17*math.sin(ph))
            knee=(x+s*.25,.78+.1*math.cos(ph),z+.29+.14*math.sin(ph))
            self.capsule(hip,knee,'#334E71',.23); self.capsule(knee,ankle,'#293E5E',.18)
            self.box(ankle[0]-.12,ankle[1]-.065,ankle[2]-.11,.24,.12,.31,'#F4E5CE')
            self.box(ankle[0]-.125,ankle[1]+.03,ankle[2]-.09,.25,.045,.20,'#E76551')
        self.capsule((x,.99,z-.14),(x+lean,1.42,z), '#188A8E',.59)
        for s in (-1,1):
            shoulder=(x+lean+s*.31,1.41,z+.01)
            elbow=(x+s*.41,1.23,z+.38)
            hand=(x+s*.37,1.20,z+.66)
            self.capsule(shoulder,elbow,'#168B8A',.235)
            self.capsule(elbow,hand,'#D49765',.155)
            self.ball(hand,.11,'#D49765',.82)
        self.ball((x+lean,1.66,z+.06),.26,'#D89C63',1.13)
        # Helmet with rear strap, saffron and golden highlight.
        self.ball((x+lean,1.83,z+.04),.31,'#F2B82F',.79)
        self.box(x+lean-.23,1.68,z-.19,.46,.075,.14,'#D99A25')
        self.ball((x+lean,1.72,z-.2),.057,'#343D3F',.55)
        # Newspaper bag on rider back; bright saffron with newspaper seal.
        self.box(x+lean-.33,1.05,z-.49,.66,.57,.27,'#F4B638')
        self.box(x+lean-.31,1.06,z-.51,.62,.10,.025,'#1A777D')
        for j in range(5):
            xx=x+lean-.25+j*.13
            self.poly([(xx,1.08,z-.523),(xx+.07,1.15,z-.523),(xx+.13,1.08,z-.523)], '#DF6359')
        self.box(x+lean-.17,1.30,z-.524,.34,.20,.028,'#FFF2C5')
        for j in range(3):self.line((x+lean-.12,1.34+j*.041,z-.555),(x+lean+.12,1.34+j*.041,z-.555),'#637D7E',.014)
    def render(self):
        self.sky();self.road();self.scenery();self.obstacles();return self.im

def rect_tone(im,box,fill,alpha=180,r=0):
    layer=Image.new('RGBA',im.size)
    d=ImageDraw.Draw(layer); rgba=(*color(fill)[:3],alpha)
    if r:d.rounded_rectangle(box,r,fill=rgba)
    else:d.rectangle(box,fill=rgba)
    im.paste(layer,(0,0),layer)
def icon_paper(d,x,y,s=24,col=CREAM):
    p=[(x-s*.42,y-s*.42),(x+s*.38,y-s*.42),(x+s*.38,y+s*.42),(x-s*.42,y+s*.42)]
    d.polygon(p,fill=col)
    d.line((x-s*.26,y-s*.19,x+s*.22,y-s*.19),fill=INK,width=max(2,int(s*.10)))
    for j in range(3):d.line((x-s*.26,y+s*.0+j*s*.105,x+s*.22,y+s*.0+j*s*.105),fill=INK,width=max(1,int(s*.06)))

def tap(d,x,y,r,pulse,main,kind):
    # Large touch hit targets; rings visualize the scripted user press.
    if pulse:
        for rr,cc in [(r+13,CREAM),(r+6,main)]:d.ellipse((x-rr,y-rr,x+rr,y+rr),outline=cc,width=3)
    d.ellipse((x-r,y-r+6,x+r,y+r+6),fill='#0E3038')
    d.ellipse((x-r,y-r,x+r,y+r),fill=main,outline=CREAM,width=3)
    d.ellipse((x-r+8,y-r+8,x+r-8,y+r-8),outline=shade(main,1.25),width=2)
    if kind in ['LEFT','RIGHT']:
        s=1 if kind=='RIGHT' else -1
        pts=[(x-s*27,y-18),(x+s*1,y-18),(x+s*1,y-36),(x+s*30,y-6),(x+s*1,y+24),(x+s*1,y+7),(x-s*27,y+7)]
        d.polygon(pts,fill=CREAM)
        txt(d,(x,y+34),kind,19,CREAM,anchor='mm')
    else:
        icon_paper(d,x,y-12,47,INK)
        # Paper pictogram on gold/cyan using white internal lines.
        d.rectangle((x-17,y-29,x+17,y+6),fill=CREAM,outline=INK,width=2)
        for j in range(4):d.line((x-11,y-22+j*6,x+11,y-22+j*6),fill=INK,width=2)
        txt(d,(x,y+33),'DELIVER',20,INK,anchor='mm')

def hud(im,t):
    d=ImageDraw.Draw(im);n,pts,streak,stability=game_stats(t)
    # Sparse in-game HUD: top left progress/time, top right score/stability and pause.
    rect_tone(im,(0,0,W,180),INK,52);d=ImageDraw.Draw(im)
    rounded(d,(22,28,256,142),23,INK,'#90B5B3',2)
    icon_paper(d,58,67,35)
    txt(d,(89,43),f'{n} / 6',44,WHITE)
    timer=max(0,180-int(t));mins,secs=divmod(timer,60)
    txt(d,(89,101),f'{mins:02d}:{secs:02d}',25,GOLD)
    rounded(d,(416,28,622,142),23,INK,'#90B5B3',2)
    txt(d,(607,40),f'{pts:,}',40,WHITE,anchor='ra')
    for i in range(3):d.ellipse((434+i*21,108,448+i*21,122),fill=CYAN if i<stability else '#6B7E80')
    txt(d,(608,108),f'×{1+min(streak,4)*.25:g}',23,GOLD,anchor='rm')
    d.ellipse((637,37,697,97),fill=INK,outline=CREAM,width=3);rounded(d,(657,52,664,80),3,CREAM);rounded(d,(671,52,678,80),3,CREAM)
    txt(d,(28,161),'DILLI BAZAAR  /  MORNING SHIFT',19,CREAM,anchor='la',stroke=2,stroke_fill='#38555C')
    # Situational one-line hints, never cover lane gaps or player.
    active=next((h for h in HINTS if h[0]<=t<h[1]),None)
    ready_stop=next((e for e in STOPS if e[-1]!='miss' and e[0]-.64<t<=e[0]+.02),None)
    if ready_stop:
        label='TAP DELIVER   •   '+ready_stop[2]
        active=(0,0,label,'cyan')
    if active:
        text=active[2]; co={'cyan':CYAN,'amber':AMBER,'coral':CORAL,'gold':GOLD}[active[3]]
        ww=min(674,max(320,int(font(22).getlength(text)+42)))
        rounded(d,((W-ww)/2,205,(W+ww)/2,254),18,INK,co,2)
        txt(d,(W/2,230),text,21,co,anchor='mm')
    # Subtle bottom fade for finger controls.
    layer=Image.new('RGBA',im.size);ld=ImageDraw.Draw(layer)
    for y in range(1055,H):ld.line((0,y,W,y),fill=(16,45,52,int(155*(y-1055)/(H-1055))))
    im.paste(layer,(0,0),layer);d=ImageDraw.Draw(im)
    lp=any(0<=t-ts<.30 and lane_at(ts+.34)<lane_at(ts) for ts,ln in SHIFTS)
    rp=any(0<=t-ts<.30 and lane_at(ts+.34)>lane_at(ts) for ts,ln in SHIFTS)
    dp=any(0<=t-e[0]<.28 and e[4]>0 for e in STOPS)
    tap(d,95,1175,69,lp,'#24978F' if lp else '#167478','LEFT')
    tap(d,257,1175,69,rp,'#24978F' if rp else '#167478','RIGHT')
    tap(d,612,1171,81,dp,GOLD if ready_stop or dp else '#D7AC55','DELIVER')
    if ready_stop:
        d.ellipse((518,1078,706,1266), outline=CYAN,width=5)
        rounded(d,(561,1054,663,1089),14,INK,CYAN,2);txt(d,(612,1071),'READY',21,CYAN,anchor='mm')
    # Positive-feedback popups and missed/collision indicators.
    for e in STOPS:
        et,ln,nm,ty,p,cargo=e
        dt=t-et
        if .0<=dt<1.15:
            yy=435-60*smooth(dt/1.15)
            if ty=='MISSED':
                rounded(d,(155,yy,565,yy+73),18,INK,AMBER,2)
                txt(d,(360,yy+28),'MISSED DELIVERY',30,AMBER,anchor='mm')
                txt(d,(360,yy+54),'Automatic route continues',17,CREAM,anchor='mm')
            else:
                fill=GOLD if 'PERFECT'in ty else CYAN
                txt(d,(W/2,yy),f'+{p}',76,fill,'display','mm',4,INK)
                txt(d,(W/2,yy+54),ty,26,CREAM,'bold','mm',3,INK)
                for i in range(9):
                    a=i*math.tau/9;dist=60+85*dt;xx=360+math.cos(a)*dist;yyy=yy+math.sin(a)*dist
                    sz=4+3*(1-dt)
                    d.polygon([(xx,yyy-sz),(xx+sz,yyy),(xx,yyy+sz),(xx-sz,yyy)],fill=fill)
    if 25.7<=t<26.4:
        ld=Image.new('RGBA',im.size);p=ImageDraw.Draw(ld)
        for i in range(0,22,2):p.rectangle((i,i,W-i-1,H-i-1),outline=(250,105,90,int(180*(1-(t-25.7)/.7)*(1-i/26))),width=2)
        im.paste(ld,(0,0),ld)
    return im

@lru_cache(maxsize=1)
def hero():
    # Original project artwork, top-left hero panel used as the opening menu background.
    a=Image.open(ROOT/'generated_images/exec-8f0e44ff-a186-4eff-a5d7-0814364fd759.png').convert('RGB')
    wi,hi=a.size; a=a.crop((0,0,wi//2-5,hi//2-5))
    # Cover composition, preserving the original panel without changing its illustration.
    k=max(W/a.width,H/a.height)
    a=a.resize((int(a.width*k),int(a.height*k)),Image.Resampling.LANCZOS)
    return a.crop(((a.width-W)//2,(a.height-H)//2,(a.width+W)//2,(a.height+H)//2))

@lru_cache(maxsize=1)
def wordmark():
    return Image.open(ROOT/'media/branding/Khabarwala_Wordmark.png').convert('RGBA').resize((672,263),Image.Resampling.LANCZOS)

def menu(t):
    im=hero().copy()
    # Readable title and one-click start in the UI book's marigold/ink palette.
    overlay=Image.new('RGBA',im.size);ld=ImageDraw.Draw(overlay)
    for y in range(H):
        a=round(180*max(0,1-y/480)+160*max(0,(y-850)/430))
        ld.line((0,y,W,y),fill=(18,43,50,min(225,a)))
    im.paste(overlay,(0,0),overlay);d=ImageDraw.Draw(im)
    mark=wordmark();im.paste(mark,((W-mark.width)//2,37),mark);d=ImageDraw.Draw(im)
    txt(d,(W/2,300),'INDIAN NEWSPAPER DELIVERY',25,CREAM,'bold','mt',2,INK)
    pressed=t>2.35
    y=1003+(5 if pressed else 0)
    rounded(d,(115,y+8,605,y+110),35,'#744B2B')
    rounded(d,(115,y,605,y+98),35,'#FFE184' if pressed else GOLD,CREAM,3)
    d.polygon([(277,y+24),(277,y+72),(311,y+48)],fill=INK)
    txt(d,(380,y+48),'PLAY',52,INK,'display','mm')
    rounded(d,(116,1138,348,1199),23,INK,CREAM,2);rounded(d,(372,1138,604,1199),23,INK,CREAM,2)
    txt(d,(232,1168),'DISTRICTS',24,CREAM,anchor='mm');txt(d,(488,1168),'SETTINGS',24,CREAM,anchor='mm')
    if pressed:
        radius=32+40*smooth((t-2.35)/.35);d.ellipse((360-radius,y+48-radius,360+radius,y+48+radius),outline=WHITE,width=4)
    return im

def results(t):
    im=Renderer(40.95).render();rect_tone(im,(0,0,W,H),INK,214);d=ImageDraw.Draw(im)
    # A short radiant entrance settles into static rewards; replay never waits.
    for i in range(18):
        a=2*math.pi*i/18+.05
        pts=[(360,235),(360+900*math.cos(a),235+900*math.sin(a)),(360+900*math.cos(a+.04),235+900*math.sin(a+.04))]
        d.polygon(pts,fill='#30535A')
    for i in range(76):
        rng=random.Random(i+987);x=rng.randrange(20,W-20);y=(rng.randrange(-500,H)+int(t*90*(.65+rng.random())))%H
        co=[GOLD,CYAN,CORAL,'#78C68E'][i%4]
        if i%3==0:d.polygon([(x,y),(x+8,y+5),(x+2,y+14),(x-6,y+7)],fill=co)
        else:d.rounded_rectangle((x,y,x+7,y+19),2,fill=co)
    rounded(d,(33,217,687,1157),36,INK,'#A37939',4)
    rounded(d,(45,228,675,1144),30,INK,'#FFE7A6',2)
    # Completion trophy rather than claiming an uncalibrated medal rank.
    cy=267;cx=360
    d.polygon([(cx-45,cy+35),(cx-95,cy+99),(cx-42,cy+84),(cx-12,cy+125),(cx+4,cy+49)],fill=CORAL)
    d.polygon([(cx+45,cy+35),(cx+95,cy+99),(cx+42,cy+84),(cx+12,cy+125),(cx-4,cy+49)],fill=CORAL)
    d.ellipse((cx-89,cy-89,cx+89,cy+89),fill='#8B5622',outline=GOLD,width=5)
    d.ellipse((cx-75,cy-75,cx+75,cy+75),fill='#F4B83D',outline=CREAM,width=4)
    d.arc((cx-52,cy-44,cx-9,cy+13),55,310,fill=INK,width=7)
    d.arc((cx+9,cy-44,cx+52,cy+13),230,505,fill=INK,width=7)
    d.polygon([(cx-35,cy-47),(cx+35,cy-47),(cx+25,cy-9),(cx+10,cy+7),(cx+8,cy+29),(cx+28,cy+29),(cx+28,cy+42),(cx-28,cy+42),(cx-28,cy+29),(cx-8,cy+29),(cx-10,cy+7),(cx-25,cy-9)],fill=INK)
    txt(d,(360,414),'SHIFT COMPLETE',57,GOLD,'display','mt')
    txt(d,(360,484),'DILLI BAZAAR  •  MORNING SHIFT',21,CREAM,anchor='mt')
    txt(d,(360,532),'2,180',93,WHITE,'display','mt')
    txt(d,(360,630),'FINAL SCORE',22,CYAN,anchor='mt')
    rounded(d,(78,675,642,753),22,'#24505A')
    txt(d,(105,714),'DELIVERIES',22,CREAM,anchor='lm');txt(d,(615,714),'6 / 6',40,GOLD,anchor='rm')
    for y,label,value in [(786,'Delivery points','1,080'),(826,'Time bonus','+900'),(866,'Completion bonus','+200')]:
        txt(d,(110,y),label,22,CREAM,anchor='lm');txt(d,(610,y),value,25,WHITE,anchor='rm')
    rounded(d,(80,904,640,982),20,'#0F4D56',GOLD,2)
    txt(d,(218,928),'+21 COINS',29,GOLD,'display','mm')
    txt(d,(218,957),'EARNED',15,CREAM,anchor='mm')
    d.line((360,918,360,968),fill='#BD9C5B',width=2)
    txt(d,(502,928),'+120 XP',29,GOLD,'display','mm')
    txt(d,(502,957),'BASE XP',15,CREAM,anchor='mm')
    rounded(d,(73,1021,647,1129),28,GOLD,CREAM,3)
    txt(d,(360,1075),'PLAY AGAIN',48,INK,'display','mm')
    txt(d,(360,1201),'SCRIPTED GAMEPLAY CONCEPT',18,CREAM,anchor='mm')
    return im

def frame(index):
    t=index/FPS
    if t<3.0:im=menu(t)
    elif t<43.25:
        gt=t-3.0
        im=hud(Renderer(gt).render(),gt)
        if t<3.30:
            # Fast one-click transition — no second start.
            k=1-(t-3.0)/.30;im=Image.blend(im,menu(2.9),clamp(k,0,1))
    else:im=results(t-43.25)
    return im

def encoded_frame(i):
    im=frame(i)
    b=io.BytesIO();im.save(b,'JPEG',quality=93,subsampling=0,optimize=False)
    return b.getvalue()

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--output',type=Path,default=ROOT/'media/gameplay-concept/Khabarwala_Mobile_Gameplay_Concept_Web.mp4')
    ap.add_argument('--audio',type=Path)
    ap.add_argument('--preview',type=Path)
    ap.add_argument('--workers',type=int,default=min(9,os.cpu_count() or 4))
    args=ap.parse_args()
    if args.preview:
        args.preview.mkdir(parents=True,exist_ok=True)
        for sec in [0,3.7,8.8,9.22,11.2,16.8,20.7,24.9,28.9,32.9,37.25,42.7,46]:
            frame(round(sec*FPS)).save(args.preview/f'frame_{sec:05.2f}.jpg',quality=94)
        return
    args.output.parent.mkdir(parents=True,exist_ok=True)
    cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',str(FPS),'-i','pipe:0']
    if args.audio:cmd+=['-i',str(args.audio)]
    cmd+=['-c:v','libx264','-preset','medium','-crf','28','-pix_fmt','yuv420p','-r',str(FPS),'-movflags','+faststart']
    if args.audio:cmd+=['-c:a','aac','-b:a','160k','-t',str(DURATION)]
    else:cmd+=['-an']
    cmd+=[str(args.output)]
    start=time.time()
    with Pool(args.workers) as pool:
        proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
        try:
            for i,jpg in enumerate(pool.imap(encoded_frame,range(DURATION*FPS),chunksize=4)):
                proc.stdin.write(jpg)
                if i%120==0:print(f'{i}/{DURATION*FPS} frames, {time.time()-start:.1f}s',flush=True)
            proc.stdin.close();rc=proc.wait()
            if rc:raise RuntimeError(f'FFmpeg exited {rc}')
        except BaseException:
            proc.kill();raise
    print('Rendered',args.output,flush=True)

if __name__=='__main__':main()
