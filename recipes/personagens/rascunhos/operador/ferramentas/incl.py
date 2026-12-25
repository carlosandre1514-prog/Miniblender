# incl.py arquivo az 'regex' : inclinação aparente (graus) do lado comprido de uma peça plana e o centro
import sys,json,re,math,numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; f,az,rx=sys.argv[1:4]; az=float(az)*math.pi/180
A=np.fromfile(D+f+'.f32',dtype=np.float32).reshape(-1,3); ix=json.load(open(D+f+'.json')); fr=np.array([math.sin(az),0,math.cos(az)]); ri=np.array([math.cos(az),0,-math.sin(az)])
for n,o,c in ix:
    if not re.search(rx,n): continue
    P=A[o//3:o//3+c].astype(float); k=4.67/(4.67-P@fr); x=P@ri*k*100; h=95+(P[:,1]-.95)*k*100; X=np.stack([x-x.mean(),h-h.mean()]); w,v=np.linalg.eigh(X@X.T); d=v[:,1]; g=math.degrees(math.atan2(d[1],d[0])); g=(g+90)%180-90
    print(f"{n:36s} centro {x.mean():6.1f} {h.mean():6.1f}  inclina {g:5.1f}°  n {len(P)}")
