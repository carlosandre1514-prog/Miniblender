import numpy as np
from PIL import Image, ImageDraw
D='/tmp/claude-0/s/887464718894/scratchpad/'
f=open(D+'arma/pt.bin','rb'); nV,nT=np.fromfile(f,np.uint32,2); V=np.fromfile(f,np.float32,3*nV).reshape(-1,3); T=np.fromfile(f,np.uint32,3*nT).reshape(-1,3); G=np.fromfile(f,np.uint16,nT)
S=6; W,H=1240,960; im=Image.new('RGB',(W,H),(20,20,20)); d=ImageDraw.Draw(im); pr=lambda v:((v[0]*1000+45)*S,(90-v[1]*1000)*S)
# corte no plano z=0: segmentos dos triângulos cruzados
for z0,c in [(0.0005,(255,255,255)),(0.010,(90,160,255))]:
    a=V[T]; s=a[:,:,2]-z0; k=(s.min(1)<0)&(s.max(1)>=0)
    for t,g in zip(a[k],G[k]):
        p=[]
        for i in range(3):
            u,v=t[i],t[(i+1)%3]; su,sv=u[2]-z0,v[2]-z0
            if (su<0)!=(sv<0): r=su/(su-sv); p.append(u+(v-u)*r)
        if len(p)==2: d.line([pr(p[0]),pr(p[1])],fill=c if g!=2 else (255,160,60),width=2)
for x in range(-40,161,10): d.line([pr((x/1000,-.06)),pr((x/1000,.09))],fill=(60,60,60) if x else (140,60,60)); d.text(pr((x/1000,-.058)),str(x),fill=(200,200,0))
for y in range(-60,91,10): d.line([pr((-.045,y/1000)),pr((.16,y/1000))],fill=(60,60,60) if y else (140,60,60)); d.text(pr((-.044,y/1000)),str(y),fill=(200,200,0))
im.save(D+'pperfil.png')
