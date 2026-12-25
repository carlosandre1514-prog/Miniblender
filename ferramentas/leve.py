"""Troca as imagens PNG de um GLB por JPEG de alta qualidade (as que têm transparência continuam PNG).
python3 -I leve.py entrada.glb saida.glb [qualidade] [pasta para as texturas soltas]"""
import io, json, os, struct, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
f, s = sys.argv[1:3]; q = int(sys.argv[3]) if len(sys.argv) > 3 else 92; pasta = sys.argv[4] if len(sys.argv) > 4 else None
b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n; V = j['bufferViews']; dado = [b[o + v.get('byteOffset', 0):o + v.get('byteOffset', 0) + v['byteLength']] for v in V]; normais = {j['textures'][m['normalTexture']['index']]['source'] for m in j['materials'] if 'normalTexture' in m}
def troca(i):
    im = j['images'][i]; d = dado[im['bufferView']]; m = Image.open(io.BytesIO(d)); alfa = m.mode == 'RGBA' and m.getextrema()[3][0] < 250
    if alfa: ext = 'png'
    else: r = io.BytesIO(); m.convert('RGB').save(r, 'JPEG', quality=95 if i in normais else q, subsampling=0 if i in normais else 2, optimize=True); d = r.getvalue(); ext = 'jpg'; im['mimeType'] = 'image/jpeg'
    dado[im['bufferView']] = d
    if pasta: os.makedirs(pasta, exist_ok=True); open(f"{pasta}/{(im.get('name') or f'imagem{i}').replace('/', '_').replace('#', '_').replace(' ', '_')}.{ext}", 'wb').write(d)
with ThreadPoolExecutor(3) as e: list(e.map(troca, range(len(j.get('images', [])))))
c = bytearray()
for v, d in zip(V, dado): v['byteOffset'] = len(c); v['byteLength'] = len(d); c += d; c += bytes(-len(c) % 4)
j['buffers'][0]['byteLength'] = len(c); t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
open(s, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(c)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(c), 0x004E4942) + c); print(os.path.getsize(f) // 1000000, '->', os.path.getsize(s) // 1000000, 'MB')
