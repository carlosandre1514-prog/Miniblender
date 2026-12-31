"""Texturas miúdas da ilha, todas em ladrilho perfeito: mancha do tempo, onda do mar e a fundura em volta da praia.
python manchas.py rel saida      rel: relevo de relevo.mjs, sem a extensão"""
import json, sys
import numpy as np
from PIL import Image
rel, out = sys.argv[1:3]; r = np.random.default_rng(5)
def nuvem(n, a, corta=1, estica=(1, 1)): # ruído de nuvem por frequência: a emenda some sozinha
    f = np.fft.fftfreq(n)[:, None] * n * estica[0], np.fft.fftfreq(n)[None] * n * estica[1]; k = np.hypot(*f); k[0, 0] = 1; s = np.fft.fft2(r.normal(size=(n, n))) * k ** -a * (k >= corta); s[0, 0] = 0; x = np.fft.ifft2(s).real; return (x - x.mean()) / x.std()
u8 = lambda x: np.clip(np.round(x * 255), 0, 255).astype(np.uint8); passo = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
n = 512; mancha = passo(-1.6, 1.5, nuvem(n, 1.35)) ; esc = passo(.7, 2.4, nuvem(n, 1.1, 3, (4, .5)) + .5 * nuvem(n, 1.2)); Image.fromarray(np.stack([u8(mancha), u8(esc), u8(mancha) * 0], -1)).save(out + '/sujo.png')
n = 256; h = nuvem(n, 1.75, 3) * 1. ; gx, gy = np.roll(h, -1, 1) - np.roll(h, 1, 1), np.roll(h, -1, 0) - np.roll(h, 1, 0); g = max(gx.std(), gy.std()) * 3; esp = passo(-.4, 1.6, nuvem(n, 1.0, 4)); Image.fromarray(np.stack([u8(gx / g * .5 + .5), u8(gy / g * .5 + .5), u8(esp)], -1)).save(out + '/onda.png')
J = json.load(open(rel + '.json')); R = np.fromfile(rel + '.bin', np.float32).reshape(J['nz'], J['nx'], 6)[..., 0]; n = 512; c = (np.arange(n) + .5) / n * 256 - 128; X, Z = np.meshgrid(c, c); i, j = np.clip(((X - J['E'][0]) / J['s']).round().astype(int), 0, J['nx'] - 1), np.clip(((Z - J['E'][1]) / J['s']).round().astype(int), 0, J['nz'] - 1); terra = R[j, i] > -2.9; f = np.clip((-3 - R[j, i]) / 8, 0, 1) * .97 + .03; fora = np.maximum(np.abs(X), np.abs(Z)); f = np.maximum(f, passo(100, 124, fora)); f[terra] = 0 # zero é terra firme
from scipy import ndimage as ndi
Image.fromarray(u8(ndi.gaussian_filter(f, .6))).save(out + '/fundo.png'); print('fundura', f.min(), f.max(), 'praia até 1 m', (f < .125).mean())
