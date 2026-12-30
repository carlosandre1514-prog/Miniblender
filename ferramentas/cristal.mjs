// Traz para o jogo uma arma do pacote da vitrine (arma.json): malha, eixos e animações viram um GLB igual ao das outras armas.
// node ferramentas/cristal.mjs arma.json pasta-das-texturas saida.glb NOME --lado 2048 [--tri 1] [--erro 0.004] [--verniz 1]
//   a pasta tem cor_<lado>.ktx2, orm_<lado>.ktx2, luz_<lado>.ktx2 e normal.ktx2
// O que é cristal sai num material à parte (NOME_CRISTAL): é nele que o jogo põe a energia por dentro; o resto é NOME_PEDRA.
// Nas armas com pedra lapidada (arma.json com "gema") os dois são NOME_GEMA, que o jogo acende por dentro, e NOME_METAL.
import { readFileSync, writeFileSync } from 'node:fs';
import { unzlibSync } from 'fflate';
import { dieta } from './dieta.mjs';

const [, , de, pasta, para, NOME, ...r] = process.argv,
  o = { lado: 2048, tri: 1, erro: 0.004, verniz: 0 };
for (let i = 0; i < r.length; i += 2) o[r[i].slice(2)] = +r[i + 1];
const F = JSON.parse(readFileSync(de, 'utf8')),
  tudo = unzlibSync(Buffer.from(F.dados, 'base64')),
  /** peças de cristal, pelo nome que têm na receita */ VIDRO = /cristal|cristais|espinhos|escamas acesas/i;
let at = 0;
const pega = (n) => tudo.subarray(at, (at += n));
/** desfaz as diferenças entre vizinhos: w medidas por vértice, guardadas de passo em passo */
function le(saida, n, w, passo, largo) {
  const m = largo ? 65535 : 255;
  for (let c = 0; c < w; c++) {
    const lo = pega(n),
      hi = largo ? pega(n) : null;
    let v = 0;
    for (let i = 0; i < n; i++) {
      const z = hi ? lo[i] | (hi[i] << 8) : lo[i];
      v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & m;
      saida[i * passo + c] = v;
    }
  }
  return saida;
}

/* ---------- o arquivo ---------- */
const partes = [],
  J = {
    asset: { version: '2.0', generator: 'Forja Game 3D' },
    extensionsUsed: ['KHR_mesh_quantization', 'KHR_texture_basisu', 'EXT_meshopt_compression', 'KHR_materials_emissive_strength'],
    extensionsRequired: ['KHR_mesh_quantization', 'KHR_texture_basisu', 'EXT_meshopt_compression'],
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [],
    meshes: [],
    accessors: [],
    bufferViews: [],
    images: [],
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }],
    textures: [],
    materials: [],
    animations: [],
  };
let tam = 0;
function vista(d, extra = {}) {
  const f = (8 - (tam % 8)) % 8;
  if (f) partes.push(Buffer.alloc(f));
  tam += f;
  partes.push(Buffer.from(d.buffer, d.byteOffset, d.byteLength));
  J.bufferViews.push({ buffer: 0, byteOffset: tam, byteLength: d.byteLength, ...extra });
  tam += d.byteLength;
  return J.bufferViews.length - 1;
}
const GL = { Int8Array: 5120, Int16Array: 5122, Uint16Array: 5123, Uint32Array: 5125, Float32Array: 5126 };
function acessor(d, type, count, stride, extra = {}) {
  J.accessors.push({
    type,
    componentType: GL[d.constructor.name],
    count,
    bufferView: vista(d, stride ? { byteStride: stride } : {}),
    byteOffset: 0,
    ...extra,
  });
  return J.accessors.length - 1;
}

/* ---------- texturas e materiais ---------- */
for (const f of [`cor_${o.lado}`, `orm_${o.lado}`, `luz_${o.lado}`, 'normal']) {
  J.images.push({ mimeType: 'image/ktx2', bufferView: vista(new Uint8Array(readFileSync(`${pasta}/${f}.ktx2`))) });
  J.textures.push({ sampler: 0, extensions: { KHR_texture_basisu: { source: J.images.length - 1 } } });
}
const lapidada = !!F.gema,
  vidrada = (p) => (lapidada ? !!p.gema : p.tem.some((t) => VIDRO.test(t)));
const base = {
  pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicRoughnessTexture: { index: 1 } },
  occlusionTexture: { index: 1 },
  emissiveTexture: { index: 2 },
  emissiveFactor: [1, 1, 1],
  normalTexture: { index: 3 },
};
const forca = { KHR_materials_emissive_strength: { emissiveStrength: F.brilho } };
J.materials.push(
  {
    name: NOME + (lapidada ? '_GEMA' : '_CRISTAL'),
    ...base,
    extensions: { ...forca, ...(o.verniz ? { KHR_materials_clearcoat: { clearcoatFactor: 0.45, clearcoatRoughnessFactor: 0.04 } } : {}) },
  },
  { name: NOME + (lapidada ? '_METAL' : '_PEDRA'), ...base, extensions: forca },
);
if (o.verniz) J.extensionsUsed.push('KHR_materials_clearcoat');

