"""A mata da ilha em versão de celular: as mesmas plantas de natureza.py, com a folhagem fotografada em cartões.
Fica uma folha de imagem só (2048²) e, para cada planta, poucos quadrados com quatro cantos próprios, que o jogo repete pelo mapa.
python folhas.py saida [ver]"""
import bpy, sys, os, math, json, struct, time
import numpy as np
from scipy.cluster.vq import kmeans2
t0 = time.time(); diz = lambda *a: print('%6.1f s' % (time.time() - t0), *a, flush=True); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import natureza as N
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); rng = np.random.default_rng(5); LADO = 2048
# ---------- a biblioteca de verdade, anotando galhos, palmas e folhas enquanto ela é feita
T, FR, LA, OBJ = [], [], [], {}; ot, ol, of, og, oo = N.tubo, N.laminas, N.fronde, N.folhao, N.objeto
def tubo(P, R, *a, **k): T.append((np.array(P, float), np.broadcast_to(np.asarray(R, float), (len(P),)).copy())); return ot(P, R, *a, **k)
def laminas(*a, **k): r = ol(*a, **k); LA.append(r[0].copy()); return r
def fronde(S, r, base, az, elev, L, idade, *a, **k): i, j = len(T), len(LA); of(S, r, base, az, elev, L, idade, *a, **k); FR.append((T[i][0], LA[j], idade, L)); del T[i:], LA[j:]
def folhao(S, r, base, az, elev, L, W, idade, *a, **k): i, j = len(T), len(S.V); og(S, r, base, az, elev, L, W, idade, *a, **k); FR.append((T[i][0], np.concatenate(S.V[j + 1:]), idade, L + (k.get('cabo', a[1] if len(a) > 1 else .35)))); del T[i:]
def objeto(nome, col, sc, ms, liso=True): OBJ[nome] = dict(col=col, T=T[:], FR=FR[:], LA=LA[:], V=sc.V, U=sc.U, C=sc.C, F=sc.F[4], M=sc.M[4]); T.clear(); FR.clear(); LA.clear(); return oo(nome, col, sc, ms, liso)
N.tubo, N.laminas, N.fronde, N.folhao, N.objeto = tubo, laminas, fronde, folhao, objeto; N.pedra = N.paredao = lambda *a, **k: None
bpy.ops.wm.read_factory_settings(use_empty=True); N.biblioteca(); M = N.mats(); diz('biblioteca')
# ---------- quadros da folha de imagem
CEL = {} # nome: V (x à direita, y para cima, z para quem olha, em metros), F, U, C, material, retângulo, pontos por metro
def cela(n, V, F, U, C, mat, r=None, dens=170): r = r or [V[:, 0].min(), V[:, 1].min(), V[:, 0].max(), V[:, 1].max()]; CEL[n] = dict(V=V, F=F, U=U, C=C, m=mat, r=r, d=dens)
def eixos(n): # direita e para cima de um cartão que olha para n
    n = nrm(np.asarray(n, float)); u = np.array([0, 0, 1.]) if abs(n[2]) < .93 else np.array([0, 1., 0]); d = nrm(np.cross(u, n)); return d, np.cross(n, d), n
def folhas_de(o): # folhas soltas de uma copa: n × (vértices da folha) × 3
    k = LA_K = o['LA'][-1].shape[1] * 3; V = o['V'][-1].reshape(-1, k, 3); C = o['C'][-1].reshape(-1, k, 4); U = o['U'][-1].reshape(-1, k, 2); F = o['F'][-1].reshape(-1, 4)[:12] - o['F'][-1].min(); return V.astype(float), U, C, F
def turma(X, K, sem): c, l = kmeans2(X, K, minit='++', seed=sem, iter=25); return l
def quadrado(c, d, u, a, b, uv, nor, extra): # quatro cantos: centro, eixos, meias medidas, uv do quadro (x0,y0,x1,y1)
    return [[c - d * a - u * b, (uv[0], uv[1])], [c + d * a - u * b, (uv[2], uv[1])], [c + d * a + u * b, (uv[2], uv[3])], [c - d * a + u * b, (uv[0], uv[3])]]
