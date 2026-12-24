#!/usr/bin/env python3
"""Empacota o corpo humano do MakeHuman (dados CC0) para o Argila: public/human.txt.

Entradas (www.makehumancommunity.org, dados sob CC0):
  --base     human_full_size.json   malha base hm08, UV, esqueleto e pesos (pacote npm makehuman-data)
  --targets  targets.npz            todos os morphs (pacote PyPI makehuman)
Uso: python3 -I tools/build-human.py --base ... --targets ... --out public/human.txt
"""
import argparse, base64, gzip, io, json, struct
import numpy as np

ap = argparse.ArgumentParser(); ap.add_argument('--base', required=True); ap.add_argument('--targets', required=True); ap.add_argument('--out', default='public/human.txt'); A = ap.parse_args()
d = json.load(open(A.base)); SC = 0.1
V = np.array(d['vertices'], float).reshape(-1, 3); UV = np.array(d['uvs'][0], float).reshape(-1, 2); mats = [m['DbgName'] for m in d['materials']]
PART = {'body': 'skin', 'helper-r-eye': 'eyeR', 'helper-l-eye': 'eyeL', 'helper-r-eyelashes-1': 'lash', 'helper-r-eyelashes-2': 'lash', 'helper-l-eyelashes-1': 'lash', 'helper-l-eyelashes-2': 'lash', 'helper-upper-teeth': 'teeth', 'helper-lower-teeth': 'teeth', 'helper-tongue': 'tongue', 'helper-tights': 'tights', 'helper-skirt': 'skirt', 'helper-hair': 'hair'}
parts = ['skin', 'eyeR', 'eyeL', 'lash', 'teeth', 'tongue', 'tights', 'skirt', 'hair']
F = d['faces']; i = 0; faces = []
while i < len(F):
    t = F[i]; i += 1; n = 4 if t & 1 else 3; vs = F[i:i + n]; i += n; mat = None; uvs = None
    if t & 2: mat = F[i]; i += 1
    if t & 4: i += 1
    if t & 8: uvs = F[i:i + n]; i += n
    if t & 16: i += 1
    if t & 32: i += n
    if t & 64: i += 1
    if t & 128: i += n
    if mats[mat] in PART: faces.append((parts.index(PART[mats[mat]]), vs if n == 4 else vs + [vs[2]], uvs if n == 4 else uvs + [uvs[2]]))
faces.sort(key=lambda f: f[0]); order = []; seen = {}
def vid(v):
    if v not in seen: seen[v] = len(order); order.append(v)
    return seen[v]
quads = np.array([[vid(v) for v in f[1]] for f in faces], np.uint16); fpart = np.array([f[0] for f in faces], np.uint8); nR = len(order)
fuv = np.clip(np.round(np.array([[UV[u] for u in f[2]] for f in faces]) * 65535), 0, 65535).astype(np.uint16)
# ossos: nome, pai, juntas de cabeça e ponta (médias de vértices que também sofrem morph)
bones = [b['name'] for b in d['bones']]; base = lambda i: bones[i].split('____')[0]; names = []; parent = []
J = d['metadata']['joint_pos_idxs']
def par(i):
    p = d['bones'][i]['parent']
    while p >= 0 and base(p) == base(i): p = d['bones'][p]['parent']
    return p
for i, b in enumerate(bones):
    if '____head' in b: names.append(base(i)); parent.append(par(i))
parent = [names.index(base(p)) if p >= 0 else -1 for p in parent]
joints = [[[vid(v) for v in J[n + '____head']], [vid(v) for v in J[n + '____tail']]] for n in names]
order = np.array(order); nT = len(order); remap = np.full(len(V), -1); remap[order] = np.arange(nT); P = V[order] * SC
si = np.array(d['skinIndices']).reshape(-1, 4)[order[:nR]]; sw = np.array(d['skinWeights'], float).reshape(-1, 4)[order[:nR]]; b2 = np.array([names.index(base(i)) for i in range(len(bones))])
si = b2[si].astype(np.uint8); sw = sw / np.maximum(sw.sum(1, keepdims=True), 1e-9)
Z = np.load(A.targets, allow_pickle=False); T = sorted({x.rsplit('.', 1)[0][8:] for x in Z.files if x.endswith('.index')})
def target(name):
    o = np.zeros((nT, 3)); r = remap[Z[f'targets/{name}.index']]; ok = r >= 0; o[r[ok]] = Z[f'targets/{name}.vector'][ok].astype(float) * 1e-3 * SC; return o
bufs = []; meta = {}; off = 0
def add(name, arr):
    global off; arr = np.ascontiguousarray(arr); raw = arr.reshape(-1).view(np.uint8).reshape(-1, 2).T.tobytes() if arr.dtype.itemsize == 2 else arr.tobytes(); raw += b'\0' * (-len(raw) % 4); bufs.append(raw); meta[name] = [off, arr.dtype.str[1:], int(arr.size)]; off += len(raw)
