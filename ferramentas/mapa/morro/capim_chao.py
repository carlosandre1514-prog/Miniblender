"""O chão de capim visto de cima, em ladrilho que se repete: as touceiras de verdade da biblioteca, fotografadas (cor e altura).
python capim_chao.py nat.blend saida   → saida/cor_capim.rgba, nr_capim.rgba e a entrada dele em padroes.json"""
import bpy, sys, os, json, math, struct
import numpy as np
ARQ, OUT = sys.argv[1:3]; bpy.ops.wm.open_mainfile(filepath=os.path.abspath(ARQ)); sc = bpy.context.scene; T, L, r = 2.2, 1024, np.random.default_rng(3); P = [bpy.data.objects[f'Capim {i}'] for i in (1, 2, 3, 6)] + [bpy.data.objects[f'Taioba 2'], bpy.data.objects['Samambaia 2']]
for o in list(sc.collection.objects): sc.collection.objects.unlink(o)
for c in list(sc.collection.children): sc.collection.children.unlink(c)
for m in bpy.data.materials: # só a cor, com a sombra do pé da touceira
    N_, Lk = m.node_tree.nodes, m.node_tree.links; p = next((q for q in N_ if q.type == 'BSDF_PRINCIPLED'), None)
    if not p or not p.inputs['Base Color'].links: continue
    ao = N_.new('ShaderNodeAmbientOcclusion'); ao.samples = 6; ao.inputs['Distance'].default_value = .16; mr = N_.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .1; mr.inputs[2].default_value = .8; mr.inputs[3].default_value = .28; mr.inputs[4].default_value = 1.1; Lk.new(ao.outputs[1], mr.inputs[0]); mx = N_.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; Lk.new(p.inputs['Base Color'].links[0].from_socket, mx.inputs[6]); Lk.new(mr.outputs[0], mx.inputs[7]); e = N_.new('ShaderNodeEmission'); Lk.new(mx.outputs[2], e.inputs[0]); Lk.new(e.outputs[0], next(q for q in N_ if q.type == 'OUTPUT_MATERIAL').inputs[0])
n = 900
for i in range(n):
    x, y = r.uniform(0, T, 2); g, k = r.uniform(0, 6.283), r.uniform(.6, 1.15); q = P[r.choice(6, p=[.3, .24, .28, .16, .01, .01])]; k *= .5 if q.name[0] != 'C' else 1
    for dx in (-T, 0, T):
        for dy in (-T, 0, T):
            if -.5 < x + dx < T + .5 and -.5 < y + dy < T + .5: o = bpy.data.objects.new('c', q.data); o.location = (x + dx, y + dy, 0); o.rotation_euler = (0, 0, g); o.scale = (k, k, k); sc.collection.objects.link(o)
m = bpy.data.materials.new('terra'); m.use_nodes = True; e = m.node_tree.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (.035, .034, .016, 1); m.node_tree.links.new(e.outputs[0], m.node_tree.nodes['Material Output'].inputs[0]); me = bpy.data.meshes.new('t'); me.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); me.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('t', me))
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = T; co.location = (T / 2, T / 2, 5); sc.render.resolution_x = sc.render.resolution_y = L; sc.render.resolution_percentage = 100; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.use_denoising = False; cy.use_adaptive_sampling = False; cy.max_bounces = 0; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('FIOS', '4')); sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '32'
def foto(n, s): cy.samples = s; sc.render.filepath = f'{OUT}/{n}.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath); a = np.empty(L * L * 4, np.float32); im.pixels.foreach_get(a); os.remove(sc.render.filepath); return a.reshape(L, L, 4)[::-1]
cor = foto('c', 24)[..., :3]
z = bpy.data.materials.new('alt'); z.use_nodes = True; N_, Lk = z.node_tree.nodes, z.node_tree.links; g = N_.new('ShaderNodeNewGeometry'); s = N_.new('ShaderNodeSeparateXYZ'); e = N_.new('ShaderNodeEmission'); Lk.new(g.outputs['Position'], s.inputs[0]); Lk.new(s.outputs[2], e.inputs[0]); Lk.new(e.outputs[0], N_['Material Output'].inputs[0]); sc.view_layers[0].material_override = z; h = foto('z', 8)[..., 0]
from scipy import ndimage as ndi
h = ndi.gaussian_filter(np.clip(h, 0, .3), 1.6, mode='wrap'); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * T / L); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * T / L); Nn = np.stack([-gx * .22, gy * .22, np.ones_like(h)], -1); Nn = Nn.reshape(L // 2, 2, L // 2, 2, 3).mean((1, 3)); Nn /= np.linalg.norm(Nn, axis=-1, keepdims=True)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
def grava(f, a): a = np.clip(np.round(a * 255), 0, 255).astype(np.uint8); open(f, 'wb').write(struct.pack('<II', a.shape[1], a.shape[0]) + a.tobytes())
grava(OUT + '/cor_capim.rgba', np.concatenate([srgb(cor), np.zeros((L, L, 1))], 2)); grava(OUT + '/nr_capim.rgba', np.concatenate([Nn[..., :2] * .5 + .5, np.full((L // 2, L // 2, 1), .95), np.ones((L // 2, L // 2, 1))], 2))
M = json.load(open(OUT + '/padroes.json')); M['capim'] = dict(media=cor.mean((0, 1)).round(4).tolist(), tinta=0, aspera=.95, metal=0, relevo=round(float(np.abs(Nn[..., :2]).mean()), 4)); json.dump(M, open(OUT + '/padroes.json', 'w')); print(M['capim'])
