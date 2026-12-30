# python3 fbx.py jogo.glb saida.fbx pasta_texturas (precisa do pacote bpy) : nós animados -> um esqueleto, uma malha, um material e uma tomada por animação
import bpy, sys, os, json, struct, tempfile, unicodedata
import numpy as np
from mathutils import Matrix, Vector, Quaternion
src, out, texdir = sys.argv[1:4]; FPS = 60
name = os.path.splitext(os.path.basename(out))[0].replace('_jogo', '')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = FPS
bpy.ops.import_scene.gltf(filepath=src)
d = open(src, 'rb').read(); J = json.loads(d[20:20 + struct.unpack('<I', d[12:16])[0]])
RB = {}
for n in J['nodes']:
    t = n.get('translation', [0, 0, 0]); q = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1])
    RB[n['name']] = Matrix.LocRotScale(Vector((t[0], -t[2], t[1])), Quaternion((q[3], q[0], -q[2], q[1])), Vector((s[0], s[2], s[1])))
empt = [o for o in bpy.data.objects if o.type == 'EMPTY']; mesh = [o for o in bpy.data.objects if o.type == 'MESH']
def mute():
    for o in empt:
        if o.animation_data:
            o.animation_data.action = None
            for t in o.animation_data.nla_tracks: t.mute = True
        o.matrix_basis = RB[o.name]
    bpy.context.view_layer.update()
# nomes sem espaço, e a malha com nome próprio: osso e malha de mesmo nome fazem a animação cair no alvo errado
for o in empt: o.name = o.name.replace(' ', '_')
RB = {k.replace(' ', '_'): v for k, v in RB.items()}
rest = {o.name: o.matrix_world.copy() for o in empt}
# amostra cada clipe
data = {}
for act in list(bpy.data.actions):
    mute(); n = round(act.frame_range[1])
    for s in act.slots:
        o = bpy.data.objects.get(s.name_display.replace(' ', '_'))
        if o: o.animation_data_create(); o.animation_data.action = act; o.animation_data.action_slot = s
    data[act.name] = []
    for f in range(n + 1):
        sc.frame_set(f); data[act.name].append({o.name: o.matrix_world.copy() for o in empt})
mute()
# esqueleto com repouso alinhado ao mundo: os eixos dos ossos são os do modelo
ad = bpy.data.armatures.new(name + '_esqueleto'); arm = bpy.data.objects.new(name + '_esqueleto', ad); sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for o in empt:
    b = ad.edit_bones.new(o.name); p = rest[o.name].to_translation(); b.head = p; b.tail = p + Vector((0, .02, 0)); b.roll = 0
for o in empt:
    if o.parent and o.parent.type == 'EMPTY': ad.edit_bones[o.name].parent = ad.edit_bones[o.parent.name]
bpy.ops.object.mode_set(mode='OBJECT')
# malha única com peso rígido
for m in mesh:
    b = m.parent.name; W = m.matrix_world.copy(); m.parent = None; m.matrix_world = W
    g = m.vertex_groups.new(name=b); g.add(range(len(m.data.vertices)), 1.0, 'REPLACE')
