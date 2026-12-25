# contato.py modelo clipes "Clipe@seg;…" [L|R|LR] [nó da arma, ou começo do nome com *] : distância (mm) de cada dedo da luva até a arma de verdade: − = entra, + = folga; também a parte da luva que entra mais de 2 mm
import sys,json,subprocess,os,re,numpy as np
from scipy.spatial import cKDTree
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod,cl,Qs=sys.argv[1:4]; lados=sys.argv[4] if len(sys.argv)>4 else 'LR'; noA=sys.argv[5] if len(sys.argv)>5 else 'Fuzil de teste'
Q0=[q for q in Qs.split(';') if q]; N=json.load(open(D+mod+'.nos.json'))['objs']; ids=[o['id'] for o in N]; kS=[k for k,x in enumerate(ids) if (x.startswith(noA[:-1]) if noA.endswith('*') else x==noA)]; kA=kS[0]; cache=D+f'tmp_ct_{mod}_{kA}.npz'; src=D+mod+'.pele'
nomes=dict(thumb='Thumb',index='Index',middle='Middle',ring='Ring',pinky='Little'); F=['Proximal','Intermediate','Distal']; S={'L':'Left','R':'Right'}
if not os.path.exists(cache) or os.path.getmtime(cache)<os.path.getmtime(src):
    f=open(src,'rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3); J=np.fromfile(f,np.uint16,4*nV).reshape(-1,4); W=np.fromfile(f,np.float32,4*nV).reshape(-1,4); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); Qt=np.fromfile(f,np.uint16,nT)
    t=T[np.isin(Qt,kS)]; A,B,C=P[t[:,0]].astype(float),P[t[:,1]].astype(float),P[t[:,2]].astype(float); n=np.cross(B-A,C-A); ar=np.linalg.norm(n,axis=1)/2; ok=ar>1e-12; A,B,C,n,ar=A[ok],B[ok],C[ok],n[ok],ar[ok]; n/=np.linalg.norm(n,axis=1)[:,None]
    r=np.random.default_rng(1); m=np.ceil(ar/(0.0007**2)).astype(int); i=np.repeat(np.arange(len(ar)),m); u,v=r.random(len(i)),r.random(len(i)); s=u+v>1; u[s],v[s]=1-u[s],1-v[s]; X=A[i]+(B-A)[i]*u[:,None]+(C-A)[i]*v[:,None]
    pele=np.isin(Qt,[k for k,x in enumerate(ids) if re.search('Luva|Malha das luvas|luva',x)]); vs=np.unique(T[pele]); dom=J[vs,np.argmax(W[vs],1)]
    np.savez(cache,X=X.astype(np.float32),n=n[i].astype(np.float32),P=P[vs],J=J[vs],W=W[vs],dom=dom)
c=np.load(cache); tree=cKDTree(c['X']); nn=c['n']
r=subprocess.run(['node','--experimental-strip-types',D+'op/quadros.mts',D+mod+'.nos.json',D+cl+'.nos.json',D+f'tmp_ct{os.getpid()}','; '.join(Q0).replace('; ',';')],capture_output=True,text=True)
if r.returncode: sys.exit(r.stderr[-600:])
M=np.fromfile(D+f'tmp_ct{os.getpid()}.mat',np.float32).reshape(len(Q0),len(ids),4,3)
for q,nm in enumerate(Q0):
    m=M[q]; P,J,W=c['P'],c['J'],c['W']; Y=np.zeros_like(P)
    for b in range(4):
        a=m[J[:,b]]; Y+=W[:,b,None]*(np.einsum('nij,ni->nj',a[:,:3],P)+a[:,3])
    g=m[kA]; R=g[:3].astype(float); Z=(Y-g[3])@np.linalg.inv(R)
    for s in lados:
        L=[]
        for d,e in list(nomes.items())+[('palma','Hand')]:
            js=[ids.index(S[s]+e+x) for x in F] if d!='palma' else [ids.index(S[s]+'Hand')]
            k=np.isin(c['dom'],js); dist,i=tree.query(Z[k],k=5,workers=4); v=Z[k][:,None]-c['X'][i]; sg=np.median(np.sign(np.einsum('nij,nij->ni',v,nn[i])),1); dd=dist[:,0]*np.where((sg<0)&(dist[:,0]<.008),-1,1)*1000
            L.append(f"{d} {np.percentile(dd,.3) if (dd<0).any() else dd.min():+.1f}/{(dd<-2).mean()*100:.0f}%"+('' if d=='palma' else ' ['+' '.join(f"{dd[c['dom'][k]==j].min():+.1f}" for j in js)+']'))
        print(f'{nm:24s} {s} ','  '.join(L))
os.remove(D+f'tmp_ct{os.getpid()}.mat')
