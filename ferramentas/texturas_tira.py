"""leva1.py entrada.glb pasta lado : tira as imagens, no tamanho pedido, e escreve a lista para o enc.mjs"""
import io, json, os, struct, sys
from PIL import Image
f, d, lado = sys.argv[1], sys.argv[2], int(sys.argv[3]); os.makedirs(d, exist_ok=True); d = os.path.abspath(d)
b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n; T = {}
for m in j['materials']:
    p = m['pbrMetallicRoughness']
    for t, r in ((p.get('baseColorTexture'), 'cor'), (p.get('metallicRoughnessTexture'), 'orm'), (m.get('normalTexture'), 'normal'), (m.get('emissiveTexture'), 'cor'), (m.get('occlusionTexture'), 'orm')):
        if t: T.setdefault(j['textures'][t['index']]['source'], r)
L = []
for i, im in enumerate(j['images']):
    v = j['bufferViews'][im['bufferView']]; a = o + v.get('byteOffset', 0); m = Image.open(io.BytesIO(b[a:a + v['byteLength']])).convert('RGBA'); s0 = m.size
    l = lado
    if max(m.size) > l: m = m.resize((l * m.size[0] // max(m.size), l * m.size[1] // max(m.size)), Image.LANCZOS)
    r = T.get(i, 'cor'); open(f'{d}/{i}.rgba', 'wb').write(struct.pack('<II', *m.size) + m.tobytes()); L.append({'de': f'{d}/{i}.rgba', 'para': f'{d}/{i}.ktx2', 'tipo': r, 'q': {'cor': 235, 'orm': 180, 'normal': 1.5}[r]}); print(os.path.basename(f), i, r, s0, m.size)
json.dump(L, open(d + '/lista.json', 'w'))
