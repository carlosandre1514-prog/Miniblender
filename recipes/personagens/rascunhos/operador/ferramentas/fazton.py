# fazton.py tons_todas.json tons_frente.json forca : escreve 08tons.js = multiplicador de cor por peça|grupo, a partir da razão ficha/nossa. Frente pesa mais; braços só pela frente; tons já aplicados são multiplicados
import sys,json,re,math
D='/tmp/claude-0/s/887464718894/scratchpad/op/src/'; S='/tmp/claude-0/s/887464718894/scratchpad/'
T=json.load(open(S+sys.argv[1])); F=json.load(open(S+sys.argv[2])); forca=float(sys.argv[3]) if len(sys.argv)>3 else .85
try: velho=json.loads(re.search(r'const TOM = (\{.*?\});',open(D+'08tons.js').read(),re.S).group(1))
except Exception: velho={}
BR=re.compile(r'^(Manga|Punho|Luva|Malha do punho|Barra dos nós|Cinta da cotoveleira|Placa|Aba|Vivos da luva|Costura)'); lum=lambda k:.2126*k[0]+.7152*k[1]+.0722*k[2]
FIXO=json.load(open(S+'op/tom_fixo.json')); novo=dict(velho); n0=0
for k,t in T.items():
    f=F.get(k); a=t; w=0
    if k.split('|')[0].startswith(('Manga','Punho','Luva','Malha do punho','Barra dos nós','Emenda')): 
        if not f: continue
        a=f
    elif f and f['n']>=60: w=min(.65,f['n']/(f['n']+.35*t['n'])+.15)
    l=max(lum(a['k']),1e-3); lg=math.log(l) if a is f else (1-w)*math.log(l)+w*math.log(max(lum(f['k']),1e-3) if f else 1)
    n=a['n']; g=forca*min(1,n/220)
    pano=re.match(r'^(Calça|Barra da calça|Blusa|Manga|Punho|Gola|Pé da gola|Lenço)',k); g*=.75 if pano else 1
    m=math.exp(lg*g); c=[(max(x,1e-3)/l)**.4 for x in a['k']]; r=[m*x for x in c]; v=velho.get(k,[1,1,1]); q=[min(4.0,max(.25,x*y)) for x,y in zip(r,v)]
    if k in FIXO: q=[x*FIXO[k] for x in v] if FIXO[k]!=0 else v
    if max(abs(x-1) for x in q)<.03: novo.pop(k,None); continue
    novo[k]=[round(x,3) for x in q]; n0+=1
open(D+'08tons.js','w').write('const TOM = '+json.dumps(novo,ensure_ascii=False)+';\n'); print(n0,'tons',len(novo))
