// Tira do jogo do navegador (jogo/dados) o mapa e as texturas, num formato simples que o motor Godot lê (godot/ferramentas/monta.gd).
// uso: node ferramentas/godot/extrai.mjs <pasta de saída> [so=arma,arma]   (com so=, só as texturas dessas armas; o resto continua como está em
// godot/dados)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptDecoder as D } from 'meshoptimizer';

const D0 = join(dirname(fileURLToPath(import.meta.url)), '../../jogo/dados'),
  sai = process.argv[2],
  le = (f) => readFileSync(join(D0, f));
for (const d of ['mapa', 'tex']) mkdirSync(join(sai, d), { recursive: true });

/** tira os maiores tamanhos de uma textura KTX2 em UASTC, sem recomprimir: cada tamanho é um pedaço separado do arquivo */
export function encolhe(b, vezes) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength),
    n = v.getUint32(40, true),
    q = Math.min(vezes, n - 1);
  if (!q || v.getUint32(44, true) === 1) return b; // 1 = ETC1S, que divide uma tabela entre os tamanhos
  const niveis = Array.from({ length: n }, (_, i) => [0, 8, 16].map((o) => Number(v.getBigUint64(80 + 24 * i + o, true)))).slice(q),
    [dfd, nd, kvd, nk] = [48, 52, 56, 60].map((o) => v.getUint32(o, true)),
    cab = 80 + 24 * niveis.length,
    pad = (x, k) => Math.ceil(x / k) * k,
    pk = cab + nd;
  let o = pad(pk + nk, 16);
  const onde = [];
  for (let i = niveis.length - 1; i >= 0; i--) {
    onde[i] = o;
    o = pad(o + niveis[i][1], 16);
  }
  const s = Buffer.alloc(o);
  b.copy(s, 0, 0, 80);
  s.writeUInt32LE(Math.max(1, v.getUint32(20, true) >> q), 20);
  s.writeUInt32LE(Math.max(1, v.getUint32(24, true) >> q), 24);
  s.writeUInt32LE(niveis.length, 40);
  s.writeUInt32LE(cab, 48);
  s.writeUInt32LE(nk ? pk : 0, 56);
  b.copy(s, cab, dfd, dfd + nd);
  if (nk) b.copy(s, pk, kvd, kvd + nk);
  niveis.forEach(([de, tam, cru], i) => {
    [onde[i], tam, cru].forEach((x, k) => s.writeBigUInt64LE(BigInt(x), 80 + 24 * i + 8 * k));
    b.copy(s, onde[i], de, de + tam);
  });
  return s;
}

const so = process.argv
  .find((a) => a.startsWith('so='))
  ?.slice(3)
  .split(',');
if (so) {
  const velho = JSON.parse(readFileSync(join(D0, '../../godot/dados/tex/materiais.json'), 'utf8'));
  writeFileSync(join(sai, 'materiais.json'), JSON.stringify({ ...velho, ...materiais(so.map((n) => [n, 1])).mats }));
  process.exit();
}

/* mapa: posições em metros, relevo, desenho, luz assada e colisão */
await D.ready;
const J = JSON.parse(le('mapa.json')),
  bin = le('mapa.bin'),
  tira = ([o, n]) => bin.subarray(o, o + n),
  partes = [],
  blocos = [];
let onde = 0;
const poe = (a) => {
  const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength),
    o = onde;
  partes.push(b);
  onde += b.length;
  return o;
};
for (const b of J.blocos) {
  const v = (k, s, f) => {
      const o = new Uint8Array(b.n * s);
      D.decodeVertexBuffer(o, b.n, s, tira(b.b[k]), f);
      return o.buffer;
    },
    ix = new Uint8Array(b.i * 4);
  D.decodeIndexBuffer(ix, b.i, 4, tira(b.b[5]));
  const p0 = new Uint16Array(v(0, 8)),
    n0 = new Int8Array(v(1, 4)),
    l0 = new Uint16Array(v(3, 4)),
    P = new Float32Array(b.n * 3),
    N = new Float32Array(b.n * 3),
    L = new Float32Array(b.n * 2),
    I = new Int32Array(ix.buffer);
  for (let i = 0; i < b.n; i++) {
    const h = Math.hypot(n0[4 * i], n0[4 * i + 1], n0[4 * i + 2]) || 1;
    for (let k = 0; k < 3; k++) {
      P[3 * i + k] = b.lo[k] + (p0[4 * i + k] / 65535) * b.t;
      N[3 * i + k] = n0[4 * i + k] / h;
    }
    for (let k = 0; k < 2; k++) L[2 * i + k] = l0[2 * i + k] / 65535;
  }
  for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; // no Godot a frente do triângulo gira ao contrário
  blocos.push({
    m: b.m,
    n: b.n,
    i: b.i,
    c: b.c,
    p: poe(P),
    nm: poe(N),
    uv: poe(new Float32Array(v(2, 8, 'EXPONENTIAL'))),
    uvl: poe(L),
    luz: poe(new Uint8Array(v(4, 4))),
    ix: poe(I),
  });
}
const colisao = J.colisao.tipos.map((t, i, a) => {
    const o = J.colisao.em[0] + t.at,
      n = t.tris * 36,
      f = new Float32Array(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n));
    void a;
    return { tipo: t.tipo, tris: t.tris, em: poe(f) };
  }),
  sondas = { ...J.sondas, em: poe(new Uint8Array(tira(J.sondas.em))), tam: J.sondas.em[1] };
