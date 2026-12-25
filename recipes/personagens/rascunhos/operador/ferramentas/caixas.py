# caixas.py modelo regex : caixa no repouso de cada peça cujo nome casa
import sys,json,re,numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod,rx=sys.argv[1:3]; f=open(D+mod+'.pele','rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3); f.seek(8+int(nV)*(12+8+16)); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); Q=np.fromfile(f,np.uint16,nT)
for k,o in enumerate(json.load(open(D+mod+'.nos.json'))['objs']):
    if re.search(rx,o['id']):
        t=T[Q==k]
        if len(t): p=P[np.unique(t)]; print(f"{o['id']:34s} pai {str(o.get('parent')):22s} x {p[:,0].min():.3f}..{p[:,0].max():.3f}  y {p[:,1].min():.3f}..{p[:,1].max():.3f}  z {p[:,2].min():.3f}..{p[:,2].max():.3f}  {len(t)} tri")
        else: print(o['id'],'pai',o.get('parent'),'sem malha',o['at'])
