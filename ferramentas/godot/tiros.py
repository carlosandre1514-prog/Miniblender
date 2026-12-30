"""Tiros montados com gravações reais (The Free Firearm Sound Library, CC0): o estampido de perto por cima, o corpo e o eco do campo por baixo.
Fontes e licença: gravados/LEIA-ME.md. Precisa de numpy, scipy e ffmpeg.
Uso: python3 ferramentas/godot/tiros.py <pasta 'Prepared SFX Library'> [arma ...]"""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from maos import T, grava

S = 48000
# arma: de perto [arquivo, começo de cada tiro], de longe [arquivo, começos], velocidade (menos de 1 = mais pesado), grave dB, corpo dB, segundos, força
ARMAS = {
    "akm": (("AK-47/C_28P", 4), ("AK-47/C_31P", 2), 0.98, 9, -5, 1.3),
    "m4a1mk2": (("AR-15/D_32P", 2), ("AR-15/D_24P", 2), 1.0, 10, -7, 1.2),
    "scarl": (("AR-15/D_32P", 2), ("AR-15/D_24P", 2), 0.92, 10, -6, 1.25),
    "ump45": (("1911/A_42P", 2), ("1911/A_34P", 2), 0.95, 10, -11, 1.1, -21.5),
    "mp5a3": (("Carl Gustav M45/G_31P", 3), ("Carl Gustav M45/G_20P", 3), 1.06, 8, 1, 1.0, -21.8),
    "rem870": (("CD/H_21P", 2), ("CD/H_16P", 2), 0.96, 10, -6, 1.4),
    "puma": (("Marlin 336/I_22P", 2), ("Marlin 336/I_17P", 2), 1.0, 9, -4, 1.3),
    "parafal": (("Mosin Nagant/M_21P", 4), ("Mosin Nagant/M_26P", 3), 1.02, 10, -5, 1.35),
    "awm": (("Tikka/W_29P", 2), ("Tikka/W_24P", 2), 0.86, 11, -3, 1.6),
    "glock17": (("Walther PPQ/X_39P", 3), ("Walther PPQ/X_31P", 2), 1.0, 9, 3, 1.0, -21.8),
}


def filtro(x, tipo, f, ordem=2):
    return sosfilt(butter(ordem, f, tipo, fs=S, output="sos"), x)


def prateleira(x, f, db):
    "levanta o que fica abaixo de f"
    return x + filtro(x, "low", f, 1) * (10 ** (db / 20) - 1)


def tiros(pasta, arq, quantos, vel):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{pasta}/{arq}.wav", "-af", f"asetrate={int(96000 * vel)},aresample={S}:filter_size=64", "-ac", "2", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(b, np.float32).reshape(-1, 2).astype(float)
    m = np.abs(x).max(1)
    L, i = [], 0
    while len(L) < quantos:  # um tiro começa onde passa de um terço do pico; o próximo, depois que este acabou
        q = np.nonzero(m[i:] > 0.33 * m.max())[0]
        if not len(q):
            break
        a = i + q[0]
        ini = a - np.argmax(m[a - 480:a][::-1] < 0.02) if (m[a - 480:a] < 0.02).any() else a - 480
        L.append(x[max(0, ini - 24):a + int(S * 2.2)].mean(1))
        i = a + int(S * 1.2)
    return L


def aperta(x, limiar, razao, sobe=0.0015, desce=0.09):
    "compressor: segura o pico para o corpo do tiro aparecer num alto-falante pequeno"
    e, g, ks, kd = 0.0, np.empty(len(x)), 1 - np.exp(-1 / (sobe * S)), 1 - np.exp(-1 / (desce * S))
    for i, a in enumerate(np.abs(x)):
        e += (a - e) * (ks if a > e else kd)
        g[i] = 1.0 if e < limiar else (e / limiar) ** (1 / razao - 1)
    return x * g


def monta(perto, longe, grave, corpo, seg, forca=-20.8):
    # de longe a bala estala antes da explosão: aqui as duas explosões têm que cair juntas
    a, b = np.argmax(np.abs(perto[:int(S * 0.06)])), np.argmax(np.abs(longe[:int(S * 0.08)]))
    if b > a:
        longe = longe[b - a:].copy()
        longe[:a + 1] *= np.linspace(0, 1, a + 1) ** 2
    n = int(seg * S)
    p, l = (np.pad(q, (0, max(0, n - len(q))))[:n] for q in (perto, longe))
    p, l = p / np.abs(p).max(), l / np.abs(l).max()
    x = p + filtro(l, "high", 45) * 10 ** (corpo / 20)
    x = prateleira(filtro(x, "high", 38), 130, grave)
    x = x + filtro(x, "high", 3800, 1) * 0.9  # o estalo, que o compressor come
    x = aperta(x / np.abs(x).max(), 0.12, 3.2)
    x /= np.abs(x).max()
    # todo tiro chega forte: aperta até o que o celular reproduz (acima de 500 Hz) ter a força pedida
    lo, hi = 1.0, 9.0
    for _ in range(12):
        k = (lo + hi) / 2
        y = np.tanh(x * k) / np.tanh(k)
        v = 20 * np.log10(np.sqrt((filtro(y, "high", 500)[:int(S * 0.2)] ** 2).mean()))
        lo, hi = (k, hi) if v < forca else (lo, k)
    x = y  # k passa de 5 só se a gravação for magra: aí é melhor levantar o corpo
    if k > 5:
        print("  aperto", round(k, 1))
    f = int(S * 0.35)
    x[-f:] *= np.linspace(1, 0, f) ** 1.6
    return x / np.abs(x).max() * 0.97


