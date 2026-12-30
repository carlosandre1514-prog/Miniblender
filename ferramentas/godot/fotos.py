#!/usr/bin/env python3
"""Reduz as fotos de ferramentas/fotos.gd à metade, sem beirada escura, e guarda para o jogo. Uso: fotos.py <pasta das fotos> <godot/dados/fig>"""
import glob, os, sys
import numpy as np
from PIL import Image
de, para = sys.argv[1], sys.argv[2]; os.makedirs(para, exist_ok=True); n = 0
for f in sorted(glob.glob(de + '/*.png')):
    a = np.asarray(Image.open(f).convert('RGBA'), np.float32) / 255
    h, w = a.shape[:2]; a = a[:h // 2 * 2, :w // 2 * 2]; p = a.copy(); p[..., :3] *= a[..., 3:]
    p = p.reshape(h // 2, 2, w // 2, 2, 4).mean((1, 3)); p[..., :3] /= np.maximum(p[..., 3:], 1e-4)
    s = os.path.join(para, 'foto-' + os.path.basename(f)[:-4] + '.fig'); Image.fromarray((p * 255 + .5).clip(0, 255).astype(np.uint8), 'RGBA').save(s, 'WEBP', quality=86, method=6); n += os.path.getsize(s)
print(len(glob.glob(de + '/*.png')), 'fotos', n // 1024, 'KB')
# desenho pequeno do painel da partida (cano para a esquerda), só para as armas que ainda não têm: as antigas vieram do jogo da web
for f in sorted(glob.glob(de + '/arma-*-fabrica.png')):
    s = os.path.join(para, os.path.basename(f)[:-len('-fabrica.png')] + '.fig')
    if os.path.exists(s): continue
    im = Image.open(f).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 8)).getbbox()).transpose(Image.FLIP_LEFT_RIGHT); im.thumbnail((296, 112), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255; a[..., :3] = np.clip(a[..., :3], 0, 1) ** .72 # clareia: ele fica por cima da partida, bem pequeno
    q = Image.new('RGBA', (320, 128)); im = Image.fromarray((a * 255 + .5).astype(np.uint8), 'RGBA'); q.paste(im, ((320 - im.width) // 2, (128 - im.height) // 2)); q.save(s, 'WEBP', quality=86, method=6); print('painel', os.path.basename(s))
