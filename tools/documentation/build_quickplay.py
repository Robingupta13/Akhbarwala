import math, os, random
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, Color, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from xml.sax.saxutils import escape
from quickplay_theme import GDD,TDD
import ui_quick_art as quick
from reportlab.lib.utils import ImageReader
from PIL import Image
import json
from io import BytesIO
F=os.environ.get('KHABARWALA_FONTS', 'fonts')
for n,p in [('DM',f'{F}/dm-sans/DMSans_400Regular.ttf'),('DM-B',f'{F}/dm-sans/DMSans_700Bold.ttf'),('DM-I',f'{F}/dm-sans/DMSans_400Regular_Italic.ttf'),('Barlow',f'{F}/barlow-condensed/BarlowCondensed_700Bold.ttf'),('Mono',f'{F}/dm-mono/DMMono_400Regular.ttf')]:
    pdfmetrics.registerFont(TTFont(n,p))
W,H=A4
INK='#20313B'; TEAL='#128780'; AQUA='#54D2CB'; LIGHT='#F1EBDC'; PAPER='#FFFAF0'; SAND='#F3D2A0'; CORAL='#E76D4B'; AMBER='#F9B83D'; LEAF='#71A96A'; SLATE='#647B83'; DARK='#203747'; MUTED='#5A666C'; LINE='#E5D9C4'; VIOLET='#8273B9'; NAVY='#37567F'
ART_FILES=json.load(open('art_sheet_paths.json'))
ART_SIZES=[Image.open(p).size for p in ART_FILES]
# Re-encode unaltered full sheets for compact PDF embedding; original PNGs are preserved.
ART_BUFFERS=[]
for p in ART_FILES:
    b=BytesIO();Image.open(p).convert("RGB").save(b,format="JPEG",quality=95,subsampling=0,optimize=True);b.seek(0);ART_BUFFERS.append(b)
ART_READERS=[ImageReader(b) for b in ART_BUFFERS]
def art_bounds(n):
    si=(n-1)//4; q=(n-1)%4
    iw,ih=ART_SIZES[si]; xm=iw//2; ym=ih//2
    x0=0 if q%2==0 else xm+6
    x1=xm-6 if q%2==0 else iw
    y0=0 if q//2==0 else ym+6
    y1=ym-6 if q//2==0 else ih
    return si,iw,ih,x0,y0,x1,y1
def place_art(c,n,x,y,w,h,contain=False):
    si,iw,ih,x0,y0,x1,y1=art_bounds(n)
    pw,ph=x1-x0,y1-y0
    sf=min(w/pw,h/ph) if contain else max(w/pw,h/ph)
    dw,dh=pw*sf,ph*sf
    c.saveState()
    p=c.beginPath();p.rect(x,y,w,h);c.clipPath(p,stroke=0,fill=0)
    if contain:rect(c,x,y,w,h,DARK)
    # Image source is bottom-left oriented; y0/y1 were measured from top.
    c.drawImage(ART_READERS[si],x+(w-dw)/2-x0*sf,y+(h-dh)/2-(ih-y1)*sf,width=iw*sf,height=ih*sf,mask='auto')
    c.restoreState()
def C(s): return HexColor(s) if isinstance(s,str) else s
def tx(c,x,y,s,size=10,fill=INK,font='DM',align='left'):
    c.setFillColor(C(fill)); c.setFont(font,size)
    if align=='center': c.drawCentredString(x,y,s)
    elif align=='right': c.drawRightString(x,y,s)
    else: c.drawString(x,y,s)
def rect(c,x,y,w,h,fill,stroke=None,r=0):
    c.setFillColor(C(fill)); c.setStrokeColor(C(stroke or fill)); c.setLineWidth(.7)
    if r: c.roundRect(x,y,w,h,r,fill=1,stroke=bool(stroke))
    else: c.rect(x,y,w,h,fill=1,stroke=bool(stroke))
def line(c,x1,y1,x2,y2,col=INK,wd=1,dash=None):
    c.setStrokeColor(C(col)); c.setLineWidth(wd); c.setDash(dash or []); c.line(x1,y1,x2,y2); c.setDash([])
def poly(c,pts,fill,stroke=None,wd=.7):
    p=c.beginPath();p.moveTo(*pts[0])
    for q in pts[1:]:p.lineTo(*q)
    p.close();c.setFillColor(C(fill));c.setStrokeColor(C(stroke or fill));c.setLineWidth(wd);c.drawPath(p,fill=1,stroke=bool(stroke))
def circ(c,x,y,r,fill,stroke=None,wd=1):
    c.setFillColor(C(fill)); c.setStrokeColor(C(stroke or fill)); c.setLineWidth(wd); c.circle(x,y,r,fill=1,stroke=bool(stroke))
def ellipse(c,x,y,w,h,fill):
    c.setFillColor(C(fill));c.ellipse(x,y,x+w,y+h,fill=1,stroke=0)
def arrow(c,x1,y1,x2,y2,col=TEAL,wd=1.6):
    line(c,x1,y1,x2,y2,col,wd); a=math.atan2(y2-y1,x2-x1); l=6
    poly(c,[(x2,y2),(x2-l*math.cos(a-.5),y2-l*math.sin(a-.5)),(x2-l*math.cos(a+.5),y2-l*math.sin(a+.5))],col)
def tag(c,x,y,s,fill=TEAL,txt=white,sz=8):
    ww=pdfmetrics.stringWidth(s,'DM-B',sz)+12
    rect(c,x,y,ww,15,fill,r=4);tx(c,x+6,y+4,s,sz,txt,'DM-B');return ww
def card(c,x,y,w,h,title,sub='',color=TEAL,num=None):
    rect(c,x,y,w,h,PAPER,LINE,6);rect(c,x,y+h-5,w,5,color,r=2)
    if num: tx(c,x+9,y+h-20,num,9,color,'Mono')
    tx(c,x+9,y+h-20 if h<48 else (y+h-25 if not num else y+h-34),title,10,INK,'DM-B')
    if sub:
        p=Paragraph(escape(sub),ParagraphStyle('fig',fontName='DM',fontSize=8.5,leading=10,textColor=C(MUTED)))
        _, ph=p.wrap(w-18,h);p.drawOn(c,x+9,y+6 if h<48 else (y+8 if ph<h-35 else y+h-33-ph))
