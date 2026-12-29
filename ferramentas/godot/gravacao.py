"""Parte de imagem do gravacao.mjs (veja lá).  pinta <pasta>: apaga o nome velho e grava o novo.  guarda <pasta> <texturas>: escreve os .tx"""
import json, struct, sys
import numpy as np
from PIL import Image, ImageDraw

FINO = 160  # pontos do desenho da gravação por unidade de letra


def le(f):
    b = open(f, "rb").read()
    w, h = struct.unpack("<2I", b[:8])
    return np.frombuffer(b[8:], np.uint8).reshape(h, w, 4).copy()


def grava(f, a):
    open(f, "wb").write(struct.pack("<2I", a.shape[1], a.shape[0]) + a.tobytes())


def desenho(loops, x0, y0, W, H):
    """contornos com preenchimento par e ímpar, numa imagem em que cada unidade tem FINO pontos"""
    s = np.zeros((H, W), bool)
    for l in loops:
        im = Image.new("1", (W, H))
        ImageDraw.Draw(im).polygon([((x - x0) * FINO, (y - y0) * FINO) for x, y in l], fill=1)
        s ^= np.asarray(im)
    return s


def borra(a, r):
    """média de Gauss, por eixo"""
    n = int(3 * r) + 1
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / r) ** 2)
    k /= k.sum()
    for e in (0, 1):
        q = np.moveaxis(a, e, 0)
        p = np.concatenate([np.repeat(q[:1], n, 0), q, np.repeat(q[-1:], n, 0)])
        a = np.moveaxis(sum(p[i : i + q.shape[0]] * k[i] for i in range(2 * n + 1)), 0, e)
    return a


def engorda(m, r):
    for _ in range(r):
        q = m.copy()
        q[1:] |= m[:-1]; q[:-1] |= m[1:]; q[:, 1:] |= m[:, :-1]; q[:, :-1] |= m[:, 1:]
        m = q
    return m


def faces(tri, c, w, k):
    """os pedaços da textura que ficam onde a gravação está: triângulos ligados entre si, no plano dela"""
    P, U = tri[:, :, :3], tri[:, :, 3:5]
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
    alto = w * k
    perto = (np.abs(P[:, :, 2] - c[2]) < 3).all(1) & (np.abs(n[:, 2]) > 0.1)
    perto &= (P[:, :, 0].max(1) > c[0] - w * 0.75) & (P[:, :, 0].min(1) < c[0] + w * 0.75)
    perto &= (P[:, :, 1].max(1) > c[1] - alto) & (P[:, :, 1].min(1) < c[1] + alto)
    L = np.where(perto)[0]
    dono = {}
    pai = list(range(len(L)))

    def raiz(i):
        while pai[i] != i:
            i = pai[i]
        return i

    for i, t in enumerate(L):
        for u in U[t]:
            q = tuple((u * 8192).round().astype(int))
            if q in dono:
                pai[raiz(i)] = raiz(dono[q])
            else:
                dono[q] = i
    G = {}
    for i, t in enumerate(L):
        G.setdefault(raiz(i), []).append(t)
    return [tri[g] for g in G.values()]


def mapa(tri, lado, c, w, k):
    """para cada ponto do pedaço da textura onde a face está: onde ele cai no desenho da gravação, de 0 a 1"""
    s = np.sign(c[2])
    alto = w * k
    U = tri[:, :, 3:5] * lado - 0.5
    o = np.clip(np.floor(U.min((0, 1))).astype(int), 0, lado)
    f = np.clip(np.ceil(U.max((0, 1))).astype(int) + 1, 0, lado)
    X = np.full((f[1] - o[1], f[0] - o[0]), np.nan)
    Y = X.copy()
    for p, u in zip(tri[:, :, :3], U - o):
        a, b = np.floor(u.min(0)).astype(int), np.ceil(u.max(0)).astype(int) + 1
        a, b = np.clip(a, 0, None), np.minimum(b, X.shape[::-1])
        if (b <= a).any():
            continue
        xx, yy = np.meshgrid(np.arange(a[0], b[0]), np.arange(a[1], b[1]))
        M = np.array([u[1] - u[0], u[2] - u[0]]).T
        if abs(np.linalg.det(M)) < 1e-9:
            continue
        q = np.linalg.solve(M, np.stack([xx.ravel() - u[0][0], yy.ravel() - u[0][1]]))
        d = ((q[0] >= -1e-6) & (q[1] >= -1e-6) & (q[0] + q[1] <= 1 + 1e-6)).reshape(xx.shape)
        r = p[0][:, None] + (p[1] - p[0])[:, None] * q[0] + (p[2] - p[0])[:, None] * q[1]
        # o desenho tem o meio em c; olhando a face, a direita é x para +z e -x para -z
        ex = (r[0] - c[0]) * s / w + 0.5
        ey = (r[1] - c[1]) / alto + 0.5
        X[yy[d], xx[d]] = ex.reshape(xx.shape)[d]
        Y[yy[d], xx[d]] = ey.reshape(xx.shape)[d]
    return X, Y, np.s_[o[1] : f[1], o[0] : f[0]]


