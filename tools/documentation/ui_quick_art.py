import math
from io import BytesIO
from PIL import Image
from reportlab.lib.utils import ImageReader
from reportlab.lib.colors import Color, white
from build_indian import C,rect,line,poly,circ,ellipse,tx,arrow,card,tag,flow,place_art,TEAL,AQUA,INK,DARK,PAPER,SAND,CORAL,AMBER,LEAF,SLATE,MUTED,LINE,VIOLET,NAVY
PINK='#DE638D'; MARIGOLD='#F9B83D'; GOLD='#FFCD50'; CREAM='#FFF1D6'; DEEP='#193746'; DTEAL='#086F73'; CYAN='#54E3D6'; SAND2='#F7D6A2'
PORTRAIT='generated_images/exec-8f0e44ff-a186-4eff-a5d7-0814364fd759.png'
im=Image.open(PORTRAIT);PW,PH=im.size
IO=BytesIO();im.convert('RGB').save(IO,format='JPEG',quality=95,subsampling=0,optimize=True);IO.seek(0);PORTRAIT_READER=ImageReader(IO)
def mobile_art(c,n,x,y,w,h):
 q=n-1;xm=PW//2;ym=PH//2
 x0=0 if q%2==0 else xm+4;x1=xm-4 if q%2==0 else PW
 y0=0 if q//2==0 else ym+4;y1=ym-4 if q//2==0 else PH
 sw,sh=x1-x0,y1-y0;sf=max(w/sw,h/sh)
 c.saveState();p=c.beginPath();p.rect(x,y,w,h);c.clipPath(p,stroke=0,fill=0)
 c.drawImage(PORTRAIT_READER,x+(w-sw*sf)/2-x0*sf,y+(h-sh*sf)/2-(PH-y1)*sf,width=PW*sf,height=PH*sf,mask='auto')
 c.restoreState()
def rgba(hexcode,alpha):
 a=C(hexcode);return Color(a.red,a.green,a.blue,alpha=alpha)
def fade(c,x,y,w,h,alpha=.45):rect(c,x,y,w,h,rgba(DEEP,alpha))
def shadow_panel(c,x,y,w,h,fill=CREAM,stroke=MARIGOLD,r=18):
 rect(c,x+1,y-5,w,h,rgba(DEEP,.45),r=r);rect(c,x,y,w,h,fill,stroke,r)
def btn(c,x,y,w,h,label,kind='primary',icon=None,fs=20):
 if kind=='primary':fill,stroke,shadow,fg=MARIGOLD,'#D47C29','#A95023',DEEP
 elif kind=='muted':fill,stroke,shadow,fg='#E8D9B9','#AA986E','#756B56',DEEP
 elif kind=='light':fill,stroke,shadow,fg=CREAM,'#D6B57A','#986B3B',DEEP
 else:fill,stroke,shadow,fg=TEAL,'#0D6D6B','#094E51',white
 rect(c,x,y-4,w,h,shadow,r=min(17,h*.26));rect(c,x,y,w,h,fill,stroke,r=min(17,h*.26))
 line(c,x+min(10,w*.1),y+h-3,x+w-min(10,w*.1),y+h-3,rgba('#FFFFFF',.52),1.5)
 tx(c,x+w/2+(8 if icon=='play' else 0),y+h/2-fs*.31,label,fs,fg,'DM-B','center')
 if icon=='play':
  xx=x+w/2-pdfwidth(label,fs)/2-4;yy=y+h/2
  poly(c,[(xx-11,yy-8),(xx-11,yy+8),(xx+2,yy)],DEEP)
def pdfwidth(s,fs):
 from reportlab.pdfbase import pdfmetrics
 return pdfmetrics.stringWidth(s,'DM-B',fs)
