# lado.py prefixo az [saida] : ficha e nossa lado a lado (mesma câmera), em duas metades: saida_a.png e saida_b.png
import sys,json
from PIL import Image
D='/tmp/claude-0/s/887464718894/scratchpad/'; pre,az=sys.argv[1],int(sys.argv[2]); out=sys.argv[3] if len(sys.argv)>3 else 'cq'; J=json.load(open(D+'idc.ids.json')); W,H=J['W'],J['H']; k=831.7
rf,cx={0:('rf.png',353),-90:('rr.png',200),90:('rl.png',220),180:('rb.png',330)}[az]
o=Image.open(D+pre+str(az)+'.jpg'); h2=round(o.width*H/W); o=o.crop((0,o.height-h2,o.width,o.height)); s=o.width/(J['x1']-J['x0'])
R=Image.open(D+'op/'+rf).convert('RGB').transform(o.size,Image.AFFINE,(k/s,0,cx+J['x0']*k,0,k/s,1560-J['h1']*k),Image.BICUBIC)
q=Image.new('RGB',(o.width*2+8,o.height)); q.paste(R,(0,0)); q.paste(o,(o.width+8,0)); q.crop((0,40,q.width,int(q.height*.53))).save(D+out+'_a.png'); q.crop((0,int(q.height*.48),q.width,q.height)).save(D+out+'_b.png')
