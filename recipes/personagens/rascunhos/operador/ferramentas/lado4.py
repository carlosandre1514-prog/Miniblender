# junta fotos lado a lado: lado4.py saida corteEsq corteDir f1 f2 ...
import sys
from PIL import Image
S='/tmp/claude-0/s/887464718894/scratchpad/'; o,a,b=sys.argv[1],float(sys.argv[2]),float(sys.argv[3])
A=[Image.open(S+f).convert('RGB') for f in sys.argv[4:]]; A=[i.crop((int(i.width*a),0,int(i.width*b),i.height)) for i in A]
z=Image.new('RGB',(sum(i.width for i in A)+12*(len(A)-1),max(i.height for i in A)),(200,60,60)); x=0
for i in A: z.paste(i,(x,0)); x+=i.width+12
z.thumbnail((2000,1700)); z.save(S+o); print(z.size)
