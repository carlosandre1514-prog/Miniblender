"""python3 ferramentas/vitrine_texturas.py <pasta> [lado do KTX2] [lado do WebP] : texturas de uma arma da vitrine.
O compressor aceita até 12 milhões de pontos por textura: 3456 é o maior lado que cabe. De cor, orm, luz e normal em PNG saem WebP (abre em qualquer aparelho) e KTX2 (fica compactada na placa de vídeo). Os PNG somem no fim."""
import json, os, struct, subprocess, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
D, K, W = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 3456, int(sys.argv[3]) if len(sys.argv) > 3 else 2048
AQUI = os.path.dirname(os.path.abspath(__file__))
# tipo do KTX2, quanto do lado ela usa, nitidez do KTX2 e do WebP
JEITO = {'cor': ('fina', 1, 1.5, 90), 'orm': ('orm', 0.75, 180, 90), 'luz': ('fina', 0.75, 1.2, 90), 'normal': ('normal', 0.75, 1.5, 93)}
lista = []
for k, (tipo, f, q, w) in JEITO.items():
    p = f'{D}/{k}.png'
    if not os.path.exists(p):
        continue
    im = Image.open(p).convert('RGB')
    im.resize((W, W), Image.LANCZOS).save(f'{D}/{k}.webp', quality=w, method=6)
    n = max(4, round(K * f / 4) * 4)
    a = im.resize((n, n), Image.LANCZOS).convert('RGBA')
    cru = f'{D}/{k}.rgba'
    with open(cru, 'wb') as o:
        o.write(struct.pack('<II', n, n) + a.tobytes())
    if os.path.exists(f'{D}/{k}.ktx2'):
        os.remove(f'{D}/{k}.ktx2')
    lista.append({'de': cru, 'para': f'{D}/{k}.ktx2', 'tipo': tipo, 'q': q})
json.dump(lista, open(f'{D}/lista.json', 'w'))
P = [subprocess.Popen(['node', f'{AQUI}/texturas_ktx2.mjs', f'{D}/lista.json', str(i), str(len(lista))]) for i in range(len(lista))]
if any([p.wait() for p in P]):
    sys.exit('Uma textura não comprimiu')
for x in lista:
    os.remove(x['de'])
os.remove(f'{D}/lista.json')
for k in JEITO:
    if os.path.exists(f'{D}/{k}.png'):
        os.remove(f'{D}/{k}.png')
    print(k, *[f'{e} {os.path.getsize(f"{D}/{k}.{e}") / 1e6:.2f} MB' for e in ('webp', 'ktx2') if os.path.exists(f'{D}/{k}.{e}')])
