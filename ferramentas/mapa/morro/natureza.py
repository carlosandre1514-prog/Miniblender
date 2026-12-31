"""Plantas e pedras do morro, modeladas de verdade: cada folhinha da palmeira, cada folha da árvore, cada fenda da rocha.

    python natureza.py saida.blend            monta a biblioteca (coleções PALMEIRA, ARVORE, ARBUSTO, BANANEIRA, FOLHAGEM, CAPIM, PEDRA, PAREDAO)

Tudo sai de conta (nenhuma foto, nenhum modelo de fora). Medidas em metros, Z para cima.
"""
import bpy, math, sys, time
import numpy as np
from scipy.spatial import cKDTree

TAU = 2 * math.pi
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
lin = lambda h: np.array([(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))])
mist = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x) - a) / (b - a), 0, 1))


class Ruido:
    """ruído de gradiente em 3D, para milhares de pontos de uma vez"""
    def __init__(s, seed):
        r = np.random.default_rng(seed); s.p = np.concatenate([r.permutation(256)] * 3); s.g = nrm(r.normal(size=(256, 3)))

    def __call__(s, P):
        P = np.asarray(P, float); i = np.floor(P).astype(np.int64); f = P - i; i &= 255; u = f * f * f * (f * (f * 6 - 15) + 10); o = np.zeros(len(P))
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    g = s.g[s.p[s.p[s.p[i[:, 0] + a] + i[:, 1] + b] + i[:, 2] + c]]; w = (u[:, 0] if a else 1 - u[:, 0]) * (u[:, 1] if b else 1 - u[:, 1]) * (u[:, 2] if c else 1 - u[:, 2])
                    o += w * (g * (f - np.array([a, b, c]))).sum(1)
        return o * 1.6

    def fbm(s, P, n=4, k=2.03, g=.5):
        o = 0; a = 1; P = np.asarray(P, float)
        for i in range(n): o = o + a * s(P + i * 17.3); P = P * k; a *= g
        return o


class Saco:
    """junta pedaços de malha: vértices, faces (3 ou 4 lados), uv, cor e material"""
    def __init__(s): s.V, s.U, s.C, s.F, s.M, s.n = [], [], [], {3: [], 4: []}, {3: [], 4: []}, 0

    def poe(s, V, F, U=None, C=None, m=0):
        V = np.asarray(V, np.float32).reshape(-1, 3); F = np.asarray(F, np.int64); k = F.shape[-1]; F = F.reshape(-1, k)
        s.V.append(V); s.U.append(np.zeros((len(V), 2), np.float32) if U is None else np.asarray(U, np.float32).reshape(-1, 2))
        C = np.ones((len(V), 3)) if C is None else np.asarray(C, float); C = np.broadcast_to(C, (len(V), C.shape[-1])); s.C.append(np.concatenate([C, np.ones((len(V), 1))], 1)[:, :4].astype(np.float32))
        s.F[k].append(F + s.n); s.M[k].append(np.full(len(F), m, np.int32)); s.n += len(V)

    def malha(s, nome, mats, liso=True):
        me = bpy.data.meshes.new(nome); V, U, C = (np.concatenate(x) for x in (s.V, s.U, s.C)); L, T, M = [], [], []
        for k in (4, 3):
            if s.F[k]: F = np.concatenate(s.F[k]); L.append(F.ravel()); T.append(np.full(len(F), k, np.int32)); M.append(np.concatenate(s.M[k]))
        L, T, M = np.concatenate(L).astype(np.int32), np.concatenate(T), np.concatenate(M); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(len(L)); me.loops.foreach_set('vertex_index', L); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.concatenate([[0], np.cumsum(T)[:-1]]).astype(np.int32))
        me.polygons.foreach_set('material_index', M); me.polygons.foreach_set('use_smooth', np.full(len(T), liso)); me.uv_layers.new(name='UVMap').data.foreach_set('uv', U[L].ravel()); a = me.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.ravel())
        for m in mats: me.materials.append(m)
        me.update(); me.validate(); return me


def grade(n, k, fecha=False):
    """faces de uma grade n × k (linhas × colunas)"""
    i, j = np.meshgrid(np.arange(n - 1), np.arange(k if fecha else k - 1), indexing='ij'); j2 = (j + 1) % k
    return np.stack([i * k + j, i * k + j2, (i + 1) * k + j2, (i + 1) * k + j], -1).reshape(-1, 4)


def quadros(P):
    """referenciais que acompanham uma curva sem torcer"""
    T = np.gradient(P, axis=0); T = nrm(T); a = np.array([1., 0, 0]) if abs(T[0][0]) < .8 else np.array([0, 1., 0]); N = [nrm(a - T[0] * (a @ T[0]))]
    for i in range(1, len(P)): n = N[-1] - T[i] * (N[-1] @ T[i]); N.append(nrm(n))
    N = np.array(N); return T, N, np.cross(T, N)


def tubo(P, R, lados=8, ponta=True, ond=None):
    P = np.asarray(P, float); n = len(P); R = np.broadcast_to(np.asarray(R, float), (n,)); T, N, B = quadros(P); a = np.arange(lados + 1) / lados * TAU; r = R[:, None] * (1 if ond is None else ond(np.arange(n), a[None]))
    V = P[:, None] + (N[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]) * r[..., None]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    U = np.stack(np.broadcast_arrays(a[None] / TAU * max(1, round(TAU * R.max() / .35)), L[:, None]), -1); return V.reshape(-1, 3), grade(n, lados + 1)[:, ::-1], U.reshape(-1, 2)


def laminas(p, d, n, L, W, s, w, dobra=.25, cai=0., torce=0., onda=0., rng=None):
    """N folhas de uma vez. p: base, d: rumo da nervura, n: lado de cima; s: posições 0..1 ao longo; w: meia-largura relativa em cada s.
    devolve vértices (N, len(s), 3, 3), faces e uv"""
    N = len(p); s = np.asarray(s, float); w = np.asarray(w, float); k = len(s); d = nrm(d); n = nrm(n - d * (n * d).sum(1, keepdims=True)); b = np.cross(d, n); L, W, cai, torce = (np.broadcast_to(np.asarray(x, float), (N,)) for x in (L, W, cai, torce))
    # curva da nervura: vai caindo com o próprio peso
    ds = np.diff(s, prepend=0.); g = np.array([0, 0, -1.]); D = np.repeat(d[:, None], k, 1) + g * (cai[:, None] * s[None] ** 1.35)[..., None]; D = nrm(D); C = p[:, None] + np.cumsum(D * (ds[None] * L[:, None])[..., None], 1)
    Nn = nrm(n[:, None] - D * (n[:, None] * D).sum(-1, keepdims=True)); Bn = np.cross(D, Nn); t = torce[:, None] * s[None]; Bq = Bn * np.cos(t)[..., None] + Nn * np.sin(t)[..., None]; Nq = np.cross(Bq, D)
    o = np.zeros((N, k)) if rng is None or not onda else onda * W[:, None] * np.sin(s[None] * rng.uniform(5, 13, (N, 1)) + rng.uniform(0, TAU, (N, 1))) * np.sin(np.pi * s)[None]
    H = (W[:, None] * w[None])[..., None]; V = np.stack([C - Bq * H + Nq * (H * dobra + o[..., None]), C, C + Bq * H + Nq * (H * dobra - o[..., None])], 2)
    F = (grade(k, 3)[None] + (np.arange(N) * k * 3)[:, None, None]).reshape(-1, 4); U = np.broadcast_to(np.stack([np.stack([np.full(k, 0.), s], -1), np.stack([np.full(k, .5), s], -1), np.stack([np.full(k, 1.), s], -1)], 1)[None], (N, k, 3, 2))
    return V, F, U


