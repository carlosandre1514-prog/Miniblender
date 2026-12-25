# firma.py tons.json n0 : puxa os tons de peças pequenas (medida pouco confiável) para o tom médio do equipamento e limita clarear e contraste
import sys,json,re,math
D='/tmp/claude-0/s/887464718894/scratchpad/'; T=json.load(open(D+sys.argv[1])); n0=float(sys.argv[2]); V=json.loads(re.search(r'const TOM = (\{.*?\});',open(D+'op/src/08tons.js').read(),re.S).group(1))
pano=re.compile(r'^(Calça|Barra da calça|Blusa|Manga|Punho|Gola|Pé da gola|Vivo da gola|Lenço|Balaclava|Bota)')
s=sum(T[k]['n'] for k in V if k in T and not pano.match(k)); base=math.exp(sum(T[k]['n']*math.log(min(2.2,max(.3,V[k][0]))) for k in V if k in T and not pano.match(k))/s); print('tom médio do equipamento',round(base,3))
N={}
for k,(m,c) in V.items():
    n=T.get(k,{'n':0})['n']; w=n/(n+n0); p=1 if pano.match(k) else base
    q=math.exp(w*math.log(m)+(1-w)*math.log(p)); teto=2.2 if n>20000 else 1.6
    N[k]=[round(min(teto,max(.36,q)),3),round(min(1.25,max(.8,1+(c-1)*(.35+.65*w))),3)]
open(D+'op/src/08tons.js','w').write('const TOM = '+json.dumps(N,ensure_ascii=False)+';\n')
for k in ['Placa do colete|preto','Tubo de visão noturna|borr','Concha do fone|*','Colete frente|lisa','Frente do colete|fita','Calça|*','Mochila|*','Bolso da perna|*','Porta-carregador|*']: print(k,V.get(k),N.get(k),T.get(k,{}).get('n'))
