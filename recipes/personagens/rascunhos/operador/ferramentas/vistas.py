# vistas.py: recortes da referência dos braços com régua em pixels; converte traços em pixels para [ângulo, altura mm, relevo]
import math, sys, json
sys.path.insert(0,'/tmp/claude-0/s/887464718894/scratchpad/op')
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/887464718894/scratchpad/'; A=831.7; k=1413.9
F=ImageFont.load_default(size=15)
def T(L,x0): return sorted([(1.5-y/k, x0+l/k, x0+r/k) for y,l,r in L])
P1=[(100,182,310),(160,185,305),(220,165,300),(280,145,290),(330,125,280),(360,122,285),(400,100,290),(450,80,265),(500,66,245),(550,62,225),(600,65,205),(620,55,195),(660,48,180),(695,55,170),(735,55,160)]
P2=[(100,50,180),(160,65,185),(220,75,205),(280,90,230),(320,100,240),(360,90,245),(400,100,268),(450,110,288),(500,130,302),(550,150,305),(600,175,308),(640,190,315),(690,210,320),(735,215,318)]
P3=[(130,77,322),(200,72,312),(260,77,297),(310,82,272),(350,80,262),(400,95,285),(440,112,297),(500,132,302),(550,147,310),(600,182,317),(640,187,330),(690,207,332),(720,227,330),(735,230,330)]
P4=[(130,249,477),(200,254,474),(260,269,477),(310,289,474),(350,299,469),(400,289,459),(440,269,439),(500,264,434),(550,254,419),(600,249,389),(640,239,379),(690,239,369),(735,239,350)]
P5=[(160,157,292),(220,142,287),(280,132,282),(320,127,272),(360,120,262),(400,102,262),(450,87,257),(500,77,242),(550,70,217),(600,67,197),(650,64,182),(700,70,177),(735,80,157)]
P6=[(160,53,178),(220,53,203),(280,63,223),(320,68,228),(360,78,233),(400,93,253),(450,108,273),(500,113,280),(550,128,283),(600,163,290),(650,178,298),(700,183,293),(735,193,278)]
# vista: (arquivo, centro x, x0, x1, silhueta, ângulo no centro, sentido para a direita da imagem)
V={'Df':('rf',353,-0.40,-0.21,T(P1,-.42),0,-1),'Ef':('rf',353,0.21,0.40,T(P2,.16),0,1),
   'Dl':('rr',200,-0.13,0.09,T(P3,-.17),90,-1),'El':('rl',220,-0.03,0.19,T(P4,-.17),90,1),
   'Et':('rb',330,-0.38,-0.19,T(P5,-.4),180,1),'Dt':('rb',330,0.19,0.38,T(P6,.14),180,-1)}
def recorte(n,y0,y1,s,gm=0.66):
    f,cx,x0,x1,*_=V[n]; im=Image.open(S+f'op/{f}.png').convert('RGB'); chao=1560
    c=im.crop((int(cx+x0*A),int(chao-y1*A),int(cx+x1*A),int(chao-y0*A))); c=c.resize((int((x1-x0)*A*s),int((y1-y0)*A*s)),Image.LANCZOS).point([int(255*(x/255)**gm) for x in range(256)]*3); d=ImageDraw.Draw(c)
    for x in range(0,c.width,50): d.line([(x,0),(x,c.height)],fill=(90,150,190) if x%100 else (255,190,60),width=1); (x%100==0) and d.text((x+2,1),str(x),fill=(255,230,120),font=F)
    for y in range(0,c.height,50): d.line([(0,y),(c.width,y)],fill=(90,150,190) if y%100 else (255,190,60),width=1); (y%100==0) and d.text((2,y+1),str(y),fill=(255,230,120),font=F)
    return c
def folha(ns,y0,y1,s,out,gm=0.66):
    I=[recorte(n,y0,y1,s,gm) for n in ns]; z=Image.new('RGB',(sum(i.width for i in I)+12*(len(I)-1),I[0].height),(255,255,255)); x=0
    for i in I: z.paste(i,(x,0)); x+=i.width+12
    z.save(S+out); print(out,z.size,[i.width for i in I])
def conv(n,y0,y1,s,linhas):
    """linhas: [[(px,py,d),...],...] → [[g, h mm, d],...]"""
    f,cx,x0,x1,sil,g0,sg=V[n]; out=[]
    for l in linhas:
        r=[]
        for px,py,d in l:
            h=y1-py/(A*s); x=x0+px/(A*s); q=max(sil[0][0],min(sil[-1][0],h)); i=next(i for i in range(len(sil)-1) if sil[i+1][0]>=q-1e-9); t=(q-sil[i][0])/(sil[i+1][0]-sil[i][0]); a=sil[i][1]+t*(sil[i+1][1]-sil[i][1]); b=sil[i][2]+t*(sil[i+1][2]-sil[i][2])
            w=max(-0.985,min(0.985,(x-(a+b)/2)/((b-a)/2))); g=(g0+sg*math.degrees(math.asin(w))+360)%360; g=g if g<300 else g-360; r.append([round(g),round(h*1000),d])
        out.append(r)
    return out
