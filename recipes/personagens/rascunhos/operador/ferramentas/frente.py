# frente.py modelo saida.json : mapa de profundidade da frente do tronco (z maior) sem braços, carregadores nem mochila
import sys,json,re,numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod,out=sys.argv[1:3]; f=open(D+mod+'.pele','rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3).astype(float); J=np.fromfile(f,np.uint16,4*nV).reshape(-1,4); W=np.fromfile(f,np.float32,4*nV).reshape(-1,4); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); Q=np.fromfile(f,np.uint16,nT); O=json.load(open(D+mod+'.nos.json'))['objs']; ids=[o['id'] for o in O]
braco=[k for k,i in enumerate(ids) if re.search('Arm|Hand|Thumb|Index|Middle|Ring|Little|Clavicle|Shoulder',i)]; dom=J[np.arange(len(J)),W.argmax(1)]
C=(P[T[:,0]]+P[T[:,1]]+P[T[:,2]])/3; ok=(C[:,2]>-.05)&(C[:,1]>.9)&(C[:,1]<1.56)&(abs(C[:,0])<.26)&~np.isin(Q,[k for k,i in enumerate(ids) if re.search('^Carregador|Fuzil|Encaixe',i) or O[k].get('hidden')])&~np.isin(dom[T[:,0]],braco)
x0,y0,h=-.26,.9,.01; nx,ny=53,67; Z=np.full((ny,nx),-1.0); i=np.floor((C[ok,0]-x0)/h).astype(int); j=np.floor((C[ok,1]-y0)/h).astype(int); np.maximum.at(Z,(j.clip(0,ny-1),i.clip(0,nx-1)),C[ok,2])
json.dump(dict(x0=x0,y0=y0,h=h,nx=nx,ny=ny,z=Z.round(4).ravel().tolist()),open(D+out,'w')); print(Z[::6,::4].round(2))