def bike(c,x,y,s=1,body=TEAL,rider=True):
    c.saveState();c.translate(x,y);c.scale(s,s)
    ellipse(c,-6,-7,67,10,'#C7D3C8')
    for xx in (0,48):
        circ(c,xx,13,13,DARK);circ(c,xx,13,10,PAPER);circ(c,xx,13,8,'#C6DAD5')
        for a in [0,60,120]:
            rad=math.radians(a);line(c,xx+7*math.cos(rad),13+7*math.sin(rad),xx-7*math.cos(rad),13-7*math.sin(rad),SLATE,.5)
    for a,b in [((0,13),(18,15)),((18,15),(9,35)),((9,35),(0,13)),((18,15),(33,31)),((33,31),(48,13)),((9,35),(33,31))]:line(c,*a,*b,body,3.2)
    line(c,33,31,35,43,DARK,2.4);line(c,34,43,43,43,DARK,2.4);line(c,9,35,9,44,DARK,2);rect(c,3,43,15,4,DARK,r=2)
    rect(c,40,36,21,15,'#CD9554',DARK,2)
    for xx in range(43,60,5):line(c,xx,38,xx,49,'#F5D6A0',.8)
    if rider:
        line(c,9,44,17,60,DARK,6);line(c,17,60,25,23,NAVY,6);line(c,25,23,19,16,DARK,4)
        poly(c,[(8,54),(11,68),(28,73),(31,59),(19,49)],body,DARK)
        line(c,26,64,39,44,body,5);circ(c,25,77,9,'#D69C78');poly(c,[(15,78),(17,86),(31,88),(36,80),(29,76)],AMBER,DARK)
        line(c,23,72,29,73,DARK,1.2)
    c.restoreState()
def parcel(c,x,y,s=1,kind=0):
    c.saveState();c.translate(x,y);c.scale(s,s)
    if kind==0 or kind==1:
        poly(c,[(0,0),(38,0),(38,29),(0,29)],'#D8A46D' if kind==0 else '#E9C67F',INK)
        poly(c,[(0,29),(11,39),(49,39),(38,29)],'#F5D29D',INK)
        poly(c,[(38,0),(49,10),(49,39),(38,29)],'#AF7948',INK)
        rect(c,14,0,9,29,SAND);poly(c,[(14,29),(25,39),(34,39),(23,29)],SAND)
        if kind==1:tx(c,18,10,'!',15,CORAL,'DM-B','center')
        else:rect(c,3,4,15,8,PAPER)
    elif kind==2:
        rect(c,0,0,45,34,'#79C9D2',INK,6);rect(c,5,29,35,5,NAVY,r=2);tx(c,22,10,'+ ',18,white,'DM-B','center')
    else:
        rect(c,0,5,60,22,VIOLET,INK,9);rect(c,5,7,7,18,SAND,r=3);rect(c,48,7,7,18,SAND,r=3)
    c.restoreState()
def house(c,x,y,s=1,wall=SAND,roof=TEAL,typ=0):
    c.saveState();c.translate(x,y);c.scale(s,s)
    ellipse(c,-7,-5,94,16,'#C5D2C2')
    poly(c,[(0,0),(50,0),(50,46),(0,46)],wall,INK,.5)
    poly(c,[(50,0),(77,14),(77,58),(50,46)],'#B4B8A9',INK,.5)
    if typ==1:
        poly(c,[(0,46),(50,46),(77,58),(28,58)],roof,INK,.5)
        rect(c,0,22,50,10,roof)
        for i in range(5):rect(c,3+i*10,22,5,10,PAPER)
    else:
        poly(c,[(-5,45),(25,72),(55,45)],roof,INK,.6)
        poly(c,[(25,72),(52,85),(82,58),(55,45)],roof,INK,.6)
        line(c,25,72,52,85,PAPER,1.2)
    for xx in (7,33):rect(c,xx,15,11,16,'#BCE5E2',INK,1);line(c,xx+5.5,15,xx+5.5,31,INK,.5)
    rect(c,20,0,12,24,'#8B6855',INK,1);circ(c,29,11,1.2,AMBER)
    rect(c,59,26,11,15,'#C5E7DE',INK,1)
    c.restoreState()
def tree(c,x,y,s=1,fill=LEAF):
    ellipse(c,x-9*s,y-3*s,20*s,5*s,'#C1CFCA')
    rect(c,x-2*s,y,4*s,19*s,'#80634A')
    circ(c,x,y+23*s,12*s,fill);circ(c,x-7*s,y+17*s,8*s,fill);circ(c,x+7*s,y+18*s,9*s,fill)
    circ(c,x-4*s,y+28*s,4*s,'#A9C6A2')
def pad(c,x,y,s=1,label='1'):
    ellipse(c,x-18*s,y-8*s,36*s,16*s,'#9CECE3');ellipse(c,x-12*s,y-5*s,24*s,10*s,TEAL);tx(c,x,y-3*s,label,8*s,white,'DM-B','center')
def person(c,x,y,s=1,color=CORAL):
    c.saveState();c.translate(x,y);c.scale(s,s);ellipse(c,-8,-2,17,5,'#C2CFC9')
    line(c,0,13,-6,1,NAVY,4);line(c,2,12,7,1,NAVY,4);rect(c,-7,12,14,18,color,r=5);circ(c,0,36,7,'#D69C78');c.restoreState()
def cone(c,x,y,s=1):
    poly(c,[(x-8*s,y),(x+8*s,y),(x+3*s,y+19*s),(x-3*s,y+19*s)],CORAL,INK);rect(c,x-7*s,y+5*s,14*s,4*s,PAPER);rect(c,x-11*s,y-3*s,22*s,3*s,DARK)
