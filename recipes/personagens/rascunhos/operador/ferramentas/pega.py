# pega.py amostras.json saida.png [cx,cy,cz] [px/mm] : desenha a pegada em três vistas (lado, cima, frente)
import json,sys,numpy as np
from PIL import Image,ImageDraw
J=json.load(open(sys.argv[1])); c=[float(x) for x in (sys.argv[3] if len(sys.argv)>3 else '0.02,0,0').split(',')]; s=float(sys.argv[4]) if len(sys.argv)>4 else 3.2
W,H=640,620; im=Image.new('RGB',(3*W,H),(22,22,26)); d=ImageDraw.Draw(im,'RGBA'); C={'thumb':(255,120,120),'index':(255,200,90),'middle':(120,230,120),'ring':(110,190,255),'pinky':(200,140,255)}
V=[('lado: x→ y↑ (visto da direita)',lambda p:(p[0]-c[0],p[1]-c[1])),('cima: x→ z↓',lambda p:(p[0]-c[0],-(p[2]-c[2]))),('de trás: z→ y↑',lambda p:(p[2]-c[2],p[1]-c[1]))]
def P(k,p):
    a,b=V[k][1](p); return (k*W+W/2+a*1000*s, H/2-b*1000*s)
def cantos(S):
    e=np.radians(S['axis']); ex=np.array([np.cos(e),np.sin(e),0]); q=np.array([-ex[1],ex[0],0]); o=np.array([*S['at'],0]); poly=np.array(S['poly']).reshape(-1,2)
    return [[o+ex*l+q*u+np.array([0,0,z]) for u,z in poly] for l in (-S['h'],S['h'])]
def casco(L):
    L=sorted(set((round(x,2),round(y,2)) for x,y in L)); 
    def half(L):
        H=[]
        for p in L:
            while len(H)>1 and (H[-1][0]-H[-2][0])*(p[1]-H[-2][1])-(H[-1][1]-H[-2][1])*(p[0]-H[-2][0])<=0: H.pop()
            H.append(p)
        return H[:-1]
    return half(L)+half(L[::-1])
for k in range(3):
    for nome,LS in J['F'].items():
        for S in LS:
            A,B=cantos(S); h=casco([P(k,p) for p in A+B])
            h=[p for p in h if True]
            if len(h)>2 and all(k*W-900<x<k*W+W+900 for x,_ in h): d.polygon([(min(max(x,k*W+1),k*W+W-2),y) for x,y in h],fill=(150,150,160,40),outline=(170,170,180,120))
    for p in J['palm']: x,y=P(k,p); d.ellipse((x-4,y-4,x+4,y+4),outline=(255,255,255))
    for nm,L in J['digits'].items():
        pts=[P(k,q['p']) for q in L]; d.line(pts,fill=C[nm]+(255,),width=2)
        for q in L: x,y=P(k,q['p']); r=q['r']*1000*s; d.ellipse((x-r,y-r,x+r,y+r),outline=C[nm]+(200,))
    x,y=P(k,J['web']['p']); r=J['web']['r']*1000*s; d.ellipse((x-r,y-r,x+r,y+r),outline=(255,255,0)); x,y=P(k,J['wrist']); d.ellipse((x-7,y-7,x+7,y+7),fill=(255,255,255)); d.text((k*W+6,6),V[k][0],fill=(255,255,0)); d.line([(k*W,0),(k*W,H)],fill=(90,90,90))
im.save(sys.argv[2])