def arrow_icon(c,x,y,sz,dir,fill=white):
 sign=-1 if dir=='left' else 1
 poly(c,[(x+sign*sz*.52,y),(x-sign*sz*.15,y+sz*.46),(x-sign*sz*.15,y+sz*.2),(x-sign*sz*.58,y+sz*.2),(x-sign*sz*.58,y-sz*.2),(x-sign*sz*.15,y-sz*.2),(x-sign*sz*.15,y-sz*.46)],fill)
def parcel_icon(c,x,y,s,fill=white,edge=DEEP):
 poly(c,[(x-s*.5,y-s*.3),(x,y-s*.52),(x+s*.5,y-s*.3),(x+s*.5,y+s*.26),(x,y+s*.5),(x-s*.5,y+s*.26)],fill,edge)
 line(c,x-s*.5,y+s*.26,x,y+.04*s,edge,1.5);line(c,x+s*.5,y+s*.26,x,y+.04*s,edge,1.5);line(c,x,y+.04*s,x,y-s*.52,edge,1.5)
 line(c,x-s*.22,y+s*.38,x+s*.27,y+s*.14,edge,1.2)
def pause_icon(c,x,y,s,fill=white):
 rect(c,x-s*.24,y-s*.36,s*.16,s*.72,fill,r=2);rect(c,x+s*.08,y-s*.36,s*.16,s*.72,fill,r=2)
def gear_icon(c,x,y,s,fill=white):
 for i in range(8):
  a=i*math.pi/4;circ(c,x+math.cos(a)*s*.36,y+math.sin(a)*s*.36,s*.12,fill)
 circ(c,x,y,s*.36,fill);circ(c,x,y,s*.15,DEEP)
def small_icon(c,x,y,r,kind='pause'):
 circ(c,x,y-3,r,rgba(DEEP,.5));circ(c,x,y,r,DEEP,CREAM,2)
 if kind=='pause':pause_icon(c,x,y,r*1.28,CREAM)
 elif kind=='settings':gear_icon(c,x,y,r*1.25,CREAM)
 elif kind=='back':arrow_icon(c,x,y,r*1.08,'left',CREAM)
def controls_touch(c,W,H,ready=True,assist=False):
 # True physical targets: artwork logical pixels >=64; all controls outside road's viewing region.
 y=62
 for x,d in [(46,'left'),(126,'right')]:
  circ(c,x,y-4,33,'#115451');circ(c,x,y,33,TEAL,CREAM,2);circ(c,x,y+1,26,rgba('#FFFFFF',.12))
  arrow_icon(c,x,y+3,25,d,CREAM);tx(c,x,y-21,d.upper(),9,white,'DM-B','center')
 if not assist:
  x=W-60;r=45
  circ(c,x,y-5,r,'#A65B24' if ready else '#254B56')
  circ(c,x,y,r,MARIGOLD if ready else DEEP,CYAN if ready else '#CADDD9',3)
  if ready:circ(c,x,y,r-5,MARIGOLD,CREAM,1)
  parcel_icon(c,x,y+7,27,CREAM if ready else '#A2D9D3',DEEP)
  tx(c,x,y-25,'DELIVER',11,DEEP if ready else white,'DM-B','center')
def controls_pc(c,W,H,assist=False):
 for x,l,cap in [(W/2-140,'A / ←','LEFT'),(W/2-35,'D / →','RIGHT')]:
  rect(c,x-42,19,84,33,DEEP,CREAM,r=6);tx(c,x,30,l,15,white,'DM-B','center');tx(c,x,9,cap,9,CREAM,'DM-B','center')
 if not assist:
  x=W/2+112;rect(c,x-62,17,124,36,MARIGOLD,CYAN,r=7);tx(c,x,30,'SPACE',15,DEEP,'DM-B','center');tx(c,x,8,'DELIVER',10,CREAM,'DM-B','center')
