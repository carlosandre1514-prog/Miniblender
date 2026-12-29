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
