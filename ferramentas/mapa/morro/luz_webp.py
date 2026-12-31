"""A folha de luz da ilha em WebP: a cor com perda leve, o canal das lâmpadas inteiro. python luz_webp.py luz.rgba luz.webp [qualidade]"""
import sys
import numpy as np
from PIL import Image
de, para = sys.argv[1:3]; b = np.fromfile(de, np.uint8); w, h = b[:8].view(np.uint32); im = Image.fromarray(b[8:].reshape(h, w, 4), 'RGBA')
im.save(para, quality=int(sys.argv[3]) if len(sys.argv) > 3 else 90, method=5, exact=True, alpha_quality=88); r = np.asarray(Image.open(para)).astype(int) - np.asarray(im).astype(int)
import os; print(w, h, os.path.getsize(para) // 1024, 'KB; erro médio', np.abs(r).mean((0, 1)).round(2))