def road_scene(c,kind='scene',labels=True):
    night=kind=='night'; base='#29384D' if night else '#D6E4D0';sky='#293B59' if night else '#D8EEE9'
    rect(c,0,0,515,186,base,r=9)
    rect(c,0,120,515,66,sky)
    # distant silhouettes
    for i in range(12):
        x=i*47-10; h=12+(i*19)%27;poly(c,[(x,120),(x,120+h),(x+16,130+h),(x+36,120+h),(x+36,120)],'#44617A' if night else '#C0D8D1')
    # road ribbons
    if kind=='hill':
        poly(c,[(0,38),(100,100),(185,68),(280,135),(370,107),(515,156),(515,98),(376,60),(282,83),(183,20),(92,55),(0,0)],SLATE)
        pts=[(0,18),(94,78),(183,42),(281,111),(376,84),(515,132)]
    else:
        poly(c,[(0,33),(515,122),(515,69),(0,0)],'#526971' if night else '#7A8F8E')
        pts=[(0,16),(515,95)]
    for a,b in zip(pts,pts[1:]):line(c,*a,*b,PAPER if not night else '#BDC8E4',1.2,[12,9])
    if kind=='canal':
        poly(c,[(0,0),(515,68),(515,30),(0,0)],'#97D6DA')
        for i in range(11):line(c,30+i*42,7+i*3.4,50+i*42,7+i*3.4,'#ECF9F5',.9)
    if kind=='market':
        for i,(x,y) in enumerate([(25,54),(132,74),(238,94),(368,112)]):house(c,x,y,.9,['#F2C492','#F3DB9A','#F1B6A4','#E4D2B1'][i], [CORAL,TEAL,AMBER,TEAL][i],1)
        person(c,181,68,.7,VIOLET);person(c,310,90,.67,AMBER)
        for i in range(5):line(c,280+i*8,56+i,292+i*8,75+i,PAPER,3)
    elif kind=='harbor':
        for i,(x,y) in enumerate([(26,54),(180,77),(330,106)]):house(c,x,y,1.18,'#D9D6C5',NAVY,1)
        for i in range(3):parcel(c,408+i*21,37+i*3,.53,i%2)
        line(c,468,113,468,178,INK,4);line(c,468,178,415,178,INK,4);line(c,415,178,415,150,INK,1.6)
        rect(c,282,40,46,20,AMBER,INK,4);circ(c,292,39,6,DARK);circ(c,320,39,6,DARK)
    else:
        for i,(x,y) in enumerate([(14,49),(117,68),(230,88),(355,109)]):
            house(c,x,y,.88,('#85909F' if night else [SAND,'#F2B8A4','#F6D5A2','#E9E9CE'][i]),('#536993' if night else [TEAL,CORAL,VIOLET,TEAL][i]),0)
        for x,y in [(98,54),(220,80),(340,105),(475,118)]:tree(c,x,y,.72,'#395D69' if night else LEAF)
        if night:
            for x,y in [(95,29),(220,50),(350,71),(475,92)]:
                ellipse(c,x-17,y-6,34,12,'#A99356');line(c,x,y,x,y+28,'#172A31',2);circ(c,x,y+29,5,AMBER)
    # rider and pad
    bike(c,93,13,.78,TEAL);pad(c,245,47 if kind!='hill' else 65,1.05,'3')
    if kind!='harbor' and kind!='market':cone(c,361,67,.65)
    arrow(c,151,29,211,39,AQUA,2.4)
    if labels:
        tag(c,12,166,{'scene':'NEIGHBORHOOD CONCEPT','canal':'DILLI BAZAAR','market':'PINK CITY LANES','hill':'GHAT QUARTER','harbor':'PETE MARKET','night':'LANTERN CHOWK'}.get(kind,kind.upper()),DARK)
        tag(c,390,10,'SAFE ROUTE',TEAL)
def flow(c,labels,subs=None,colors=None):
    n=len(labels);gap=9;w=(491-gap*(n-1))/n
    for i,label in enumerate(labels):
        x=12+i*(w+gap);card(c,x,59,w,69,label,subs[i] if subs else '',(colors or [TEAL,LEAF,AMBER,CORAL,VIOLET]*2)[i],str(i+1).zfill(2))
        if i<n-1:arrow(c,x+w+1,94,x+w+gap-1,94,SLATE,1.2)
    line(c,28,42,486,42,LINE,1);tx(c,257,24,'A consistent sequence; each step has one clear owner.',9,MUTED,'DM','center')
def graph(c,technical=False):
    rect(c,0,0,515,186,LIGHT,r=8)
    points={'Depot':(63,80),'1':(140,135),'2':(270,137),'3':(410,133),'4':(424,42),'5':(275,43),'6':(133,37),'A':(256,86)}
    edges=[('Depot','1'),('1','2'),('2','3'),('3','4'),('4','5'),('5','6'),('6','Depot'),('1','A'),('A','5'),('A','3'),('2','A')]
    primary=[('Depot','1'),('1','2'),('2','3'),('3','4'),('4','5'),('5','6'),('6','Depot')]
    for a,b in edges:
        x,y=points[a];xx,yy=points[b];line(c,x,y,xx,yy,'#B0C5C3',9)
        if (a,b) in primary:line(c,x,y,xx,yy,TEAL,2,[5,4])
        else:line(c,x,y,xx,yy,VIOLET,2,[3,4])
    for k,(x,y) in points.items():
        col=AMBER if k=='Depot' else VIOLET if k=='A' else TEAL
        circ(c,x,y,13,col,PAPER,2);tx(c,x,y-3,'D' if k=='Depot' else k,10,INK if k=='Depot' else white,'DM-B','center')
    tag(c,12,163,'DEPOT / STOPS / SHORTCUTS',DARK)
    tx(c,503,9,'D = depot  |  A = alternate junction',8,MUTED,'DM','right')
def mini_graph(c,x,y,w,h):
    rect(c,x,y,w,h,'#DCECE5',r=5)
    pts=[(.13,.25),(.25,.78),(.55,.8),(.82,.65),(.75,.22),(.42,.22)]
    for i in range(len(pts)):
        a,b=pts[i],pts[(i+1)%len(pts)];line(c,x+a[0]*w,y+a[1]*h,x+b[0]*w,y+b[1]*h,TEAL,2.3)
    for i,(xx,yy) in enumerate(pts):
        circ(c,x+xx*w,y+yy*h,5,AMBER if i==0 else TEAL);tx(c,x+xx*w,y+yy*h-2,str(i+1),5,white,'DM-B','center')
def frame(c,title):
    rect(c,7,5,501,176,DARK,r=9);rect(c,13,11,489,164,'#F6F4E8',r=6);rect(c,13,151,489,24,TEAL,r=5)
    tx(c,25,159,title,11,white,'DM-B');tx(c,489,160,'KHABARWALA',8,'#C1ECE7','DM-B','right')
def btn(c,x,y,w,h,s,active=False):
    rect(c,x,y,w,h,TEAL if active else '#E1EBE5',LINE if not active else None,r=4)
    tx(c,x+8,y+h/2-3,s,8,white if active else INK,'DM-B')