def cobre(D, X, Y, x0, y0, passo):
    """quanto do ponto da textura a letra cobre: média de 8 x 8 lugares dentro dele"""
    soma = np.zeros(X.shape)
    ok = np.isfinite(X)
    gx, gy = passo
    for i in range(8):
        for j in range(8):
            a, b = (i + 0.5) / 8 - 0.5, (j + 0.5) / 8 - 0.5
            x = ((X + a * gx[0] + b * gx[1] - x0) * FINO)[ok].astype(int)
            y = ((Y + a * gy[0] + b * gy[1] - y0) * FINO)[ok].astype(int)
            d = (x >= 0) & (y >= 0) & (x < D.shape[1]) & (y < D.shape[0])
            v = np.zeros(x.shape)
            v[d] = D[y[d], x[d]]
            soma[ok] += v / 64
    return soma


def tapa(a, some, ok):
    """preenche os pontos apagados com a média dos vizinhos da mesma face, do raio menor para o maior"""
    a = a.copy()
    bom = ok & ~some
    falta = some.copy()
    for r in (1.5, 3, 6, 12):
        p = borra(bom.astype(float), r)
        q = borra(np.where(bom[..., None], a, 0), r) / np.maximum(p, 1e-6)[..., None]
        d = falta & (p > 0.15)
        a[d] = q[d]
        falta &= ~d
    a[falta] = np.median(a[bom], 0)
    return a


