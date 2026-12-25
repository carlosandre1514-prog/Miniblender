import sys
from PIL import Image, ImageFilter
import numpy as np
from collections import deque
for f in sys.argv[1:]:
    I=Image.open(f).convert('L'); im=np.asarray(I).astype(float); H,W=im.shape; bg=np.asarray(I.filter(ImageFilter.MedianFilter(21))).astype(float); m=np.abs(im-bg)>25; seen=np.zeros_like(m); C=[]
    for j,i in zip(*np.where(m)):
        if seen[j,i]: continue
        dq=deque([(j,i)]); seen[j,i]=1; P=[]
        while dq:
            a,b=dq.popleft(); P.append((a,b))
            for da in (-2,-1,0,1,2):
                for db in (-2,-1,0,1,2):
                    c,d=a+da,b+db
                    if 0<=c<H and 0<=d<W and m[c,d] and not seen[c,d]: seen[c,d]=1; dq.append((c,d))
        P=np.array(P)
        if 3<=len(P)<60 and P[:,0].min()>70: C.append((round(float(P[:,1].mean()),1),round(float(P[:,0].mean()),1),len(P)))
    print(f.split('/')[-1],(W,H),C[:16])
