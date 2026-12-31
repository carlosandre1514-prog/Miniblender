"""Monta a ilha no Blender: junta as construções feitas na Forja (GLB), o relevo em grade, o mar e a natureza da biblioteca.
python monta.py nat=nat.blend glb=MORRO.glb rel=rel saida=ref.jpg cam=ref am=48 larg=1344 [salva=ilha.blend] [cam2=... saida2=...]"""
import bpy, sys, math, os, re, time, json
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
from PIL import Image, ImageFilter
t0 = time.time(); A = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); diz = lambda *a: print('%6.1f s' % (time.time() - t0), *a, flush=True)
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(A['nat'])); sc = bpy.context.scene
for o in list(sc.collection.objects): sc.collection.objects.unlink(o)
LIB = {c.name: sorted([o.name for o in c.objects]) for c in bpy.data.collections}
for c in list(sc.collection.children): sc.collection.children.unlink(c)
def colecao(n):
    c = bpy.data.collections.new(n); sc.collection.children.link(c); return c
# ---------- relevo
J = json.load(open(A['rel'] + '.json')); NX, NZ, PASSO, E, MAR = J['nx'], J['nz'], J['s'], J['E'], J['MAR']
G = np.fromfile(A['rel'] + '.bin', np.float32).reshape(NZ, NX, 6).astype(np.float64); H, DF, TR, CO, PE = (G[..., i].copy() for i in range(5))
def amostra(F, x, z):
    i = np.clip((np.asarray(x) - E[0]) / PASSO, 0, NX - 1.001); j = np.clip((np.asarray(z) - E[1]) / PASSO, 0, NZ - 1.001); a, b = i.astype(int), j.astype(int); u, v = i - a, j - b
    return F[b, a] * (1 - u) * (1 - v) + F[b, a + 1] * u * (1 - v) + F[b + 1, a] * (1 - u) * v + F[b + 1, a + 1] * u * v
rng = np.random.default_rng(7)
def ruido(nx, nz, cel, oit=4, sem=0): # ruído suave em grade
    r = np.random.default_rng(sem); S = np.zeros((nz, nx)); amp = 1; tot = 0
    for o in range(oit):
        c = max(1.5, cel / 2 ** o); gx, gz = int(nx / c) + 4, int(nz / c) + 4; g = r.normal(size=(gz, gx)); u, v = np.arange(nx) / c + r.random(), np.arange(nz) / c + r.random(); a, b = u.astype(int), v.astype(int); fu, fv = u - a, v - b; fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv); fv = fv[:, None]
        S += amp * ((g[b][:, a] * (1 - fu) + g[b][:, a + 1] * fu) * (1 - fv) + (g[b + 1][:, a] * (1 - fu) + g[b + 1][:, a + 1] * fu) * fv); tot += amp * amp; amp *= .5
    return S / math.sqrt(tot) / .75
