#!/usr/bin/env python3
"""Desenha a planta do mapa para o minimapa, a partir da colisão exportada por extrai.mjs. Uso: planta.py <pasta dos dados> <saida.png>"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S, saida = sys.argv[1].rstrip('/') + '/mapa/', sys.argv[2]
K, F = 10, 3  # pontos por metro e folga para o traço sair liso
J = json.load(open(S + 'mapa.json'))
B = open(S + 'mapa.bin', 'rb').read()
T = np.concatenate([np.frombuffer(B, np.float32, 9 * c['tris'], c['em']).reshape(-1, 3, 3) for c in J['colisao']]).astype(np.float64)
L, A = 78 * K * F, 64 * K * F
px = lambda p: ((p[0] + 39) * K * F, (p[2] + 32) * K * F)
def camada():
    im = Image.new('L', (L, A), 0); return im, ImageDraw.Draw(im)
def corte(h, largo):
    im, d = camada()
    for t in T[(T[:, :, 1].min(1) < h) & (T[:, :, 1].max(1) >= h)]:
        P = []
        for k in range(3):
            a, b = t[k], t[(k + 1) % 3]; ya, yb = a[1] - h, b[1] - h
            if (ya < 0) != (yb < 0): P.append(px(a + (b - a) * ya / (ya - yb)))
        if len(P) == 2: d.line(P, fill=255, width=largo)
    return im
def cheio(de, ate):
    im, d = camada()
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n = np.abs(n[:, 1]) / np.maximum(np.linalg.norm(n, axis=1), 1e-9)
    for t in T[(n > .8) & (T[:, :, 1].min(1) >= de) & (T[:, :, 1].max(1) <= ate)]: d.polygon([px(p) for p in t], fill=255)
    return im
cor = np.zeros((64 * K, 78 * K, 4), np.float64)
def poe(m, rgb, a):
    m = np.asarray(m.resize((78 * K, 64 * K), Image.BOX), np.float64)[..., None] / 255 * a
    c = np.array([int(rgb[i:i + 2], 16) for i in (1, 3, 5)], np.float64)
    cor[..., :3] = cor[..., :3] * (1 - m) + c * m; cor[..., 3:] = np.maximum(cor[..., 3:], m * 255)
poe(cheio(-.35, .4), '#39444c', .55)      # piso
poe(cheio(.45, 1.35), '#6f7b82', .75)     # o que serve de proteção baixa
poe(cheio(1.35, 2.95), '#97a2a7', .85)    # caixas, contêineres
sombra = corte(1.9, 7 * F // 2).filter(ImageFilter.GaussianBlur(F)); poe(sombra, '#0a0f13', .8)
poe(corte(.6, 3 * F // 2), '#8f9a9f', .8)
poe(corte(1.9, 2 * F), '#f1ebe0', 1)
im = Image.fromarray(np.clip(cor, 0, 255).astype(np.uint8), 'RGBA'); im.save(saida); print(im.size)
