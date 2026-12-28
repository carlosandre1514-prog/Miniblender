"""python3 ferramentas/arsenal_arte.py : reboco, tábuas e emblema da sala de armas (arsenal/arte)."""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter

R = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(R, "arsenal/arte")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(26)


def ruido(h, w, expo, baixo=0.0, alto=1e9, estica=1.0):
    """ruído que se repete sem emenda; estica > 1 alonga na horizontal"""
    fy = np.fft.fftfreq(h)[:, None] * h
    fx = np.fft.fftfreq(w)[None, :] * w * estica
    f = np.hypot(fx, fy)
    f[0, 0] = 1
    a = f ** (-expo) * (f >= baixo) * (f <= alto)
    a[0, 0] = 0
    z = np.fft.ifft2(a * np.exp(2j * np.pi * rng.random((h, w)))).real
    return z / z.std()


def salva(a, nome, q, borra=0.0):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    if borra:
        im = im.filter(ImageFilter.GaussianBlur(borra))
    im.save(os.path.join(OUT, nome), quality=q, method=6)
    print(nome, im.size, os.path.getsize(os.path.join(OUT, nome)) // 1000, "KB")


# parede: rolo de pintura, manchas de umidade, trincas finas e batidas; cinza médio = tinta limpa
N = 1024
manchas = ruido(N, N, 1.7, 1, 24)
rolo = ruido(N, N, 0.2, 70, 170)
nuvens = ruido(N, N, 1.2, 3, 70)
p = 0.5 + 0.045 * manchas + 0.022 * rolo + 0.016 * nuvens
for _ in range(9):
    x, y, a = rng.random() * N, rng.random() * N, rng.random() * 6.28
    fundo = np.zeros((N, N))
    for _ in range(int(rng.integers(120, 420))):
        a += rng.normal() * 0.1
        x += np.cos(a)
        y += np.sin(a)
        fundo[int(y) % N, int(x) % N] = 1
    p -= gaussian_filter(fundo, 0.7, mode="wrap") * 0.22
batidas = np.zeros((N, N))
for _ in range(60):
    x, y, r = rng.random() * N, rng.random() * N, rng.random() ** 3 * 9 + 1.5
    yy, xx = np.ogrid[:N, :N]
    dx = np.minimum(abs(xx - x), N - abs(xx - x))
    dy = np.minimum(abs(yy - y), N - abs(yy - y))
    batidas = np.maximum(batidas, (np.hypot(dx * rng.uniform(0.6, 1.6), dy) < r) * rng.uniform(0.4, 1))
p += gaussian_filter(batidas, 1.1, mode="wrap") * 0.13
salva(gaussian_filter(p, 0.8, mode="wrap"), "parede.webp", 74)

# mesa: quatro tábuas de madeira escura, veio comprido, frestas e uso
W, H = 1024, 1024
m = np.zeros((H, W, 3))
tab = 4
for t in range(tab):
    a, b = t * H // tab, (t + 1) * H // tab
    h = b - a
    onda = ruido(h, W, 1.6, 1, 14, estica=7)
    veio = ruido(h, W, 0.8, 6, 260, estica=22)
    poro = np.maximum(0, ruido(h, W, 0.1, 60, 400, estica=26) - 1.1)
    k = 0.5 + 0.11 * onda + 0.12 * veio
    k = np.clip(k + rng.uniform(-0.07, 0.07), 0, 1)[..., None]
    escuro, claro = np.array([0.155, 0.083, 0.046]), np.array([0.44, 0.262, 0.148])
    c = escuro + (claro - escuro) * k
    c *= (1 - 0.35 * np.clip(poro, 0, 1.4))[..., None]
    y = np.arange(h)[:, None]
    fresta = np.clip(np.minimum(y, h - 1 - y) / 5.0, 0, 1)
    c *= (0.18 + 0.82 * fresta ** 0.6)[..., None]
    m[a:b] = c
uso = np.clip(ruido(H, W, 1.4, 1, 30) * 0.5 + 0.2, 0, 1)[..., None]
m = m * (0.86 + 0.26 * uso)
for _ in range(70):
    x, y, a, n = rng.random() * W, rng.random() * H, rng.normal() * 0.5, int(rng.integers(20, 190))
    i = np.arange(n)
    m[((y + i * np.sin(a)) % H).astype(int), ((x + i * np.cos(a)) % W).astype(int)] *= rng.choice([0.62, 1.45])
salva(gaussian_filter(m, (0.6, 0.6, 0), mode="wrap"), "mesa.webp", 78)

# emblema pintado na parede: a tinta falhou em alguns pontos
L = Image.open(os.path.join(R, "marca/logotipo-transparente.png")).convert("RGBA")
a = np.asarray(L)[..., 3].astype(float) / 255
linhas = np.where(a.max(1) > 0.5)[0]
# o vão entre o rosto e o nome separa os dois
vao = np.where(np.diff(linhas) > 12)[0]
fim = linhas[vao[0]] if len(vao) else linhas[-1]
cols = np.where(a[: fim + 1].max(0) > 0.5)[0]
e = a[linhas[0] : fim + 1, cols[0] : cols[-1] + 1]
im = Image.fromarray((e * 255).astype(np.uint8))
lado = 512
k = (lado - 24) / max(im.size)
im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
q = Image.new("L", (lado, lado), 0)
q.paste(im, ((lado - im.width) // 2, (lado - im.height) // 2))
v = np.asarray(q).astype(float) / 255
gasto = np.clip(0.92 + 0.16 * ruido(lado, lado, 1.2, 4, 90) - 0.5 * np.maximum(0, ruido(lado, lado, 0.7, 10, 120) - 1.5), 0, 1)
salva(gaussian_filter(v * gasto, 1.1), "emblema.webp", 76)