def uma(a):
    dir, F = a
    id = F["id"]
    tri = np.fromfile(f"{dir}/{id}.tri", np.float32).reshape(-1, 3, 5).astype(float)
    mi, ma = np.array(F["min"]), np.array(F["max"])
    T = ma - mi
    nx = max([ma[0]] + [p[0] for l in F["nova"] for p in l])
    x0, y0 = mi - 0.3
    W, H = int((nx + 0.3 - x0) * FINO), int((ma[1] + 0.3 - y0) * FINO)
    Dv, Dn = desenho(F["velha"], x0, y0, W, H), desenho(F["nova"], x0, y0, W, H)
    # a parte que muda: a linha do nome e do calibre
    dif = np.argwhere(Dv ^ Dn)
    (la, ca), (lb, cb) = dif.min(0), dif.max(0) + 1
    so = np.zeros_like(Dv)
    so[max(0, la - FINO // 12) : lb + FINO // 12, max(0, ca - FINO // 12) : cb + FINO // 12] = True
    imgs = [le(f"{dir}/{id}_{k}.rgba") for k in range(3)]

    def lugar(face, lado):
        """quanto cada ponto da textura tem da letra velha, da nova e da linha que muda; e quais são da face"""
        X, Y, J = mapa(face, lado, F["centro"], F["w"], T[1] / T[0])
        X, Y = X * T[0] + mi[0], Y * T[1] + mi[1]
        d = [[np.diff(q, axis=e) for e in (1, 0)] for q in (X, Y)]
        if min(np.isfinite(q).sum() for p in d for q in p) < 50:
            return None
        g = [[np.nanmedian(q) for q in p] for p in d]
        r = [np.zeros((lado, lado)) for _ in range(3)] + [np.zeros((lado, lado), bool)]
        for q, v in zip(r, [cobre(D, X, Y, x0, y0, g) for D in (Dv, Dn, so)] + [np.isfinite(X)]):
            q[J] = v
        return r

    # a letra velha está mesmo ali? compara o desenho dela com o brilho da textura, em cada face possível
    lado = imgs[1].shape[0]
    v = imgs[1][..., :3].mean(2).astype(float)
    s = np.sign(F["centro"][2])
    meio = lambda q: (np.array(q) - (mi + ma) / 2) * F["w"] / T[0] * [s, 1] + F["centro"][:2]
    canto = np.sort([meio([ca / FINO + x0, la / FINO + y0]), meio([cb / FINO + x0, lb / FINO + y0])], 0)
    achei = []
    for face in faces(tri, F["centro"], F["w"], T[1] / T[0]):
        P = face[:, :, :2].reshape(-1, 2)
        if (P.min(0) > canto[1]).any() or (P.max(0) < canto[0]).any():
            continue
        c = lugar(face, lado)
        if c is None:
            continue
        z = c[2] > 0.5
        if z.sum() < 30 or c[0][z].max() < 0.3 or v[z].std() == 0:
            continue
        r = abs(np.corrcoef(v[z], c[0][z])[0, 1])
        if r > 0.6:
            achei.append((r, face))
    if not achei:
        return [], f"{id}: não achei a gravação velha; nada mudou"
    # a mesma gravação pode estar repartida em mais de um pedaço da textura
    face = np.concatenate([f for _, f in achei])
    diz = f"{id}: semelhança {' '.join('%.2f' % r for r, _ in achei)}"
    # a letra da textura é um pouco mais grossa que o desenho: engrossa as duas do tanto que mais combina
    c, gordo = lugar(face, lado), 0
    z = c[2] > 0.5
    melhor = np.corrcoef(v[z], c[0][z])[0, 1]
    Dv0, Dn0 = Dv, Dn
    for g in range(1, 9):
        Dv = engorda(Dv0, g)
        q = lugar(face, lado)
        r = np.corrcoef(v[z], q[0][z])[0, 1]
        if abs(r) <= abs(melhor):
            break
        melhor, gordo = r, g
    Dv, Dn = engorda(Dv0, gordo), engorda(Dn0, gordo)
    C = {im.shape[0]: lugar(face, im.shape[0]) for im in imgs}
    c = C[lado]
    ys, xs = np.where(c[2] > 0.5)
    diz += f" -> {abs(melhor):.2f} engrossando {gordo}, {xs.max() - xs.min() + 1} x {ys.max() - ys.min() + 1} pontos em ({xs.min()}, {ys.min()})"
    fila = []
    for k, im in enumerate(imgs):
        L = im.shape[0]
        velha, nova, zona, face = C[L]
        z = zona > 0.02
        ys, xs = np.where(z)
        q = 40
        J = np.s_[max(0, ys.min() - q) : ys.max() + q, max(0, xs.min() - q) : xs.max() + q]
        a = im[J][..., :3].astype(float)
        cv, cn, ok, z = velha[J], nova[J], face[J], z[J]
        some = engorda((cv > 0.02) & z, 2) & ok
        if F.get("resto"):  # um fim de letra numa curva do metal, fora do plano da gravação: lugar na imagem de 2048
            x, y, X, Y = [q * L // 2048 for q in F["resto"]]
            m = np.zeros(im.shape[:2], bool)
            m[y : Y + 1, x : X + 1] = True
            some, ok = some | m[J], ok | engorda(m, 4)[J]
        base = tapa(a, some, ok & ~(engorda(cv > 0.02, 2) & ~some))
        if k < 2:  # cor e brilho: a tinta que explica melhor o que estava lá
            t = z & (cv > 0.4)
            tinta = ((a[t] - base[t] * (1 - cv[t][:, None])) * cv[t][:, None]).sum(0) / (cv[t] ** 2).sum()
            if k == 1:
                diz += f", tinta {np.clip(tinta, 0, 255).round().astype(int)}, metal {np.median(base[z], 0).round().astype(int)}"
            novo = base * (1 - cn[..., None]) + np.clip(tinta, 0, 255) * cn[..., None]
        else:  # relevo: a inclinação da borda da letra, na mesma força que a velha tinha
            G = lambda c: np.stack([np.gradient(borra(c, 0.6), axis=1), np.gradient(borra(c, 0.6), axis=0)], -1)
            gv, gn = G(cv), G(cn)
            f = [(((a - base)[..., e] * gv[..., e])[z]).sum() / max(1e-6, (gv[..., e][z] ** 2).sum()) for e in (0, 1)]
            novo = base.copy()
            for e in (0, 1):
                novo[..., e] += f[e] * gn[..., e]
        muda = ((cn > 0.004) & z) | some
        # só o que muda de verdade é escrito; o resto da imagem fica igual ao original
        s = im.copy()
        s[J][muda, :3] = np.clip(novo[muda], 0, 255).round().astype(np.uint8)
        grava(f"{dir}/{id}_{k}.novo.rgba", s)
        m = np.zeros(im.shape[:2], bool)
        m[J] = muda
        np.save(f"{dir}/{id}_{k}.muda.npy", np.packbits(m))
        fila.append(f"{id}_{k}")
    a, b = [i[..., :3] for i in (imgs[1], le(f"{dir}/{id}_1.novo.rgba"))]
    ys, xs = np.where(C[lado][2] > 0.5)
    J = np.s_[max(0, ys.min() - 30) : ys.max() + 30, max(0, xs.min() - 120) : xs.max() + 60]
    v = np.concatenate([a[J], b[J]], 0)
    Image.fromarray(v[:, ::-1]).resize((v.shape[1] * 3, v.shape[0] * 3), 0).save(f"{dir}/{id}_antes_depois.png")
    return fila, diz


def pinta(dir):
    from multiprocessing import Pool

    fila = []
    with Pool(4) as p:
        for f, diz in p.imap(uma, [(dir, F) for F in json.load(open(dir + "/fichas.json"))]):
            print(diz, flush=True)
            fila += f
    json.dump(fila, open(dir + "/codifica.json", "w"))


def niveis(b):
    n = struct.unpack("<I", b[40:44])[0]
    return [struct.unpack("<3Q", b[80 + 24 * i : 104 + 24 * i]) for i in range(n)]


def guarda(dir, tex):
    import zstandard as z

    def zstd(b):
        p = z.ZstdCompressionParameters.from_level(22, window_log=24, source_size=len(b))
        return z.ZstdCompressor(compression_params=p).compress(b)

    for n in json.load(open(dir + "/codifica.json")):
        novo = open(f"{dir}/{n}.ktx2", "rb").read()
        f = f"{tex}/{n}.tx"
        velho = open(f, "rb").read()
        assert novo[20:28] == velho[20:28] and novo[40:48] == velho[40:48], n
        if n.endswith("_2"):  # relevo: os blocos de 4 x 4 pontos são independentes, então só os da gravação são trocados
            w = struct.unpack("<I", velho[20:24])[0]
            m = np.unpackbits(np.load(f"{dir}/{n}.muda.npy")).reshape(w, w).astype(bool)
            L, trocou = [], 0
            for i, (A, B) in enumerate(zip(niveis(velho), niveis(novo))):
                a, b = [np.frombuffer(z.ZstdDecompressor().decompress(x[o : o + t], max_output_size=u), np.uint8).reshape(-1, 16).copy() for x, (o, t, u) in ((velho, A), (novo, B))]
                lado = max(1, w >> i)
                q = (lado + 3) // 4
                if lado >= 4:
                    p = m.reshape(q, 4 << i, q, 4 << i).any((1, 3)).ravel()
                    a[p] = b[p]
                    trocou += int(p.sum())
                L.append(a.tobytes())
            s = bytearray(velho[: min(o for o, _, _ in niveis(velho))])
            for i in reversed(range(len(L))):
                c = zstd(L[i])
                s[80 + 24 * i : 104 + 24 * i] = struct.pack("<3Q", len(s), len(c), len(L[i]))
                s += c
            novo = bytes(s)
        open(f, "wb").write(novo)
        print(f"{n}: {len(velho) // 1024} -> {len(novo) // 1024} KB" + (f", {trocou} blocos" if n.endswith("_2") else ""))


if __name__ == "__main__":
    globals()[sys.argv[1]](*sys.argv[2:])
