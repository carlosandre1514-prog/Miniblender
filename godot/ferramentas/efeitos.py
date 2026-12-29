"""Desenhos dos efeitos: fogo do disparo, fumaça e marcas de bala, calculados por conta (nada copiado de fora).
Uso: python3 ferramentas/efeitos.py  ->  efeitos/fogo.png, efeitos/fumo.png, efeitos/furo.png"""
import numpy as np
from PIL import Image

L = 256
lim = lambda x: np.clip(x, 0, 1)
macio = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(lim((x - a) / (b - a)))


def ruido(semente):
    r = np.random.default_rng(semente).random((64, 64))

    def f(x, y):
        i, j = np.floor(x).astype(int), np.floor(y).astype(int)
        u, v = x - i, y - j
        u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
        g = lambda a, b: r[a % 64, b % 64]
        return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v

    return f


def nuvem(r, x, y, n=5):
    s, a, t = 0, 1, 0
    for k in range(n):
        s, t = s + a * r(x * 2**k + 17 * k, y * 2**k + 9 * k), t + a
        a *= 0.55
    return s / t


eixo = (np.arange(L) + 0.5) / L * 2 - 1
U, V = np.meshgrid(eixo, eixo)
R = np.hypot(U, V)


def estrela(k):
    s, r = np.random.default_rng(40 + k), ruido(k + 1)
    n, f = 5 + k % 3, np.zeros((L, L))
    for i in range(n):
        ang, l, w = (i + (s.random() - 0.5) * 0.7) / n * 2 * np.pi, 0.5 + 0.48 * s.random(), 0.09 + 0.07 * s.random()
        a, b = U * np.cos(ang) + V * np.sin(ang), -U * np.sin(ang) + V * np.cos(ang)
        b = b + (nuvem(r, a * 5 + ang * 3, b * 4 + 9, 3) - 0.5) * 0.24 * np.maximum(a, 0)
        t = lim(a / l)
        w = w * np.sqrt(t + 0.12) * (1 - t) ** 0.55 * 1.5
        f = np.maximum(f, np.where((a > 0) & (a < l), lim(1 - np.abs(b) / np.maximum(w, 1e-4)) ** 0.8 * (1 - t) ** 0.5, 0))
    f = np.maximum(f, np.exp(-((R / 0.2) ** 2)) * 1.15)
    f *= 0.55 + 0.85 * nuvem(r, U * 7 + 20, V * 7 + 20)
    return lim(f * lim((1 - R) * 6))


def lingua(k):
    r, c, e = ruido(k + 11), (U + 1) / 2, V
    e = e - (nuvem(r, c * 3 + 5, c * 0 + k, 3) - 0.5) * 0.6 * c
    w = 0.62 * c**0.42 * (1 - c) ** 0.5 * (0.7 + 0.7 * r(c * 5, c * 0 + 11))
    return lim(lim(1 - np.abs(e) / np.maximum(w, 1e-3)) ** 0.75 * (1 - c) ** 0.4 * (0.45 + 0.95 * nuvem(r, c * 7, e * 4 + 30)) * lim(c * 14))


def bola(k):
    r = ruido(k + 21)
    q = lim(1 - R * (0.82 + 0.55 * nuvem(r, U * 2.4 + 9, V * 2.4 + 9)))
    return lim(q**1.25 * (0.35 + 1.1 * nuvem(r, U * 4.5 + 40, V * 4.5 + 40)) * lim((1 - R) * 5))


