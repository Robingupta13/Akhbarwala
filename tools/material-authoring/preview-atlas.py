"""Produce material diagnostics from exact runtime atlas bytes (not game screenshot)."""
from PIL import Image, ImageDraw, ImageFont
import numpy as np,sys
buf=np.fromfile(sys.argv[1],dtype=np.uint8).reshape(256,256,4)
names=['CHALK PLASTER','STAINED WOOD','WOVEN FABRIC','PAINTED SKIN','PAPER FIBERS','ENAMEL PAINT','BRUSHED METAL','MOLDED RUBBER','GLASS','LEAF / PETAL','RIPPLED WATER','SANDSTONE','GLAZED CLAY','PAINTED FUR','DRY SOIL']
cols=['#e9bb91','#ab7242','#c79758','#c98055','#ecd9b1','#188c5f','#a9b8be','#3c4146','#82bdc8','#659748','#5c9eb0','#ceae86','#bf7555','#b77740','#96704c']
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda x:ImageFont.truetype(font,x);B=lambda x:ImageFont.truetype(bold,x)
im=Image.new('RGB',(1380,1060),'#101f27');draw=ImageDraw.Draw(im)
draw.text((36,26),'KHABARWALA  /  v0.11  —  PAINTERLY SURFACE LIBRARY',font=B(28),fill='#ffdb9f')
draw.text((36,71),'Exact runtime texture channels  •  illustrative shaded swatches  •  not a gameplay capture',font=F(19),fill='#b1cbc9')
for k,(name,color) in enumerate(zip(names,cols)):
 x=35+(k%5)*266;y=118+(k//5)*306
 x0=(k%4)*64+2;y0=(k//4)*64+2
 raw=buf[y0:y0+60,x0:x0+60].astype(float)/255.
 base=np.array([int(color[i:i+2],16) for i in (1,3,5)])/255.
 # Diagnostic visualization of the atlas with a single directional relief response.
 light=.88+(raw[:,:,0]-.5)*.82+(np.roll(raw[:,:,2],1,axis=0)-raw[:,:,2])*.40
 rgb=np.clip(base[None,None,:]*light[...,None]+raw[:,:,3,None]*.06,0,1)
 tile=Image.fromarray((rgb*255).astype('uint8')).resize((248,168),Image.Resampling.BICUBIC)
 draw.rounded_rectangle((x,y,x+248,y+277),radius=10,fill='#1a3039',outline='#2e5158',width=2)
 im.paste(tile,(x,y));draw.text((x+10,y+176),f'{k+1:02d}  {name}',font=B(15),fill='#ffdfac')
 for j,label in enumerate(['VALUE','ROUGH','HEIGHT','WEAR']):
  gray=Image.fromarray((raw[:,:,j]*255).astype('uint8')).convert('RGB').resize((52,48),Image.Resampling.BILINEAR)
  im.paste(gray,(x+10+j*59,y+202));draw.text((x+10+j*59,y+251),label,font=F(10),fill='#adc6c1')
im.save(sys.argv[2])