# ------------------------------------------------------------------ materiais
def nos(nome):
    m = bpy.data.materials.new(nome); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial')
    def N(tipo, en=None, **k):
        q = t.nodes.new('ShaderNode' + tipo)
        for a, v in k.items(): setattr(q, a, v)
        for a, v in (en or {}).items():
            e = q.inputs[a]
            if isinstance(v, bpy.types.NodeSocket): t.links.new(v, e)
            else: e.default_value = v
        return q
    return m, t, N, o


def rampa(N, f, P, inter='LINEAR'):
    q = N('ValToRGB', {0: f}); e = q.color_ramp.elements; q.color_ramp.interpolation = inter
    while len(e) < len(P): e.new(.5)
    for x, (p, c) in zip(e, P): x.position = p; x.color = tuple(c) + (1,) if len(c) == 3 else c
    return q.outputs[0]


def conta(N, op, a, b=0., c=None, prende=False):
    q = N('Math', operation=op, use_clamp=prende)
    for i, v in enumerate((a, b) if c is None else (a, b, c)):
        if isinstance(v, bpy.types.NodeSocket): q.id_data.links.new(v, q.inputs[i])
        else: q.inputs[i].default_value = v
    return q.outputs[0]


def mistura(N, f, a, b, modo='MIX'):
    q = N('Mix', data_type='RGBA', blend_type=modo); L = q.id_data.links
    for i, v in ((0, f), (6, a), (7, b)):
        if isinstance(v, bpy.types.NodeSocket): L.new(v, q.inputs[i])
        else: q.inputs[i].default_value = v if i == 0 else (tuple(v) + (1,) if len(v) == 3 else v)
    return q.outputs[2]


def mat_folha(nome, nervura=14, veio=.35, brilho=.42, passa=.34, sat=1.0, var=.12):
    """folha: cor de cada uma vem da malha, nervuras pela uv, luz atravessando"""
    m, t, N, o = nos(nome); c = N('VertexColor', layer_name='cor').outputs[0]; uv = N('UVMap').outputs[0]; s = N('SeparateXYZ', {0: uv}); x = conta(N, 'ABSOLUTE', conta(N, 'SUBTRACT', s.outputs[0], .5)); y = s.outputs[1]
    meio = conta(N, 'SUBTRACT', 1., conta(N, 'MULTIPLY', x, 26.), prende=True); lat = conta(N, 'PINGPONG', conta(N, 'SUBTRACT', conta(N, 'MULTIPLY', y, nervura), conta(N, 'MULTIPLY', x, nervura * .55)), .5); vl = conta(N, 'SUBTRACT', 1., conta(N, 'MULTIPLY', lat, 9.), prende=True); v = conta(N, 'MAXIMUM', meio, conta(N, 'MULTIPLY', vl, .55))
    r = N('ObjectInfo').outputs[5]; hs = N('HueSaturation', {'Hue': conta(N, 'ADD', .5, conta(N, 'MULTIPLY', conta(N, 'SUBTRACT', r, .5), var * .32)), 'Saturation': sat, 'Value': conta(N, 'ADD', 1. - var, conta(N, 'MULTIPLY', r, var * 2)), 'Color': c}).outputs[0]
    man = N('TexNoise', {'Vector': N('TexCoord').outputs[3], 'Scale': 5., 'Detail': 3.}).outputs[0]; cor = mistura(N, conta(N, 'MULTIPLY', conta(N, 'SUBTRACT', man, .5), 1.1, prende=True), hs, mistura(N, 1., hs, (.55, .5, .4), 'MULTIPLY')); cor = mistura(N, conta(N, 'MULTIPLY', v, veio), cor, mistura(N, 1., cor, (1.9, 1.8, 1.45), 'MULTIPLY'))
    bp = N('Bump', {'Strength': .35, 'Distance': .004, 'Height': conta(N, 'MULTIPLY', v, -1.)}).outputs[0]; p = N('BsdfPrincipled', {'Base Color': cor, 'Roughness': brilho, 'Specular IOR Level': .38, 'Normal': bp}); tr = N('BsdfTranslucent', {'Color': mistura(N, 1., cor, (1.35, 1.5, .55), 'MULTIPLY'), 'Normal': bp}); t.links.new(N('MixShader', {0: passa, 1: p.outputs[0], 2: tr.outputs[0]}).outputs[0], o.inputs[0]); return m


def mat_casca(nome, a, b, esc=(9, 9, 2.4), aneis=0., alt=.02):
    """casca: rachas ao comprido (árvore) ou anéis das folhas que caíram (palmeira)"""
    m, t, N, o = nos(nome); uv = N('UVMap').outputs[0]; s = N('SeparateXYZ', {0: uv}); P = N('TexCoord').outputs[3]; mp = N('Mapping', {0: P, 3: esc}).outputs[0]; n = N('TexNoise', {'Vector': mp, 'Scale': 1., 'Detail': 7., 'Roughness': .62, 'Distortion': .5}).outputs[0]; g = N('TexNoise', {'Vector': P, 'Scale': 3.1, 'Detail': 4.}).outputs[0]
    if aneis:
        f = conta(N, 'FRACT', conta(N, 'ADD', conta(N, 'MULTIPLY', s.outputs[1], aneis), conta(N, 'MULTIPLY', n, .5))); h = conta(N, 'ADD', conta(N, 'SUBTRACT', 1., conta(N, 'POWER', f, 5.)), conta(N, 'MULTIPLY', n, .7)); cor = mistura(N, conta(N, 'POWER', f, 6.), mistura(N, n, a, b), tuple(x * .28 for x in a))
    else: h = N('MapRange', {0: n, 1: .36, 2: .62}).outputs[0]; cor = mistura(N, h, tuple(x * .4 for x in a), mistura(N, g, a, b))
    cor = mistura(N, conta(N, 'MULTIPLY', N('MapRange', {0: g, 1: .55, 2: .75}).outputs[0], .5), cor, (.1, .115, .06)); cor = mistura(N, 1., cor, N('VertexColor', layer_name='cor').outputs[0], 'MULTIPLY')
    p = N('BsdfPrincipled', {'Base Color': cor, 'Roughness': .9, 'Specular IOR Level': .2, 'Normal': N('Bump', {'Strength': .9, 'Distance': alt, 'Height': h}).outputs[0]}); t.links.new(p.outputs[0], o.inputs[0]); return m


