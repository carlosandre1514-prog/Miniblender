"""Música e ambiente da tela inicial, compostos por conta: nenhuma gravação de fora.
python3 -I ferramentas/musica.py pasta-de-trabalho   escreve jogo/dados/sons/tema.mp3 e porto.mp3
Cada arquivo tem uma sobra no fim (a cauda do eco): o jogo começa a volta seguinte por cima dela e a emenda não aparece."""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
R = 32000; T = sys.argv[1]; DEST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jogo', 'dados', 'sons'); g = np.random.default_rng(7)
BPM = 92; TEMPO = 60 / BPM; COMP = 4 * TEMPO; N = 16; VOLTA = N * COMP; CAUDA = 3.0; n = int((VOLTA + CAUDA) * R)
filtra = lambda x, tipo, f, o=2: sosfilt(butter(o, np.array(f) / (R / 2), tipo, output='sos'), x)
nota = lambda m: 440 * 2 ** ((m - 69) / 12)
def poe(d, x, t, v=1.0):
    a = int(t * R); b = min(len(d), a + len(x)); d[a:b] += x[:b - a] * v
def serra(f, s, vozes=5, abre=0.006):
    t = np.arange(int(s * R)) / R; y = np.zeros_like(t)
    for k in range(vozes):
        q = f * (1 + abre * (k - (vozes - 1) / 2)); p = g.random()
        for h in range(1, max(2, min(28, int(9000 / q)))): y += np.sin(2 * np.pi * (q * h * t + p * h)) / h
    return y / vozes
def corta(x, f0, f1):
    """filtro que abre e fecha: mistura de três cortes fixos"""
    a, b = filtra(x, 'low', f0), filtra(x, 'low', f1); return a, b
baixo, cordas, metais, tambor, ferro, ar = (np.zeros(n) for _ in range(6))
# harmonia: ré menor, duas voltas de oito compassos
ACORDES = [(38, [50, 57, 62, 65]), (38, [50, 57, 62, 65]), (34, [46, 53, 58, 62]), (34, [46, 53, 58, 65]), (31, [43, 50, 58, 62]), (31, [43, 50, 55, 62]), (33, [45, 52, 57, 61]), (33, [45, 52, 57, 64])]
for c in range(N):
    raiz, voz = ACORDES[c % 8]; t0 = c * COMP; segunda = c >= 8
    # grave: seno e meia serra, com a respiração do compasso
    t = np.arange(int((COMP + 0.25) * R)) / R; e = np.minimum(1, t / 0.05) * np.minimum(1, (COMP + 0.25 - t) / 0.25); f = nota(raiz)
    poe(baixo, (np.sin(2 * np.pi * f * t) * 0.9 + filtra(serra(f, COMP + 0.25, 3, 0.004), 'low', 260) * 0.35) * e * (0.72 + 0.28 * np.cos(2 * np.pi * t / COMP * 2) ** 2), t0)
    # cordas em colcheias, curtas: a marcha
    PADRAO = [0, 0, 7, 0, 3 if c % 8 in (0, 1, 4, 5) else 4, 0, 7, 12]
    for i in range(8):
        f = nota(raiz + 12 + PADRAO[i]); s = 0.30; x = serra(f, s, 4, 0.008); t = np.arange(len(x)) / R; k = 1.0 if i % 4 == 0 else 0.62 + 0.12 * (i % 2)
        x = filtra(x, 'low', 900 + 900 * k + (500 if segunda else 0)) * np.minimum(1, t / 0.008) * np.exp(-t * 11); poe(cordas, x, t0 + i * TEMPO / 2 + g.uniform(-0.004, 0.004), k * (0.85 if c > 1 else 0.45 + 0.2 * c))
    # metais: entram devagar e abrem no meio
    if c % 2 == 0:
        s = 2 * COMP + 0.4; t = np.arange(int(s * R)) / R; e = np.clip(t / (COMP * 1.1), 0, 1) ** 1.6 * np.clip((s - t) / 0.9, 0, 1)
        for m in voz:
            x = serra(nota(m), s, 5, 0.0045); a, b = corta(x, 420, 1500 if not segunda else 2300); poe(metais, (a * (1 - e * 0.8) + b * e * 0.8) * (0.25 + 0.75 * e), t0, 0.5)
    # notas agudas soltas: um motivo de quatro notas
    if segunda or c in (4, 5, 6, 7):
        for i, m in enumerate([[74, 77, 76, 69], [74, 77, 81, 79]][c % 2] if c % 4 < 2 else [[74, 72, 70, 69], [70, 69, 67, 69]][c % 2]):
            t = np.arange(int(2.2 * R)) / R; f = nota(m); x = sum(np.sin(2 * np.pi * f * h * t + h) * np.exp(-t * (1.6 + h * 0.9)) / h ** 1.6 for h in (1, 2, 3, 4)); poe(ar, x * np.minimum(1, t / 0.012), t0 + i * TEMPO, 0.42 if i == 0 else 0.3)
def surdo(f, d, v):
    t = np.arange(int(1.1 * R)) / R; q = f * (1 + 1.3 * np.exp(-t * 38)); x = np.sin(2 * np.pi * np.cumsum(q) / R) * np.exp(-t * d); x += filtra(g.normal(size=len(t)), 'low', 1500) * np.exp(-t * 55) * 0.55; return np.tanh(x * 1.7) * v
