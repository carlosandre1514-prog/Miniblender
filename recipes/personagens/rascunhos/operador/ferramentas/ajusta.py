# ajusta.py tons_todas.json tons_frente.json forca : 08tons.js = [clarear, contraste] por peça|grupo; multiplica o que já está aplicado. Frente pesa mais; braços só pela frente
import sys,json,re,math
D='/tmp/claude-0/s/887464718894/scratchpad/'; T,F=[json.load(open(D+x)) for x in sys.argv[1:3]]; forca=float(sys.argv[3]) if len(sys.argv)>3 else .85
try: velho=json.loads(re.search(r'const TOM = (\{.*?\});',open(D+'op/src/08tons.js').read(),re.S).group(1))
except Exception: velho={}
lum=lambda k:.2126*k[0]+.7152*k[1]+.0722*k[2]; FIXO=json.load(open(D+'op/tom_fixo.json')); novo=dict(velho); n0=0
esp=lambda p:math.log(max(p[2],6)/max(p[0],6))
for k,t in T.items():
    f=F.get(k); braco=k.split('|')[0].startswith(('Manga','Punho','Luva','Malha do punho','Barra dos nós','Emenda')); a,b=t,t; w=0
    if braco:
        if not f: continue
        a=f
    elif f and f['n']>=60: w=min(.65,f['n']/(f['n']+.35*t['n'])+.15)
    lin=lambda v:(max(v,4)/255)**2.2
    # metade pela média, metade pela mediana: brilho e reflexo pesam na média e enganam
    r=lambda q:.5*math.log(max(lum(q['k']),1e-3))+.5*math.log(lin(q['pa'][1])/lin(q['pb'][1]))
    lg=r(a) if w==0 else (1-w)*r(t)+w*r(f)
    n=a['n']; g=forca*min(1,n/220); g*=.8 if re.match(r'^(Calça|Barra da calça|Blusa|Manga|Punho|Gola|Pé da gola|Lenço)',k) else 1
    v=velho.get(k,[1,1]); m=min(4.5,max(.2,v[0]*math.exp(lg*g))); c=v[1]
    if n>=160: c=min(1.8,max(.6,c*math.exp(.55*g*max(-.8,min(.8,esp(a['pa'])-esp(a['pb']))))))
    if k in FIXO: m,c=(v if FIXO[k]==0 else (FIXO[k] if isinstance(FIXO[k],list) else [FIXO[k],c]))
    novo[k]=[round(m,3),round(c,3)]; n0+=1
open(D+'op/src/08tons.js','w').write('const TOM = '+json.dumps(novo,ensure_ascii=False)+';\n'); print(n0,'tons',len(novo))
