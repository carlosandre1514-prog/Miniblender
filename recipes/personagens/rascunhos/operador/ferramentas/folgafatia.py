# distância de cada fatia medida (contorno) até a malha de verdade da pistola, em mm: quanto a fatia fica para fora
import json,numpy as np,math
from scipy.spatial import cKDTree
D='/tmp/claude-0/s/887464718894/scratchpad/'; h=json.load(open(D+'arma/pistola.json')); f=open(D+'arma/pt.bin','rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); G=np.fromfile(f,np.uint16,nT); T=T[G==0]
A,B,C=P[T[:,0]],P[T[:,1]],P[T[:,2]]; ar=np.linalg.norm(np.cross(B-A,C-A),axis=1)/2; r=np.random.default_rng(1); m=np.ceil(ar/(.0006**2)).astype(int); i=np.repeat(np.arange(len(ar)),m); u,v=r.random(len(i)),r.random(len(i)); s=u+v>1; u[s],v[s]=1-u[s],1-v[s]; X=A[i]+(B-A)[i]*u[:,None]+(C-A)[i]*v[:,None]; t=cKDTree(X)
for s in h['shape']['grip']:
    a=math.radians(s['axis']); c,q=math.cos(a),math.sin(a); Q=np.array(s['poly']).reshape(-1,2); n=len(Q); L=[]
    for k in range(n):
        for w in (0,.25,.5,.75):
            p=Q[k]*(1-w)+Q[(k+1)%n]*w
            for e in (-.5,0,.5): L.append((s['at'][0]+c*e*s['h']-q*p[0],s['at'][1]+q*e*s['h']+c*p[0],p[1],p[0],p[1]))
    L=np.array(L); d=t.query(L[:,:3])[0]*1000
    fr=L[:,3]<Q[:,0].min()+.004; tr=L[:,3]>Q[:,0].max()-.004; la=(~fr)&(~tr)
    print(f"y {s['at'][1]*1000:6.1f}  frente {d[fr].mean():.1f} (máx {d[fr].max():.1f})  costas {d[tr].mean():.1f} ({d[tr].max():.1f})  lados {d[la].mean():.1f} ({d[la].max():.1f})  prof {(Q[:,0].max()-Q[:,0].min())*1000:.1f} larg {(Q[:,1].max()-Q[:,1].min())*1000:.1f}")
