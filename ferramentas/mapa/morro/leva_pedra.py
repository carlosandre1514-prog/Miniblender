"""Leva o chão e a pedra da ilha do Blender para o jogo: malha leve dos paredões e das pedras, com o detalhe fino gravado em textura (cor e relevo) numa folha só,
e o mapa de cor do chão visto de cima.
python leva_pedra.py ilha.blend saida parte [rel]   (parte: chao | pedra; rel: grade do relevo, para dar mais nitidez à pedra que fica perto dos caminhos)"""
import bpy, sys, math, os, time, json, struct
import numpy as np
t0 = time.time(); diz = lambda *a: print('%6.1f s' % (time.time() - t0), *a, flush=True); ARQ, OUT, PARTE = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(ARQ)); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('FIOS', '4')); cy.use_denoising = False; cy.use_adaptive_sampling = False; diz('aberto')
def limpa(fica): # sobra só o que interessa: o resto pesa na memória e no tempo
    for o in list(bpy.data.objects):
        if o not in fica: bpy.data.objects.remove(o)
def vet(me, onde, nome, n, tipo=np.float32): a = np.empty(len(onde) * n, tipo); onde.foreach_get(nome, a); return a.reshape(-1, n) if n > 1 else a
def imagem(n, l, cor): i = bpy.data.images.new(n, l, l, alpha=True, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; return i
def rgba(im, l, arq, f): a = np.empty(l * l * 4, np.float32); im.pixels.foreach_get(a); a = f(a.reshape(l, l, 4)[::-1]); a = np.clip(np.round(a * 255), 0, 255).astype(np.uint8); open(arq, 'wb').write(struct.pack('<II', l, l) + a.tobytes())
def so_cor(m, ao=0): # troca o material pela cor dele, sem luz: o que sai na imagem é a cor pura
    nt = m.node_tree; N, L = nt.nodes, nt.links; P = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); i = P.inputs['Base Color']; e = N.new('ShaderNodeEmission')
    if i.links: L.new(i.links[0].from_socket, e.inputs[0])
    else: e.inputs[0].default_value = i.default_value
    L.new(e.outputs[0], next(n for n in N if n.type == 'OUTPUT_MATERIAL').inputs[0])
