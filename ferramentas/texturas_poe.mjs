// leva2.mjs entrada.glb pasta saida.glb : troca as imagens por KTX2 e comprime malha e animações
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions';
import { dedup, prune, resample, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { readFileSync, statSync } from 'node:fs';
const [ent, dir, sai] = process.argv.slice(2);
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }),
  d = await io.read(ent);
d.getRoot()
  .listTextures()
  .forEach((t, i) => t.setImage(new Uint8Array(readFileSync(`${dir}/${i}.ktx2`))).setMimeType('image/ktx2'));
d.createExtension(KHRTextureBasisu).setRequired(true);
if (process.argv[5] === 'so-malha')
  d.getRoot()
    .listAnimations()
    .forEach((a) => {
      a.listChannels().forEach((c) => c.dispose());
      a.listSamplers().forEach((c) => c.dispose());
      a.dispose();
    });
await d.transform(
  resample({ tolerance: 1e-5 }),
  dedup(),
  meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14 }),
);
await io.write(sai, d);
console.log(
  sai.split('/').pop(),
  (statSync(sai).size / 1e6).toFixed(2) + ' MB',
  d
    .getRoot()
    .listAnimations()
    .map((a) => a.getName())
    .join(' | '),
);
