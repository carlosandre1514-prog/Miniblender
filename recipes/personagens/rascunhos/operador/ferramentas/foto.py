# foto.py modelo saida.png az x0,x1 h0,h1 pxm [grade_cm] [lado|vert] : argila do modelo completo na câmera da ficha (0,95 m; 4,67 m) ao lado do mesmo recorte da ficha, em ~1 s
import sys,json,subprocess,re,os,math
import numpy as np
from PIL import Image,ImageDraw
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod,out,az,xx,hh,px=sys.argv[1:7]; az=int(az); x0,x1=map(float,xx.split(',')); h0,h1=map(float,hh.split(',')); px=float(px); g=float(sys.argv[7]) if len(sys.argv)>7 else 1; W,H=round((x1-x0)*px),round((h1-h0)*px)
A=json.load(open(D+mod+'.nos.json'))['objs']; exec(re.search(r"^R=\[.*?\]$",open(D+'op/poses.py').read(),re.M).group(0)); cor=bytearray()
for o in A: c=next((c for p,c in R if re.search(p,o['id'])),(138,134,140)); cor+=bytes([*c,0 if o.get('hidden') or o['id'].startswith('Régua') else 1])
q=D+'tmpf_'+mod; open(q+'.cor','wb').write(cor); M=np.zeros((len(A),12),np.float32); M[:,0]=M[:,4]=M[:,8]=1; M.tofile(q+'.mat')
subprocess.run([D+'op/pinta',D+mod+'.pele',q+'.mat',str(len(A)),q+'.cor',q+'.ppm',str(W),str(H),str(px),str((x0+x1)/2),str((h0+h1)/2),'4.67',f'0,{az},0','1','0.95'],check=True)
n=Image.open(q+'.ppm').convert('RGB'); [os.remove(q+e) for e in ('.cor','.mat','.ppm')]
rf,cx={0:('rf.png',353),-90:('rr.png',200),90:('rl.png',220),180:('rb.png',330)}[az]; k=831.7
r=Image.open(D+'op/'+rf).convert('RGB').transform((W,H),Image.AFFINE,(k/px,0,cx+x0*k,0,k/px,1560-h1*k),Image.BICUBIC); r=r.point([int(255*(i/255)**.75) for i in range(256)]*3)
v=len(sys.argv)>8 and sys.argv[8]=='vert'; o=Image.new('RGB',(W,2*H+6) if v else (2*W+6,H),(200,50,50)); ps=[(0,0),(0,H+6) if v else (W+6,0)]
for im,(a,b) in ((r,ps[0]),(n,ps[1])):
    d=ImageDraw.Draw(im); 
    for i in range(math.ceil(x0*100/g),int(x1*100/g)+1): X=(i*g/100-x0)*px; d.line([(X,0),(X,H)],fill=(120,150,70) if i%5 else (220,220,90)); (d.text((X+2,1),str(round(i*g)),fill=(255,240,120)) if i%5==0 or (x1-x0)*100/g<14 else None)
    for i in range(math.ceil(h0*100/g),int(h1*100/g)+1): Y=(h1-i*g/100)*px; d.line([(0,Y),(W,Y)],fill=(120,150,70) if i%5 else (220,220,90)); (d.text((2,Y+1),str(round(i*g)),fill=(255,240,120)) if i%5==0 or (h1-h0)*100/g<14 else None)
    o.paste(im,(a,b))
o.save(D+out); print(o.size)
