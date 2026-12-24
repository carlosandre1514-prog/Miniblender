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
mute()
rest = {o.name: o.matrix_world.copy() for o in empt}
# amostra cada clipe
data = {}
for act in list(bpy.data.actions):
    mute(); n = round(act.frame_range[1])
    for s in act.slots:
        o = bpy.data.objects.get(s.name_display)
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
body = bpy.context.view_layer.objects.active; body.name = body.data.name = name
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
im = {i.name: i for i in bpy.data.images}; g = J['materials'][0]; P = g['pbrMetallicRoughness']
imgs = sorted(im)
def pix(t):
    i = bpy.data.images[imgs[J['textures'][t]['source']]]; w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(h, w, 4)
so_fbx = tempfile.mkdtemp()  # mapas separados: só vão dentro do FBX
def save(tag, a, srgb=False, pasta=texdir):
    h, w = a.shape[:2]; i = bpy.data.images.new(f'{name}_{tag}', w, h, alpha=bool((a[..., 3] < 1).any())); i.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    i.pixels.foreach_set(a.astype(np.float32).ravel()); i.filepath_raw = os.path.join(pasta, f'{name}_{tag}.png'); i.file_format = 'PNG'; i.save(); return i
c = pix(P['baseColorTexture']['index']); n = pix(g['normalTexture']['index']); r = pix(P['metallicRoughnessTexture']['index'])
def gray(ch): q = np.ones_like(r); q[..., :3] = ch[..., None]; return q
I = {'cor': save('cor', c, True), 'normal': save('normal', n), 'metal': save('metal', gray(r[..., 2]), pasta=so_fbx), 'rugosidade': save('rugosidade', gray(r[..., 1]), pasta=so_fbx)}
save('orm', r); q = n.copy(); q[..., 1] = 1 - q[..., 1]; save('normal_directx', q)
u = gray(r[..., 2]); u[..., 3] = 1 - r[..., 1]; save('unity_metal_suavidade', u)
nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(bs.outputs[0], o.inputs[0])
def tex(k, to):
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = I[k]; nt.links.new(t.outputs[0], to)
tex('cor', bs.inputs['Base Color']); tex('metal', bs.inputs['Metallic']); tex('rugosidade', bs.inputs['Roughness'])
nm = nt.nodes.new('ShaderNodeNormalMap'); tex('normal', nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
mat.name = name
bpy.ops.export_scene.fbx(filepath=out, object_types={'ARMATURE', 'MESH'}, axis_forward='-Z', axis_up='Y', apply_scale_options='FBX_SCALE_ALL', add_leaf_bones=False, primary_bone_axis='Y', secondary_bone_axis='X',
    mesh_smooth_type='OFF', use_tspace=True, use_triangles=True, bake_anim=True, bake_anim_use_all_actions=True, bake_anim_use_nla_strips=False, bake_anim_use_all_bones=True, bake_anim_force_startend_keying=True, bake_anim_step=1, bake_anim_simplify_factor=0, path_mode='COPY', embed_textures=True)
print('OK', out, round(os.path.getsize(out) / 1e6, 1), 'MB', {k: len(v) for k, v in data.items()}, 'tri', len(body.data.polygons))
