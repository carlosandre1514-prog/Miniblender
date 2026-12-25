# colide.py modelo clipes "Clipe@seg;…" [regex das peças que se mexem] : quanto braço, mão, arma e carregador entram na frente do colete (mapa arma/frente.json, no espaço do peito) e abaixo do chão
import sys,json,subprocess,os,re,numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod,cl,Qs=sys.argv[1:4]; rx=sys.argv[4] if len(sys.argv)>4 else r'^(Left|Right)(Hand|LowerArm|Thumb|Index|Middle|Ring|Little)'
Q0=[]
for q in [q for q in Qs.split(';') if q]:
    n,t=q.split('@')
    if ':' in t: a,b,h=map(float,t.split(':')); Q0+= [f'{n}@{x:.3f}' for x in np.arange(a,b+1e-6,h)]
    else: Q0.append(q)
N=json.load(open(D+mod+'.nos.json'))['objs']; ids=[o['id'] for o in N]; kC=ids.index('Chest')
cache=D+f'tmp_col_{mod}.npz'; src=D+mod+'.pele'
if not os.path.exists(cache) or os.path.getmtime(cache)<os.path.getmtime(src):
    f=open(src,'rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3); J=np.fromfile(f,np.uint16,4*nV).reshape(-1,4); W=np.fromfile(f,np.float32,4*nV).reshape(-1,4)
    dom=J[np.arange(nV),np.argmax(W,1)]; mov=np.array([bool(re.search(r'^(Left|Right)(Hand|LowerArm|UpperArm|Thumb|Index|Middle|Ring|Little)|^eixo_|^Fuzil|^Apoio do cotovelo',x)) for x in ids]); k=np.nonzero(mov[dom])[0]; r=np.random.default_rng(1); 
    k=np.sort(r.choice(k,min(len(k),350000),replace=False)); np.savez(cache,P=P[k],J=J[k],W=W[k],dom=dom[k])
c=np.load(cache); P,J,W,dom=c['P'],c['J'],c['W'],c['dom']; F=json.load(open(D+'arma/frente.json'))
z0=np.array(F['z'] if 'z' in F else F['Z'],float).reshape(F['ny'],F['nx']) if 'ny' in F else None
if z0 is None: sys.exit(str({k:(v if not isinstance(v,list) else len(v)) for k,v in F.items()}))
r=subprocess.run(['node','--experimental-strip-types',D+'op/quadros.mts',D+mod+'.nos.json',D+cl+'.nos.json',D+'tmp_col',';'.join(Q0)],capture_output=True,text=True)
if r.returncode: sys.exit(r.stderr[-600:])
M=np.fromfile(D+'tmp_col.mat',np.float32).reshape(len(Q0),len(ids),4,3); os.remove(D+'tmp_col.mat')
sel=np.array([bool(re.search(rx,x)) for x in ids])[dom]; P,J,W,dom=P[sel],J[sel],W[sel],dom[sel]
for q,nm in enumerate(Q0):
    m=M[q]; Y=np.zeros_like(P)
    for b in range(4): a=m[J[:,b]]; Y+=W[:,b,None]*(np.einsum('nij,ni->nj',a[:,:3],P)+a[:,3])
    chao=Y[:,1].min(); g=m[kC].astype(float); Z=(Y-g[3])@np.linalg.inv(g[:3])
    u=(Z[:,0]-F['x0'])/F['h']; v=(Z[:,1]-F['y0'])/F['h']; i=np.floor(u).astype(int); j=np.floor(v).astype(int); ok=(i>=0)&(j>=0)&(i<z0.shape[1])&(j<z0.shape[0]); d=np.full(len(Z),-1.); d[ok]=z0[j[ok],i[ok]]-Z[ok,2]
    d[~np.isfinite(d)]=-1; d[Z[:,2]<-.02]=-1; L=[]
    for n in np.unique(dom[d>.003]):
        w=(dom==n)&(d>.003); e=np.argmax(np.where(w,d,-1)); L.append((d[e],f"{ids[n]} {d[e]*1000:.0f}mm ({w.sum()}) em {Z[e,0]:.2f},{Z[e,1]:.2f}"))
    print(f'{nm:24s}',f'chão {chao*1000:+.0f}' if chao<.0 else '','  '.join(x for _,x in sorted(L,reverse=True)[:5]) or 'livre')
