"""Deixa menores as texturas e os reflexos já montados em godot/dados, sem mudar o que se vê.
Texturas KTX2 com zstd: os mesmos dados, comprimidos no máximo. Reflexos: 7 dígitos binários por cor em vez de 9 (são imagens borradas) e o
arquivo comprimido de uma vez, no formato que Dados.cubo abre. Uso: python3 ferramentas/godot/aperta.py   (precisa de numpy e zstandard)"""
import glob, os, struct
from multiprocessing import Pool
import numpy as np
import zstandard as z

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../godot/dados/")


def zstd(b):
    p = z.ZstdCompressionParameters.from_level(22, window_log=24, source_size=len(b))
    return z.ZstdCompressor(compression_params=p).compress(b)


def textura(f):
    b = open(f, "rb").read()
    n, esquema = struct.unpack("<2I", b[40:48])
    if b[:4] != b"\xabKTX" or esquema != 2:
        return 0
    niveis = [struct.unpack("<3Q", b[80 + 24 * i : 104 + 24 * i]) for i in range(n)]
    novo = [zstd(z.ZstdDecompressor().decompress(b[o : o + t], max_output_size=u)) for o, t, u in niveis]
    novo = [a if len(a) < t else b[o : o + t] for a, (o, t, u) in zip(novo, niveis)]
    s = bytearray(b[: min(o for o, _, _ in niveis)])
    for i in reversed(range(n)):
        s[80 + 24 * i : 104 + 24 * i] = struct.pack("<3Q", len(s), len(novo[i]), niveis[i][2])
        s += novo[i]
    if len(s) < len(b):
        open(f, "wb").write(s)
    return len(b) - min(len(s), len(b))


def cubo(f):
    b = open(f, "rb").read()
    if b[:4] != b"GCPF":
        return 0
    _, bloco, total = struct.unpack("<3I", b[4:16])
    k = total // bloco + 1
    t = struct.unpack("<%dI" % k, b[16 : 16 + 4 * k])
    o, s = 16 + 4 * k, b""
    for x in t:
        s += z.ZstdDecompressor().decompress(b[o : o + x], max_output_size=bloco)
        o += x
    s = s[:total]
    v = np.frombuffer(s[4:], np.uint32)
    r = v & 0xF8000000
    for d in (0, 9, 18):
        m = np.minimum((((v >> d) & 511) + 2) & ~np.uint32(3), 508)
        r = r | (m << np.uint32(d))
    cru = r.astype(np.uint32).tobytes()
    c = zstd(cru)
    open(f, "wb").write(s[:4] + struct.pack("<I", len(cru)) + c)
    return len(b) - 8 - len(c)


if __name__ == "__main__":
    with Pool(4) as p:
        print("texturas: menos %d KB" % (sum(p.map(textura, sorted(glob.glob(D + "tex/*.tx")), 4)) // 1024))
        print("reflexos: menos %d KB" % (sum(p.map(cubo, sorted(glob.glob(D + "luz/reflexo_*.bin")), 4)) // 1024))