gz, gx = np.gradient(H, PASSO); INC = np.degrees(np.arctan(np.hypot(gx, gz))); livre = np.clip((DF - .5) / 2.2, 0, 1); ing = np.clip((INC - 27) / 17, 0, 1)
# miudeza do chão: ondulado na terra, partido na pedra
n1, n2, n3 = ruido(NX, NZ, 26, 4, 1), ruido(NX, NZ, 5, 4, 2), ruido(NX, NZ, 60, 4, 3)
H2 = H + livre * (n1 * .22 * (.4 + ing) + n2 * .06 * (.5 + 1.6 * ing)) * np.clip((CO + 2) / 6, 0, 1)
gz, gx = np.gradient(H2, PASSO); INC = np.degrees(np.arctan(np.hypot(gx, gz))); NL = 1 / np.sqrt(1 + gx * gx + gz * gz)
def malha_grade(nome, X, Y, Z, attrs, mat, tira=None):
    nz, nx = X.shape; V = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1); i = np.arange(nx * nz).reshape(nz, nx); F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    if tira is not None: F = F[~tira.reshape(-1)]
    me = bpy.data.meshes.new(nome); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    me.update(calc_edges=True)
    for k, a in attrs.items():
        if a.ndim == 3: q = me.color_attributes.new(k, 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', np.concatenate([a, np.ones(a.shape[:2] + (1,))], -1).astype(np.float32).ravel())
        else: q = me.attributes.new(k, 'FLOAT', 'POINT'); q.data.foreach_set('value', a.astype(np.float32).ravel())
    me.materials.append(mat); o = bpy.data.objects.new(nome, me); return o
# ---------- guia pela imagem: que tipo de chão aparece em cada ponto
from lay import Cam
CAM = Cam(math.radians(30), 261, (-.1, 12.2, 8.9), 2224, 0.0)
GUIA = np.asarray(Image.open(os.environ.get('GUIA', AQ + '/guia.png')))
def visivel(x, y, z): # o ponto aparece na câmera da imagem? anda pelo relevo na direção dela
    d = -CAM.fw; v = np.ones(len(x), bool)
    for t in np.linspace(1.5, 42, 28): v &= amostra(H2, x + d[0] * t, z + d[2] * t) < y + d[1] * t + .8
    return v
def tipo(x, y, z, sobe=0.0): # 0 não sei, 1 mata escura, 2 capim, 3 pedra, 4 terra
    p = CAM.p(np.stack([x, y + sobe, z], -1).reshape(-1, 3)); u, v = p[:, 0], p[:, 1]; ok = (u > 2) & (u < 1341) & (v > 2) & (v < 753); return np.where(ok, GUIA[np.clip(v, 0, 755).astype(int), np.clip(u, 0, 1343).astype(int)], 0).astype(int)
def na_area(x, y, z, areas): # o ponto cai dentro de algum destes contornos, medidos em pixels na câmera da imagem?
    p = CAM.p(np.stack([x, y, z], -1).reshape(-1, 3)); u, v = p[:, 0], p[:, 1]; r = np.zeros(len(u), bool)
    for A_ in areas:
        q = np.zeros(len(u), bool); n = len(A_)
        for i in range(n):
            (a, b), (c, d) = A_[i], A_[i - 1]
            if b != d: q ^= ((b > v) != (d > v)) & (u < (c - a) * (v - b) / (d - b) + a)
        r |= q
    return r
SEM_MATA = [[(835, 215), (1078, 205), (1112, 245), (1180, 330), (1196, 452), (1120, 474), (1078, 455), (1062, 400), (1035, 378), (835, 368)], [(495, 372), (870, 405), (1010, 400), (1060, 440), (1030, 520), (880, 640), (690, 655), (500, 470)], [(700, 170), (840, 215), (845, 300), (735, 300)], [(940, 560), (1075, 560), (1085, 665), (950, 660)], [(280, 395), (470, 330), (640, 640), (330, 640)]]
# ---------- materiais
def novo(n):
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; return m, nt, nt.nodes, nt.links, nt.nodes['Principled BSDF']
def no(N, t, **k):
    q = N.new(t)
    for a, v in k.items(): setattr(q, a, v)
    return q
def mistura(nt, a, b, f, modo='MIX'):
    q = nt.nodes.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = modo; q.clamp_factor = True
    for s, v in ((0, f), (6, a), (7, b)):
        if hasattr(v, 'links'): nt.links.new(v, q.inputs[s])
        else: q.inputs[s].default_value = v if s == 0 else (*v, 1)
    return q.outputs[2]
def conta(nt, op, *v, cl=False):
    q = nt.nodes.new('ShaderNodeMath'); q.operation = op; q.use_clamp = cl
    for i, x in enumerate(v):
        if hasattr(x, 'links'): nt.links.new(x, q.inputs[i])
        else: q.inputs[i].default_value = x
    return q.outputs[0]
def faixa(nt, v, a, b, c=0., d=1.):
    q = nt.nodes.new('ShaderNodeMapRange'); q.interpolation_type = 'SMOOTHSTEP'; nt.links.new(v, q.inputs[0])
    for i, x in enumerate((a, b, c, d)): q.inputs[i + 1].default_value = x
    return q.outputs[0]
def rui(nt, esc, det=5, rug=.55, vec=None, dist=0.):
    q = nt.nodes.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = esc; q.inputs['Detail'].default_value = det; q.inputs['Roughness'].default_value = rug; q.inputs['Distortion'].default_value = dist
    if vec is not None: nt.links.new(vec, q.inputs['Vector'])
    return q.outputs[0]
def attr(nt, n):
    q = nt.nodes.new('ShaderNodeAttribute'); q.attribute_name = n; return q.outputs[2]
def mat_chao():
    m, nt, N, L, P = novo('Chão do morro'); geo = N.new('ShaderNodeNewGeometry'); pos = geo.outputs['Position']; sx = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sx.inputs[0]); nz = sx.outputs[2]
    g, a, f, v = rui(nt, .10, 6, .6, pos), rui(nt, .7, 6, .6, pos), rui(nt, 6, 6, .65, pos), rui(nt, 38, 4, .6, pos)
    terra = mistura(nt, (.15, .105, .066), (.27, .205, .137), faixa(nt, a, .35, .65)); terra = mistura(nt, terra, (.12, .085, .052), conta(nt, 'MULTIPLY', faixa(nt, f, .5, .72), .6))
    capim = mistura(nt, (.052, .07, .018), (.135, .14, .044), faixa(nt, a, .36, .66)); capim = mistura(nt, capim, (.23, .19, .085), conta(nt, 'MULTIPLY', faixa(nt, conta(nt, 'ADD', conta(nt, 'MULTIPLY', g, .7), conta(nt, 'MULTIPLY', f, .3)), .52, .68), .7)); capim = mistura(nt, capim, (.03, .038, .012), conta(nt, 'MULTIPLY', faixa(nt, v, .45, .7), .5))
    mapp = N.new('ShaderNodeMapping'); mapp.inputs['Scale'].default_value = (1, 1, .22); L.new(pos, mapp.inputs[0]); esc = rui(nt, 1.3, 7, .62, mapp.outputs[0], .6); pb = rui(nt, .5, 8, .62, pos)
    bl, fe, pe = attr(nt, 'bloco'), attr(nt, 'fenda'), attr(nt, 'peso'); gr = rui(nt, 16, 5, .7, pos); tom = conta(nt, 'ADD', conta(nt, 'MULTIPLY', pb, .62), conta(nt, 'ADD', conta(nt, 'MULTIPLY', bl, .16), conta(nt, 'MULTIPLY', conta(nt, 'ADD', f, gr), .19)))
    pedra = mistura(nt, (.115, .094, .072), (.335, .275, .208), faixa(nt, tom, .3, .72)); pedra = mistura(nt, pedra, (.27, .175, .092), conta(nt, 'MULTIPLY', faixa(nt, rui(nt, .42, 6, .6, pos, .5), .54, .72), .42)); pedra = mistura(nt, pedra, (.06, .051, .04), conta(nt, 'MULTIPLY', faixa(nt, esc, .5, .7), .72)); pedra = mistura(nt, pedra, (.36, .345, .30), conta(nt, 'MULTIPLY', faixa(nt, rui(nt, 3.4, 7, .7, pos), .6, .69), .35))
    pedra = mistura(nt, pedra, (.022, .018, .014), conta(nt, 'MULTIPLY', fe, .85)); pedra = mistura(nt, pedra, mistura(nt, (.05, .06, .018), (.13, .125, .045), f), conta(nt, 'MULTIPLY', faixa(nt, conta(nt, 'ADD', nz, conta(nt, 'MULTIPLY', conta(nt, 'SUBTRACT', a, .5), 1.1)), .52, .86), .82))
    q = conta(nt, 'ADD', attr(nt, 'verde'), conta(nt, 'MULTIPLY', conta(nt, 'SUBTRACT', conta(nt, 'ADD', conta(nt, 'MULTIPLY', a, .6), conta(nt, 'MULTIPLY', f, .4)), .5), 1.5)); cor = mistura(nt, terra, capim, faixa(nt, q, .36, .62))
    ing = conta(nt, 'ADD', nz, conta(nt, 'MULTIPLY', conta(nt, 'SUBTRACT', f, .5), .22)); rocha = conta(nt, 'MAXIMUM', faixa(nt, ing, .80, .68), faixa(nt, pe, .22, .5)); cor = mistura(nt, cor, pedra, rocha)
    cor = mistura(nt, cor, mistura(nt, (.17, .118, .072), (.29, .215, .138), f), faixa(nt, conta(nt, 'ADD', attr(nt, 'trilha'), conta(nt, 'MULTIPLY', conta(nt, 'SUBTRACT', f, .5), .5)), .25, .6))
    areia = mistura(nt, (.50, .405, .275), (.62, .53, .385), faixa(nt, a, .3, .7)); areia = mistura(nt, areia, (.36, .29, .19), conta(nt, 'MULTIPLY', faixa(nt, v, .5, .75), .35)); alt = conta(nt, 'ADD', attr(nt, 'alt'), conta(nt, 'MULTIPLY', conta(nt, 'SUBTRACT', a, .5), .7)); areia = mistura(nt, areia, (.235, .18, .115), faixa(nt, alt, .55, .12))
    ar = conta(nt, 'MULTIPLY', attr(nt, 'areia'), conta(nt, 'SUBTRACT', 1., rocha)); cor = mistura(nt, cor, areia, faixa(nt, conta(nt, 'ADD', ar, conta(nt, 'MULTIPLY', conta(nt, 'SUBTRACT', a, .5), .9)), .4, .62)); L.new(cor, P.inputs['Base Color'])
    L.new(faixa(nt, alt, .1, .5, .35, .96), P.inputs['Roughness']); P.inputs['Specular IOR Level'].default_value = .25
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .75; b.inputs['Distance'].default_value = .12; L.new(conta(nt, 'ADD', conta(nt, 'MULTIPLY', f, .55), conta(nt, 'ADD', conta(nt, 'MULTIPLY', v, .2), conta(nt, 'MULTIPLY', conta(nt, 'MULTIPLY', esc, rocha), 1.6))), b.inputs['Height']); L.new(b.outputs[0], P.inputs['Normal']); return m
def mat_mar():
    m, nt, N, L, P = novo('Mar'); geo = N.new('ShaderNodeNewGeometry'); pos = geo.outputs['Position']; pr = attr(nt, 'prof'); cor = mistura(nt, (.055, .20, .175), (.016, .085, .095), faixa(nt, pr, .4, 2.6)); cor = mistura(nt, cor, (.006, .026, .042), faixa(nt, pr, 1.8, 6.2))
    o1, o2, o3 = rui(nt, .9, 4, .55, pos, .4), rui(nt, .16, 4, .55, pos, .6), rui(nt, 3.2, 3, .5, pos); esp = rui(nt, 1.1, 7, .68, pos, 1.1); fr = conta(nt, 'ADD', pr, conta(nt, 'MULTIPLY', conta(nt, 'SUBTRACT', o2, .5), 1.7)); on = conta(nt, 'SINE', conta(nt, 'MULTIPLY', fr, 5.2)); esq = conta(nt, 'MULTIPLY', faixa(nt, on, .45, .95), faixa(nt, pr, 1.9, .3)); esq = conta(nt, 'MAXIMUM', conta(nt, 'MULTIPLY', esq, .8), faixa(nt, fr, .34, .05)); esq = conta(nt, 'MULTIPLY', esq, faixa(nt, esp, .42, .56), cl=True); cor = mistura(nt, cor, (.78, .82, .82), esq)
    L.new(cor, P.inputs['Base Color']); L.new(conta(nt, 'ADD', .07, conta(nt, 'MULTIPLY', esq, .6)), P.inputs['Roughness']); P.inputs['IOR'].default_value = 1.33
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .38; b.inputs['Distance'].default_value = .55; L.new(conta(nt, 'ADD', conta(nt, 'MULTIPLY', o2, 1.), conta(nt, 'ADD', conta(nt, 'MULTIPLY', o1, .32), conta(nt, 'MULTIPLY', o3, .07))), b.inputs['Height']); L.new(b.outputs[0], P.inputs['Normal'])
    tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); L.new(conta(nt, 'MAXIMUM', faixa(nt, pr, -.02, .85, .12, 1.), esq), mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(P.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0]); return m
