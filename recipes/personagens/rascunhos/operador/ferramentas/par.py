# par.py saida.png nossa.jpg vista x0,x1,y0,y1 [px por m] : recorta a mesma área (em metros) da referência e da nossa foto, lado a lado
# nossa.jpg: foto de um quadro só; mede sozinha o alto e o chão do boneco. vista: f r b l
import sys
from PIL import Image
import numpy as np
out, ours, vis, box = sys.argv[1:5]; S = float(sys.argv[5]) if len(sys.argv) > 5 else 2000
x0, x1, y0, y1 = map(float, box.split(','))
# referência: (centro x, chão y, px por metro) em cada recorte
D = '/tmp/claude-0/s/887464718894/scratchpad/op/'
REF = {'f': ('rf.png', 353, 1560, 831.7), 'r': ('rr.png', None, 1560, 831.7), 'b': ('rb.png', None, 1560, 831.7), 'l': ('rl.png', None, 1560, 831.7)}
def limites(im, topo=0):
    A = np.asarray(im.convert('RGB')).astype(float); g = A.mean(2); h, w = g.shape
    # fundo liso: diferença para a média da coluna da borda na mesma linha
    b = (g[:, 4:14].mean(1) + g[:, -14:-4].mean(1)) / 2; d = np.abs(g - b[:, None]) > 14
    d[:topo] = False; L = np.where(d[:, int(w*.15):int(w*.85)].sum(1) > 5)[0]; return d, L
def corta(im, cx, gy, k):
    c = im.crop((int(cx + x0 * k), int(gy - y1 * k), int(cx + x1 * k), int(gy - y0 * k))); return c.resize((int((x1 - x0) * S), int((y1 - y0) * S)), Image.LANCZOS)
f, cx, gy, k = REF[vis]; r = Image.open(D + f).convert('RGB')
if cx is None:
    cx = float(sys.argv[6]) if len(sys.argv) > 6 else r.size[0] / 2
o = Image.open(ours).convert('RGB'); W, H = o.size
g = np.asarray(o).astype(float).mean(2); top = int(H * 70 / 1630)
# a escala da nossa: câmera igual em todas (fov 14, tamanho grande): alto 143 e chão 1553 em 1630
K = (1553 - 143) / 1630 * H / 1.866; GY = 1553 / 1630 * H; CX = W / 2
a, b = corta(r, cx, gy, k), corta(o, CX, GY, K)
z = Image.new('RGB', (a.size[0] * 2 + 12, a.size[1]), (200, 60, 60)); z.paste(a, (0, 0)); z.paste(b, (a.size[0] + 12, 0)); z.save(out); print(z.size)