def mat_rocha(nome='Granito'):
    """granito velho: grão, manchas de chuva, líquen e limo no que olha para cima"""
    m, t, N, o = nos(nome); g = N('NewGeometry'); ob = N('ObjectInfo'); P = N('VectorMath', {0: N('TexCoord').outputs[3], 1: N('CombineXYZ', {0: conta(N, 'MULTIPLY', ob.outputs[5], 31.), 1: conta(N, 'MULTIPLY', ob.outputs[5], 17.)}).outputs[0]}, operation='ADD').outputs[0]; W = N('VectorMath', {0: g.outputs[0], 1: (.05, .05, .012)}, operation='MULTIPLY').outputs[0]
    no = lambda v, e, d=6., r=.6, dist=0.: N('TexNoise', {'Vector': v, 'Scale': e, 'Detail': d, 'Roughness': r, 'Distortion': dist}).outputs[0]
    gr = no(P, 1.1, 8., .68, .4); fi = no(P, 9., 6., .7); gao = N('TexVoronoi', {'Vector': P, 'Scale': 55.}).outputs[1]; chuva = no(N('Mapping', {0: g.outputs[0], 3: (1.5, 1.5, .16)}).outputs[0], 1., 5., .6)
    c = N('VertexColor', layer_name='cor'); cs = N('SeparateColor', {0: c.outputs[0]}); cav, topo = cs.outputs[0], cs.outputs[1]
    cor = rampa(N, gr, [(.28, (.1, .083, .065)), (.45, (.225, .19, .148)), (.58, (.325, .28, .222)), (.75, (.44, .39, .315))]); cor = mistura(N, .3, cor, rampa(N, fi, [(.3, (.13, .115, .1)), (.7, (.43, .4, .35))])); cor = mistura(N, .12, cor, gao, 'OVERLAY')
    cor = mistura(N, conta(N, 'MULTIPLY', N('MapRange', {0: chuva, 1: .52, 2: .7}).outputs[0], .55), cor, mistura(N, 1., cor, (.36, .35, .34), 'MULTIPLY')); cor = mistura(N, conta(N, 'MULTIPLY', N('MapRange', {0: no(P, .55, 5.), 1: .5, 2: .72}).outputs[0], .35), cor, (.34, .24, .145))
    liq = N('MapRange', {0: no(P, 4.2, 7., .72), 1: .62, 2: .7}).outputs[0]; cor = mistura(N, conta(N, 'MULTIPLY', liq, .45), cor, (.47, .48, .4)); cor = mistura(N, cav, cor, mistura(N, 1., cor, (.2, .19, .165), 'MULTIPLY'))
    nz = N('SeparateXYZ', {0: g.outputs[1]}).outputs[2]; limo = conta(N, 'MULTIPLY', N('MapRange', {0: conta(N, 'ADD', nz, conta(N, 'MULTIPLY', conta(N, 'SUBTRACT', no(P, 1.7, 6.), .5), 1.7)), 1: .62, 2: 1.05}).outputs[0], .8); cor = mistura(N, limo, cor, mistura(N, no(P, 13., 3.), (.052, .068, .02), (.125, .125, .045)))
    cor = N('HueSaturation', {'Value': conta(N, 'ADD', .86, conta(N, 'MULTIPLY', ob.outputs[5], .26)), 'Color': cor}).outputs[0]
    h = conta(N, 'ADD', conta(N, 'MULTIPLY', gr, .6), conta(N, 'ADD', conta(N, 'MULTIPLY', fi, .28), conta(N, 'MULTIPLY', no(P, 38., 4., .7), .1))); p = N('BsdfPrincipled', {'Base Color': cor, 'Roughness': .88, 'Specular IOR Level': .25, 'Normal': N('Bump', {'Strength': .75, 'Distance': .09, 'Height': h}).outputs[0]}); t.links.new(p.outputs[0], o.inputs[0]); return m


MAT = {}
def mats():
    if MAT: return MAT
    MAT.update(palma=mat_folha('Folha de palmeira', 0, .3, .36, .3, var=.1), folha=mat_folha('Folha de árvore', 13, .3, .4, .34), banana=mat_folha('Folha de bananeira', 46, .2, .34, .38), capim=mat_folha('Folha de capim', 0, .25, .5, .36, var=.16), galho=mat_casca('Casca de árvore', (.15, .12, .09), (.27, .235, .19)), tronco=mat_casca('Tronco de palmeira', (.25, .215, .17), (.37, .33, .27), (14, 14, 5), 9., .025), seco=mat_casca('Palha', (.23, .16, .085), (.36, .27, .16), (30, 30, 3)), rocha=mat_rocha()); return MAT


def objeto(nome, col, sc, ms, liso=True):
    o = bpy.data.objects.new(nome, sc.malha(nome, ms, liso)); c = bpy.data.collections.get(col) or bpy.data.collections.new(col)
    if c.name not in bpy.context.scene.collection.children: bpy.context.scene.collection.children.link(c)
    c.objects.link(o); return o


# ------------------------------------------------------------------ palmeira
def fronde(S, rng, base, az, elev, L, idade, m=0, nf=62, esc=1., curva=None):
    """uma palma: raque em arco e duas fileiras de folíolos, cada um com vinco, ponta e caimento próprios"""
    k = 26; s = np.linspace(0, 1, k); q = (1.05 + .95 * idade) * rng.uniform(.88, 1.12) if curva is None else curva; ang = elev - q * s ** 1.55; giro = az + rng.uniform(-.16, .16) * s ** 2; H = np.stack([np.cos(ang) * np.cos(giro), np.cos(ang) * np.sin(giro), np.sin(ang)], 1); P = base + np.concatenate([[np.zeros(3)], np.cumsum(H[1:] * L / (k - 1), 0)])
    T = nrm(np.gradient(P, axis=0)); lado = nrm(np.cross(T, [0, 0, 1.]) + 1e-6); cima = np.cross(lado, T); tw = rng.uniform(-.5, .5) * s; lado, cima = lado * np.cos(tw)[:, None] + cima * np.sin(tw)[:, None], cima * np.cos(tw)[:, None] - lado * np.sin(tw)[:, None]
    verde, claro, seco = lin('#46622a'), lin('#7d8a3d'), lin('#8d7244'); cr = mist(claro, verde, sm(0, .55, 1 - s) * .6); R = np.interp(s, [0, .06, .2, 1], [.042, .024, .017, .0035]) * esc; V, F, U = tubo(P, R, 6); S.poe(V, F, U, np.repeat(mist(cr, seco, np.full(k, max(0, idade - .75) * 3.2)), 7, 0), m)
    u = np.linspace(.13, .995, nf); u = np.concatenate([u + rng.normal(0, .003, nf), u + rng.normal(0, .003, nf)]).clip(.1, 1); sg = np.repeat([1., -1.], nf); vivo = rng.random(2 * nf) > .015 + .1 * max(0, idade - .6); u, sg = u[vivo], sg[vivo]; n = len(u); I = lambda A: np.stack([np.interp(u, s, A[:, i]) for i in range(3)], 1)
    p, t, b, c = I(P), nrm(I(T)), nrm(I(lado)) * sg[:, None], nrm(I(cima)); ab = np.interp(u, [.1, .35, .8, 1], [1.22, 1.02, .72, .24]) + rng.normal(0, .07, n); v = (.5 - .55 * idade) * np.interp(u, [.1, .5, 1], [1, .85, .3]) + rng.normal(0, .11, n); D = t * np.cos(ab)[:, None] + (b * np.cos(v)[:, None] + c * np.sin(v)[:, None]) * np.sin(ab)[:, None]
    Lf = L * .29 * np.interp(u, [.1, .2, .4, .65, .88, 1], [.5, .8, 1, .92, .6, .34]) * rng.uniform(.88, 1.08, n); W = .0215 * esc * np.interp(u, [.1, .4, .9, 1], [.72, 1, .8, .5]) * rng.uniform(.88, 1.12, n); x = np.array([0, .1, .3, .52, .74, .9, 1.]); wf = np.array([.35, .8, 1, .9, .62, .3, .02])
    nn = c * 1. + t * .15; V, F, U = laminas(p, D, nn, Lf, W, x, wf, .42, (.42 + 1.05 * idade) * rng.uniform(.55, 1.5, n), rng.normal(0, .42, n))
    vr = rng.uniform(.8, 1.16, (n, 1)); jov = np.clip(.35 - idade, 0, 1); A = mist(verde, claro, np.clip(rng.normal(.22 + jov * .8, .13, n), 0, 1)) * vr; sec = np.clip((idade - .72) * 3.4 + rng.normal(0, .16, n), 0, 1); A = mist(A, seco * vr, sec); pt = np.clip(rng.normal(.12 + idade * .4, .2, n), 0, 1); Cc = A[:, None] * (.82 + .3 * x)[None, :, None]; Cc = Cc + (seco * 1.05 - Cc) * (sm(.62, 1, x)[None] * pt[:, None])[..., None]; S.poe(V, F, U, np.repeat(Cc[:, :, None], 3, 2).reshape(-1, 3), m)


