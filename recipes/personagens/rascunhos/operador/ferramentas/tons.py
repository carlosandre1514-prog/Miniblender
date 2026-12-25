# tons.py ids prefixo saida.json az,... : tom médio de cada peça|grupo na ficha e na nossa foto (mesma câmera), juntando esquerda e direita; grava a razão por canal (linear)
import sys,json,re
import numpy as np
from PIL import Image, ImageFilter
D='/tmp/claude-0/s/887464718894/scratchpad/'; ids,pre,out,azs=sys.argv[1:5]; J=json.load(open(D+ids+'.ids.json')); W,H,px=J['W'],J['H'],J['px']; A=np.fromfile(D+ids+'.ids',dtype=np.uint16).reshape(4,H,W); N=J['nomes']
R={0:('rf.png',353),-90:('rr.png',200),90:('rl.png',220),180:('rb.png',330)}; k=831.7
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4); srg=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.maximum(v,1e-9)**(1/2.4)-.055)*255
lado=lambda n:re.sub(r' {2,}',' ',re.sub(r'\b(esquerd|direit)[oa]\b','',n)).replace(' |','|').strip()
CS=J.get('casas',{})
def chave(n):
    a,g=n.split('|',1); c=CS.get(a); g2='*' if c is not None and g not in c else g; return lado(a+'|')[:-1].strip()+'|'+g2
acc={}; F=[]
for a in map(int,azs.split(',')):
    v=J['az'].index(a); I=A[v]; rf,cx=R[a]; r=Image.open(D+'op/'+rf).convert('RGB')
    f=np.asarray(r.transform((W,H),Image.AFFINE,(k/px,0,cx+J['x0']*k,0,k/px,1560-J['h1']*k),Image.BICUBIC)).astype(float)/255
    dentro=np.zeros((H,W),bool); X=(cx+(J['x0']+(np.arange(W)+.5)/px)*k); Y=1560-(J['h1']-(np.arange(H)+.5)/px)*k; dentro[np.ix_((Y>2)&(Y<r.height-2),(X>2)&(X<r.width-2))]=True
    o=Image.open(D+pre+str(a)+'.jpg').convert('RGB'); h2=round(o.width*H/W); o=np.asarray(o.crop((0,o.height-h2,o.width,o.height)).resize((W,H),Image.LANCZOS)).astype(float)/255
    # fundo da ficha: liso e azulado, ligado às bordas
    g=f.mean(2); gx=np.abs(np.gradient(g)[0])+np.abs(np.gradient(g)[1]); liso=(gx<.02)&(f[...,2]-f[...,0]>.012)&(g>.18)&(g<.42); im=Image.fromarray((liso*255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(7)); fundo=np.asarray(im)>0
    # só o fundo que também é fundo (ou quase borda) na nossa: evita apagar peça lisa
    longe=np.asarray(Image.fromarray(((I==0)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(21)))>0; fundo&=longe
    er=np.ones((H,W),bool)
    for dy in range(-2,3):
        for dx in range(-2,3): er&=np.roll(np.roll(I,dy,0),dx,1)==I
    er1=np.ones((H,W),bool)
    for dy in range(-1,2):
        for dx in range(-1,2): er1&=np.roll(np.roll(I,dy,0),dx,1)==I
    ok=dentro&~fundo&(I>0); lf,lo=lin(f),lin(o); fl=I.ravel(); ordem=np.argsort(fl,kind='stable'); s=fl[ordem]; ini=np.searchsorted(s,np.arange(len(N)+1))
    for i in range(1,len(N)):
        q=ordem[ini[i]:ini[i+1]]
        if len(q)<20: continue
        m=q[(ok.ravel()&er.ravel())[q]]
        if len(m)<30: m=q[(ok.ravel()&er1.ravel())[q]]
        if len(m)<12: continue
        a1,b1=lf.reshape(-1,3)[m],lo.reshape(-1,3)[m]; e=acc.setdefault(chave(N[i]),[0,np.zeros(3),np.zeros(3),[],[],[]]); ww=np.array([.2126,.7152,.0722]); e[4].append(srg(a1@ww)); e[5].append(srg(b1@ww)); e[0]+=len(m); e[1]+=a1.sum(0); e[2]+=b1.sum(0); w=np.array([.2126,.7152,.0722]); e[3].append((a,len(m),float(srg((a1@w).mean())),float(srg((b1@w).mean())),float(srg(np.percentile(a1@w,90))),float(srg(np.percentile(b1@w,90)))))
T={}; L=[]
for n,(c,s1,s2,vs,AA,BB) in acc.items():
    a,b=s1/c,s2/c; w=np.array([.2126,.7152,.0722]); qa,qb=[np.percentile(np.concatenate(z),[10,50,90]) for z in (AA,BB)]; T[n]=dict(n=c,pa=[round(float(x),1) for x in qa],pb=[round(float(x),1) for x in qb],k=[round(float(x),3) for x in a/np.maximum(b,1e-4)],f=[round(float(x)) for x in srg(a)],o=[round(float(x)) for x in srg(b)]); L.append((c,n,float(srg(a@w)),float(srg(b@w)),vs))
json.dump(T,open(D+out,'w'),ensure_ascii=False)
L.sort(reverse=True); print(len(L),'grupos')
for c,n,a,b,vs in L[:int(sys.argv[5]) if len(sys.argv)>5 else 70]: print(f"{c:6d} {n[:46]:46s} ficha {a:5.0f} nossa {b:5.0f} "+' '.join(f"[{v}: {x:.0f}/{y:.0f}]" for v,_,x,y,_,_ in vs))
tot=sum(l[0] for l in L); print('erro médio de tom', round(sum(l[0]*abs(l[2]-l[3]) for l in L)/tot,1), ' média ficha', round(sum(l[0]*l[2] for l in L)/tot,1),' nossa',round(sum(l[0]*l[3] for l in L)/tot,1))
