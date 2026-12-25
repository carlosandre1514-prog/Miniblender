# tira.py saida altura f1 f2 ... : junta fotos lado a lado
import sys
from PIL import Image
o,h=sys.argv[1],int(sys.argv[2]); I=[Image.open(f).convert('RGB') for f in sys.argv[3:]]; I=[i.resize((i.width*h//i.height,h),Image.LANCZOS) for i in I]
z=Image.new('RGB',(sum(i.width for i in I),h)); x=0
for i in I: z.paste(i,(x,0)); x+=i.width
z.save(o); print(z.size)