def palmeira(nome, seed, h=4.2, L=2.5, n=25, secas=3, inclina=.35, col='PALMEIRA'):
    rng = np.random.default_rng(seed); S = Saco(); k = 34; s = np.linspace(0, 1, k); a = rng.uniform(0, TAU); P = np.stack([np.cos(a) * inclina * h * .3 * s ** 1.7, np.sin(a) * inclina * h * .3 * s ** 1.7, h * s - .3 * (1 - s)], 1); P[:, :2] += np.cumsum(rng.normal(0, .006, (k, 2)), 0); R = np.interp(s, [0, .05, .14, .8, .93, 1], [.2, .155, .122, .098, .11, .085]) * (h / 4.2) ** .35
    ru = Ruido(seed); V, F, U = tubo(P, R, 18, ond=lambda i, t: 1 + .06 * np.sin(np.arange(k)[:, None] * 2.6 + t) + .05 * np.cos(t * 3)); S.poe(V, F, U, np.repeat(np.interp(s, [0, .5, 1], [.72, 1, .8]), 19)[:, None] * np.ones(3), 1); top = P[-1]
    # tocos das folhas velhas e a palha trançada no olho
    for i in range(26): z = i / 26; g = i * 2.39996; r = np.interp(z, [0, 1], [.1, .055]); b = top + [math.cos(g) * r, math.sin(g) * r, -.52 + z * .52]; e = b + np.array([math.cos(g) * .15, math.sin(g) * .15, .17]) * rng.uniform(.7, 1.25); V, F, U = tubo(np.array([b, (b + e) / 2 + [0, 0, -.012], e]), [.05, .034, .021], 6); S.poe(V, F, U, np.full(3, rng.uniform(.6, 1.05)), 2)
    for i in range(n): j = i / (n - 1); g = i * 2.39996 + rng.normal(0, .09); el = np.interp(j, [0, .3, .65, 1], [-.12, .42, .92, 1.42]) + rng.normal(0, .07); b = top + np.array([math.cos(g), math.sin(g), 0]) * .055 * (1 - j) + [0, 0, -.22 + .3 * j]; fronde(S, rng, b, g, el, L * np.interp(j, [0, .25, .8, 1], [.9, 1, .96, .62]) * rng.uniform(.92, 1.06), np.interp(j, [0, .2, .6, 1], [.82, .52, .25, .02]), 0)
    for i in range(secas): g = rng.uniform(0, TAU); fronde(S, rng, top + np.array([math.cos(g) * .1, math.sin(g) * .1, -.38]), g, rng.uniform(-.75, -.35), L * rng.uniform(.6, .85), 1.12, 0, 44, curva=.95)
    # cocos
    for i in range(int(rng.integers(5, 11))):
        g = rng.uniform(0, TAU); c = top + np.array([math.cos(g) * .2, math.sin(g) * .2, -.3 + rng.uniform(-.1, .08)]); a, b = np.meshgrid(np.linspace(0, math.pi, 7), np.linspace(0, TAU, 11), indexing='ij'); V = c + np.stack([np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a) * 1.2], -1).reshape(-1, 3) * .075; S.poe(V, grade(7, 11), None, lin('#6d7a35') * rng.uniform(.7, 1.2), 0)
    M = mats(); return objeto(nome, col, S, [M['palma'], M['tronco'], M['seco']])


# ------------------------------------------------------------------ árvore de copa
def esqueleto(rng, copa, base, passo=.24, di=1.7, dk=.62, na=2600, sobe=.08, casca=.55, limite=170, saia=.72):
    """galhos que crescem procurando luz: cada ponto da copa puxa o galho mais perto"""
    A = []; vol = np.array([np.prod(r) for _, r in copa]); vol = vol / vol.sum()
    for (c, r), v in zip(copa, vol): q = nrm(rng.normal(size=(max(8, int(na * v)), 3))) * (1 - (1 - casca) * rng.random((max(8, int(na * v)), 1)) ** 1.6) ** 1; A.append(np.array(c) + q * np.array(r))
    A = np.concatenate(A); A = A[A[:, 2] > max(.04, min(c[2] - r[2] * saia for c, r in copa))]; P = [np.array(q, float) for q in base]; pai = [-1] + list(range(len(base) - 1)); viva = np.ones(len(A), bool); cresc = {}
    for it in range(limite):
        X = np.array(P); d, i = cKDTree(X).query(A[viva]); ok = d < (di if it > 12 else 9.)
        if not ok.any(): break
        dv = nrm(A[viva][ok] - X[i[ok]]); soma = np.zeros_like(X); np.add.at(soma, i[ok], dv); q = np.unique(i[ok]); novo = False
        for j in q:
            v = soma[j] / max(1e-6, np.linalg.norm(soma[j])) + rng.normal(0, .16, 3) + [0, 0, sobe]; o = P[j] + v / np.linalg.norm(v) * passo; u = cresc.setdefault(j, [])
            if len(u) < 3 and all(np.linalg.norm(o - w) > passo * .45 for w in u): u.append(o); P.append(o); pai.append(j); novo = True
        d, _ = cKDTree(np.array(P)).query(A); viva &= d > dk
        if not novo or not viva.any(): break
    return np.array(P), np.array(pai)


FORMAS = {  # contorno da folha: posições e meia-largura
    'manga': ([0, .06, .22, .45, .7, .9, 1], [.04, .25, .72, 1, .78, .3, .01]), 'oval': ([0, .08, .28, .52, .76, .93, 1], [.05, .45, .92, 1, .7, .26, .01]), 'larga': ([0, .05, .2, .42, .68, .9, 1], [.08, .62, 1, .96, .66, .24, .01])}