def ui(c,k):
    if k=='hud':
        place_art(c,13,13,11,489,164)
        rect(c,20,142,105,30,DARK,r=5);tx(c,27,160,'02:14',14,white,'DM-B');tx(c,27,147,'STOPS  3 / 8',7,AQUA,'DM-B')
        rect(c,399,142,94,30,DARK,r=5);tx(c,487,159,'1,240',14,white,'DM-B','right');tx(c,487,147,'x1.50 STREAK',7,AQUA,'DM-B','right')
        rect(c,20,17,131,27,DARK,r=5);tx(c,27,33,'STABILITY',7,white,'DM-B')
        for i in range(3):circ(c,83+i*16,31,5,AQUA if i<2 else SLATE)
        mini_graph(c,413,17,80,59);rect(c,186,17,155,24,DARK,r=5);tx(c,263,30,'HOLD / RELEASE  [A]',8,white,'DM-B','center')
        rect(c,184,45,158,8,PAPER,r=3);rect(c,237,45,52,8,AQUA);rect(c,264,43,2,12,AMBER)
        return
    frame(c,{'mainmenu':'TITLE / MAIN MENU','select':'DISTRICTS & CONTRACTS','loadout':'SHIFT BRIEFING','pause':'PAUSED / SETTINGS','results':'SHIFT RESULTS','tutorial':'TRAINING YARD'}.get(k,'MENU'))
    if k=='mainmenu':
        place_art(c,1,25,20,229,120);rect(c,25,20,229,38,DARK);tx(c,35,40,'KHABARWALA',18,white,'Barlow');tx(c,35,27,'KHABARWALA',9,AMBER,'DM-B')
        for i,l in enumerate(['Continue','Districts','Daily Seed','Practice','Settings','Credits / Quit']):btn(c,273,124-i*17,208,14,l,i==0)
    elif k=='select':
        for i,l in enumerate(['Dilli Bazaar','Pink City Lanes','Ghat Quarter','Pete Market','Lantern Chowk']):btn(c,25,123-i*22,116,18,l,i==0)
        mini_graph(c,151,53,170,87)
        tx(c,332,130,'Dilli Bazaar',13,INK,'DM-B');tx(c,332,115,'6 stops  /  180s',8,MUTED)
        for i,l in enumerate(['01 Morning shift','02 Banyan loop','03 Parcel run']):btn(c,332,94-i*19,156,16,l,i==0)
        btn(c,332,20,156,19,'Play / Briefing',True);tx(c,154,28,'Route preview | Bronze 850',8,TEAL,'DM-B')
    elif k=='loadout':
        mini_graph(c,25,54,190,86);tx(c,25,39,'6 required / 2 optional',9,INK,'DM-B')
        tx(c,229,132,'BALANCED RACK',11,INK,'DM-B')
        for i,(l,val) in enumerate([('Speed',8),('Slots',6),('Handling',7)]):
            tx(c,230,116-i*20,l,8,MUTED);rect(c,284,114-i*20,123,7,LINE,r=3);rect(c,284,114-i*20,val/10*123,7,TEAL,r=3);tx(c,420,114-i*20,str(val),8,INK,'DM-B')
        for i in range(6):
            rect(c,230+i*29,40,25,21,'#E7D4AE',r=3);parcel(c,236+i*29,44,.28,i%4)
        btn(c,409,22,80,17,'Start shift',True)
    elif k=='pause':
        for i,l in enumerate(['Resume','Controls','Settings','Restart shift','Abandon']):btn(c,25,123-i*23,130,19,l,i==0)
        rect(c,167,21,322,119,white,LINE,5);tx(c,178,127,'Accessibility',11,INK,'DM-B')
        for i,(l,v) in enumerate([('Reduced motion','OFF'),('Timing assist','ON'),('UI scale','120%'),('Fixed camera','OFF'),('Vibration','ON')]):
            tx(c,178,108-i*18,l,9,INK);tag(c,426,103-i*18,v,TEAL if v=='ON' else SLATE)
    elif k=='results':
        circ(c,93,93,34,AMBER,TEAL,3);tx(c,93,92,'GOLD',13,INK,'DM-B','center');tx(c,93,79,'2,430',12,INK,'DM-B','center')
        tx(c,38,42,'8/8 stops | 0 hard hits',8,INK,'DM-B')
        for i,(l,val) in enumerate([('Deliveries','1,550'),('Precision / priority','380'),('Time / safety / finish','500')]):
            tx(c,180,126-i*21,l,9,MUTED);tx(c,479,126-i*21,val,10,INK,'DM-B','right');line(c,180,120-i*21,479,120-i*21,LINE,.6)
        btn(c,180,25,92,20,'Retry',True);btn(c,282,25,92,20,'Next contract');btn(c,384,25,95,20,'Districts')
    elif k=='tutorial':
        mini_graph(c,24,25,240,110)
        for i,l in enumerate(['1  Pedal through gates','2  Steer at corner','3  Brake at pad','4  Release in band']):btn(c,280,117-i*24,209,20,l,i==2)
