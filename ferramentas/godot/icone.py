#!/usr/bin/env python3
"""Monta o ícone do aplicativo com a foto do operador. Uso: icone.py <icone-operador.png> <fonte do título .ttf/.woff2> <pasta godot/icone>"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
foto, fonte, para = sys.argv[1:4]; L = 1296
y, x = np.mgrid[0:L, 0:L].astype(np.float32) / L
# fundo: fim de tarde na doca, com raios saindo de trás dele
r = np.hypot(x - .5, y - .50); a = np.arctan2(y - .50, x - .5); raio = .5 + .5 * np.sin(a * 11)
q = np.clip(1 - r / .78, 0, 1)[..., None]; c = np.array([255, 170, 40]) * q + np.array([190, 66, 14]) * (1 - q)
c = c * (.86 + .22 * raio[..., None] * np.clip(r * 2.2, 0, 1)[..., None]); c = c * (1 - .55 * np.clip((r - .45) / .4, 0, 1))[..., None]
fundo = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).convert('RGBA')
d = ImageDraw.Draw(fundo); f = ImageFont.truetype(fonte, 1120)
try: f.set_variation_by_axes([800])
except Exception: pass
b = d.textbbox((0, 0), '7', font=f); t = Image.new('RGBA', (L, L)); ImageDraw.Draw(t).text(((L - b[2] - b[0]) / 2 + 200, (L - b[3] - b[1]) / 2 - 20), '7', font=f, fill=(255, 236, 190, 120)); fundo.alpha_composite(t)
im = Image.open(foto).convert('RGBA'); bb = im.getbbox(); im = im.crop(bb)
def frente(largura, base, dx=0):
    o = Image.new('RGBA', (L, L)); k = largura / im.width; p = im.resize((largura, round(im.height * k)), Image.LANCZOS); px = (L - p.width) // 2 + dx; py = base
    s = Image.new('RGBA', (L, L)); s.paste((20, 8, 0, 190), (px + 10, py + 14), p.split()[3]); o.alpha_composite(s.filter(ImageFilter.GaussianBlur(20))); o.alpha_composite(p, (px, py)) if px >= 0 and py >= 0 else o.paste(p, (px, py), p); return o
v = im.height / im.width; w = 980; pr = frente(w, 262, -34)
pr.resize((432, 432), Image.LANCZOS).save(para + '/frente.png'); fundo.resize((432, 432), Image.LANCZOS).save(para + '/fundo.png')
tudo = fundo.copy(); tudo.alpha_composite(pr); m = L // 6; tudo = tudo.crop((m, m, L - m, L - m)); z = tudo.width
masc = Image.new('L', (z, z)); ImageDraw.Draw(masc).rounded_rectangle((0, 0, z - 1, z - 1), z * .22, fill=255); tudo.putalpha(masc)
tudo.resize((512, 512), Image.LANCZOS).save(para + '/icone.png'); tudo.resize((192, 192), Image.LANCZOS).save(para + '/icone-192.png'); print(im.size)