def copa_folhas(S, rng, P, pai, r, tipo, L, W, por, cores, m=0, fino=.011, cai=.5, centro=None):
    filhos = np.bincount(pai[pai >= 0], minlength=len(P)); d = np.zeros_like(P); d[1:] = nrm(P[1:] - P[pai[1:]]); pt = np.where(filhos == 0)[0]; meio = np.where((filhos > 0) & (r < fino))[0]; I = np.concatenate([np.repeat(pt, por), np.repeat(meio, max(1, por // 3))]); n = len(I); D = d[I]
    a = np.concatenate([np.tile(np.arange(por) * 2.39996, len(pt)), rng.uniform(0, TAU, n - len(pt) * por)]) + rng.uniform(0, TAU, n) * .25; h = nrm(np.cross(D, rng.normal(size=(n, 3)))); g = np.cross(D, h); lat = h * np.cos(a)[:, None] + g * np.sin(a)[:, None]; ab = rng.uniform(.55, 1.35, n); R = nrm(D * np.cos(ab)[:, None] + lat * np.sin(ab)[:, None] + [0, 0, -.12])
    p = P[I] - D * (rng.uniform(0, .13, n))[:, None] + lat * .008; up = nrm(np.array([0, 0, 1.]) + rng.normal(0, .42, (n, 3)) + D * .25); s, w = FORMAS[tipo]; V, F, U = laminas(p, R, up, L * rng.uniform(.68, 1.18, n), W * rng.uniform(.8, 1.15, n), s, w, .2, cai * rng.uniform(.3, 1.6, n), rng.normal(0, .35, n), .12, rng)
    c0 = P.mean(0) if centro is None else np.array(centro); ex = np.linalg.norm((P[I] - c0), axis=1); ex = sm(np.quantile(ex, .1), np.quantile(ex, .8), ex); esc, med, cla, ama = (lin(c) for c in cores); A = mist(esc, med, np.clip(ex * .75 + rng.normal(0, .2, n), 0, 1)); novo = np.clip(rng.normal(.1, .3, n) * (.3 + ex), 0, 1); A = mist(A, cla, novo); vel = rng.random(n) < .012; A[vel] = ama; A = A * rng.uniform(.8, 1.2, (n, 1)); k = len(s); C = np.repeat(np.repeat(A[:, None], k, 1)[:, :, None], 3, 2); S.poe(V, F, U, C.reshape(-1, 3), m); return n


def arvore(nome, seed, h=6., larg=5.6, tronco=1.7, gross=.17, tipo='manga', L=.19, W=.034, por=11, cores=('#24351a', '#3c5626', '#6d8238', '#a08a3c'), cachos=9, passo=.26, na=2400, col='ARVORE', dk=.6, achata=.62, cai=.5, saia=.72):
    rng = np.random.default_rng(seed); S = Saco(); rc = larg / 2; H = h - tronco; zc = tronco + H * .46; copa = [((0, 0, zc), (rc * .6, rc * .6, H * .4))]
    for i in range(cachos):  # lóbulos: os de dentro sobem, os de fora caem; cada um com seu tamanho
        g = i * 2.39996 + rng.uniform(-.5, .5); f = math.sqrt((i + .6) / cachos) * rng.uniform(.62, .92); q = rc * rng.uniform(.24, .46) * (1.12 - .3 * f); z = tronco + H * (.8 - .52 * f ** 1.7 + rng.uniform(-.13, .11)); copa.append(((math.cos(g) * rc * f, math.sin(g) * rc * f, max(z, tronco + q * achata * .4)), (q, q, q * achata * rng.uniform(.8, 1.3))))
    k = max(3, int(tronco / passo) + 2); z = np.linspace(-.25, tronco, k); base = np.stack([np.cumsum(rng.normal(0, .035, k)), np.cumsum(rng.normal(0, .035, k)), z], 1); P, pai = esqueleto(rng, copa, base, passo, passo * 7, dk, na, saia=saia)
    # grossura: cada galho sustenta os que saem dele
    e = 2.35; r = np.full(len(P), .0042) ** e; f = np.bincount(pai[pai >= 0], minlength=len(P)); q = np.where(f == 0, r, 0.)
    for i in range(len(P) - 1, 0, -1): q[pai[i]] += q[i] + r[i] * .16
    r = q ** (1 / e); r = r * np.interp(r / r.max(), [0, .15, 1], [1, max(1., .4 * gross / r.max() + .6), gross / r.max()]); filhos = [[] for _ in P]
    for i in range(1, len(P)): filhos[pai[i]].append(i)
    fila = [(0, None)]
    while fila:
        i, de = fila.pop(); c = [i]
        while filhos[c[-1]]:
            f = sorted(filhos[c[-1]], key=lambda j: -r[j]); fila += [(j, c[-1]) for j in f[1:]]; c.append(f[0])
        Q = P[c]; rr = r[c]
        if de is not None: Q = np.concatenate([[P[de]], Q]); rr = np.concatenate([[min(r[de] * .75, rr[0] * 1.25)], rr])
        if len(Q) < 2: continue
        if len(Q) > 2: Q[1:-1] = Q[1:-1] * .5 + (Q[:-2] + Q[2:]) * .25
        if de is None: rr = rr * np.interp(Q[:, 2], [-.25, .0, .35, .8], [1.9, 1.5, 1.12, 1.])
        g = rr[0]; V, F, U = tubo(Q, rr, 14 if g > .08 else 8 if g > .03 else 5 if g > .012 else 3); S.poe(V, F, U, np.full(3, 1.), 1)
    n = copa_folhas(S, rng, P, pai, r, tipo, L, W, por, cores, 0, cai=cai, centro=(0, 0, zc - (h - tronco) * .15)); M = mats(); o = objeto(nome, col, S, [M['folha'], M['galho']]); print(f'{nome}: {len(P)} nós, {n} folhas, {len(o.data.polygons)} faces'); return o


def arbusto(nome, seed, h=1.3, larg=1.7, tipo='oval', L=.085, W=.027, por=8, cores=('#26371a', '#44602a', '#7c8f3f', '#a08a3c'), na=900, col='ARBUSTO', **k):
    return arvore(nome, seed, h, larg, .05, .022, tipo, L, W, por, cores, 9, .085, na, col, .115, .85, .35, 1.05)


# ------------------------------------------------------------------ bananeira, folhagens e capim
def folhao(S, rng, base, az, elev, L, W, idade, m, cabo=.35, rasga=.6, curva=1.5, cores=('#3f6a28', '#86a045', '#8f7440')):
    """folha grande: nervura grossa em arco e a lâmina rasgada pelo vento, cada tira caindo de um jeito"""
    k = 44; s = np.linspace(0, 1, k); lt = cabo + L; ang = elev - curva * np.clip((s - .12) / .88, 0, 1) ** 1.4 * (.75 + .5 * idade); H = np.stack([np.cos(ang) * math.cos(az), np.cos(ang) * math.sin(az), np.sin(ang)], 1); P = base + np.concatenate([[np.zeros(3)], np.cumsum(H[1:] * lt / (k - 1), 0)]); T = nrm(np.gradient(P, axis=0)); lado = nrm(np.cross(T, [0, 0, 1.]) + 1e-6); cima = np.cross(lado, T); verde, claro, seco = (lin(c) for c in cores)
    V, F, U = tubo(P, np.interp(s, [0, .15, 1], [.032, .019, .004]) * (L / 2), 6); S.poe(V, F, U, mist(claro, seco, np.array(idade * .5)), m); s0 = cabo / lt; x = np.linspace(s0, 1, 60); perfil = np.interp((x - s0) / (1 - s0), [0, .05, .16, .45, .75, .92, 1], [.05, .55, .88, 1, .84, .45, .02]); I = lambda A: np.stack([np.interp(x, s, A[:, i]) for i in range(3)], 1); p, t, b, c = I(P), nrm(I(T)), nrm(I(lado)), nrm(I(cima)); tom = mist(verde, claro, np.clip(np.array(rng.normal(.25, .15)), 0, 1)) * rng.uniform(.85, 1.15)
    for sg in (1, -1):
        cortes = [0]
        while cortes[-1] < 59: cortes.append(min(59, cortes[-1] + int(rng.integers(3, 15) if rng.random() < rasga else rng.integers(12, 30))))
        for i0, i1 in zip(cortes[:-1], cortes[1:]):
            j = np.arange(i0, i1 + 1); q = np.array([0, .3, .62, 1.]); dv = rng.normal(0, .12); ca = (.35 + 1.1 * idade) * rng.uniform(.4, 1.6); a = .3 - ca * q[None] ** 1.2 + dv; w = (perfil[j] * W)[:, None]; d = np.concatenate([[0], np.diff(q)]); dy = np.cumsum(np.cos(a) * d, 1) * w; dz = np.cumsum(np.sin(a) * d, 1) * w; V = p[j][:, None] + b[j][:, None] * (dy * sg)[..., None] + c[j][:, None] * dz[..., None] + t[j][:, None] * (dy * .28)[..., None]; V = V + c[j][:, None] * (np.sin(j * .8 + i0)[:, None] * q[None] * .012)[..., None]
            C = np.repeat(tom[None], len(j) * 4, 0) * rng.uniform(.9, 1.1); C = mist(C, seco, np.clip(np.tile(sm(.8, 1, q), len(j)) * (.25 + idade) + max(0, idade - .8) * 3, 0, 1)); S.poe(V, grade(len(j), 4) if sg > 0 else grade(len(j), 4)[:, ::-1], np.stack(np.broadcast_arrays(.5 + sg * q[None] * .5, x[j][:, None]), -1), C, m)


def bananeira(nome, seed, h=1.9, col='BANANEIRA'):
    rng = np.random.default_rng(seed); S = Saco(); M = mats()
    for f in range(int(rng.integers(2, 4))):
        e = 1. if not f else rng.uniform(.45, .8); o = np.array([0, 0, 0]) if not f else np.array([rng.uniform(-.5, .5), rng.uniform(-.5, .5), 0]); H = h * e; k = 9; s = np.linspace(0, 1, k); a = rng.uniform(0, TAU); P = o + np.stack([np.cos(a) * .12 * s ** 2, np.sin(a) * .12 * s ** 2, H * s - .15], 1); V, F, U = tubo(P, np.interp(s, [0, .2, 1], [.13, .1, .055]) * e ** .5, 12); S.poe(V, F, U, mist(lin('#8a7a48'), lin('#7f9145'), np.repeat(s, 13)) * np.repeat(rng.uniform(.75, 1.1, k), 13)[:, None], 0); n = int(rng.integers(7, 10))
        for i in range(n): j = i / (n - 1); folhao(S, rng, P[-1] - [0, 0, .25 * (1 - j) * e], i * 2.39996 + a, np.interp(j, [0, .5, 1], [.35, .95, 1.42]) + rng.normal(0, .08), rng.uniform(1.35, 1.85) * e, rng.uniform(.25, .32) * e, np.interp(j, [0, .3, 1], [.85, .4, .05]), 0, .3 * e)
        for i in range(2): folhao(S, rng, P[-1] - [0, 0, .35 * e], rng.uniform(0, TAU), -.5, 1.1 * e, .16 * e, 1.15, 0, .2, .9, .8)
    return objeto(nome, col, S, [M['banana']])


def taioba(nome, seed, n=11, col='FOLHAGEM', esc=1.):
    """folhagem de folha larga, em touceira"""
    rng = np.random.default_rng(seed); S = Saco(); M = mats()
    for i in range(n):
        g = i * 2.39996 + rng.normal(0, .2); h = rng.uniform(.3, .75) * esc; r = rng.uniform(.12, .4) * esc; s = np.linspace(0, 1, 6)[:, None]; P = np.concatenate([np.array([math.cos(g), math.sin(g)]) * r * s ** 1.5, h * s ** .85], 1); V, F, U = tubo(P, np.linspace(.011, .006, 6) * esc, 5); S.poe(V, F, U, lin('#6c8440'), 0); d = np.array([[math.cos(g) * .95, math.sin(g) * .95, -.35]]); L = rng.uniform(.26, .46) * esc
        for lob in (0,): x, w = np.array([-.24, -.16, -.03, .15, .38, .62, .82, .94, 1]), np.array([.1, .42, .72, .95, .9, .64, .34, .13, .01]); V, F, U = laminas(P[-1:] - nrm(d) * L * .0, d, np.array([[math.cos(g) * .4, math.sin(g) * .4, 1.]]), [L], [L * .42], (x + .24) / 1.24, w, .16, [.5], [rng.normal(0, .3)], .06, rng); A = mist(lin('#2f5423'), lin('#6f9040'), np.clip(np.array(rng.normal(.3, .25)), 0, 1)) * rng.uniform(.8, 1.2); S.poe(V, F, U, A, 0)
    return objeto(nome, col, S, [M['banana']])


def samambaia(nome, seed, n=15, L=.62, col='FOLHAGEM'):
    rng = np.random.default_rng(seed); S = Saco(); M = mats()
    for i in range(n):
        g = i * 2.39996 + rng.normal(0, .2); el = rng.uniform(.55, 1.3); l = L * rng.uniform(.65, 1.1); k = 16; s = np.linspace(0, 1, k); a = el - 1.5 * s ** 1.3; H = np.stack([np.cos(a) * math.cos(g), np.cos(a) * math.sin(g), np.sin(a)], 1); P = np.concatenate([[np.zeros(3)], np.cumsum(H[1:] * l / (k - 1), 0)]); T = nrm(np.gradient(P, axis=0)); b = nrm(np.cross(T, [0, 0, 1.])); c = np.cross(b, T); V, F, U = tubo(P, np.linspace(.004, .001, k), 3); S.poe(V, F, U, lin('#6a7a3a'), 0)
        nf = 24; u = np.tile(np.linspace(.1, .98, nf), 2); sg = np.repeat([1., -1.], nf); I = lambda A: np.stack([np.interp(u, s, A[:, j]) for j in range(3)], 1); D = I(b) * sg[:, None] + I(T) * .35 + I(c) * .12; V, F, U = laminas(I(P), D, I(c), l * .24 * np.interp(u, [.1, .25, 1], [.7, 1, .08]), l * .024 * np.interp(u, [.1, .3, 1], [.8, 1, .4]), [0, .2, .55, .85, 1], [.8, 1, .8, .45, .02], .1, rng.uniform(.2, .8, 2 * nf)); A = mist(lin('#3a5a24'), lin('#7f9a45'), np.clip(np.array(rng.normal(.35, .25)), 0, 1)) * rng.uniform(.85, 1.15); S.poe(V, F, U, A, 0)
    return objeto(nome, col, S, [M['capim']])


def capim(nome, seed, n=70, h=.5, r=.16, arco=1.1, W=.006, seco=.25, col='CAPIM', cores=('#4c6428', '#8b9447', '#a8935a')):
    """touceira: lâminas finas que abrem e tombam, umas já secas"""
    rng = np.random.default_rng(seed); S = Saco(); M = mats(); a = rng.uniform(0, TAU, n); q = np.sqrt(rng.random(n)) * r; p = np.stack([np.cos(a) * q, np.sin(a) * q, np.full(n, -.03)], 1); ab = (q / r) * rng.uniform(.25, .85, n) + rng.uniform(0, .25, n); g = a + rng.normal(0, .5, n); D = np.stack([np.cos(g) * np.sin(ab), np.sin(g) * np.sin(ab), np.cos(ab)], 1); nn = np.stack([-np.cos(g), -np.sin(g), np.full(n, .4)], 1)
    x = np.array([0, .25, .5, .75, 1]); V, F, U = laminas(p, D, nn, h * rng.uniform(.5, 1.15, n), W * rng.uniform(.7, 1.3, n), x, [.7, 1, .85, .5, .03], .5, arco * rng.uniform(.35, 1.7, n), rng.normal(0, .5, n)); vd, cl, se = (lin(c) for c in cores); A = mist(vd, cl, rng.random(n) ** 1.6); A = mist(A, se, (rng.random(n) < seco) * rng.uniform(.6, 1, n)) * rng.uniform(.8, 1.2, (n, 1)); C = A[:, None] * np.interp(x, [0, .4, 1], [.62, 1, 1.08])[None, :, None]; C = C + (se - C) * (sm(.7, 1, x)[None] * rng.uniform(0, .7, (n, 1)))[..., None]; S.poe(V, F, U, np.repeat(C[:, :, None], 3, 2).reshape(-1, 3), 0); return objeto(nome, col, S, [M['capim']])


def trepadeira(nome, seed, larg=2., cai=1.3, n=26, col='FOLHAGEM', tipo='larga', L=.085, W=.034):
    """cortina de folhas que desce do alto do muro (fica no plano y = 0, pendurada de z = 0 para baixo)"""
    rng = np.random.default_rng(seed); S = Saco(); M = mats(); p, d = [], []
    for i in range(n):
        x0 = (i + rng.random()) / n * larg - larg / 2; c = cai * rng.uniform(.3, 1.05) * (1 - .5 * abs(x0 / larg * 2) ** 2); k = 12; s = np.linspace(0, 1, k); P = np.stack([x0 + np.cumsum(rng.normal(0, .03, k)), .16 * np.sin(np.clip(s * 5, 0, 2.2)) + rng.uniform(0, .06), .12 * np.sin(np.clip(s * 8, 0, 3.14)) - c * s ** 1.15], 1); V, F, U = tubo(P, np.linspace(.006, .002, k), 3); S.poe(V, F, U, lin('#5b5a34'), 1); m = int(c / .035); u = np.linspace(0, 1, m); Q = np.stack([np.interp(u, s, P[:, j]) for j in range(3)], 1); p.append(Q); d.append(np.stack([rng.normal(0, .75, m), rng.uniform(.25, 1, m), rng.uniform(-1.1, .1, m)], 1))
    p, d = np.concatenate(p), np.concatenate(d); m = len(p); s, w = FORMAS[tipo]; V, F, U = laminas(p, d, np.array([0, 1., .7]) + rng.normal(0, .3, (m, 3)), L * rng.uniform(.6, 1.25, m), W * rng.uniform(.8, 1.2, m), s, w, .18, rng.uniform(.2, .9, m), rng.normal(0, .3, m)); A = mist(lin('#2f4a20'), lin('#7f9540'), np.clip(rng.normal(.3, .25, m), 0, 1)) * rng.uniform(.75, 1.2, (m, 1)); S.poe(V, F, U, np.repeat(A, len(s) * 3, 0), 0); return objeto(nome, col, S, [M['folha'], M['galho']])


# ------------------------------------------------------------------ pedras
def esfera(sub):
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=1.); me = bpy.data.meshes.new('_'); b.to_mesh(me); b.free(); V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); F = np.empty(len(me.polygons) * 3, np.int32); me.loops.foreach_get('vertex_index', F); bpy.data.meshes.remove(me); return V.reshape(-1, 3), F.reshape(-1, 3)


def normais(V, F):
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; n = np.cross(b - a, c - a); N = np.zeros_like(V)
    for i in range(3): np.add.at(N, F[:, i], n)
    return nrm(N)


ESF = {}
def bloco(rng, seed, tam, sub, quina=.0, lascas=11, fundo=.78, racha=(2, 5), aspero=1.):
    """granito: volume arredondado (quina 0) ou de caixa (quina 1), cortado por planos, com rachas e grão. Devolve vértices, faces e fendas"""
    if sub not in ESF: ESF[sub] = esfera(sub)
    V0, F = ESF[sub]; ru, rv = Ruido(seed), Ruido(seed + 91); T = np.array(tam, float) / 2; V = np.sign(V0) * np.abs(V0) ** (1 - .52 * quina); V = V / np.abs(V).max(0); V = V * (1 + (.17 - .08 * quina) * ru.fbm(V0 * 1.2 + seed % 7, 3))[:, None]
    for i in range(lascas):
        n = nrm(rng.normal(size=3) * [1, 1, .75 - .3 * quina]); lim = np.quantile(V @ n, rng.uniform(.84, .975)); d = V @ n - lim; V = V - n * (np.where(d > 0, d, 0) * fundo)[:, None]
    V = V * T; e = float(np.mean(T)); Q = V + .14 * e * np.stack([rv(V / e * 1.3 + o) for o in (0, 9, 23)], 1); alt = np.zeros(len(V)); fen = np.zeros(len(V))
    for i in range(int(rng.integers(*racha))): n = nrm(rng.normal(size=3) * [1, 1, .5]); d = (Q @ n - rng.uniform(-.5, .5) * e) / (.026 * e); b = np.exp(-d ** 2) * sm(-.15, .25, ru(V / e * 1.1 + i * 7)); alt -= .05 * e * b; fen = np.maximum(fen, b)
    alt += e * aspero * (.046 * ru.fbm(V / e * 2.6, 5, 2.1, .55) + .013 * rv.fbm(V / e * 11, 4)); V = V + normais(V, F) * alt[:, None]; return V, F, np.clip(fen * .85 + sm(0, -.09 * e, alt) * .35, 0, 1)


def pedra(nome, seed, tam=(2.4, 1.9, 1.7), quina=0., sub=6, col='PEDRA'):
    rng = np.random.default_rng(seed); V, F, cav = bloco(rng, seed, tam, sub, quina); N = normais(V, F); S = Saco(); S.poe(V, F, V[:, :2] / 4, np.stack([cav, np.clip(N[:, 2], 0, 1), np.zeros(len(V))], 1), 0); return objeto(nome, col, S, [mats()['rocha']])


def paredao(nome, seed, larg=4., alt=4.4, inclina=.32, sub=5, col='PAREDAO', esc=1.):
    """parede de pedra partida: poucos blocos grandes em pé, cortados pela mesma família de fendas, e lascas menores nos vãos. A frente olha para -Y e o pé fica em z = 0"""
    rng = np.random.default_rng(seed); S = Saco(); tomba = rng.choice([-1, 1]) * rng.uniform(.06, .24); pos = []; k = 0
    for n, (w0, w1), (h0, h1), prof, dist in ((max(4, round(larg * alt / 3.4)), (1.5, 2.7), (2.2, 4.3), 0., .95), (round(larg * alt / 2.2), (.8, 1.5), (1.2, 2.4), .34, .5), (round(larg * alt / 2.4), (.35, .8), (.5, 1.2), .6, .25)):
        for i in range(n):
            c = max((np.array([rng.uniform(-larg / 2, larg / 2), rng.uniform(-.1, alt)]) for _ in range(14)), key=lambda q: min([9.] + [math.hypot((q[0] - p[0]) / 1., (q[1] - p[1]) / 1.7) for p in pos])); pos.append(c); w, h = rng.uniform(w0, w1) * esc, rng.uniform(h0, h1) * esc; h = min(h, (alt - c[1]) * 2 + .9 * esc); d = rng.uniform(1.3, 2.1) * esc * (1 if prof < .1 else .8 if prof < .5 else .55); y = c[1] * inclina + rng.uniform(-.28, .3) * esc + prof * esc * .3
            V, F, cav = bloco(rng, seed * 100 + k, (w, d, h), sub if prof < .5 else sub - 1, rng.uniform(.5, .9), 13, .9, (2, 6), .8); a = rng.normal(0, .22); b = tomba + rng.normal(0, .06); f = rng.normal(-inclina * .6, .1)
            V = V @ np.array([[math.cos(a), math.sin(a), 0], [-math.sin(a), math.cos(a), 0], [0, 0, 1]]) @ np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]).T @ np.array([[1, 0, 0], [0, math.cos(f), -math.sin(f)], [0, math.sin(f), math.cos(f)]]).T; V = V + [c[0], y + d * .3, c[1]]; N = normais(V, F); S.poe(V, F, V[:, [0, 2]] / 4, np.stack([cav, np.clip(N[:, 2], 0, 1), np.zeros(len(V))], 1), 0); k += 1
    return objeto(nome, col, S, [mats()['rocha']])


