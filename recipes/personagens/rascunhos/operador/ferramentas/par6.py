# par6.py saida.png pxm x0,x1 h0,h1 grade(0/1) modo az=foto ... : ficha e nosso modelo com a MESMA câmera (0,95 m de altura, 4,67 m) e recorte
# modo: lado (ficha | nossa) ou sobre (ficha com o contorno do nosso em vermelho)
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
out=sys.argv[1]; S=float(sys.argv[2]); x0,x1=map(float,sys.argv[3].split(',')); h0,h1=map(float,sys.argv[4].split(',')); G=int(sys.argv[5]); M=sys.argv[6]
D='/tmp/claude-0/s/887464718894/scratchpad/'; F=ImageFont.load_default(size=15); k=831.7
R={'0':('rf.png',353),'-90':('rr.png',200),'90':('rl.png',220),'180':('rb.png',330)}; T=[]
W=round((x1-x0)*S); H=round((h1-h0)*S)
for a in sys.argv[7:]:
    ang,f=a.split('='); rf,cx=R[ang]; r=Image.open(D+'op/'+rf).convert('RGB')
    a1=r.transform((W,H),Image.AFFINE,(k/S,0,cx+x0*k,0,k/S,1560-h1*k),Image.BICUBIC).point([int(255*(x/255)**0.72) for x in range(256)]*3)
    o=Image.open(D+f).convert('RGB'); top=o.height-round(o.width*(h1-h0)/(x1-x0)); o=o.crop((0,max(0,top),o.width,o.height)).resize((W,H),Image.LANCZOS)
    L=[a1,o] if M=='lado' else [Image.blend(a1,o,0.5)] if M=='meio' else [a1,o]
    for im in L:
        d=ImageDraw.Draw(im)
        for i in range(int(x0*100)-1,int(x1*100)+2):
            if i%5==0:
                x=(i/100-x0)*S
                if G: d.line([(x,0),(x,H)],fill=(110,120,80))
                d.text((x+2,2),str(i),fill=(255,240,120),font=F)
        for i in range(int(h0*100)-1,int(h1*100)+2):
            if i%5==0:
                y=(h1-i/100)*S
                if G: d.line([(0,y),(W,y)],fill=(110,120,80))
                d.text((2,y+1),str(i),fill=(255,240,120),font=F)
        T.append(im)
z=Image.new('RGB',(sum(t.width+8 for t in T),H),(200,60,60)); x=0
for t in T: z.paste(t,(x,0)); x+=t.width+8
z.save(D+out); print(z.size)
