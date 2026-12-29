"""Sons que o jogo do navegador faz na hora (pano, clique, comporta, buzina, água), calculados aqui para o motor.
Uso: python3 ferramentas/godot/sons.py <pasta de saída>"""
import sys, wave
import numpy as np

T = 32000
rng = np.random.default_rng(7)
fora = {}


def rampa(a, b, n):
    return a * (b / a) ** (np.arange(n) / n)


def biquad(x, f, q, tipo):
    w = 2 * np.pi * np.clip(f, 20, T * 0.45) / T
    c, al = np.cos(w), np.sin(w) / (2 * (10 ** (q / 20) if tipo == "low" else q))
    y = np.zeros(len(x))
    x1 = x2 = y1 = y2 = 0.0
    for i in range(len(x)):
        a0 = 1 + al[i]
        if tipo == "low":
            b0 = (1 - c[i]) / 2
            v = (b0 * x[i] + 2 * b0 * x1 + b0 * x2 + 2 * c[i] * y1 - (1 - al[i]) * y2) / a0
        else:
            v = (al[i] * x[i] - al[i] * x2 + 2 * c[i] * y1 - (1 - al[i]) * y2) / a0
        x2, x1, y2, y1 = x1, x[i], y1, v
        y[i] = v
    return y


class Som:
    def __init__(s, dur):
        s.x = np.zeros(int(dur * T))

    def soma(s, y, em):
        i = int(em * T)
        n = min(len(y), len(s.x) - i)
        s.x[i : i + n] += y[:n]

    def sopro(s, freq, q, ganho, dur, tipo="low", em=0, ate=None):
        n = int(dur * T)
        s.soma(biquad(rng.random(n) * 2 - 1, rampa(freq, max(40, ate or freq), n), q, tipo) * rampa(ganho, 0.0005, n), em)

    def tom(s, f0, f1, ganho, dur, onda="sine", em=0):
        n = int(dur * T)
        f = np.cumsum(rampa(f0, f1, n)) / T
        y = {"sine": np.sin(2 * np.pi * f), "triangle": 2 * np.abs(2 * (f % 1) - 1) - 1, "sawtooth": 2 * (f % 1) - 1, "square": np.sign(np.sin(2 * np.pi * f))}[onda]
        s.soma(y * rampa(ganho, 0.0005, n), em)

    def apito(s, f, ganho, dur, em):
        n = int((dur + 0.05) * T)
        t = np.arange(n) / T
        fr = np.minimum(f, f * (0.97 + 0.03 * t / 0.18))
        y = biquad(2 * ((np.cumsum(fr) / T) % 1) - 1, np.full(n, f * 5.0), 0, "low")
        fim = dur * 0.7
        g = np.where(t < 0.14, t / 0.14, np.where(t < fim, 1.0, (0.0005 / ganho) ** ((t - fim) / (dur - fim))))
        s.soma(y * ganho * g, em)


p = fora["pano"] = Som(0.2)
p.sopro(420, 0.8, 0.9, 0.16, "band", 0, 260)
p = fora["clique"] = Som(0.08)
p.sopro(1500, 4, 0.6, 0.045, "band")
p.tom(480, 300, 0.18, 0.03, "square")
p = fora["buzina"] = Som(3.0)
for f, g, a, d in [(74, 0.34, 0, 2.1), (111, 0.2, 0.02, 2.0), (148.5, 0.12, 0.03, 1.9), (74, 0.07, 0.55, 2.3), (111, 0.05, 0.6, 2.2)]:
    p.apito(f, g, d, a)
p.sopro(420, 0.7, 0.05, 1.8, "band")
p = fora["agua"] = Som(0.25)
p.sopro(900, 1.2, 0.45, 0.16, "band", 0, 2600)
p.tom(620, 1500, 0.16, 0.09, "sine", 0.03)
p.tom(480, 980, 0.11, 0.1, "sine", 0.11)
p = fora["comporta"] = Som(0.95)
p.sopro(180, 0.8, 0.5, 0.42, "low", 0, 90)
p.tom(58, 46, 0.3, 0.4, "sawtooth")
p.sopro(1300, 3, 0.12, 0.36, "band")
p.tom(96, 40, 0.8, 0.5, "sine", 0.4)
p.sopro(700, 0.7, 0.5, 0.16, "low", 0.4, 120)
# escorregão: o corpo bate, a farda e o joelho raspam no chão perdendo velocidade (o motor lê de godot/efeitos/escorrega.wav)
p = fora["escorrega"] = Som(0.95)
n = int(0.9 * T)
t = np.arange(n) / T
grao = np.interp(np.arange(n), np.arange(n // 90 + 2) * 90, rng.random(n // 90 + 2)) ** 2 * 1.5 + 0.25
corpo = np.minimum(1, t / 0.03) * np.clip(1 - t / 0.88, 0, 1) ** 1.25
ruido = rng.random(n) * 2 - 1
p.soma(biquad(ruido, rampa(2100, 900, n), 0.7, "band") * grao * corpo * 0.85, 0)
p.soma(biquad(ruido, rampa(480, 210, n), 0.9, "band") * corpo * 0.8, 0)
p.sopro(300, 0.8, 0.75, 0.13, "low", 0, 110)
p.tom(96, 52, 0.4, 0.12, "sine")
for n, s in fora.items():
    x = s.x / max(1.0, np.abs(s.x).max() / 0.95)
    with wave.open(f"{sys.argv[1]}/{n}.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(T)
        w.writeframes((x * 32767).astype("<i2").tobytes())
