"""Mãos na arma (carregador, ferrolho, bomba, cartucho) cortadas de gravações reais CC0. Fontes e licença: gravados/LEIA-ME.md.
Uso: python3 ferramentas/godot/maos.py <pasta com as gravações baixadas>"""
import os, subprocess, sys, wave
import numpy as np

T = 32000
AQUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gravados")
FUZIL, PENTE, PISTOLA, CLIQUES, CLIQUES2 = "assaultriflereload1_0.wav", "gunreload1.wav", "reload.wav", "equipment_clicks3.wav", "equipmentclicks.wav"
BOMBA, CARTUCHO, CARTUCHOS = "esc/ShotgunSounds/Rack.mp3", "esc/ShotgunSounds/Subsequent Shells.mp3", "esc/ShotgunSounds/4 Shell Reload.mp3"
# nome: arquivo, de, até (segundos), velocidade (menos de 1 = mais pesado), pico em dB
CORTES = {
    "ar_sai": (FUZIL, 0.14, 0.40, 1.0, -6), "ar_encaixa": (FUZIL, 1.035, 1.195, 1.0, -2), "ar_abre": (FUZIL, 1.195, 1.277, 0.95, -4), "ar_fecha": (FUZIL, 1.272, 1.56, 1.0, -1),
    "ak_sai": (PENTE, 0.06, 0.33, 0.9, -4), "ak_encaixa": (CLIQUES, 13.10, 13.58, 0.9, -1.5), "ak_abre": (CLIQUES, 3.25, 3.52, 0.9, -3), "ak_fecha": (PENTE, 1.255, 1.58, 0.92, -1),
    "submetralhadora_sai": (PENTE, 0.06, 0.33, 1.08, -6), "submetralhadora_encaixa": (PISTOLA, 0.59, 0.82, 0.92, -3), "submetralhadora_abre": (CLIQUES, 7.21, 7.46, 1.0, -4), "submetralhadora_fecha": (CLIQUES, 20.83, 21.12, 1.0, -2),
    "pistola_sai": (PISTOLA, 0.095, 0.21, 1.0, -9), "pistola_encaixa": (PISTOLA, 0.57, 0.82, 1.0, -3), "pistola_abre": (PISTOLA, 1.03, 1.18, 1.0, -4), "pistola_fecha": (PISTOLA, 1.18, 1.44, 1.0, -2),
    "ferrolho_abre": (CLIQUES, 2.16, 2.42, 0.92, -4), "ferrolho_fecha": (CLIQUES, 2.76, 3.08, 0.92, -2), "ferrolho_sai": (FUZIL, 0.14, 0.40, 0.92, -6), "ferrolho_encaixa": (CLIQUES, 11.39, 11.72, 0.92, -2),
    "escopeta_cartucho1": (CARTUCHO, 1.02, 1.30, 1.0, -4), "escopeta_cartucho2": (CARTUCHOS, 2.545, 2.84, 1.0, -4), "escopeta_bomba_tras": (BOMBA, 0.625, 0.828, 0.97, -2), "escopeta_bomba_frente": (BOMBA, 0.826, 1.10, 0.97, -1),
    "seco": (CLIQUES, 7.975, 8.12, 1.0, -5), "seletor": (CLIQUES2, 1.125, 1.21, 1.0, -8),
}


def abre(f, vel=1.0):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-af", f"aresample=96000,asetrate={96000 * vel},aresample={T}:filter_size=64", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).astype(float)


def grava(n, x, taxa=T):
    with wave.open(os.path.join(AQUI, n + ".wav"), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(taxa)
        w.writeframes((np.clip(x, -1, 1) * 32767).round().astype("<i2").tobytes())


if __name__ == "__main__":
    for n, (f, de, ate, vel, pico) in CORTES.items():
        x = abre(os.path.join(sys.argv[1], f), vel)
        x = x[int(de / vel * T):int(ate / vel * T)].copy()
        i, o = int(T * 0.003), min(len(x) // 3, int(T * 0.06))
        x[:i] *= np.linspace(0, 1, i)
        x[-o:] *= np.linspace(1, 0, o) ** 2
        grava(n, x * 10 ** (pico / 20) / np.abs(x).max())
        print(n, round(len(x) / T, 2), "s")