def logo(c,x,y,w,h,fs):
 # Sculpted arch-inspired original title block; no imitation of existing title marks.
 shape=c.beginPath();shape.moveTo(x,y);shape.lineTo(x,y+h*.62);shape.curveTo(x,y+h*.83,x+w*.3,y+h*.98,x+w*.5,y+h);shape.curveTo(x+w*.7,y+h*.98,x+w,y+h*.83,x+w,y+h*.62);shape.lineTo(x+w,y);shape.close()
 c.setFillColor(C(DEEP));c.setStrokeColor(C(MARIGOLD));c.setLineWidth(3);c.drawPath(shape,fill=1,stroke=1)
 line(c,x+10,y+8,x+w-10,y+8,MARIGOLD,2)
 # Small petal accents at arch shoulders, not UI controls.
 for dx in (16,w-16):circ(c,x+dx,y+h*.5,4,MARIGOLD)
 tx(c,x+w/2,y+h*.70,'PEDAL & PARCEL',fs*.27,CREAM,'DM-B','center')
 tx(c,x+w/2,y+h*.27,'GALI DASH',fs,MARIGOLD,'Barlow','center')
def frame_scene(c,W,H,mobile,wide_id,phone_id):
 if mobile:mobile_art(c,phone_id,0,0,W,H)
 else:place_art(c,wide_id,0,0,W,H)
def hud(c,W,H,mobile,hint=False,assist=False):
 frame_scene(c,W,H,mobile,13,2)
 if mobile:
  # top HUD mini cards, safe insets
  shadow_panel(c,12,H-85,123,65,DEEP,CREAM,14)
  parcel_icon(c,32,H-39,15,CREAM,DEEP);tx(c,49,H-47,'3 / 6',23,white,'DM-B');tx(c,25,H-68,'01:42',16,MARIGOLD,'DM-B')
  shadow_panel(c,W-155,H-85,105,65,DEEP,CREAM,14)
  tx(c,W-62,H-43,'1,240',21,white,'DM-B','right');tx(c,W-62,H-65,'×1.5',13,MARIGOLD,'DM-B','right')
  for i in range(3):circ(c,W-143+i*11,H-70,3.5,CYAN if i<2 else '#657983')
  small_icon(c,W-27,H-37,18,'pause')
  controls_touch(c,W,H,True,assist)
  if hint:
   shadow_panel(c,48,H-174,W-96,38,DEEP,MARIGOLD,12)
   tx(c,W/2,H-159,'Ride through the cyan pad' if assist else 'Tap DELIVER when it glows',11,CREAM,'DM-B','center')
 else:
  shadow_panel(c,22,H-80,198,62,DEEP,CREAM,15);parcel_icon(c,50,H-48,22,CREAM,DEEP);tx(c,70,H-45,'3 / 6',27,white,'DM-B');tx(c,70,H-67,'01:42',18,MARIGOLD,'DM-B')
  shadow_panel(c,W-230,H-80,160,62,DEEP,CREAM,15)
  tx(c,W-83,H-45,'1,240',28,white,'DM-B','right');tx(c,W-83,H-67,'×1.5',16,MARIGOLD,'DM-B','right')
  for i in range(3):circ(c,W-215+i*12,H-65,4,CYAN if i<2 else '#657983')
  small_icon(c,W-38,H-44,22,'pause')
  if hint:
   shadow_panel(c,W/2-149,H-138,298,43,DEEP,MARIGOLD,12);tx(c,W/2,H-122,'SPACE when the pad lights up',18,CREAM,'DM-B','center')
  controls_pc(c,W,H,assist)
def home(c,W,H,mobile):
 frame_scene(c,W,H,mobile,1,1)
 if mobile:
  logo(c,44,H-156,W-88,124,48)
  # distinct, one primary button; optional actions small and clearly secondary
  btn(c,38,82,W-76,68,'PLAY','primary',icon='play',fs=29)
  btn(c,38,25,125,43,'Districts','teal',fs=15)
  btn(c,W-163,25,125,43,'Settings','teal',fs=15)
 else:
  fade(c,0,0,360,H,.30)
  logo(c,31,H-195,331,155,64)
  btn(c,45,110,290,85,'PLAY','primary',icon='play',fs=38)
  btn(c,45,45,134,48,'Districts','teal',fs=19);btn(c,195,45,140,48,'Settings','teal',fs=19)
