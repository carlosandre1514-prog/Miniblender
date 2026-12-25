# refg.py saida pxm az centro_m meia h0,h1 [gama] : só a ficha, com grade de 1 cm (linhas fortes a cada 5)
import sys
from PIL import Image, ImageDraw, ImageFont
out,S,ang,m,M=sys.argv[1],float(sys.argv[2]),sys.argv[3],float(sys.argv[4]),float(sys.argv[5]); h0,h1=map(float,sys.argv[6].split(',')); gm=float(sys.argv[7]) if len(sys.argv)>7 else .66
D='/tmp/claude-0/s/887464718894/scratchpad/'; F=ImageFont.load_default(size=16); R={'0':('rf.png',353),'-90':('rr.png',200),'90':('rl.png',220),'180':('rb.png',330)}; rf,cx=R[ang]; k=831.7
r=Image.open(D+'op/'+rf).convert('RGB'); a=r.crop((round(cx+(m-M)*k),round(1560-h1*k),round(cx+(m+M)*k),round(1560-h0*k))).resize((round(2*M*S),round((h1-h0)*S)),Image.LANCZOS).point([int(255*(x/255)**gm) for x in range(256)]*3)
b=a.copy(); d=ImageDraw.Draw(b)
for i in range(int((m-M)*100)-1,int((m+M)*100)+2):
    x=(i/100-m+M)*S; d.line([(x,0),(x,a.height)],fill=(255,210,60) if i%5==0 else (70,150,200))
    if i%5==0: d.text((x+2,2),str(i),fill=(255,240,120),font=F)
for i in range(int(h0*100)-1,int(h1*100)+2):
    y=(h1-i/100)*S; d.line([(0,y),(a.width,y)],fill=(255,210,60) if i%5==0 else (70,150,200))
    if i%5==0: d.text((2,y+1),str(i),fill=(255,240,120),font=F)
a=Image.blend(a,b,.42); a.save(D+out); print(a.size)
