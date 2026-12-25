# tomp.py az foto quadro "nome x h r" ... : cor média da ficha e da nossa foto no mesmo ponto (cm)
import sys
from PIL import Image
import numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; Q={'corpo':(0,.945,0,2.45),'pernas':(0,.78,0,1.35),'peito':(0,1.3,0,1.15),'cabeca':(0,1.66,.02,.62)}; R={'0':('rf.png',353),'-90':('rr.png',200),'90':('rl.png',220),'180':('rb.png',330)}
a,f,q=sys.argv[1:4]; rf,cx=R[a]; r=np.asarray(Image.open(D+'op/'+rf).convert('RGB')).astype(float); o=np.asarray(Image.open(D+f).convert('RGB')).astype(float); q=Q[q]; H,W=o.shape[:2]; K=1801.2/q[3]*H/1630; c={'0':q[0],'180':-q[0],'90':-q[2],'-90':q[2]}[a]
L=lambda v:float(v@[.299,.587,.114]); T=[]
for s in sys.argv[4:]:
    n,x,h,rr=s.rsplit(' ',3); x,h,rr=float(x)/100,float(h)/100,float(rr)/100
    X,Y=cx+x*831.7,1560-h*831.7; p=r[round(Y-rr*831.7):round(Y+rr*831.7)+1,round(X-rr*831.7):round(X+rr*831.7)+1].reshape(-1,3)
    X,Y=W/2+(x-c)*K,849.5*H/1630-(h-q[1])*K; g=o[round(Y-rr*K):round(Y+rr*K)+1,round(X-rr*K):round(X+rr*K)+1].reshape(-1,3); m,k=p.mean(0),g.mean(0); T.append(L(m)/max(1,L(k)))
    print(f'{n:22s} ficha {L(m):5.0f} rgb {m.round().astype(int)}  nossa {L(k):5.0f} rgb {k.round().astype(int)}  razão {L(m)/max(1,L(k)):.2f}')
print('razão mediana', round(float(np.median(T)),2))
