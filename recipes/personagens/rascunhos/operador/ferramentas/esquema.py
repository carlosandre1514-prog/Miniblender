# esquema.py entrada.json saida.png : desenha a arma em fatias e as mãos em esferas vistas do lado esquerdo, de cima, da direita e de trás
import json,sys,math
from PIL import Image,ImageDraw
D=json.load(open(sys.argv[1])); K=3600; W=900; H=760
im=Image.new('RGB',(W*2,H*2),(24,26,30)); d=ImageDraw.Draw(im,'RGBA')
V=[('esquerda',lambda p:(-p[0],p[1],-p[2])),('de cima',lambda p:(p[0],-p[2],p[1])),('direita',lambda p:(p[0],p[1],p[2])),('de trás',lambda p:(p[2],p[1],-p[0]))]
cor={'R':(240,150,70),'L':(90,170,250)}; dd={'thumb':1.0,'index':.85,'middle':.7,'ring':.55,'pinky':.42}
for i,(nome,f) in enumerate(V):
    ox=(i%2)*W+W//2+(60 if i%2==0 else -60)*(1 if i==0 else -1 if i==2 else 0); oy=(i//2)*H+H//2+(60 if i!=1 else 0)
    def T(p):
        x,y,z=f(p); return ox+x*K, oy-y*K, z
    it=[]
    for s in D['slabs']:
        a=math.radians(s['axis']); c,q=math.cos(a),math.sin(a); P=s['poly']; n=len(P)//2
        A=[]
        for e in (-s['h'],s['h']): A.append([T((s['at'][0]+c*e-q*P[2*j],s['at'][1]+q*e+c*P[2*j],P[2*j+1])) for j in range(n)])
        for j in range(n):
            Q=[A[0][j],A[0][(j+1)%n],A[1][(j+1)%n],A[1][j]]; z=sum(v[2] for v in Q)/4; it.append((z,'f',Q))
    for m in D['maos']:
        for dg,L in m['digits'].items():
            for k in range(len(L)-1):
                for t in (0,.25,.5,.75): 
                    a,b=L[k],L[k+1]; p=[a['p'][j]*(1-t)+b['p'][j]*t for j in range(3)]; r=a['r']*(1-t)+b['r']*t; x,y,z=T(p); it.append((z,'c',(x,y,r*K,tuple(int(v*dd[dg]) for v in cor[m['lado']]))))
            x,y,z=T(L[-1]['p']); it.append((z,'c',(x,y,L[-1]['r']*K,tuple(int(v*dd[dg]) for v in cor[m['lado']]))))
        for p in m['palm']: x,y,z=T(p); it.append((z,'c',(x,y,7,(250,250,120))))
        x,y,z=T(m['wrist']); it.append((z,'c',(x,y,60,tuple(int(v*.35) for v in cor[m['lado']]))))
    it.sort(key=lambda v:v[0])
    for z,k,q in it:
        if k=='f': d.polygon([(v[0],v[1]) for v in q],fill=(120,124,132,120),outline=(170,175,185,90))
        else: x,y,r,c=q; d.ellipse((x-r,y-r,x+r,y+r),fill=c+(255,),outline=(0,0,0,110))
    d.text(((i%2)*W+10,(i//2)*H+8),nome,fill=(255,255,255))
im.save(sys.argv[2])
