# contorno.py img.png : desenha o contorno medido de cada fatia (guarda-mão, empunhadura, carregador, resto)
import json,sys,math
from PIL import Image,ImageDraw
D='/tmp/claude-0/s/887464718894/scratchpad/'; F=json.load(open(D+'arma/m4.fuzil.json'))['shape']; L=[(k,s) for k in ('guard','grip','mag','rest') for s in F[k]]; c=8; w=230; im=Image.new('RGB',(w*c,w*((len(L)+c-1)//c)),(30,30,34)); d=ImageDraw.Draw(im); q=2.6
for i,(k,s) in enumerate(L):
    X,Y=(i%c+.5)*w,(i//c+.5)*w; p=s['poly']; P=[(X+p[j+1]*1000*q,Y-p[j]*1000*q) for j in range(0,len(p),2)]; d.polygon(P,outline=(240,200,90),fill=(70,74,86)); [d.ellipse((x-2,y-2,x+2,y+2),fill=(255,120,90)) for x,y in P]
    d.text((X-w/2+4,Y-w/2+3),f"{k} {s['at'][0]*1000:.0f},{s['at'][1]*1000:.0f} n{len(P)}",fill=(220,220,220))
im.save(D+sys.argv[1]); print(im.size)
