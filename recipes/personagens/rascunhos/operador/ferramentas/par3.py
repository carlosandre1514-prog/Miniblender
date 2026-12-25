# par3.py saida pxm h0,h1 meia grade(0/1) vista=foto[:centro_h] ... : referência | nossa, mesma área e escala (vistas D0 D-90 D180 E0 E90 E180; fotos do br.sh)
import sys
from PIL import Image, ImageDraw, ImageFont
out=sys.argv[1]; S=float(sys.argv[2]); h0,h1=map(float,sys.argv[3].split(',')); M=float(sys.argv[4]); G=int(sys.argv[5])
D='/tmp/claude-0/s/887464718894/scratchpad/'; F=ImageFont.load_default(size=15)
R={'0':('rf.png',353,1),'-90':('rr.png',200,1),'90':('rl.png',220,-1),'180':('rb.png',330,-1)}
T=[]
for a in sys.argv[6:]:
    v,f=a.split('=');
    L=-1 if v[0]=='D' else 1; ang=v[1:]; rf,cx,sg=R[ang]; c0=float(f.split(':')[1]) if ':' in f else None; f=f.split(':')[0]
    # centro horizontal em coordenada da vista (para a direita de quem olha)
    c = (0.27*L if ang=='0' else -0.27*L if ang=='180' else 0.0); m=c if c0 is None else c0
    r=Image.open(D+'op/'+rf).convert('RGB'); o=Image.open(D+f).convert('RGB')
    k=831.7; a1=r.crop((round(cx+(m-M)*k),round(1560-h1*k),round(cx+(m+M)*k),round(1560-h0*k)))
    K=1701*o.height/1630; X=o.width/2+(m-c)*K; Y=lambda h:849*o.height/1630-(h-1.165)*K
    b1=o.crop((round(X-M*K),round(Y(h1)),round(X+M*K),round(Y(h0))))
    for im,gm in ((a1,0.72),(b1,1)):
        im=im.resize((round(2*M*S),round((h1-h0)*S)),Image.LANCZOS).point([int(255*(x/255)**gm) for x in range(256)]*3); d=ImageDraw.Draw(im)
        for i in range(int((m-M)*100)-1,int((m+M)*100)+2):
            if i%5==0:
                x=(i/100-m+M)*S
                if G: d.line([(x,0),(x,im.height)],fill=(110,120,80))
                d.text((x+2,2),str(i),fill=(255,240,120),font=F)
        for i in range(int(h0*100)-1,int(h1*100)+2):
            if i%5==0:
                y=(h1-i/100)*S
                if G: d.line([(0,y),(im.width,y)],fill=(110,120,80))
                d.text((2,y+1),str(i),fill=(255,240,120),font=F)
        T.append(im)
z=Image.new('RGB',(sum(t.width+8 for t in T),T[0].height),(200,60,60)); x=0
for t in T: z.paste(t,(x,0)); x+=t.width+8
z.save(D+out); print(z.size)