def furo(k):
    """0 concreto, 1 metal, 2 madeira, 3 saco e terra: cor em sRGB e transparência"""
    r, a = ruido(k + 31), np.arctan2(V, U)
    volta = nuvem(r, np.cos(a) * 3 + 20, np.sin(a) * 3 + 20, 4) - 0.5
    grao = nuvem(r, U * 14 + 30, V * 14 + 30, 4)
    if k == 0:
        lasca = 1 - macio(0.34, 0.60, R + volta * 0.75 + (grao - 0.5) * 0.12)
        fundo = 1 - macio(0.10, 0.20, R + volta * 0.12)
        risco = np.zeros((L, L))
        for i in range(5):
            g = i * 1.257 + r(i * 3.1, i * 0.7) * 1.3
            d = -U * np.sin(g) + V * np.cos(g) + (nuvem(r, U * 6 + i * 7, V * 6) - 0.5) * 0.14
            f = U * np.cos(g) + V * np.sin(g)
            risco = np.maximum(risco, (1 - macio(0.006, 0.022, np.abs(d))) * (f > 0.15) * lim((0.95 - f) * 2.2))
        claro = 0.50 + 0.34 * grao - 0.30 * lim((U * 0.55 - V * -0.83) * 1.6) * lasca
        c = np.stack([claro, claro * 0.975, claro * 0.93], -1) * (1 - fundo[..., None]) + np.array([0.07, 0.065, 0.06]) * fundo[..., None]
        c = c * (1 - 0.75 * risco[..., None] * (1 - lasca[..., None]))
        al = np.maximum(lasca * 0.86, np.maximum(fundo, risco * 0.6 * (1 - lasca)))
    elif k == 1:
        fundo = 1 - macio(0.13, 0.17, R + volta * 0.05)
        anel = np.exp(-(((R - 0.23 - volta * 0.05) / 0.055) ** 2))
        raspa = (1 - macio(0.26, 0.62, R + volta * 0.5)) * (0.45 + 0.55 * nuvem(r, a * 5 + 40, R * 2 + 3, 3))
        luz = 0.5 + 0.5 * (-U * 0.6 - V * 0.8) / np.maximum(R, 1e-3)
        t = 0.34 + 0.5 * luz * anel + 0.2 * grao
        c = np.stack([t, t, t * 1.02], -1) * (1 - fundo[..., None]) + 0.02 * fundo[..., None]
        al = np.maximum(np.maximum(fundo, anel * 0.95), raspa * 0.55)
    elif k == 2:
        fio = nuvem(r, U * 3 + 9, V * 26 + 9, 3)
        fundo = 1 - macio(0.11, 0.19, np.hypot(U * 0.8, V * 1.25) + volta * 0.10)
        lasca = (1 - macio(0.18, 0.50, np.hypot(U * 0.62, V * 1.75) + (fio - 0.5) * 0.55)) * 0.95
        t = 0.55 + 0.5 * (fio - 0.35)
        c = np.stack([t * 1.05, t * 0.80, t * 0.54], -1) * (1 - fundo[..., None]) + np.array([0.06, 0.04, 0.025]) * fundo[..., None]
        al = np.maximum(lasca, fundo)
    else:
        fundo = 1 - macio(0.08, 0.30, R + volta * 0.35)
        volta2 = (1 - macio(0.2, 0.66, R + volta * 0.6)) * (0.4 + 0.6 * grao)
        c = np.zeros((L, L, 3)) + np.array([0.36, 0.29, 0.20]) * (0.6 + 0.6 * grao[..., None])
        c = c * (1 - fundo[..., None] * 0.86)
        al = np.maximum(fundo * 0.95, volta2 * 0.6)
    al = al * lim((1 - R) * 8)
    return np.dstack([lim(c), al])


p = __file__.rsplit("/", 2)[0] + "/efeitos/"
img = lambda x: np.round(x * 255).astype(np.uint8)
Image.fromarray(img(np.vstack([np.hstack([estrela(k) for k in range(4)]), np.hstack([lingua(k) for k in range(4)])]))).save(p + "fogo.png", optimize=True)
Image.fromarray(img(np.hstack([bola(k) for k in range(4)]))).save(p + "fumo.png", optimize=True)
Image.fromarray(img(np.hstack([furo(k) for k in range(4)])), "RGBA").save(p + "furo.png", optimize=True)
