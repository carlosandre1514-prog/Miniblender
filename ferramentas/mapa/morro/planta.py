#!/usr/bin/env python3
"""O desenho do minimapa da Ilha do Mirante: terreno em degraus de altura, ruas, escadas, casas e muros.
planta.py <pasta do mundo> <relevo, sem a extensão> <saida.png>"""
import json, sys, math
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
M, R, saida = sys.argv[1].rstrip('/') + '/', sys.argv[2], sys.argv[3]
X0, Z0, LX, LZ, K, F = -100, -84, 200, 180, 6, 3  # canto, lados em metros, pontos por metro e folga para o traço sair liso
J = json.load(open(M + 'mapa.json')); S = K * F; W, H = LX * S, LZ * S
px = lambda p: ((p[0] - X0) * S, (p[1] - Z0) * S)
# ---------- terreno: cada quatro metros de altura um tom mais claro, com um fio na divisa ----------
r = json.load(open(R + '.json')); A = np.fromfile(R + '.bin', np.float32).reshape(r['nz'], r['nx'], 6)[..., 0]
def alto(x, z): return ndi.map_coordinates(A, [(np.asarray(z) - r['E'][1]) / r['s'], (np.asarray(x) - r['E'][0]) / r['s']], order=1, mode='nearest')
z, x = np.meshgrid(Z0 + (np.arange(LZ * K) + .5) / K, X0 + (np.arange(LX * K) + .5) / K, indexing='ij'); a = ndi.gaussian_filter(alto(x, z), 3)
n = np.clip(np.floor(a / 4), -1, 6); cor = np.array([26, 40, 36]) + (n[..., None] + 1) * np.array([6, 7.5, 6]); fio = (np.abs(ndi.sobel(n, 0)) + np.abs(ndi.sobel(n, 1))) > 0; cor[fio] *= .72
terra = Image.new('L', (W, H), 0); ImageDraw.Draw(terra).polygon([px(p) for p in J['costa']], fill=255)
im = Image.fromarray(np.dstack([cor, np.full(a.shape, 255)]).clip(0, 255).astype(np.uint8), 'RGBA').resize((W, H), Image.BICUBIC); im.putalpha(terra.point(lambda v: v * 215 // 255)); d = ImageDraw.Draw(im)
d.line([px(p) for p in J['costa'] + J['costa'][:1]], fill='#9fc3cf', width=2 * F)
def fita(P, larg, c):
    Q = [px(p) for p in P]; w = max(1, round(larg * S)); d.line(Q, fill=c, width=w, joint='curve')
    for q in Q: d.ellipse([q[0] - w / 2, q[1] - w / 2, q[0] + w / 2, q[1] + w / 2], fill=c)
for v in J['vias'].values():
    if v['trilha']: fita(v['p'], v['w'], '#756a52')
for v in J['plat'].values(): d.polygon([px(p) for p in v['p']], fill='#525f68')
for v in J['vias'].values():
    if not v['trilha']: fita(v['p'], v['w'], '#5f6d77')
for v in J['esc'].values(): # degraus riscados
    a, b = np.array(v['a'], float), np.array(v['b'], float); c = np.hypot(*(b - a)); u = (b - a) / c; w = np.array([-u[1], u[0]]) * v['w'] / 2
    d.polygon([px(p) for p in (a + w, b + w, b - w, a - w)], fill='#78868f')
    for k in np.arange(0, c, .6): d.line([px(a + u * k + w), px(a + u * k - w)], fill='#3f4c55', width=F)
for v in J['casas']:
    g = math.radians(v['g']); u, w = np.array([math.cos(g), -math.sin(g)]) * v['w'] / 2, np.array([math.sin(g), math.cos(g)]) * v['d'] / 2; o = np.array([v['x'], v['z']])
    d.polygon([px(o + p) for p in (u + w, u - w, -u - w, -u + w)], fill='#0e151b')
# ---------- o que se vê de pé: corta a colisão a um palmo e à altura do peito, contando do terreno ----------
B = open(M + 'colisao.bin', 'rb').read(); T = np.concatenate([np.frombuffer(B, np.float32, 9 * c['tris'], c['at']).reshape(-1, 3, 3) for c in json.load(open(M + 'colisao.json')) if c['tris'] and c['tipo'] not in ('terra', 'pedra', 'limite')]).astype(float)
n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); T = T[np.abs(n[:, 1]) < .6 * np.linalg.norm(n, axis=1)] # só parede: ladeira não é obstáculo
def corte(h, c, larg):
    y = T[..., 1] - alto(T[..., 0].ravel(), T[..., 2].ravel()).reshape(-1, 3) - h
    for t, q in zip(T[(y.min(1) < 0) & (y.max(1) >= 0)], y[(y.min(1) < 0) & (y.max(1) >= 0)]):
        P = [px((t[k] + (t[(k + 1) % 3] - t[k]) * q[k] / (q[k] - q[(k + 1) % 3]))[[0, 2]]) for k in range(3) if (q[k] < 0) != (q[(k + 1) % 3] < 0)]
        if len(P) == 2: d.line(P, fill=c, width=larg)
corte(.5, '#93a1a8', F); corte(1.5, '#f1ebe0', round(1.7 * F))
im = im.resize((LX * K, LZ * K), Image.LANCZOS).quantize(96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE); im.save(saida, optimize=True); print(im.size)