# ---------- paredões: onde o barranco é íngreme entra uma malha fina, partida em blocos com fendas entre eles
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
def blocos3(P, tam, sem): # Voronoi em 3D: distância à fenda, sorte do bloco e inclinação da face
    q = P / np.array(tam); a = np.floor(q.min(0)).astype(int) - 2; b = np.ceil(q.max(0)).astype(int) + 3; base = np.floor(q).astype(np.int64); r = np.random.default_rng(sem)
    viz = np.array([(i, j, k) for i in (-1, 0, 1) for j in (-1, 0, 1) for k in (-1, 0, 1)]); ch = np.unique((base[:, None, :] + viz[None]).reshape(-1, 3)[::1], axis=0) if len(P) < 60000 else None
    if ch is None: chv = np.unique(base, axis=0); ch = np.unique((chv[:, None, :] + viz[None]).reshape(-1, 3), axis=0)
    C = ch + r.uniform(.12, .88, ch.shape); T = cKDTree(C); d, ix = T.query(q, k=2, workers=int(os.environ.get('FIOS', '4'))); sorte = r.uniform(-1, 1, len(C)); g = r.normal(0, 1, (len(C), 3)); g /= np.linalg.norm(g, axis=1)[:, None]; return d[:, 1] - d[:, 0], sorte[ix[:, 0]], ((q - C[ix[:, 0]]) * g[ix[:, 0]]).sum(1)
def fbm3(P, esc, oit, sem): # ruído suave em 3D por grade
    r = np.random.default_rng(sem); s_ = np.zeros(len(P)); amp = 1.
    for o in range(oit): G3 = r.normal(size=(24, 24, 24)); G3 = ndi.gaussian_filter(G3, .8, mode='wrap'); G3 /= G3.std(); s_ += amp * ndi.map_coordinates(G3, ((P * esc * 2 ** o) % 24).T, order=1, mode='grid-wrap'); amp *= .5
    return s_