writeFileSync(join(sai, 'mapa/mapa.bin'), Buffer.concat(partes));
writeFileSync(
  join(sai, 'mapa/mapa.json'),
  JSON.stringify({ blocos, colisao, sondas, sol: J.sol, nos: J.nos, materiais: J.materiais, luz: J.luz }),
);
writeFileSync(join(sai, 'mapa/luz.webp'), le('luz.webp'));

/* texturas do mapa: o relevo vai com metade do tamanho */
const L = JSON.parse(le('lista.json')).texturas,
  pac = new Map();
let soma = 0;
for (const [i, s, k, o, n] of L) {
  if (!pac.has(k)) pac.set(k, le(`texturas${k}.bin`));
  const b = encolhe(pac.get(k).subarray(o, o + n), s === 'normal' ? 1 : 0);
  soma += b.length;
  writeFileSync(join(sai, `tex/mapa_${i}_${s}.ktx2`), b);
}
const quem = materiais([
  ...['m4a1mk2', 'ak47dragao', 'akcristal', 'akm', 'scarl', 'parafal', 'mp5a3', 'ump45', 'rem870', 'puma', 'awm', 'glock17'].map((n) => [
    n,
    1,
  ]),
  ['operador', 1],
  ['bracos', 1],
]);
soma += quem.soma;
writeFileSync(join(sai, 'materiais.json'), JSON.stringify(quem.mats));
console.log(blocos.length, 'blocos', (onde / 1e6).toFixed(1), 'MB crus; texturas', (soma / 1e6).toFixed(1), 'MB');

/** texturas de quem tem malha própria: armas, operador e braços */
function materiais(lista) {
  const mats = {};
  let soma = 0;
  for (const [nome, menos] of lista) {
    const b = le(nome + '.glb'),
      n = b.readUInt32LE(12),
      G = JSON.parse(b.subarray(20, 20 + n)),
      base = 28 + n,
      img = (G.images ?? []).map((im, k) => {
        const w = G.bufferViews[im.bufferView],
          normais = new Set(
            (G.materials ?? [])
              .map((m) => m.normalTexture?.index)
              .filter((x) => x != null)
              .map((t) => G.textures[t].extensions?.KHR_texture_basisu?.source ?? G.textures[t].source),
          ),
          x = encolhe(
            b.subarray(base + (w.byteOffset ?? 0), base + (w.byteOffset ?? 0) + w.byteLength),
            normais.has(k) && b.readUInt32LE(base + (w.byteOffset ?? 0) + 20) > 1024 ? menos : 0,
          );
        soma += x.length;
        writeFileSync(join(sai, `tex/${nome}_${k}.ktx2`), x);
        return `${nome}_${k}`;
      }),
      t = (x) => (x == null ? null : img[G.textures[x.index].extensions?.KHR_texture_basisu?.source ?? G.textures[x.index].source]);
    for (const m of G.materials) {
      const p = m.pbrMetallicRoughness ?? {};
      mats[`${nome}/${m.name}`] = {
        cor: t(p.baseColorTexture),
        orm: t(p.metallicRoughnessTexture),
        ao: t(m.occlusionTexture),
        normal: t(m.normalTexture),
        forcaNormal: m.normalTexture?.scale ?? 1,
        emite: t(m.emissiveTexture),
        corEmite: m.emissiveFactor,
        tinta: p.baseColorFactor,
        metal: p.metallicFactor ?? 1,
        aspera: p.roughnessFactor ?? 1,
        modo: m.alphaMode ?? 'OPAQUE',
        dupla: !!m.doubleSided,
        ext: m.extensions,
      };
    }
  }
  return { mats, soma };
}
