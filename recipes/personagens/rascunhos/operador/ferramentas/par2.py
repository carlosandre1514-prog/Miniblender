# par2.py saida ref.png nossa.jpg cxRef cxNossa x0,x1,y0,y1 px/m : recorta a mesma área das duas com grade de 5 cm e 1 cm (rótulos em cm)
import sys
from PIL import Image, ImageDraw, ImageFont
out, rf, of, cr, cn, box, S = sys.argv[1:8]; S=float(S); cr=float(cr); cn=float(cn); x0,x1,y0,y1=map(float,box.split(','))
D='/tmp/claude-0/s/887464718894/scratchpad/'; F=ImageFont.load_default(size=15)
r=Image.open(D+'op/'+rf).convert('RGB'); o=Image.open(D+of).convert('RGB'); W,H=o.size; top,bot=143/1630*H,1556/1630*H; K=(bot-top)/1.866
def c(im,cx,gy,k,gm):
    a=im.crop((int(cx+x0*k),int(gy-y1*k),int(cx+x1*k),int(gy-y0*k))).resize((int((x1-x0)*S),int((y1-y0)*S)),Image.LANCZOS).point([int(255*(x/255)**gm) for x in range(256)]*3); d=ImageDraw.Draw(a)
    for i in range(int(x0*100)-1,int(x1*100)+2):
        if i%5==0: X=(i/100-x0)*S; d.line([(X,0),(X,a.height)],fill=(255,190,60) if i%10==0 else (90,150,190)); d.text((X+2,2),str(i),fill=(255,240,120),font=F)
    for i in range(int(y0*100)-1,int(y1*100)+2):
        if i%5==0: Y=(y1-i/100)*S; d.line([(0,Y),(a.width,Y)],fill=(255,190,60) if i%10==0 else (90,150,190)); d.text((2,Y+1),str(i),fill=(255,240,120),font=F)
    return a
a,b=c(r,cr,1560,831.7,0.7),c(o,cn,bot,K,1); z=Image.new('RGB',(a.width*2+12,a.height),(200,60,60)); z.paste(a,(0,0)); z.paste(b,(a.width+12,0)); z.save(D+out); print(z.size)