def le_exr(f, l): im = bpy.data.images.load(f); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[::-1]
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
if PARTE == 'chao':
    c = bpy.data.objects['Chão']; p = bpy.data.objects['Paredão']; pontos = {}
    for ob in [o for o in bpy.data.objects if o.modifiers.get('Espalhar')]: # onde fica cada coisa: x, y, z, escala (3), giro (3) nos eixos do Blender, e qual peça
        n = ob.modifiers['Espalhar'].node_group.name.split()[1]; me = ob.data; A = me.attributes; k = len(me.vertices); v = vet(me, me.vertices, 'co', 3); e = np.empty(3 * k, np.float32); A['esc'].data.foreach_get('vector', e); r = np.empty(3 * k, np.float32); A['rot'].data.foreach_get('vector', r); i = np.empty(k, np.int32); A['idx'].data.foreach_get('value', i); a = np.concatenate([v, e.reshape(-1, 3), r.reshape(-1, 3), i[:, None].astype(np.float32)], 1).astype(np.float32); a.tofile(f'{OUT}/pontos_{n}.bin'); pontos[n] = k
    me = c.data; v = vet(me, me.vertices, 'co', 3); A = {n: np.empty(len(v), np.float32) for n in ('verde', 'trilha', 'areia')}
    for n in A: me.attributes[n].data.foreach_get('value', A[n])
    np.concatenate([v] + [A[n][:, None] for n in A], 1).astype(np.float32).tofile(OUT + '/chao.bin') # grade inteira: posição no Blender, verde, trilha, areia
    me = p.data; w = np.empty(len(me.vertices), np.float32); me.attributes['peso'].data.foreach_get('value', w); pv = vet(me, me.vertices, 'co', 3)
    # a cor do chão vista de cima, sem luz nenhuma
    X0, Z0, L, R = -100, -92, 200, 4096; limpa({c, p}); cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = L; co.location = (X0 + L / 2, -(Z0 + L / 2), 90); cam.clip_end = 300
    p.hide_render = True; so_cor(c.data.materials[0]); sc.render.resolution_x = sc.render.resolution_y = R; sc.render.resolution_percentage = 100; cy.samples = 1; cy.pixel_filter_type = 'BOX'; cy.max_bounces = 0; sc.render.use_persistent_data = False
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'; sc.render.filepath = OUT + '/chao_cima.exr'; bpy.ops.render.render(write_still=True); diz('cor do chão')
    a = le_exr(OUT + '/chao_cima.exr', R)[..., :3]; a = a.reshape(R // 2, 2, R // 2, 2, 3).mean((1, 3)); a = np.concatenate([srgb(a), np.ones(a.shape[:2] + (1,))], 2); a = np.clip(np.round(a * 255), 0, 255).astype(np.uint8); open(OUT + '/chao_cor.rgba', 'wb').write(struct.pack('<II', R // 2, R // 2) + a.tobytes()); json.dump(dict(pontos=pontos, cima=[X0, Z0, L, R], chao=len(v)), open(OUT + '/chao.json', 'w'))
else:
    LADO = int(os.environ.get('LADO', '2048')); p = bpy.data.objects['Paredão']; fica = {p}; pr = [o for n in ('PAREDAO', 'PEDRA') for o in sorted(bpy.data.collections[n].objects, key=lambda o: o.name)]; fica |= set(pr); limpa(fica); base = sc.collection
    for o in pr:
        if o.name not in base.objects: base.objects.link(o)
        o.hide_render = o.hide_viewport = False; o.location = (0, 0, 0)
    bpy.context.view_layer.update(); baixos = []
    ALVO = {'Paredão': 26000}; vl = bpy.context.view_layer
    for a in [p] + pr:
        me = a.data; nt = sum(len(q.vertices) - 2 for q in me.polygons) if len(me.polygons) < 3e5 else 2 * len(me.polygons); al = ALVO.get(a.name, 620 if a.name in bpy.data.collections['PAREDAO'].objects else 170)
        b = a.copy(); b.data = me.copy(); base.objects.link(b); m = b.modifiers.new('d', 'DECIMATE'); m.ratio = al / nt; dg = bpy.context.evaluated_depsgraph_get(); novo = bpy.data.meshes.new_from_object(b.evaluated_get(dg)); b.modifiers.clear(); b.data = novo; b.name = 'leve ' + a.name; b.scale = a.scale; b.rotation_euler = a.rotation_euler; baixos.append((a, b)); diz(a.name, nt, '→', sum(len(q.vertices) - 2 for q in novo.polygons), [round(x, 2) for x in a.dimensions])
    # abre tudo numa folha só: alisa uma cópia da peça, separa por rumo da face e projeta cada pedaço inteiro, sem esticar nem picar
    from scipy import sparse; from scipy.sparse.csgraph import connected_components
    QUADROS = []; RJ = json.load(open(sys.argv[4] + '.json')) if len(sys.argv) > 4 else None; DF = np.fromfile(sys.argv[4] + '.bin', np.float32).reshape(RJ['nz'], RJ['nx'], 6)[..., 1] if RJ else None
    for ordem, (a, b) in enumerate(baixos):
        me = b.data; me.calc_loop_triangles(); F = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', F); F = F.reshape(-1, 3); LO = np.empty(len(F) * 3, np.int32); me.loop_triangles.foreach_get('loops', LO); LO = LO.reshape(-1, 3); V = vet(me, me.vertices, 'co', 3).astype(float); nv, nf = len(V), len(F)
        e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); W = sparse.coo_matrix((np.ones(2 * len(e)), (np.concatenate([e[:, 0], e[:, 1]]), np.concatenate([e[:, 1], e[:, 0]]))), (nv, nv)).tocsr(); W.data[:] = 1; W = sparse.diags(1 / np.maximum(np.asarray(W.sum(1)).ravel(), 1)) @ W; Q = V.copy()
        for _ in range(24 if a is p else 7): Q = .4 * Q + .6 * (W @ Q)
        nn = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-9)[:, None]; k = 10 if a is p else 4; az = np.arange(k) / k * math.tau; inc = .62 if a is p else 0; DIR = np.stack([np.cos(az) * math.cos(inc), np.sin(az) * math.cos(inc), np.full(k, math.sin(inc))], 1); DIR = np.concatenate([DIR, [[0, 0, 1.]], [[0, 0, -1.]]])
        ch = np.sort(e, 1); ch = ch[:, 0].astype(np.int64) * nv + ch[:, 1]; dono = np.tile(np.arange(nf), 3); o = np.argsort(ch, kind='stable'); ig = np.nonzero(ch[o][1:] == ch[o][:-1])[0]; x, y = dono[o][ig], dono[o][ig + 1]; VZ = sparse.coo_matrix((np.ones(2 * len(x)), (np.r_[x, y], np.r_[y, x])), (nf, nf)).tocsr(); base_ = nn @ DIR.T; lab = base_.argmax(1)
        for it in range(40): H = np.zeros((nf, len(DIR))); H[np.arange(nf), lab] = 1; lab = np.where(base_ < .25, -9, base_ + .42 * (VZ @ H)).argmax(1)
        igual = lab[x] == lab[y]; _, comp = connected_components(sparse.coo_matrix((np.ones(igual.sum()), (x[igual], y[igual])), (nf, nf)), directed=False); u = np.zeros((nf, 3, 2))
        for c in np.unique(comp):
            m = comp == c; d = DIR[lab[m][0]]; r = np.array([-d[1], d[0], 0]) if abs(d[2]) < .9 else np.array([1., 0, 0]); r /= np.linalg.norm(r); s = np.cross(d, r); uv = np.stack([Q[F[m]] @ r, Q[F[m]] @ s], -1); q = np.linalg.norm(np.cross(V[F[m][:, 1]] - V[F[m][:, 0]], V[F[m][:, 2]] - V[F[m][:, 0]]), axis=1).sum() / max(1e-9, np.abs((uv[:, 1, 0] - uv[:, 0, 0]) * (uv[:, 2, 1] - uv[:, 0, 1]) - (uv[:, 1, 1] - uv[:, 0, 1]) * (uv[:, 2, 0] - uv[:, 0, 0])).sum()); uv *= min(1.5, math.sqrt(q)); g = V[F[m]].reshape(-1, 3).mean(0); uv *= 1. if a is not p or DF is None else float(np.clip(1.75 - DF[np.clip(int((-g[1] - RJ['E'][1]) / RJ['s']), 0, RJ['nz'] - 1), np.clip(int((g[0] - RJ['E'][0]) / RJ['s']), 0, RJ['nx'] - 1)] / 11, .5, 1.6)); uv -= uv.reshape(-1, 2).min(0); QUADROS.append([ordem, m, uv, uv.reshape(-1, 2).max(0)])
        b['LO'] = 0; b.data.uv_layers.new(name='folha') if not b.data.uv_layers else None; [b.data.uv_layers.remove(z) for z in list(b.data.uv_layers)[1:]]; b.data.uv_layers.active.name = 'folha'; QUADROS[-1].append(None); baixos[ordem] = (a, b, LO)
    def arruma(k, gap=4):
        sky = [[0, 0, LADO]]; R_ = []
        for i in sorted(range(len(QUADROS)), key=lambda i: -min(QUADROS[i][3])):
            w, h = (int(math.ceil(z * k)) + 2 * gap for z in QUADROS[i][3]); gira = h > w; w, h = (h, w) if gira else (w, h); melhor = None
            for j in range(len(sky)):
                x = sky[j][0]
                if x + w > LADO: break
                y, r, z = 0, w, j
                while r > 0: y = max(y, sky[z][1]); r -= sky[z][2]; z += 1
                if melhor is None or y < melhor[0]: melhor = (y, j, x)
            if melhor is None or melhor[0] + h > LADO: return None
            y, j, x = melhor; R_.append((i, x + gap, y + gap, gira)); r = w
            while r > 0:
                if sky[j][2] <= r: r -= sky[j][2]; del sky[j]
                else: sky[j][0] += r; sky[j][2] -= r; r = 0
            sky.insert(j, [x, y + h, w])
        return R_
    k = 60.
    while (R_ := arruma(k)) is None: k *= .97
    U_ = [np.zeros((len(b.data.loops), 2), np.float32) for _, b, _ in baixos]
    for i, x, y, gira in R_: o, m, uv, *_ = QUADROS[i]; uv = uv[..., ::-1] if gira else uv; U_[o][baixos[o][2][m]] = (uv * k + [x, y]) / LADO
    for (_, b, _), u in zip(baixos, U_): b.data.uv_layers[0].data.foreach_set('uv', u.ravel())
    baixos = [(a, b) for a, b, _ in baixos]; diz('aberto em plano:', len(QUADROS), 'pedaços,', round(k, 1), 'pontos por metro')
    ic, ino = imagem('cor', LADO, 0), imagem('normal', LADO, 0)
    alvo = bpy.data.materials.new('alvo'); alvo.use_nodes = True; N = alvo.node_tree.nodes; tc, tn = N.new('ShaderNodeTexImage'), N.new('ShaderNodeTexImage'); tc.image, tn.image = ic, ino
    for _, b in baixos: b.data.materials.clear(); b.data.materials.append(alvo); b.data.polygons.foreach_set('use_smooth', np.ones(len(b.data.polygons), bool))
    cy.samples = 4; bk = sc.render.bake
    for tipo, no in (('DIFFUSE', tc), ('NORMAL', tn)):
        N.active = no
        for a, b in baixos:
            for o in bpy.data.objects: o.select_set(False); o.hide_render = o not in (a, b)
            a.select_set(True); b.select_set(True); vl.objects.active = b; e = .32 if a is p else .16 if len(a.data.polygons) > 30000 else .07; bpy.ops.object.bake(type=tipo, pass_filter={'COLOR'} if tipo == 'DIFFUSE' else set(), use_selected_to_active=True, cage_extrusion=e, max_ray_distance=e * 2.2, margin=5, use_clear=False, normal_space='TANGENT')
        diz('gravado', tipo)
    rgba(ic, LADO, OUT + '/pedra_cor.rgba', lambda a: np.concatenate([srgb(a[..., :3]), np.ones(a.shape[:2] + (1,))], 2)); rgba(ino, LADO, OUT + '/pedra_nr.rgba', lambda a: np.concatenate([np.where(a[..., 3:] > 0, a[..., :2], .5), np.full(a.shape[:2] + (1,), .92), np.ones(a.shape[:2] + (1,))], 2))
    J = {}; f = open(OUT + '/pedra.bin', 'wb'); at = 0
    for a, b in baixos: # triângulos soltos: posição, normal e uv de cada canto, nos eixos do jogo
        me = b.data; me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', T); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li); v = vet(me, me.vertices, 'co', 3); n = vet(me, me.corner_normals, 'vector', 3); u = vet(me, me.uv_layers[0].data, 'uv', 2); M = np.array(b.matrix_world)[:3, :3] if a is not p else np.eye(3); v = v @ M.T; q = np.concatenate([v[li[T]], n[T], u[T]], 1).astype(np.float32); q.tofile(f); J[a.name] = [at, len(T) // 3]; at += q.nbytes
    json.dump(dict(pecas=J, lado=LADO), open(OUT + '/pedra.json', 'w'))
diz('pronto')
