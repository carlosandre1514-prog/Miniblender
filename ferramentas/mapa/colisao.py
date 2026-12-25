"""Malha de colisão do mapa num GLB à parte, uma malha por material de piso ou parede.
python3 -I colisao.py pasta-dos-dados-do-jogo saida.glb"""
import json, struct, sys
D, s = sys.argv[1:3]; C = json.load(open(D + '/mapa.json'))['colisao']; o, n = C['em']; b = open(D + '/mapa.bin', 'rb').read()[o:o + n]; j = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [{'buffer': 0, 'byteOffset': 0, 'byteLength': n}], 'buffers': [{'byteLength': n}]}
for k, t in enumerate(C['tipos']):
    m = t['tris'] * 3; v = struct.unpack(f'<{3 * m}f', b[t['at']:t['at'] + 12 * m]); j['accessors'].append({'bufferView': 0, 'byteOffset': t['at'], 'componentType': 5126, 'count': m, 'type': 'VEC3', 'min': [min(v[i::3]) for i in range(3)], 'max': [max(v[i::3]) for i in range(3)]}); j['meshes'].append({'name': 'COLISAO_' + t['tipo'], 'primitives': [{'attributes': {'POSITION': k}}]}); j['nodes'].append({'name': 'COLISAO_' + t['tipo'], 'mesh': k}); j['scenes'][0]['nodes'].append(k)
t = json.dumps(j).encode(); t += b' ' * (-len(t) % 4); open(s, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + n) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', n, 0x004E4942) + b); print([(q['name'], C['tipos'][i]['tris']) for i, q in enumerate(j['nodes'])])
