# perfil.py modelo x0,x1 y0,y1,n [regex fora] : frente do corpo (maior z) em cada altura, e que peça é
import sys,json,re,numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod=sys.argv[1]; x0,x1=map(float,sys.argv[2].split(',')); y0,y1,n=map(float,sys.argv[3].split(',')); rx=sys.argv[4] if len(sys.argv)>4 else '^$'
f=open(D+mod+'.pele','rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3).astype(float); f.seek(8+int(nV)*(12+8+16)); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); Q=np.fromfile(f,np.uint16,nT); ids=[o['id'] for o in json.load(open(D+mod+'.nos.json'))['objs']]; hid=[bool(o.get('hidden')) for o in json.load(open(D+mod+'.nos.json'))['objs']]
C=(P[T[:,0]]+P[T[:,1]]+P[T[:,2]])/3; ok=(C[:,0]>x0)&(C[:,0]<x1)&(C[:,2]>0)&~np.isin(Q,[k for k,i in enumerate(ids) if re.search(rx,i) or hid[k]])
for y in np.linspace(y0,y1,int(n)):
    m=ok&(abs(C[:,1]-y)<.006); i=np.where(m)[0]
    if len(i): j=i[np.argmax(C[i,2])]; print(f'y {y:.3f}  z {C[j,2]:.3f}  {ids[Q[j]]}')
