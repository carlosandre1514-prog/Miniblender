# python3 fbx_personagem.py jogo.glb saida.fbx pasta_texturas [lado_dentro] (precisa do pacote bpy) : personagem com ossos -> FBX com esqueleto, pesos, uma tomada por
# animação e um material por folha de textura. Dentro do FBX vão texturas de lado_dentro px (2048); as inteiras ficam na pasta ao lado
import bpy, sys, os, json, struct, tempfile, unicodedata
import numpy as np
from mathutils import Matrix
src, out, texdir = sys.argv[1:4]; N0 = int(sys.argv[4]) if len(sys.argv) > 4 else 2048; FPS = 60
name = os.path.splitext(os.path.basename(out))[0].replace('_jogo', '')
limpo = lambda s: unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().replace(' ', '_')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = FPS
bpy.ops.import_scene.gltf(filepath=src, bone_heuristic='BLENDER', disable_bone_shape=True, import_shading='NORMALS')
d = open(src, 'rb').read(); J = json.loads(d[20:20 + struct.unpack('<I', d[12:16])[0]]); del d
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); mesh = [o for o in bpy.data.objects if o.type == 'MESH']; vl = bpy.context.view_layer
# repouso: sem animação e com os ossos no lugar
if arm.animation_data:
    arm.animation_data.action = None
    for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for b in arm.pose.bones: b.matrix_basis = Matrix()
vl.update()
# peça solta (arma no coldre) vira malha própria presa a um osso só: o jogo pode escondê-la ou trocá-la
for m in mesh:
    if m.parent_type != 'BONE': continue
    b, W = m.parent_bone, m.matrix_world.copy(); m.parent = None; m.matrix_world = W
    bpy.ops.object.select_all(action='DESELECT'); m.select_set(True); vl.objects.active = m; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    m.vertex_groups.new(name=b).add(range(len(m.data.vertices)), 1.0, 'REPLACE'); m.parent = arm; md = m.modifiers.new('Esqueleto', 'ARMATURE'); md.object = arm
# nomes sem acento nem espaço
troca = {b.name: limpo(b.name) for b in arm.data.bones if limpo(b.name) != b.name}
for a, b in troca.items():
    for m in mesh:
        g = m.vertex_groups.get(a)
        if g: g.name = b
    for ac in bpy.data.actions:
        for l in ac.layers:
            for st in l.strips:
                for cb in st.channelbags:
                    for f in cb.fcurves: f.data_path = f.data_path.replace(f'pose.bones["{a}"]', f'pose.bones["{b}"]')
    arm.data.bones[a].name = b
for m in mesh:
    for a, b in troca.items():
        g = m.vertex_groups.get(a)
        if g: g.name = b
arm.name = arm.data.name = name + '_esqueleto'
for m in mesh: m.name = m.data.name = limpo(m.name if m.parent_type != 'OBJECT' or len(mesh) > 1 and m.name.endswith('_malha') else name + '_malha')
for ac in bpy.data.actions: ac.name = limpo(ac.name); ac.use_fake_user = True
# animações: refaz cada tomada quadro a quadro no esqueleto, só com o que se mexe
ossos = [b.name for b in arm.pose.bones]; dados = {}
arm.animation_data_create()
for ac in list(bpy.data.actions):
    s = next((s for s in ac.slots if s.target_id_type == 'OBJECT'), None)
    if not s: continue
    for b in arm.pose.bones: b.matrix_basis = Matrix(); b.rotation_mode = 'QUATERNION'
    arm.animation_data.action = ac; arm.animation_data.action_slot = s; n = round(ac.frame_range[1]); T = []
    for f in range(n + 1): sc.frame_set(f); T.append([(b.location.copy(), b.rotation_quaternion.copy(), b.scale.copy()) for b in arm.pose.bones])
    dados[ac.name] = T
