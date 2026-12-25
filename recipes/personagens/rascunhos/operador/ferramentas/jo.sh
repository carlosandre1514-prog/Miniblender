S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; bash op/monta.sh $S/tk.js 00 01 05 06 07 08tons 08desce 09 10 12 30 31 49 50 51 52 97joelho > /dev/null; timeout 118 node --max-old-space-size=6000 --experimental-strip-types op/pele.mts tk.js pk 2>&1 | tail -1 | cut -c1-300; python3 -I op/foto.py pk jo1.png 0 0.06,0.26 0.43,0.68 3000; python3 -I op/foto.py pk jo2.png 0 -0.26,-0.06 0.43,0.68 3000; python3 -I -c "
from PIL import Image
D='$S/'
a=Image.open(D+'jo2.png');b=Image.open(D+'jo1.png');o=Image.new('RGB',(a.width+b.width+10,a.height));o.paste(a,(0,0));o.paste(b,(a.width+10,0));o.save(D+'jo.png');print(o.size)"
