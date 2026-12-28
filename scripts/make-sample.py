"""Draws public/base.png: an invented person on a video call, used as the sample photo.

Run: python3 scripts/make-sample.py [out.png]. Needs Pillow (in the app deps).
"""
import random
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W,H=1280,960
random.seed(7)
def lin(c1,c2,t): return tuple(int(a+(b-a)*t) for a,b in zip(c1,c2))
# background room
bg=Image.new('RGB',(W,H))
d=ImageDraw.Draw(bg)
for y in range(H): d.line([(0,y),(W,y)],fill=lin((214,205,192),(168,156,142),y/H))
# window with daylight
d.rectangle([820,90,1200,560],fill=(236,240,238)); 
for x in (1010,): d.rectangle([x-6,90,x+6,560],fill=(196,188,176))
d.rectangle([820,320,1200,332],fill=(196,188,176))
# bookshelf left
d.rectangle([60,120,470,700],fill=(120,92,70))
cols=[(70,98,120),(176,96,72),(214,180,110),(92,120,92),(150,150,160),(200,120,100),(60,70,90)]
for sy in (150,330,510):
    x=80
    d.rectangle([70,sy+150,460,sy+162],fill=(96,72,54))
    while x<440:
        w=random.randint(18,34); h=random.randint(100,145)
        d.rectangle([x,sy+150-h,x+w,sy+150],fill=random.choice(cols)); x+=w+3
# plant
d.rectangle([560,560,660,700],fill=(170,110,80))
for i in range(14):
    cx=610+random.randint(-90,90); cy=440+random.randint(-90,80)
    d.ellipse([cx-40,cy-18,cx+40,cy+18],fill=lin((70,110,70),(110,150,90),random.random()))
# desk
d.rectangle([0,760,W,H],fill=(140,110,86))
bg=bg.filter(ImageFilter.GaussianBlur(14))
# light falloff
vig=Image.new('L',(W,H),0); vd=ImageDraw.Draw(vig)
vd.ellipse([-300,-200,W+300,H+300],fill=255); vig=vig.filter(ImageFilter.GaussianBlur(120))
dark=Image.new('RGB',(W,H),(60,52,46)); bg=Image.composite(bg,dark,vig)
# person (adult, invented)
p=Image.new('RGBA',(W,H),(0,0,0,0)); q=ImageDraw.Draw(p)
skin=(196,146,112); skin_sh=(172,124,94); hair=(52,38,32); top=(62,86,112)
q.rounded_rectangle([330,700,950,1100],radius=200,fill=top)          # shoulders
q.polygon([(560,700),(640,790),(720,700)],fill=(236,232,224))        # collar shirt
q.rectangle([588,600,692,720],fill=skin_sh)                           # neck
q.ellipse([500,300,780,640],fill=skin)                                # face
q.ellipse([488,430,522,500],fill=skin_sh); q.ellipse([758,430,792,500],fill=skin_sh)  # ears
q.chord([492,262,788,520],180,360,fill=hair); q.rectangle([492,380,516,440],fill=hair); q.rectangle([764,380,788,440],fill=hair)
q.ellipse([500,290,640,400],fill=hair)
# features
for ex in (585,695):
    q.ellipse([ex-16,455,ex+16,475],fill=(250,248,244)); q.ellipse([ex-8,457,ex+8,473],fill=(58,44,36))
    q.arc([ex-26,425,ex+26,450],200,340,fill=hair,width=7)
q.line([(640,480),(632,540),(648,544)],fill=skin_sh,width=5)
q.arc([595,555,685,600],15,165,fill=(150,80,70),width=6)
# glasses
for ex in (585,695): q.rounded_rectangle([ex-38,440,ex+38,492],radius=16,outline=(40,40,44),width=5)
q.line([(623,462),(657,462)],fill=(40,40,44),width=5)
p=p.filter(ImageFilter.GaussianBlur(1.2))
img=bg.convert('RGBA'); img.alpha_composite(p)
# key light on face
glow=Image.new('L',(W,H),0); gd=ImageDraw.Draw(glow); gd.ellipse([520,320,860,640],fill=40); glow=glow.filter(ImageFilter.GaussianBlur(60))
img=Image.composite(Image.new('RGBA',(W,H),(255,236,210,255)),img,glow)
# call UI: name pill + mic
ui=ImageDraw.Draw(img)
try:
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',34)
except OSError:
    f=ImageFont.load_default()
ui.rounded_rectangle([84,826,284,880],radius=14,fill=(20,22,26,190))
ui.text((106,833),"Sam R.",font=f,fill=(255,255,255))
ui.ellipse([300,816,368,884],fill=(20,22,26,190))
ui.rounded_rectangle([324,830,344,860],radius=10,fill=(255,255,255)); ui.arc([316,838,352,868],0,180,fill=(255,255,255),width=4); ui.line([(334,868),(334,876)],fill=(255,255,255),width=4)
img=img.convert('RGB').resize((640,480),Image.LANCZOS)
img.save(sys.argv[1] if len(sys.argv) > 1 else 'public/base.png')
