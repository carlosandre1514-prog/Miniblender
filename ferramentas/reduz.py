# python3 reduz.py entrada.glb saida.glb lado : troca as imagens por versões menores, em PNG
import sys, json, struct, io
from PIL import Image
a, b, n = sys.argv[1], sys.argv[2], int(sys.argv[3]); d = open(a, 'rb').read()
L = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + L]); B = d[20 + L + 8:]
pic = {i['bufferView']: i for i in J['images']}; out = bytearray()
for k, v in enumerate(J['bufferViews']):
    q = B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    if k in pic:
        im = Image.open(io.BytesIO(q)); im = im.convert('RGB') if im.mode == 'RGBA' and im.getextrema()[3][0] == 255 else im
        im = im.resize((n, n), Image.LANCZOS) if im.width > n else im; f = io.BytesIO(); im.save(f, 'PNG', optimize=True); q = f.getvalue(); pic[k]['mimeType'] = 'image/png'
    while len(out) % 4: out.append(0)
    v['byteOffset'] = len(out); v['byteLength'] = len(q); out += q
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]; j = json.dumps(J, ensure_ascii=False, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(b, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(out)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(out), 0x004E4942) + bytes(out)); print(b, round((28 + len(j) + len(out)) / 1e6, 1), 'MB')
