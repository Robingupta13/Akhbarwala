"""Label offline pose contact sheet; run after Blender render: python tools/material-authoring/label-bicycle-poses.py media/art-review/v13/bicycle_contact_poses.jpg"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import sys
p=Path(sys.argv[1]); im=Image.open(p).convert('RGB'); w,h=im.size
canvas=Image.new('RGB',(w,h+86),'#18343a'); canvas.paste(im,(0,46)); d=ImageDraw.Draw(canvas)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
d.text((22,12),'AKHBARWALA V13  |  OFFLINE CONTACT-POSE DIAGNOSTIC',font=ImageFont.truetype(bold,18),fill='#f4e9cb')
d.text((20,h+57),'Left to right: Cruise  /  Bank + braking  /  Paper release.  Runtime rig poses, offline studio lighting (not gameplay).',font=ImageFont.truetype(font,16),fill='#d7e9e4')
canvas.save(p,quality=94)
