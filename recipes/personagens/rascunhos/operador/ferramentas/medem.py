# medem.py foto_E0 foto_E90 : luminância dos mesmos pontos da mão esquerda na referência e na nossa foto
import sys
from PIL import Image
import numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'
P=[('0','lateral claro',35.3,95.5,3),('0','coxim',33,95.5,3),('0','anel polegar',31.9,93.5,2),('0','falange polegar',31,91.3,3),('0','ponta polegar',30.3,88.8,2),('0','friso polegar',31,95.2,1),('0','palma',34.5,90.5,1),('0','indicador lado',35.7,88,2),('0','indicador 2a',35,85.6,2),('0','ponta indic',32.8,83.2,2),('0','placa',37,96.2,3),('0','malha',35,99.3,4),('0','no',39,91.6,2),
('90','dorso',2,93.4,3),('90','placa meio',2.5,95.6,8),('90','placa borda',2.5,94.5,2),('90','aba',4,97.2,1),('90','casca alto',2.3,91.8,1),('90','no',3.5,90.8,2),('90','vao',2.3,89.8,2),('90','moldura',2.5,88.5,1),('90','lado mindinho',6.4,95,2),('90','painel medio',1,86.8,4),('90','painel indic',-1.5,87.2,3),('90','2a falange',-1.3,84,3),('90','ponta',-1.2,82.6,2),('90','malha',2,98.8,2)]
R={'0':('rf.png',353,1),'90':('rl.png',220,-1)}; O={'0':Image.open(sys.argv[1]).convert('RGB'),'90':Image.open(sys.argv[2]).convert('RGB')}
def lum(im,X,Y,r):
    a=np.asarray(im.crop((X-r,Y-r,X+r+1,Y+r+1))).reshape(-1,3).astype(float); return a.mean(0)
for v,n,x,h,r in P:
    f,cx,sg=R[v]; im=Image.open(D+'op/'+f).convert('RGB'); a=lum(im,round(cx+x*8.317),round(1560-h*8.317),r)
    o=O[v]; K=6830*o.height/1630*0.9984; m=x/100 if v=='0' else x/100-0.065; c=0.345 if v=='0' else -0.045; b=lum(o,round(o.width/2+(m-c)*K),round(849*o.height/1630-(h/100-0.905)*K),r*6)
    print(f"{v:>2} {n:16s} ref {a.round().astype(int)} {a.mean():4.0f} | nossa {b.round().astype(int)} {b.mean():4.0f} | fator linear {((a.mean()/255)**2.2)/max(1e-4,(b.mean()/255)**2.2):.2f}")
