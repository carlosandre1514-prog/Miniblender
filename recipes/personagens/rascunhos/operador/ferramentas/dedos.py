# dedos.py modelo : grossura da luva em volta de cada falange (lado da palma, costas, lados) no repouso
import numpy as np, json, sys
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod=sys.argv[1]
f=open(D+mod+'.pele','rb'); nV,nT=np.fromfile(f,np.uint32,2); P=np.fromfile(f,np.float32,3*nV).reshape(-1,3); J=np.fromfile(f,np.uint16,4*nV).reshape(-1,4); W=np.fromfile(f,np.float32,4*nV).reshape(-1,4); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); Q=np.fromfile(f,np.uint16,nT)
O=json.load(open(D+mod+'.nos.json'))['objs']; by={o['id']:o for o in O}
def at(i):
    o=by[i]; return (at(o['parent']) if o.get('parent') else 0)+np.array(o['at'],float)
luva=[k for k,o in enumerate(O) if ('uva' in o['id'] or 'Dedo' in o['id'] or 'dedo' in o['id'] or 'Palma' in o['id']) and not o.get('hidden')]
print([O[k]['id'] for k in luva]); m=np.isin(Q,luva); tri=T[m]; v=np.unique(tri); print(len(v),'pontos de luva')
rng=np.random.default_rng(1); A,B,C=P[tri[:,0]],P[tri[:,1]],P[tri[:,2]]; ar=np.linalg.norm(np.cross(B-A,C-A),axis=1)/2; n=1500000; k=rng.choice(len(tri),n,p=ar/ar.sum()); u,w=rng.random(n),rng.random(n); z=u+w>1; u[z]=1-u[z]; w[z]=1-w[z]; S=A[k]+(B[k]-A[k])*u[:,None]+(C[k]-A[k])*w[:,None]
s='Right'; nm={'thumb':'Thumb','index':'Index','middle':'Middle','ring':'Ring','pinky':'Little'}
W0=at(s+'Hand'); F=at(s+'MiddleProximal')-W0; F/=np.linalg.norm(F); N=np.cross(F,at(s+'LittleProximal')-at(s+'IndexProximal')); N/=np.linalg.norm(N); TT=np.cross(F,N); TT*=np.sign(TT@(at(s+'IndexProximal')-at(s+'LittleProximal')))
S=S[S[:,0]<0]
print('palma: distância do plano dos ossos até a superfície'); 
for a in (.02,.04,.06,.08,.1):
    for b in (-.03,-.015,0,.015,.03):
        q=(S-W0); x=q@F; y=q@TT; h=q@N; mm=(np.abs(x-a)<.003)&(np.abs(y-b)<.003); print(f'{a*1000:.0f}/{b*1000:.0f}: {h[mm].max()*1000 if mm.any() else 0:5.1f} costas {h[mm].min()*1000 if mm.any() else 0:6.1f}',end=' | ')
    print()
for d,e in nm.items():
    j=[at(s+e+x) for x in ('Proximal','Intermediate','Distal')]; prev=j[2]+(j[2]-j[1])*.95; pts=j+[None]
    # ponta do dedo: ponto da luva mais distante na direção da última falange
    u3=(j[2]-j[1])/np.linalg.norm(j[2]-j[1]); q=S-j[2]; x=q@u3; r=np.linalg.norm(q-np.outer(x,u3),axis=1); tip=x[(r<.012)&(x<.06)].max()
    ax0=np.cross((j[1]-j[0]),N); ax0/=np.linalg.norm(ax0)
    out=[]
    for i,(a,L) in enumerate([(j[0],None),(j[1],None),(j[2],tip)]):
        b=j[i+1] if i<2 else j[2]+u3*tip; u=(b-a); L=np.linalg.norm(u); u/=L; q=S-a; x=q@u; rr=q-np.outer(x,u)
        # lado de dentro (flexão): para onde o dedo dobra
        n_=N-u*(N@u) if d!='thumb' else np.cross(u,np.cross(at(s+'RingProximal')-a,u)); n_/=np.linalg.norm(n_); t_=np.cross(u,n_)
        mid=(np.abs(x-L*.5)<L*.2)&(np.linalg.norm(rr,axis=1)<.022); c=rr[mid]; ang=np.degrees(np.arctan2(c@t_,c@n_)); R=np.linalg.norm(c,axis=1); g=lambda lo,hi:(np.median(R[(ang>lo)&(ang<hi)])*1000 if ((ang>lo)&(ang<hi)).any() else 0)
        out.append(f'{L*1000:.0f} mm dentro {g(-25,25):.1f} lados {g(65,115):.1f}/{g(-115,-65):.1f} costas {max(g(155,180),g(-180,-155)):.1f}')
    print(d,' | '.join(out))