for c in range(N):
    t0 = c * COMP; forte = 0.55 if c < 2 else 1.0
    for b, v, f in [(0, 1, 52), (1.5, 0.55, 66), (2, 0.8, 58), (3.5, 0.5, 70)] + ([(3, 0.45, 82), (3.25, 0.5, 78), (3.75, 0.62, 74)] if c % 4 == 3 else []): poe(tambor, surdo(f, 6.5, v * forte), t0 + b * TEMPO)
    if c >= 4:
        for i in range(16):
            t = np.arange(int(0.07 * R)) / R; poe(ferro, filtra(g.normal(size=len(t)), 'high', 6500) * np.exp(-t * 75), t0 + i * TEMPO / 4, (0.10 if i % 4 else 0.2) * (1.2 if i % 4 == 2 else 0.8))
    if c % 4 == 0 or (c % 8 == 6): # a chapa do navio, batida de longe
        t = np.arange(int(3.2 * R)) / R; f = 118 if c % 8 else 92; x = sum(np.sin(2 * np.pi * f * r * t + r) * np.exp(-t * (1.1 + 0.55 * i)) * a for i, (r, a) in enumerate([(1, 1), (2.32, 0.8), (3.71, 0.55), (5.43, 0.42), (7.1, 0.25), (9.8, 0.16)])); x += filtra(g.normal(size=len(t)), 'band', [900, 4200]) * np.exp(-t * 40) * 0.8; poe(ferro, x, t0, 0.42)
def eco(x, s, brilho):
    t = np.arange(int(s * R)) / R; h = filtra(g.normal(size=len(t)), 'low', brilho) * np.exp(-t * 6.2 / s) * np.minimum(1, t / 0.02); return fftconvolve(x, h / np.sqrt((h ** 2).sum()))[:len(x)]
norma = lambda x, v: x / (np.abs(x).max() + 1e-9) * v
seco = norma(baixo, 0.50) + norma(cordas, 0.34) + norma(metais, 0.36) + norma(tambor, 0.62) + norma(ferro, 0.24) + norma(ar, 0.15)
molhado = eco(filtra(norma(cordas, 0.3) + norma(metais, 0.3) + norma(tambor, 0.34) + norma(ferro, 0.4) + norma(ar, 0.34), 'high', 130), 2.7, 5200)
y = seco + norma(molhado, 0.42); y = np.tanh(filtra(y, 'high', 30) * 1.15); y = norma(y, 0.86); y[-int(0.05 * R):] *= np.linspace(1, 0, int(0.05 * R))
def grava(x, nome, r, kb):
    p = os.path.join(T, nome + '.wav'); b = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    open(p, 'wb').write(b'RIFF' + (36 + len(b)).to_bytes(4, 'little') + b'WAVEfmt \x10\0\0\0\1\0\1\0' + r.to_bytes(4, 'little') + (r * 2).to_bytes(4, 'little') + b'\2\0\x10\0data' + len(b).to_bytes(4, 'little') + b)
    d = os.path.join(DEST, nome + '.mp3'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-ac', '1', '-b:a', kb, '-map_metadata', '-1', d], check=True); print(nome, round(len(x) / r, 2), 's', os.path.getsize(d) // 1024, 'KB')
print('volta do tema', round(VOLTA, 4), 's'); grava(y, 'tema', R, '80k')
# o porto: vento, água batendo no casco, chapas ao longe e gaivotas
V = 24.0; m = int((V + 2) * R); t = np.arange(m) / R; onda = lambda p, a, b: a + (b - a) * (0.5 + 0.5 * np.sin(2 * np.pi * t / p + p))
z = filtra(g.normal(size=m), 'band', [90, 520]) * onda(12, 0.4, 1) * 0.9 + filtra(g.normal(size=m), 'band', [500, 2600]) * onda(8, 0.05, 0.35) * onda(6, 0.3, 1) * 0.5 + filtra(g.normal(size=m), 'low', 110) * 1.2
for q in np.arange(0.6, V, 1.9): # marola
    k = np.arange(int(1.5 * R)) / R; poe(z, filtra(g.normal(size=len(k)), 'band', [260, 1500]) * np.minimum(1, k / 0.35) * np.exp(-k * 3.1), q + g.uniform(-0.4, 0.4), g.uniform(0.35, 0.8))
s = np.zeros(m)
for q, f in [(3.2, 210), (9.7, 160), (10.35, 172), (17.4, 240)]:
    k = np.arange(int(2.4 * R)) / R; poe(s, sum(np.sin(2 * np.pi * f * r * k) * np.exp(-k * (1.8 + i)) / (i + 1) for i, r in enumerate([1, 2.7, 4.6, 6.3])), q, 0.5)
for q in (6.1, 6.75, 14.2, 20.6, 21.1): # gaivota
    k = np.arange(int(0.55 * R)) / R; f = 1500 + 900 * np.sin(np.pi * k / 0.55) ** 0.7 - 500 * k; poe(s, sum(np.sin(2 * np.pi * np.cumsum(f * h) / R) / h for h in (1, 2, 3)) * np.sin(np.pi * k / 0.55) ** 1.5, q, 0.12)
z = norma(z, 0.8) + norma(eco(s, 2.8, 3000), 0.34); a = int(2 * R); z[:a] *= np.linspace(0, 1, a) ** 0.5; z[-a:] *= np.linspace(1, 0, a) ** 0.5; print('volta do porto', V, 's'); grava(norma(z, 0.8), 'porto', R, '56k')
