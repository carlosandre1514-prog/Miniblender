# tom.py az "nome x h r" ... : luminância e cor médias da ficha em pontos (cm)
import sys
from PIL import Image
import numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'; R={'0':('rf.png',353),'-90':('rr.png',200),'90':('rl.png',220),'180':('rb.png',330)}; rf,cx=R[sys.argv[1]]
im=np.asarray(Image.open(D+'op/'+rf).convert('RGB')).astype(float)
for a in sys.argv[2:]:
    n,x,h,r=a.rsplit(' ',3); X=cx+float(x)*8.317; Y=1560-float(h)*8.317; r=float(r)*8.317; q=im[round(Y-r):round(Y+r)+1,round(X-r):round(X+r)+1].reshape(-1,3); print(f"{n:26s} {q.mean():4.0f} ({np.percentile(q.mean(1),10):3.0f}-{np.percentile(q.mean(1),90):3.0f}) {q.mean(0).round().astype(int)}")
