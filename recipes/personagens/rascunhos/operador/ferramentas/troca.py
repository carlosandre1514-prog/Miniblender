# troca.py modelo arma.npz saida [leve] : as peças que se mexem vão para os nós eixo_* da receita leve (padrão pt); põe a arma real no lugar do fuzil de teste (nó filho do encaixe da mão)
import numpy as np, json, sys, os
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod,arma,out=sys.argv[1:4]
f=open(D+mod+'.pele','rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3); J=np.fromfile(f,np.uint16,4*nV).reshape(-1,4); W=np.fromfile(f,np.float32,4*nV).reshape(-1,4); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); Q=np.fromfile(f,np.uint16,nT)
N=json.load(open(D+mod+'.nos.json')); O=N['objs']; ids=[o['id'] for o in O]; k=ids.index('Fuzil de teste'); by={o['id']:o for o in O}
def E(r):
    x,y,z=np.radians(r); c,s=np.cos,np.sin
    return np.array([[c(z),-s(z),0],[s(z),c(z),0],[0,0,1]])@np.array([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]])@np.array([[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]])
def mundo(o):
    M=np.eye(4); M[:3,:3]=E(o['rot'])*np.array(o['scale']); M[:3,3]=o['at']; return mundo(by[o['parent']])@M if o.get('parent') else M
a=np.load(arma); X=mundo(by['Fuzil de teste']); L=json.load(open(D+(sys.argv[4] if len(sys.argv)>4 else 'pt')+'.nos.json'))['objs']
eixos=[o for o in L if o.get('parent')=='Encaixe da arma' and o['id'].startswith('eixo_')]
keep=Q!=k; Ts=[T[keep]]; Qs=[Q[keep]]; Ps=[P]; Js=[J]; Ws=[W]; n=nV; g=a['g']; resto=np.ones(len(g),bool)
def poe(t,no):
    global n
    u,i=np.unique(t.reshape(-1),return_inverse=True); p=(a['P'][u]@X[:3,:3].T+X[:3,3]).astype(np.float32); Ps.append(p); Ts.append((i.reshape(-1,3)+n).astype(np.uint32)); Qs.append(np.full(len(t),no,np.uint16)); j=np.zeros((len(p),4),np.uint16); j[:,0]=no; Js.append(j); w=np.zeros((len(p),4),np.float32); w[:,0]=1; Ws.append(w); n+=len(p)
for o in eixos:
    fonte='eixo_carregador' if o['id']=='eixo_carregador_novo' else o['id']; m=g==fonte
    if fonte=='eixo_alavanca': m|=g=='eixo_trava_alavanca'
    O.append(o); no=len(O)-1
    if m.any(): poe(a['T'][m],no); resto&=~m
poe(a['T'][resto],k)
T,Q,P,J,W=[np.concatenate(v) for v in (Ts,Qs,Ps,Js,Ws)]
g=open(D+out+'.pele','wb'); np.array([len(P),len(T)],np.uint32).tofile(g); P.astype(np.float32).tofile(g); J.astype(np.uint16).tofile(g); W.astype(np.float32).tofile(g); T.tofile(g); Q.tofile(g); g.close(); json.dump(N,open(D+out+'.nos.json','w')); print(len(P),len(T),X[:3,3].round(3))