def galpao(x, seg):
    "o mesmo tiro dentro do galpão: paredes perto, chapa e concreto"
    r = np.random.default_rng(5)
    n = int(S * 0.9)
    t = np.arange(n) / S
    h = r.normal(size=n) * np.exp(-t / 0.13) * np.clip((t - 0.011) / 0.012, 0, 1)
    h = filtro(filtro(h, "low", 5200, 1), "high", 140, 1)
    h /= np.sqrt((h ** 2).sum())
    for d, g in [(0.009, 0.5), (0.0143, -0.42), (0.021, 0.36), (0.0305, -0.27), (0.041, 0.2)]:
        h[int(d * S)] += g * 0.6
    n = int(seg * S)
    y = np.pad(x, (0, max(0, n - len(x))))[:n]
    y = y * np.exp(-np.arange(n) / S / 0.3) + fftconvolve(y, h)[:n] * 0.62  # lá dentro o eco do campo não entra
    y = np.tanh(aperta(y / np.abs(y).max(), 0.2, 2.2) * 1.5)
    f = int(S * 0.3)
    y[-f:] *= np.linspace(1, 0, f) ** 1.6
    return y / np.abs(y).max() * 0.97


def distante(longe, seg=1.3):
    "o que se ouve de um tiro do outro lado do mapa: sem agudo, com o eco inteiro"
    x = filtro(filtro(longe[:int(seg * S)], "low", 2600, 1), "high", 60)
    x = np.tanh(aperta(x / np.abs(x).max(), 0.1, 4) * 2)
    f = int(S * 0.4)
    x[-f:] *= np.linspace(1, 0, f) ** 1.6
    return x / np.abs(x).max() * 0.95


def para32(x, taxa=T):
    b = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(S), "-ac", "1", "-i", "-", "-af", f"aresample={taxa}:filter_size=64", "-f", "f32le", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    y = np.frombuffer(b, np.float32).astype(float)
    return y * min(1, 0.98 / np.abs(y).max())


def cristal(pasta):
    "a AK de cristal: o tiro de verdade da AK-47 e, por cima, só o tilintar dos cristais"
    (p, np_), (l, nl), vel, grave, corpo, seg = ARMAS["akm"]
    P, L = tiros(pasta, p, np_, vel), tiros(pasta, l, nl, vel)
    aqui = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "jogo", "dados", "sons")
    for i in range(4):
        b = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{aqui}/cristal_tiro{i + 1}.wav", "-ar", str(S), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
        c = filtro(np.frombuffer(b, np.float32).astype(float), "high", 2200, 4)
        x = monta(P[i % len(P)], L[i % len(L)], grave, corpo, seg)
        c = np.pad(c, (0, max(0, len(x) - len(c))))[:len(x)]
        x = x + c / np.abs(c).max() * 0.3
        grava(f"cristal_tiro{i + 1}", para32(x / np.abs(x).max() * 0.97))
    return "cristal"


def faz(pasta, id):
    if id == "cristal":
        return cristal(pasta)
    (p, np_), (l, nl), vel, *resto = ARMAS[id]
    P, L = tiros(pasta, p, np_, vel), tiros(pasta, l, nl, vel)
    V = [monta(P[i % len(P)], L[(i + i // len(P)) % len(L)], *resto) for i in range(3)]
    for i, x in enumerate(V):
        grava(f"tiro_{id}_fora{i + 1}", para32(x))
    grava(f"tiro_{id}_dentro", para32(galpao(V[0], resto[2])))
    grava(f"tiro_{id}_longe", para32(distante(L[-1]), T // 2), T // 2)  # sem agudo: metade da taxa basta
    return f"{id}: {len(P)} de perto, {len(L)} de longe"


if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as e:
        for r in e.map(faz, [sys.argv[1]] * 99, sys.argv[2:] or [*ARMAS, "cristal"]):
            print(r)