arm.animation_data.action = None
for ac in list(bpy.data.actions): bpy.data.actions.remove(ac)
for k, T in dados.items():
    ac = bpy.data.actions.new(k); ac.use_fake_user = True; sl = ac.slots.new('OBJECT', arm.name); cb = ac.layers.new('Base').strips.new(type='KEYFRAME').channelbag(sl, ensure=True); n = len(T)
    for i, b in enumerate(ossos):
        q = np.array([list(t[i][1]) for t in T]); 
        for f in range(1, n):
            if q[f] @ q[f - 1] < 0: q[f] *= -1
        for campo, v in (('location', np.array([list(t[i][0]) for t in T])), ('rotation_quaternion', q), ('scale', np.array([list(t[i][2]) for t in T]))):
            for c in range(v.shape[1]):
                fc = cb.fcurves.new(f'pose.bones["{b}"].{campo}', index=c, group_name=b); fc.keyframe_points.add(n); xy = np.empty(2 * n, np.float32); xy[0::2] = np.arange(n); xy[1::2] = v[:, c]; fc.keyframe_points.foreach_set('co', xy); fc.update()
    arm.animation_data.action = ac; arm.animation_data.action_slot = sl
arm.animation_data.action = None
for b in arm.pose.bones: b.matrix_basis = Matrix()
sc.frame_set(0); vl.update()
# texturas de cada folha: PNG inteiras na pasta e, dentro do FBX, as do lado pedido
os.makedirs(texdir, exist_ok=True); so_fbx = tempfile.mkdtemp()
def pix(t):
    i = bpy.data.images[J['images'][J['textures'][t]['source']]['name']]; w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(h, w, 4)
def save(nome, a, srgb=False, pasta=texdir):
    h, w = a.shape[:2]; i = bpy.data.images.new(nome, w, h, alpha=bool((a[..., 3] < .999).any())); i.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    i.pixels.foreach_set(a.astype(np.float32).ravel()); i.filepath_raw = os.path.join(pasta, nome + '.png'); i.file_format = 'PNG'; i.save(); return i
def menor(a):
    while a.shape[0] > N0: a = (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4
    return a
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); enc = lambda o: np.clip(np.where(o <= .0031308, o * 12.92, 1.055 * np.maximum(o, 1e-9) ** (1 / 2.4) - .055), 0, 1)
folhas = {}
for g in J['materials']:
    P = g['pbrMetallicRoughness']; k = P['baseColorTexture']['index']; folhas.setdefault(k, dict(g=g, mats=[]))['mats'].append(g['name'])
# direção de cada ponto no repouso, para pintar no FBX o reflexo que o material antigo dele não guarda
alvos = {}
sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.device = 'CPU'; sc.render.bake.margin = 6
for m in bpy.data.materials:
    if not m.use_nodes: continue
    k = next((k for k, f in folhas.items() if m.name in f['mats']), None)
    if k is None: continue
    if k not in alvos: alvos[k] = bpy.data.images.new(f'alvo{k}', 1024, 1024, float_buffer=True, is_data=True); alvos[k].generated_color = (.5, .5, 1, 1)
    ta = m.node_tree.nodes.new('ShaderNodeTexImage'); ta.image = alvos[k]; ta.name = 'alvo'; m.node_tree.nodes.active = ta; ta.select = True
for i, m in enumerate(mesh):
    bpy.ops.object.select_all(action='DESELECT'); m.select_set(True); vl.objects.active = m; bpy.ops.object.bake(type='NORMAL', normal_space='OBJECT', use_clear=i == 0)