def topbar(c,W,H,title,mobile):
 rect(c,0,H-68,W,68,DEEP);line(c,0,H-68,W,H-68,MARIGOLD,3)
 small_icon(c,35,H-34,19,'back')
 tx(c,65,H-42,title,23 if mobile else 27,CREAM,'DM-B')
def districts(c,W,H,mobile):
 frame_scene(c,W,H,mobile,4,4);fade(c,0,0,W,H,.28);topbar(c,W,H,'Districts',mobile)
 if mobile:
  panelx,pw,py,ph=24,W-48,123,H-216
  shadow_panel(c,panelx,py,pw,ph,CREAM,MARIGOLD,18)
  mobile_art(c,4,panelx+9,py+ph-210,pw-18,201)
  tx(c,W/2,py+ph-245,'Dilli Bazaar',25,DEEP,'DM-B','center')
  tx(c,W/2,py+ph-273,'6 deliveries  •  3 shifts',13,MUTED,'DM','center')
  tx(c,W/2,py+ph-301,'0 / 3 complete',14,TEAL,'DM-B','center')
  btn(c,panelx+17,py+48,pw-34,61,'PLAY','primary',icon='play',fs=24)
  small_icon(c,51,py+17,15,'back');circ(c,W-51,py+17,15,DEEP);arrow_icon(c,W-51,py+17,14,'right',CREAM)
  tx(c,W/2,py+12,'1 / 5',13,DEEP,'DM-B','center')
  tx(c,W/2,83,'Next: Pink City Lanes · 2 bronze medals',11,CREAM,'DM-B','center')
 else:
  x=38;y=89;w=390;h=308
  shadow_panel(c,x,y,w,h,CREAM,MARIGOLD,17);place_art(c,1,x+10,y+147,w-20,h-157)
  tx(c,x+20,y+116,'Dilli Bazaar',27,DEEP,'DM-B');tx(c,x+20,y+89,'6 deliveries  •  0 / 3 complete',16,MUTED,'DM')
  btn(c,x+20,y+17,w-40,56,'PLAY','primary',icon='play',fs=26)
  for j,(name,i) in enumerate([('Pink City Lanes',2),('Ghat Quarter',3)]):
   xx=458+j*205;yy=124;ww=185;hh=240
   shadow_panel(c,xx,yy,ww,hh,CREAM,'#C8AD7C',13)
   place_art(c,i,xx+8,yy+105,ww-16,hh-113);tx(c,xx+ww/2,yy+78,name,19,DEEP,'DM-B','center')
   rect(c,xx+17,yy+28,ww-34,32,'#E6D3AA',r=6);tx(c,xx+ww/2,yy+39,'LOCKED',15,MUTED,'DM-B','center')
  tx(c,W-32,77,'Earn 2 bronze medals to unlock the next district.',14,CREAM,'DM-B','right')
def loading(c,W,H,mobile):
 frame_scene(c,W,H,mobile,16,4);fade(c,0,0,W,H,.34)
 pW=W-52 if mobile else 450;pH=160 if mobile else 176;x=(W-pW)/2;y=H*.43-pH/2
 shadow_panel(c,x,y,pW,pH,DEEP,MARIGOLD,20)
 tx(c,W/2,y+pH-41,'Opening the bazaar…',24 if mobile else 30,CREAM,'DM-B','center')
 rect(c,x+22,y+53,pW-44,22,'#42616C',r=10);rect(c,x+22,y+53,(pW-44)*.64,22,MARIGOLD,r=10)
 tx(c,W/2,y+59,'64%',13,DEEP,'DM-B','center')
 tx(c,W/2,y+24,'Starts automatically when ready',11 if mobile else 16,CREAM,'DM','center')
