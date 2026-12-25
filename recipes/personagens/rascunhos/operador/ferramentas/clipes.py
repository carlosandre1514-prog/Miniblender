# clipes.py arma.glb : nós e, por clipe, o curso de cada peça (posição em mm e giro em graus a partir do repouso)
import sys,json,struct,numpy as np,math
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[20+n+8:]
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); c={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]; t={5126:np.float32,5122:np.int16,5120:np.int8}[a['componentType']]; x=np.frombuffer(B,t,a['count']*c,o).reshape(-1,c).astype(float); return x/32767 if t==np.int16 else x/127 if t==np.int8 else x
N=g['nodes']
for i,k in enumerate(N): print(i,k.get('name'),'t',np.round(k.get('translation',[0,0,0]),4).tolist(),'r',np.round(k.get('rotation',[0,0,0,1]),4).tolist(),'filhos',k.get('children',[]))
def q2(a,b): # a^-1 * b
    x1,y1,z1,w1=-a[0],-a[1],-a[2],a[3]; x2,y2,z2,w2=b; return np.array([w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2])
for a in g.get('animations',[]):
    print('##',a['name'],json.dumps(a.get('extras',{}),ensure_ascii=False)[:300])
    for c in a['channels']:
        s=a['samplers'][c['sampler']]; t=acc(s['input'])[:,0]; v=acc(s['output']); k=N[c['target']['node']]; p=c['target']['path']
        if p=='translation': d=(v-np.array(k.get('translation',[0,0,0])))*1000; i=[0]+[j for j in range(1,len(t)) if np.abs(d[j]-d[j-1]).max()>.05 or (j+1<len(t) and np.abs(d[j+1]-d[j]).max()>.05)]; print('  ',k['name'],'mm',' '.join(f"{t[j]:.2f}:{d[j].round(1).tolist()}" for j in i[:16]))
        elif p=='rotation':
            r0=np.array(k.get('rotation',[0,0,0,1])); L=[]
            for j in range(len(t)):
                q=q2(r0,v[j]); q=q*np.sign(q[3] or 1); an=2*math.degrees(math.acos(min(1,q[3]))); L.append((an*(q[:3]/(np.linalg.norm(q[:3]) or 1))).round(1).tolist())
            i=[j for j in range(len(t)) if j==0 or L[j]!=L[j-1]]; print('  ',k['name'],'°',' '.join(f"{t[j]:.2f}:{L[j]}" for j in i[:16]))
        else: print('  ',k['name'],p,v.min().round(3),v.max().round(3))