COPA = {n: o for n, o in OBJ.items() if o['col'] in ('ARVORE', 'ARBUSTO')}; PL = {}
for n, o in COPA.items():
    arv = o['col'] == 'ARVORE'; V, U, C, F = folhas_de(o); X = V.mean(1); L = np.linalg.norm(V[:, -2] - V[:, 1], axis=1).mean(); meio = np.array([0, 0, X[:, 2].mean() - .12 * np.ptp(X[:, 2])]); PL[n] = dict(X=X, L=L, meio=meio, G={})
    for lod, K, foto, dens in ((0, 26 if arv else 8, 4 if arv else 3, 185 if arv else 235), (1, 8 if arv else 3, 2, 62 if arv else 110)):
        l = turma(X, K, 3); G = []
        for k in range(K):
            m = l == k
            if m.sum() < 12: continue
            c = X[m].mean(0); G.append((c, np.nonzero(m)[0]))
        PL[n]['G'][lod] = G; ordem = sorted(range(len(G)), key=lambda i: -len(G[i][1]) / (np.prod(np.ptp(X[G[i][1]], axis=0) + .2) ** (2 / 3))); esc = ordem[:max(foto, len(G) // 2)]; esc = [esc[int(i * (len(esc) - 1) / max(1, foto - 1))] for i in range(foto)]
        for j, i in enumerate(esc):
            c, m = G[i]; h = c - meio; d, u, nn = eixos(h * [1, 1, .55] + [0, 0, .15]); W = V[m] - c; W = np.stack([W @ d, W @ u, W @ nn], -1); q = np.percentile(W[:, W.shape[1] // 2, :2], [5, 95], axis=0); r = [q[0, 0] - L * .5, q[0, 1] - L * .5, q[1, 0] + L * .5, q[1, 1] + L * .5]; Z = W.reshape(-1, 3); ok = np.repeat(((W[..., 0].min(1) > r[0]) & (W[..., 0].max(1) < r[2]) & (W[..., 1].min(1) > r[1]) & (W[..., 1].max(1) < r[3])), 1); W, Um, Cm = W[ok], U[m][ok], C[m][ok]; nf = len(W); kk = W.shape[1]
            cela(f'{n}|{lod}|{j}', W.reshape(-1, 3), (F[None] + np.arange(nf)[:, None, None] * kk).reshape(-1, 4), Um.reshape(-1, 2), Cm.reshape(-1, 4), 'folha', r, dens)
def solta(fn): # desenha uma peça sozinha com a função original e devolve a malha
    S = N.Saco(); fn(S); T.clear(); LA.clear(); FR.clear(); return np.concatenate(S.V).astype(float), np.concatenate(S.U), np.concatenate(S.C), np.concatenate(S.F[4])
PALMA, BANANA = (.05, .3, .7, 1.12), (.12, .5, .95)
for i, a in enumerate(PALMA): V, U, C, F = solta(lambda S: of(S, np.random.default_rng(40 + i), np.zeros(3), 0, 0, 2.5, a, 0, 62, curva=1e-4)); y = np.abs(V[:, 1]).max(); cela(f'palma|{i}', V, F, U, C, 'palma', [0, -y, V[:, 0].max(), y], 118)
for i, a in enumerate(BANANA): V, U, C, F = solta(lambda S: og(S, np.random.default_rng(60 + i), np.zeros(3), 0, 0, 1.6, .29, a, 0, .3, .6, 1e-4)); y = np.abs(V[:, 1]).max(); cela(f'banana|{i}', V, F, U, C, 'banana', [0, -y, V[:, 0].max(), y], 150)
for i in range(3): # folha de taioba, chapada
    L = .4; x, w = np.array([-.24, -.16, -.03, .15, .38, .62, .82, .94, 1]), np.array([.1, .42, .72, .95, .9, .64, .34, .13, .01]); V, F, U = ol(np.zeros((1, 3)), np.array([[1., 0, 0]]), np.array([[0, 0, 1.]]), [L], [L * .42], (x + .24) / 1.24, w, .1, [.05], [0.]); V = V.reshape(-1, 3); A = N.mist(N.lin('#2f5423'), N.lin('#6f9040'), np.array([.1, .35, .65][i])); cela(f'taioba|{i}', V, F, U, np.tile(np.append(A, 1), (len(V), 1)), 'banana', [0, -L * .42, L, L * .42], 230)
for i, n in enumerate(('Samambaia 1', 'Samambaia 2')): # uma fronde esticada
    o = OBJ[n]; P = o['T'][i * 3][0]; W = o['LA'][i * 3]; l = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); s = np.linspace(0, 1, len(P)); Tn = nrm(np.gradient(P, axis=0)); b = nrm(np.cross(Tn, [0, 0, 1.])); c = np.cross(b, Tn); uu = np.tile(np.linspace(.1, .98, 24), 2); I = lambda A: np.stack([np.interp(uu, s, A[:, j]) for j in range(3)], 1)[:, None, None]; D = W - I(P); V = np.stack([uu[:, None, None] * l + (D * I(Tn)).sum(-1), (D * I(b)).sum(-1), (D * I(c)).sum(-1)], -1).reshape(-1, 3); F = (N.grade(5, 3)[None] + (np.arange(48) * 15)[:, None, None]).reshape(-1, 4); Cc = np.tile(np.append(N.mist(N.lin('#3a5a24'), N.lin('#7f9a45'), np.array(.3 + .2 * i)), 1), (len(V), 1)); y = np.abs(V[:, 1]).max(); cela(f'fronde|{i}', V, F, np.zeros((len(V), 2)), Cc, 'capim', [0, -y, V[:, 0].max(), y], 300)
def touceiras(nomes, xs): # touceiras lado a lado, vistas de frente
    Vs, Cs, Fs, k = [], [], [], 0
    for nome, x in zip(nomes, xs): o = OBJ[nome]; V = o['V'][0].astype(float); a = rng.uniform(0, 6.28); V = np.stack([V[:, 0] * math.cos(a) - V[:, 1] * math.sin(a) + x, V[:, 2], V[:, 0] * math.sin(a) + V[:, 1] * math.cos(a) + rng.uniform(-.1, .1)], 1); Vs.append(V); Cs.append(o['C'][0]); Fs.append(o['F'][0] + k); k += len(V)
    return np.concatenate(Vs), np.concatenate(Fs), np.zeros((k, 2)), np.concatenate(Cs)
for i in range(3): V, F, U, C = touceiras([f'Capim {rng.choice([1, 2, 3, 6], p=[.3, .3, .2, .2])}' for _ in range(9)], np.linspace(-.42, .42, 9) + rng.normal(0, .03, 9)); cela(f'capim|{i}', V, F, U, C, 'capim', [-.55, -.02, .55, .42], 270)
for i, q in enumerate((4, 5)): V, F, U, C = touceiras([f'Capim {q}'] * 2, [-.15, .15]); cela(f'alto|{i}', V, F, U, C, 'capim', [-.95, -.02, .95, .92], 150)
def chapa(l, a, u, mat, nome): x, y = np.meshgrid(np.linspace(0, l, 2), np.linspace(0, a, 2)); cela(nome, np.stack([x, y, 0 * x], -1).reshape(-1, 3), np.array([[0, 1, 3, 2]]), np.stack([x / l * u, y], -1).reshape(-1, 2), np.ones((4, 4)), mat, None, 105)
chapa(1., 3., 3, 'galho', 'galho'); chapa(.9, 4.5, 2, 'tronco', 'tronco')
# ---------- arruma na folha, da mais alta para a mais baixa
def arruma(k): # linha do horizonte
    sky = [[0, 0, LADO]]
    for n in sorted(CEL, key=lambda n: -(CEL[n]['r'][3] - CEL[n]['r'][1]) * CEL[n]['d']):
        c = CEL[n]; w, h = (int(math.ceil((c['r'][i + 2] - c['r'][i]) * c['d'] * k)) + 8 for i in (0, 1)); melhor = None
        for i in range(len(sky)):
            x = sky[i][0]
            if x + w > LADO: break
            y, r, j = 0, w, i
            while r > 0: y = max(y, sky[j][1]); r -= sky[j][2]; j += 1
            if melhor is None or y < melhor[0]: melhor = (y, i, x)
        y, i, x = melhor
        if y + h > LADO: return False
        c['px'] = (x + 4, y + 4, w - 8, h - 8); r, j = w, i
        while r > 0:
            if sky[j][2] <= r: r -= sky[j][2]; del sky[j]
            else: sky[j][0] += r; sky[j][2] -= r; r = 0
        sky.insert(i, [x, y + h, w])
    return True
k = 1.6
while not arruma(k): k *= .985
UV = {n: (c['px'][0] / LADO, (c['px'][1] + c['px'][3]) / LADO, (c['px'][0] + c['px'][2]) / LADO, c['px'][1] / LADO) for n, c in CEL.items()}; diz(len(CEL), 'quadros, escala', round(k, 2), {n: c['px'][2:] for n, c in CEL.items() if n.endswith('0')})
# ---------- as plantas leves: lista de quadrados; cada canto tem posição, normal, uv, brilho próprio (sombra de dentro da copa), balanço do vento e a turma de luz
PROT = {}; g_ = lambda p: (p[0], p[2], -p[1]) # eixos do Blender → do jogo
class Planta:
    def __init__(s): s.q, s.luz = [], []
    def turma(s, c, n): s.luz.append((*g_(c), *g_(nrm(np.asarray(n, float))))); return len(s.luz) - 1
    def quad(s, P, uv, nor, ao, vento, t):
        for i in range(4): s.q.append([*g_(P[i]), *g_(nrm(nor[i])), *uv[i], ao[i], vento[i], t])
def canto(n, x, y): a = UV[n]; return (a[0] + (a[2] - a[0]) * x, a[1] + (a[3] - a[1]) * y)
def galhos(p, o, mat, minimo, maxq, lados=6, comp=3.):
    L = sorted([(P, R) for P, R in o['T'] if R[0] > minimo], key=lambda q: -q[1][0]); usados = 0
    for i, (P, R) in enumerate(L):
        l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); k = np.nonzero(R > minimo * .55)[0].max(initial=1) + 1; P, R, l = P[:k], R[:k], l[:k]; ns = max(1, min(4 if i == 0 else 2, int(l[-1] / .7))); s = np.linspace(0, l[-1], ns + 1); Q = np.stack([np.interp(s, l, P[:, j]) for j in range(3)], 1); r = np.interp(s, l, R); nl = lados if i == 0 else 4
        if usados + ns * nl > maxq: break
        usados += ns * nl; Tn, Nn, B = N.quadros(Q); a = np.arange(nl + 1) / nl * math.tau; D = Nn[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]; V = Q[:, None] + D * r[:, None, None] * (1.08 if nl == 4 else 1.03); u0 = (i * .37) % .5; lu = min(.5, max(.2, r[0] * 6.28)) if i else 1; u0 = u0 if i else 0
        for z in range(ns):
            t = p.turma((Q[z] + Q[z + 1]) / 2 + D[z, 0] * r[z] * 1.5, D[z, 0])
            for c in range(nl): p.quad([V[z, c], V[z, c + 1], V[z + 1, c + 1], V[z + 1, c]], [canto(mat, u0 + lu * (c / nl), min(1, s[z] / comp)), canto(mat, u0 + lu * ((c + 1) / nl), min(1, s[z] / comp)), canto(mat, u0 + lu * ((c + 1) / nl), min(1, s[z + 1] / comp)), canto(mat, u0 + lu * (c / nl), min(1, s[z + 1] / comp))], [D[z, c], D[z, c + 1], D[z + 1, c + 1], D[z + 1, c]], [.8] * 4, [0] * 4, t)
def copa(n, o, lod):
    d = PL[n]; arv = o['col'] == 'ARVORE'; X, L, meio = d['X'], d['L'], d['meio']; p = Planta(); r = np.random.default_rng(len(n) * 7 + lod); fotos = 2 if lod else (4 if arv else 3); alt = X[:, 2].max(); raio = np.percentile(np.linalg.norm((X - meio), axis=1), 90)
    if arv: galhos(p, o, 'galho', .05 if not lod else .09, 40 if not lod else 8, 6 if not lod else 4)
    for i, (c, m) in enumerate(d['G'][lod]):
        h = c - meio; t = p.turma(c + nrm(h) * .12, h + [0, 0, .35 * raio]); W = X[m] - c; j = f'{n}|{lod}|{i % fotos}'; cantos = [canto(j, 0, 0), canto(j, 1, 0), canto(j, 1, 1), canto(j, 0, 1)]
        if r.random() < .5: cantos = [cantos[1], cantos[0], cantos[3], cantos[2]]
        rad = nrm(h * [1, 1, .55] + [0, 0, .15] + r.normal(0, .12, 3)); tan = nrm(np.cross([0, 0, 1.], rad + [1e-3, 0, 0]) + r.normal(0, .15, 3))
        for z, nn in enumerate((rad, tan)):
            dd, u, nn = eixos(nn); a, b = (np.percentile(np.abs(W @ e), 93) + L * (.55 if arv else .5) for e in (dd, u)); a, b = max(a, .62 * b), max(b, .62 * a); P = [c - dd * a - u * b, c + dd * a - u * b, c + dd * a + u * b, c - dd * a + u * b]
            if lod == 0 and arv: P = [q + rad * (-.12 * a) * (1 if z == 0 else 0) for q in P]
            nor = [nrm(q - meio) * 1. + [0, 0, .25] + nrm(q - c) * .35 for q in P]; ao = [float(np.clip(.42 + .58 * np.linalg.norm(q - meio) / raio * (.75 + .25 * (q[2] - meio[2]) / max(.1, alt - meio[2])), .35, 1)) for q in P]; p.quad(P, cantos, nor, ao, [float(np.clip(q[2] / alt, 0, 1)) for q in P], t)
    return p
def tira(p, P, dirs, W, cel, segs, alto, meio, ao0=.55): # folha comprida que acompanha a nervura: dirs(s) devolve os rumos da esquerda e da direita
    l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); s = np.linspace(0, 1, segs + 1); Q = np.stack([np.interp(s * l[-1], l, P[:, j]) for j in range(3)], 1); E = [Q + d * W for d in dirs(s)]; t = p.turma(Q[len(Q) // 2] + [0, 0, .06], [0, 0, 1.]); v = [float(np.clip(.25 + .75 * x, 0, 1)) for x in s]; a = [float(ao0 + (1 - ao0) * min(1, x * 1.6)) for x in s]
    for i in range(segs):
        Tn = Q[i + 1] - Q[i]
        for lado, y in ((0, 1.), (1, 0.)):
            n0 = nrm(np.cross(Tn, E[0][i] - E[1][i])); n0 = n0 if n0[2] > -.2 else -n0; e = E[lado]; nl = [nrm(n0 + .6 * nrm(x) * (1 if q else 0) + [0, 0, .3]) for q, x in ((0, e[i]), (1, e[i] - Q[i]), (1, e[i + 1] - Q[i + 1]), (0, e[i]))]; p.quad([Q[i], e[i], e[i + 1], Q[i + 1]], [canto(cel, s[i], .5), canto(cel, s[i], y), canto(cel, s[i + 1], y), canto(cel, s[i + 1], .5)], nl, [a[i], a[i], a[i + 1], a[i + 1]], [v[i], v[i], v[i + 1], v[i + 1]], t)
def rumos(P, V, corte): # para que lado caem os folíolos de cada trecho, medido na planta de verdade
    s = np.linspace(0, 1, len(P)); Tn = nrm(np.gradient(P, axis=0)); la = nrm(np.cross(Tn, [0, 0, 1.]) + 1e-6); d, i = N.cKDTree(P).query(V); k = d > np.percentile(d, corte); O = V[k] - P[i[k]]; ii = i[k]; O = O - Tn[ii] * (O * Tn[ii]).sum(1, keepdims=True); sg = np.sign((O * la[ii]).sum(1))
    def f(q):
        R = []
        for g in (1, -1):
            r = []
            for x in q: w = np.exp(-((ii / (len(P) - 1) - np.clip(x, .15, .85)) / .16) ** 2) * (sg == g); m = (nrm(O) * w[:, None]).sum(0) if w.sum() > 1e-6 else g * la[int(x * (len(P) - 1))]; r.append(nrm(m))
            R.append(np.array(r))
        return R
    return f
for n, o in OBJ.items():
    c = o['col']
    if c in ('ARVORE', 'ARBUSTO'): PROT[n] = [copa(n, o, 0), copa(n, o, 1)]
    elif c == 'PALMEIRA':
        PROT[n] = []
        for lod in (0, 1):
            p = Planta(); galhos(p, dict(T=[o['T'][0]]), 'tronco', .02, 40, 7 if not lod else 4, 4.5)
            for P, V, a, L in o['FR']: i = int(np.argmin([abs(a - q) for q in PALMA])); r = CEL[f'palma|{i}']['r']; tira(p, P, rumos(P, V.reshape(-1, 3), 70), r[3] * L / 2.5, f'palma|{i}', 4 if not lod else 2, 1, None)
            PROT[n].append(p)
    elif c == 'BANANEIRA':
        PROT[n] = []
        for lod in (0, 1):
            p = Planta()
            for P, R in o['T']: galhos(p, dict(T=[(P, R * 1.05)]), 'tronco', .02, 12, 5 if not lod else 4, 4.5)
            for P, V, a, L in o['FR']: i = int(np.argmin([abs(a - q) for q in BANANA])); r = CEL[f'banana|{i}']['r']; tira(p, P, rumos(P, V, 60), r[3] * L / 1.9, f'banana|{i}', 4 if not lod else 2, 1, None)
            PROT[n].append(p)
    elif n.startswith('Taioba'):
        p = Planta(); k = 0
        for W in o['LA']: b = W[0]; ini, fim = b[0, 1], b[-1, 1]; me_ = b[3, 1]; la = nrm(b[3, 2] - b[3, 0]); L = np.linalg.norm(b[1:, 1] - b[:-1, 1], axis=1).sum(); w = la * L * .42; cel = f'taioba|{k % 3}'; k += 1; t = p.turma(me_ + [0, 0, .04], [0, 0, 1.]); up = nrm(np.cross(fim - ini, la)); up = up if up[2] > 0 else -up; q5 = b[4, 1]; [p.quad([A - w, A + w, B + w, B - w], [canto(cel, x0, 0), canto(cel, x0, 1), canto(cel, x1, 1), canto(cel, x1, 0)], [up + [0, 0, .4]] * 4, [.75, .75, 1, 1], [.5, .5, .7, .7], t) for A, B, x0, x1 in ((ini, q5, 0, .5), (q5, fim, .5, 1))]
        PROT[n] = [p]
    elif n.startswith('Samambaia'):
        p = Planta(); i = int(n[-1]) - 1; r = CEL[f'fronde|{i}']['r']
        for (P, _), W in zip(o['T'], o['LA']): L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); Tn = nrm(np.gradient(P, axis=0)); la = nrm(np.cross(Tn, [0, 0, 1.])); E = r[3] * L / r[2]; t = p.turma(P[len(P) // 2] + [0, 0, .03], [0, 0, 1.]); s = np.linspace(0, len(P) - 1, 4).astype(int); [p.quad([P[a] - la[a] * E, P[a] + la[a] * E, P[b] + la[b] * E, P[b] - la[b] * E], [canto(f'fronde|{i}', a / (len(P) - 1), 0), canto(f'fronde|{i}', a / (len(P) - 1), 1), canto(f'fronde|{i}', b / (len(P) - 1), 1), canto(f'fronde|{i}', b / (len(P) - 1), 0)], [np.cross(la[a], Tn[a]) + [0, 0, .5]] * 2 + [np.cross(la[b], Tn[b]) + [0, 0, .5]] * 2, [.6 if not a else .9] * 2 + [1, 1], [a / 40] * 2 + [b / 40] * 2, t) for a, b in zip(s[:-1], s[1:])]
        PROT[n] = [p]
J = {}; f = open(OUT + '/folhas.bin', 'wb')
for n, L in PROT.items():
    J[n] = []
    for p in L: a = np.array(p.q, np.float32); l = np.array(p.luz, np.float32); J[n].append([f.tell(), len(a) // 4, len(l)]); f.write(a.tobytes()); f.write(l.tobytes())
json.dump(dict(plantas=J, quadros={n: [*UV[n], *[round(float(x), 4) for x in CEL[n]['r']]] for n in CEL}), open(OUT + '/folhas.json', 'w')); diz({n: [q[1:] for q in L] for n, L in J.items()})
# ---------- a fotografia: todos os quadros de uma vez, só a cor com a sombra de dentro do cacho
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene; U1 = 100.
for k_, m in M.items():
    nt = m.node_tree; Nn, Lk = nt.nodes, nt.links; P = next((q for q in Nn if q.type == 'BSDF_PRINCIPLED'), None)
    if not P: continue
    ao = Nn.new('ShaderNodeAmbientOcclusion'); ao.samples = 6; ao.inputs['Distance'].default_value = .55; mx = Nn.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; i = P.inputs['Base Color']; Lk.new(i.links[0].from_socket, mx.inputs[6]); mr = Nn.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .15; mr.inputs[2].default_value = .85; mr.inputs[3].default_value = .4 if k_ in ('folha', 'palma', 'banana', 'capim') else 1; mr.inputs[4].default_value = 1.12 if k_ in ('folha', 'palma', 'banana', 'capim') else 1; Lk.new(ao.outputs[1], mr.inputs[0]); Lk.new(mr.outputs[0], mx.inputs[7]); e = Nn.new('ShaderNodeEmission'); Lk.new(mx.outputs[2], e.inputs[0]); Lk.new(e.outputs[0], next(q for q in Nn if q.type == 'OUTPUT_MATERIAL').inputs[0])
for n, c in CEL.items():
    S = N.Saco(); x, y, w, h = c['px']; e = w / (c['r'][2] - c['r'][0]) / U1; V = (c['V'] - [c['r'][0], c['r'][1], 0]) * e + [x / U1, (LADO - y - h) / U1, 0]; S.poe(V, c['F'], c['U'], c['C'], 0); me = S.malha(n, [M[c['m']]]); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o)
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = 20; cy.use_denoising = False; cy.use_adaptive_sampling = False; cy.max_bounces = 0; sc.render.film_transparent = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('FIOS', '4')); cy.pixel_filter_type = 'BLACKMAN_HARRIS'; cy.filter_width = 1.1
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = LADO / U1; co.location = (LADO / U1 / 2, LADO / U1 / 2, 60); cam.clip_end = 200; sc.render.resolution_x = sc.render.resolution_y = LADO; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'; sc.render.filepath = OUT + '/folhas.exr'; bpy.ops.render.render(write_still=True); diz('fotografado')
im = bpy.data.images.load(OUT + '/folhas.exr'); a = np.empty(LADO * LADO * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(LADO, LADO, 4)[::-1]; al = a[..., 3]; cor = a[..., :3] / np.maximum(al, 1e-4)[..., None]
from scipy import ndimage as ndi # a cor escorre para fora do recorte: a borda não fica escura quando a imagem diminui
i = ndi.distance_transform_edt(al < .3, return_distances=False, return_indices=True); cor = cor[i[0], i[1]]; b = ndi.gaussian_filter(cor, (6, 6, 0)); d = ndi.distance_transform_edt(al < .3); cor = np.where((d > 5)[..., None], b, cor)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055); q = np.clip(np.round(np.concatenate([srgb(np.clip(cor, 0, 1)), al[..., None]], 2) * 255), 0, 255).astype(np.uint8); open(OUT + '/folhas.rgba', 'wb').write(struct.pack('<II', LADO, LADO) + q.tobytes()); diz('pronto', 'cobertura', round(float((al > .5).mean()), 3))
from PIL import Image; f = q[..., 3:] / 255; Image.fromarray((q[..., :3] * f + 90 * (1 - f)).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(OUT + '/folhas.jpg', quality=88)