bpy.ops.object.select_all(action='DESELECT')
for m in mesh: m.select_set(True)
bpy.context.view_layer.objects.active = mesh[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join()
body = bpy.context.view_layer.objects.active; body.name = body.data.name = name + '_malha'
body.parent = arm; md = body.modifiers.new('Esqueleto', 'ARMATURE'); md.object = arm
for o in empt: bpy.data.objects.remove(o)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
# clipes no esqueleto
order = []
def walk(b):
    order.append(b.name)
    for c in b.children: walk(c)
for b in ad.bones:
    if not b.parent: walk(b)
loc = {b.name: b.matrix_local.copy() for b in ad.bones}; off = {k: rest[k].inverted() @ loc[k] for k in loc}
arm.animation_data_create()
for k, T in data.items():
    act = bpy.data.actions.new(unicodedata.normalize('NFD', k).encode('ascii', 'ignore').decode().replace(' ', '_')); act.use_fake_user = True; arm.animation_data.action = act; last = {}
    for f, W in enumerate(T):
        for b in order:
            pb = arm.pose.bones[b]; pb.rotation_mode = 'QUATERNION'; par = ad.bones[b].parent
            P = W[b] @ off[b]
            M = (loc[par.name].inverted() @ loc[b]).inverted() @ (W[par.name] @ off[par.name]).inverted() @ P if par else loc[b].inverted() @ P
            t, q, s = M.decompose()
            if b in last: q.make_compatible(last[b])
            last[b] = q; pb.location = t; pb.rotation_quaternion = q; pb.scale = s
            for c in ('location', 'rotation_quaternion', 'scale'): pb.keyframe_insert(c, frame=f)
arm.animation_data.action = None
for pb in arm.pose.bones: pb.matrix_basis = Matrix()
# texturas: juntas (GLB/Unreal) e separadas
os.makedirs(texdir, exist_ok=True)
mat = body.data.materials[0]; nt = mat.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
g = J['materials'][0]; P = g['pbrMetallicRoughness']; so_fbx = tempfile.mkdtemp()  # mapas separados: só vão dentro do FBX
def pix(t):
    # a figura sai direto do GLB, pelo número: pelo nome, uma acaba no lugar da outra
    k = J['textures'][t]['source']; v = J['bufferViews'][J['images'][k]['bufferView']]; o = 28 + struct.unpack('<I', d[12:16])[0] + v.get('byteOffset', 0); f = os.path.join(so_fbx, f'figura{k}'); open(f, 'wb').write(d[o:o + v['byteLength']])
    i = bpy.data.images.load(f); w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(h, w, 4)
def save(tag, a, srgb=False, pasta=texdir):
    h, w = a.shape[:2]; i = bpy.data.images.new(f'{name}_{tag}', w, h, alpha=bool((a[..., 3] < 1).any())); i.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    i.pixels.foreach_set(a.astype(np.float32).ravel()); i.filepath_raw = os.path.join(pasta, f'{name}_{tag}.png'); i.file_format = 'PNG'; i.save(); return i
c = pix(P['baseColorTexture']['index']); n = pix(g['normalTexture']['index']); r = pix(P['metallicRoughnessTexture']['index'])
mn = n[::16, ::16, :3].mean((0, 1)); assert abs(mn[0] - .5) < .1 and abs(mn[1] - .5) < .1 and mn[2] > .85, f'a figura de relevo não parece um relevo: {mn}'
def gray(ch): q = np.ones_like(r); q[..., :3] = ch[..., None]; return q
save('cor', c, True); I = {'normal': save('normal', n)}
save('orm', r); q = n.copy(); q[..., 1] = 1 - q[..., 1]; save('normal_directx', q)
u = gray(r[..., 2]); u[..., 3] = 1 - r[..., 1]; save('unity_metal_suavidade', u)
luz_t = g.get('emissiveTexture')
if luz_t: ez = pix(luz_t['index']).copy(); ez[..., 3] = 1; I['luz'] = save('luz', ez, True)  # partes que brilham sozinhas
nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(bs.outputs[0], o.inputs[0])
# O FBX só guarda materiais antigos (cor e brilho): metal cru vira cinza fosco em quase todo visualizador.
# Por isso a cor que vai dentro dele já leva o reflexo suave do aço; as texturas de verdade ficam na pasta ao lado.
def tex(k, to):
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = I[k]; nt.links.new(t.outputs[0], to); return t
nm = nt.nodes.new('ShaderNodeNormalMap'); tex('normal', nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
N0 = min(2048, c.shape[0]); alvo = bpy.data.images.new('alvo', N0, N0, float_buffer=True, is_data=True)
ta = nt.nodes.new('ShaderNodeTexImage'); ta.image = alvo; nt.nodes.active = ta; ta.select = True
sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.render.bake.margin = 8
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.bake(type='NORMAL', normal_space='OBJECT')
q = np.empty(N0 * N0 * 4, np.float32); alvo.pixels.foreach_get(q); q = q.reshape(N0, N0, 4)[..., :3] * 2 - 1
rep = c.shape[0] // N0; q = np.repeat(np.repeat(q, rep, 0), rep, 1); q /= np.maximum(1e-6, np.linalg.norm(q, axis=2, keepdims=True))
up = q[..., 2]; de = lambda v, m, l: np.exp(-((v - m) / l) ** 2)
# estúdio simples: teto claro, faixa de luz alta, lateral média, chão escuro; o aço reflete isso, a madeira quase nada
luz = 0.55 + 0.35 * np.clip(up, 0, 1) + 1.5 * de(up, .55, .20) + 0.35 * de(up, -.05, .22) - 0.25 * np.clip(-up, 0, 1)
lin = np.where(c[..., :3] <= .04045, c[..., :3] / 12.92, ((c[..., :3] + .055) / 1.055) ** 2.4)
me = r[..., 2:3]; ru = r[..., 1:2]; ao = r[..., 0:1]
brilho = luz[..., None] * (1 - ru) + (0.8 + 0.3 * np.clip(up, -1, 1)[..., None]) * ru
cz = lin.mean(2, keepdims=True); base = lin * (1 - me) * .86 + cz * (1 - me) * .14 + lin * me
o = base * (.35 + .65 * ao) * ((1 - me) * 1.35 + me * brilho * 1.45) + .02 * (1 - me) * ao * (luz[..., None] * (1 - ru) + .9 * ru)
if luz_t:
    ez = np.repeat(np.repeat(ez, c.shape[0] // ez.shape[0], 0), c.shape[1] // ez.shape[1], 1)[..., :3]; o = np.maximum(o, ez ** 2.2)
L0 = c.copy(); L0[..., :3] = np.clip(np.where(o <= .0031308, o * 12.92, 1.055 * np.maximum(o, 1e-9) ** (1 / 2.4) - .055), 0, 1)
I['pronta'] = save('cor_pronta', L0, True, so_fbx)
es = np.ones_like(c); es[..., :3] = np.clip(.04 * (1 - me) + (.25 + .5 * me) * me * (1 - ru), 0, 1); I['especular'] = save('especular', es, False, so_fbx)
nt.nodes.remove(ta)
tex('pronta', bs.inputs['Base Color']); tex('especular', bs.inputs['Specular Tint']); bs.inputs['Metallic'].default_value = 0;
if luz_t: tex('luz', bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1
bs.inputs['Roughness'].default_value = .42; bs.inputs['Specular IOR Level'].default_value = .5
mat.name = name
bpy.ops.export_scene.fbx(filepath=out, object_types={'ARMATURE', 'MESH'}, axis_forward='-Z', axis_up='Y', apply_scale_options='FBX_SCALE_ALL', add_leaf_bones=False, primary_bone_axis='Y', secondary_bone_axis='X',
    mesh_smooth_type='OFF', use_tspace=True, use_triangles=True, bake_anim=True, bake_anim_use_all_actions=True, bake_anim_use_nla_strips=False, bake_anim_use_all_bones=True, bake_anim_force_startend_keying=True, bake_anim_step=1, bake_anim_simplify_factor=0, path_mode='COPY', embed_textures=True)
print('OK', out, round(os.path.getsize(out) / 1e6, 1), 'MB', {k: len(v) for k, v in data.items()}, 'tri', len(body.data.polygons))
