# pistola.py : tira a pistola do operador do modelo pesado (pm.pele) e grava nos eixos dela (x = cano, y = para cima, z = direita), com a origem no centro do cabo → arma/pt.bin; imprime o lugar dela no coldre
import sys,json,numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; N=json.load(open(D+'pm.nos.json'))['objs']; ids=[o['id'] for o in N]
f=open(D+'pm.pele','rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3)
f.seek(8+12*int(nV)+8*int(nV)+16*int(nV)); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); Q=np.fromfile(f,np.uint16,nT)
def E(r):
    a,b,c=np.radians(r); cx,sx,cy,sy,cz,sz=np.cos(a),np.sin(a),np.cos(b),np.sin(b),np.cos(c),np.sin(c)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
def W(i):
    o=N[i]; R,t=E(o['rot']),np.array(o['at'],float)
    if o.get('parent'): Rp,tp=W(ids.index(o['parent'])); return Rp@R,Rp@t+tp
    return R,t
nomes=['Pistola armação','Pistola ferrolho','Pistola comandos']; ks=[ids.index(n) for n in nomes]
R,t=W(ks[0]); X=R@[0,-1,0]; Y=R@[1,0,0]; Z=R@[0,0,1]; G0=np.array([-158,-70,0])/1000; o=t+X*G0[0]+Y*G0[1]+Z*G0[2]
print('centro do cabo',o.round(4).tolist(),'cano',X.round(4).tolist(),'cima',Y.round(4).tolist(),'dir',np.cross(X,Y).round(3),Z.round(3))
A=np.stack([X,Y,Z],1); VV=[];TT=[];GG=[];b=0
for i,k in enumerate(ks):
    q=T[Q==k]; u,inv=np.unique(q,return_inverse=True); v=(P[u]-o)@A; VV.append(v); TT.append(inv.reshape(-1,3)+b); GG.append(np.full(len(q),i)); b+=len(u); print(nomes[i],len(q),(v.min(0)*1000).round(1),(v.max(0)*1000).round(1))
V=np.concatenate(VV).astype(np.float32); T2=np.concatenate(TT).astype(np.uint32); G=np.concatenate(GG).astype(np.uint16)
with open(D+'arma/pt.bin','wb') as g: np.array([len(V),len(T2)],np.uint32).tofile(g); V.tofile(g); T2.tofile(g); G.tofile(g)
json.dump(nomes,open(D+'arma/pt.nomes.json','w'),ensure_ascii=False)
K=V[np.unique(T2[G==0])]
for y in range(-55,55,10):
    s=K[(K[:,1]*1000>=y)&(K[:,1]*1000<y+10)]
    if len(s): xs=np.sort(s[:,0]*1000); gaps=np.where(np.diff(xs)>6)[0]; print('y',y,'x',xs[0].round(1),[ (xs[g].round(0),xs[g+1].round(0)) for g in gaps],xs[-1].round(1),'z',(s[:,2].min()*1000).round(1),(s[:,2].max()*1000).round(1))
