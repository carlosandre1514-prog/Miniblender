"""Junta os padrões assados (padroes.mjs + exporta.cjs) em folhas de camadas para o jogo.
python padroes.py saida a.glb [b.glb…]  → saida/cor_<nome>.rgba (cor sem tinta + quanto entra de tinta), saida/nr_<nome>.rgba (relevo x, y e aspereza) e padroes.json"""
import io, json, os, struct, sys
import numpy as np
from PIL import Image
D = sys.argv[1]; os.makedirs(D, exist_ok=True); lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
TETO = 1.25 # o maior fator de tinta que cabe no canal
T = {}
for f in sys.argv[2:]:
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n
    def img(t):
        v = j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']]; a = o + v.get('byteOffset', 0); return Image.open(io.BytesIO(b[a:a + v['byteLength']]))
    for m in j['materials']:
        p = m['pbrMetallicRoughness']; T[m['name']] = dict(cor=img(p['baseColorTexture']) if 'baseColorTexture' in p else None, orm=img(p['metallicRoughnessTexture']) if 'metallicRoughnessTexture' in p else None, normal=img(m['normalTexture']) if 'normalTexture' in m else None)
def quadro(im, l, modo): im = im.convert(modo); return np.asarray(im if im.size == (l, l) else im.resize((l, l), Image.LANCZOS if im.size[0] > l else Image.BICUBIC), np.float32) / 255
def grava(f, a): a = np.clip(np.round(a * 255), 0, 255).astype(np.uint8); open(f, 'wb').write(struct.pack('<II', a.shape[1], a.shape[0]) + a.tobytes())
R = {}; meta = json.load(open(D + '/padroes.json')) if os.path.exists(D + '/padroes.json') else {}
for nome in T:
    if nome.endswith('_1'): continue
    k = nome[:-2] if nome.endswith('_0') else nome; t = T[k + '_1'] if nome.endswith('_0') else T[nome]; A = lin(quadro(T[nome]['cor'], 1024, 'RGB')); B = np.zeros(A.shape[:2], np.float32)
    if nome.endswith('_0'): U = lin(quadro(t['cor'], 1024, 'RGB')); B = np.clip((U - A).mean(2) / .5029, 0, TETO)
    grava(f'{D}/cor_{k}.rgba', np.concatenate([srgb(A), np.sqrt(B / TETO)[..., None]], 2))
    N = quadro(t['normal'], 1024, 'RGB') * 2 - 1 if t['normal'] else np.zeros((1024, 1024, 3), np.float32) + [0, 0, 1]
    N = N.reshape(512, 2, 512, 2, 3).mean((1, 3)); N /= np.linalg.norm(N, axis=2, keepdims=True); O = quadro(t['orm'], 512, 'RGB') if t['orm'] else np.zeros((512, 512, 3), np.float32) + [1, .7, 0]
    grava(f'{D}/nr_{k}.rgba', np.concatenate([N[..., :2] * .5 + .5, O[..., 1:2], np.ones((512, 512, 1), np.float32)], 2))
    meta[k] = dict(media=A.mean((0, 1)).round(4).tolist(), tinta=round(float(B.mean()), 4), aspera=round(float(O[..., 1].mean()), 3), metal=round(float(O[..., 2].mean()), 3), relevo=round(float(np.abs(N[..., :2]).mean()), 4))
    print(k.ljust(12), meta[k], T[nome]['cor'].size, t['normal'] and t['normal'].size)
json.dump(meta, open(D + '/padroes.json', 'w'))
