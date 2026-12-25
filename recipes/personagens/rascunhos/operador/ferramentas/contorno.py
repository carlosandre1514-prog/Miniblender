# contorno.py arquivo az 'regex' x1,x2,... : altura aparente mais alta (cm) do conjunto em cada x (para comparar silhueta)
import sys,json,re,math,numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; f,az,rx,xs=sys.argv[1:5]; az=float(az)*math.pi/180
A=np.fromfile(D+f+'.f32',dtype=np.float32).reshape(-1,3); ix=json.load(open(D+f+'.json')); fr=np.array([math.sin(az),0,math.cos(az)]); ri=np.array([math.cos(az),0,-math.sin(az)])
P=np.concatenate([A[o//3:o//3+c] for n,o,c in ix if re.search(rx,n)]).astype(float); k=4.67/(4.67-P@fr); x=P@ri*k*100; h=95+(P[:,1]-.95)*k*100
for q in map(float,xs.split(',')):
    m=abs(x-q)<.25; print(f"x {q:6.1f}: topo {h[m].max() if m.any() else float('nan'):6.1f}")
