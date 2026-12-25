import sys
from PIL import Image
im=Image.open('/root/.claude/uploads/3a0d0965-4f82-5038-b39c-037b05a81264/d4d4fc06-image.png').convert('RGB')
out=sys.argv[1]; box=tuple(map(int,sys.argv[2].split(','))); k=float(sys.argv[3]); g=float(sys.argv[4]) if len(sys.argv)>4 else 1.6
c=im.crop(box); c=c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS); c=c.point(lambda x:int(255*(x/255)**(1/g))); c.save(out)
