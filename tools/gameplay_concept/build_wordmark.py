#!/usr/bin/env python3
"""Render the original Khabarwala bilingual wordmark at transparent 1100×430."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, features
ROOT = Path(__file__).resolve().parents[2]
W,H=1100,430
def render():
    if not features.check_feature('raqm'):
        raise RuntimeError("Pillow with RAQM is required for authentic Devanagari shaping.")
    im=Image.new("RGBA",(W,H)); d=ImageDraw.Draw(im)
    gold="#FFCE5B"; cream="#FFF4D6"; ink="#172F3C"; teal="#0F4D56"
    # Original marquee with arched crown, double frame, and jewel accents.
    shape=[(35,120),(105,58),(365,36),(550,11),(735,36),(995,58),(1065,120),(1065,399),(35,399)]
    d.polygon([(x,y+12) for x,y in shape],fill="#10222E")
    d.polygon(shape,fill=ink,outline="#BA752D",width=12)
    inner=[(53,129),(115,76),(370,54),(550,29),(730,54),(985,76),(1047,129),(1047,377),(53,377)]
    d.polygon(inner,fill=teal,outline=gold,width=4)
    for x in [95,1005]:
        d.polygon([(x,175),(x+16,201),(x,227),(x-16,201)],fill=gold)
        for y in [150,251]:d.ellipse((x-6,y-6,x+6,y+6),fill=cream)
    for x in [165,935]:
        d.line((x-28,344,x+28,344),fill=gold,width=3)
        d.polygon([(x,335),(x+10,344),(x,353),(x-10,344)],fill=gold)
    def center(text,font,y,fill,stroke_width=0,stroke_fill=None):
        b=d.textbbox((0,0),text,font=font,stroke_width=stroke_width)
        d.text(((W-b[2]-b[0])/2,y-(b[1]+b[3])/2),text,font=font,fill=fill,stroke_width=stroke_width,stroke_fill=stroke_fill)
    hindi=ImageFont.truetype(str(ROOT/'fonts/eczar/Eczar_700Bold.ttf'),202)
    latin=ImageFont.truetype(str(ROOT/'fonts/barlow-condensed/BarlowCondensed_700Bold.ttf'),59)
    center("खबरवाला",hindi,215,"#8A4E1D",5,ink)
    center("खबरवाला",hindi,203,gold,3,ink)
    center("K H A B A R W A L A",latin,332,cream)
    return im
if __name__=="__main__":
    out=ROOT/'media/branding/Khabarwala_Wordmark.png'
    out.parent.mkdir(parents=True,exist_ok=True)
    render().save(out,optimize=True)