de = lambda v, m, l: np.exp(-((v - m) / l) ** 2); pesos = []
for k, f in folhas.items():
    g = f['g']; P = g['pbrMetallicRoughness']; tag = limpo(J['images'][J['textures'][k]['source']]['name']).removesuffix('_cor')
    c = pix(k); save(tag + '_cor', c, True); c = menor(c)
    n = pix(g['normalTexture']['index']); save(tag + '_normal', n); q = menor(n)[..., :3] * 2 - 1; q /= np.maximum(1e-6, np.linalg.norm(q, axis=2, keepdims=True)); n = np.ones_like(c); n[..., :3] = q * .5 + .5; I = {'normal': save(tag + '_normal', n, False, so_fbx)}; del q
    r = pix(P['metallicRoughnessTexture']['index']); save(tag + '_orm', r); u = np.ones_like(r); u[..., :3] = r[..., 2:3]; u[..., 3] = 1 - r[..., 1]; save(tag + '_unity_metal_suavidade', u); del u; r = menor(r)
    L = None
    if g.get('emissiveTexture'): L = pix(g['emissiveTexture']['index']).copy(); L[..., 3] = 1; save(tag + '_luz', L, True); L = menor(L); I['luz'] = save(tag + '_luz', L, True, so_fbx)
    a = np.empty(1024 * 1024 * 4, np.float32); alvos[k].pixels.foreach_get(a); a = a.reshape(1024, 1024, 4)[..., 2] * 2 - 1; e = c.shape[0] // 1024; up = np.repeat(np.repeat(a, e, 0), e, 1) if e > 1 else a
    # estúdio simples: teto claro, faixa de luz alta, lateral média, chão escuro; só o metal reflete isso
    luz = 0.55 + 0.35 * np.clip(up, 0, 1) + 1.5 * de(up, .55, .20) + 0.35 * de(up, -.05, .22) - 0.25 * np.clip(-up, 0, 1)
    l = lin(c[..., :3]); me = r[..., 2:3]; ru = r[..., 1:2]; ao = r[..., 0:1]; br = luz[..., None] * (1 - ru) + (0.8 + 0.3 * np.clip(up, -1, 1)[..., None]) * ru
    o = l * (.35 + .65 * ao) * ((1 - me) * 1.35 + me * br * 1.45)
    q = c.copy(); q[..., :3] = enc(o); I['cor'] = save(tag + '_cor_pronta', q, True, so_fbx)
    es = np.ones_like(c); es[..., :3] = np.clip(.04 * (1 - me) + (.25 + .5 * me) * me * (1 - ru), 0, 1); I['especular'] = save(tag + '_especular', es, False, so_fbx); f['I'] = I; f['tag'] = tag
for m in bpy.data.materials:
    f = next((f for f in folhas.values() if m.name in f['mats']), None)
    if not f: continue
    G = next(g for g in J['materials'] if g['name'] == m.name); nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(bs.outputs[0], o.inputs[0]); I = f['I']
    def tex(k, to, saida=0):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = I[k]; nt.links.new(t.outputs[saida], to); return t
    tc = tex('cor', bs.inputs['Base Color']); nm = nt.nodes.new('ShaderNodeNormalMap'); tex('normal', nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal']); tex('especular', bs.inputs['Specular Tint'])
    if G.get('alphaMode') in ('BLEND', 'MASK'): nt.links.new(tc.outputs[1], bs.inputs['Alpha'])
    if 'luz' in I: tex('luz', bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1
    bs.inputs['Metallic'].default_value = 0; bs.inputs['Roughness'].default_value = .62; bs.inputs['Specular IOR Level'].default_value = .5; m.name = limpo(m.name)
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.fbx(filepath=out, object_types={'ARMATURE', 'MESH'}, axis_forward='-Z', axis_up='Y', apply_scale_options='FBX_SCALE_ALL', add_leaf_bones=False, primary_bone_axis='Y', secondary_bone_axis='X',
    mesh_smooth_type='OFF', use_tspace=False, use_triangles=True, bake_anim=True, bake_anim_use_all_actions=True, bake_anim_use_nla_strips=False, bake_anim_use_all_bones=True, bake_anim_force_startend_keying=True, bake_anim_step=1, bake_anim_simplify_factor=0, path_mode='COPY', embed_textures=True)
print('OK', out, round(os.path.getsize(out) / 1e6, 1), 'MB', {k: len(v) for k, v in dados.items()}, 'tri', [(m.name, len(m.data.polygons), len(m.data.materials)) for m in mesh], 'ossos', len(ossos))
