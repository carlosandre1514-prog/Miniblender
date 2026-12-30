# Diz a que peça pertence cada triângulo do corpo das armas do jogo, comparando com o modelo detalhado, que tem as peças com nome.
# Uso: python3 ferramentas/acessorios/cortes.py <pasta de malhas_armas.gd>   → godot/acessorios/cortes.{json,bin}
import json, struct, sys, subprocess
from multiprocessing import Pool
import numpy as np
from scipy.spatial import cKDTree
M = {'akm': 'AKM', 'm4a1mk2': 'M4A1_MK2', 'scarl': 'SCAR_L', 'parafal': 'PARAFAL', 'mp5a3': 'MP5A3', 'ump45': 'HK_UMP45', 'awm': 'AWM', 'rem870': 'REMINGTON_870', 'glock17': 'GLOCK_17'}
TAMBEM = {'rem870': ['eixo_telha']}  # além do corpo, os eixos que também perdem peças
D = sys.argv[1]
TIPO = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}

def matriz(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
    T = np.eye(4)
    if 'rotation' in n:
        x, y, z, w = n['rotation']
        T[:3, :3] = [[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]
    if 'scale' in n: T[:3, :3] = T[:3, :3] * np.array(n['scale'])
    if 'translation' in n: T[:3, 3] = n['translation']
    return T

def pontos(id):
    b = open(f'modelos/{id}/{M[id]}.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
    J = json.loads(b[20:20+n]); B = b[28+n:]
    def acc(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; t = np.dtype('<' + TIPO[a['componentType']])
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride', t.itemsize * k)
        q = np.lib.stride_tricks.as_strided(np.frombuffer(B, t, offset=o, count=(s * (a['count'] - 1)) // t.itemsize + k), (a['count'], k), (s, t.itemsize))
        q = q.astype('f8'); return q / np.iinfo(t).max if a.get('normalized') else q
    P, L, nomes = [], [], []
    r = np.random.default_rng(1)
    def anda(i, W, movel):
        x = J['nodes'][i]; W = W @ matriz(x); movel = movel or x.get('name', '').startswith('eixo_')
        if 'mesh' in x and x.get('name') not in ('Cápsula',):
            k = len(nomes); nomes.append(x['name'])
            for p in J['meshes'][x['mesh']]['primitives']:
                v = acc(p['attributes']['POSITION']) @ W[:3, :3].T + W[:3, 3]
                t = v[(acc(p['indices']).astype(int) if 'indices' in p else np.arange(len(v))).reshape(-1, 3)]
                a = np.linalg.norm(np.cross(t[:, 1]-t[:, 0], t[:, 2]-t[:, 0]), axis=1) * 0.5e6
                c = np.minimum(400, 1 + (a / 1.2).astype(int)); q = np.repeat(np.arange(len(t)), c)
                u, w = r.random(len(q)), r.random(len(q)); f = u + w > 1; u[f], w[f] = 1-u[f], 1-w[f]
                P.append(t[q, 0] + (t[q, 1]-t[q, 0])*u[:, None] + (t[q, 2]-t[q, 0])*w[:, None]); L.append(np.full(len(q), k))
        for c in x.get('children', []): anda(c, W, movel)
    for i in J['scenes'][J.get('scene', 0)]['nodes']: anda(i, np.eye(4), False)
    return np.concatenate(P), np.concatenate(L), nomes

def arma(id):
    P, L, nomes = pontos(id); K = cKDTree(P)
    J = json.load(open(f'{D}/{id}.json')); b = open(f'{D}/{id}.bin', 'rb').read(); fora, o = [], 0
    longe = 0; fim = {}
    for nv, ni, no in [(f[0], f[1], i) for i, q in enumerate(J) for f in q['faixas']]:
        nome = 'corpo' if no == 0 else J[no]['nome']
        if nome not in ('corpo', *TAMBEM.get(id, [])): o += nv*12 + ni*4; continue
        fim[nome] = [sum(len(x) for x in fora), ni // 3]
        v = np.frombuffer(b, '<f4', nv*3, o).reshape(-1, 3).astype('f8'); o += nv*12
        t = v[np.frombuffer(b, '<i4', ni, o).reshape(-1, 3)]; o += ni*4
        c = t.mean(1); q = np.concatenate([c[None], (t.transpose(1, 0, 2) * 0.6 + c * 0.4)])
        d, i = K.query(q.reshape(-1, 3), k=4); d = d.reshape(4, -1, 4); i = L[i].reshape(4, -1, 4)
        V = np.zeros((len(t), len(nomes))); w = 1 / (d + 0.0002)
        for x in range(4):
            for y in range(4): np.add.at(V, (np.arange(len(t)), i[x, :, y]), w[x, :, y] * (2 if x == 0 else 1))
        fora.append(V.argmax(1).astype('u1')); longe = max(longe, float(np.percentile(d[0, :, 0], 99)))
    r = np.concatenate(fora)
    return id, nomes, r, longe, fim

if __name__ == '__main__':
    with Pool(4) as p: R = p.map(arma, M, chunksize=1)
    J, B = {}, b''
    for id, nomes, r, longe, fim in R:
        J[id] = {'nos': {k: [a + len(B), n] for k, (a, n) in fim.items()}, 'pecas': nomes}; B += r.tobytes()
        print(id, len(r), 'triângulos; distância 99%%: %.2f mm' % (longe * 1000), {nomes[k]: int((r == k).sum()) for k in np.unique(r)})
    J['cru'] = len(B); open('godot/acessorios/cortes.json', 'w').write(json.dumps(J, ensure_ascii=False, separators=(',', ':')))
    z = subprocess.run(['node', '-e', "const z=require('zlib');const a=[];process.stdin.on('data',d=>a.push(d)).on('end',()=>process.stdout.write(z.zstdCompressSync(Buffer.concat(a),{params:{100:19}})))"], input=B, stdout=subprocess.PIPE, check=True).stdout
    open('godot/acessorios/cortes.bin', 'wb').write(z); print(len(z), 'bytes')
