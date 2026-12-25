# apar.py arquivo az 'regex' [z0,z1] : caixa aparente (cm) de cada peça na câmera da ficha (0,95 m; 4,67 m); mostra também a caixa real
import sys,json,re,math,numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; f,az,rx=sys.argv[1:4]; az=float(az)*math.pi/180
A=np.fromfile(D+f+'.f32',dtype=np.float32).reshape(-1,3); ix=json.load(open(D+f+'.json')); fr=np.array([math.sin(az),0,math.cos(az)]); ri=np.array([math.cos(az),0,-math.sin(az)])
for n,o,c in ix:
    if not re.search(rx,n): continue
    P=A[o//3:o//3+c].astype(float); d=P@fr; k=4.67/(4.67-d); x=P@ri*k*100; h=95+(P[:,1]-.95)*k*100
    q=lambda v:(np.percentile(v,.3),np.percentile(v,99.7))
    a,b=q(x); e,g=q(h); l,m=q(P@ri*100); u,v=q(P[:,1]*100); s,t=q(d*100)
    print(f"{n[:44]:44s} x {a:6.1f} {b:6.1f}  h {e:6.1f} {g:6.1f} | real x {l:6.1f} {m:6.1f}  y {u:6.1f} {v:6.1f}  frente {s:5.1f} {t:5.1f}")
