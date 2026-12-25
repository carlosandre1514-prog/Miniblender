# medb.py prefixo : luminância (média, p10, p90) das mesmas áreas do braço direito na ficha e na nossa foto (prefixoD0/D-90/D180.jpg)
import sys
from PIL import Image
import numpy as np
D='/tmp/claude-0/s/887464718894/scratchpad/'
P=[('0','manga de cima',-28,-23,132,140),('0','cinta',-30,-25,124,125.5),('0','antebraco',-35,-28,112,120),('0','punho',-33.5,-31.5,103,106.5),('0','velcro punho',-37.5,-35,103.5,106.5),('0','malha',-37,-33,98.8,101),('0','porta-caneta',-29,-27.5,143,148),
('-90','manga lado',-8,0,130,139),('-90','cinta',-6,1,124.6,126.2),('-90','antebraco',-5,2,112,120),('-90','punho',0,5,103.5,107),('-90','malha',1,6,99.5,101),('-90','bolso abaixo',-9,1,141.5,143),('-90','bolso acima',-8,0,150.3,151.5),('-90','borda bandeira',-8.6,-7.8,143,149),('-90','ombro',-8,0,152.5,154),
('180','calota centro',24,28,119.5,124.5),('180','borda calota',22,28,115.5,116.8),('180','antebraco',28,32,107,114),('180','manga de cima',21,27,130,141),('180','punho',31.5,34.5,102,105)]
R={'0':('rf.png',353,1),'-90':('rr.png',200,1),'180':('rb.png',330,-1)}; C={'0':-0.27,'-90':0,'180':0.27}
def est(a): a=np.asarray(a).reshape(-1,3).astype(float).mean(1); return a.mean(),np.percentile(a,10),np.percentile(a,90)
for v,n,x0,x1,h0,h1 in P:
    f,cx,sg=R[v]; im=Image.open(D+'op/'+f).convert('RGB'); k=8.317; a=est(im.crop((round(cx+x0*k),round(1560-h1*k),round(cx+x1*k),round(1560-h0*k))))
    o=Image.open(D+sys.argv[1]+'D'+v+'.jpg').convert('RGB'); K=17.01*o.height/1630; X=lambda x:o.width/2+(x-C[v]*100)*K; Y=lambda h:849*o.height/1630-(h-116.5)*K
    b=est(o.crop((round(X(x0)),round(Y(h1)),round(X(x1)),round(Y(h0)))))
    print(f"{v:>4} {n:15s} ficha {a[0]:4.0f} ({a[1]:3.0f}-{a[2]:3.0f}) | nossa {b[0]:4.0f} ({b[1]:3.0f}-{b[2]:3.0f}) | fator {((a[0]/255)**2.2)/max(1e-4,(b[0]/255)**2.2):.2f}")