def pause(c,W,H,mobile):
 frame_scene(c,W,H,mobile,13,2);fade(c,0,0,W,H,.60)
 ww=W-62 if mobile else 390;hh=365 if mobile else 372;x=(W-ww)/2;y=(H-hh)/2
 shadow_panel(c,x,y,ww,hh,CREAM,MARIGOLD,22)
 tx(c,W/2,y+hh-54,'PAUSED',38 if mobile else 48,DEEP,'Barlow','center')
 btn(c,x+24,y+hh-131,ww-48,58,'RESUME','primary',icon='play',fs=25)
 btn(c,x+24,y+hh-197,ww-48,49,'Restart','teal',fs=19)
 btn(c,x+24,y+hh-254,ww-48,43,'Settings','light',fs=18)
 btn(c,x+24,y+hh-307,ww-48,43,'Home','light',fs=18)
def result(c,W,H,mobile):
 frame_scene(c,W,H,mobile,16,3)
 if mobile:
  ww=W-54;x=27;y=H-235;hh=206
  shadow_panel(c,x,y,ww,hh,DEEP,MARIGOLD,20)
  circ(c,W/2,y+hh-37,26,MARIGOLD,CREAM,2);tx(c,W/2,y+hh-42,'GOLD',11,DEEP,'DM-B','center')
  tx(c,W/2,y+hh-94,'2,430',48,white,'Barlow','center')
  tx(c,W/2,y+hh-125,'6 / 6 delivered',17,CREAM,'DM-B','center')
  tx(c,W/2,y+hh-152,'+24 coins   •   +270 XP',13,MARIGOLD,'DM-B','center')
  btn(c,25,82,W-50,67,'PLAY AGAIN','primary',icon='play',fs=23);btn(c,80,27,W-160,43,'Home','teal',fs=17)
 else:
  # use celebration portrait panel in right-side artwork; show friendly reward panel on left
  mobile_art(c,3,W-335,0,335,H)
  fade(c,0,0,W-335,H,.30)
  ww=360;x=38;y=51;hh=407
  shadow_panel(c,x,y,ww,hh,DEEP,MARIGOLD,20)
  circ(c,x+ww/2,y+hh-62,40,MARIGOLD,CREAM,3);tx(c,x+ww/2,y+hh-69,'GOLD',17,DEEP,'DM-B','center')
  tx(c,x+ww/2,y+hh-145,'2,430',61,white,'Barlow','center')
  tx(c,x+ww/2,y+hh-183,'6 / 6 delivered',23,CREAM,'DM-B','center')
  tx(c,x+ww/2,y+hh-218,'+24 coins   •   +270 XP',18,MARIGOLD,'DM-B','center')
  btn(c,x+25,y+73,ww-50,66,'PLAY AGAIN','primary',icon='play',fs=26)
  btn(c,x+100,y+16,ww-200,43,'Home','teal',fs=18)
def settings(c,W,H,mobile):
 frame_scene(c,W,H,mobile,4,4);fade(c,0,0,W,H,.40);topbar(c,W,H,'Settings',mobile)
 ww=W-32 if mobile else 545;hh=H-125 if mobile else H-105;x=(W-ww)/2;y=35 if mobile else 20
 shadow_panel(c,x,y,ww,hh,CREAM,MARIGOLD,20)
 if mobile: spacing=70; first=y+hh-56
 else:spacing=55; first=y+hh-45
 opts=[('Sound','ON'),('Quality','AUTO'),('Reduced motion','OFF'),('Auto-deliver (2 buttons)','OFF'),('Control side','RIGHT')]
 for i,(name,val) in enumerate(opts):
  yy=first-i*spacing
  tx(c,x+17,yy,name,13 if mobile else 19,DEEP,'DM-B')
  if i in (0,2,3):
   xx=x+ww-65;rect(c,xx,yy-7,48,23,TEAL if val=='ON' else '#B6AB97',r=11);circ(c,xx+36 if val=='ON' else xx+12,yy+4,9,CREAM)
  else:
   xx=x+ww-85;rect(c,xx,yy-9,67,27,'#DFEAE1',TEAL,r=6);tx(c,xx+33.5,yy+1,val,12 if mobile else 14,TEAL,'DM-B','center')
  line(c,x+14,yy-19,x+ww-14,yy-19,'#D5C6A6',1)
 btn(c,x+30,y+23,ww-60,47,'DONE','primary',fs=20)
