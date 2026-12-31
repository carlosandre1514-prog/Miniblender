// node enc.mjs lista.json : [{de, para, tipo: 'cor'|'fina'|'orm'|'normal'|'dados', q}]. 'cor' é leve, com um tom só a cada 4×4 pontos; 'fina' guarda cor vizinha de cor sem quadradinho na borda
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
// o compressor fica fora do projeto: npm i ktx2-encoder numa pasta qualquer e KTX2_ENCODER=<pasta>/node_modules/ktx2-encoder/dist/node/index.js
const { encodeToKTX2 } = await import(process.env.KTX2_ENCODER ?? 'ktx2-encoder');
const L = JSON.parse(readFileSync(process.argv[2])),
  k = +(process.argv[3] ?? 0),
  n = +(process.argv[4] ?? 1);
for (let i = k; i < L.length; i += n) {
  const { de, para, tipo, q } = L[i];
  if (existsSync(para)) continue;
  const t = Date.now(),
    raw = new Uint8Array(readFileSync(de));
  // .rgba: largura e altura em u32 e os bytes crus
  const w = new DataView(raw.buffer).getUint32(0, true),
    h = new DataView(raw.buffer).getUint32(4, true),
    px = raw.subarray(8);
  const base = {
    imageDecoder: async () => ({ data: px, width: w, height: h }),
    generateMipmap: true,
    isKTX2File: true,
    enableDebug: false,
  };
  const o =
    tipo === 'normal' || tipo === 'dados' // dados: relevo em x e y com outra coisa no terceiro canal
      ? {
          ...base,
          isUASTC: true,
          isNormalMap: tipo === 'normal',
          isPerceptual: false,
          isSetKTX2SRGBTransferFunc: false,
          needSupercompression: true,
          enableRDO: true,
          rdoQualityLevel: q ?? 2,
          uastcLDRQualityLevel: 1,
        }
      : tipo === 'fina'
        ? {
            ...base,
            isUASTC: true,
            isPerceptual: true,
            isSetKTX2SRGBTransferFunc: true,
            needSupercompression: true,
            enableRDO: true,
            rdoQualityLevel: q ?? 1.5,
            uastcLDRQualityLevel: 1,
          }
        : {
            ...base,
            isUASTC: false,
            qualityLevel: q ?? 170,
            compressionLevel: 1,
            isPerceptual: tipo === 'cor',
            isSetKTX2SRGBTransferFunc: tipo === 'cor',
          };
  const d = await encodeToKTX2(new Uint8Array(raw), o);
  writeFileSync(para, d);
  console.log(para.split('/').pop(), tipo, w, (d.length / 1024).toFixed(0) + ' KB', ((Date.now() - t) / 1000).toFixed(1) + ' s');
}
