/**
 * Marca FERRABRÁS: registro das armas e leitura da assinatura escondida.
 *   node ferramentas/marca.mjs registro              atualiza marca/registro.json (nome, série, data e impressão digital de cada receita)
 *   node ferramentas/marca.mjs ler arquivo.glb       diz se o modelo tem a assinatura e de qual arma ela é
 *   node ferramentas/marca.mjs provar segredo.txt    confere que o segredo é mesmo o que gerou todos os códigos
 *   node ferramentas/marca.mjs criar segredo.txt     uma vez só: sorteia o segredo e os códigos (não apaga os que já existem)
 */
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const R = new URL('..', import.meta.url).pathname,
  COD = R + 'marca/codigos.json',
  REG = R + 'marca/registro.json',
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  codigo = (segredo, n) =>
    createHmac('sha256', segredo)
      .update('FB-' + String(n).padStart(3, '0'))
      .digest('hex')
      .slice(0, 16),
  limpo = (f) => readFileSync(f, 'utf8').match(/FB(?:-[0-9A-Z]{5}){8}/)?.[0],
  [, , ordem, arq] = process.argv;

if (ordem === 'criar') {
  if (existsSync(COD) || existsSync(arq)) throw new Error('Já existe segredo ou lista de códigos: nada foi mudado.');
  const L = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ',
    b = randomBytes(40),
    segredo = 'FB-' + Array.from({ length: 8 }, (_, i) => Array.from({ length: 5 }, (_, j) => L[b[5 * i + j] & 31]).join('')).join('-');
  writeFileSync(
    arq,
    `CÓDIGO SECRETO DA MARCA FERRABRÁS\n\n${segredo}\n\nGuarde este código num lugar seguro e não mostre para ninguém.\nEle prova que a assinatura escondida nos modelos é sua: só quem tem este código consegue gerar as assinaturas.\nSe um dia precisar provar na justiça, entregue o código ao seu advogado ou ao perito.\n`,
  );
  writeFileSync(COD, JSON.stringify(Array.from({ length: 999 }, (_, i) => codigo(segredo, i + 1))) + '\n');
  writeFileSync(
    REG,
    JSON.stringify(
      { marca: 'FERRABRÁS', segredo_sha256: sha(segredo), criado: new Date().toISOString().slice(0, 10), armas: [] },
      null,
      2,
    ) + '\n',
  );
  console.log('Segredo criado em ' + arq);
} else if (ordem === 'provar') {
  const segredo = limpo(arq),
    C = JSON.parse(readFileSync(COD, 'utf8')),
    ok =
      segredo && sha(segredo) === JSON.parse(readFileSync(REG, 'utf8')).segredo_sha256 && C.every((c, i) => c === codigo(segredo, i + 1));
  console.log(ok ? 'Confere: este segredo gerou todos os códigos da marca.' : 'NÃO confere: este não é o segredo da marca.');
  process.exitCode = ok ? 0 : 1;
} else if (ordem === 'registro') {
  const reg = JSON.parse(readFileSync(REG, 'utf8')),
    old = new Map(reg.armas.map((a) => [a.serie, a])),
    hoje = new Date().toISOString().slice(0, 10),
    nomes = new Map(JSON.parse(readFileSync(R + 'recipes/armas/index.json', 'utf8')).map((x) => [x.id, x.name]));
  reg.armas = readdirSync(R + 'recipes/armas')
    .filter((f) => f.endsWith('.js'))
    .map((f) => {
      const s = readFileSync(R + 'recipes/armas/' + f),
        serie = /serial: '(FB-\d\d-\d{3})'/.exec(s)?.[1],
        id = f.slice(0, -3),
        a = old.get(serie),
        impressao = sha(s);
      if (!serie) return null;
      return {
        serie,
        nome: nomes.get(id) ?? /gun\('([^']+)'/.exec(s)[1],
        receita: `recipes/armas/${f}`,
        registrada: a?.registrada ?? hoje,
        mudou: a?.receita_sha256 === impressao ? a.mudou : hoje,
        receita_sha256: impressao,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a.serie < b.serie ? -1 : 1));
  const dup = reg.armas.filter((a, i, L) => i && L[i - 1].serie === a.serie);
  if (dup.length) throw new Error('Número de série repetido: ' + dup.map((a) => a.serie).join(', '));
  writeFileSync(REG, JSON.stringify(reg, null, 2) + '\n');
  console.log(reg.armas.length + ' armas no registro');
} else if (ordem === 'ler') {
  const { leCodigo, serieDe } = await import('../src/io/assinatura.ts'),
    { MeshoptDecoder } = await import('meshoptimizer');
  await MeshoptDecoder.ready;
  const b = readFileSync(arq),
    n = b.readUInt32LE(12),
    J = JSON.parse(b.subarray(20, 20 + n)),
    bin = b.subarray(28 + n),
    T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array },
    vista = (i) => {
      const v = J.bufferViews[i],
        x = v.extensions?.EXT_meshopt_compression ?? v.extensions?.KHR_meshopt_compression;
      if (!x) return { d: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), passo: v.byteStride };
      const d = new Uint8Array(x.count * x.byteStride);
      MeshoptDecoder.decodeGltfBuffer(
        d,
        x.count,
        x.byteStride,
        bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength),
        x.mode,
        x.filter,
      );
      return { d, passo: x.byteStride };
    },
    ler = (i, w) => {
      const a = J.accessors[i],
        { d, passo } = vista(a.bufferView),
        A = T[a.componentType],
        st = passo ?? A.BYTES_PER_ELEMENT * w,
        out = new Float64Array(a.count * w),
        c = new Uint8Array(A.BYTES_PER_ELEMENT * w),
        k = new A(c.buffer);
      for (let q = 0; q < a.count; q++) {
        c.set(d.subarray((a.byteOffset ?? 0) + q * st, (a.byteOffset ?? 0) + q * st + c.length));
        for (let j = 0; j < w; j++) out[q * w + j] = k[j];
      }
      return out;
    };
  console.log('Aviso no arquivo:', J.asset?.copyright ?? 'nenhum');
  if (J.asset?.extras?.serie) console.log('Série nos dados:', J.asset.extras.serie, J.asset.extras.modelo ?? '');
  const achou = new Set();
  for (const m of J.meshes ?? [])
    for (const p of m.primitives) {
      if (p.attributes.POSITION === undefined) continue;
      const pos = ler(p.attributes.POSITION, 3),
        idx = p.indices === undefined ? Float64Array.from({ length: pos.length / 3 }, (_, i) => i) : ler(p.indices, 1),
        c = leCodigo(pos, idx);
      if (c) achou.add(c);
    }
  if (!achou.size) console.log('Assinatura escondida: não encontrada');
  const reg = JSON.parse(readFileSync(REG, 'utf8'));
  for (const c of achou) {
    const s = serieDe(c),
      a = s && reg.armas.find((x) => x.serie.endsWith(s));
    console.log(
      'Assinatura escondida:',
      c,
      s ? `= FERRABRÁS nº ${s}${a ? ', ' + a.nome + ', registrada em ' + a.registrada : ''}` : '(não é da marca)',
    );
  }
} else console.log('Uso: node ferramentas/marca.mjs registro | ler arquivo.glb | provar segredo.txt');
