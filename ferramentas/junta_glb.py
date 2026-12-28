"""Junta as partes exportadas com "grupos" (exporta.cjs) num GLB só, cada uma com o seu material e as figuras em JPEG.
python3 -I junta_glb.py saida.glb Nome=parte.glb Nome2=parte2.glb …"""
import io, json, struct, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
saida, *partes = sys.argv[1:]
J = {'asset': {'version': '2.0', 'generator': 'Forja'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [], 'textures': [], 'images': [], 'samplers': [], 'accessors': [], 'bufferViews': [], 'buffers': [{'byteLength': 0}]}
blocos, ext = [], set()
for p in partes:
    nome, arq = p.split('=')
    b = open(arq, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n
    base = {k: len(J[k]) for k in ('nodes', 'meshes', 'materials', 'textures', 'images', 'samplers', 'accessors', 'bufferViews')}
    normais = {j['textures'][m['normalTexture']['index']]['source'] for m in j['materials'] if 'normalTexture' in m}
    figura = {im['bufferView']: i for i, im in enumerate(j.get('images', []))}
    def dado(i):
        v = j['bufferViews'][i]; a = o + v.get('byteOffset', 0); d = b[a:a + v['byteLength']]
        if i not in figura: return d
        k = figura[i]; r = io.BytesIO(); Image.open(io.BytesIO(d)).convert('RGB').save(r, 'JPEG', quality=94 if k in normais else 91, subsampling=0 if k in normais else 2, optimize=True); j['images'][k]['mimeType'] = 'image/jpeg'; return r.getvalue()
    with ThreadPoolExecutor(3) as e: blocos += list(e.map(dado, range(len(j['bufferViews']))))
    for v in j['bufferViews']: J['bufferViews'].append({k: x for k, x in v.items() if k in ('byteStride', 'target')} | {'buffer': 0})
    for a in j['accessors']: J['accessors'].append(a | {'bufferView': a['bufferView'] + base['bufferViews']})
    for im in j.get('images', []): J['images'].append(im | {'bufferView': im['bufferView'] + base['bufferViews'], 'name': f"{nome}_{(im.get('name') or '').split('_')[-1] or len(J['images'])}"})
    J['samplers'] += j.get('samplers', [])
    for t in j.get('textures', []): J['textures'].append(t | {'source': t['source'] + base['images']} | ({'sampler': t['sampler'] + base['samplers']} if 'sampler' in t else {}))
    for m in j['materials']:
        m = json.loads(json.dumps(m)); m['name'] = nome
        for q in (m, m.get('pbrMetallicRoughness', {})):
            for k, v in q.items():
                if k.endswith('Texture'): v['index'] += base['textures']
        J['materials'].append(m)
    for m in j['meshes']:
        m = json.loads(json.dumps(m)); m['name'] = nome
        for q in m['primitives']:
            q['attributes'] = {k: v + base['accessors'] for k, v in q['attributes'].items()}; q['indices'] += base['accessors']; q['material'] = q.get('material', 0) + base['materials']
        J['meshes'].append(m); J['scenes'][0]['nodes'].append(len(J['nodes'])); J['nodes'].append({'name': nome, 'mesh': len(J['meshes']) - 1})
    ext |= set(j.get('extensionsUsed', []))
c = bytearray()
for v, d in zip(J['bufferViews'], blocos): v['byteOffset'] = len(c); v['byteLength'] = len(d); c += d; c += bytes(-len(c) % 4)
J['buffers'][0]['byteLength'] = len(c)
if ext: J['extensionsUsed'] = sorted(ext)
J = {k: v for k, v in J.items() if v != []}
t = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
open(saida, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(c)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(c), 0x004E4942) + c)
print(saida.split('/')[-1], round((28 + len(t) + len(c)) / 1048576, 1), 'MB,', len(J['nodes']), 'partes')