def ui_screen(c,k,W,H,mobile):
 if k=='home':home(c,W,H,mobile)
 elif k=='hud':hud(c,W,H,mobile)
 elif k=='controls':hud(c,W,H,mobile,False,mobile)
 elif k=='districts':districts(c,W,H,mobile)
 elif k=='loading':loading(c,W,H,mobile)
 elif k=='pause':pause(c,W,H,mobile)
 elif k=='results':result(c,W,H,mobile)
 elif k=='hint':hud(c,W,H,mobile,True,False)
 elif k=='settings':settings(c,W,H,mobile)
 else:hud(c,W,H,mobile)
def viewport(c,k,x,y,w,h,mobile):
 # black device outline with inset clipped rendering, no fake browser chrome
 rect(c,x-2,y-2,w+4,h+4,DEEP,r=8)
 c.saveState();clip=c.beginPath();clip.roundRect(x,y,w,h,5);c.clipPath(clip,stroke=0,fill=0)
 W,H=(360,740) if mobile else (900,506)
 c.translate(x,y);c.scale(w/W,h/H);ui_screen(c,k,W,H,mobile);c.restoreState()
def pair(c,k,x,y,w,h):
 # Large phone viewport and 16:9 PC. Use remaining vertical space for concise input mapping.
 pw=0.275*w;ph=pw*740/360
 if ph>h-20:ph=h-20;pw=ph*360/740
 dw=w-pw-19;dh=dw*506/900
 phoneX=x+w-pw
 desktopY=y+(ph-dh)*.52
 phoneY=y
 viewport(c,k,x,desktopY,dw,dh,False)
 viewport(c,k,phoneX,phoneY,pw,ph,True)
 tx(c,x,desktopY+dh+8,'PC WEB  /  16:9',9,TEAL,'DM-B')
 tx(c,phoneX,phoneY+ph+8,'MOBILE WEB'+('  /  ASSIST' if k=='controls' else ''),8.3,TEAL,'DM-B')
 if k in ('hud','controls','hint'):
  tx(c,x+3,desktopY-16,'A / ←   LEFT      D / →   RIGHT      SPACE   DELIVER',9,DEEP,'DM-B')
 else:
  foot={'home':'PLAY begins immediately — no setup.','districts':'Optional screen; Play directly launches selected district.','loading':'Automatically enters the route; no second tap.','pause':'Resume returns to the same run.','results':'Play Again launches the next shift.','settings':'Optional; default settings already playable.'}.get(k,'')
  tx(c,x+3,desktopY-16,foot,8.8,DEEP,'DM-B')