def biblioteca(rapido=False):
    t = time.time()
    for i, (h, L, n, inc) in enumerate([(4.4, 2.5, 26, .3), (3.2, 2.3, 24, .5), (5.6, 2.7, 27, .55), (1.7, 2.1, 21, .2)]): palmeira(f'Palmeira {i + 1}', 40 + i, h, L, n, 3 if i != 3 else 1, inc)
    V1, V2, V3, V4 = ('#20301a', '#3b502c', '#6a7c42', '#9c8a3c'), ('#2b391c', '#4c602f', '#828e4a', '#b09a45'), ('#25381f', '#435f34', '#768c4b', '#a08a3c'), ('#303b1f', '#576633', '#8f964f', '#b5964a')
    arvore('Árvore 1', 3, 6.6, 6.6, 1.5, .19, 'manga', .2, .036, 12, V1, 13, .16, 11000, dk=.215); arvore('Árvore 2', 5, 7.6, 5.8, 2.1, .17, 'oval', .16, .046, 12, V2, 12, .155, 10500, dk=.21); arvore('Árvore 3', 8, 5.4, 5.6, 1.1, .15, 'larga', .17, .054, 11, V3, 11, .155, 9000, dk=.21)
    arvore('Árvore 4', 12, 8.4, 7.4, 2.3, .22, 'manga', .2, .04, 12, V2, 15, .175, 13000, dk=.235); arvore('Árvore 5', 17, 4.4, 4.2, .9, .1, 'oval', .14, .042, 12, V4, 10, .13, 7000, dk=.175); arvore('Árvore 6', 23, 6.4, 4.8, 1.7, .14, 'larga', .18, .056, 11, V1, 11, .155, 8500, dk=.21)
    for i, (h, l, tp, L, W, V) in enumerate([(1.4, 1.9, 'oval', .1, .032, V2), (1., 1.5, 'larga', .12, .041, V3), (1.8, 2.1, 'manga', .15, .029, V1), (.8, 1.2, 'oval', .07, .025, V4)]): arbusto(f'Arbusto {i + 1}', 60 + i, h, l, tp, L, W, 9, V, 5200)
    for i in range(3): bananeira(f'Bananeira {i + 1}', 80 + i, (1.9, 1.5, 2.3)[i])
    for i in range(3): taioba(f'Taioba {i + 1}', 90 + i, (11, 8, 14)[i], esc=(1, .8, 1.25)[i])
    for i in range(2): samambaia(f'Samambaia {i + 1}', 95 + i, (15, 11)[i], (.62, .45)[i])
    for i in range(3): trepadeira(f'Trepadeira {i + 1}', 100 + i, (2., 1.4, 2.8)[i], (1.3, .9, 1.7)[i], (26, 18, 36)[i])
    for i, (n, h, r, ar, W, s) in enumerate([(80, .28, .17, .9, .0042, .25), (60, .42, .15, 1.2, .005, .4), (90, .2, .2, .7, .0038, .15), (95, .95, .2, 1.5, .0085, .3), (70, 1.25, .18, 1.7, .01, .22), (50, .5, .12, 1.0, .0055, .75)]): capim(f'Capim {i + 1}', 110 + i, n, h, r, ar, W, s)
    for i, (tam, q) in enumerate([((2.6, 2.1, 1.9), 0), ((2., 1.8, 1.7), .15), ((3.2, 2.2, 2.), .1), ((1.7, 1.5, 1.05), .3), ((3., 2.4, 1.1), .6), ((2.2, 1.9, 2.6), .45)]): pedra(f'Pedra {i + 1}', 130 + i, tam, q, 6)
    for i, (l, a, q) in enumerate([(4.4, 4.2, .34), (5.6, 3.6, .42), (3.2, 5.2, .26), (5., 5.4, .32), (3.8, 2.6, .5)]): paredao(f'Paredão {i + 1}', 150 + i, l, a, q)
    print('biblioteca em %.1f s, %d mil faces' % (time.time() - t, sum(len(m.polygons) for m in bpy.data.meshes) // 1000))


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); biblioteca(); bpy.ops.wm.save_as_mainfile(filepath=__import__('os').path.abspath(sys.argv[1]), compress=False)
