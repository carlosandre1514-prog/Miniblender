# grade.py: recorte da referência com grade de altura (m) e ângulo em volta do membro (graus), a partir da silhueta
import math, sys
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/887464718894/scratchpad/'; A=831.7
F=ImageFont.load_default(size=17)
def grade(view, cx, x0,x1,y0,y1, sil, g0, sgn, out, s=3.6, gm=0.72, chao=1560, passo=0.02, graus=(-60,-30,0,30,60)):
    """sil: [(h, xEsq, xDir)] em metros a partir de cx; g0 = ângulo no centro da vista; sgn = sentido do ângulo para a direita"""
    im=Image.open(S+f'op/{view}.png').convert('RGB')
    c=im.crop((int(cx+x0*A),int(chao-y1*A),int(cx+x1*A),int(chao-y0*A)))
    c=c.resize((int(c.width*s),int(c.height*s)),Image.LANCZOS).point([int(255*(x/255)**gm) for x in range(256)]*3)
    d=ImageDraw.Draw(c); X=lambda x:(x-x0)*A*s; Y=lambda y:(y1-y)*A*s
    h=math.ceil(y0/passo)*passo
    while h<y1:
        d.line([(0,Y(h)),(c.width,Y(h))],fill=(80,200,255) if round(h/passo)%5 else (255,220,0),width=1); d.text((2,Y(h)-18),f'{h:.2f}',fill=(120,255,120),font=F); h+=passo
    sil=sorted(sil)
    for g in graus:
        P=[(X((a+b)/2+(b-a)/2*math.sin(math.radians(g))),Y(hh)) for hh,a,b in sil]
        d.line(P,fill=(255,90,90),width=1)
        gg=(g0+sgn*g)%360
        q=[p for p in P if p[1]>=0]; i=len(q); t=P[-1] if i==len(P) else (P[i-1][0]+(P[i][0]-P[i-1][0])*(P[i-1][1])/(P[i-1][1]-P[i][1]),0) if i else P[0]
        d.text((t[0]-14,max(2,t[1]-20)),f'{gg:.0f}',fill=(255,150,150),font=F)
    for k in (1,2): d.line([(X(t[k]),Y(t[0])) for t in sil],fill=(200,80,255),width=1)
    c.save(S+out); return c