def display(c,k):
    if k in ('loopquick','deliverytap','lanemotor','routequick','inputquick','deliverytaptech','uiquicktech','performancequick','webquick','launchquicktech','fsmquick'):
        quick.quick_diagram(c,k);return
    # 515 x 186 logical plate
    if k in ('scene','canal','market','hill','harbor','night'):road_scene(c,k);return
    if k in ('hud','mainmenu','select','loadout','pause','results','tutorial'):ui(c,k);return
    rect(c,0,0,515,186,LIGHT,r=9)
    if k=='loop':
        flow(c,['PLAN','RIDE','HANDOFF','REVIEW'],['Pick contract','Choose safe lane','Timing release','Medal + retry']);return
    if k=='camera':
        rect(c,12,13,293,155,'#D4E0D0',r=5)
        poly(c,[(35,22),(128,22),(290,163),(201,163)],SLATE);line(c,82,22,247,163,PAPER,2,[9,7])
        bike(c,95,56,.75);pad(c,214,127,1.1,'2');poly(c,[(122,54),(136,63),(249,151),(185,155)],Color(.24,.75,.72,.24))
        arrow(c,128,67,220,132,AQUA,2)
        for i,(l,s) in enumerate([('LOOK-AHEAD','2–5 m'),('ORTHOGRAPHIC','9.5 m'),('CAMERA ANGLES','55° / 35°')]):card(c,322,115-i*50,180,41,l,s,TEAL)
        return
    if k=='controls':
        rect(c,18,23,232,137,PAPER,LINE,7);tx(c,31,142,'KEYBOARD',10,TEAL,'DM-B')
        for x,y,l in [(99,102,'W'),(67,70,'A'),(99,70,'S'),(131,70,'D')]:rect(c,x,y,28,28,TEAL,r=4);tx(c,x+14,y+9,l,12,white,'DM-B','center')
        rect(c,46,32,141,25,SAND,r=4);tx(c,116,40,'SPACE / HANDOFF',8,INK,'DM-B','center')
        rect(c,265,23,230,137,PAPER,LINE,7);tx(c,278,142,'CONTROLLER',10,TEAL,'DM-B')
        rect(c,295,60,171,62,SLATE,r=24);circ(c,326,91,14,DARK);circ(c,429,82,13,DARK);circ(c,326,91,8,'#B8D0CE');circ(c,429,82,7,AQUA)
        for xx,yy,l in [(413,105,'Y'),(430,117,'X'),(446,105,'B'),(430,94,'A')]:circ(c,xx,yy,6,AMBER if l=='Y' else TEAL);tx(c,xx,yy-2,l,6,white,'DM-B','center')
        tx(c,280,33,'LT brake   RT pedal   A handoff',9,INK,'DM-B')
        return
    if k=='rider':
        for i,col in enumerate([TEAL,CORAL,VIOLET]):
            x=18+i*166;rect(c,x,16,155,154,PAPER,LINE,8)
            bike(c,x+35,41,1.47,col);tx(c,x+77.5,25,['CANAL TEAL','MARKET CORAL','DUSK VIOLET'][i],9,INK,'DM-B','center')
        return
    if k=='items':
        for i,l in enumerate(['Standard box','Fragile crate','Chilled pouch','Oversized tube']):
            x=13+i*125;rect(c,x,58,114,112,PAPER,LINE,6);parcel(c,x+30,100,1.1,i);tx(c,x+57,78,l,9,INK,'DM-B','center');tx(c,x+57,65,['1 slot / 100','2 slots / 150','1 slot / 130','2 slots / 160'][i],8,MUTED,'DM','center')
        for i,(l,s) in enumerate([('LIGHT BAG','4 slots'),('BALANCED','8 slots'),('CARGO','10 slots')]):tag(c,24+i*164,21,l+'  '+s,[VIOLET,TEAL,AMBER][i],INK if i==2 else white,8)
        return
    if k=='delivery':
        for i,l in enumerate(['APPROACH','ARM / RELEASE','COMMIT']):
            x=12+i*168;rect(c,x,20,158,147,PAPER,LINE,6);tx(c,x+79,150,l,10,TEAL,'DM-B','center')
            if i==0:bike(c,x+32,48,.95);pad(c,x+115,43,1,'3');arrow(c,x+80,74,x+112,60,TEAL)
            if i==1:
                parcel(c,x+51,79,1.1);rect(c,x+18,47,122,10,SLATE,r=4);rect(c,x+48,47,62,10,LEAF);rect(c,x+64,47,31,10,AQUA);rect(c,x+79,44,3,16,AMBER)
            if i==2:pad(c,x+79,69,2,'✓');parcel(c,x+56,75,.9);tag(c,x+45,35,'+230',TEAL)
            tx(c,x+79,28,['Enter valid cone','Release in cyan band','Stop complete'][i],8,MUTED,'DM','center')
        return
    if k=='score':
        vals=[('Delivery base',100,TEAL),('Streak bonus',50,VIOLET),('Perfect',50,AQUA),('Priority',30,AMBER)]
        for i,(l,v,col) in enumerate(vals):
            yy=151-i*32;tx(c,15,yy,l,10,INK,'DM-B');rect(c,112,yy-3,170,11,LINE,r=4);rect(c,112,yy-3,v*1.7,11,col,r=4);tx(c,290,yy,str(v),10,INK,'DM-B')
        rect(c,330,26,169,132,DARK,r=8);tx(c,414,126,'EXAMPLE TOTAL',10,AQUA,'DM-B','center');tx(c,414,83,'230',37,white,'Barlow','center');tx(c,414,54,'100 × 1.5 + 50 + 30',9,PAPER,'DM','center');return
    if k=='rules':
        for i,(l,cl,s) in enumerate([('ELIGIBLE PAD',TEAL,'Slow / align'),('CROSSING',AMBER,'Wait for open'),('BARRIER',CORAL,'Avoid hard hit'),('CHECKPOINT',VIOLET,'Recover safely')]):
            x=12+i*126;rect(c,x,22,116,145,PAPER,LINE,7);circ(c,x+58,105,29,cl);tx(c,x+58,96,['P','!','×','D'][i],26,white,'DM-B','center');tx(c,x+58,56,l,9,INK,'DM-B','center');tx(c,x+58,38,s,8,MUTED,'DM','center')
        return
    if k=='progress':
        flow(c,['DILLI','PINK CITY','GHAT','PETE','LANTERN'],['Wide lanes','Crossings','Slopes','Gates','Dusk'],[TEAL,LEAF,AMBER,CORAL,VIOLET]);return
    if k=='map':graph(c);return
    if k=='hazards':
        for i,l in enumerate(['Pedestrian','Service cart','Cone','Gate']):
            x=12+i*126;rect(c,x,22,116,145,PAPER,LINE,7)
            ellipse(c,x+15,60,86,18,'#F4D59B'); 
            if i==0:person(c,x+58,73,1.35)
            elif i==1:rect(c,x+27,76,64,35,AMBER,INK,6);circ(c,x+38,72,9,DARK);circ(c,x+80,72,9,DARK);circ(c,x+58,116,6,CORAL)
            elif i==2:cone(c,x+58,73,2)
            else:rect(c,x+23,73,9,62,DARK);rect(c,x+30,104,70,9,CORAL,INK);rect(c,x+45,104,10,9,PAPER);rect(c,x+70,104,10,9,PAPER)
            tx(c,x+58,42,l,10,INK,'DM-B','center');tx(c,x+58,29,['Telegraph','Track + beacon','Soft hit','Closed lane'][i],8,MUTED,'DM','center')
        return
    if k=='art':
        for i,(l,col) in enumerate([('ROUTE',TEAL),('PAD',AQUA),('WARN',AMBER),('IMPACT',CORAL),('OPTIONAL',VIOLET),('SCENERY',SAND)]):
            x=15+i*82;rect(c,x,116,73,46,col,r=5);tx(c,x+36.5,104,l,8,INK,'DM-B','center')
        house(c,40,12,.94,SAND,TEAL);tree(c,145,18,1.25);bike(c,201,14,.85);pad(c,403,43,1.65,'+');cone(c,469,15,1.3)
        return
    if k=='roadmap':
        flow(c,['GRAYBOX','VERTICAL','CONTENT','POLISH'],['W1–2','W3–4','W5–7','W8–9'],[TEAL,LEAF,AMBER,VIOLET]);return
    if k=='arch':
        for i,(l,col,s) in enumerate([('PRESENTATION',TEAL,'UI, world visuals, FX'),('APPLICATION',LEAF,'Flow + orchestration'),('DOMAIN',AMBER,'Rules + transactions'),('ADAPTERS',VIOLET,'Input, physics, world, storage')]):
            y=143-i*38;rect(c,35,y,444,29,col,r=6);tx(c,49,y+10,l,11,white if i!=2 else INK,'DM-B');tx(c,468,y+10,s,9,white if i!=2 else INK,'DM','right')
        return
    if k=='graph':graph(c,True);return
    # technical diagram archetype: specific nodes and meaningful captions
    tech={
    'tree':(['DOMAIN','APPLICATION','ADAPTERS','TOOLS'],['Pure rules','Session services','Platform ports','Validation / tests']),
    'scenegraph':(['BOOT','FRONTEND','LOAD WORLD','RUN','UNLOAD'],['Services','Menu','Bind refs','Simulate','Dispose']),
    'fsm':(['BRIEFING','COUNTDOWN','PLAYING','FINISH'],['Validate','3–2–1','Pause/recovery','Snapshot']),
    'input':(['DEVICE','ROUTER','INPUT FRAME','CONSUMER'],['Raw actions','Deadzone / map','Analog + edges','Motor / delivery']),
    'physics':(['INPUT','INTEGRATE','SWEEP','RESOLVE'],['Pedal/brake','Speed + yaw','Capsule','Contact classify']),
    'data':(['CATALOG','CONTRACT','STOP + CARGO','VALIDATE'],['District IDs','Mode / seed','Pad / parcel','Reachability']),
    'recovery':(['HARD HIT','PIP -1','RECOVER','RESUME'],['Deduplicate','Combo reset','Warp if zero','Immune window']),
    'ui':(['STATE','SNAPSHOT','VIEW MODEL','SCREEN'],['Authoritative','Immutable','Format + focus','Render / intent']),
    'save':(['RESULT','DTO','TEMP + CHECK','ATOMIC SAVE'],['UUID','Version/revision','Validate parse','Primary + backup']),
    'assets':(['DCC SOURCE','EXPORT','IMPORT','WORLD'],['Scale/pivot','glTF or FBX','LOD/material','Entity template']),
    'fx':(['EVENT','EFFECT MAP','POOL','PLAY'],['Committed','Audio/VFX/haptic','Borrow','Return on expiry']),
    'performance':(['CAPTURE','MEASURE','OPTIMIZE','VERIFY'],['Dense district','CPU/GPU/GC','Batches + LOD','p95 target']),
    'tests':(['UNIT','INTEGRATION','PLAYTEST','GATE'],['Pure rules','World + lifecycle','UX + access','Release criteria']),
    'build':(['VALIDATE','TEST','BUILD','SMOKE'],['Catalog','Domain + runtime','Pinned version','Publish artifact']),
    'ports':(['APPLICATION','PORTS','ADAPTERS','PLATFORM'],['Use cases','Interfaces','Implementations','Engine / OS']),
    'tick':(['INPUT','CLOCK / HAZARD','MOTOR / HIT','COMMIT'],['Sample edges','Advance tick','Resolve contacts','Publish snapshot']),
    'schema':(['CONTRACT','STOP','MODULE','RUN STATE'],['Immutable IDs','Pose + cargo','Capacity / speed','Mutable state']),
    'events':(['COMMAND','DOMAIN','EVENT','SUBSCRIBERS'],['Attempt release','Atomic commit','Immutable envelope','HUD / FX / save']),
    'trace':(['REQUIREMENT','SYSTEM','TEST CASE','QUALITY GATE'],['GDD rules','Owner / port','Expected output','Pass criteria'])
    }
    if k in tech:flow(c,*tech[k]);return
    flow(c,['DEFINE','VALIDATE','EXECUTE','REPORT'],['Data contract','Preconditions','Transaction','Observable result'])