add('pos', P.astype('<f4')); add('quads', quads); add('part', fpart); add('uv', fuv); add('si', si); add('sw', np.round(sw * 255).astype(np.uint8))
Q = 1e-4; macro = []
for g in ('female', 'male'):
    for age in ('baby', 'child', 'young', 'old'):
        L = [f'universal-{g}-{age}-{m}-{w}' for m in ('minmuscle', 'averagemuscle', 'maxmuscle') for w in ('minweight', 'averageweight', 'maxweight')] + [f'{r}-{g}-{age}' for r in ('caucasian', 'asian', 'african')] + [f'height/{g}-{age}-averagemuscle-averageweight-{h}' for h in ('minheight', 'maxheight')]
        if age != 'baby': L += [f'proportions/{g}-{age}-averagemuscle-averageweight-{p}proportions' for p in ('ideal', 'uncommon')]
        for n in L:
            full = 'macrodetails/' + n
            if full not in T: print('falta', full); continue
            add('m:' + n, np.round(target(full).T / Q).astype('<i2')); macro.append(n)
detail = {}; masks = {}
def sparse(name, t, q):
    nz = np.where(np.abs(t).max(1) > q)[0]
    if len(nz): add('i:' + name, nz.astype('<u2')); add('d:' + name, np.round(t[nz].T / q).astype('<i2')); detail[name] = q
GR = ['head', 'forehead', 'eyebrows', 'eyes', 'nose', 'mouth', 'chin', 'cheek', 'ears', 'neck', 'torso', 'stomach', 'hip', 'buttocks', 'measure', 'armslegs']
for g in GR:
    L = [x for x in T if x.startswith(g + '/')]; done = set()
    for x in L:
        s = x.split('/')[1]
        if s[:2] in ('l-', 'r-'):
            s = s[2:]
            if s in done: continue
            done.add(s); t = target(f'{g}/l-{s}') + target(f'{g}/r-{s}')
        else: t = target(x)
        sparse(s, t, 5e-5 if g in ('torso', 'stomach', 'hip', 'measure', 'armslegs', 'neck') else 2e-5)
        k = {'eyebrows': 'brow', 'ears': 'ear', 'cheek': 'cheek', 'nose': 'nose', 'eyes': 'eye'}.get(g)
        if 'lip-volume' in s: k = 'lip'
        if g == 'chin' and ('jaw' in s or 'width' in s or 'bones' in s): k = 'jaw'
        if k and 'trans' not in s: masks[k] = masks.get(k, 0) + np.linalg.norm(t[:nR], axis=1) / max(np.linalg.norm(t[:nR], axis=1).max(), 1e-9)
for c in ('mincup', 'maxcup'):
    for g in ('young',): sparse('breast-' + c, target(f'breast/female-{g}-averagemuscle-averageweight-{c}-averagefirmness'), 5e-5)
for s in ('breast-trans-down', 'breast-trans-up', 'breast-dist-decr', 'breast-dist-incr'): sparse(s, target('breast/' + s), 5e-5)
for x in T:
    if x.startswith('expression/units/caucasian/'): sparse('x:' + x.split('/')[-1], target(x), 2e-5)
for x in T:
    if x.startswith('bodyshapes/'): sparse(x.split('bodyshapes-elvs-')[1], target(x), 5e-5)
H = V[np.unique([v for f in faces if parts[f[0]] == 'hair' for v in f[1]])]; body = np.unique(quads[fpart == 0]); sc = np.zeros(nR); BP = V[order[body]]
for a in range(0, len(BP), 500): sc[body[a:a + 500]] = np.sqrt(((BP[a:a + 500, None] - H[None]) ** 2).sum(-1)).min(1) < 0.16
masks['scalp'] = sc
for k, m in masks.items(): add('k:' + k, np.round(np.clip(m / max(m.max(), 1e-9), 0, 1) * 255).astype(np.uint8))
head = json.dumps({'source': 'MakeHuman (www.makehumancommunity.org), malha base hm08 e morphs, dados CC0', 'nR': nR, 'nT': nT, 'parts': parts, 'bones': names, 'parent': parent, 'joints': joints, 'q': Q, 'macro': macro, 'detail': detail, 'masks': list(masks), 'arrays': meta}, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
blob = struct.pack('<I', len(head)) + head + b''.join(bufs); o = io.BytesIO()
with gzip.GzipFile(fileobj=o, mode='wb', compresslevel=9, mtime=0) as g: g.write(blob)
open(A.out, 'w').write(base64.b64encode(o.getvalue()).decode()); print(nR, nT, len(faces), len(names), len(macro), len(detail), f'{len(blob) / 1e6:.1f} MB -> {len(o.getvalue()) / 1e6:.2f} MB gz')
