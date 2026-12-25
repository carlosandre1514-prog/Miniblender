# fuzil.py jogo.glb saida.js coronha_mm : junta a arma numa malha só, com a origem no centro da empunhadura, e grava como função de receita (só para conferir as mãos)
import json,struct,sys,base64
import numpy as np
exec(open('/tmp/claude-0/s/887464718894/scratchpad/arma/nos.py').read().split('print(J.get')[0].replace('sys.argv[1]','sys.argv[1]'))
def loc(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    M=np.eye(4); x,y,z,w=n.get('rotation',[0,0,0,1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M[:3,:3]=R*np.array(n.get('scale',[1,1,1])); M[:3,3]=n.get('translation',[0,0,0]); return M
Ps=[];Ts=[];nomes=[];g=[];k=0; sock={}
def walk(i,W,cor):
    global k
    n=J['nodes'][i]; W=W@loc(n); nm=n.get('name','')
    if nm.startswith('soquete'): sock[nm]=W[:3,3].copy()
    d=np.array([float(sys.argv[3])/1000,0,0]) if (cor or 'coronha' in nm) else 0
    if 'mesh' in n and 'capsula' not in nm:
        for p in J['meshes'][n['mesh']]['primitives']:
            P=acc(p['attributes']['POSITION'])@W[:3,:3].T+W[:3,3]+d; I=acc(p['indices']).reshape(-1,3).astype(np.int64)
            Ps.append(P); Ts.append(I+k); k+=len(P); g.extend([nm.replace('_malha','')]*len(I))
    for c in n.get('children',[]): walk(c,W,cor or 'coronha' in nm)
for r in J['scenes'][0]['nodes']: walk(r,np.eye(4),False)
P=np.concatenate(Ps); T=np.concatenate(Ts); o=sock['soquete_mao_direita']; print({a:(b-o).round(4).tolist() for a,b in sock.items()})
P=P-o; q=np.round(P/2e-5).astype(np.int64); _,a,b=np.unique(q,axis=0,return_index=True,return_inverse=True); P=P[a]; T=b.reshape(-1)[T]
ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]); T=T[ok]; print(len(P),'pontos',len(T),'triângulos', (P.min(0)*1000).round(), (P.max(0)*1000).round())
np.savez(sys.argv[2].replace('.js','.npz'),P=P,T=T,g=np.array(g)[ok])
json.dump({'P':(P*1e5).round().astype(int).reshape(-1).tolist(),'T':T.reshape(-1).tolist()},open(sys.argv[2].replace('.js','.json'),'w'),separators=(',',':'))