# Specific engineering figures replace generic visual for overlapping art keys.
def technical(c,k):
    if k=='fsm':quick.quick_diagram(c,'fsmquick');return
    if k in ('lanemotor','routequick','inputquick','deliverytaptech','uiquicktech','performancequick','webquick','launchquicktech'):
        quick.quick_diagram(c,k);return
    if k=='delivery':
        rect(c,0,0,515,186,LIGHT,r=9);flow(c,['ELIGIBLE','ARMED','VALIDATE','COMMIT'],['Pad + cargo','Phase 0–1','Collision guard','One event'],[TEAL,LEAF,AMBER,VIOLET])
        return
    if k=='hazards':
        rect(c,0,0,515,186,LIGHT,r=9);flow(c,['IDLE','TELEGRAPH','ACTIVE','COOLDOWN'],['Check safety','Warn >1 s','Move / gate','Return / repeat']);return
    if k=='score':
        rect(c,0,0,515,186,LIGHT,r=9);flow(c,['DELIVERY','MULTIPLY','ADD BONUSES','RESULT'],['base + streak','integer floor','precision/time','UUID + medal']);return
    if k=='roadmap':
        rect(c,0,0,515,186,LIGHT,r=9);flow(c,['W1–2','W3–4','W5–7','W8–9'],['Core loop','Vertical slice','Content tools','QA & release']);return
    display(c,k)
def par(c,text,x,y,w,fontsize=10.1,leading=13.5,color=INK):
    style=ParagraphStyle('p',fontName='DM',fontSize=fontsize,leading=leading,textColor=C(color),spaceAfter=0,allowWidows=1,allowOrphans=1)
    p=Paragraph(escape(text),style); ww,hh=p.wrap(w,1000);p.drawOn(c,x,y-hh);return hh
def measure(text,w,fs,ld):
    p=Paragraph(escape(text),ParagraphStyle('p',fontName='DM',fontSize=fs,leading=ld));return p.wrap(w,1000)[1]
def footer(c,num,total,doc):
    line(c,39,40,W-39,40,LINE,.7)
    tx(c,39,25,'KHABARWALA  /  '+doc+'  /  V1.2  /  CONCEPT',8,MUTED,'DM-B')
    tx(c,W-39,25,f'{num:02d} / {total:02d}',8,MUTED,'Mono','right')
def cover(c,tech,total):
    rect(c,0,0,W,H,DARK)
    rect(c,40,H-83,150,20,AMBER,r=4);tx(c,49,H-76,'KHABARWALA  /  INDIA EDITION',8,INK,'DM-B')
    c.drawImage('media/branding/Khabarwala_Wordmark.png',40,H-247,width=407,height=159,mask='auto')
    tx(c,41,H-271,'TECHNICAL ARCHITECTURE' if tech else 'GAME DESIGN DOCUMENT',24,white,'Barlow')
    tx(c,41,H-295,'Engine-independent mobile + PC web architecture' if tech else 'One-click Indian old-town arcade courier',13,'#C5DFDC','DM')
    if tech:
        c.saveState();c.translate(40,310);c.scale((W-80)/515,220/186);display(c,'arch');c.restoreState()
    else:place_art(c,13,40,310,W-80,220)
    tx(c,40,272,'DESIGN BRIEF',10,AQUA,'DM-B')
    par(c,'A playful Indian old-town arcade courier for mobile and PC web. Press PLAY once to auto-ride, shift Left / Right and tap Deliver. No login, manual throttle, required tutorial or pre-run setup.',40,255,W-80,12,17,'#E1EFEB')
    line(c,40,147,W-40,147,'#52767F',.8)
    tx(c,40,126,'VERSION 1.2',10,AQUA,'DM-B');tx(c,W-40,126,'31 DEC 2026',10,AQUA,'DM-B','right')
    tx(c,40,100,f'{total} PAGES   •   '+('ENGINE-NEUTRAL SYSTEM DESIGN' if tech else 'MOBILE + PC  /  QUICK-PLAY  /  UI MOCKUPS'),11,white,'DM-B')
    tx(c,40,64,'Prepared as a production planning baseline; values require playtest and profiling.',9,'#B5D2D1')
    c.showPage()