/* ---------- peças ---------- */
const nos = new Map(),
  /** metros por unidade guardada, de -1 a 1 */ escala = F.escala * 32767;
for (const q of F.nos) {
  nos.set(q.id, J.nodes.length);
  const n = { name: q.id };
  if (q.em.some(Boolean)) n.translation = q.em;
  if (q.giro.some((x, i) => x !== +(i === 3))) n.rotation = q.giro;
  if (q.tam.some((x) => x !== 1)) n.scale = q.tam;
  J.nodes.push(n);
}
for (const q of F.nos) {
  if (q.pai) (J.nodes[nos.get(q.pai)].children ??= []).push(nos.get(q.id));
  if (!q.malha) continue;
  const { v: n, i: k } = q.malha,
    P = le(new Int16Array(4 * n), n, 3, 4, true),
    N = le(new Int16Array(4 * n), n, 3, 4, true),
    U = le(new Uint16Array(2 * n), n, 2, 2, true),
    T = le(new Int8Array(4 * n), n, 4, 4, false),
    [a, b, c] = [pega(k), pega(k), pega(k)],
    I = new Uint32Array(k);
  for (let i = 0, topo = 0; i < k; i++) {
    const e = a[i] | (b[i] << 8) | (c[i] << 16);
    I[i] = topo - e;
    if (!e) topo++;
  }
  const lo = [9, 9, 9],
    hi = [-9, -9, -9];
  for (let i = 0; i < n; i++)
    for (let e = 0; e < 3; e++) {
      lo[e] = Math.min(lo[e], P[4 * i + e]);
      hi[e] = Math.max(hi[e], P[4 * i + e]);
    }
  const attributes = {
      POSITION: acessor(P, 'VEC3', n, 8, { normalized: true, min: lo, max: hi }),
      NORMAL: acessor(N, 'VEC3', n, 8, { normalized: true }),
      TEXCOORD_0: acessor(U, 'VEC2', n, 4, { normalized: true }),
      TANGENT: acessor(T, 'VEC4', n, 4, { normalized: true }),
    },
    primitives = [];
  for (const [material, vidro] of [
    [0, true],
    [1, false],
  ]) {
    // o que não tem cristal nenhum fica num pedaço só
    const X = [];
    for (const p of q.pecas) if (vidrada(p) === vidro) for (let i = p.i; i < p.i + p.n; i++) X.push(I[i]);
    if (X.length)
      primitives.push({ attributes: { ...attributes }, indices: acessor(Uint32Array.from(X), 'SCALAR', X.length, 0), material });
  }
  J.meshes.push({ name: q.id + '_malha', primitives });
  J.nodes.push({ name: q.id + '_malha', mesh: J.meshes.length - 1, scale: [escala, escala, escala] });
  (J.nodes[nos.get(q.id)].children ??= []).push(J.nodes.length - 1);
}

/* ---------- animações ---------- */
const CAMINHO = { em: ['translation', 'VEC3', 3], giro: ['rotation', 'VEC4', 4], tam: ['scale', 'VEC3', 3] };
for (const c of F.clipes) {
  const A = { name: c.nome, extras: { sinais: c.sinais.map(([t, nome]) => ({ t, nome })) }, samplers: [], channels: [] };
  for (const k of c.trilhas) {
    const [path, tipo] = CAMINHO[k.de],
      t = Float32Array.from(k.t);
    A.samplers.push({
      input: acessor(t, 'SCALAR', t.length, 0, { min: [Math.min(...t)], max: [Math.max(...t)] }),
      output: acessor(Float32Array.from(k.v), tipo, t.length, 0),
      interpolation: k.salto ? 'STEP' : 'LINEAR',
    });
    A.channels.push({ sampler: A.samplers.length - 1, target: { node: nos.get(k.no), path } });
  }
  J.animations.push(A);
}

/* ---------- grava ---------- */
J.buffers = [{ byteLength: tam }];
let t = Buffer.from(JSON.stringify(J));
t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]);
const bin = Buffer.concat([...partes, Buffer.alloc((4 - (tam % 4)) % 4)]),
  cab = Buffer.alloc(20),
  cb = Buffer.alloc(8);
cab.writeUInt32LE(0x46546c67, 0);
cab.writeUInt32LE(2, 4);
cab.writeUInt32LE(28 + t.length + bin.length, 8);
cab.writeUInt32LE(t.length, 12);
cab.writeUInt32LE(0x4e4f534a, 16);
cb.writeUInt32LE(bin.length, 0);
cb.writeUInt32LE(0x004e4942, 4);
const s = await dieta(Buffer.concat([cab, t, cb, bin]), { lado: o.lado, normal: o.normal ?? 1024, tri: o.tri, erro: o.erro });
writeFileSync(para, s.glb);
console.log(
  para.split('/').pop(),
  `${(s.glb.length / 1048576).toFixed(2)} MB; ${Math.round(s.antes)} → ${Math.round(s.depois)} triângulos`,
);
