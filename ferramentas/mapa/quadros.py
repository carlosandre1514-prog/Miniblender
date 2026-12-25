"""Tira as texturas do GLB do mapa, mede a cor média de cada material (para a luz rebatida) e grava tudo numa pasta.
python3 -I quadros.py mapa.glb pasta"""
import io, json, os, struct, sys
import numpy as np
from PIL import Image
f, d = sys.argv[1:3]; os.makedirs(d, exist_ok=True)
b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n
def img(t):
    i = j['images'][j['textures'][t]['source']]; v = j['bufferViews'][i['bufferView']]; a = o + v.get('byteOffset', 0); return b[a:a + v['byteLength']]
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
R = []
for k, m in enumerate(j['materials']):
    p = m['pbrMetallicRoughness']; r = {'nome': m['name'], 'modo': m.get('alphaMode', 'OPAQUE'), 'dupla': m.get('doubleSided', False), 'brilho': m.get('extensions', {}).get('KHR_materials_emissive_strength', {}).get('emissiveStrength', 0)}
    for s, t in (('cor', p.get('baseColorTexture')), ('orm', p.get('metallicRoughnessTexture')), ('normal', m.get('normalTexture')), ('luz', m.get('emissiveTexture'))):
        if not t: continue
        raw = img(t['index']); open(f'{d}/{k:02d}_{s}.png', 'wb').write(raw); q = np.asarray(Image.open(io.BytesIO(raw)).convert('RGBA'), float) / 255; r[s] = list(q.shape[:2])
        if s == 'cor': a = q[..., 3:]; r['media'] = (lin(q[..., :3]) * a).sum((0, 1)).__truediv__(max(a.sum(), 1e-6)).round(4).tolist(); r['alfa'] = round(float(a.mean()), 3)
        if s == 'orm': r['aspereza'], r['metal'] = q[..., 1].mean().round(3), q[..., 2].mean().round(3)
        if s == 'normal': r['relevo'] = round(float(np.abs(q[..., :2] - .5).mean()), 4)
    R.append(r)
json.dump(R, open(f'{d}/materiais.json', 'w'), ensure_ascii=False, indent=0)
for r in R: print(r['nome'], r['modo'], r.get('cor'), r.get('media'), r.get('alfa'), r.get('aspereza'), r.get('metal'))
