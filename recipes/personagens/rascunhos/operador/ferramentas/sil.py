# sil.py h0,h1,passo [az=foto:quadro ...] : contorno (menor e maior x, em cm) por altura, da ficha e da nossa (foto calibrada do q5/qp)
import sys
from PIL import Image, ImageFilter
import numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; R={'0':('rf.png',353),'-90':('rr.png',200),'90':('rl.png',220),'180':('rb.png',330)}
Q={'corpo':(0,.945,0,2.45),'pernas':(0,.78,0,1.35),'peito':(0,1.3,0,1.15),'cabeca':(0,1.66,.02,.62)}
h0,h1,dh=map(float,sys.argv[1].split(','))
def faixa(im,y,x0,x1,bgw=10,thr=16):
    y=int(round(y)); 
    if y<1 or y>=im.shape[0]-1: return None
    l=im[max(0,y-1):y+2].mean(0); x0=max(0,int(x0)); x1=min(l.shape[0],int(x1)); s=l[x0:x1]
    a=np.median(s[2:bgw+2],0); b=np.median(s[-bgw-2:-2],0); n=len(s); bg=a+(b-a)*np.linspace(0,1,n)[:,None]
    m=np.abs(s-bg).max(1)>thr
    # exige 3 seguidos
    k=np.convolve(m.astype(int),np.ones(4),'same')>=4; i=np.where(k)[0]
    return None if len(i)==0 else (x0+i[0],x0+i[-1])
ref={a:np.asarray(Image.open(D+'op/'+f).convert('RGB').filter(ImageFilter.GaussianBlur(1))).astype(float) for a,(f,_) in R.items()}
arg=[a.split('=') for a in sys.argv[2:]]; T=[]
print('altura | '+' | '.join(f'{a}: ficha / nossa' for a,_ in arg))
h=h1
while h>=h0-1e-9:
    L=[f'{h*100:6.0f}']
    for a,f in arg:
        rf,cx=R[a]; k=831.7; r=faixa(ref[a],1560-h*k,0,1e9); s='   --      ' if r is None else f'{(r[0]-cx)/k*100:6.1f} {(r[1]-cx)/k*100:6.1f}'
        if f!='-':
            f1,q=f.split(':'); c=Q[q]; 
            if not hasattr(faixa,f1): setattr(faixa,f1,np.asarray(Image.open(D+f1).convert('RGB').filter(ImageFilter.GaussianBlur(1))).astype(float))
            o=getattr(faixa,f1); H=o.shape[0]; K=1801.2/c[3]*H/1630; cc={'0':c[0],'180':-c[0],'90':-c[2],'-90':c[2]}[a]; Y=849.5*H/1630-(h-c[1])*K; w=faixa(o,Y,o.shape[1]/2-.55*K,o.shape[1]/2+.55*K)
            s+='  /  '+('  --  ' if w is None else f'{((w[0]-o.shape[1]/2)/K+cc)*100:6.1f} {((w[1]-o.shape[1]/2)/K+cc)*100:6.1f}')
        L.append(s)
    print(' | '.join(L)); h-=dh
