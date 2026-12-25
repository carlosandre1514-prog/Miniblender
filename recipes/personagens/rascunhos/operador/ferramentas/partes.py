# partes.py arma.glb gx gy : caixa de cada peça móvel em mm, a partir do centro da empunhadura (gx,gy no modelo)
import sys,json,struct,numpy as np
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[20+n+8:]; G=np.array([float(sys.argv[2]),float(sys.argv[3]),0])
N=g['nodes']; P={c:i for i,k in enumerate(N) for c in k.get('children',[])}
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); t={5126:'<f4',5122:'<i2',5123:'<u2',5120:'<i1',5121:'<u1'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; s=v.get('byteStride') or np.dtype(t).itemsize*c
    x=np.ndarray((a['count'],c),t,B,o,(s,np.dtype(t).itemsize)).astype(float); m=a.get('normalized'); return x/np.iinfo(np.dtype(t)).max if m else x
def pos(i):
    t=np.zeros(3); s=np.ones(3)
    while i is not None:
        k=N[i]; t=np.array(k.get('translation',[0,0,0]))+np.array(k.get('scale',[1,1,1]))*t; i=P.get(i)
    return t
print(g.get('extensionsUsed'))
for i,k in enumerate(N):
    if 'mesh' not in k: continue
    L=[]
    for q in g['meshes'][k['mesh']]['primitives']:
        x=acc(q['attributes']['POSITION'])*np.array(k.get('scale',[1,1,1])); L.append(x)
    x=np.concatenate(L)+pos(i)-G
    print(k['name'][:26].ljust(27),'de',(x.min(0)*1000).round(1).tolist(),'a',(x.max(0)*1000).round(1).tolist(),'pivô',((pos(P.get(i,i))-G)*1000).round(1).tolist())
