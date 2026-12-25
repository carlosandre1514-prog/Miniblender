# soquete.py leve modelo : copia o encaixe da arma (lugar na mão) da receita leve para o modelo completo, antes de troca.py
import json,sys
D='/tmp/claude-0/s/887464718894/scratchpad/'; a,b=sys.argv[1:3]
A={o['id']:o for o in json.load(open(D+a+'.nos.json'))['objs']}; N=json.load(open(D+b+'.nos.json'))
for o in N['objs']:
    if o['id']=='Encaixe da arma': print('antes',o['at'],o['rot']); o['at'],o['rot']=A[o['id']]['at'],A[o['id']]['rot']; print('agora',[round(x,4) for x in o['at']],[round(x,1) for x in o['rot']])
json.dump(N,open(D+b+'.nos.json','w'))