Hs = ndi.gaussian_filter(H2, 2.2); sgz, sgx = np.gradient(Hs, PASSO); INCS = np.degrees(np.arctan(np.hypot(sgx, sgz))); sm_ = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
PESO = sm_(33, 43, INCS) * sm_(.75, 2.3, DF) * (H2 > MAR - 2.5) * sm_(.55, .2, TR); PESO = ndi.gaussian_filter(PESO, 1.)
def rochedo(mat, k=int(A.get('fino', 4))):
    m = PESO > .02; cel = m[:-1, :-1] | m[1:, :-1] | m[:-1, 1:] | m[1:, 1:]; lab, n = ndi.label(cel, np.ones((3, 3))); q = ndi.sum(cel, lab, np.arange(1, n + 1)); cel = np.isin(lab, np.nonzero(q > 26)[0] + 1); J_, I_ = np.nonzero(cel); L_ = (NX - 1) * k + 1
    a, b = np.meshgrid(np.arange(k + 1), np.arange(k + 1)); ids = ((J_[:, None] * k + b.ravel()[None]) * L_ + I_[:, None] * k + a.ravel()[None]); u, inv = np.unique(ids, return_inverse=True); inv = inv.reshape(ids.shape); fj, fi = u // L_, u % L_; c = np.stack([fj / k, fi / k]); am = lambda F, o=1: ndi.map_coordinates(F, c, order=o, mode='nearest')
    y, w = am(H2, 3), am(PESO); nx, nz = -am(sgx), -am(sgz); l = np.sqrt(nx * nx + nz * nz + 1); N3 = np.stack([nx, np.ones(len(nx)), nz], 1) / l[:, None]; P = np.stack([E[0] + fi * PASSO / k, y, E[1] + fj * PASSO / k], 1)
    Q = P + np.stack([fbm3(P, .35, 2, 11), .6 * fbm3(P, .35, 2, 12), fbm3(P, .35, 2, 13)], 1) * .38
    e1, r1, t1 = blocos3(Q, (2.7, 4.4, 2.7), 1); e2, r2, t2 = blocos3(Q, (1.15, 1.9, 1.15), 2); e3, r3, t3 = blocos3(Q, (.42, .6, .42), 3); f = fbm3(P, .8, 4, 14)
    cav = np.clip(1 - e1 / .13, 0, 1) * .85 + np.clip(1 - e2 / .15, 0, 1) * .4; d = .30 + .52 * r1 + .85 * t1 + .2 * r2 + .3 * t2 + .05 * r3 + .06 * t3 + .07 * f - .75 * np.clip(1 - e1 / .13, 0, 1) ** 1.4 - .26 * np.clip(1 - e2 / .15, 0, 1) ** 1.4; d = np.clip(d, -1.1, 1.35)
    P = P + N3 * (d * w - .07 * (1 - w))[:, None]; g = np.arange((k + 1) ** 2).reshape(k + 1, k + 1); quad = np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4); F = inv[:, quad].reshape(-1, 4)
    me = bpy.data.meshes.new('Paredão'); me.vertices.add(len(P)); me.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.update(calc_edges=True)
    for nome, v in (('fenda', cav), ('bloco', r1 * .6 + r2 * .4), ('peso', w), ('verde', am(VER)), ('areia', np.zeros(len(P))), ('alt', P[:, 1] - MAR), ('trilha', np.zeros(len(P)))): me.attributes.new(nome, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32))
    me.materials.append(mat); o = bpy.data.objects.new('Paredão', me); NV = np.empty(len(P) * 3, np.float32); me.vertices.foreach_get('normal', NV); NV = NV.reshape(-1, 3); return o, P, NV[:, 2], w
