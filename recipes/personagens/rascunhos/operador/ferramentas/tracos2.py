# tracos2.py: converte os traços de tracos.py para [ângulo, y mm ao longo do braço, relevo], usando como âncoras as bordas da cinta, da cotoveleira e do punho em cada vista
import sys, json; sys.path.insert(0,'/tmp/claude-0/s/887464718894/scratchpad/op')
src=open('/tmp/claude-0/s/887464718894/scratchpad/op/tracos.py').read().split("faixa={")[0]; exec(src)
# borda de baixo e de cima em cada vista (pixels) e o y (mm) correspondente no modelo
YC,YB,YP=73,240,168   # topo do punho, borda de baixo da cinta, borda de baixo da cotoveleira (y a partir do pulso)
YT,YK=45,187          # borda de cima da cinta, fundo do bolso (y a partir do cotovelo)
AN={'baixo':{
 'Df':([(100,770),(130,752),(160,742),(200,742),(250,757),(290,775),(340,800),(400,850)],YC,[(232,158),(300,148),(370,152),(430,172),(510,222),(580,262)],YB),
 'Dl':([(340,742),(400,762),(470,745),(560,715),(640,705),(690,700)],YC,[(180,132),(230,115),(300,98),(380,88),(460,86),(530,100),(580,140),(620,200)],YB),
 'Dt':([(290,800),(350,828),(420,848),(500,848),(560,835),(590,800)],YC,[(120,310),(160,370),(210,425),(290,445),(380,437),(440,400),(470,350)],YP),
 'Ef':([(340,792),(400,757),(470,730),(530,707),(600,712),(650,755)],YC,[(110,290),(200,240),(280,180),(340,150),(400,140),(460,140),(510,170)],YB),
 'El':([(150,742),(200,727),(280,728),(340,735),(400,760),(480,820)],YC,[(240,140),(290,110),(350,90),(420,78),(480,84),(560,105),(620,140),(650,170)],YB),
 'Et':([(150,830),(200,862),(260,868),(340,877),(410,872),(440,830)],YC,[(215,330),(270,400),(340,435),(420,445),(500,425),(550,385)],YP)},
 'cima':{
 'Df':([(275,815),(340,845),(400,872),(470,905),(560,935)],YT,[(430,340),(480,345),(550,330),(640,320)],YK),
 'Dl':([(150,800),(230,772),(300,752),(400,740),(500,760),(560,800),(590,850)],YT,[(100,215),(160,185),(250,180),(330,195),(420,230),(500,260),(560,280),(640,295)],YK),
 'Dt':([(90,852),(130,827),(180,807),(230,795),(300,765),(380,760)],YT,[(60,290),(200,300),(240,320),(290,300)],YK),
 'Ef':([(100,985),(180,955),(270,900),(340,850),(400,808)],YT,[(60,350),(150,335),(180,345),(250,305),(285,290)],YK),
 'El':([(240,842),(300,790),(350,770),(450,770),(560,790),(620,797),(690,790)],YT,[(150,300),(220,290),(300,265),(400,245),(500,222),(580,222),(640,240),(700,290)],YK),
 'Et':([(300,790),(340,765),(400,745),(470,745),(530,780),(590,822),(650,850)],YT,[(380,290),(440,295),(500,290),(620,300)],YK)}}
faixa={'f':(-66,50),'l':(40,140),'t':(130,232)}
import bisect
def fn(P):
    P=sorted(P)
    def f(x):
        if x<=P[0][0]: return P[0][1]
        if x>=P[-1][0]: return P[-1][1]
        i=next(i for i in range(len(P)-1) if P[i+1][0]>=x); t=(x-P[i][0])/(P[i+1][0]-P[i][0] or 1); return P[i][1]+t*(P[i+1][1]-P[i][1])
    return f
def linhas(nome):
    parte='baixo' if 'baixo' in nome else 'cima'; box=BAIXO if parte=='baixo' else CIMA; out=[]
    for v,ls in L[nome].items():
        lo,ylo,hi,yhi=AN[parte][v]; lo,hi=fn([(p[0],p[1]) for p in lo]),fn([(p[0],p[1]) for p in hi])
        # bordas em (x px → y px); os traços andam na mesma coluna aproximada: usa o ângulo para achar a coluna da borda
        def coluna(borda,g):   # px da borda cujo ângulo é g
            best=min(range(0,860,4),key=lambda x:abs(conv(v,*box,[[(x,borda(x),0)]])[0][0][0]-g)); return best
        cache={}
        for l in ls:
            r=[]
            for (px,py,d),(g,h,_) in zip(l,conv(v,*box,[l])[0]):
                if g not in cache: cache[g]=(lo(coluna(lo,g)),hi(coluna(hi,g)))
                a,b=cache[g]; r.append([g,round(ylo+(yhi-ylo)*(a-py)/(a-b)),d])
            q0,q1=faixa[v[1]]; r=[p for p in r if q0<=p[0]<=q1]
            if len(r)>1: out.append(r)
    return out
if __name__=='__main__':
    R={n:linhas(n) for n in L}; open(S+'op/dobras2.json','w').write(json.dumps(R))
    for n in R: print(n,len(R[n]),'y',min(p[1] for l in R[n] for p in l),max(p[1] for l in R[n] for p in l))
    def js(R): return '['+', '.join('['+', '.join(f'[{a}, {b}, {c}]' for a,b,c in l)+']' for l in R)+']'
    print(js(R['Dbaixo'])[:1500])
