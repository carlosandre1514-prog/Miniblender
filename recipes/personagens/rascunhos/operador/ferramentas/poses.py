# poses.py modelo clipes saida.png colunas WxH pxm alvoY "clipe@seg:az,el[,alvoX] …" ; dobra o modelo completo em cada pose e monta uma prancha com rótulos (clipe = 'repouso', 'A', ou 'A#t+B' somando clipes)
import sys,json,subprocess,re,os
from PIL import Image,ImageDraw,ImageFont
D='/tmp/claude-0/s/887464718894/scratchpad/'; mod,cl,out,col,wh,px,ty=sys.argv[1:8]; col=int(col); W,H=map(int,wh.split('x')); V=[v for v in sys.argv[8].split(' ') if v]
Q=[]; L=[]
for v in V:
    p,c=v.replace('_',' ').rsplit(':',1); c=c.split(',')
    if p not in Q: Q.append(p)
    L.append((Q.index(p),c[0],','.join([c[1] if len(c)>1 else '0']+c[2:]),p))
r=subprocess.run(['node','--experimental-strip-types',D+'op/quadros.mts',D+mod+'.nos.json',D+cl+'.nos.json',D+'tmp_'+mod,';'.join(Q)],capture_output=True,text=True)
if r.returncode: sys.exit((r.stdout+r.stderr)[-900:])
A=json.load(open(D+mod+'.nos.json'))['objs']; cor=bytearray()
R=[(r'Rosto|Olhos',(214,170,145)),(r'Lente',(60,70,80)),(r'Bandeira',(70,150,80)),(r'Calça|Barra da calça|Blusa|Manga|Gola|Pé da gola|Lenço',(150,150,162)),(r'Bota|Sola|Língua|Meia|Cadarço',(112,104,98)),(r'Luva|Punho|Malha|Aba do punho',(168,166,170)),(r'Joelheira|Calota|Placa da luva|Barra dos nós',(196,196,200)),(r'Fivela|Regulador|Gancho|Mosquet|Argola|Parafuso',(210,205,190)),(r'Colete|Placa do colete|Mochila|Cintur',(118,118,130)),(r'Fuzil',(70,72,78)),(r'Capacete|visão noturna|fone|óculos|Trilho|Balaclava',(120,124,132))]
for o in A:
    c=next((c for p,c in R if re.search(p,o['id'])),(138,134,140)); cor+=bytes([*c,0 if o.get('hidden') or o['id'].startswith('Régua') or (os.environ.get('ESCONDE') and re.search(os.environ['ESCONDE'],o['id'])) else 1])
open(D+'tmp_'+mod+'.cor','wb').write(cor)
subprocess.run([D+'op/pinta',D+mod+'.pele',D+'tmp_'+mod+'.mat',str(len(A)),D+'tmp_'+mod+'.cor',D+'tmp_'+mod+'.ppm',str(W),str(H),px,'0',ty,'4.67',';'.join(f'{k},{a},{e}' for k,a,e,_ in L),str(col)],check=True)
im=Image.open(D+'tmp_'+mod+'.ppm'); d=ImageDraw.Draw(im)
for i,(k,a,e,p) in enumerate(L): d.text((i%col*W+6,i//col*H+4),f'{p}  az {a}'+(f' el {e.split(",")[0]}' if e!='0' else ''),fill=(255,230,120))
im.save(D+out); print(im.size); [os.remove(D+'tmp_'+mod+x) for x in ('.ppm','.mat','.cor')]
