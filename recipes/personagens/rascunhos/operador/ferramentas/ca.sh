S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; bash op/bo.sh 2>&1 | tail -4 | head -2; python3 op/foto.py pb cal1.png 0 -0.30,0.30 0.235,0.475 1600 > /dev/null 2>&1;python3 op/foto.py pb cal2.png -90 -0.19,0.19 0.235,0.475 2000 >/dev/null 2>&1;  python3 op/foto.py pb cal3.png 90 -0.19,0.19 0.235,0.475 2000 >/dev/null 2>&1; python3 -I -c "
from PIL import Image
D='$S/'; I=[Image.open(D+f'cal{i}.png') for i in (1,2,3)]; o=Image.new('RGB',(max(i.width for i in I),sum(i.height+8 for i in I))); y=0
for i in I: o.paste(i,(0,y)); y+=i.height+8
o.save(D+'cal4.png'); print(o.size)"