def system_plate(c,x,y,w,h):
 rect(c,x,y,w,h,'#F3E7D1',r=9)
 # Left palette swatches and text; right genuine button states
 tx(c,x+14,y+h-26,'COLOR & SHAPE TOKENS',12,DEEP,'DM-B')
 cs=[('MARIGOLD',MARIGOLD),('TEAL',TEAL),('ROSE',PINK),('CYAN',CYAN),('TERRACOTTA',CORAL),('INK',DEEP)]
 for i,(l,col) in enumerate(cs):
  xx=x+14+(i%3)*91; yy=y+h-96-(i//3)*58
  rect(c,xx,yy,81,39,col,r=5);tx(c,xx+40.5,yy-12,l,8,DEEP,'DM-B','center')
 tx(c,x+14,y+47,'TITLE: condensed, bold',12,DEEP,'Barlow')
 tx(c,x+14,y+28,'UI: rounded sans, high contrast',10,DEEP,'DM')
 xx=x+w-214
 tx(c,xx,y+h-26,'BUTTON STATES',12,DEEP,'DM-B')
 btn(c,xx,y+h-82,192,39,'PLAY','primary',icon='play',fs=18)
 btn(c,xx,y+h-132,192,39,'DISTRICTS','teal',fs=15)
 btn(c,xx,y+h-182,192,39,'NOT READY','muted',fs=15)
 tx(c,xx,y+23,'56 px ride  |  44 px menu  |  12 px gap',9,DEEP,'DM-B')
# Dedicated diagrams for new technical and rule figures.
def quick_diagram(c,k):
 rect(c,0,0,515,186,'#F1EBDC',r=9)
 if k=='lanemotor' or k=='routequick':
  # lane corridor top-down schematic
  rect(c,20,25,475,129,'#687F80',r=10)
  for yy in (68,111):line(c,30,yy,484,yy,CREAM,1.4,[13,9])
  for (xx,yy,col,l) in [(84,46,TEAL,'L'),(156,90,TEAL,'C'),(242,133,TEAL,'R')]:
   circ(c,xx,yy,13,col,CREAM,2);tx(c,xx,yy-4,l,11,white,'DM-B','center')
  arrow(c,94,46,148,84,CYAN,2.7);arrow(c,170,90,229,128,CYAN,2.7);arrow(c,258,133,340,133,CYAN,2.7)
  ellipse(c,352,113,55,32,'#A6F1DC');ellipse(c,365,120,30,15,TEAL)
  tx(c,379,125,'PAD',7,white,'DM-B','center')
  rect(c,420,27,63,125,rgba(MARIGOLD,.25),r=4);tx(c,451,88,'AUTO',10,DEEP,'DM-B','center');tx(c,451,75,'CONTINUE',8,DEEP,'DM-B','center')
  tx(c,24,165,'AUTHOR ROUTE + LANE SLOTS',10,TEAL,'DM-B');tx(c,257,9,'Automatic route travel → left/right shifts → matching lane delivery',9,MUTED,'DM','center')
  return
 if k=='deliverytap':
  flow(c,['AUTO RIDE','READY GLOW','TAP DELIVER','SCORE'],['Route moves','Correct lane','One tap only','Auto continue'],[TEAL,CYAN,MARIGOLD,PINK]);return
 if k=='loopquick':flow(c,['PLAY','AUTO RIDE','DELIVER','REPLAY'],['One click','Left / right','Single tap','One click again'],[MARIGOLD,TEAL,CYAN,PINK]);return
 vals={
 'inputquick':(['TOUCH / KEYS','EDGE BUFFER','RIDE INTENTS','DOMAIN'],['Buttons / A D Space','No repeat','L / R / Deliver','Lane + handoff']),
 'deliverytaptech':(['ELIGIBLE','TAP','VALIDATE','COMMIT'],['Lane + corridor','Input edge','Collision guard','One score event']),
 'uiquicktech':(['HOME','QUICK PLAY','RUN HUD','RESULTS'],['Optional tabs','No setup','3 ride inputs','Replay direct']),
 'performancequick':(['SHELL','PREFETCH','PLAY','RENDER'],['Lightweight','District bundle','Cold/warm','30 / 60 fps']),
 'webquick':(['BROWSER SHELL','CAPABILITIES','BUNDLE','ACTIVE RIDE'],['Touch / keys','Render tier','Async + cache','Single session']),
 'launchquicktech':(['PLAY CLICK','DEFAULT ROUTE','WORLD READY','AUTO RIDE'],['Latch request','No setup','Load / bind','Start tick']),
 'fsmquick':(['HOME','LOAD / READY','PLAYING','RESULTS'],['One click','Autostart','Pause / recover','Replay direct']),
 }
 if k in vals:
  flow(c,*vals[k],[TEAL,LEAF,MARIGOLD,VIOLET]);return
