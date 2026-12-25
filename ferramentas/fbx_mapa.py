# python3 fbx_mapa.py mapa.glb saida.fbx pasta_texturas (precisa do pacote bpy): cenário com cópias e texturas soltas ao lado
import bpy, os, sys
src, out, tex = sys.argv[1:4]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
soltas = {os.path.splitext(f)[0]: os.path.join(tex, f) for f in os.listdir(tex)}
for im in list(bpy.data.images):
    k = im.name.split('.jpg')[0].split('.png')[0].replace('/', '_').replace('#', '_').replace(' ', '_')
    if k in soltas: im.filepath = os.path.abspath(soltas[k]); im.unpack(method='REMOVE') if im.packed_file else None
    else: print('sem arquivo:', im.name)
bpy.ops.export_scene.fbx(filepath=os.path.abspath(out), path_mode='RELATIVE', embed_textures=False, apply_scale_options='FBX_SCALE_UNITS', use_mesh_modifiers=False, mesh_smooth_type='OFF', use_tspace=False, bake_anim=False, add_leaf_bones=False)
print('FBX', os.path.getsize(out) // 1000000, 'MB', len(bpy.data.objects), 'objetos')