# ---------- chão e mar
X, Z = np.meshgrid(E[0] + np.arange(NX) * PASSO, E[1] + np.arange(NZ) * PASSO); lugar = colecao('Relevo'); inter = slice(None, None, 3)
vq = visivel(X[inter, inter].ravel(), H2[inter, inter].ravel(), Z[inter, inter].ravel()).reshape(X[inter, inter].shape); tq = tipo(X[inter, inter].ravel(), H2[inter, inter].ravel(), Z[inter, inter].ravel(), .3).reshape(vq.shape); tq[~vq] = 0
def suaviza(M, s): w = ndi.gaussian_filter((tq > 0).astype(float), s) + 1e-3; return ndi.gaussian_filter(M.astype(float), s) / w, np.clip(w * 2.5, 0, 1)
vfoto, conf = suaviza((tq == 1) | (tq == 2), 1.5); vfoto = ndi.zoom(vfoto, (NZ / vfoto.shape[0], NX / vfoto.shape[1]), order=1); conf = ndi.zoom(conf, (NZ / conf.shape[0], NX / conf.shape[1]), order=1)
VER = np.clip(.62 + n1 * .22 + .12 * np.clip((DF - 1) / 6, 0, 1), 0, 1); VER = VER * (1 - .75 * conf) + (.12 + .85 * vfoto) * .75 * conf; VER *= np.clip((DF - .1) / .9, .25, 1)
TR = np.where((X > 43) & (X < 57) & (Z < 13.5), TR * .52, TR); AREIA = np.clip(1 - (H2 - MAR - 1.5 - n1 * .35) / .9, 0, 1) * np.clip(1.25 - PE * 1.1, 0, 1) * (DF > .5)
CHAO_M = mat_chao(); chao = malha_grade('Chão', X, -Z, H2 - .55 * PESO, {'verde': VER, 'trilha': TR, 'areia': AREIA, 'alt': H2 - MAR, 'peso': PESO * 0, 'fenda': PESO * 0, 'bloco': PESO * 0}, CHAO_M, tira=(np.minimum(np.minimum(H2[:-1, :-1], H2[1:, 1:]), np.minimum(H2[:-1, 1:], H2[1:, :-1])) < MAR - 6.4)); lugar.objects.link(chao); diz('chão', NX, NZ); PAR, PP, PN, PW = rochedo(CHAO_M); lugar.objects.link(PAR); diz('paredão', len(PP))
def onda(x, z): return .05 * np.sin(x * .21 + z * .33 + 1.3 * np.sin(z * .07)) + .035 * np.sin(x * .47 - z * .28)
LM = 236.; mx = np.arange(-LM, LM + .01, 1.); MX, MZ = np.meshgrid(mx, mx); CP = np.array(J['COSTA']); CQ = np.roll(CP, -1, 0); dc = np.full(MX.shape, 1e9) # fundo do mar: raso perto da costa, depois cai
for p, q in zip(CP, CQ): u = q - p; t = np.clip(((MX - p[0]) * u[0] + (MZ - p[1]) * u[1]) / (u @ u), 0, 1); dc = np.minimum(dc, np.hypot(MX - p[0] - u[0] * t, MZ - p[1] - u[1] * t))
dentro = (np.abs(MX) < 108) & (np.abs(MZ) < 108); bd = np.clip((108 - np.maximum(np.abs(MX), np.abs(MZ))) / 14, 0, 1); longe = np.clip(dc * .11 + np.clip(dc - 14, 0, None) ** 1.45 * .05, 0, 12); perto_ = np.where(dentro, MAR - amostra(H2, np.clip(MX, -111, 111), np.clip(MZ, -111, 111)), longe); perto_ = np.where(perto_ > .8, np.maximum(perto_, .8 + np.clip(dc - 8, 0, None) ** 1.45 * .05), perto_); pf = np.clip(longe * (1 - bd) + perto_ * bd, -1.5, 12); mar_d = np.maximum(np.abs(MX), np.abs(MZ))
MM = mat_mar(); mar = malha_grade('Mar', MX, -MZ, MAR + onda(MX, MZ) * np.clip((LM - mar_d) / 20, 0, 1), {'prof': pf}, MM); lugar.objects.link(mar)
R = 4000.; me = bpy.data.meshes.new('Mar longe'); q = LM; me.from_pydata([(-R, -R, MAR), (R, -R, MAR), (R, R, MAR), (-R, R, MAR), (-q, -q, MAR), (q, -q, MAR), (q, q, MAR), (-q, q, MAR)], [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); at = me.attributes.new('prof', 'FLOAT', 'POINT'); at.data.foreach_set('value', [12.] * 8); me.materials.append(MM); lugar.objects.link(bpy.data.objects.new('Mar longe', me))
# ---------- sujeira do tempo por cima do que veio da Forja
def envelhece(m):
    if not m.use_nodes: return
    nt = m.node_tree; N, L = nt.nodes, nt.links; P = next((n for n in N if n.type == 'BSDF_PRINCIPLED'), None)
    if not P: return
    n = m.name; i = P.inputs['Base Color']; cor = i.links[0].from_socket if i.links else tuple(i.default_value[:3]); geo = N.new('ShaderNodeNewGeometry'); pos = geo.outputs['Position']; sx = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sx.inputs[0]); nz = conta(nt, 'ABSOLUTE', sx.outputs[2])
    muro = re.search(r'Concreto|Cimento|Chapisco|Reboco|Bloco|Pintura|Cal', n, re.I); tij = re.search('Tijolo', n, re.I); piso = re.search('Rua|Asfalto|Calça|Paralele|Pedra portuguesa', n, re.I); telha = re.search('Telha|Zinco', n, re.I); lisa = re.search('Vidro|Refletor|Fio|Grama|Alambrado|Rede', n, re.I)
    if lisa: return
    g = rui(nt, .33, 6, .6, pos, .3); f = rui(nt, 2.6, 6, .65, pos, .4)
    k = .5 if muro else .4 if piso else .32 if tij or telha else .22; cor = mistura(nt, cor, mistura(nt, (.42, .39, .35), (1.16, 1.13, 1.08), faixa(nt, conta(nt, 'ADD', conta(nt, 'MULTIPLY', g, .65), conta(nt, 'MULTIPLY', f, .35)), .36, .62)), k, 'MULTIPLY')
    if muro or tij: # escorridos de chuva nas paredes
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, .12); L.new(pos, mp.inputs[0]); e = rui(nt, 2.3, 6, .62, mp.outputs[0], .2); cor = mistura(nt, cor, (.075, .066, .055), conta(nt, 'MULTIPLY', conta(nt, 'MULTIPLY', faixa(nt, e, .5, .72), faixa(nt, nz, .55, .3)), .62 if muro else .4))
    if piso:
        v = N.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = .42; d = N.new('ShaderNodeVectorMath'); d.operation = 'ADD'; r3 = N.new('ShaderNodeTexNoise'); r3.inputs['Scale'].default_value = 1.4; r3.inputs['Detail'].default_value = 4; L.new(pos, r3.inputs['Vector']); L.new(pos, d.inputs[0]); L.new(r3.outputs[1], d.inputs[1]); L.new(d.outputs[0], v.inputs['Vector']); cor = mistura(nt, cor, (.05, .045, .04), conta(nt, 'MULTIPLY', faixa(nt, v.outputs[0], .016, .004), .7)); cor = mistura(nt, cor, (.30, .235, .16), conta(nt, 'MULTIPLY', faixa(nt, g, .5, .68), .38))
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.samples = 4; ao.inputs['Distance'].default_value = .9; q = conta(nt, 'ADD', ao.outputs[1], conta(nt, 'MULTIPLY', conta(nt, 'SUBTRACT', f, .5), .5)); cor = mistura(nt, cor, (.085, .068, .048), conta(nt, 'MULTIPLY', faixa(nt, q, .78, .3), .62)); L.new(cor, i)
# ---------- cerca do campo e rede do gol: quadradinhos de arame, vazados
def arame(m, passo, fio, cor):
    nt = m.node_tree; N, L = nt.nodes, nt.links; saida = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); uv = N.new('ShaderNodeUVMap'); sx = N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0], sx.inputs[0])
    lado = [conta(nt, 'GREATER_THAN', conta(nt, 'ABSOLUTE', conta(nt, 'SUBTRACT', conta(nt, 'FRACT', conta(nt, 'MULTIPLY', sx.outputs[i], passo)), .5)), .5 - fio) for i in (0, 1)]; tem = conta(nt, 'MAXIMUM', *lado)
    # de longe o quadradinho é menor que o ponto da foto: vira um véu com a mesma quantidade de arame, sem pontilhar
    lp = N.new('ShaderNodeLightPath'); px = N.new('ShaderNodeValue'); px.name = 'ponto'; px.outputs[0].default_value = 1e-3; longe = faixa(nt, conta(nt, 'MULTIPLY', lp.outputs['Ray Length'], px.outputs[0]), .1 / passo, .3 / passo); longe = conta(nt, 'MAXIMUM', longe, conta(nt, 'SUBTRACT', 1., lp.outputs['Is Camera Ray'])); tem = conta(nt, 'ADD', conta(nt, 'MULTIPLY', tem, conta(nt, 'SUBTRACT', 1., longe)), conta(nt, 'MULTIPLY', longe, float(1 - (1 - 2 * fio) ** 2)))
    p = N.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = (*cor, 1); p.inputs['Roughness'].default_value = .45; t = N.new('ShaderNodeBsdfTransparent'); x = N.new('ShaderNodeMixShader'); L.new(tem, x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(p.outputs[0], x.inputs[2]); L.new(x.outputs[0], saida.inputs[0])
# ---------- construções
if A.get('glb'):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.abspath(A['glb'])); novos = [o for o in bpy.data.objects if o not in antes]; con = colecao('Construções'); FORA = re.compile(r'^(COLISAO|LUZ_|NASCE|LUGAR|BOMBA|Terreno|Pedra \d|Mangueira|Jaqueira|Goiabeira|Palmeira|Bananeira|Moita|Arbusto|Capim|Samambaia|Solo do morro|Granito do morro|Icosphere)', re.I); rai = 0
    def some(o):
        while o:
            if FORA.search(o.name): return True
            o = o.parent
        return False
    for o in novos:
        f = some(o)
        for c in list(o.users_collection): c.objects.unlink(o)
        con.objects.link(o); o.hide_render = f; o.hide_viewport = f; rai += not f
    vistos = {m for o in novos if o.type == 'MESH' and not o.hide_render for m in o.data.materials if m}
    if A.get('velho', '1') == '1':
        for m in vistos: envelhece(m)
    for m in vistos:
        if m.name.startswith('Alambrado'): arame(m, 10, float(A.get('fio', .042)), (.86, .87, .85))
        elif m.name.startswith('Rede de gol'): arame(m, 8, .03, (.8, .8, .78))
    diz('construções', rai, 'de', len(novos), len(vistos), 'materiais')
