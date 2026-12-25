# eixo.py modelo regex : eixo principal (de baixo para cima), centro do topo e normais laterais de uma peça no repouso
import sys,json,re,numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod,rx=sys.argv[1:3]; f=open(D+mod+'.pele','rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3).astype(float); f.seek(8+int(nV)*(12+8+16)); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); Q=np.fromfile(f,np.uint16,nT)
for k,o in enumerate(json.load(open(D+mod+'.nos.json'))['objs']):
    if re.search(rx,o['id']):
        t=T[Q==k]; A,B,C=P[t[:,0]],P[t[:,1]],P[t[:,2]]; ar=np.linalg.norm(np.cross(B-A,C-A),axis=1); c=(A+B+C)/3; m=(c*ar[:,None]).sum(0)/ar.sum(); X=(c-m)*np.sqrt(ar)[:,None]; w,V=np.linalg.eigh(X.T@X); u=V[:,2]*np.sign(V[1,2]); s=V[:,1]; n=V[:,0]*np.sign(V[2,0]); h=(P[np.unique(t)]-m)@u; top=m+u*h.max()
        print(o['id'],'eixo',u.round(3),'largo',s.round(3),'frente',n.round(3),'topo',top.round(4),'comprimento',round(float(h.max()-h.min()),4))
