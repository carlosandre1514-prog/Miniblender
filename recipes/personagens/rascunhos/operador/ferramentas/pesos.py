# pesos.py modelo peça "x0,x1,z0,z1" passoY : ossos que mandam em cada faixa de altura daquela região
import sys,json,numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod,peca,cx,py=sys.argv[1:5]; O=[o['id'] for o in json.load(open(D+mod+'.nos.json'))['objs']]; f=open(D+mod+'.pele','rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3); J=np.fromfile(f,np.uint16,4*nV).reshape(-1,4); W=np.fromfile(f,np.float32,4*nV).reshape(-1,4); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); Q=np.fromfile(f,np.uint16,nT)
v=np.unique(T[Q==O.index(peca)]); x0,x1,z0,z1=map(float,cx.split(',')); p=P[v]; m=(p[:,0]>=x0)&(p[:,0]<=x1)&(p[:,2]>=z0)&(p[:,2]<=z1); v=v[m]; p=p[m]; py=float(py); k=np.floor(p[:,1]/py).astype(int)
for y in sorted(set(k),reverse=True):
    q=v[k==y]; s={}
    for a in range(4):
        for j,w in zip(J[q,a],W[q,a]):
            if w>0: s[O[j]]=s.get(O[j],0)+w
    print(f"{y*py:6.3f} n {len(q):6d}  "+'  '.join(f"{n} {t/len(q):.2f}" for n,t in sorted(s.items(),key=lambda t:-t[1])[:6]))
