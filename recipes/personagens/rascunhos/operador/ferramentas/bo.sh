S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; bash op/monta.sh $S/tb.js 00 01 05 06 07 08tons 08desce 09 10 12 20 97botas > /dev/null; timeout 118 node --max-old-space-size=6000 --experimental-strip-types op/pele.mts tb.js pb 2>&1 | grep -v "^ *at " | tail -3 | cut -c1-300
python3 -I op/foto.py pb b1.png 0 -0.32,-0.10 -0.02,0.30 2600 1 > /dev/null; python3 -I op/foto.py pb b2.png 0 0.10,0.32 -0.02,0.30 2600 1 >/dev/null; python3 -I op/foto.py pb b3.png -90 -0.19,0.19 -0.06,0.26 2600 1 >/dev/null; python3 -I op/foto.py pb b4.png 90 -0.19,0.19 -0.06,0.26 2600 1 >/dev/null
python3 -I -c "
from PIL import Image
D='$S/'
a=Image.open(D+'b1.png'); b=Image.open(D+'b2.png'); o=Image.new('RGB',(a.width+b.width+10,a.height)); o.paste(a,(0,0)); o.paste(b,(a.width+10,0)); o.save(D+'bf1.png'); print(o.size)
a=Image.open(D+'b3.png'); b=Image.open(D+'b4.png'); o=Image.new('RGB',(a.width,a.height*2+10)); o.paste(a,(0,0)); o.paste(b,(0,a.height+10)); o.save(D+'bf2.png'); print(o.size)"