def toc(c,data,tech,total):
    rect(c,0,0,W,H,PAPER)
    tx(c,39,H-56,'CONTENTS',35,INK,'Barlow')
    tx(c,39,H-77,'Technical architecture / engine independent' if tech else 'Design specification / one-click mobile and PC web edition',12,TEAL,'DM-B')
    for i,(title,_,_,_,_) in enumerate(data):
        col=0 if i<len(data[:(len(data)+1)//2]) else 1; j=i if col==0 else i-(len(data)+1)//2
        xx=39+col*263; yy=H-116-j*(32 if len(data)>28 else 39)
        tx(c,xx,yy,f'{i+1:02d}',10,TEAL,'Mono'); yy2=yy
        p=Paragraph(escape(title),ParagraphStyle('toc',fontName='DM-B',fontSize=10.7,leading=12,textColor=C(INK)))
        _,hh=p.wrap(207,100);p.drawOn(c,xx+29,yy+9-hh);tx(c,xx+245,yy,str(i+3),9,MUTED,'Mono','right')
        line(c,xx,yy-13,xx+245,yy-13,LINE,.6)
    rect(c,39,100,W-78,61,LIGHT,r=7)
    par(c,('Reading note: version 1.2 defines engine-agnostic web delivery, three discrete ride intents, automatic launch and responsive UI. Performance values are unmeasured design budgets.' if tech else 'Reading note: version 1.2 simplifies Play to one click and 3 ride actions (2 with assist). Responsive original UI mockups are design references, not screenshots of a completed 3D game.'),51,147,W-102,10.4,14,MUTED)
    footer(c,2,total,'TAD' if tech else 'GDD');c.showPage()
def page(c,i,p,tech,total):
    title,intent,k,caption,blocks=p
    rect(c,0,0,W,H,PAPER)
    tx(c,39,H-41,('TECHNICAL ARCHITECTURE' if tech else 'GAME DESIGN')+f'  /  {i+1:02d}',9,TEAL,'DM-B')
    # title size adaptive
    sz=30 if pdfmetrics.stringWidth(title,'Barlow',30)<W-78 else 26
    tx(c,39,H-77,title,sz,INK,'Barlow')
    par(c,intent,39,H-91,W-78,11.1,13,MUTED)
    c.saveState();c.translate(39,H-313);c.scale((W-78)/515,186/186)
    if tech:technical(c,k)
    else:display(c,k)
    c.restoreState()
    # caption with max two lines
    ph=par(c,caption,39,H-321,W-78,8.8,11,MUTED)
    top=H-349; bottom=52; gap=12; cw=(W-78-gap)/2
    # body row heights by actual measured demand, preserve margins
    fs=11.0;ld=14.5
    while True:
        hs=[measure(text,cw-24,fs,ld)+38 for _,text in blocks]
        r1=max(hs[:2]);r2=max(hs[2:])
        if r1+r2+gap<=top-bottom or fs<=9.2:break
        fs-=.2;ld-=.25
    avail=top-bottom-gap; extra=max(0,avail-r1-r2); r1+=extra/2;r2+=extra/2
    for ix,(heading,text) in enumerate(blocks):
        x=39+(ix%2)*(cw+gap); y=top if ix<2 else top-r1-gap; h=r1 if ix<2 else r2
        rect(c,x,y-h,cw,h,white,LINE,6);rect(c,x+10,y-21,3,12,TEAL,r=1)
        tx(c,x+18,y-21,heading,11.1,INK,'DM-B')
        th=par(c,text,x+12,y-32,cw-24,fs,ld)
        if th>h-38.1:print('OVERFLOW',tech,i,heading,th,h)
    footer(c,i+3,total,'TAD' if tech else 'GDD');c.showPage()
def art_page(c,i,p,total):
    title,intent,k,caption,blocks=p
    n=int(k[3:])
    rect(c,0,0,W,H,PAPER)
    tx(c,39,H-41,f'GAME DESIGN  /  {i+1:02d}  /  ART DIRECTION',9,TEAL,'DM-B')
    sz=30 if pdfmetrics.stringWidth(title,'Barlow',30)<W-78 else 26
    tx(c,39,H-77,title,sz,INK,'Barlow')
    par(c,intent,39,H-91,W-78,11.1,13,MUTED)
    # Preserve the panel's aspect as much as possible and keep a useful art size.
    si,iw,ih,x0,y0,x1,y1=art_bounds(n)
    fw=W-78; natural=fw*(y1-y0)/(x1-x0); fh=min(264,max(244,natural))
    figure_top=H-121; figure_bottom=figure_top-fh
    place_art(c,n,39,figure_bottom,fw,fh)
    ph=par(c,caption,39,figure_bottom-8,fw,8.9,11,MUTED)
    top=figure_bottom-26-ph; bottom=52; gap=11;cw=(fw-gap)/2
    fs=10.7;ld=14
    while True:
        hs=[measure(text,cw-24,fs,ld)+38 for _,text in blocks]
        r1=max(hs[:2]);r2=max(hs[2:])
        if r1+r2+gap<=top-bottom or fs<=9.1:break
        fs-=.15;ld-=.21
    avail=top-bottom-gap; extra=max(0,avail-r1-r2);r1+=extra/2;r2+=extra/2
    for ix,(heading,text) in enumerate(blocks):
        x=39+(ix%2)*(cw+gap);y=top if ix<2 else top-r1-gap;h=r1 if ix<2 else r2
        rect(c,x,y-h,cw,h,white,LINE,6);rect(c,x+10,y-21,3,12,TEAL,r=1)
        tx(c,x+18,y-21,heading,11.1,INK,'DM-B')
        th=par(c,text,x+12,y-32,cw-24,fs,ld)
        if th>h-38.1:print('OVERFLOW',i,heading,th,h)
    footer(c,i+3,total,'GDD');c.showPage()
def quick_ui_page(c,i,p,total):
    title,intent,k,caption,blocks=p
    k=k[3:]
    rect(c,0,0,W,H,PAPER)
    tx(c,39,H-41,f'GAME DESIGN  /  {i+1:02d}  /  RESPONSIVE UI',9,TEAL,'DM-B')
    sz=30 if pdfmetrics.stringWidth(title,'Barlow',30)<W-78 else 26
    tx(c,39,H-77,title,sz,INK,'Barlow')
    par(c,intent,39,H-91,W-78,11.1,13,MUTED)
    figure_top=H-124;fh=285 if k!='system' else 238;figure_bottom=figure_top-fh;fw=W-78
    if k=='system':quick.system_plate(c,39,figure_bottom,fw,fh)
    else:quick.pair(c,k,39,figure_bottom,fw,fh)
    ph=par(c,caption,39,figure_bottom-9,fw,8.7,10.8,MUTED)
    top=figure_bottom-24-ph;bottom=52;gap=10;cw=(fw-gap)/2
    fs=10.5;ld=13.7
    while True:
        hs=[measure(text,cw-24,fs,ld)+38 for _,text in blocks]
        r1=max(hs[:2]);r2=max(hs[2:])
        if r1+r2+gap<=top-bottom or fs<=9.0:break
        fs-=.15;ld-=.2
    avail=top-bottom-gap;extra=max(0,avail-r1-r2);r1+=extra/2;r2+=extra/2
    for ix,(heading,text) in enumerate(blocks):
        x=39+(ix%2)*(cw+gap);y=top if ix<2 else top-r1-gap;h=r1 if ix<2 else r2
        rect(c,x,y-h,cw,h,white,LINE,6);rect(c,x+10,y-21,3,12,TEAL,r=1)
        tx(c,x+18,y-21,heading,11,INK,'DM-B');th=par(c,text,x+12,y-32,cw-24,fs,ld)
        if th>h-38.1:print('UI OVERFLOW',i,heading,th,h)
    footer(c,i+3,total,'GDD');c.showPage()
def make(data,path,tech=False):
    total=len(data)+2;c=canvas.Canvas(path,pagesize=A4,pageCompression=1);c.setTitle('खबरवाला (Khabarwala) – '+('Engine-Independent Technical Architecture' if tech else 'Game Design Document'));c.setAuthor('Original concept specification');c.setSubject('Original bicycle courier arcade concept')
    cover(c,tech,total);toc(c,data,tech,total)
    for i,p in enumerate(data):
        c.bookmarkPage(f'sec{i}');c.addOutlineEntry(p[0],f'sec{i}',level=0,closed=False)
        if not tech and p[2].startswith('art') and p[2][3:].isdigit(): art_page(c,i,p,total)
        elif not tech and p[2].startswith('ui_'):quick_ui_page(c,i,p,total)
        else:page(c,i,p,tech,total)
    c.save()
def screen_book(path):
    from reportlab.lib.pagesizes import landscape
    sw,sh=landscape(A4); book=canvas.Canvas(path,pagesize=(sw,sh),pageCompression=1)
    book.setTitle('खबरवाला (Khabarwala) - Mobile and PC UI Screen Book');book.setAuthor('Original UI concept')
    screens=[
       ('home','One-click home','PLAY is the only required entry. Districts and Settings are optional.','First load: auto-select Dilli Bazaar. Returning: next playable shift.'),
       ('hud','Live gameplay HUD','3 ride actions: Left, Right, Deliver. The bicycle moves forward automatically.','PC: A/D or arrows + Space. Mobile: three thumb-friendly controls.'),
       ('controls','Optional two-button assist','Desktop shows the default three input actions. Mobile shows auto-delivery assist.','With assist, only Left and Right remain; valid delivery occurs automatically.'),
       ('districts','Optional district picker','Browse regional art only if desired; the selected district PLAY launches immediately.','Locked districts clearly state the unlock requirement.'),
       ('loading','Cold-loading state','One Play action starts loading and automatically enters the run when ready.','No countdown or second Start button; Retry/Back only on failure.'),
       ('pause','Pause and resume','Pause freezes timer and motion, including on browser blur.','Resume continues same shift; Restart, Settings and Home are optional.'),
       ('results','Results and instant replay','Score, deliveries, earned medal and rewards are primary. A short original fanfare celebrates completion.','No forced share, shop, account or waiting for celebration effects.'),
       ('hint','Learn while riding','A single short in-world hint appears during the first safe section.','No separate tutorial screen; hints disappear on action or timeout.'),
       ('settings','Optional settings','Audio, quality, motion and two-button assistance stay out of the Play path.','Defaults are already playable; changes are saved locally.'),
       ('system','Original UI design system','Marigold primary actions, deep ink text, cyan delivery states and teal secondary actions.','Use 56 CSS px ride targets, 44 CSS px menu targets and responsive safe areas.')
    ]
    total=len(screens)+1
    rect(book,0,0,sw,sh,DARK);rect(book,38,sh-70,200,19,AMBER,r=4)
    tx(book,49,sh-64,'KHABARWALA  /  ORIGINAL UI & UX',9,INK,'DM-B')
    book.drawImage('media/branding/Khabarwala_Wordmark.png',38,sh-191,width=320,height=125,mask='auto');tx(book,386,sh-143,'QUICK-PLAY',34,white,'Barlow');tx(book,386,sh-185,'SCREEN BOOK',34,AQUA,'Barlow')
    tx(book,40,sh-215,'Mobile web + desktop web  |  One-click entry  |  Three ride actions',15,'#D7E6DE','DM-B')
    quick.viewport(book,'home',125,100,432,243,False)
    quick.viewport(book,'home',577,100,118,242.6,True)
    tx(book,40,49,'9 paired screens + design system  •  Version 1.2  •  Original art direction',10,AQUA,'DM-B')
    tx(book,sw-40,49,'UI mockups, not an implemented game.',9,white,'DM','right');book.showPage()
    for idx,(k,title,a,b) in enumerate(screens,1):
       rect(book,0,0,sw,sh,PAPER)
       tx(book,38,sh-36,f'UI SCREEN BOOK   /   {idx:02d}',10,TEAL,'DM-B')
       tx(book,38,sh-76,title,34,INK,'Barlow')
       y=119;h=365
       if k=='system':quick.system_plate(book,38,y,sw-76,338)
       else:quick.pair(book,k,38,y,sw-76,h)
       rect(book,38,53,sw-76,51,LIGHT,r=7)
       par(book,a,50,94,sw-100,11.6,14,INK);par(book,b,50,76,sw-100,10.8,13,MUTED)
       line(book,38,39,sw-38,39,LINE,.7);tx(book,38,22,'KHABARWALA  /  UI SCREEN BOOK  /  ORIGINAL DESIGN  /  V1.2',8,MUTED,'DM-B')
       tx(book,sw-38,22,f'{idx+1:02d} / {total:02d}',9,MUTED,'Mono','right');book.showPage()
    book.save()

if __name__=='__main__':
    make(GDD,'tmp/pdfs/quick/Khabarwala_Game_Design_Document.pdf')
    make(TDD,'tmp/pdfs/quick/Khabarwala_Engine_Independent_Technical_Architecture.pdf',True)
    screen_book('tmp/pdfs/quick/Khabarwala_Mobile_PC_UI_Screen_Book.pdf')
