#!/usr/bin/env python3
"""Reflexos da ilha: junta as seis fotos de cada ponto (godot/ferramentas/reflexos_ilha.gd), borra conforme a aspereza (GGX) e guarda como Dados.cubo abre.
reflexos.py <pasta das fotos> <godot/dados/ilha/luz>      de dia 64 pontos de lado; à tarde e de noite 32; "meio" é o reflexo do mapa inteiro, sempre com 64"""
import glob, os, struct, sys
from multiprocessing import Pool
import numpy as np, zstandard as z
from PIL import Image
DE, PARA = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
E3 = np.eye(3); FR = np.array([E3[0], -E3[0], E3[1], -E3[1], E3[2], -E3[2]]); CIMA = np.array([E3[1], E3[1], -E3[2], -E3[2], E3[1], E3[1]]); DIR = np.cross(FR, CIMA)
MEIO = 2 # ponto que serve de reflexo geral: a feira, no centro da ilha

def abre(h, i): # luz crua: a foto guarda raiz(c / (1 + c))
    P = np.stack([np.asarray(Image.open(f'{DE}{h}_{i}_{k}.png').convert('RGB'), np.float32) for k in range(6)]) / 255; P = P * P; P = np.minimum(P / np.maximum(1 - P, 1 / 60), 24); L = [P]
    while L[-1].shape[1] > 4: q = L[-1]; n = q.shape[1] // 2; L.append(q.reshape(6, n, 2, n, 2, 3).mean((2, 4)))
    return L
def le(q, d): # cor na direção d, na foto que olha para ela
    a = np.abs(d); e = a.argmax(-1); f = 2 * e + (np.take_along_axis(d, e[..., None], -1)[..., 0] < 0); m = a.max(-1); n = q.shape[1]
    x = np.clip(((d * DIR[f]).sum(-1) / m * .5 + .5) * n - .5, 0, n - 1.001); y = np.clip((.5 - (d * CIMA[f]).sum(-1) / m * .5) * n - .5, 0, n - 1.001); i, j = x.astype(int), y.astype(int); u, v = (x - i)[..., None], (y - j)[..., None]
    return (q[f, j, i] * (1 - u) + q[f, j, i + 1] * u) * (1 - v) + (q[f, j + 1, i] * (1 - u) + q[f, j + 1, i + 1] * u) * v
def lados(n): # direção de cada ponto do cubo, na ordem das placas de vídeo
    v, u = np.meshgrid(*[(np.arange(n) + .5) / n * 2 - 1] * 2, indexing='ij'); o = np.ones_like(u); D = np.stack([np.stack(q, -1) for q in ((o, -v, -u), (-o, -v, u), (u, o, v), (u, -o, -v), (u, -v, o), (-u, -v, -o))]); return D / np.linalg.norm(D, axis=-1, keepdims=True)
def borra(L, n, r, K=160):
    N = lados(n).reshape(-1, 3); a = max(r * r, 1e-3); k = np.arange(K); b = np.array([int(format(i, '08b')[::-1], 2) / 256 for i in k]) if K <= 256 else None
    c = np.sqrt((1 - b) / (1 + (a * a - 1) * b)); s = np.sqrt(np.maximum(0, 1 - c * c)); g = 2 * np.pi * (k + .5) / K; H = np.stack([s * np.cos(g), s * np.sin(g), c], -1); V = 2 * c[:, None] * H - [0, 0, 1]
    D = a * a / (np.pi * (c * c * (a * a - 1) + 1) ** 2); lod = np.maximum(0, .5 * np.log2(1 / (K * D / 4) / (4 * np.pi / (6 * 256 ** 2))) + .7)
    X = np.cross(np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]), N); X /= np.linalg.norm(X, axis=1, keepdims=True); Y = np.cross(N, X); S = np.zeros((len(N), 3)); w = 0
    for q, l in zip(V, lod):
        if q[2] <= 0: continue
        S += le(L[min(len(L) - 1, int(round(l)))], X * q[0] + Y * q[1] + N * q[2]) * q[2]; w += q[2]
    return (S / w).reshape(6, n, n, 3)
def e5(c): # a cor em 32 bits do Godot (RGBE9995), com 7 dígitos por cor
    m = np.maximum(c.max(-1), 1e-9); e = np.maximum(-16, np.floor(np.log2(m))).astype(int) + 16; d = 2. ** (e - 24); e = np.where(np.floor(m / d + .5) == 512, e + 1, e); d = 2. ** (e - 24)
    q = np.minimum((np.floor(c / d[..., None] + .5).astype(np.uint32) + 2) & ~np.uint32(3), 508); return q[..., 0] | q[..., 1] << np.uint32(9) | q[..., 2] << np.uint32(18) | e.astype(np.uint32) << np.uint32(27)
def faz(q):
    h, i, nome, lado = q; L = abre(h, i); M = []; n = lado
    while n >= 8: M.append(borra(L, n, 1 - np.sqrt(max(0, 1 - np.log2(256 / n) / 5)))); n //= 2
    while n >= 1: p = M[-1]; M.append(p.reshape(6, n, 2, n, 2, 3).mean((2, 4))); n //= 2
    cru = b''.join(e5(m[f]).astype('<u4').tobytes() for f in range(6) for m in M); c = z.ZstdCompressor(compression_params=z.ZstdCompressionParameters.from_level(22, window_log=24, source_size=len(cru))).compress(cru)
    open(f'{PARA}reflexo_{h}_{nome}.bin', 'wb').write(struct.pack('<2I', lado, len(cru)) + c); return len(c)
if __name__ == '__main__':
    F = sorted({tuple(os.path.basename(f).split('_')[:2]) for f in glob.glob(DE + '*_*_0.png')}); T = [(h, i, i, 64 if h == 'dia' else 32) for h, i in F] + [(h, MEIO, 'meio', 64) for h in sorted({h for h, _ in F})]
    with Pool(4) as p: print(len(T), 'reflexos', sum(p.map(faz, T, 1)) // 1024, 'KB')
