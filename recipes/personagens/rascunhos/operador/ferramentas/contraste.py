# contraste.py ids prefixo az,... : quanto cada grupo varia por dentro (p10, p50, p90 em tons de tela) na ficha e na nossa
import sys,json
import numpy as np
from PIL import Image
D='/tmp/claude-0/s/887464718894/scratchpad/'; ids,pre,azs=sys.argv[1:4]; J=json.load(open(D+ids+'.ids.json')); W,H,px=J['W'],J['H'],J['px']; A=np.fromfile(D+ids+'.ids',dtype=np.uint16).reshape(4,H,W); N=J['nomes']
R={0:('rf.png',353),-90:('rr.png',200),90:('rl.png',220),180:('rb.png',330)}; k=831.7; S=[]
for a in map(int,azs.split(',')):
    I=A[J['az'].index(a)]; rf,cx=R[a]; r=Image.open(D+'op/'+rf).convert('L'); f=np.asarray(r.transform((W,H),Image.AFFINE,(k/px,0,cx+J['x0']*k,0,k/px,1560-J['h1']*k),Image.BICUBIC)).astype(float)
    o=Image.open(D+pre+str(a)+'.jpg').convert('L'); h2=round(o.width*H/W); o=np.asarray(o.crop((0,o.height-h2,o.width,o.height)).resize((W,H),Image.LANCZOS)).astype(float)
    for i in range(1,len(N)):
        m=I==i; n=int(m.sum())
        if n<400: continue
        q=lambda v:np.percentile(v[m],[8,50,92]); S.append((n,N[i],a,q(f),q(o)))
S.sort(key=lambda s:-s[0]); n=np.array([s[0] for s in S],float); F=np.array([s[3] for s in S]); O=np.array([s[4] for s in S]); w=n/n.sum()
print('ficha p8/p50 %.2f p92/p50 %.2f | nossa %.2f %.2f'%((w*F[:,0]/F[:,1].clip(4)).sum(),(w*F[:,2]/F[:,1].clip(4)).sum(),(w*O[:,0]/O[:,1].clip(4)).sum(),(w*O[:,2]/O[:,1].clip(4)).sum()))
for s in S[:int(sys.argv[4]) if len(sys.argv)>4 else 45]: print(f"{s[0]:6d} {s[1][:44]:44s} {s[2]:4d} ficha {s[3][0]:4.0f} {s[3][1]:4.0f} {s[3][2]:4.0f}  nossa {s[4][0]:4.0f} {s[4][1]:4.0f} {s[4][2]:4.0f}")