# ---------- espalhar
def nos_instancia(col):
    g = bpy.data.node_groups.new('Espalhar ' + col, 'GeometryNodeTree'); g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N, L = g.nodes, g.links
    i, o = N.new('NodeGroupInput'), N.new('NodeGroupOutput'); c = N.new('GeometryNodeCollectionInfo'); c.inputs['Collection'].default_value = bpy.data.collections[col]; c.inputs['Separate Children'].default_value = True; c.inputs['Reset Children'].default_value = True; p = N.new('GeometryNodeInstanceOnPoints'); p.inputs['Pick Instance'].default_value = True
    L.new(i.outputs[0], p.inputs['Points']); L.new(c.outputs[0], p.inputs['Instance'])
    for n, t, s in (('idx', 'INT', 'Instance Index'), ('esc', 'FLOAT_VECTOR', 'Scale'), ('rot', 'FLOAT_VECTOR', 'Rotation')):
        a = N.new('GeometryNodeInputNamedAttribute'); a.data_type = t; a.inputs[0].default_value = n; k = next(x for x in a.outputs if x.enabled and x.name == 'Attribute')
        if n == 'rot': e = N.new('FunctionNodeEulerToRotation'); L.new(k, e.inputs[0]); k = e.outputs[0]
        L.new(k, p.inputs[s])
    L.new(p.outputs[0], o.inputs[0]); return g
def espalha(nome, col, P, idx, esc, rot):
    if not len(P): return None
    P = np.asarray(P, float); n = len(P); me = bpy.data.meshes.new(nome); me.vertices.add(n); me.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).astype(np.float32).ravel()); esc = np.asarray(esc, float); esc = np.repeat(esc[:, None], 3, 1) if esc.ndim == 1 else esc
    for k, t, v, f in (('idx', 'INT', np.asarray(idx, np.int32), 'value'), ('esc', 'FLOAT_VECTOR', esc.astype(np.float32).ravel(), 'vector'), ('rot', 'FLOAT_VECTOR', np.asarray(rot, np.float32).ravel(), 'vector')): me.attributes.new(k, t, 'POINT').data.foreach_set(f, v)
    o = bpy.data.objects.new(nome, me); NAT.objects.link(o); m = o.modifiers.new('Espalhar', 'NODES'); m.node_group = nos_instancia(col); diz(nome.ljust(16), n); return o
NAT = colecao('Natureza')
def sorteia(n, dmin, dens, tenta=1): # pontos soltos com distância mínima
    x, z = rng.uniform(-104, 104, n), rng.uniform(-104, 104, n); k = rng.random(n) < dens(x, z); x, z = x[k], z[k]
    if not dmin: return x, z
    q = {}; ok = np.zeros(len(x), bool)
    for i in range(len(x)):
        a, b = int(x[i] // dmin), int(z[i] // dmin); bom = True
        for u in range(a - 1, a + 2):
            for v in range(b - 1, b + 2):
                for j in q.get((u, v), ()):
                    if (x[i] - x[j]) ** 2 + (z[i] - z[j]) ** 2 < dmin * dmin: bom = False; break
                if not bom: break
            if not bom: break
        if bom: q.setdefault((a, b), []).append(i); ok[i] = True
    return x[ok], z[ok]
alt = lambda x, z: amostra(H2, x, z); perto = lambda x, z: amostra(DF, x, z); incl = lambda x, z: amostra(INC, x, z); cst = lambda x, z: amostra(CO, x, z); RU = ruido(NX, NZ, 45, 4, 9); rz = lambda n, t=0: np.stack([rng.uniform(-t, t, n), rng.uniform(-t, t, n), rng.uniform(0, 6.283, n)], 1)
def fora(x, z): u, v = amostra(gx, x, z), amostra(gz, x, z); l = np.hypot(u, v) + 1e-9; return -u / l, -v / l # rumo de descida
# paredões encaixados no barranco
x, z = sorteia(9000, 2.5, lambda x, z: np.where((incl(x, z) > 33) & (perto(x, z) > 1.3) & (alt(x, z) > MAR - .5), np.where(np.isin(tipo(x, alt(x, z), z, .5), (1, 2)), .22, .9), 0)); ux, uz = fora(x, z); q_ = cst(x, z) < 9; x, z, ux, uz = x[q_], z[q_], ux[q_], uz[q_]; d = perto(x, z); k = np.clip((d - .3) / 3.2, .28, 1.25) * rng.uniform(.62, 1.05, len(x)); th = np.arctan2(ux, uz) + rng.uniform(-.4, .4, len(x))
ix = rng.integers(0, 5, len(x)); y = alt(x, z); espalha('Paredões', 'PAREDAO', np.stack([x - ux * 1.05 * k, y - 1.75 * k, z - uz * 1.05 * k], 1), ix, np.stack([k * rng.uniform(.9, 1.2, len(x)), k, k * rng.uniform(.75, 1.05, len(x))], 1), np.stack([np.zeros(len(x)), np.zeros(len(x)), th], 1)); PX, PZ, PK = x, z, k
# pedras soltas: matacões da imagem, pé dos barrancos e costão
FIX = [[33.8, 42.2, 1.75], [30.2, 42.9, .9], [38, 44.8, 1.3], [41.2, 42.2, 1.05], [35.6, 46.4, .8], [44.2, 35.8, .9], [46.4, 31, 1], [12.9, 23.4, 1.2], [15, 22.6, 1.5], [16.4, 24.2, .9], [13.6, 21.4, 1.], [4.6, 24.2, 1.35], [7.4, 24.4, 1.2], [10, 24.2, 1.45], [2.8, 25.2, .8], [-7.4, 21.6, 1.35], [-9.6, 22.4, 1.4], [-11.9, 21.4, 1.3], [-8.2, 23.2, .8], [-10.8, 18.8, 1.2], [22.4, 21.6, .9], [24.8, 20.8, 1.], [47.6, 6.4, 1.1], [55.6, -3, 1.4], [55.4, 4.6, 1.2], [56, -11, 1.5], [46.8, 14.8, 1.2], [58, 14, 1.5], [60, 8, 1.2], [54.4, 17.4, 1.1]]
fx = np.array(FIX); x, z = sorteia(30000, 1.1, lambda x, z: np.where((perto(x, z) > 1.1) & (alt(x, z) > MAR - 1.2), np.clip((incl(x, z) - 14) / 40, .004, .3) * np.where(tipo(x, alt(x, z), z, .3) == 3, 2.2, .55) + np.where((np.abs(cst(x, z)) < 5), amostra(PE, x, z) * .42, 0), 0)); k = np.minimum(rng.lognormal(-1.0, .55, len(x)), np.clip(perto(x, z) * .55, .15, 1.6)); x, z, k = np.concatenate([fx[:, 0], x]), np.concatenate([fx[:, 1], z]), np.concatenate([fx[:, 2] * 1.05, k])
ix = rng.integers(0, 6, len(x)); rt = rz(len(x), .3); espalha('Pedras', 'PEDRA', np.stack([x, alt(x, z) - .18 * k, z], 1), ix, np.stack([k * rng.uniform(.85, 1.2, len(x)), k * rng.uniform(.85, 1.2, len(x)), k * rng.uniform(.8, 1.15, len(x))], 1), rt); GX, GZ, GK = x, z, k
# mata
def d_mata(x, z):
    y = alt(x, z); d = perto(x, z); t = tipo(x, y, z, 3.6); v = visivel(x, y + 3.6, z); base = np.where(d > 9, .93, np.clip((d - 2.4) / 9, 0, .5)) * np.clip(1.05 + .35 * amostra(RU, x, z), .25, 1); p = np.where(v & (t > 0), np.where(t == 1, .97, np.where(t == 2, .16, .02)), base); p = np.where(na_area(x, y, z, SEM_MATA) & visivel(x, y + 1.5, z), 0, p); return np.where((d > 2.1) & (incl(x, z) < 44) & (amostra(PESO, x, z) < .3) & (y > MAR + 1.5) & (cst(x, z) > 5), p, 0)
SOLTAS = np.array([[24.6, -4.1, .62], [27.4, -4.4, .5], [44.6, -7.2, .5], [48.6, -8.6, .55], [16.4, -7.4, .42], [47.2, 25.2, .82], [49.8, 21.4, .9], [50.6, 26.2, .85], [47.6, 29.6, .7], [13.2, 48.4, .7], [17.2, 48.8, .75], [9.4, 49.2, .6], [26, 46.4, .45]])
PALM = np.array([[12.4, -20.6, .72], [22.2, -38.4, .85], [-.9, -25, .8], [42.8, 8.4, .85], [35.9, 38.6, .72], [33.2, 27.2, .6], [24.2, 19, .6], [28.2, 16.2, .62], [-4.6, 36.8, .5], [-39.6, 58.6, .85]])
x, z = sorteia(26000, 2.75, d_mata); perm = np.min(np.hypot(x[:, None] - PALM[None, :, 0], z[:, None] - PALM[None, :, 1]), 1) > 2.6; x, z = x[perm], z[perm]; x, z = np.concatenate([x, SOLTAS[:, 0]]), np.concatenate([z, SOLTAS[:, 1]]); d = perto(x, z); mx_ = np.clip(.45 + d * .085, .5, 1.25); k = mx_ * rng.uniform(.7, 1.08, len(x)); ix = np.where(d < 6, rng.choice([2, 4, 5], len(x)), rng.integers(0, 6, len(x))); k[-len(SOLTAS):] = SOLTAS[:, 2]; espalha('Mata', 'ARVORE', np.stack([x, alt(x, z) - .15, z], 1), ix, np.stack([k, k, k * rng.uniform(.85, 1.1, len(x))], 1), rz(len(x), .06)); TX, TZ = x, z
# palmeiras: as da imagem, a orla e umas na mata
x, z = sorteia(5000, 4.2, lambda x, z: np.where((perto(x, z) > 3) & (alt(x, z) > MAR + .75) & (incl(x, z) < 35), np.where((alt(x, z) < MAR + 2.6) & (amostra(PE, x, z) < .5), .5, .012), 0)); x, z = np.concatenate([PALM[:, 0], x]), np.concatenate([PALM[:, 1], z]); k = np.concatenate([PALM[:, 2] * 1.25, rng.uniform(.8, 1.25, len(x) - len(PALM))]); espalha('Palmeiras', 'PALMEIRA', np.stack([x, alt(x, z) - .12, z], 1), np.concatenate([[3, 0, 1, 0, 3, 3, 3, 3, 3, 2], rng.integers(0, 3, len(x) - len(PALM))]), k, rz(len(x), .1))
# moitas, bananeiras, folhagens e capim
g = lambda a, b, p, s=.5: (lambda x, z: np.where((perto(x, z) > a) & (perto(x, z) < b) & (incl(x, z) < 56) & (alt(x, z) > MAR + 1.35), p * np.where(visivel(x, alt(x, z) + s, z), np.array([1, 1.3, 1., .22, .3])[tipo(x, alt(x, z), z, s)], 1.), 0))
x, z = sorteia(26000, .95, g(.85, 60, .33)); k = np.minimum(rng.uniform(.6, 1.35, len(x)), .4 + perto(x, z) * .5); espalha('Moitas', 'ARBUSTO', np.stack([x, alt(x, z) - .05, z], 1), rng.integers(0, 4, len(x)), k, rz(len(x), .15))
x, z = sorteia(5000, 1.5, lambda x, z: g(1., 7, .16)(x, z) * (incl(x, z) < 34)); espalha('Bananeiras', 'BANANEIRA', np.stack([x, alt(x, z) - .05, z], 1), rng.integers(0, 3, len(x)), rng.uniform(.6, 1.1, len(x)), rz(len(x), .1))
x, z = sorteia(26000, .5, g(.45, 14, .32)); espalha('Folhagens', 'FOLHAGEM', np.stack([x, alt(x, z) - .03, z], 1), rng.choice([0, 1, 2, 3, 4], len(x)), rng.uniform(.6, 1.3, len(x)), rz(len(x), .2))
x, z = sorteia(420000, 0, lambda x, z: np.where((perto(x, z) > .3) & (alt(x, z) > MAR + 1.45) & (incl(x, z) < 52), np.clip(amostra(VER, x, z) * 1.5 - .35, 0, 1) * np.clip(1.6 - perto(x, z) / 26, .12, 1), 0)); espalha('Capim', 'CAPIM', np.stack([x, alt(x, z) - .02, z], 1), rng.choice(6, len(x), p=[.27, .24, .22, .05, .04, .18]), rng.uniform(.7, 1.45, len(x)), rz(len(x), .18))
# ---------- luz e câmera
for w in list(bpy.data.worlds): bpy.data.worlds.remove(w)
w = bpy.data.worlds.new('Céu'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; sky = nt.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING'; sky.sun_disc = False; sky.sun_elevation = math.radians(52); sky.sun_rotation = math.radians(-48); hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = float(A.get('azul', .5)); nt.links.new(sky.outputs[0], hs.inputs['Color']); mq = nt.nodes.new('ShaderNodeMix'); mq.data_type = 'RGBA'; mq.blend_type = 'MULTIPLY'; mq.inputs[0].default_value = 1; mq.inputs[7].default_value = (1.08, 1., .88, 1); nt.links.new(hs.outputs[0], mq.inputs[6]); nt.links.new(mq.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = float(A.get('ceu', .15))
for l in list(bpy.data.lights): bpy.data.lights.remove(l)
s = bpy.data.lights.new('Sol', 'SUN'); s.energy = float(A.get('sol', 3.6)); s.angle = float(A.get('macio', .06)); s.color = (1, .92, .79); so = bpy.data.objects.new('Sol', s); sc.collection.objects.link(so); ds = Vector((-.5, .45, 1.15)); so.rotation_euler = (-ds).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 5; cy.diffuse_bounces = 3; cy.glossy_bounces = 2; cy.transmission_bounces = 3; cy.transparent_max_bounces = 32; cy.use_adaptive_sampling = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('FIOS', '4')); sc.render.use_persistent_data = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = A.get('look', 'AgX - Medium High Contrast'); sc.view_settings.exposure = float(A.get('exp', .45))
c = bpy.data.cameras.new('Câmera'); co = bpy.data.objects.new('Câmera', c); sc.collection.objects.link(co); sc.camera = co; c.clip_end = 6000; c.sensor_width = 36
def mira(q):
    az, el, d, tx, ty, tz, f = (0, 30, 261, -.1, 12.2, 8.9, 2224) if q == 'ref' else map(float, q.split(',')); a, e = math.radians(az), math.radians(el); fw = Vector((-math.sin(a) * math.cos(e), -math.sin(e), -math.cos(a) * math.cos(e))); P = Vector((tx, ty, tz)) - fw * d; co.location = (P.x, -P.z, P.y); co.rotation_euler = Vector((fw.x, -fw.z, fw.y)).to_track_quat('-Z', 'Y').to_euler(); c.lens = f / 1344 * 36
if A.get('salva'): mira('ref'); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['salva']), compress=True); diz('salvo')
for n in ('', '2', '3', '4', '5', '6'):
    if 'saida' + n not in A: continue
    ct = A.get('corte' + n); sc.render.use_border = sc.render.use_crop_to_border = bool(ct)
    if ct: x0, y0, x1, y1 = map(float, ct.split(',')); sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = x0 / 1344, x1 / 1344, 1 - y1 / 756, 1 - y0 / 756
    fpx = (2224 if A['cam' + n] == 'ref' else float(A['cam' + n].split(',')[-1])) * int(A.get('larg' + n, A.get('larg', 1344))) / 1344
    for m in bpy.data.materials:
        if m.use_nodes and 'ponto' in m.node_tree.nodes: m.node_tree.nodes['ponto'].outputs[0].default_value = 1 / fpx
    mira(A['cam' + n]); cy.samples = int(A.get('am' + n, A.get('am', 32))); lg = int(A.get('larg' + n, A.get('larg', 1344))); sc.render.resolution_x, sc.render.resolution_y = lg, int(lg * .5625); sc.render.filepath = os.path.abspath(A['saida' + n]); sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 93; bpy.ops.render.render(write_still=True); diz('imagem', A['saida' + n])
